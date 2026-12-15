<?php

namespace App\Notifications\Canais;

use App\Models\Alerta;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

/** Envia alertas críticos por e-mail ao proprietário e gerentes. */
class EmailCanal implements CanalNotificacao
{
    public function enviar(Alerta $alerta): void
    {
        if (! config('agrotrack.alertas_email') || $alerta->nivel !== 'critico') {
            return;
        }
        $emails = User::whereHas('propriedades', fn ($q) => $q
            ->where('propriedades.id', $alerta->propriedade_id)
            ->whereIn('perfil', ['proprietario', 'gerente']))->pluck('email');

        foreach ($emails as $email) {
            Mail::raw("{$alerta->titulo}\n\n{$alerta->mensagem}\n\n".url($alerta->link ?? '/'), function ($m) use ($email, $alerta) {
                $m->to($email)->subject('AgroTrack: '.$alerta->titulo);
            });
        }
        $alerta->forceFill(['enviado_email_em' => now()])->saveQuietly();
    }
}
