<?php

namespace App\Notifications\Canais;

use App\Models\Alerta;

/**
 * Estrutura pronta para WhatsApp (ex.: WhatsApp Cloud API ou Twilio).
 * Desligado até configurar AGROTRACK_WHATSAPP_TOKEN no .env.
 */
class WhatsAppCanal implements CanalNotificacao
{
    public function enviar(Alerta $alerta): void
    {
        if (! config('agrotrack.whatsapp.token')) {
            return;
        }
        // TODO (fase futura): chamar a API do provedor escolhido aqui.
    }
}
