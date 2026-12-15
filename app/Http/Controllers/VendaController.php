<?php

namespace App\Http\Controllers;

use App\Models\Animal;
use App\Models\Contato;
use App\Models\LancamentoFinanceiro;
use App\Models\Lote;
use App\Models\Venda;
use App\Services\Exportacao;
use App\Services\Vendas;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class VendaController extends Controller
{
    public function index()
    {
        $ano = now()->year;
        $doAno = Venda::where('status', 'concluida')->whereYear('data', $ano);

        return Inertia::render('vendas/index', [
            'vendas' => Venda::with('comprador:id,nome')->latest('data')->latest('id')->simplePaginate(20)
                ->through(fn (Venda $v) => $this->resumo($v)),
            'resumo' => [
                'ano' => $ano,
                'receita' => (float) (clone $doAno)->sum('valor_liquido'),
                'cabecas' => (int) (clone $doAno)->sum('quantidade_animais'),
                'arrobas' => (float) (clone $doAno)->sum('arrobas'),
                'preco_medio_arroba' => (float) (clone $doAno)->whereNotNull('preco_arroba')->avg('preco_arroba'),
                'a_receber' => (float) LancamentoFinanceiro::where('tipo', 'receita')->whereNotNull('venda_id')->whereNull('pago_em')->sum('valor'),
            ],
        ]);
    }

    public function create(Request $request)
    {
        $prop = PropriedadeAtual::get();
        $animais = Animal::ativos()->with(['raca:id,nome', 'lote:id,nome', 'ultimaPesagem'])->orderByRaw('length(brinco), brinco')->get();
        $carencia = Vendas::emCarencia($animais->pluck('id')->all(), today())->keyBy('animal_id');

        return Inertia::render('vendas/form', [
            'animais' => $animais->map(fn (Animal $a) => [
                'id' => $a->id, 'brinco' => $a->brinco, 'brinco_cidasc' => $a->brinco_cidasc, 'nome' => $a->nome, 'sexo' => $a->sexo,
                'categoria' => $a->categoria_rotulo, 'raca' => $a->raca?->nome, 'lote_id' => $a->lote_id, 'lote' => $a->lote?->nome,
                'peso' => $a->peso_atual ? (float) $a->peso_atual : null, 'pesado_em' => $a->ultimaPesagem?->data?->toDateString(),
                'carencia' => $carencia[$a->id] ?? null,
            ]),
            'preSelecionados' => array_map('intval', (array) $request->input('ids', [])),
            'lotes' => Lote::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'compradores' => Contato::whereIn('tipo', ['comprador', 'frigorifico', 'leilao', 'produtor', 'outro'])->orderBy('nome')->get(['id', 'nome', 'tipo']),
            'padroes' => [
                'preco_arroba' => (float) ($prop->cotacao_arroba ?? 0) ?: null,
                'rendimento' => (float) ($prop->rendimento_carcaca_padrao ?? 50),
                'funrural' => Vendas::FUNRURAL_PADRAO,
            ],
            'tipos' => Vendas::TIPOS,
            'formas' => DespesaController::FORMAS,
        ]);
    }

    public function store(Request $request)
    {
        $prop = PropriedadeAtual::id();
        $tipo = $request->input('tipo_venda');
        $d = $request->validate([
            'data' => ['required', 'date', 'before_or_equal:today'],
            'tipo_venda' => ['required', Rule::in(array_keys(Vendas::TIPOS))],
            'itens' => ['required', 'array', 'min:1'],
            'itens.*.animal_id' => ['required', 'integer', Rule::exists('animais', 'id')->where('propriedade_id', $prop)],
            'itens.*.peso_kg' => ['nullable', 'numeric', 'min:0', 'max:2000'],
            'comprador_id' => ['nullable', Rule::exists('contatos', 'id')->where('propriedade_id', $prop)],
            'comprador_nome' => ['nullable', 'string', 'max:120'],
            'comprador_documento' => ['nullable', 'string', 'max:20'],
            'comprador_cidade' => ['nullable', 'string', 'max:80'],
            'preco_cabeca' => [Rule::requiredIf($tipo === 'cabeca'), 'nullable', 'numeric', 'gt:0'],
            'preco_kg' => [Rule::requiredIf($tipo === 'peso_vivo'), 'nullable', 'numeric', 'gt:0'],
            'preco_arroba' => [Rule::requiredIf($tipo === 'rendimento_carcaca'), 'nullable', 'numeric', 'gt:0'],
            'peso_vivo_fazenda_kg' => ['nullable', 'numeric', 'min:0'],
            'peso_vivo_embarque_kg' => ['nullable', 'numeric', 'min:0'],
            'quebra_percentual' => ['nullable', 'numeric', 'between:0,20'],
            'peso_carcaca_fria_kg' => ['nullable', 'numeric', 'min:0'],
            'rendimento_esperado' => ['nullable', 'numeric', 'between:30,70'],
            'funrural_percentual' => ['nullable', 'numeric', 'between:0,10'],
            'desconto_frete' => ['nullable', 'numeric', 'min:0'],
            'desconto_comissao' => ['nullable', 'numeric', 'min:0'],
            'outros_descontos' => ['nullable', 'numeric', 'min:0'],
            'bonificacoes' => ['nullable', 'numeric', 'min:0'],
            'bonificacao_descricao' => ['nullable', 'string', 'max:255'],
            'forma_pagamento' => ['nullable', Rule::in(array_keys(DespesaController::FORMAS))],
            'prazo_dias' => ['nullable', 'integer', 'min:0', 'max:365'],
            'gta' => ['nullable', 'string', 'max:30'],
            'nota_fiscal' => ['nullable', 'string', 'max:30'],
            'observacoes' => ['nullable', 'string', 'max:2000'],
            'confirmar_carencia' => ['boolean'],
        ], [
            'itens.required' => 'Escolha pelo menos um animal.',
            'preco_cabeca.required' => 'Informe o preço por cabeça.',
            'preco_kg.required' => 'Informe o preço por kg.',
            'preco_arroba.required' => 'Informe o preço da arroba.',
        ], ['comprador_id' => 'comprador', 'comprador_nome' => 'comprador', 'gta' => 'GTA']);

        $d['comprador_id'] = Contato::resolver($d['comprador_id'] ?? null, $d['comprador_nome'] ?? null, 'comprador', $d['comprador_documento'] ?? null, ['cidade' => $d['comprador_cidade'] ?? null]);
        unset($d['comprador_nome'], $d['comprador_documento'], $d['comprador_cidade']);

        $venda = Vendas::registrar($d);

        return redirect()->route('vendas.show', $venda)->with('sucesso', 'Venda registrada! '.$venda->quantidade_animais.' animal(is) saíram do rebanho.');
    }

    public function show(Venda $venda)
    {
        $venda->load(['comprador:id,nome,cpf_cnpj,cidade,uf', 'itens.animal.raca:id,nome']);

        return Inertia::render('vendas/show', [
            'venda' => $this->resumo($venda) + $venda->toArray() + [
                'itens' => $venda->itens->map(fn ($i) => [
                    'id' => $i->id, 'animal_id' => $i->animal_id, 'brinco' => $i->animal?->brinco, 'brinco_cidasc' => $i->animal?->brinco_cidasc,
                    'sexo' => $i->animal?->sexo, 'raca' => $i->animal?->raca?->nome, 'peso' => $i->peso_vivo_fazenda_kg ? (float) $i->peso_vivo_fazenda_kg : null, 'valor' => (float) $i->valor,
                ]),
            ],
            'tipos' => Vendas::TIPOS,
        ]);
    }

    public function cancelar(Venda $venda)
    {
        abort_unless($venda->status === 'concluida', 422);
        Vendas::cancelar($venda);

        return redirect()->route('vendas.show', $venda)->with('sucesso', 'Venda cancelada. Os animais voltaram para o rebanho.');
    }

    public function romaneio(Venda $venda)
    {
        $venda->load(['comprador', 'itens.animal.raca']);

        return Exportacao::pdf('pdf.romaneio', ['titulo' => 'Romaneio de venda', 'venda' => $venda, 'tipos' => Vendas::TIPOS, 'propriedade' => PropriedadeAtual::get()], "romaneio-venda-{$venda->id}.pdf");
    }

    private function resumo(Venda $v): array
    {
        return [
            'id' => $v->id, 'data' => $v->data->toDateString(), 'comprador' => $v->comprador?->nome, 'tipo_venda' => $v->tipo_venda,
            'tipo_rotulo' => Vendas::TIPOS[$v->tipo_venda] ?? $v->tipo_venda, 'status' => $v->status,
            'quantidade_animais' => $v->quantidade_animais, 'valor_bruto' => $v->valor_bruto, 'valor_liquido' => $v->valor_liquido,
            'arrobas' => $v->arrobas, 'preco_arroba' => $v->preco_arroba, 'vencimento' => $v->vencimento?->toDateString(),
            'carencia_confirmada' => $v->carencia_confirmada,
        ];
    }
}
