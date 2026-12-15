<?php

namespace App\Integracoes\Balanca;

/** Implementação padrão: sem equipamento, o peso é digitado. */
class BalancaManual implements BalancaInterface, LeitorRfidInterface
{
    public function lerPeso(): ?float
    {
        return null;
    }

    public function conectada(): bool
    {
        return false;
    }

    public function lerBrinco(): ?string
    {
        return null;
    }
}
