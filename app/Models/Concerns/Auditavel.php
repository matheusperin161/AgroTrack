<?php

namespace App\Models\Concerns;

use App\Models\Auditoria;
use App\Support\PropriedadeAtual;

/**
 * Registra no log de auditoria quem criou, alterou ou excluiu o registro.
 */
trait Auditavel
{
    public static function bootAuditavel(): void
    {
        static::created(fn ($m) => $m->registrarAuditoria('created', null, $m->getAttributes()));
        static::updated(function ($m) {
            $mudancas = $m->getChanges();
            unset($mudancas['updated_at']);
            if ($mudancas) {
                $antes = array_intersect_key($m->getOriginal(), $mudancas);
                $m->registrarAuditoria('updated', $antes, $mudancas);
            }
        });
        static::deleted(fn ($m) => $m->registrarAuditoria('deleted', $m->getOriginal(), null));
        if (method_exists(static::class, 'restored')) {
            static::restored(fn ($m) => $m->registrarAuditoria('restored', null, null));
        }
    }

    protected function registrarAuditoria(string $evento, ?array $antes, ?array $depois): void
    {
        Auditoria::create([
            'propriedade_id' => $this->propriedade_id ?? PropriedadeAtual::id(),
            'user_id' => auth()->id(),
            'auditavel_type' => static::class,
            'auditavel_id' => $this->getKey(),
            'evento' => $evento,
            'antes' => $antes,
            'depois' => $depois,
            'ip' => request()?->ip(),
        ]);
    }
}
