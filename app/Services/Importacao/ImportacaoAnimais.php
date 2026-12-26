<?php

namespace App\Services\Importacao;

use App\Models\Animal;
use App\Models\Lote;
use App\Models\Pasto;
use App\Models\Pesagem;
use App\Models\Raca;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

/**
 * Importação de animais de planilha: sugestão de mapeamento, validação
 * linha a linha e gravação somente das linhas válidas.
 */
class ImportacaoAnimais
{
    /** Campos do sistema: chave => [rótulo, obrigatório, sinônimos para auto-mapeamento] */
    public const CAMPOS = [
        'brinco' => ['Número do brinco', true, ['brinco', 'brinco da fazenda', 'n', 'no', 'num', 'numero', 'nº', 'n°', 'identificacao', 'id', 'animal', 'brinco manejo', 'codigo', 'brinco fazenda', 'brinco interno']],
        'brinco_cidasc' => ['Brinco CIDASC', false, ['brinco cidasc', 'cidasc', 'sigen', 'brinco sigen', 'brinco estadual']],
        'tatuagem' => ['Brinco da fazenda (tatuagem)', false, ['tatuagem', 'tattoo']],
        'sisbov' => ['SISBOV / brinco oficial', false, ['sisbov', 'brinco oficial', 'oficial', 'eletronico', 'sisbov n']],
        'nome' => ['Nome / apelido', false, ['nome', 'apelido']],
        'raca' => ['Raça', false, ['raca', 'raça', 'breed', 'grau de sangue', 'gs']],
        'sexo' => ['Sexo', true, ['sexo', 's', 'm/f', 'genero']],
        'data_nascimento' => ['Data de nascimento', false, ['nascimento', 'data nascimento', 'dt nasc', 'data de nascimento', 'nasc', 'dn']],
        'idade_meses' => ['Idade (meses)', false, ['idade', 'idade meses', 'meses', 'idade (meses)']],
        'pelagem' => ['Pelagem / cor', false, ['pelagem', 'cor', 'pelo']],
        'origem' => ['Origem', false, ['origem', 'procedencia']],
        'data_entrada' => ['Data de entrada', false, ['entrada', 'data entrada', 'data compra', 'dt entrada']],
        'valor_compra' => ['Valor de compra (R$)', false, ['valor', 'valor compra', 'preco', 'custo']],
        'gta_entrada' => ['GTA de entrada', false, ['gta', 'gta entrada']],
        'brinco_mae' => ['Brinco da mãe', false, ['mae', 'mãe', 'brinco mae', 'matriz']],
        'brinco_pai' => ['Brinco do pai', false, ['pai', 'brinco pai', 'touro', 'reprodutor']],
        'lote' => ['Lote', false, ['lote', 'grupo']],
        'pasto' => ['Pasto / piquete', false, ['pasto', 'piquete', 'invernada', 'potreiro']],
        'peso' => ['Peso (kg)', false, ['peso', 'peso kg', 'peso atual', 'kg', 'peso entrada']],
        'data_peso' => ['Data do peso', false, ['data peso', 'data pesagem', 'dt pesagem']],
        'observacoes' => ['Observações', false, ['obs', 'observacao', 'observacoes', 'observações', 'anotacoes']],
    ];

    private array $racas = [];

    private array $lotes = [];

    private array $pastos = [];

    public static function normalizar(string $s): string
    {
        return trim(preg_replace('/[^a-z0-9\/ ]+/', ' ', Str::lower(Str::ascii($s))));
    }

    /** Sugere qual coluna da planilha corresponde a cada campo. @return array<string, int|null> */
    public static function sugerirMapeamento(array $cabecalhos): array
    {
        $norm = array_map([self::class, 'normalizar'], $cabecalhos);
        $map = [];
        $usadas = [];
        foreach (self::CAMPOS as $campo => [$rotulo, , $sinonimos]) {
            $melhor = null;
            $melhorScore = 0;
            foreach ($norm as $i => $cab) {
                if (in_array($i, $usadas, true) || $cab === '') {
                    continue;
                }
                // "Brinco CIDASC", "SISBOV" e tatuagem não podem virar o número do brinco
                if ($campo === 'brinco' && preg_match('/cidasc|sigen|sisbov|oficial|estadual|tatuagem|tattoo/', $cab)) {
                    continue;
                }
                foreach (array_merge([self::normalizar($rotulo)], array_map([self::class, 'normalizar'], $sinonimos)) as $sin) {
                    $score = $cab === $sin ? 100 : (str_contains($cab, $sin) && strlen($sin) >= 3 ? 60 + strlen($sin) : 0);
                    if ($score > $melhorScore) {
                        [$melhor, $melhorScore] = [$i, $score];
                    }
                }
            }
            $map[$campo] = $melhor;
            if ($melhor !== null) {
                $usadas[] = $melhor;
            }
        }

        return $map;
    }

    /**
     * Valida todas as linhas. Retorna cada linha com dados normalizados,
     * erros (impedem importar) e avisos (importa assim mesmo).
     */
    public function validar(array $linhas, array $mapeamento): array
    {
        $this->carregarCadastros();
        $existentes = Animal::withTrashed()->pluck('brinco')->map(fn ($b) => Str::lower($b))->flip();
        $existentesCidasc = Animal::withTrashed()->whereNotNull('brinco_cidasc')->pluck('brinco_cidasc')->map(fn ($b) => Str::lower($b))->flip();
        $vistos = [];
        $vistosCidasc = [];
        $resultado = [];

        foreach ($linhas as $n => $linha) {
            $get = fn ($campo) => isset($mapeamento[$campo]) && $mapeamento[$campo] !== null && $mapeamento[$campo] !== ''
                ? ($linha[(int) $mapeamento[$campo]] ?? null) : null;
            $erros = [];
            $avisos = [];
            $d = [];

            $brinco = trim((string) $get('brinco'));
            $brinco = preg_replace('/\.0+$/', '', $brinco); // 1234.0 vindo do Excel
            if ($brinco === '') {
                $erros[] = 'Brinco vazio.';
            } elseif ($existentes->has(Str::lower($brinco))) {
                $erros[] = "O brinco {$brinco} já está cadastrado.";
            } elseif (isset($vistos[Str::lower($brinco)])) {
                $erros[] = "Brinco {$brinco} repetido na planilha (linha ".$vistos[Str::lower($brinco)].').';
            }
            $vistos[Str::lower($brinco)] = $n + 2;
            $d['brinco'] = $brinco;

            $cidasc = preg_replace('/\.0+$/', '', trim((string) $get('brinco_cidasc')));
            if ($cidasc !== '') {
                $k = Str::lower($cidasc);
                if ($existentesCidasc->has($k)) {
                    $erros[] = "O brinco CIDASC {$cidasc} já está em outro animal.";
                } elseif (isset($vistosCidasc[$k])) {
                    $erros[] = "Brinco CIDASC {$cidasc} repetido na planilha (linha {$vistosCidasc[$k]}).";
                }
                $vistosCidasc[$k] = $n + 2;
            }

            $d['sexo'] = self::sexo($get('sexo'));
            if (! $d['sexo']) {
                $erros[] = 'Sexo inválido ou vazio (use M ou F, Macho ou Fêmea).';
            }

            $nasc = $get('data_nascimento');
            if ($nasc !== null && $nasc !== '') {
                $dt = self::data($nasc);
                if (! $dt) {
                    $erros[] = "Data de nascimento inválida: \"{$nasc}\" (use dd/mm/aaaa).";
                } elseif ($dt->isFuture()) {
                    $erros[] = 'Data de nascimento no futuro.';
                } else {
                    $d['data_nascimento'] = $dt->toDateString();
                }
            } elseif (is_numeric($idade = $get('idade_meses'))) {
                $d['data_nascimento'] = today()->subMonths((int) $idade)->toDateString();
                $d['nascimento_estimado'] = true;
            } else {
                $avisos[] = 'Sem data de nascimento: a categoria não poderá ser calculada.';
            }

            if ($r = trim((string) $get('raca'))) {
                $racaId = $this->racas[self::normalizar($r)] ?? null;
                if ($racaId) {
                    $d['raca_id'] = $racaId;
                } else {
                    $avisos[] = "Raça \"{$r}\" não encontrada: o animal ficará sem raça.";
                }
            }

            foreach (['lote' => 'lotes', 'pasto' => 'pastos'] as $campo => $lista) {
                if ($v = trim((string) $get($campo))) {
                    if (isset($this->{$lista}[self::normalizar($v)])) {
                        $d[$campo.'_id'] = $this->{$lista}[self::normalizar($v)];
                    } else {
                        $d['_novo_'.$campo] = $v;
                        $avisos[] = ucfirst($campo)." \"{$v}\" não existe e será criado.";
                    }
                }
            }

            if (($peso = $get('peso')) !== null && $peso !== '') {
                $p = self::numero($peso);
                if ($p === null || $p <= 0 || $p > 1500) {
                    $erros[] = "Peso inválido: \"{$peso}\".";
                } else {
                    $d['peso'] = $p;
                    $dp = $get('data_peso') ? self::data($get('data_peso')) : null;
                    $d['data_peso'] = ($dp ?? today())->toDateString();
                }
            }

            if (($v = $get('valor_compra')) !== null && $v !== '') {
                $d['valor_compra'] = self::numero($v);
            }
            if ($de = $get('data_entrada')) {
                $dt = self::data($de);
                $dt ? $d['data_entrada'] = $dt->toDateString() : $avisos[] = "Data de entrada inválida: \"{$de}\" (ignorada).";
            }
            $origem = self::normalizar((string) $get('origem'));
            $d['origem'] = str_contains($origem, 'compr') ? 'comprado' : (str_contains($origem, 'transf') ? 'transferido' : 'nascido');

            foreach (['brinco_cidasc', 'tatuagem', 'sisbov', 'nome', 'pelagem', 'gta_entrada', 'observacoes', 'brinco_mae', 'brinco_pai'] as $c) {
                $v = $get($c);
                if ($v !== null && $v !== '') {
                    $d[$c] = preg_replace('/\.0+$/', '', trim((string) $v));
                }
            }

            $resultado[] = [
                'linha' => $n + 2,
                'dados' => $d,
                'erros' => $erros,
                'avisos' => $avisos,
                'original' => $linha,
            ];
        }

        // Mãe/pai: podem estar no banco ou na própria planilha
        $brincosPlanilha = collect($resultado)->filter(fn ($r) => ! $r['erros'])->pluck('dados.brinco')->map(fn ($b) => Str::lower($b))->flip();
        foreach ($resultado as &$r) {
            foreach (['brinco_mae' => 'mãe', 'brinco_pai' => 'pai'] as $campo => $rot) {
                if (! empty($r['dados'][$campo])) {
                    $b = Str::lower($r['dados'][$campo]);
                    if (! $existentes->has($b) && ! $brincosPlanilha->has($b)) {
                        $r['avisos'][] = "Brinco da {$rot} {$r['dados'][$campo]} não encontrado: vínculo ignorado.";
                        unset($r['dados'][$campo]);
                    }
                }
            }
        }

        return $resultado;
    }

    /** Grava as linhas válidas. Retorna quantos animais foram criados. */
    public function importar(array $validadas): int
    {
        $validas = array_filter($validadas, fn ($r) => empty($r['erros']));

        return DB::transaction(function () use ($validas) {
            $criados = [];
            foreach ($validas as $r) {
                $d = $r['dados'];
                foreach (['lote' => Lote::class, 'pasto' => Pasto::class] as $campo => $model) {
                    if (! empty($d['_novo_'.$campo])) {
                        $chave = self::normalizar($d['_novo_'.$campo]);
                        $lista = $campo.'s';
                        $this->{$lista}[$chave] ??= $model::create(['nome' => $d['_novo_'.$campo]])->id;
                        $d[$campo.'_id'] = $this->{$lista}[$chave];
                    }
                }
                $animal = Animal::create(collect($d)->only([
                    'brinco', 'brinco_cidasc', 'tatuagem', 'sisbov', 'nome', 'raca_id', 'sexo', 'data_nascimento', 'nascimento_estimado',
                    'pelagem', 'origem', 'data_entrada', 'valor_compra', 'gta_entrada', 'lote_id', 'pasto_id', 'observacoes',
                ])->all() + ['peso_entrada_kg' => $d['peso'] ?? null]);
                if (! empty($d['peso'])) {
                    Pesagem::create([
                        'animal_id' => $animal->id, 'data' => $d['data_peso'], 'peso_kg' => $d['peso'],
                        'tipo' => 'entrada', 'fonte' => 'importacao', 'user_id' => auth()->id(),
                    ]);
                }
                $criados[Str::lower($animal->brinco)] = [$animal, $d];
            }

            // Vínculos de genealogia depois que todos existem
            $porBrinco = Animal::pluck('id', 'brinco')->mapWithKeys(fn ($id, $b) => [Str::lower($b) => $id]);
            foreach ($criados as [$animal, $d]) {
                $upd = [];
                if (! empty($d['brinco_mae'])) {
                    $upd['mae_id'] = $porBrinco[Str::lower($d['brinco_mae'])] ?? null;
                }
                if (! empty($d['brinco_pai'])) {
                    $upd['pai_id'] = $porBrinco[Str::lower($d['brinco_pai'])] ?? null;
                }
                if ($upd) {
                    $animal->update(array_filter($upd));
                }
            }

            return count($criados);
        });
    }

    /** Gera xlsx com as linhas recusadas e o motivo. Retorna o caminho relativo no disco local. */
    public function relatorioRecusadas(array $validadas, array $cabecalhos): ?string
    {
        $recusadas = array_values(array_filter($validadas, fn ($r) => ! empty($r['erros'])));
        if (! $recusadas) {
            return null;
        }
        $sheet = (new Spreadsheet)->getActiveSheet()->setTitle('Recusadas');
        $sheet->fromArray(array_merge(['Linha', 'Motivo'], $cabecalhos), null, 'A1');
        foreach ($recusadas as $i => $r) {
            $sheet->fromArray(array_merge([$r['linha'], implode(' ', $r['erros'])], $r['original']), null, 'A'.($i + 2));
        }
        $sheet->getStyle('A1:'.$sheet->getHighestColumn().'1')->getFont()->setBold(true);
        $sheet->getStyle('B2:B'.(count($recusadas) + 1))->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('FDE2E1');
        foreach (range(1, count($cabecalhos) + 2) as $c) {
            $sheet->getColumnDimensionByColumn($c)->setAutoSize(true);
        }
        $rel = 'importacoes/recusadas-'.now()->format('Ymd-His').'-'.Str::random(6).'.xlsx';
        @mkdir(storage_path('app/private/importacoes'), 0775, true);
        (new Xlsx($sheet->getParent()))->save(storage_path('app/private/'.$rel));

        return $rel;
    }

    /** Planilha modelo com as colunas certas e uma linha de exemplo. */
    public static function modelo(): Spreadsheet
    {
        $book = new Spreadsheet;
        $s = $book->getActiveSheet()->setTitle('Animais');
        $cols = ['Número do brinco', 'Brinco CIDASC', 'Tatuagem', 'SISBOV', 'Nome', 'Raça', 'Sexo', 'Data de nascimento', 'Pelagem', 'Origem', 'Data de entrada',
            'Valor de compra', 'GTA de entrada', 'Brinco da mãe', 'Brinco do pai', 'Lote', 'Pasto', 'Peso (kg)', 'Data do peso', 'Observações'];
        $s->fromArray($cols, null, 'A1');
        $s->fromArray(['1001', '', 'A15', '105420001234567', 'Mimosa', 'Nelore', 'F', '15/03/2024', 'Branca', 'Nascido', '', '', '', '', '', 'Recria', 'Pasto 1', '320', today()->format('d/m/Y'), 'Exemplo: apague esta linha'], null, 'A2');
        $s->getStyle('A1:T1')->getFont()->setBold(true)->getColor()->setRGB('FFFFFF');
        $s->getStyle('A1:T1')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('0B3D1E');
        $s->getStyle('A2:T2')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('D9E7C4');
        $s->getStyle('A:C')->getNumberFormat()->setFormatCode('@');
        foreach (range('A', 'T') as $c) {
            $s->getColumnDimension($c)->setAutoSize(true);
        }
        $ajuda = $book->createSheet()->setTitle('Como preencher');
        $ajuda->fromArray([
            ['Coluna', 'Como preencher'],
            ['Número do brinco', 'Obrigatório. Número único do animal na fazenda (o brinco de manejo).'],
            ['Brinco CIDASC', 'Opcional. Brinco oficial da CIDASC, como está no SIGEN+.'],
            ['Tatuagem', 'Opcional. Brinco da fazenda: a tatuagem do animal.'],
            ['Sexo', 'Obrigatório. M ou F (também aceita Macho/Fêmea).'],
            ['Data de nascimento', 'dd/mm/aaaa. Se não souber, deixe vazio.'],
            ['Raça', 'Nome da raça como está no sistema (ex.: Nelore, Angus).'],
            ['Origem', 'Nascido, Comprado ou Transferido.'],
            ['Brinco da mãe / pai', 'Brinco de animal já cadastrado ou na mesma planilha.'],
            ['Lote / Pasto', 'Se não existir, será criado.'],
            ['Peso (kg)', 'Gera a primeira pesagem do animal.'],
        ]);
        $ajuda->getStyle('A1:B1')->getFont()->setBold(true);
        $ajuda->getColumnDimension('A')->setWidth(24);
        $ajuda->getColumnDimension('B')->setWidth(70);
        $book->setActiveSheetIndex(0);

        return $book;
    }

    // ---------- helpers ----------
    private function carregarCadastros(): void
    {
        foreach (Raca::all(['id', 'nome', 'slug']) as $r) {
            $this->racas[self::normalizar($r->nome)] = $r->id;
            $this->racas[self::normalizar($r->slug)] = $r->id;
        }
        $this->lotes = Lote::pluck('id', 'nome')->mapWithKeys(fn ($id, $n) => [self::normalizar($n) => $id])->all();
        $this->pastos = Pasto::pluck('id', 'nome')->mapWithKeys(fn ($id, $n) => [self::normalizar($n) => $id])->all();
    }

    public static function sexo($v): ?string
    {
        $v = self::normalizar((string) $v);

        return match (true) {
            in_array($v, ['m', 'macho', 'masculino', 'boi', 'touro', 'garrote', 'bezerro'], true) => 'M',
            in_array($v, ['f', 'femea', 'feminino', 'vaca', 'novilha', 'bezerra'], true) => 'F',
            default => null,
        };
    }

    public static function data($v): ?Carbon
    {
        if ($v instanceof \DateTimeInterface) {
            return Carbon::instance($v);
        }
        $v = trim((string) $v);
        if (is_numeric($v) && (float) $v > 20000 && (float) $v < 80000) { // serial do Excel
            return Carbon::createFromDate(1899, 12, 30)->addDays((int) $v)->startOfDay();
        }
        foreach (['Y-m-d', 'd/m/Y', 'd/m/y', 'd-m-Y', 'd.m.Y', 'm/Y'] as $fmt) {
            try {
                $d = Carbon::createFromFormat('!'.$fmt, $v);
                if ($d && $d->format($fmt) === $v || ($d && $fmt === 'd/m/Y' && preg_match('#^\d{1,2}/\d{1,2}/\d{4}$#', $v))) {
                    return $d->startOfDay();
                }
            } catch (\Throwable) {
            }
        }

        return null;
    }

    public static function numero($v): ?float
    {
        if (is_numeric($v)) {
            return (float) $v;
        }
        $v = preg_replace('/[^\d,.\-]/', '', (string) $v);
        if (str_contains($v, ',')) {
            $v = str_replace(['.', ','], ['', '.'], $v);
        }

        return is_numeric($v) ? (float) $v : null;
    }
}
