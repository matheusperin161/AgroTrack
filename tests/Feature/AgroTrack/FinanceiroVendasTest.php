<?php

use App\Models\Animal;
use App\Models\Aplicacao;
use App\Models\Funcionario;
use App\Models\LancamentoFinanceiro;
use App\Models\Produto;
use App\Models\Venda;
use App\Services\Importacao\ImportacaoAnimais;
use App\Services\Importacao\InventarioSigen;
use App\Services\Vendas;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(fn () => fazenda());

it('lança a compra do estoque como despesa quando pedido', function () {
    $p = Produto::factory()->create(['categoria' => 'vacina']);
    $this->post(route('estoque.entrada', $p), ['quantidade' => 10, 'custo_unitario' => 12.5, 'lancar_despesa' => true, 'despesa_paga' => false, 'vencimento' => today()->addDays(30)->toDateString()])
        ->assertSessionHasNoErrors();
    $d = LancamentoFinanceiro::where('tipo', 'despesa')->first();
    expect($d->valor)->toBe(125.0)->and($d->pago_em)->toBeNull()->and($d->categoria->nome)->toBe('Medicamentos e vacinas');

    $this->post(route('estoque.entrada', $p), ['quantidade' => 5, 'custo_unitario' => 10, 'lancar_despesa' => false]);
    expect(LancamentoFinanceiro::where('tipo', 'despesa')->count())->toBe(1);
});

it('lança, marca como paga e lista despesas do mês', function () {
    $this->post(route('despesas.store'), ['descricao' => 'Diesel', 'valor' => 350, 'data' => today()->toDateString(), 'pago' => false])->assertSessionHasNoErrors();
    $d = LancamentoFinanceiro::first();
    expect($d->pago_em)->toBeNull();
    $this->post(route('despesas.pagar', $d))->assertSessionHasNoErrors();
    expect($d->fresh()->pago_em)->not->toBeNull();
    $this->get(route('despesas.index'))->assertOk()->assertInertia(fn ($p) => $p->component('despesas/index')->where('resumo.total', 350)->has('despesas.data', 1));
});

it('pagamento de funcionário vira despesa de mão de obra', function () {
    $this->post(route('funcionarios.store'), ['nome' => 'João da Silva', 'tipo_contrato' => 'diarista', 'salario' => 150])->assertRedirect();
    $f = Funcionario::first();
    $this->post(route('funcionarios.pagar', $f), ['tipo' => 'diarias', 'quantidade' => 3, 'valor' => 450, 'data' => today()->toDateString()])->assertSessionHasNoErrors();
    $d = LancamentoFinanceiro::first();
    expect($d->funcionario_id)->toBe($f->id)->and($d->categoria->nome)->toBe('Mão de obra')->and($d->descricao)->toContain('3 dias');
    $this->get(route('funcionarios.index'))->assertOk()->assertInertia(fn ($p) => $p->where('funcionarios.data.0.pago_mes', 450));
});

it('calcula venda por arroba, peso vivo e cabeça', function () {
    $itens = [['animal_id' => 1, 'peso_kg' => 500], ['animal_id' => 2, 'peso_kg' => 520]];
    $arroba = Vendas::calcular('rendimento_carcaca', $itens, ['rendimento_esperado' => 52, 'preco_arroba' => 300, 'funrural_percentual' => 1.5, 'desconto_frete' => 100]);
    expect($arroba['arrobas'])->toBe(35.36)->and($arroba['valor_bruto'])->toBe(10608.0)
        ->and($arroba['desconto_funrural'])->toBe(159.12)->and($arroba['valor_liquido'])->toBe(10348.88);

    $vivo = Vendas::calcular('peso_vivo', $itens, ['quebra_percentual' => 3, 'preco_kg' => 10]);
    expect($vivo['peso_vivo_embarque_kg'])->toBe(989.4)->and($vivo['valor_bruto'])->toBe(9894.0);

    expect(Vendas::calcular('cabeca', $itens, ['preco_cabeca' => 4000])['valor_bruto'])->toBe(8000.0);
});

it('registra venda, tira animais do rebanho, lança receita e cancela', function () {
    $a = Animal::factory()->macho()->create();
    $b = Animal::factory()->macho()->create();
    $this->post(route('vendas.store'), [
        'data' => today()->toDateString(), 'tipo_venda' => 'cabeca', 'preco_cabeca' => 4000, 'funrural_percentual' => 1.5,
        'itens' => [['animal_id' => $a->id], ['animal_id' => $b->id]],
    ])->assertRedirect()->assertSessionHasNoErrors();

    $v = Venda::first();
    expect($v->valor_liquido)->toBe(7880.0)
        ->and($a->fresh()->status)->toBe('vendido')
        ->and(LancamentoFinanceiro::where('tipo', 'receita')->value('valor'))->toEqual(7880.0);
    $this->get(route('vendas.romaneio', $v))->assertOk();

    $this->post(route('vendas.cancelar', $v))->assertRedirect();
    expect($a->fresh()->status)->toBe('ativo')->and(LancamentoFinanceiro::count())->toBe(0)->and($v->fresh()->status)->toBe('cancelada');
});

it('bloqueia venda de animal em carência sem confirmação', function () {
    $a = Animal::factory()->create(['brinco' => '777']);
    $p = Produto::factory()->create();
    Aplicacao::create(['animal_id' => $a->id, 'produto_id' => $p->id, 'data' => today(), 'dose' => 1, 'carencia_ate' => today()->addDays(20)]);

    $dados = ['data' => today()->toDateString(), 'tipo_venda' => 'cabeca', 'preco_cabeca' => 3000, 'itens' => [['animal_id' => $a->id]]];
    $this->post(route('vendas.store'), $dados)->assertSessionHasErrors('carencia');
    expect($a->fresh()->status)->toBe('ativo');

    $this->post(route('vendas.store'), $dados + ['confirmar_carencia' => true])->assertSessionHasNoErrors();
    expect(Venda::first()->carencia_confirmada)->toBeTrue();
});

it('adiciona foto pela ficha do animal', function () {
    Storage::fake('public');
    $a = Animal::factory()->create();
    $this->post(route('animais.fotos.store', $a), ['fotos' => [UploadedFile::fake()->image('boi.jpg', 800, 600)]])->assertSessionHasNoErrors();
    expect($a->fotos()->count())->toBe(1);
});

it('importa o inventário do SIGEN+ (texto do PDF)', function () {
    $texto = "INVENTÁRIO DE ANIMAIS\nNome Unidade Exploração: FAZENDA TESTE LTDA\nCódigo Oficial: 42-000012345\tNº UEP: 1\nLocalidade: SEDE - Chapecó - SC\nNº Brinco Nº Manejo\n"
        ."105420210924218\t092421\tMacho\t10\t0\t03/12/2016\n076000013219779\t219779\tFêmea\t0\t10\t03/02/2026\n";
    $r = InventarioSigen::interpretar($texto);
    expect($r['animais'])->toHaveCount(2)
        ->and($r['animais'][0])->toBe(['092421', '105420210924218', 'M', '03/12/2016'])
        ->and($r['unidade']['codigo'])->toBe('42-000012345')->and($r['unidade']['municipio'])->toBe('Chapecó');

    $map = ImportacaoAnimais::sugerirMapeamento(InventarioSigen::CABECALHOS);
    $val = (new ImportacaoAnimais)->validar($r['animais'], $map);
    expect((new ImportacaoAnimais)->importar($val))->toBe(2);
    expect(Animal::where('brinco', '092421')->value('brinco_cidasc'))->toBe('105420210924218');
});

it('registra a venda com descontos e bonificação em branco', function () {
    $a = Animal::factory()->create();
    $this->post(route('vendas.store'), [
        'data' => today()->toDateString(), 'tipo_venda' => 'peso_vivo', 'preco_kg' => 13, 'funrural_percentual' => 1.5,
        'desconto_frete' => 2000, 'desconto_comissao' => '', 'outros_descontos' => '', 'bonificacoes' => '',
        'itens' => [['animal_id' => $a->id, 'peso_kg' => 1925]],
    ])->assertRedirect()->assertSessionHasNoErrors();

    $v = Venda::first();
    expect((float) $v->valor_liquido)->toBe(22649.62)->and((float) $v->desconto_comissao)->toBe(0.0)
        ->and((float) $v->outros_descontos)->toBe(0.0)->and((float) $v->bonificacoes)->toBe(0.0)
        ->and($a->fresh()->status)->toBe('vendido');
});

it('cadastra produto com carência e estoque mínimo em branco', function () {
    $this->post(route('estoque.store'), ['nome' => 'Sal mineral', 'categoria' => 'sal_mineral', 'unidade' => 'kg', 'carencia_dias' => '', 'estoque_minimo' => ''])
        ->assertRedirect()->assertSessionHasNoErrors();
    expect(Produto::where('nome', 'Sal mineral')->value('carencia_dias'))->toBe(0);
});
