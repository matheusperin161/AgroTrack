// Abre o AgroTrack no Windows: liga o banco e o servidor local, faz a cópia de segurança do dia
// e mostra o sistema numa janela própria. Compilado com o csc.exe do .NET Framework (C# 5).
//
//   AgroTrack.exe                       abre o sistema
//   AgroTrack.exe --parar               desliga o banco e o servidor
//   AgroTrack.exe --restaurar [arquivo] volta uma cópia de segurança
//   AgroTrack.exe --nova-senha [email]  cria uma senha nova para quem esqueceu
//   ... --silencioso                    sem janelas (instalador e testes); erro sai com código 1
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("AgroTrack")]
[assembly: AssemblyProduct("AgroTrack")]
[assembly: AssemblyDescription("AgroTrack - Controle total no campo")]

static class Programa
{
    const int PortaWeb = 8765;
    const int PortaBanco = 54329;
    const string Banco = "agrotrack";
    const int CopiasGuardadas = 30;
    static readonly string Endereco = "http://127.0.0.1:" + PortaWeb;

    static readonly string Raiz = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
    static readonly string App = Path.Combine(Raiz, "app");
    static readonly string Php = Path.Combine(Raiz, @"php\php.exe");
    static readonly string PgBin = Path.Combine(Raiz, @"pgsql\bin");
    static readonly string Dados = Path.Combine(Raiz, "dados");
    static readonly string DirBanco = Path.Combine(Dados, "banco");
    static readonly string Armazenamento = Path.Combine(Dados, "armazenamento");
    static readonly string Logs = Path.Combine(Dados, "logs");
    static readonly string ArquivoEnv = Path.Combine(Dados, "agrotrack.env");
    static readonly string Copias = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "AgroTrack - Copias de seguranca");

    static bool silencioso;
    static Abertura tela;

    [STAThread]
    static int Main(string[] args)
    {
        silencioso = args.Contains("--silencioso");
        List<string> resto = args.Where(a => a != "--silencioso").ToList();
        string acao = resto.Count > 0 ? resto[0] : "--abrir";
        string valor = resto.Count > 1 ? resto[1] : null;

        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);

        using (Mutex unico = new Mutex(false, @"Local\AgroTrack"))
        {
            bool livre;
            try { livre = unico.WaitOne(acao == "--abrir" && !silencioso ? 0 : 120000); }
            catch (AbandonedMutexException) { livre = true; }
            if (!livre)
            {
                // Já está abrindo por causa de outro clique; se o servidor responde, só mostra a janela.
                if (acao == "--abrir" && Respondendo()) MostrarSistema();
                return 0;
            }
            try
            {
                Directory.CreateDirectory(Logs);
                switch (acao)
                {
                    case "--parar": Parar(); return 0;
                    case "--restaurar": return Restaurar(valor);
                    case "--nova-senha": return NovaSenha(valor);
                    default: return Abrir();
                }
            }
            catch (Exception e)
            {
                Registrar("ERRO: " + e);
                Avisar("Não foi possível concluir.\n\n" + e.Message + "\n\nDetalhes em:\n" + Logs, MessageBoxIcon.Error);
                return 1;
            }
            finally { unico.ReleaseMutex(); }
        }
    }

    // ---------------------------------------------------------------- ações

    static int Abrir()
    {
        ComTela(delegate { Ligar(); });
        if (!silencioso) MostrarSistema();

        // Com o sistema já na tela, faz o trabalho do dia.
        Artisan("agrotrack:rotina-diaria");
        try { CopiaDoDia(); }
        catch (Exception e)
        {
            Registrar("ERRO na cópia: " + e);
            Avisar("O AgroTrack está funcionando, mas a cópia de segurança de hoje falhou.\n\n" + e.Message, MessageBoxIcon.Warning);
            return silencioso ? 1 : 0;
        }
        return 0;
    }

    static int Restaurar(string arquivo)
    {
        if (arquivo == null)
        {
            if (silencioso) throw new Exception("Informe o arquivo da cópia.");
            using (OpenFileDialog d = new OpenFileDialog())
            {
                d.Title = "Escolha a cópia de segurança";
                d.Filter = "Cópia do AgroTrack (*.dump)|*.dump";
                if (Directory.Exists(Copias)) d.InitialDirectory = Copias;
                if (d.ShowDialog() != DialogResult.OK) return 0;
                arquivo = d.FileName;
            }
            if (MessageBox.Show("O AgroTrack vai voltar a ficar como estava em:\n\n" + Path.GetFileName(arquivo)
                + "\n\nO que foi lançado depois disso sai do sistema. Antes, guardamos uma cópia do estado atual. Continuar?",
                "AgroTrack", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return 0;
        }
        arquivo = Path.GetFullPath(arquivo);
        if (!File.Exists(arquivo)) throw new Exception("Arquivo não encontrado: " + arquivo);

        ComTela(delegate
        {
            Dizer("Restaurando a cópia de segurança...");
            Ligar();
            Copiar("agrotrack-antes-de-restaurar-" + DateTime.Now.ToString("yyyy-MM-dd-HHmmss") + ".dump");
            PararServidor();

            // Restaura num banco à parte e só troca quando deu tudo certo.
            Sql("DROP DATABASE IF EXISTS agrotrack_novo");
            Sql("CREATE DATABASE agrotrack_novo");
            Pg("pg_restore.exe", "--no-owner --exit-on-error -d agrotrack_novo " + Aspas(arquivo));
            Sql("DROP DATABASE IF EXISTS agrotrack_anterior");
            Sql("ALTER DATABASE " + Banco + " RENAME TO agrotrack_anterior");
            Sql("ALTER DATABASE agrotrack_novo RENAME TO " + Banco);
            Sql("DROP DATABASE agrotrack_anterior");

            string fotos = Path.Combine(Path.GetDirectoryName(arquivo), "fotos");
            if (Directory.Exists(fotos)) Espelhar(fotos, Path.Combine(Armazenamento, @"app\public"));

            Artisan("migrate --force");
            LigarServidor();
        });
        if (!silencioso) MostrarSistema();
        return 0;
    }

    static int NovaSenha(string email)
    {
        if (email == null && !silencioso)
        {
            email = Microsoft.VisualBasic.Interaction.InputBox(
                "Digite o e-mail usado para entrar no AgroTrack.\n\nSe só existe uma conta neste computador, deixe em branco.",
                "AgroTrack - Esqueci a senha", "", -1, -1);
        }
        string saida = "";
        ComTela(delegate
        {
            Ligar();
            saida = Artisan("agrotrack:nova-senha " + (string.IsNullOrWhiteSpace(email) ? "" : Aspas(email.Trim())));
        });
        if (silencioso) File.WriteAllText(Path.Combine(Dados, "nova-senha.txt"), saida, Encoding.UTF8);
        Avisar(saida.Trim() + "\n\nAnote e entre com ela. Depois dá para trocar em Configurações.", MessageBoxIcon.Information);
        if (!silencioso) MostrarSistema();
        return 0;
    }

    static void Parar()
    {
        PararServidor();
        if (File.Exists(Path.Combine(DirBanco, "postmaster.pid")))
            Executar(Path.Combine(PgBin, "pg_ctl.exe"), "stop -m fast -w -D " + Aspas(DirBanco), false);
    }

    // ---------------------------------------------------------------- ligar tudo

    static void Ligar()
    {
        Dizer("Abrindo o AgroTrack...");
        PrepararConfiguracao();
        LigarBanco();
        PrepararSistema();
        LigarServidor();
    }

    static void PrepararConfiguracao()
    {
        foreach (string d in new[] { @"app\public", @"app\private", @"framework\cache\data", @"framework\sessions", @"framework\views", "logs" })
            Directory.CreateDirectory(Path.Combine(Armazenamento, d));
        if (File.Exists(ArquivoEnv)) return;
        if (File.Exists(Path.Combine(DirBanco, "PG_VERSION")))
            throw new Exception("Falta o arquivo " + ArquivoEnv + ", que guarda a senha do banco.");

        byte[] chave = Aleatorio(32);
        string senha = BitConverter.ToString(Aleatorio(24)).Replace("-", "").ToLowerInvariant();
        string[] linhas =
        {
            "# Gerado pelo AgroTrack neste computador. Não apague: guarda a senha do banco.",
            "APP_NAME=AgroTrack", "APP_ENV=production", "APP_DEBUG=false",
            "APP_KEY=base64:" + Convert.ToBase64String(chave),
            "APP_TIMEZONE=America/Sao_Paulo", "APP_URL=" + Endereco,
            "APP_LOCALE=pt_BR", "APP_FALLBACK_LOCALE=pt_BR",
            "LOG_CHANNEL=daily", "LOG_LEVEL=warning",
            "DB_CONNECTION=pgsql", "DB_HOST=127.0.0.1", "DB_PORT=" + PortaBanco,
            "DB_DATABASE=" + Banco, "DB_USERNAME=agrotrack", "DB_PASSWORD=" + senha,
            "SESSION_DRIVER=database", "CACHE_STORE=database", "QUEUE_CONNECTION=sync", "MAIL_MAILER=log",
            "# Notebook de uso próprio: fica conectado por 30 dias.",
            "SESSION_LIFETIME=43200", "AGROTRACK_TOKEN_HORAS=720",
            "AGROTRACK_LOCAL=true", "AGROTRACK_DEMO=false"
        };
        string tmp = ArquivoEnv + ".tmp";
        File.WriteAllLines(tmp, linhas, new UTF8Encoding(false));
        File.Move(tmp, ArquivoEnv);
    }

    static void LigarBanco()
    {
        if (!File.Exists(Path.Combine(DirBanco, "PG_VERSION")))
        {
            Dizer("Preparando o AgroTrack pela primeira vez.\nLeva cerca de um minuto...");
            // Cria numa pasta provisória: se faltar luz no meio, a próxima abertura recomeça do zero.
            string novo = DirBanco + ".novo", senha = Path.Combine(Dados, "senha.tmp");
            if (Directory.Exists(novo)) Directory.Delete(novo, true);
            try
            {
                File.WriteAllText(senha, SenhaBanco());
                Executar(Path.Combine(PgBin, "initdb.exe"), "-D " + Aspas(novo) + " -U agrotrack -A scram-sha-256 --pwfile="
                    + Aspas(senha) + " -E UTF8 --locale=C --locale-provider=icu --icu-locale=pt-BR", true);
            }
            finally { File.Delete(senha); }
            File.AppendAllText(Path.Combine(novo, "postgresql.conf"),
                "\nlisten_addresses = '127.0.0.1'\nport = " + PortaBanco + "\nmax_connections = 30\n");
            Directory.Move(novo, DirBanco);
        }

        string pgctl = Path.Combine(PgBin, "pg_ctl.exe");
        if (Codigo(pgctl, "status -D " + Aspas(DirBanco)) != 0)
        {
            // Sem capturar a saída: o PostgreSQL herdaria o canal e esta espera nunca terminaria.
            using (Process p = Process.Start(Info(pgctl, "start -w -t 120 -D " + Aspas(DirBanco) + " -l " + Aspas(Path.Combine(Logs, "banco.log")), false)))
            {
                p.WaitForExit();
                if (p.ExitCode != 0) throw new Exception("O banco de dados não ligou.");
            }
        }
        if (Sql("SELECT 1 FROM pg_database WHERE datname = '" + Banco + "'").Trim() != "1")
            Sql("CREATE DATABASE " + Banco);
    }

    /// <summary>Na primeira vez e depois de cada atualização: configuração, tabelas e atalho das fotos.</summary>
    static void PrepararSistema()
    {
        string marca = Path.Combine(Dados, "versao.txt");
        string versao = File.ReadAllText(Path.Combine(App, "VERSAO")).Trim();
        string anterior = File.Exists(marca) ? File.ReadAllText(marca).Trim() : null;
        string env = Path.Combine(App, ".env"), cache = Path.Combine(App, @"bootstrap\cache");
        string fotos = Path.Combine(App, @"public\storage");

        if (versao == anterior && File.Exists(env) && File.Exists(Path.Combine(cache, "config.php")) && Directory.Exists(fotos)) return;

        Dizer(anterior == null ? "Preparando o AgroTrack pela primeira vez.\nLeva cerca de um minuto..." : "Atualizando o AgroTrack...");
        PararServidor();
        if (anterior != null && anterior != versao)
            Copiar("agrotrack-antes-de-atualizar-" + DateTime.Now.ToString("yyyy-MM-dd-HHmmss") + ".dump");

        foreach (string f in Directory.GetFiles(cache, "*.php")) File.Delete(f);
        foreach (string f in Directory.GetFiles(Path.Combine(Armazenamento, @"framework\views"), "*.php")) File.Delete(f);
        File.Copy(ArquivoEnv, env, true);
        if (!Directory.Exists(fotos))
            Executar(Path.Combine(Environment.SystemDirectory, "cmd.exe"),
                "/c mklink /J " + Aspas(fotos) + " " + Aspas(Path.Combine(Armazenamento, @"app\public")), true);

        Artisan("migrate --force");
        if (anterior == null) Artisan("db:seed --class=RacaSeeder --force");
        Artisan("optimize");
        File.WriteAllText(marca, versao);
    }

    static void LigarServidor()
    {
        if (Respondendo()) return;
        PararServidor();
        ProcessStartInfo i = Info(Php, "-S 127.0.0.1:" + PortaWeb + " -t " + Aspas(Path.Combine(App, "public")) + " " + Aspas(Path.Combine(Raiz, @"php\servidor.php")), false);
        using (Process p = Process.Start(i))
        {
            DateTime limite = DateTime.Now.AddSeconds(90);
            while (DateTime.Now < limite)
            {
                if (p.HasExited) throw new Exception("O servidor não ligou. Pode haver outro programa usando a porta " + PortaWeb + ".");
                if (Respondendo()) return;
                Thread.Sleep(300);
            }
        }
        throw new Exception("O servidor demorou demais para responder.");
    }

    static void PararServidor()
    {
        foreach (Process p in Process.GetProcessesByName("php"))
        {
            using (p)
            {
                try
                {
                    if (!string.Equals(p.MainModule.FileName, Php, StringComparison.OrdinalIgnoreCase)) continue;
                    p.Kill();
                    p.WaitForExit(10000);
                }
                catch (System.ComponentModel.Win32Exception) { }
                catch (InvalidOperationException) { }
            }
        }
    }

    static bool Respondendo()
    {
        try
        {
            HttpWebRequest r = (HttpWebRequest)WebRequest.Create(Endereco + "/up");
            r.Proxy = null;
            r.Timeout = 15000;
            using (HttpWebResponse w = (HttpWebResponse)r.GetResponse()) return w.StatusCode == HttpStatusCode.OK;
        }
        catch (WebException) { return false; }
    }

    static void MostrarSistema()
    {
        object edge = Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe", "", null);
        if (edge != null && File.Exists(edge.ToString()))
            Process.Start(edge.ToString(), "--app=" + Endereco + "/inicio --start-maximized");
        else
            Process.Start(Endereco + "/inicio");
    }

    // ---------------------------------------------------------------- cópia de segurança

    static void CopiaDoDia()
    {
        string nome = "agrotrack-" + DateTime.Now.ToString("yyyy-MM-dd") + ".dump";
        if (!File.Exists(Path.Combine(Copias, nome))) Copiar(nome);
        foreach (string velha in Directory.GetFiles(Copias, "agrotrack-????-??-??.dump").OrderByDescending(f => f).Skip(CopiasGuardadas))
            File.Delete(velha);
    }

    static void Copiar(string nome)
    {
        Directory.CreateDirectory(Copias);
        string destino = Path.Combine(Copias, nome), tmp = destino + ".tmp";
        Pg("pg_dump.exe", "-Fc -d " + Banco + " -f " + Aspas(tmp));
        if (File.Exists(destino)) File.Delete(destino);
        File.Move(tmp, destino);
        Espelhar(Path.Combine(Armazenamento, @"app\public"), Path.Combine(Copias, "fotos"));
    }

    /// <summary>Copia só o que ainda não existe no destino; nunca apaga nem sobrescreve.</summary>
    static void Espelhar(string origem, string destino)
    {
        Directory.CreateDirectory(destino);
        foreach (string f in Directory.GetFiles(origem))
        {
            string alvo = Path.Combine(destino, Path.GetFileName(f));
            if (File.Exists(alvo)) continue;
            File.Copy(f, alvo + ".tmp", true);
            File.Move(alvo + ".tmp", alvo);
        }
        foreach (string d in Directory.GetDirectories(origem)) Espelhar(d, Path.Combine(destino, Path.GetFileName(d)));
    }

    // ---------------------------------------------------------------- processos

    static string Artisan(string argumentos)
    {
        return Executar(Php, "artisan " + argumentos + " --no-interaction --no-ansi", true);
    }

    static string Sql(string comando)
    {
        return Pg("psql.exe", "-X -q -t -A -v ON_ERROR_STOP=1 -d postgres -c " + Aspas(comando));
    }

    static string Pg(string programa, string argumentos)
    {
        return Executar(Path.Combine(PgBin, programa), "-h 127.0.0.1 -p " + PortaBanco + " -U agrotrack -w " + argumentos, true);
    }

    static string Executar(string programa, string argumentos, bool exigirSucesso)
    {
        StringBuilder saida = new StringBuilder();
        using (Process p = new Process())
        {
            p.StartInfo = Info(programa, argumentos, true);
            DataReceivedEventHandler juntar = delegate(object s, DataReceivedEventArgs e)
            {
                if (e.Data != null) lock (saida) saida.AppendLine(e.Data);
            };
            p.OutputDataReceived += juntar;
            p.ErrorDataReceived += juntar;
            p.Start();
            p.BeginOutputReadLine();
            p.BeginErrorReadLine();
            p.WaitForExit();
            string nome = Path.GetFileName(programa);
            if (p.ExitCode != 0)
            {
                Registrar(nome + " saiu com código " + p.ExitCode + ":\n" + saida);
                if (exigirSucesso) throw new Exception(nome + " falhou:\n" + Resumo(saida.ToString()));
            }
            return saida.ToString();
        }
    }

    static int Codigo(string programa, string argumentos)
    {
        using (Process p = Process.Start(Info(programa, argumentos, false)))
        {
            p.WaitForExit();
            return p.ExitCode;
        }
    }

    static ProcessStartInfo Info(string programa, string argumentos, bool capturar)
    {
        ProcessStartInfo i = new ProcessStartInfo(programa, argumentos);
        i.WorkingDirectory = App;
        i.UseShellExecute = false;
        i.CreateNoWindow = true;
        i.RedirectStandardOutput = capturar;
        i.RedirectStandardError = capturar;
        if (capturar) i.StandardOutputEncoding = i.StandardErrorEncoding = Encoding.UTF8;
        i.EnvironmentVariables["AGROTRACK_DIR"] = Raiz;
        i.EnvironmentVariables["LARAVEL_STORAGE_PATH"] = Armazenamento;
        i.EnvironmentVariables["PHPRC"] = Path.Combine(Raiz, "php");
        i.EnvironmentVariables["PHP_INI_SCAN_DIR"] = "";
        if (File.Exists(ArquivoEnv)) i.EnvironmentVariables["PGPASSWORD"] = SenhaBanco();
        i.EnvironmentVariables["PGCLIENTENCODING"] = "UTF8";
        return i;
    }

    static string SenhaBanco()
    {
        return File.ReadAllLines(ArquivoEnv).First(l => l.StartsWith("DB_PASSWORD=")).Substring("DB_PASSWORD=".Length);
    }

    static byte[] Aleatorio(int n)
    {
        byte[] b = new byte[n];
        using (RandomNumberGenerator g = RandomNumberGenerator.Create()) g.GetBytes(b);
        return b;
    }

    static string Aspas(string s) { return "\"" + s.Replace("\"", "") + "\""; }

    static string Resumo(string s) { s = s.Trim(); return s.Length > 600 ? s.Substring(0, 600) + "..." : s; }

    static void Registrar(string texto)
    {
        try { File.AppendAllText(Path.Combine(Logs, "abrir.log"), DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss ") + texto + "\r\n", Encoding.UTF8); }
        catch (IOException) { }
    }

    // ---------------------------------------------------------------- janelas

    static void Avisar(string texto, MessageBoxIcon icone)
    {
        if (!silencioso) MessageBox.Show(texto, "AgroTrack", MessageBoxButtons.OK, icone);
    }

    static void Dizer(string texto)
    {
        if (tela != null) tela.Texto(texto);
    }

    /// <summary>Mostra a tela de abertura enquanto o trabalho corre em segundo plano.</summary>
    static void ComTela(Action trabalho)
    {
        if (silencioso) { trabalho(); return; }
        Exception erro = null;
        using (tela = new Abertura())
        {
            tela.Shown += delegate
            {
                Thread t = new Thread(delegate()
                {
                    try { trabalho(); }
                    catch (Exception e) { erro = e; }
                    tela.BeginInvoke(new Action(tela.Close));
                });
                t.IsBackground = true;
                t.Start();
            };
            Application.Run(tela);
        }
        tela = null;
        if (erro != null) throw new Exception(erro.Message, erro);
    }
}

class Abertura : Form
{
    readonly Label texto = new Label();

    public Abertura()
    {
        Text = "AgroTrack";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        FormBorderStyle = FormBorderStyle.None;
        StartPosition = FormStartPosition.CenterScreen;
        AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(460, 340);
        BackColor = ColorTranslator.FromHtml("#F4F6E9");

        PictureBox logo = new PictureBox();
        logo.Image = Image.FromStream(Assembly.GetExecutingAssembly().GetManifestResourceStream("logo.png"));
        logo.SizeMode = PictureBoxSizeMode.Zoom;
        logo.Bounds = new Rectangle(130, 30, 200, 170);

        texto.ForeColor = ColorTranslator.FromHtml("#0B3D1E");
        texto.Font = new Font("Segoe UI", 13);
        texto.TextAlign = ContentAlignment.MiddleCenter;
        texto.Bounds = new Rectangle(20, 210, 420, 70);

        ProgressBar barra = new ProgressBar();
        barra.Style = ProgressBarStyle.Marquee;
        barra.Bounds = new Rectangle(90, 295, 280, 10);

        Controls.AddRange(new Control[] { logo, texto, barra });
    }

    public void Texto(string t)
    {
        if (InvokeRequired) BeginInvoke(new Action(delegate { texto.Text = t; }));
        else texto.Text = t;
    }
}
