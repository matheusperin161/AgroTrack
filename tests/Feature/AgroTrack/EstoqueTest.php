<?php

use App\Models\Produto;
use App\Services\Estoque;
use Illuminate\Validation\ValidationException;

beforeEach(fn () => fazenda());

it('dá entrada, calcula custo médio e baixa pelo lote que vence primeiro', function () {
    $p = Produto::factory()->create();
    Estoque::entrada($p, ['quantidade' => 100, 'custo_unitario' => 1, 'lote_fabricante' => 'TARDE', 'validade' => today()->addYear()->toDateString()]);
    Estoque::entrada($p, ['quantidade' => 100, 'custo_unitario' => 2, 'lote_fabricante' => 'CEDO', 'validade' => today()->addMonth()->toDateString()]);

    expect((float) $p->fresh()->custo_medio)->toBe(1.5);

    Estoque::saida($p, 120, ['motivo' => 'ajuste']);
    $lotes = $p->lotes()->pluck('quantidade', 'lote_fabricante')->map(fn ($q) => (float) $q);
    expect($lotes['CEDO'])->toBe(0.0)->and($lotes['TARDE'])->toBe(80.0);
});

it('bloqueia saída maior que o saldo com mensagem em português', function () {
    $p = Produto::factory()->create(['nome' => 'Ivermectina']);
    Estoque::entrada($p, ['quantidade' => 10, 'custo_unitario' => 1]);

    try {
        Estoque::saida($p, 50, ['motivo' => 'ajuste']);
        $this->fail('Deveria bloquear');
    } catch (ValidationException $e) {
        expect($e->errors()['quantidade'][0])->toContain('Estoque insuficiente de Ivermectina');
    }
});

it('mostra a tela de estoque', function () {
    Produto::factory()->count(3)->create();
    $this->get(route('estoque.index'))->assertOk()
        ->assertInertia(fn ($page) => $page->component('estoque/index')->has('produtos', 3));
});
