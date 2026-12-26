<?php

use App\Models\TokenAcesso;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;

it('cria senha nova para a única conta do computador e encerra as sessões abertas', function () {
    $user = User::factory()->create();
    $this->post('/login', ['email' => $user->email, 'password' => 'password']);
    $this->post('/logout');
    TokenAcesso::query()->update(['revogado_em' => null]);

    expect(Artisan::call('agrotrack:nova-senha'))->toBe(0);
    preg_match('/campo\d{6}/', Artisan::output(), $m);

    expect(TokenAcesso::ativos()->count())->toBe(0);
    $this->post('/login', ['email' => $user->email, 'password' => 'password']);
    $this->assertGuest();
    $this->post('/login', ['email' => $user->email, 'password' => $m[0]]);
    $this->assertAuthenticatedAs($user);
});

it('com mais de uma conta, pede o e-mail', function () {
    User::factory()->count(2)->create();
    $this->artisan('agrotrack:nova-senha')->assertFailed();
    $this->artisan('agrotrack:nova-senha', ['email' => 'ninguem@fazenda.test'])->assertFailed();
});

it('na instalação local, o login não oferece recuperação por e-mail', function () {
    config(['agrotrack.local' => true]);
    $this->get('/login')->assertInertia(fn ($p) => $p->where('canResetPassword', false));
});
