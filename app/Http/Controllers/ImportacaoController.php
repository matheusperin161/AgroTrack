<?php

namespace App\Http\Controllers;

use App\Models\Importacao;
use App\Services\Importacao\ImportacaoAnimais;
use App\Services\Importacao\InventarioSigen;
use App\Services\Importacao\LeitorPlanilha;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

/**
 * Fluxo: 1) baixar modelo  2) enviar planilha  3) mapear colunas
 *        4) pré-visualizar com validação  5) importar válidas + relatório.
 * Também usado para arquivos exportados do SIGEN+ (tipo "sigen").
 */
class ImportacaoController extends Controller
{
    public function modelo()
    {
        $book = ImportacaoAnimais::modelo();

        return response()->streamDownload(fn () => (new Xlsx($book))->save('php://output'), 'modelo-rebanho-agrotrack.xlsx');
    }

    public function create()
    {
        return Inertia::render('rebanho/importar', [
            'etapa' => 'upload',
            'recentes' => Importacao::latest()->take(5)->get(['id', 'nome_original', 'status', 'importadas', 'recusadas', 'created_at', 'relatorio_recusadas']),
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'arquivo' => ['required', 'file', 'max:20480', 'mimes:xlsx,xls,csv,txt,ods,pdf'],
            'tipo' => ['nullable', 'in:animais,sigen'],
        ], ['arquivo.mimes' => 'Envie uma planilha Excel (.xlsx, .xls), .ods, .csv ou o PDF do inventário do SIGEN+.'], ['arquivo' => 'planilha']);

        $arq = $request->file('arquivo');
        $caminho = $arq->storeAs('importacoes', now()->format('YmdHis').'-'.\Str::random(6).'.'.strtolower($arq->getClientOriginalExtension()), 'local');
        $ehPdf = str_ends_with($caminho, '.pdf');
        try {
            $lido = LeitorPlanilha::ler(Storage::disk('local')->path($caminho));
            if ($ehPdf) {
                $this->completarPropriedade(InventarioSigen::ler(Storage::disk('local')->path($caminho))['unidade']);
            }
        } catch (\RuntimeException $e) {
            return back()->withErrors(['arquivo' => $e->getMessage()]);
        } catch (\Throwable $e) {
            report($e);

            return back()->withErrors(['arquivo' => 'Não consegui ler esta planilha. Confira se o arquivo não está protegido por senha ou corrompido.']);
        }
        if (! $lido['cabecalhos'] || ! $lido['linhas']) {
            return back()->withErrors(['arquivo' => 'A planilha está vazia ou não tem linha de cabeçalho.']);
        }

        $imp = Importacao::create([
            'user_id' => $request->user()->id,
            'tipo' => $ehPdf ? 'sigen' : $request->input('tipo', 'animais'),
            'arquivo' => $caminho,
            'nome_original' => $arq->getClientOriginalName(),
            'cabecalhos' => $lido['cabecalhos'],
            'mapeamento' => ImportacaoAnimais::sugerirMapeamento($lido['cabecalhos']),
            'total_linhas' => count($lido['linhas']),
        ]);

        return redirect()->route('importacao.mapear', $imp);
    }

    /** Preenche código oficial, município e nome da fazenda com o que veio do SIGEN+, sem apagar o que já foi digitado. */
    private function completarPropriedade(array $unidade): void
    {
        $p = PropriedadeAtual::get();
        $dados = array_filter([
            'codigo_estabelecimento' => $p->codigo_estabelecimento ? null : $unidade['codigo'],
            'municipio' => $p->municipio ? null : ($unidade['municipio'] ? mb_convert_case(mb_strtolower($unidade['municipio']), MB_CASE_TITLE) : null),
            'uf' => $unidade['uf'] && ! $p->municipio ? $unidade['uf'] : null,
            'nome' => $p->nome === 'Minha Fazenda' && $unidade['nome'] ? mb_convert_case(mb_strtolower($unidade['nome']), MB_CASE_TITLE) : null,
        ]);
        if ($dados) {
            $p->update($dados);
        }
    }

    public function mapear(Importacao $importacao)
    {
        $lido = LeitorPlanilha::ler(Storage::disk('local')->path($importacao->arquivo));

        return Inertia::render('rebanho/importar', [
            'etapa' => 'mapear',
            'importacao' => $importacao->only(['id', 'nome_original', 'total_linhas', 'cabecalhos', 'mapeamento', 'tipo']),
            'amostra' => array_slice($lido['linhas'], 0, 3),
            'campos' => collect(ImportacaoAnimais::CAMPOS)->map(fn ($c, $k) => ['chave' => $k, 'rotulo' => $c[0], 'obrigatorio' => $c[1]])->values(),
        ]);
    }

    public function validar(Request $request, Importacao $importacao)
    {
        $map = $request->validate(['mapeamento' => ['required', 'array']])['mapeamento'];
        $faltando = collect(ImportacaoAnimais::CAMPOS)->filter(fn ($c, $k) => $c[1] && ($map[$k] ?? null) === null)->map(fn ($c) => $c[0]);
        if ($faltando->isNotEmpty()) {
            return back()->withErrors(['mapeamento' => 'Escolha a coluna de: '.$faltando->join(', ', ' e ').'.']);
        }
        $importacao->update(['mapeamento' => $map, 'status' => 'mapeado']);

        return redirect()->route('importacao.previa', $importacao);
    }

    public function previa(Importacao $importacao)
    {
        $resultado = $this->processar($importacao);

        return Inertia::render('rebanho/importar', [
            'etapa' => 'previa',
            'importacao' => $importacao->only(['id', 'nome_original', 'total_linhas']),
            'linhas' => collect($resultado)->map(fn ($r) => [
                'linha' => $r['linha'],
                'brinco' => $r['dados']['brinco'] ?? '',
                'sexo' => $r['dados']['sexo'] ?? null,
                'data_nascimento' => $r['dados']['data_nascimento'] ?? null,
                'peso' => $r['dados']['peso'] ?? null,
                'nome' => $r['dados']['nome'] ?? null,
                'erros' => $r['erros'],
                'avisos' => $r['avisos'],
            ])->values(),
            'resumo' => [
                'validas' => collect($resultado)->filter(fn ($r) => ! $r['erros'])->count(),
                'com_aviso' => collect($resultado)->filter(fn ($r) => ! $r['erros'] && $r['avisos'])->count(),
                'com_erro' => collect($resultado)->filter(fn ($r) => $r['erros'])->count(),
            ],
        ]);
    }

    public function importar(Importacao $importacao)
    {
        abort_if($importacao->status === 'concluido', 409, 'Esta planilha já foi importada.');
        $servico = new ImportacaoAnimais;
        $resultado = $this->processar($importacao, $servico);
        $criados = $servico->importar($resultado);
        $relatorio = $servico->relatorioRecusadas($resultado, $importacao->cabecalhos);
        $recusadas = collect($resultado)->filter(fn ($r) => $r['erros'])->count();

        $importacao->update([
            'status' => 'concluido', 'importadas' => $criados, 'recusadas' => $recusadas, 'relatorio_recusadas' => $relatorio,
        ]);

        $msg = "{$criados} animal(is) importado(s)!";
        if ($recusadas) {
            $msg .= " {$recusadas} linha(s) recusada(s): baixe o relatório para corrigir.";
        }

        return redirect()->route('importacao.create')->with('sucesso', $msg);
    }

    public function relatorio(Importacao $importacao)
    {
        abort_unless($importacao->relatorio_recusadas, 404);

        return Storage::disk('local')->download($importacao->relatorio_recusadas, 'linhas-recusadas.xlsx');
    }

    private function processar(Importacao $imp, ?ImportacaoAnimais $servico = null): array
    {
        $lido = LeitorPlanilha::ler(Storage::disk('local')->path($imp->arquivo));

        return ($servico ?? new ImportacaoAnimais)->validar($lido['linhas'], $imp->mapeamento ?? []);
    }
}
