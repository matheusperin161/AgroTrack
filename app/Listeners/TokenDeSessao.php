<?php

namespace App\Listeners;

use App\Models\TokenAcesso;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;

/**
 * A cada login gera um token único de 64 caracteres para aquela sessão.
 * No logout o token é revogado e não serve mais.
 */
class TokenDeSessao
{
    public const CHAVE = 'token_acesso';

    public function login(Login $evento): void
    {
        if ($evento->guard !== 'web' || ! app()->bound('session.store') || ! request()->hasSession()) {
            return;
        }
        $req = request();
        [, $texto] = TokenAcesso::emitir($evento->user, 'sessao', [
            'nome' => 'Login',
            'ip' => $req->ip(),
            'user_agent' => mb_substr((string) $req->userAgent(), 0, 255),
            'ultimo_uso_em' => now(),
            'expira_em' => now()->addHours((int) config('agrotrack.token_sessao_horas', 12)),
        ]);
        $req->session()->put(self::CHAVE, $texto);
    }

    public function logout(Logout $evento): void
    {
        if (! request()->hasSession()) {
            return;
        }
        TokenAcesso::validar(request()->session()->get(self::CHAVE), 'sessao')?->revogar();
        request()->session()->forget(self::CHAVE);
    }
}
