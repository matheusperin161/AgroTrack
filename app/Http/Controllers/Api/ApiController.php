<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Controllers\PesagemController;
use App\Models\Animal;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;

/**
 * API v1 do AgroTrack (para balança, leitor RFID ou outros sistemas).
 * Todas as rotas exigem "Authorization: Bearer <token de 64 caracteres>".
 */
class ApiController extends Controller
{
    public function eu(Request $request)
    {
        $t = $request->attributes->get('token_api');

        return ['usuario' => $request->user()->only('id', 'name'), 'fazenda' => PropriedadeAtual::get()->only('id', 'nome'), 'token' => ['nome' => $t->nome, 'expira_em' => $t->expira_em?->toIso8601String()]];
    }

    public function animais(Request $request)
    {
        $q = Animal::query()->with('raca:id,nome')->where('status', $request->query('status', 'ativo'));
        if ($b = trim((string) $request->query('busca'))) {
            $q->where(fn ($w) => $w->where('brinco', 'ilike', "%{$b}%")->orWhere('brinco_cidasc', 'ilike', "%{$b}%")->orWhere('nome', 'ilike', "%{$b}%"));
        }
        $p = $q->orderBy('brinco')->simplePaginate(min(100, max(1, (int) $request->query('por_pagina', 50))));

        return $p->through(fn (Animal $a) => self::dados($a));
    }

    public function animal(string $brinco)
    {
        $a = Animal::with('raca:id,nome')->where(fn ($q) => $q->where('brinco', $brinco)->orWhere('brinco_cidasc', $brinco)->orWhere('rfid', $brinco)->orWhere('sisbov', $brinco))->first();

        return $a ? self::dados($a) : response()->json(['message' => "Brinco {$brinco} não encontrado."], 404);
    }

    public function pesagem(Request $request, PesagemController $pesagens)
    {
        $request->headers->set('Accept', 'application/json');
        if ($request->filled('brinco') && ! $request->filled('animal_id')) {
            $b = (string) $request->input('brinco');
            $request->merge(['animal_id' => Animal::where(fn ($q) => $q->where('brinco', $b)->orWhere('brinco_cidasc', $b)->orWhere('rfid', $b))->value('id')]);
        }

        return $pesagens->store($request->merge(['fonte' => $request->input('fonte', 'balanca')]));
    }

    private static function dados(Animal $a): array
    {
        return [
            'id' => $a->id, 'brinco' => $a->brinco, 'brinco_cidasc' => $a->brinco_cidasc, 'nome' => $a->nome, 'sexo' => $a->sexo,
            'raca' => $a->raca?->nome, 'categoria' => $a->categoria_rotulo, 'status' => $a->status,
            'data_nascimento' => $a->data_nascimento?->toDateString(), 'peso_atual' => $a->peso_atual,
        ];
    }
}
