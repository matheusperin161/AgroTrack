<?php

namespace App\Support;

use App\Models\Propriedade;

/**
 * Guarda a propriedade (fazenda) em uso na requisição atual.
 * Preenchida pelo middleware DefinirPropriedadeAtual.
 */
class PropriedadeAtual
{
    private static ?Propriedade $propriedade = null;

    public static function definir(?Propriedade $propriedade): void
    {
        self::$propriedade = $propriedade;
    }

    public static function get(): ?Propriedade
    {
        return self::$propriedade;
    }

    public static function id(): ?int
    {
        return self::$propriedade?->id;
    }
}
