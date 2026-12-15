<?php

use App\Models\Animal;
use App\Services\Desempenho;
use Illuminate\Support\Carbon;

beforeEach(fn () => fazenda());

it('calcula a categoria pela idade e sexo', function (string $sexo, int $meses, array $extra, string $esperado) {
    $a = Animal::factory()->state(['sexo' => $sexo] + $extra)->idadeMeses($meses)->create();
    expect($a->categoria)->toBe($esperado);
})->with([
    'bezerro' => ['M', 6, [], 'bezerro'],
    'bezerra' => ['F', 10, [], 'bezerra'],
    'garrote' => ['M', 18, [], 'garrote'],
    'boi' => ['M', 30, ['castrado' => true], 'boi'],
    'touro' => ['M', 40, ['reprodutor' => true], 'touro'],
    'novilha' => ['F', 24, [], 'novilha'],
    'vaca' => ['F', 48, [], 'vaca'],
]);

it('converte peso vivo em arrobas com rendimento de carcaça', function () {
    expect(Desempenho::arrobas(450, 50))->toBe(15.0)
        ->and(Desempenho::arrobas(540, 52))->toBe(18.72)
        ->and(Desempenho::arrobas(null))->toBeNull();
});

it('calcula o GMD entre duas pesagens', function () {
    $gmd = Desempenho::gmd(300, Carbon::parse('2026-01-01'), 360, Carbon::parse('2026-03-02'));
    expect($gmd)->toBe(1.0);
});

it('projeta a data de abate pelo GMD', function () {
    $data = Desempenho::projecaoAbate(500, 1.0, 540, Carbon::parse('2026-12-01'));
    expect($data)->toBe('2027-01-10');
    expect(Desempenho::projecaoAbate(560, 1.0, 540))->not->toBeNull();
    expect(Desempenho::projecaoAbate(500, 0, 540))->toBeNull();
});

it('registra pesagem pelo curral e devolve o GMD', function () {
    $a = Animal::factory()->macho()->create(['brinco' => '777']);
    $a->pesagens()->create(['data' => today()->subDays(30), 'peso_kg' => 300]);

    $this->postJson(route('pesagens.store'), ['animal_id' => $a->id, 'peso_kg' => 330, 'data' => today()->toDateString()])
        ->assertOk()
        ->assertJsonPath('gmd', 1);
    expect($a->pesagens()->count())->toBe(2);
});
