<?php

namespace App\Integracoes\Balanca;

/**
 * Integração futura com balança eletrônica.
 * A tela de pesagem rápida pode consumir leituras por esta interface
 * (ex.: via serial/USB num agente local ou via Web Serial no navegador).
 */
interface BalancaInterface
{
    /** Retorna o peso estável em kg, ou null se não houver leitura. */
    public function lerPeso(): ?float;

    public function conectada(): bool;
}
