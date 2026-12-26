<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Pendencia extends Model
{
    use PertencePropriedade;

    protected $table = 'pendencias';

    protected $guarded = ['id'];

    protected $casts = ['data_prevista' => 'date', 'feita_em' => 'datetime'];

    public function animal()
    {
        return $this->belongsTo(Animal::class);
    }

    public function protocolo()
    {
        return $this->belongsTo(Protocolo::class);
    }

    /** Tarefas gerais da fazenda (sem animal) e as de animais que ainda estão no rebanho. */
    public function scopeDoRebanhoAtivo($q, ?int $loteId = null)
    {
        return $q->where(fn ($w) => $w
            ->whereHas('animal', fn ($a) => $a->where('status', 'ativo')->when($loteId, fn ($x) => $x->where('lote_id', $loteId)))
            ->when(! $loteId, fn ($x) => $x->orWhereNull('pendencias.animal_id')));
    }

    public function scopeAbertas($q)
    {
        return $q->where('pendencias.status', 'pendente');
    }
}
