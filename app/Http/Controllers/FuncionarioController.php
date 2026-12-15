<?php

namespace App\Http\Controllers;

use App\Models\CategoriaFinanceira;
use App\Models\Funcionario;
use App\Models\LancamentoFinanceiro;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/** Controle de funcionários: cadastro e pagamentos (cada pagamento vira uma despesa de mão de obra). */
class FuncionarioController extends Controller
{
    public function index(Request $request)
    {
        $inativos = $request->boolean('inativos');
        $inicioMes = now()->startOfMonth();

        $funcionarios = Funcionario::where('ativo', ! $inativos)
            ->withSum(['pagamentos as pago_mes' => fn ($q) => $q->where('data', '>=', $inicioMes)], 'valor')
            ->withMax('pagamentos as ultimo_pagamento', 'data')
            ->orderBy('nome')->simplePaginate(40)->withQueryString()
            ->through(fn (Funcionario $f) => $this->resumo($f));

        return Inertia::render('funcionarios/index', [
            'funcionarios' => $funcionarios,
            'inativos' => $inativos,
            'resumo' => [
                'ativos' => Funcionario::where('ativo', true)->count(),
                'folha_mensal' => (float) Funcionario::where('ativo', true)->where('tipo_contrato', 'mensal')->sum('salario'),
                'pago_mes' => (float) LancamentoFinanceiro::where('tipo', 'despesa')->whereNotNull('funcionario_id')->where('data', '>=', $inicioMes)->sum('valor'),
            ],
            'contratos' => Funcionario::CONTRATOS,
        ]);
    }

    public function show(Funcionario $funcionario)
    {
        return Inertia::render('funcionarios/show', [
            'funcionario' => $this->resumo($funcionario) + $funcionario->only(['cpf', 'pix', 'observacoes', 'dia_pagamento']),
            'pagamentos' => $funcionario->pagamentos()->with('categoria:id,nome')->simplePaginate(30)->through(fn ($l) => DespesaController::resumo($l)),
            'totalAno' => (float) $funcionario->pagamentos()->whereYear('data', now()->year)->sum('valor'),
            'tipos' => Funcionario::TIPOS_PAGAMENTO,
            'contratos' => Funcionario::CONTRATOS,
            'formas' => DespesaController::FORMAS,
        ]);
    }

    public function store(Request $request)
    {
        $f = Funcionario::create($this->validar($request));

        return redirect()->route('funcionarios.show', $f)->with('sucesso', "{$f->nome} cadastrado(a)!");
    }

    public function update(Request $request, Funcionario $funcionario)
    {
        $funcionario->update($this->validar($request));

        return back()->with('sucesso', 'Dados salvos!');
    }

    public function destroy(Funcionario $funcionario)
    {
        $funcionario->update(['ativo' => false, 'demissao' => $funcionario->demissao ?? today()]);

        return redirect()->route('funcionarios.index')->with('sucesso', "{$funcionario->nome} marcado(a) como desligado(a). Os pagamentos continuam no histórico.");
    }

    /** Registra um pagamento (salário, vale, diárias...) e lança como despesa de mão de obra. */
    public function pagar(Request $request, Funcionario $funcionario)
    {
        $d = $request->validate([
            'tipo' => ['required', Rule::in(array_keys(Funcionario::TIPOS_PAGAMENTO))],
            'valor' => ['required', 'numeric', 'gt:0'],
            'data' => ['required', 'date'],
            'quantidade' => ['nullable', 'numeric', 'gt:0', 'max:31'],
            'referencia' => ['nullable', 'string', 'max:30'],
            'forma_pagamento' => ['nullable', Rule::in(array_keys(DespesaController::FORMAS))],
            'observacoes' => ['nullable', 'string', 'max:500'],
        ], [], ['quantidade' => 'quantidade de diárias']);

        $rotulo = Funcionario::TIPOS_PAGAMENTO[$d['tipo']];
        LancamentoFinanceiro::create([
            'tipo' => 'despesa',
            'categoria_id' => CategoriaFinanceira::idPorNome('Mão de obra'),
            'descricao' => "{$rotulo}: {$funcionario->nome}".($d['tipo'] === 'diarias' && ! empty($d['quantidade']) ? ' ('.rtrim(rtrim(number_format($d['quantidade'], 1, ',', ''), '0'), ',').' dias)' : ''),
            'referencia' => $d['referencia'] ?? null,
            'quantidade' => $d['quantidade'] ?? null,
            'valor' => $d['valor'],
            'data' => $d['data'],
            'pago_em' => $d['data'],
            'forma_pagamento' => $d['forma_pagamento'] ?? null,
            'observacoes' => $d['observacoes'] ?? null,
            'funcionario_id' => $funcionario->id,
            'origem_type' => Funcionario::class,
            'origem_id' => $funcionario->id,
            'user_id' => $request->user()->id,
        ]);

        return back()->with('sucesso', "{$rotulo} de R$ ".number_format($d['valor'], 2, ',', '.')." para {$funcionario->nome} registrado e lançado em Despesas.");
    }

    private function resumo(Funcionario $f): array
    {
        return [
            'id' => $f->id, 'nome' => $f->nome, 'funcao' => $f->funcao, 'telefone' => $f->telefone,
            'tipo_contrato' => $f->tipo_contrato, 'contrato' => Funcionario::CONTRATOS[$f->tipo_contrato] ?? $f->tipo_contrato,
            'salario' => $f->salario, 'admissao' => $f->admissao?->toDateString(), 'demissao' => $f->demissao?->toDateString(),
            'ativo' => $f->ativo, 'pago_mes' => (float) ($f->pago_mes ?? 0), 'ultimo_pagamento' => $f->ultimo_pagamento ?? null,
        ];
    }

    private function validar(Request $request): array
    {
        return $request->validate([
            'nome' => ['required', 'string', 'max:120'],
            'funcao' => ['nullable', 'string', 'max:80'],
            'telefone' => ['nullable', 'string', 'max:30'],
            'cpf' => ['nullable', 'string', 'max:14'],
            'pix' => ['nullable', 'string', 'max:120'],
            'tipo_contrato' => ['required', Rule::in(array_keys(Funcionario::CONTRATOS))],
            'salario' => ['nullable', 'numeric', 'min:0'],
            'dia_pagamento' => ['nullable', 'integer', 'between:1,31'],
            'admissao' => ['nullable', 'date'],
            'demissao' => ['nullable', 'date', 'after_or_equal:admissao'],
            'ativo' => ['boolean'],
            'observacoes' => ['nullable', 'string', 'max:1000'],
        ], ['demissao.after_or_equal' => 'A data de saída não pode ser antes da admissão.'], ['salario' => 'salário', 'funcao' => 'função']);
    }
}
