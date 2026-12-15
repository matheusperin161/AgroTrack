<?php

namespace App\Http\Middleware;

use App\Models\Propriedade;
use App\Support\PropriedadeAtual;
use Closure;
use Illuminate\Http\Request;

/**
 * Define a fazenda em uso. Se o usuário ainda não tem nenhuma,
 * cria "Minha Fazenda" com ele como proprietário (primeiro acesso sem atrito).
 */
class DefinirPropriedadeAtual
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        if ($user) {
            $prop = $user->propriedade_atual_id
                ? $user->propriedades()->whereKey($user->propriedade_atual_id)->first()
                : null;
            $prop ??= $user->propriedades()->first();
            if (! $prop) {
                $prop = Propriedade::create(['nome' => 'Minha Fazenda']);
                $prop->usuarios()->attach($user->id, ['perfil' => 'proprietario']);
            }
            if ($user->propriedade_atual_id !== $prop->id) {
                $user->forceFill(['propriedade_atual_id' => $prop->id])->saveQuietly();
            }
            PropriedadeAtual::definir($prop);
        }

        return $next($request);
    }
}
