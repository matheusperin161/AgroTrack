<?php

namespace App\Http\Middleware;

use App\Listeners\TokenDeSessao;
use App\Models\TokenAcesso;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Toda requisição de usuário logado precisa do token de 64 caracteres da sessão.
 * Token revogado (sair de outro aparelho, troca de senha) ou expirado derruba a sessão.
 */
class ExigirTokenSessao
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        if (! $user) {
            return $next($request);
        }
        $token = TokenAcesso::validar($request->session()->get(TokenDeSessao::CHAVE), 'sessao');
        if (! $token || $token->user_id !== $user->id) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            $msg = 'Sua sessão expirou ou foi encerrada. Entre novamente.';
            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return response()->json(['message' => $msg], 401);
            }

            return redirect()->route('login')->with('status', $msg);
        }
        $token->registrarUso($request->ip());
        $request->attributes->set('token_sessao', $token);

        return $next($request);
    }
}
