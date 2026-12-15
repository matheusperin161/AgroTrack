<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PastoOcupacao extends Model
{
    protected $table = 'pasto_ocupacoes';

    protected $guarded = ['id'];

    protected $casts = ['entrada' => 'date', 'saida' => 'date'];

    public function pasto()
    {
        return $this->belongsTo(Pasto::class);
    }

    public function lote()
    {
        return $this->belongsTo(Lote::class);
    }
}
