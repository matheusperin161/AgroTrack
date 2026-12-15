<?php

use App\Listeners\TokenDeSessao;
use App\Models\Animal;
use App\Models\Pesagem;
use App\Models\Propriedade;
use App\Models\TokenAcesso;
use App\Models\User;
use App\Support\PropriedadeAtual;

it('gera token de 64 caracteres no login e revoga no logout', function () {
    $user = User::factory()->create();
    $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect();
    $texto = session(TokenDeSessao::CHAVE);
    expect(strlen($texto))->toBe(64)->and(ctype_alnum($texto))->toBeTrue();
    $t = TokenAcesso::first();
    expect($t->tipo)->toBe('sessao')->and($t->token_hash)->not->toBe($texto)->and($t->expira_em->isFuture())->toBeTrue();

    $this->post('/logout');
    expect($t->fresh()->revogado_em)->not->toBeNull();
});

it('derruba a sessão quando o token é revogado ou expira', function () {
    [$user] = fazenda();
    $this->get(route('dashboard'))->assertOk();
    TokenAcesso::query()->update(['revogado_em' => now()]);
    $this->get(route('dashboard'))->assertRedirect(route('login'));
    $this->assertGuest();
});

it('derruba sessão sem token', function () {
    $user = User::factory()->create();
    $this->be($user); // sem passar pelo login: não tem token
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

it('token de outro usuário não serve', function () {
    [$user] = fazenda();
    $outro = User::factory()->create();
    [, $texto] = TokenAcesso::emitir($outro, 'sessao');
    $this->withSession([TokenDeSessao::CHAVE => $texto])->get(route('dashboard'))->assertRedirect(route('login'));
});

it('sai dos outros aparelhos e troca de senha encerra os outros', function () {
    [$user] = fazenda();
    TokenAcesso::emitir($user, 'sessao');
    $this->post(route('seguranca.sair-outros'))->assertSessionHasNoErrors();
    expect(TokenAcesso::ativos()->where('tipo', 'sessao')->count())->toBe(1);
    $this->get(route('seguranca.edit'))->assertOk()->assertInertia(fn ($p) => $p->has('sessoes', 1)->where('sessoes.0.atual', true));

    TokenAcesso::emitir($user, 'sessao');
    $this->put(route('password.update'), ['current_password' => 'password', 'password' => 'nova-senha-123', 'password_confirmation' => 'nova-senha-123']);
    expect(TokenAcesso::ativos()->where('tipo', 'sessao')->count())->toBe(1);
});

it('API exige token de 64 caracteres e respeita a fazenda', function () {
    [$user, $prop] = fazenda();
    $a = Animal::factory()->create(['brinco' => '4321']);

    $this->getJson('/api/v1/animais')->assertUnauthorized();
    $this->getJson('/api/v1/animais', ['Authorization' => 'Bearer '.str_repeat('a', 64)])->assertUnauthorized();

    $this->post(route('seguranca.tokens.store'), ['nome' => 'Balança', 'dias' => 30, 'senha' => 'errada'])->assertSessionHasErrors('senha');
    $this->post(route('seguranca.tokens.store'), ['nome' => 'Balança', 'dias' => 30, 'senha' => 'password'])->assertSessionHas('novo_token');
    $texto = session('novo_token');
    expect(strlen($texto))->toBe(64);

    $h = ['Authorization' => "Bearer {$texto}"];
    $this->getJson('/api/v1/eu', $h)->assertOk()->assertJsonPath('fazenda.id', $prop->id);
    $this->getJson('/api/v1/animais', $h)->assertOk()->assertJsonPath('data.0.brinco', '4321');
    $this->getJson('/api/v1/animais/4321', $h)->assertOk()->assertJsonPath('id', $a->id);
    $this->postJson('/api/v1/pesagens', ['brinco' => '4321', 'peso_kg' => 412.5], $h)->assertOk()->assertJsonPath('peso_kg', 412.5);
    expect(Pesagem::first()->fonte)->toBe('balanca');

    // animal de outra fazenda não aparece
    $outra = Propriedade::factory()->create();
    Animal::factory()->create(['brinco' => '9999', 'propriedade_id' => $outra->id]);
    $this->getJson('/api/v1/animais/9999', $h)->assertNotFound();

    // sessão de navegador não vale como token de API
    $this->getJson('/api/v1/eu', ['Authorization' => 'Bearer '.session(TokenDeSessao::CHAVE)])->assertUnauthorized();

    TokenAcesso::where('tipo', 'api')->first()->revogar();
    $this->getJson('/api/v1/eu', $h)->assertUnauthorized();
});

it('envia cabeçalhos de segurança', function () {
    $this->get('/login')->assertHeader('X-Frame-Options', 'SAMEORIGIN')->assertHeader('X-Content-Type-Options', 'nosniff');
});

it('isola fazendas também na URL (como numa requisição real, sem fazenda pré-definida)', function () {
    fazenda();
    $alheio = Animal::factory()->create(['propriedade_id' => Propriedade::factory()->create()->id]);
    PropriedadeAtual::definir(null);
    $this->get(route('animais.show', $alheio->id))->assertNotFound();
});
