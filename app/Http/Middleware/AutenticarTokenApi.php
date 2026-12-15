<?php

namespace App\Http\Middleware;

use App\Models\TokenAcesso;
use App\Support\PropriedadeAtual;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Protege a API: exige "Authorization: Bearer <token de 64 caracteres>" criado em
 * Configurações → Segurança. O token vale só para a fazenda em que foi criado.
 */
class AutenticarTokenApi
{
    public function handle(Request $request, Closure $next)
    {
        $token = TokenAcesso::validar($request->bearerToken(), 'api');
        $user = $token?->user;
        $prop = $token && $user ? $user->propriedades()->whereKey($token->propriedade_id)->first() : null;
        if (! $prop) {
            return response()->json(['message' => 'Token de acesso inválido, expirado ou revogado.'], 401, ['WWW-Authenticate' => 'Bearer']);
        }
        Auth::setUser($user);
        PropriedadeAtual::definir($prop);
        $token->registrarUso($request->ip());
        $request->attributes->set('token_api', $token);

        return $next($request);
    }
}
