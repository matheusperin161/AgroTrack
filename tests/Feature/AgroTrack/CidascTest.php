<?php

use App\Integracoes\Cidasc\CidascApiIntegration;
use App\Integracoes\Cidasc\CidascArquivoIntegration;
use App\Integracoes\Cidasc\IntegracaoIndisponivel;
use App\Models\Animal;
use App\Models\IntegracaoLog;
use Illuminate\Http\Client\Factory;
use Illuminate\Support\Facades\Http;

it('estratifica o rebanho por faixa etária e sexo', function () {
    [, $prop] = fazenda();
    Animal::factory()->macho()->idadeMeses(6)->create();
    Animal::factory()->femea()->idadeMeses(20)->create();
    Animal::factory()->femea()->idadeMeses(50)->create();

    $r = (new CidascArquivoIntegration)->relatorioAtualizacaoRebanho($prop)->keyBy('faixa');
    expect($r->sum('total'))->toBe(3)
        ->and($r->first()['machos'])->toBe(1);
});

it('sem API oficial, envio automático fica indisponível', function () {
    [, $prop] = fazenda();
    (new CidascArquivoIntegration)->enviarAtualizacaoRebanho($prop);
})->throws(IntegracaoIndisponivel::class);

it('envia pela API quando configurada e registra log', function () {
    [, $prop] = fazenda();
    Http::fake(['cidasc.test/*' => Http::response(['protocolo' => 'ABC123'])]);
    $api = new CidascApiIntegration(app(Factory::class), 'https://cidasc.test/api', 'token');

    expect($api->enviarAtualizacaoRebanho($prop))->toBe('ABC123');
    Http::assertSent(fn ($req) => $req->hasHeader('Authorization', 'Bearer token') && str_ends_with($req->url(), '/rebanho/atualizacao'));
    expect(IntegracaoLog::where('status', 'ok')->count())->toBe(1);
});

it('baixa o relatório CIDASC em Excel', function () {
    fazenda();
    $this->get(route('relatorios.cidasc', 'excel'))->assertOk()->assertDownload('atualizacao-rebanho-cidasc.xlsx');
});
