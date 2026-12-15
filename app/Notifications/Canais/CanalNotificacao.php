<?php

namespace App\Notifications\Canais;

use App\Models\Alerta;

/**
 * Canal de entrega de alertas. O alerta sempre aparece no sistema;
 * os canais extras (e-mail, WhatsApp) implementam esta interface.
 */
interface CanalNotificacao
{
    public function enviar(Alerta $alerta): void;
}
