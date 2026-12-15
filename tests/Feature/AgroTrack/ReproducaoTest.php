<?php

use App\Models\Animal;
use App\Models\EventoReprodutivo;
use App\Models\LancamentoFinanceiro;
use App\Models\Produto;
use App\Models\Raca;
use App\Services\Estoque;
use App\Services\Reproducao;
use Carbon\Carbon;

beforeEach(function () {
    fazenda();
    $this->nelore = Raca::create(['nome' => 'Nelore T', 'slug' => 'nelore-t', 'grupo' => 'zebuino']);
    $this->angus = Raca::create(['nome' => 'Angus T', 'slug' => 'angus-t', 'grupo' => 'taurino']);
});

it('calcula gestação pela raça da vaca e do sêmen', function () {
    expect(Reproducao::gestacao($this->nelore))->toBe(292)
        ->and(Reproducao::gestacao($this->angus, $this->angus))->toBe(283)
        ->and(Reproducao::gestacao($this->nelore, $this->angus))->toBe(288)
        ->and(Reproducao::gestacao(null))->toBe(285);
    $this->angus->update(['gestacao_dias' => 280]);
    expect(Reproducao::gestacao($this->angus->fresh()))->toBe(280);
});

it('insemina um lote de IATF, baixa o sêmen e prevê toque e parto', function () {
    $vacas = Animal::factory()->femea()->idadeMeses(40)->count(3)->create(['raca_id' => $this->nelore->id]);
    $semen = Produto::factory()->create(['categoria' => 'semen', 'unidade' => 'dose']);
    Estoque::entrada($semen, ['quantidade' => 10, 'custo_unitario' => 30]);

    $this->post(route('reproducao.coberturas'), [
        'femeas' => $vacas->pluck('id')->all(), 'tipo' => 'iatf', 'data' => '2026-12-01',
        'semen' => 'Angus 123', 'semen_raca_id' => $this->angus->id, 'produto_id' => $semen->id,
        'protocolo' => 'P4 + BE (D0-D8-D10)', 'responsavel' => 'Carlos',
    ])->assertSessionHasNoErrors();

    $ev = EventoReprodutivo::first();
    expect(EventoReprodutivo::count())->toBe(3)
        ->and($ev->previsao_diagnostico->toDateString())->toBe('2026-12-31')
        ->and($ev->previsao_parto->toDateString())->toBe(Carbon::parse('2026-12-01')->addDays(288)->toDateString())
        ->and((float) $semen->lotes()->sum('quantidade'))->toBe(7.0);
    $v = $vacas[0]->fresh();
    expect($v->situacao_reprodutiva)->toBe('inseminada')->and($v->ultima_cobertura->toDateString())->toBe('2026-12-01');
});

it('não insemina vaca prenhe sem confirmar', function () {
    $v = Animal::factory()->femea()->idadeMeses(40)->create(['situacao_reprodutiva' => 'prenhe']);
    $this->post(route('reproducao.coberturas'), ['femeas' => [$v->id], 'tipo' => 'inseminacao', 'data' => today()->toDateString()])->assertSessionHasErrors('femeas');
    $m = Animal::factory()->macho()->create();
    $this->post(route('reproducao.coberturas'), ['femeas' => [$m->id], 'tipo' => 'inseminacao', 'data' => today()->toDateString()])->assertSessionHasErrors('femeas');
});

it('toque: prenhe mantém a previsão, dias de gestação ajustam, vazia volta para a lista', function () {
    [$a, $b, $c] = Animal::factory()->femea()->idadeMeses(40)->count(3)->create(['raca_id' => $this->angus->id])->all();
    Reproducao::registrarCoberturas([$a->id, $b->id, $c->id], ['tipo' => 'inseminacao', 'data' => '2026-11-01', 'semen_raca_id' => $this->angus->id]);

    $this->post(route('reproducao.diagnosticos'), ['data' => '2026-12-05', 'itens' => [
        ['femea_id' => $a->id, 'resultado' => 'prenhe'],
        ['femea_id' => $b->id, 'resultado' => 'prenhe', 'dias_gestacao' => 40],
        ['femea_id' => $c->id, 'resultado' => 'vazia'],
    ]])->assertSessionHasNoErrors();

    expect($a->fresh()->situacao_reprodutiva)->toBe('prenhe')->and($a->fresh()->previsao_parto->toDateString())->toBe(Carbon::parse('2026-11-01')->addDays(283)->toDateString())
        ->and($b->fresh()->previsao_parto->toDateString())->toBe(Carbon::parse('2026-12-05')->subDays(40)->addDays(283)->toDateString())
        ->and($c->fresh()->situacao_reprodutiva)->toBe('vazia')->and($c->fresh()->previsao_parto)->toBeNull();
    expect(Reproducao::indicadores()['taxa_prenhez'])->toEqual(66.7)->and(Reproducao::indicadores()['taxa_concepcao_ia'])->toEqual(66.7);
});

it('parto cria o bezerro ligado à mãe e ao touro, com a raça do cruzamento', function () {
    $touro = Animal::factory()->macho()->create(['raca_id' => $this->angus->id, 'reprodutor' => true]);
    $vaca = Animal::factory()->femea()->idadeMeses(50)->create(['raca_id' => $this->nelore->id, 'lote_id' => null]);
    Reproducao::registrarCoberturas([$vaca->id], ['tipo' => 'monta_natural', 'data' => today()->subDays(290)->toDateString(), 'touro_id' => $touro->id]);
    Reproducao::registrarDiagnosticos([['femea_id' => $vaca->id, 'resultado' => 'prenhe']], ['data' => today()->subDays(240)->toDateString()]);

    $this->post(route('reproducao.parto', $vaca), ['data' => today()->toDateString(), 'tipo_parto' => 'normal', 'sexo_cria' => 'F', 'brinco_cria' => 'B-001', 'peso_cria_kg' => 32])->assertSessionHasNoErrors();

    $bez = Animal::where('brinco', 'B-001')->first();
    expect($bez->mae_id)->toBe($vaca->id)->and($bez->pai_id)->toBe($touro->id)->and($bez->sexo)->toBe('F')
        ->and($bez->raca_mae_id)->toBe($this->nelore->id)->and($bez->raca_pai_id)->toBe($this->angus->id)
        ->and($bez->pesagens()->count())->toBe(1);
    $vaca->refresh();
    expect($vaca->situacao_reprodutiva)->toBe('parida')->and(Reproducao::situacao($vaca)['codigo'])->toBe('parida')
        ->and(Reproducao::situacao($vaca)['detalhe'])->toContain('deve emprenhar até');

    // brinco repetido é recusado
    $this->post(route('reproducao.parto', $vaca), ['data' => today()->toDateString(), 'tipo_parto' => 'normal', 'sexo_cria' => 'M', 'brinco_cria' => 'B-001'])->assertSessionHasErrors('brinco_cria');
});

it('mostra situações e agenda: toque atrasado, parto chegando, apta após o descanso', function () {
    $ins = Animal::factory()->femea()->idadeMeses(40)->create();
    Reproducao::registrarCoberturas([$ins->id], ['tipo' => 'inseminacao', 'data' => today()->subDays(35)->toDateString()]);
    $pren = Animal::factory()->femea()->idadeMeses(40)->create(['situacao_reprodutiva' => 'prenhe', 'previsao_parto' => today()->addDays(10)]);
    $parida = Animal::factory()->femea()->idadeMeses(60)->create(['situacao_reprodutiva' => 'parida', 'ultimo_parto' => today()->subDays(60)]);
    $novilha = Animal::factory()->femea()->idadeMeses(8)->create();

    expect(Reproducao::situacao($ins->fresh())['tom'])->toBe('alerta')
        ->and(Reproducao::situacao($parida)['codigo'])->toBe('apta')
        ->and(Reproducao::situacao($novilha)['codigo'])->toBe('novilha');
    $tipos = collect(Reproducao::agenda())->pluck('tipo', 'animal.id');
    expect($tipos[$ins->id])->toBe('toque')->and($tipos[$pren->id])->toBe('parto');

    $this->get(route('reproducao.index', ['situacao' => 'aptas']))->assertOk()->assertInertia(fn ($p) => $p->component('reproducao/index')
        ->where('contagem.prenhes', 1)->where('contagem.inseminadas', 1)->where('contagem.novilhas', 1)
        ->has('femeas.data', 1)->where('femeas.data.0.id', $parida->id));
});

it('excluir o registro recalcula a situação', function () {
    $v = Animal::factory()->femea()->idadeMeses(40)->create();
    [$ev] = Reproducao::registrarCoberturas([$v->id], ['tipo' => 'inseminacao', 'data' => today()->toDateString()]);
    $this->delete(route('reproducao.destroy', $ev))->assertSessionHasNoErrors();
    expect($v->fresh()->situacao_reprodutiva)->toBeNull()->and(EventoReprodutivo::count())->toBe(0);
});

it('painel mostra despesas do período, receitas, contas a pagar e reprodução', function () {
    Animal::factory()->count(2)->create();
    Animal::factory()->femea()->idadeMeses(40)->create(['situacao_reprodutiva' => 'prenhe', 'previsao_parto' => today()->addDays(10)]);
    LancamentoFinanceiro::create(['tipo' => 'despesa', 'descricao' => 'Diesel', 'valor' => 300, 'data' => today(), 'pago_em' => today()]);
    LancamentoFinanceiro::create(['tipo' => 'despesa', 'descricao' => 'Ração', 'valor' => 600, 'data' => today(), 'vencimento' => today()->addDays(5)]);
    LancamentoFinanceiro::create(['tipo' => 'despesa', 'descricao' => 'Antiga', 'valor' => 999, 'data' => today()->subMonths(3)->startOfMonth(), 'pago_em' => today()->subMonths(3)]);
    LancamentoFinanceiro::create(['tipo' => 'receita', 'descricao' => 'Venda', 'valor' => 1500, 'data' => today(), 'pago_em' => today()]);

    $this->get(route('dashboard'))->assertOk()->assertInertia(fn ($p) => $p
        ->where('periodo', 'mes')->where('financeiro.despesas', 900)->where('financeiro.receitas', 1500)->where('financeiro.saldo', 600)
        ->where('financeiro.custo_cabeca', 300)->where('financeiro.a_pagar_total', 600)->has('financeiro.proximas', 1)->has('financeiro.meses', 6)
        ->where('reproducao.prenhes', 1)->where('reproducao.partos_30d', 1));
    $this->get(route('dashboard', ['periodo' => '12m']))->assertInertia(fn ($p) => $p->where('financeiro.despesas', 1899));
});
