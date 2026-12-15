<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Alerta extends Model
{
    use PertencePropriedade;

    protected $table = 'alertas';

    protected $guarded = ['id'];

    protected $casts = ['lido_em' => 'datetime'];

    public function scopeNaoLidos($q)
    {
        return $q->whereNull('lido_em');
    }
}
