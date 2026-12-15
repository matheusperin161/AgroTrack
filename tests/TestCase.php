<?php

namespace Tests;

use App\Listeners\TokenDeSessao;
use App\Models\TokenAcesso;
use App\Models\User;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** Em testes o login é simulado: gera também o token de 64 caracteres da sessão. */
    public function actingAs(Authenticatable $user, $guard = null)
    {
        parent::actingAs($user, $guard);
        if ($user instanceof User && ($guard === null || $guard === 'web')) {
            [, $texto] = TokenAcesso::emitir($user, 'sessao', ['expira_em' => now()->addHours(12)]);
            $this->withSession([TokenDeSessao::CHAVE => $texto]);
        }

        return $this;
    }
}
