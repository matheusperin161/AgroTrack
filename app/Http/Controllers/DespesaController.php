<?php

namespace App\Http\Controllers;

use App\Models\CategoriaFinanceira;
use App\Models\Contato;
use App\Models\Funcionario;
use App\Models\LancamentoFinanceiro;
use App\Models\Lote;
use App\Services\LeitorDocumentoFiscal;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/** Controle de despesas: lançamentos manuais, compras do estoque e pagamentos de funcionários. */
class DespesaController extends Controller
{
    public function index(Request $request)
    {
        $mes = preg_match('/^\d{4}-\d{2}$/', (string) $request->input('mes')) ? $request->input('mes') : now()->format('Y-m');
        $inicio = Carbon::parse($mes.'-01')->startOfMonth();
        $fim = $inicio->copy()->endOfMonth();
        $filtros = ['mes' => $mes] + $request->only(['categoria_id', 'situacao', 'busca']);

        $doMes = LancamentoFinanceiro::where('lancamentos_financeiros.tipo', 'despesa')->whereBetween('data', [$inicio, $fim]);

        $lista = (clone $doMes)->with(['categoria:id,nome', 'funcionario:id,nome', 'contato:id,nome'])
            ->when($filtros['categoria_id'] ?? null, fn ($q, $c) => $q->where('categoria_id', $c))
            ->when(($filtros['situacao'] ?? null) === 'pagas', fn ($q) => $q->whereNotNull('pago_em'))
            ->when(($filtros['situacao'] ?? null) === 'a_pagar', fn ($q) => $q->whereNull('pago_em'))
            ->when($filtros['busca'] ?? null, fn ($q, $b) => $q->where('descricao', 'ilike', "%{$b}%"))
            ->latest('data')->latest('id')
            ->simplePaginate(30)->withQueryString()
            ->through(fn (LancamentoFinanceiro $l) => $this->resumo($l));

        $porCategoria = (clone $doMes)->leftJoin('categorias_financeiras as c', 'c.id', '=', 'lancamentos_financeiros.categoria_id')
            ->selectRaw("coalesce(c.nome, 'Sem categoria') as nome, sum(valor) as total")
            ->groupBy('c.nome')->orderByDesc('total')->get()->map(fn ($r) => ['nome' => $r->nome, 'total' => (float) $r->total]);

        $ultimos = collect(range(5, 0))->map(function ($i) use ($inicio) {
            $m = $inicio->copy()->subMonths($i);

            return ['mes' => $m->format('Y-m'), 'total' => (float) LancamentoFinanceiro::where('lancamentos_financeiros.tipo', 'despesa')->whereBetween('data', [$m->copy()->startOfMonth(), $m->copy()->endOfMonth()])->sum('valor')];
        });

        return Inertia::render('despesas/index', [
            'despesas' => $lista,
            'filtros' => $filtros,
            'resumo' => [
                'total' => (float) (clone $doMes)->sum('valor'),
                'pago' => (float) (clone $doMes)->whereNotNull('pago_em')->sum('valor'),
                'a_pagar' => (float) (clone $doMes)->whereNull('pago_em')->sum('valor'),
                'vencidas' => (float) LancamentoFinanceiro::where('lancamentos_financeiros.tipo', 'despesa')->whereNull('pago_em')->where('vencimento', '<', today())->sum('valor'),
            ],
            'porCategoria' => $porCategoria,
            'ultimosMeses' => $ultimos,
            'opcoes' => $this->opcoes(),
        ]);
    }

    public function store(Request $request)
    {
        $l = LancamentoFinanceiro::create($this->validar($request) + ['tipo' => 'despesa', 'user_id' => $request->user()->id]);

        return back()->with('sucesso', 'Despesa de R$ '.number_format($l->valor, 2, ',', '.').' lançada!');
    }

    public function update(Request $request, LancamentoFinanceiro $despesa)
    {
        abort_unless($despesa->tipo === 'despesa', 404);
        $despesa->update($this->validar($request));

        return back()->with('sucesso', 'Despesa atualizada!');
    }

    /** Lê o QR code / código de barras que a câmera capturou e devolve os campos sugeridos. */
    public function lerCodigo(Request $request, LeitorDocumentoFiscal $leitor)
    {
        $d = $request->validate(['codigo' => ['required', 'string', 'max:2000']]);

        return response()->json($leitor->ler($d['codigo']));
    }

    public function pagar(LancamentoFinanceiro $despesa)
    {
        abort_unless($despesa->tipo === 'despesa', 404);
        $despesa->update(['pago_em' => $despesa->pago_em ? null : today()]);

        return back()->with('sucesso', $despesa->pago_em ? 'Marcada como paga.' : 'Marcada como a pagar.');
    }

    public function destroy(LancamentoFinanceiro $despesa)
    {
        abort_unless($despesa->tipo === 'despesa', 404);
        $despesa->delete();

        return back()->with('sucesso', 'Despesa excluída.');
    }

    public function categoria(Request $request)
    {
        $d = $request->validate(['nome' => ['required', 'string', 'max:60']]);
        CategoriaFinanceira::firstOrCreate(['propriedade_id' => PropriedadeAtual::id(), 'nome' => $d['nome'], 'tipo' => 'despesa']);

        return back()->with('sucesso', "Categoria {$d['nome']} criada.");
    }

    public static function resumo(LancamentoFinanceiro $l): array
    {
        return [
            'id' => $l->id, 'descricao' => $l->descricao, 'referencia' => $l->referencia, 'valor' => $l->valor,
            'data' => $l->data->toDateString(), 'vencimento' => $l->vencimento?->toDateString(), 'pago_em' => $l->pago_em?->toDateString(),
            'categoria_id' => $l->categoria_id, 'categoria' => $l->categoria?->nome,
            'funcionario_id' => $l->funcionario_id, 'funcionario' => $l->funcionario?->nome,
            'contato_id' => $l->contato_id, 'contato' => $l->contato?->nome, 'lote_id' => $l->lote_id,
            'forma_pagamento' => $l->forma_pagamento, 'observacoes' => $l->observacoes,
            'automatica' => $l->origem_type !== null, 'quantidade' => $l->quantidade,
        ];
    }

    private function opcoes(): array
    {
        return [
            'categorias' => CategoriaFinanceira::visiveis('despesa')->get(['id', 'nome']),
            'funcionarios' => Funcionario::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'contatos' => Contato::orderBy('nome')->get(['id', 'nome']),
            'lotes' => Lote::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'formas' => self::FORMAS,
        ];
    }

    public const FORMAS = ['pix' => 'Pix', 'dinheiro' => 'Dinheiro', 'boleto' => 'Boleto', 'cartao' => 'Cartão', 'transferencia' => 'Transferência', 'cheque' => 'Cheque', 'prazo' => 'A prazo'];

    private function validar(Request $request): array
    {
        $prop = PropriedadeAtual::id();
        $d = $request->validate([
            'descricao' => ['required', 'string', 'max:255'],
            'valor' => ['required', 'numeric', 'gt:0'],
            'data' => ['required', 'date'],
            'categoria_id' => ['nullable', Rule::exists('categorias_financeiras', 'id')->where(fn ($q) => $q->whereNull('propriedade_id')->orWhere('propriedade_id', $prop))],
            'pago' => ['boolean'],
            'vencimento' => ['nullable', 'date'],
            'forma_pagamento' => ['nullable', Rule::in(array_keys(self::FORMAS))],
            'funcionario_id' => ['nullable', Rule::exists('funcionarios', 'id')->where('propriedade_id', $prop)],
            'contato_id' => ['nullable', Rule::exists('contatos', 'id')->where('propriedade_id', $prop)],
            'lote_id' => ['nullable', Rule::exists('lotes', 'id')->where('propriedade_id', $prop)],
            'contato_nome' => ['nullable', 'string', 'max:120'],
            'contato_documento' => ['nullable', 'string', 'max:20'],
            'referencia' => ['nullable', 'string', 'max:60'],
            'observacoes' => ['nullable', 'string', 'max:1000'],
        ], [], ['descricao' => 'descrição', 'categoria_id' => 'categoria', 'contato_nome' => 'fornecedor']);
        if ($request->has('contato_nome')) {
            $d['contato_id'] = Contato::resolver(null, $d['contato_nome'] ?? null, 'fornecedor', $d['contato_documento'] ?? null);
        }
        unset($d['contato_nome'], $d['contato_documento']);
        $pago = $request->boolean('pago', true);
        $d['pago_em'] = $pago ? ($d['data']) : null;
        $d['vencimento'] = $pago ? null : ($d['vencimento'] ?? $d['data']);
        unset($d['pago']);

        return $d;
    }
}
