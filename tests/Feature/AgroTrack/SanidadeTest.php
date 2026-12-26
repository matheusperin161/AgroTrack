<?php

use App\Models\Animal;
use App\Models\Lote;
use App\Models\Pendencia;
use App\Models\Produto;
use App\Models\Protocolo;
use App\Services\Estoque;
use App\Services\Sanidade;

beforeEach(fn () => fazenda());

it('aplica produto em vários animais, baixa estoque e marca carência', function () {
    $p = Produto::factory()->create(['carencia_dias' => 35]);
    Estoque::entrada($p, ['quantidade' => 100, 'custo_unitario' => 0.5]);
    $animais = Animal::factory()->count(4)->create();

    $this->post(route('sanidade.store'), [
        'tipo' => 'aplicacao', 'ids' => $animais->pluck('id')->all(), 'data' => today()->toDateString(),
        'produto_id' => $p->id, 'dose' => 5,
    ])->assertRedirect()->assertSessionHasNoErrors();

    expect((float) $p->lotes()->sum('quantidade'))->toBe(80.0)
        ->and(Animal::emCarencia()->count())->toBe(4)
        ->and(Sanidade::emCarencia([$animais->first()->id]))->not->toBeEmpty();
});

it('gera pendências pelo protocolo sem datas no passado e conclui ao aplicar', function () {
    $p = Produto::factory()->create(['categoria' => 'vacina', 'carencia_dias' => 0]);
    Estoque::entrada($p, ['quantidade' => 50, 'custo_unitario' => 1]);
    $bezerra = Animal::factory()->femea()->idadeMeses(5)->create();
    Animal::factory()->macho()->idadeMeses(5)->create();
    Animal::factory()->femea()->idadeMeses(30)->create();

    $proto = Protocolo::create(['nome' => 'Brucelose', 'acao' => 'aplicacao', 'produto_id' => $p->id, 'sexo' => 'F', 'idade_min_dias' => 91, 'idade_max_dias' => 243, 'ativo' => true]);
    expect(Sanidade::gerarPendencias($proto))->toBe(1);
    expect(Sanidade::gerarPendencias($proto))->toBe(0); // idempotente

    $pend = Pendencia::first();
    expect($pend->animal_id)->toBe($bezerra->id)
        ->and($pend->data_prevista->gte(today()))->toBeTrue();

    Sanidade::aplicar($p, [$bezerra->id], ['dose' => 2, 'data' => today()->toDateString()]);
    expect($pend->fresh()->status)->toBe('feita');
});

it('castração marca o animal como castrado', function () {
    $a = Animal::factory()->macho()->idadeMeses(14)->create();
    Sanidade::registrarProcedimento('castracao', [$a->id], ['data' => today()->toDateString()]);
    expect($a->fresh()->castrado)->toBeTrue();
});

it('adiciona tarefas próprias para a fazenda, um lote ou animais', function () {
    $lote = Lote::create(['nome' => 'Recria']);
    $noLote = Animal::factory()->count(2)->create(['lote_id' => $lote->id]);
    $solto = Animal::factory()->create();
    $url = route('sanidade.pendencias.store');

    $this->post($url, ['titulo' => 'Arrumar a cerca', 'data_prevista' => today()->addDays(200)->toDateString(), 'para' => 'fazenda'])->assertSessionHasNoErrors();
    $this->post($url, ['titulo' => 'Trocar de pasto', 'data_prevista' => today()->toDateString(), 'para' => 'lote', 'lote_id' => $lote->id])->assertSessionHasNoErrors();
    $this->post($url, ['titulo' => 'Ver o casco', 'data_prevista' => today()->toDateString(), 'para' => 'animais', 'animais' => [$solto->id]])->assertSessionHasNoErrors();
    $this->post($url, ['titulo' => '', 'data_prevista' => today()->subDay()->toDateString(), 'para' => 'animais'])
        ->assertSessionHasErrors(['titulo', 'data_prevista', 'animais']);
    expect(Pendencia::whereIn('animal_id', $noLote->pluck('id'))->count())->toBe(2);

    $this->get(route('sanidade.pendencias'))->assertOk()->assertInertia(fn ($p) => $p->has('grupos', 3)->where('grupos.2.titulo', 'Arrumar a cerca')->where('grupos.2.itens.0.animal', null));
    $this->get(route('sanidade.pendencias', ['lote_id' => $lote->id]))->assertInertia(fn ($p) => $p->has('grupos', 1));
    $this->get(route('dashboard'))->assertOk();

    $geral = Pendencia::whereNull('animal_id')->first();
    $this->post(route('sanidade.pendencias.concluir'), ['ids' => [$geral->id]])->assertSessionHasNoErrors();
    expect($geral->fresh()->status)->toBe('feita');
});
