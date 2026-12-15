<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

/** Reprodução – fase futura. */
class EventoReprodutivo extends Model
{
    use PertencePropriedade;

    protected $table = 'eventos_reprodutivos';
    protected $guarded = ['id'];
    protected $casts = ['data' => 'date', 'previsao_parto' => 'date'];

    public function femea()
    {
        return $this->belongsTo(Animal::class, 'femea_id');
    }
}
