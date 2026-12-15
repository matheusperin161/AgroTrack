<?php

namespace App\Integracoes\Cidasc;

use App\Models\Propriedade;
use Illuminate\Support\Collection;

/**
 * Camada isolada de integração com a CIDASC (SIGEN+).
 *
 * Não há API pública conhecida. A implementação da Fase 1 trabalha com
 * arquivos (importação de exportações do SIGEN+ e geração do relatório de
 * atualização de rebanho). Se a CIDASC liberar uma API por convênio, basta
 * criar outra implementação (ver CidascApiIntegration) e trocar o binding
 * em AppServiceProvider. Nunca automatizar login nem raspar o site do órgão.
 */
interface CidascIntegration
{
    /** Linhas do relatório de atualização de rebanho (estratificação por categoria/sexo/idade). */
    public function relatorioAtualizacaoRebanho(Propriedade $propriedade): Collection;

    /** Envia (sincroniza) a atualização de rebanho. Retorna protocolo ou lança exceção. */
    public function enviarAtualizacaoRebanho(Propriedade $propriedade): string;

    /** Consulta GTAs emitidas para a propriedade. */
    public function consultarGtas(Propriedade $propriedade, \DateTimeInterface $desde): Collection;

    public function suportaSincronizacao(): bool;
}
