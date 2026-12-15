<?php

namespace App\Http\Controllers;

use App\Models\Raca;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class RacaController extends Controller
{
    public function index(Request $request)
    {
        $racas = Raca::withCount(['animais' => fn ($q) => $q->where('status', 'ativo')->where('propriedade_id', PropriedadeAtual::id())])
            ->orderBy('is_cruzamento')->orderBy('nome')->get();

        return Inertia::render('racas/index', ['racas' => $racas]);
    }

    public function show(Raca $raca)
    {
        $raca->load('racaMae:id,nome,slug', 'racaPai:id,nome,slug');

        return Inertia::render('racas/show', [
            'raca' => $raca,
            'animais' => $raca->animais()->where('status', 'ativo')->where('propriedade_id', PropriedadeAtual::id())->count(),
            'editavel' => $raca->propriedade_id === PropriedadeAtual::id(),
        ]);
    }

    public function create()
    {
        return Inertia::render('racas/form', ['raca' => null, 'racas' => Raca::where('is_cruzamento', false)->orderBy('nome')->get(['id', 'nome'])]);
    }

    public function store(Request $request)
    {
        $dados = $this->validar($request);
        $raca = Raca::create($dados + ['propriedade_id' => PropriedadeAtual::id()]);

        return redirect()->route('racas.show', $raca)->with('sucesso', "Raça {$raca->nome} cadastrada!");
    }

    public function edit(Raca $raca)
    {
        abort_unless($raca->propriedade_id === PropriedadeAtual::id(), 403, 'As raças do catálogo padrão não podem ser alteradas.');

        return Inertia::render('racas/form', ['raca' => $raca, 'racas' => Raca::where('is_cruzamento', false)->whereKeyNot($raca->id)->orderBy('nome')->get(['id', 'nome'])]);
    }

    public function update(Request $request, Raca $raca)
    {
        abort_unless($raca->propriedade_id === PropriedadeAtual::id(), 403);
        $raca->update($this->validar($request, $raca));

        return redirect()->route('racas.show', $raca)->with('sucesso', 'Raça atualizada!');
    }

    private function validar(Request $request, ?Raca $raca = null): array
    {
        $dados = $request->validate([
            'nome' => ['required', 'string', 'max:80'],
            'origem' => ['nullable', 'string', 'max:120'],
            'aptidao' => ['nullable', 'string', 'max:120'],
            'porte' => ['nullable', Rule::in(['pequeno', 'medio', 'grande'])],
            'grupo' => ['nullable', Rule::in(['zebuino', 'taurino', 'sintetico', 'adaptado'])],
            'peso_macho_kg' => ['nullable', 'numeric', 'min:100', 'max:2000'],
            'peso_femea_kg' => ['nullable', 'numeric', 'min:100', 'max:2000'],
            'caracteristicas' => ['nullable', 'string', 'max:3000'],
            'clima' => ['nullable', 'string', 'max:120'],
            'cor_pelagem' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'cor_secundaria' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'padrao_pelagem' => ['required', Rule::in(['solida', 'cara_branca', 'malhada', 'pintada'])],
            'tem_cupim' => ['boolean'],
            'tem_chifres' => ['boolean'],
            'escala_porte' => ['nullable', 'numeric', 'min:0.7', 'max:1.3'],
            'is_cruzamento' => ['boolean'],
            'raca_mae_id' => ['nullable', 'required_if:is_cruzamento,true', 'exists:racas,id'],
            'raca_pai_id' => ['nullable', 'required_if:is_cruzamento,true', 'exists:racas,id'],
        ], [], ['raca_mae_id' => 'raça da mãe', 'raca_pai_id' => 'raça do pai', 'cor_pelagem' => 'cor da pelagem']);

        $slug = Str::slug($dados['nome']);
        if (Raca::where('slug', $slug)->when($raca, fn ($q) => $q->whereKeyNot($raca->id))->exists()) {
            throw ValidationException::withMessages(['nome' => "Já existe uma raça chamada {$dados['nome']}."]);
        }
        $dados['slug'] = $slug;

        return $dados;
    }
}
