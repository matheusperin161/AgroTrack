<?php

namespace App\Http\Controllers;

use App\Models\Contato;
use App\Models\EstoqueMovimento;
use App\Models\Lote;
use App\Models\Produto;
use App\Services\Estoque;
use App\Services\Financeiro;
use App\Support\PropriedadeAtual;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ProdutoController extends Controller
{
    public function index(Request $request)
    {
        $categoria = $request->input('categoria');
        $produtos = Produto::query()
            ->withSum('lotes', 'quantidade')
            ->withMin(['lotes as proxima_validade' => fn ($q) => $q->where('quantidade', '>', 0)], 'validade')
            ->when($categoria, fn ($q) => $q->where('categoria', $categoria))
            ->when($request->input('busca'), fn ($q, $b) => $q->where('nome', 'ilike', "%{$b}%"))
            ->orderBy('nome')->get()
            ->map(fn (Produto $p) => $this->resumo($p));

        $todos = Produto::withSum('lotes', 'quantidade')->withMin(['lotes as proxima_validade' => fn ($q) => $q->where('quantidade', '>', 0)], 'validade')->get()->map(fn ($p) => $this->resumo($p));

        return Inertia::render('estoque/index', [
            'produtos' => $produtos,
            'filtros' => $request->only(['categoria', 'busca']),
            'categorias' => Produto::CATEGORIAS,
            'resumo' => [
                'valor_total' => Estoque::valorTotal(),
                'abaixo_minimo' => $todos->where('situacao', 'baixo')->count(),
                'vencendo' => $todos->where('validade_situacao', 'vencendo')->count(),
                'vencidos' => $todos->where('validade_situacao', 'vencido')->count(),
                'total' => $todos->count(),
            ],
        ]);
    }

    public function create()
    {
        return Inertia::render('estoque/form', ['produto' => null] + $this->opcoes());
    }

    public function store(Request $request)
    {
        $dados = $this->validar($request);
        $inicial = $request->validate([
            'quantidade_inicial' => ['nullable', 'numeric', 'min:0'],
            'custo_unitario' => ['nullable', 'numeric', 'min:0'],
            'lote_fabricante' => ['nullable', 'string', 'max:60'],
            'validade' => ['nullable', 'date'],
            'nota_fiscal' => ['nullable', 'string', 'max:30'],
            'lancar_despesa' => ['boolean'],
            'despesa_paga' => ['boolean'],
            'vencimento' => ['nullable', 'date'],
        ]);
        $produto = Produto::create($dados);
        if (($inicial['quantidade_inicial'] ?? 0) > 0) {
            $mov = Estoque::entrada($produto, [
                'quantidade' => $inicial['quantidade_inicial'],
                'custo_unitario' => $inicial['custo_unitario'] ?? 0,
                'lote_fabricante' => $inicial['lote_fabricante'] ?? null,
                'validade' => $inicial['validade'] ?? null,
                'nota_fiscal' => $inicial['nota_fiscal'] ?? null,
                'contato_id' => $produto->fornecedor_id,
            ]);
            if ($request->boolean('lancar_despesa')) {
                Financeiro::despesaDaCompra($produto, $mov, ['pago' => $request->boolean('despesa_paga', true), 'vencimento' => $inicial['vencimento'] ?? null]);
            }
        }

        return redirect()->route('estoque.show', $produto)->with('sucesso', "{$produto->nome} cadastrado!");
    }

    public function show(Produto $produto)
    {
        $produto->load(['fornecedor:id,nome', 'lotes' => fn ($q) => $q->orderByRaw('quantidade <= 0, validade is null, validade')]);
        $produto->loadSum('lotes', 'quantidade');

        return Inertia::render('estoque/show', [
            'produto' => $this->resumo($produto) + [
                'fabricante' => $produto->fabricante,
                'principio_ativo' => $produto->principio_ativo,
                'fornecedor' => $produto->fornecedor?->nome,
                'dose_padrao' => $produto->dose_padrao,
                'via_padrao' => Produto::VIAS[$produto->via_padrao] ?? null,
                'lotes' => $produto->lotes->map(fn ($l) => [
                    'id' => $l->id, 'lote_fabricante' => $l->lote_fabricante, 'validade' => $l->validade?->toDateString(),
                    'quantidade' => $l->quantidade, 'custo_unitario' => $l->custo_unitario,
                    'situacao' => $this->situacaoValidade($l->validade?->toDateString()),
                ]),
            ],
            'movimentos' => $produto->movimentos()->with(['user:id,name', 'contato:id,nome'])->take(50)->get()->map(fn ($m) => [
                'id' => $m->id, 'data' => $m->data->toDateString(), 'tipo' => $m->tipo, 'motivo' => EstoqueMovimento::MOTIVOS[$m->motivo] ?? $m->motivo,
                'quantidade' => $m->quantidade, 'custo_unitario' => $m->custo_unitario, 'nota_fiscal' => $m->nota_fiscal,
                'observacao' => $m->observacao, 'usuario' => $m->user?->name, 'contato' => $m->contato?->nome,
            ]),
            'opcoes' => [
                'fornecedores' => Contato::whereIn('tipo', ['fornecedor', 'outro'])->orderBy('nome')->get(['id', 'nome']),
                'lotes_animais' => Lote::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
                'motivos_saida' => collect(EstoqueMovimento::MOTIVOS)->except(['compra', 'aplicacao', 'devolucao']),
            ],
        ]);
    }

    public function edit(Produto $produto)
    {
        return Inertia::render('estoque/form', ['produto' => $produto] + $this->opcoes());
    }

    public function update(Request $request, Produto $produto)
    {
        $produto->update($this->validar($request, $produto));

        return redirect()->route('estoque.show', $produto)->with('sucesso', 'Produto atualizado!');
    }

    public function destroy(Produto $produto)
    {
        abort_unless(request()->user()->podeGerenciar(), 403, 'Seu perfil não pode excluir produtos.');
        $produto->delete();

        return redirect()->route('estoque.index')->with('sucesso', "{$produto->nome} excluído.")
            ->with('desfazer', ['url' => route('estoque.restaurar', $produto->id), 'texto' => 'Desfazer']);
    }

    public function restaurar(int $id)
    {
        $p = Produto::withTrashed()->findOrFail($id);
        $p->restore();

        return redirect()->route('estoque.show', $p)->with('sucesso', "{$p->nome} restaurado.");
    }

    public function entrada(Request $request, Produto $produto)
    {
        $dados = $request->validate([
            'quantidade' => ['required', 'numeric', 'gt:0'],
            'custo_unitario' => ['nullable', 'numeric', 'min:0'],
            'lote_fabricante' => ['nullable', 'string', 'max:60'],
            'validade' => ['nullable', 'date'],
            'data' => ['nullable', 'date', 'before_or_equal:today'],
            'nota_fiscal' => ['nullable', 'string', 'max:30'],
            'contato_id' => ['nullable', Rule::exists('contatos', 'id')->where('propriedade_id', PropriedadeAtual::id())],
            'observacao' => ['nullable', 'string', 'max:255'],
            'lancar_despesa' => ['boolean'],
            'despesa_paga' => ['boolean'],
            'vencimento' => ['nullable', 'date'],
        ], [], ['custo_unitario' => 'custo unitário', 'contato_id' => 'fornecedor', 'lote_fabricante' => 'lote do fabricante']);
        $mov = Estoque::entrada($produto, $dados);
        $msg = 'Entrada registrada: +'.Estoque::fmt($dados['quantidade'])." {$produto->unidade}.";
        if ($request->boolean('lancar_despesa') && ($desp = Financeiro::despesaDaCompra($produto, $mov, ['pago' => $request->boolean('despesa_paga', true), 'vencimento' => $dados['vencimento'] ?? null]))) {
            $msg .= ' Despesa de R$ '.number_format($desp->valor, 2, ',', '.').' lançada.';
        }

        return back()->with('sucesso', $msg);
    }

    public function saida(Request $request, Produto $produto)
    {
        $dados = $request->validate([
            'quantidade' => ['required', 'numeric', 'gt:0'],
            'motivo' => ['required', Rule::in(['trato', 'perda', 'vencimento', 'ajuste'])],
            'produto_lote_id' => ['nullable', Rule::exists('produto_lotes', 'id')->where('produto_id', $produto->id)],
            'lote_id' => ['nullable', Rule::exists('lotes', 'id')->where('propriedade_id', PropriedadeAtual::id())],
            'data' => ['nullable', 'date', 'before_or_equal:today'],
            'observacao' => ['nullable', 'string', 'max:255'],
        ], [], ['lote_id' => 'lote de animais']);
        Estoque::saida($produto, (float) $dados['quantidade'], $dados);

        return back()->with('sucesso', 'Saída registrada: -'.Estoque::fmt($dados['quantidade'])." {$produto->unidade}.");
    }

    private function resumo(Produto $p): array
    {
        $saldo = (float) ($p->lotes_sum_quantidade ?? 0);
        $validade = $p->proxima_validade ?? $p->lotes->where('quantidade', '>', 0)->min(fn ($l) => $l->validade?->toDateString());

        return [
            'id' => $p->id,
            'nome' => $p->nome,
            'categoria' => $p->categoria,
            'categoria_rotulo' => Produto::CATEGORIAS[$p->categoria] ?? $p->categoria,
            'unidade' => $p->unidade,
            'saldo' => $saldo,
            'estoque_minimo' => $p->estoque_minimo,
            'custo_medio' => $p->custo_medio,
            'valor' => round($saldo * $p->custo_medio, 2),
            'carencia_dias' => $p->carencia_dias,
            'proxima_validade' => $validade ? substr((string) $validade, 0, 10) : null,
            'situacao' => $saldo <= 0 ? 'zerado' : ($p->estoque_minimo > 0 && $saldo < $p->estoque_minimo ? 'baixo' : 'ok'),
            'validade_situacao' => $this->situacaoValidade($validade ? substr((string) $validade, 0, 10) : null),
            'ativo' => $p->ativo,
        ];
    }

    private function situacaoValidade(?string $data): ?string
    {
        if (! $data) {
            return null;
        }
        $d = Carbon::parse($data);

        return $d->lt(today()) ? 'vencido' : ($d->lte(today()->addDays(30)) ? 'vencendo' : 'ok');
    }

    private function opcoes(): array
    {
        return [
            'categorias' => Produto::CATEGORIAS,
            'unidades' => Produto::UNIDADES,
            'vias' => Produto::VIAS,
            'medicamentos' => Produto::MEDICAMENTOS,
            'fornecedores' => Contato::whereIn('tipo', ['fornecedor', 'outro'])->orderBy('nome')->get(['id', 'nome']),
        ];
    }

    private function validar(Request $request, ?Produto $produto = null): array
    {
        $dados = $request->validate([
            'nome' => ['required', 'string', 'max:120'],
            'categoria' => ['required', Rule::in(array_keys(Produto::CATEGORIAS))],
            'unidade' => ['required', Rule::in(array_keys(Produto::UNIDADES))],
            'fabricante' => ['nullable', 'string', 'max:120'],
            'principio_ativo' => ['nullable', 'string', 'max:120'],
            'fornecedor_id' => ['nullable', Rule::exists('contatos', 'id')->where('propriedade_id', PropriedadeAtual::id())],
            'carencia_dias' => ['nullable', 'integer', 'min:0', 'max:365'],
            'dose_padrao' => ['nullable', 'numeric', 'min:0'],
            'via_padrao' => ['nullable', Rule::in(array_keys(Produto::VIAS))],
            'estoque_minimo' => ['nullable', 'numeric', 'min:0'],
            'ativo' => ['boolean'],
        ], [], ['carencia_dias' => 'carência', 'estoque_minimo' => 'estoque mínimo', 'fornecedor_id' => 'fornecedor']);

        // Em branco chega como null; no banco é zero.
        $dados['carencia_dias'] = (int) ($dados['carencia_dias'] ?? 0);
        $dados['estoque_minimo'] = (float) ($dados['estoque_minimo'] ?? 0);

        return $dados;
    }
}
