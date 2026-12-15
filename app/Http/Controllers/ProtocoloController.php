<?php

namespace App\Http\Controllers;

use App\Models\Procedimento;
use App\Models\Produto;
use App\Models\Protocolo;
use App\Services\Sanidade;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/** Calendário sanitário: regras que geram pendências automaticamente. */
class ProtocoloController extends Controller
{
    public function index()
    {
        return Inertia::render('sanidade/protocolos', [
            'protocolos' => Protocolo::with('produto:id,nome')->withCount(['pendencias as abertas_count' => fn ($q) => $q->where('status', 'pendente')])
                ->orderBy('nome')->get()->map(fn ($p) => $p->toArray() + [
                    'acao_rotulo' => $p->acao === 'aplicacao' ? ($p->produto?->nome ?? 'Produto') : (Procedimento::TIPOS[$p->procedimento_tipo] ?? ''),
                ]),
            'produtos' => Produto::where('ativo', true)->whereIn('categoria', Produto::MEDICAMENTOS)->orderBy('nome')->get(['id', 'nome']),
            'procedimentos' => Procedimento::TIPOS,
        ]);
    }

    public function store(Request $request)
    {
        $p = Protocolo::create($this->validar($request));
        $n = Sanidade::gerarPendencias($p);

        return back()->with('sucesso', "Protocolo criado! {$n} pendência(s) gerada(s).");
    }

    public function update(Request $request, Protocolo $protocolo)
    {
        $protocolo->update($this->validar($request));
        $n = $protocolo->ativo ? Sanidade::gerarPendencias($protocolo) : 0;

        return back()->with('sucesso', 'Protocolo atualizado!'.($n ? " {$n} nova(s) pendência(s)." : ''));
    }

    public function destroy(Protocolo $protocolo)
    {
        $protocolo->pendencias()->where('status', 'pendente')->update(['status' => 'cancelada']);
        $protocolo->delete();

        return back()->with('sucesso', 'Protocolo excluído e pendências abertas canceladas.');
    }

    private function validar(Request $request): array
    {
        $d = $request->validate([
            'nome' => ['required', 'string', 'max:120'],
            'descricao' => ['nullable', 'string', 'max:500'],
            'acao' => ['required', Rule::in(['aplicacao', 'procedimento'])],
            'produto_id' => ['nullable', 'required_if:acao,aplicacao', Rule::exists('produtos', 'id')->where('propriedade_id', PropriedadeAtual::id())],
            'procedimento_tipo' => ['nullable', 'required_if:acao,procedimento', Rule::in(array_keys(Procedimento::TIPOS))],
            'sexo' => ['nullable', Rule::in(['M', 'F'])],
            'idade_min_meses' => ['nullable', 'integer', 'min:0', 'max:300'],
            'idade_max_meses' => ['nullable', 'integer', 'min:0', 'max:300', 'gte:idade_min_meses'],
            'reforco_dias' => ['nullable', 'integer', 'min:1', 'max:730'],
            'repetir_dias' => ['nullable', 'integer', 'min:1', 'max:1460'],
            'meses_campanha' => ['nullable', 'array'],
            'meses_campanha.*' => ['integer', 'between:1,12'],
            'ativo' => ['boolean'],
        ], [
            'produto_id.required_if' => 'Escolha o produto a aplicar.',
            'procedimento_tipo.required_if' => 'Escolha o procedimento.',
            'idade_max_meses.gte' => 'A idade máxima deve ser maior que a mínima.',
        ]);
        $d['idade_min_dias'] = isset($d['idade_min_meses']) ? (int) round($d['idade_min_meses'] * 30.44) : null;
        $d['idade_max_dias'] = isset($d['idade_max_meses']) ? (int) round(($d['idade_max_meses'] + 1) * 30.44) - 1 : null;
        $d['meses_campanha'] = ! empty($d['meses_campanha']) ? implode(',', $d['meses_campanha']) : null;
        unset($d['idade_min_meses'], $d['idade_max_meses']);

        return $d;
    }
}
