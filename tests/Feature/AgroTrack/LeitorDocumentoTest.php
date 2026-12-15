<?php

use App\Models\Animal;
use App\Models\CategoriaFinanceira;
use App\Models\Contato;
use App\Models\LancamentoFinanceiro;
use App\Models\Venda;
use App\Services\LeitorDocumentoFiscal;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    fazenda();
    Http::preventStrayRequests();
    Http::fake([
        'brasilapi.com.br/*' => Http::response(['razao_social' => 'COMERCIAL DE COMBUSTIVEIS OESTE LTDA', 'nome_fantasia' => 'AUTO POSTO OESTE', 'cnae_fiscal_descricao' => 'Comércio varejista de combustíveis']),
        'sat.sef.sc.gov.br/*' => Http::response('<div class="txtTopo">AUTO POSTO OESTE LTDA</div><span class="totalNumb txtMax">287,40</span><li><strong>Emissão: </strong>10/12/2026 08:15:00</li>'),
    ]);
});

function mod11(string $s, bool $boleto): int
{
    $soma = 0;
    $peso = 2;
    for ($i = strlen($s) - 1; $i >= 0; $i--) {
        $soma += (int) $s[$i] * $peso;
        $peso = $peso === 9 ? 2 : $peso + 1;
    }
    if ($boleto) {
        $dv = 11 - ($soma % 11);

        return in_array($dv, [0, 10, 11]) ? 1 : $dv;
    }
    $r = $soma % 11;

    return $r < 2 ? 0 : 11 - $r;
}

function codigoBoleto(string $banco, int $fator, int $centavos): string
{
    $sem = $banco.'9'.str_pad((string) $fator, 4, '0', STR_PAD_LEFT).str_pad((string) $centavos, 10, '0', STR_PAD_LEFT).str_repeat('1', 25);

    return substr($sem, 0, 4).mod11($sem, true).substr($sem, 4);
}

function chaveNfe(string $modelo = '65'): string
{
    $sem = '42'.'2612'.'12345678000190'.$modelo.'001'.'000004567'.'1'.'12345678';

    return $sem.mod11($sem, false);
}

it('reconhece o fator de vencimento antes e depois do reinício de 2025', function () {
    $l = new LeitorDocumentoFiscal;
    expect($l->vencimentoPorFator(1000))->toBe('2025-02-22')
        ->and($l->vencimentoPorFator(9999, CarbonImmutable::create(2025, 2, 1)))->toBe('2025-02-21')
        ->and($l->vencimentoPorFator(1661))->toBe('2026-12-15')
        ->and($l->vencimentoPorFator(9000, CarbonImmutable::create(2022, 1, 1)))->toBe('2022-05-29');
});

it('lê boleto pelo código de barras e pela linha digitável', function () {
    $barras = codigoBoleto('748', 1680, 154990);
    $r = $this->postJson(route('despesas.ler-codigo'), ['codigo' => $barras])->assertOk()->json();
    expect($r['tipo'])->toBe('boleto')->and($r['valor'])->toEqual(1549.9)->and($r['vencimento'])->toBe('2027-01-03')
        ->and($r['descricao'])->toBe('Boleto Sicredi')->and($r['pago'])->toBeFalse();

    // monta a linha digitável (campos com DV mod10 de enfeite; o leitor ignora esses dígitos)
    $linha = substr($barras, 0, 4).substr($barras, 19, 5).'0'.substr($barras, 24, 10).'0'.substr($barras, 34, 10).'0'.$barras[4].substr($barras, 5, 14);
    expect(strlen($linha))->toBe(47);
    expect($this->postJson(route('despesas.ler-codigo'), ['codigo' => $linha])->json('valor'))->toEqual(1549.9);
});

it('lê conta de luz pelo código de arrecadação', function () {
    $r = $this->postJson(route('despesas.ler-codigo'), ['codigo' => '836'.'5'.'00000035210'.str_repeat('0', 29)])->json();
    expect($r['tipo'])->toBe('conta')->and($r['valor'])->toEqual(352.1)->and($r['categoria_id'])->not->toBeNull();
});

it('lê QR code de NFC-e em contingência sem internet', function () {
    $chave = chaveNfe();
    $r = $this->postJson(route('despesas.ler-codigo'), ['codigo' => "https://sat.sef.sc.gov.br/nfce/consulta?p={$chave}|2|1|09|287.40|abc|1|HASH"])->json();
    expect($r['tipo'])->toBe('nfce')->and($r['valor'])->toEqual(287.4)->and($r['data'])->toBe('2026-12-09')
        ->and($r['fornecedor_documento'])->toBe('12345678000190')->and($r['descricao'])->toContain('NFC-e 4567');
});

it('lê NFC-e on-line consultando a página da Sefaz', function () {
    $chave = chaveNfe();
    $r = $this->postJson(route('despesas.ler-codigo'), ['codigo' => "https://sat.sef.sc.gov.br/nfce/consulta?p={$chave}|2|1|1|HASH"])->json();
    expect($r['valor'])->toEqual(287.4)->and($r['data'])->toBe('2026-12-10')->and($r['fornecedor_nome'])->toBe('AUTO POSTO OESTE LTDA')
        ->and(CategoriaFinanceira::find($r['categoria_id'])->nome)->toBe('Combustível');
});

it('lê a chave da NF-e (DANFE) e avisa documento já lançado', function () {
    $chave = chaveNfe('55');
    LancamentoFinanceiro::create(['tipo' => 'despesa', 'descricao' => 'x', 'valor' => 1, 'data' => today(), 'referencia' => $chave]);
    $r = $this->postJson(route('despesas.ler-codigo'), ['codigo' => $chave])->json();
    expect($r['tipo'])->toBe('nfe')->and($r['duplicada'])->toBeTrue()->and($r['fornecedor_nome'])->toBe('AUTO POSTO OESTE');
});

it('não reconhece código qualquer', function () {
    expect($this->postJson(route('despesas.ler-codigo'), ['codigo' => '7891234567895'])->json('tipo'))->toBe('desconhecido');
});

it('cadastra o fornecedor digitado na despesa e reaproveita depois', function () {
    $base = ['descricao' => 'Diesel', 'valor' => 100, 'data' => today()->toDateString(), 'contato_nome' => 'Posto Oeste', 'contato_documento' => '12.345.678/0001-90'];
    $this->post(route('despesas.store'), $base)->assertSessionHasNoErrors();
    $this->post(route('despesas.store'), ['contato_nome' => 'posto oeste'] + $base)->assertSessionHasNoErrors();
    expect(Contato::count())->toBe(1)->and(Contato::first()->tipo)->toBe('fornecedor')
        ->and(LancamentoFinanceiro::whereNotNull('contato_id')->count())->toBe(2);
});

it('informa comprador novo direto na venda', function () {
    $a = Animal::factory()->macho()->create();
    $this->post(route('vendas.store'), [
        'data' => today()->toDateString(), 'tipo_venda' => 'cabeca', 'preco_cabeca' => 4000,
        'comprador_nome' => 'Frigorífico Aurora', 'comprador_cidade' => 'Chapecó', 'itens' => [['animal_id' => $a->id]],
    ])->assertSessionHasNoErrors();
    $c = Contato::first();
    expect($c->nome)->toBe('Frigorífico Aurora')->and($c->tipo)->toBe('comprador')->and($c->cidade)->toBe('Chapecó')
        ->and(Venda::first()->comprador_id)->toBe($c->id);
});
