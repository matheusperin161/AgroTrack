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

    public function scopeAbertas($q)
    {
        return $q->where('pendencias.status', 'pendente');
    }
}
