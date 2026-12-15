<?php

namespace App\Integracoes\Cidasc;

use App\Models\IntegracaoLog;
use App\Models\Propriedade;
use Illuminate\Http\Client\Factory as Http;
use Illuminate\Support\Collection;

/**
 * Esqueleto para sincronização via API oficial, caso a CIDASC libere acesso
 * por convênio. Endpoints e payloads são HIPOTÉTICOS e devem ser ajustados à
 * documentação oficial. Coberto por testes com Http::fake().
 */
class CidascApiIntegration extends CidascArquivoIntegration
{
    public function __construct(private Http $http, private string $baseUrl, private string $token) {}

    public function enviarAtualizacaoRebanho(Propriedade $propriedade): string
    {
        $payload = [
            'codigo_estabelecimento' => $propriedade->codigo_estabelecimento,
            'estratificacao' => $this->relatorioAtualizacaoRebanho($propriedade)->all(),
        ];
        $resp = $this->http->withToken($this->token)->acceptJson()
            ->post(rtrim($this->baseUrl, '/').'/rebanho/atualizacao', $payload);

        IntegracaoLog::create([
            'propriedade_id' => $propriedade->id,
            'integracao' => 'cidasc',
            'operacao' => 'enviar_atualizacao_rebanho',
            'status' => $resp->successful() ? 'ok' : 'erro',
            'payload' => $payload,
            'mensagem' => $resp->body(),
        ]);
        $resp->throw();

        return (string) $resp->json('protocolo');
    }

    public function consultarGtas(Propriedade $propriedade, \DateTimeInterface $desde): Collection
    {
        $resp = $this->http->withToken($this->token)->acceptJson()
            ->get(rtrim($this->baseUrl, '/').'/gtas', [
                'codigo_estabelecimento' => $propriedade->codigo_estabelecimento,
                'desde' => $desde->format('Y-m-d'),
            ])->throw();

        return collect($resp->json('gtas', []));
    }

    public function suportaSincronizacao(): bool
    {
        return true;
    }
}
