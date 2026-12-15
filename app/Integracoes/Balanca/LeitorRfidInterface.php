<?php

namespace App\Integracoes\Balanca;

/** Integração futura com bastão leitor de brinco eletrônico (RFID/HDX/FDX-B). */
interface LeitorRfidInterface
{
    /** Retorna o código lido (será buscado em animais.rfid ou animais.brinco). */
    public function lerBrinco(): ?string;
}
