<?php

use App\Models\Animal;
use App\Models\Produto;
use App\Models\Propriedade;
use App\Models\User;
use App\Services\Importacao\ImportacaoAnimais;

it('cadastra animal e recusa brinco repetido em português', function () {
    fazenda();
    $dados = ['brinco' => '1234', 'sexo' => 'M', 'data_nascimento' => '2025-01-10', 'origem' => 'nascido'];
    $this->post(route('animais.store'), $dados)->assertRedirect()->assertSessionHasNoErrors();
    $this->post(route('animais.store'), $dados)->assertSessionHasErrors(['brinco' => 'O brinco 1234 já está cadastrado.']);
});

it('guarda brinco da fazenda e brinco CIDASC, sem repetir o da CIDASC', function () {
    fazenda();
    $this->post(route('animais.store'), ['brinco' => '50', 'brinco_cidasc' => '421234', 'sexo' => 'F', 'origem' => 'nascido'])->assertSessionHasNoErrors();
    $this->post(route('animais.store'), ['brinco' => '51', 'brinco_cidasc' => '421234', 'sexo' => 'F', 'origem' => 'nascido'])
        ->assertSessionHasErrors(['brinco_cidasc' => 'O brinco CIDASC 421234 já está em outro animal.']);

    $a = Animal::where('brinco', '50')->first();
    expect($a->brinco_cidasc)->toBe('421234');
    $this->getJson(route('busca', ['q' => '421234']))->assertOk()->assertJsonPath('0.brinco', '50');
});

it('valida a importação de planilha linha a linha', function () {
    fazenda();
    Animal::factory()->create(['brinco' => '10']);
    $linhas = [
        ['10', '', 'Macho', '01/02/2024', '320'],
        ['11', '4200001', 'Fêmea', '15/03/2024', '280,5'],
        ['11', '', 'F', '', ''],
        ['12', '4200001', 'X', '31/02/2024', ''],
    ];
    $map = ImportacaoAnimais::sugerirMapeamento(['Brinco CIDASC', 'Brinco da fazenda', 'Sexo', 'Nascimento', 'Peso']);
    expect($map['brinco'])->toBe(1)->and($map['brinco_cidasc'])->toBe(0);
    $map = ImportacaoAnimais::sugerirMapeamento(['Brinco', 'Brinco CIDASC', 'Sexo', 'Nascimento', 'Peso']);
    $r = (new ImportacaoAnimais)->validar($linhas, $map);

    expect($r[0]['erros'])->toContain('O brinco 10 já está cadastrado.')
        ->and($r[1]['erros'])->toBeEmpty()
        ->and($r[2]['erros'][0])->toContain('repetido')
        ->and(count($r[3]['erros']))->toBeGreaterThanOrEqual(1)
        ->and(implode(' ', $r[3]['erros']))->toContain('Brinco CIDASC 4200001 repetido');

    expect((new ImportacaoAnimais)->importar($r))->toBe(1);
    $novo = Animal::where('brinco', '11')->first();
    expect($novo->pesagens()->value('peso_kg'))->toEqual('280.50')->and($novo->brinco_cidasc)->toBe('4200001');
});

it('isola os dados entre fazendas', function () {
    [$userA] = fazenda();
    $meu = Animal::factory()->create(['brinco' => 'A1']);

    $outroDono = User::factory()->create();
    $outra = Propriedade::factory()->comDono($outroDono)->create();
    $alheio = Animal::factory()->create(['brinco' => 'B1', 'propriedade_id' => $outra->id]);

    $this->get(route('animais.index'))->assertOk()
        ->assertInertia(fn ($page) => $page->has('animais.data', 1)->where('totalAtivos', 1));
    $this->get(route('animais.show', $alheio->id))->assertNotFound();
    $this->get(route('animais.show', $meu->id))->assertOk();

    $produtoAlheio = Produto::factory()->create(['propriedade_id' => $outra->id]);
    $this->get(route('estoque.show', $produtoAlheio->id))->assertNotFound();
    $this->post(route('estoque.saida', $produtoAlheio->id), ['quantidade' => 1, 'motivo' => 'ajuste'])->assertNotFound();
    $this->get(route('pesagens.animal', ['brinco' => 'B1']))->assertNotFound();
});
