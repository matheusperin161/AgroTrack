<?php

namespace App\Http\Controllers;

use App\Models\Animal;
use Illuminate\Http\Request;

/** Busca global pelo brinco (topo da tela e leitor de QR/código de barras). */
class BuscaController extends Controller
{
    public function __invoke(Request $request)
    {
        $termo = trim((string) $request->query('q'));
        if ($termo === '') {
            return response()->json([]);
        }
        $exato = Animal::where(fn ($q) => $q->where('brinco', $termo)->orWhere('brinco_cidasc', $termo)->orWhere('sisbov', $termo)->orWhere('rfid', $termo))->first();
        if ($request->boolean('ir') && $exato) {
            return redirect()->route('animais.show', $exato);
        }

        $res = Animal::with('raca:id,nome')
            ->where(fn ($q) => $q->where('brinco', 'ilike', "{$termo}%")->orWhere('nome', 'ilike', "%{$termo}%")->orWhere('sisbov', 'ilike', "%{$termo}%")->orWhere('brinco_cidasc', 'ilike', "%{$termo}%"))
            ->orderByRaw('brinco = ? desc, length(brinco), brinco', [$termo])
            ->take(8)->get()
            ->map(fn ($a) => [
                'id' => $a->id, 'brinco' => $a->brinco, 'brinco_cidasc' => $a->brinco_cidasc, 'nome' => $a->nome, 'sexo' => $a->sexo,
                'categoria' => $a->categoria_rotulo, 'raca' => $a->raca?->nome, 'status' => $a->status,
            ]);

        if ($request->boolean('ir')) {
            return $res->count() === 1
                ? redirect()->route('animais.show', $res[0]['id'])
                : redirect()->route('animais.index', ['busca' => $termo, 'status' => 'todos']);
        }

        return response()->json($res);
    }
}
