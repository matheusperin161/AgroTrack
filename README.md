# AgroTrack — Controle total no campo

Sistema web de gestão de **gado de corte**: rebanho, raças com 3D, pesagens (GMD e arrobas), sanidade (carência e calendário sanitário) e estoque. Feito para ser fácil no curral, no celular e no computador.

**Fase 1 (esta versão):** base do sistema, identidade visual, banco de dados do sistema completo, Rebanho (com importação de planilha), Raças com 3D, Pesagens, Sanidade e Estoque.
Vendas, Reprodução, Financeiro completo e sincronização com a CIDASC já têm tabelas e interfaces prontas e entram nas próximas fases.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Servidor | PHP 8.3+, Laravel 13, PostgreSQL 14+ |
| Interface | React 19 + TypeScript, Inertia.js, Vite, Tailwind CSS 4, shadcn/ui |
| Animações e 3D | Framer Motion, React Three Fiber + drei (Three.js) |
| Gráficos | Recharts |
| Planilhas e PDF | PhpSpreadsheet, Dompdf |

## Acesso de demonstração

A fazenda de exemplo só é criada se o `.env` tiver `AGROTRACK_DEMO=true` (padrão: `false`). Com ela ligada, rode `php artisan migrate --seed` e entre com:

- **E-mail:** `demo@agrotrack.com.br`
- **Senha:** `agrotrack`

Cada animal tem o **número do brinco** (obrigatório, usado no manejo), o **brinco CIDASC** (opcional, o oficial do SIGEN+) e o **brinco da fazenda (tatuagem)** (opcional). A busca do topo, a pesagem no curral e a importação aceitam os três.

A fazenda de exemplo (Fazenda Boa Vista, Lages/SC) tem 52 animais, pesagens a cada ~60 dias, 10 produtos no estoque (um vencido, um vencendo e dois abaixo do mínimo), 4 protocolos sanitários e animais em carência. **O usuário demo só é criado fora de produção.**

### Trocar o exemplo pelo rebanho de verdade

1. Apague os dados de exemplo: `php artisan agrotrack:limpar-exemplo` (ou recomece do zero com `php artisan migrate:fresh --seed`, com `AGROTRACK_DEMO=false`).
2. Crie sua conta na tela de cadastro.
3. Em **Rebanho → Importar planilha**, envie o PDF *Inventário de Animais* tirado do SIGEN+. O sistema lê o brinco CIDASC, o nº de manejo (vira o número do brinco), o sexo e o nascimento, e preenche o código oficial e o município da propriedade se estiverem vazios.

---

## Instalar no computador da fazenda (Windows 10/11)

O workflow **instalador Windows** (aba Actions) monta o `Instalar-AgroTrack.exe`, que já leva PHP e PostgreSQL. Baixe em *Artifacts*, dê dois cliques e abra pelo ícone da área de trabalho.

- Dados em `C:\AgroTrack\dados`. Atualizar é instalar a versão nova por cima; desinstalar não apaga os dados.
- Cópia de segurança em cada dia de uso, em `Documentos\AgroTrack - Copias de seguranca` (guarda as 30 últimas).
- Menu Iniciar: **Restaurar cópia de segurança** e **Esqueci a senha**.
- Fontes em `instalador/windows`; `testar.ps1` instala e usa o sistema como um usuário comum.

## Instalação local no Windows (para programar)

> **Importante sobre o XAMPP:** o último XAMPP vem com **PHP 8.2**, e o Laravel 13 exige **PHP 8.3 ou mais novo**. Além disso, o XAMPP traz MySQL, não PostgreSQL. Use uma das opções abaixo.

### Opção A (recomendada): Laragon
1. Instale o [Laragon](https://laragon.org/) (Full). Em *Menu → PHP → Version*, escolha PHP 8.3 ou 8.4 (se não houver, baixe o zip "VS16 x64 Thread Safe" em [windows.php.net](https://windows.php.net/download/) e extraia em `C:\laragon\bin\php\`).
2. Instale o [PostgreSQL para Windows](https://www.postgresql.org/download/windows/) (versão 16 ou 17). Anote a senha do usuário `postgres`.
3. Instale o [Node.js LTS](https://nodejs.org/) (20 ou mais novo) e o [Composer](https://getcomposer.org/download/) (o Laragon já traz o Composer).

### Opção B: manter o XAMPP
1. Baixe o PHP 8.3+ "Thread Safe x64" em [windows.php.net](https://windows.php.net/download/), renomeie `C:\xampp\php` para `php-8.2-antigo` e extraia o novo PHP em `C:\xampp\php`.
2. Copie `php.ini-development` para `php.ini`.
3. Instale PostgreSQL, Node.js e Composer como na opção A.

### Extensões do PHP (as duas opções)
No `php.ini`, tire o `;` do começo destas linhas:
```
extension=pdo_pgsql
extension=pgsql
extension=fileinfo
extension=gd
extension=intl
extension=mbstring
extension=openssl
extension=zip
```

### Banco de dados
Abra o **pgAdmin** (ou o `psql`) e rode:
```sql
CREATE USER agrotrack WITH PASSWORD 'troque-esta-senha';
CREATE DATABASE agrotrack OWNER agrotrack;
```

### Projeto
No terminal (PowerShell), dentro da pasta do projeto:
```powershell
composer install
copy .env.example .env
php artisan key:generate
```
Edite o `.env` e coloque a senha em `DB_PASSWORD=`. Depois:
```powershell
php artisan migrate --seed
php artisan storage:link
npm install
npm run build
php artisan serve
```
Abra **http://localhost:8000**.

> **PHP 8.6:** o `brianium/paratest` (usado só pelos testes, via Pest) ainda não aceita o PHP 8.6. Até sair uma versão nova, instale com `composer install --ignore-platform-req=php`. Em produção, `composer install --no-dev` não precisa disso.

Para desenvolver com recarregamento automático, rode em dois terminais: `php artisan serve` e `npm run dev`.

---

## Produção em VPS Linux (Ubuntu 24.04)

```bash
# 1) Pacotes
sudo apt update && sudo apt install -y nginx postgresql unzip git \
  php8.3-fpm php8.3-cli php8.3-pgsql php8.3-mbstring php8.3-xml php8.3-curl \
  php8.3-zip php8.3-gd php8.3-intl php8.3-bcmath
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs
curl -sS https://getcomposer.org/installer | php && sudo mv composer.phar /usr/local/bin/composer

# 2) Banco
sudo -u postgres psql -c "CREATE USER agrotrack WITH PASSWORD 'SENHA-FORTE';"
sudo -u postgres psql -c "CREATE DATABASE agrotrack OWNER agrotrack;"

# 3) Código
sudo mkdir -p /var/www/agrotrack && sudo chown $USER:www-data /var/www/agrotrack
git clone <url-do-repositorio> /var/www/agrotrack && cd /var/www/agrotrack
composer install --no-dev --optimize-autoloader
cp .env.example .env && php artisan key:generate
#   no .env: APP_ENV=production, APP_DEBUG=false, APP_URL=https://seu-dominio, DB_PASSWORD=...
php artisan migrate --force
php artisan db:seed --class=RacaSeeder --force   # catálogo de raças (sem dados de demonstração)
php artisan storage:link
npm ci && npm run build
php artisan config:cache && php artisan route:cache && php artisan view:cache
sudo chown -R www-data:www-data storage bootstrap/cache
```

**Nginx** (`/etc/nginx/sites-available/agrotrack`):
```nginx
server {
    listen 80;
    server_name seu-dominio.com.br;
    root /var/www/agrotrack/public;
    index index.php;
    client_max_body_size 20M;   # upload de planilhas e fotos

    location / { try_files $uri $uri/ /index.php?$query_string; }
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.3-fpm.sock;
    }
    location ~* \.(glb|drc|wasm)$ { expires 30d; add_header Cache-Control "public"; }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/agrotrack /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx && sudo certbot --nginx   # HTTPS
```

**Tarefas agendadas** (alertas de estoque, vencimento e pendências) — `crontab -e` do usuário `www-data`:
```
* * * * * cd /var/www/agrotrack && php artisan schedule:run >> /dev/null 2>&1
```

**Atualizar a versão:** `git pull && composer install --no-dev -o && php artisan migrate --force && npm ci && npm run build && php artisan optimize`.

---

## Modelos 3D das raças

O componente `<Bovino3D raca="nelore" />` procura um modelo em:
```
public/models/racas/{slug}.glb      ex.: nelore.glb, angus.glb, hereford.glb
```
- Se o arquivo existir, ele é usado. Materiais com "pelagem" no nome recebem a cor ajustável do animal.
- Se não existir, aparece um **boi procedural** gerado no navegador, com cor, cupim, chifres, porte e padrão de pelagem de cada raça (definidos no cadastro da raça).
- Use GLB com compressão **Draco**, até **2 MB** por modelo. O decodificador já está em `public/draco/`.
- Em aparelhos fracos ou com "reduzir movimento" ativado no sistema, aparece uma ilustração estática no lugar do 3D.

Use apenas modelos com licença que permita uso comercial.

## Importação de planilhas

Em **Rebanho → Importar planilha** (aceita `.xlsx`, `.xls`, `.ods`, `.csv` e o PDF *Inventário de Animais* do SIGEN+):
1. Envie o arquivo. O sistema detecta o cabeçalho, o separador e a codificação.
2. Confira o mapeamento de colunas (sugerido automaticamente: "Brinco", "Nº", "Identificação"...).
3. Veja a prévia com erros e avisos linha a linha (ex.: *"O brinco 1234 já está cadastrado."*).
4. Importe as linhas válidas e baixe o relatório das recusadas.

Há um **modelo de planilha** para baixar na própria tela, com uma aba explicando como preencher.

## Vendas, despesas e funcionários

- **Vendas:** escolha os animais (por lote ou brinco), o tipo de venda (por cabeça, peso vivo em R$/kg ou rendimento de carcaça em R$/@), quebra, Funrural (padrão 1,5%, confira com seu contador), frete e comissão. Animais em carência só entram com confirmação explícita. Ao salvar, os animais saem do rebanho, a receita é lançada e o romaneio sai em PDF. Uma venda pode ser cancelada e tudo volta.
- **Despesas:** visão por mês, por categoria, pagas e a pagar. Toda entrada no estoque pergunta se deve virar despesa (paga agora ou com vencimento).
- **Ler boleto ou nota pela câmera:** em Despesas, *Ler boleto ou nota* abre a câmera. Boleto bancário traz banco, valor e vencimento; conta de luz/água/telefone traz o valor; QR code de cupom (NFC-e) e código de barras da NF-e trazem o CNPJ do emitente, número e, quando possível, valor e data. Também dá para colar a linha digitável. O sistema avisa se o documento já foi lançado. Para completar nome do fornecedor e total da NFC-e, consulta a BrasilAPI (dados públicos do CNPJ) e a página da Sefaz; desligue com `AGROTRACK_CONSULTAS_EXTERNAS=false`. A câmera só funciona em `https` (ou `localhost`).
- **Comprador e fornecedor:** digite o nome direto na venda ou na despesa; se não existir, é cadastrado ao salvar.
- **Funcionários:** cadastro com função, contrato (mensal, diarista, temporário), salário e dia de pagamento. Cada pagamento (salário, vale, diárias, 13º, férias) vira despesa em *Mão de obra*.
- Listas longas usam paginação simples: o banco busca só a página pedida mais 1 registro, sem contar a tabela inteira.

## Reprodução

- **Inseminar:** IATF, IA no cio ou monta natural, de uma vaca ou do lote inteiro. Registra sêmen (touro/partida e raça), protocolo, inseminador e escore; pode baixar as doses do estoque (categoria *Sêmen*).
- **Previsões:** retorno de cio (18 a 24 dias), toque (30 dias) e parto. A gestação é a média entre a raça da vaca e a do sêmen/touro (zebuínos 292, taurinos 283, sintéticos 287 dias; dá para fixar em cada raça). No toque, informar os dias de gestação ajusta a data do parto.
- **Depois do parto:** a vaca descansa 45 dias e deve emprenhar até 85 dias após parir (um bezerro por ano). Novilhas ficam aptas aos 14 meses. Tudo ajustável no `.env` (`AGROTRACK_DIAS_TOQUE`, `AGROTRACK_ESPERA_POS_PARTO`, `AGROTRACK_META_PRENHEZ`, `AGROTRACK_IDADE_NOVILHA`).
- **Parto:** cria o bezerro já ligado à mãe e ao pai (se o touro é da fazenda), com a raça do cruzamento e o peso ao nascer.
- Agenda dos próximos 30 dias, calendário de nascimentos, taxa de prenhez, concepção na IA e intervalo entre partos. Alertas avisam toques atrasados e partos chegando.

## Segurança

- Cada login gera um **token único de 64 caracteres** para aquele aparelho (só o hash HMAC-SHA256 fica no banco). Ele expira (padrão 12 h, `AGROTRACK_TOKEN_HORAS`) e é cancelado ao sair. Sem token válido, a sessão cai.
- Em **Configurações → Segurança** você vê os aparelhos conectados, desconecta qualquer um e cria tokens de API. Trocar a senha desconecta os outros aparelhos.
- **API** em `/api/v1` (`eu`, `animais`, `animais/{brinco}`, `POST pesagens`): exige `Authorization: Bearer <token de 64 caracteres>`, vale só para a fazenda em que o token foi criado e tem limite de 60 requisições por minuto.
- Cabeçalhos de segurança (X-Frame-Options, nosniff, Referrer-Policy, HSTS em https).

## CIDASC / SIGEN+

- Em **Relatórios** há a *Atualização de rebanho* por faixa etária e sexo (0–12, 13–24, 25–36 e mais de 36 meses), em Excel e PDF, para lançar no SIGEN+.
- A integração fica isolada em `app/Integracoes/Cidasc/` (`CidascIntegration`). Hoje o driver é `arquivo` (gera os relatórios).
- O driver `api` (`CidascApiIntegration`) é um esqueleto para quando houver **acesso oficial** por convênio. Os endpoints são hipotéticos e devem seguir a documentação oficial. Ative com `CIDASC_DRIVER=api`, `CIDASC_API_URL` e `CIDASC_API_TOKEN`.
- O sistema **não** automatiza login nem faz *scraping* do SIGEN+.

## Balança e leitor RFID

As interfaces `BalancaInterface` e `LeitorRfidInterface` (`app/Integracoes/Balanca/`) permitem ligar balanças eletrônicas e bastões RFID depois. Hoje a pesagem é digitada na tela **Pesagens → Curral**, feita para ser rápida: brinco, peso, Enter, próximo.

## Alertas

Gerados automaticamente: estoque abaixo do mínimo, produto vencendo em 30 dias, lote vencido e pendências sanitárias atrasadas. Aparecem no sino do topo. A rotina `php artisan agrotrack:rotina-diaria` roda todo dia às 5h30 pelo agendador. Alertas críticos vão por e-mail para proprietário e gerente quando `AGROTRACK_ALERTAS_EMAIL=true` (configure o `MAIL_*` no `.env`). O canal de WhatsApp tem a interface pronta (`WhatsAppCanal`) para ligar a um provedor.

## Testes

Os testes usam um banco PostgreSQL separado:
```bash
createdb -O agrotrack agrotrack_test      # ou pelo pgAdmin
php artisan test
```
Eles cobrem a categoria por idade e sexo, GMD, arrobas e projeção de abate, estoque (custo médio, saída pelo lote que vence primeiro, saldo insuficiente), aplicação com carência, protocolos e pendências, importação de planilha, isolamento de dados entre fazendas e a integração CIDASC (com `Http::fake`).

## Organização do código

```
app/
  Http/Controllers/       telas e ações (Animal, Pesagem, Sanidade, Produto...)
  Models/                 modelos, isolados por fazenda (PertencePropriedade) e auditados (Auditavel)
  Services/               regras de negócio: Categoria, Desempenho, Estoque, Sanidade, Alertas, Importacao
  Integracoes/            Cidasc, Balanca
  Notifications/Canais/   e-mail e WhatsApp
database/migrations       banco do sistema completo (inclui vendas, reprodução e financeiro)
database/seeders          raças e fazenda de demonstração
resources/js/pages        telas em React
resources/js/components/agro   componentes do AgroTrack (Bovino3D, busca, wizard, ícones...)
```

## Perfis de usuário

Cada fazenda tem seus usuários: **Proprietário**, **Gerente**, **Operador** (campo) e **Veterinário**. Um usuário pode ter acesso a várias fazendas e trocar pelo menu lateral. Todas as alterações ficam registradas em **Configurações → Histórico**.
