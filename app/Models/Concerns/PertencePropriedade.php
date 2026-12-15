<?php

namespace App\Models\Concerns;

use App\Models\Propriedade;
use App\Support\PropriedadeAtual;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Isola os dados por propriedade: filtra consultas pela propriedade atual
 * e preenche propriedade_id automaticamente ao criar.
 */
trait PertencePropriedade
{
    public static function bootPertencePropriedade(): void
    {
        static::addGlobalScope('propriedade', function (Builder $query) {
            if ($id = PropriedadeAtual::id()) {
                $query->where($query->getModel()->getTable().'.propriedade_id', $id);
            }
        });

        static::creating(function ($model) {
            if (empty($model->propriedade_id) && PropriedadeAtual::id()) {
                $model->propriedade_id = PropriedadeAtual::id();
            }
        });
    }

    public function propriedade(): BelongsTo
    {
        return $this->belongsTo(Propriedade::class);
    }
}
