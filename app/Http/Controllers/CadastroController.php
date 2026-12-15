<?php

namespace App\Http\Controllers;

use App\Models\Contato;
use App\Models\Lote;
use App\Models\Pasto;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/** Pastos, lotes e contatos (fornecedores/compradores) – cadastros simples. */
class CadastroController extends Controller
{
    public function index()
    {
        return Inertia::render('cadastros/index', [
            'pastos' => Pasto::withCount(['animais' => fn ($q) => $q->where('status', 'ativo')])->orderBy('nome')->get()
                ->map(fn ($p) => $p->toArray() + ['lotacao_ua_ha' => $p->area_ha ? round($p->animais_count * 0.8 / $p->area_ha, 2) : null]),
            'lotes' => Lote::with('pasto:id,nome')->withCount(['animais' => fn ($q) => $q->where('status', 'ativo')])->orderBy('nome')->get(),
            'contatos' => Contato::orderBy('nome')->get(),
            'tiposContato' => Contato::TIPOS,
        ]);
    }

    public function salvarPasto(Request $request, ?Pasto $pasto = null)
    {
        $d = $request->validate([
            'nome' => ['required', 'string', 'max:80'],
            'area_ha' => ['nullable', 'numeric', 'min:0'],
            'capacidade_ua' => ['nullable', 'numeric', 'min:0'],
            'forrageira' => ['nullable', 'string', 'max:80'],
            'ativo' => ['boolean'],
            'observacoes' => ['nullable', 'string', 'max:500'],
        ], [], ['area_ha' => 'área', 'capacidade_ua' => 'capacidade']);
        $pasto?->exists ? $pasto->update($d) : Pasto::create($d);

        return back()->with('sucesso', 'Pasto salvo!');
    }

    public function salvarLote(Request $request, ?Lote $lote = null)
    {
        $d = $request->validate([
            'nome' => ['required', 'string', 'max:80'],
            'descricao' => ['nullable', 'string', 'max:255'],
            'pasto_id' => ['nullable', Rule::exists('pastos', 'id')->where('propriedade_id', PropriedadeAtual::id())],
            'ativo' => ['boolean'],
        ], [], ['pasto_id' => 'pasto']);
        $lote?->exists ? $lote->update($d) : Lote::create($d);

        return back()->with('sucesso', 'Lote salvo!');
    }

    public function salvarContato(Request $request, ?Contato $contato = null)
    {
        $d = $request->validate([
            'tipo' => ['required', Rule::in(array_keys(Contato::TIPOS))],
            'nome' => ['required', 'string', 'max:120'],
            'cpf_cnpj' => ['nullable', 'string', 'max:20'],
            'telefone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:120'],
            'cidade' => ['nullable', 'string', 'max:80'],
            'uf' => ['nullable', 'string', 'size:2'],
            'observacoes' => ['nullable', 'string', 'max:500'],
        ], [], ['cpf_cnpj' => 'CPF/CNPJ']);
        $contato?->exists ? $contato->update($d) : Contato::create($d);

        return back()->with('sucesso', 'Contato salvo!');
    }
}
