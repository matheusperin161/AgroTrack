<?php

namespace App\Integracoes\Cidasc;

class IntegracaoIndisponivel extends \RuntimeException
{
    public static function semApi(): self
    {
        return new self('A sincronização com a CIDASC ainda não está disponível. Exporte o relatório e envie pelo SIGEN+.');
    }
}
