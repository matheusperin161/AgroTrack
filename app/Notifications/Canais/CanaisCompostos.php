<?php

namespace App\Notifications\Canais;

use App\Models\Alerta;

class CanaisCompostos implements CanalNotificacao
{
    /** @param CanalNotificacao[] $canais */
    public function __construct(private array $canais) {}

    public function enviar(Alerta $alerta): void
    {
        foreach ($this->canais as $canal) {
            try {
                $canal->enviar($alerta);
            } catch (\Throwable $e) {
                report($e);
            }
        }
    }
}
