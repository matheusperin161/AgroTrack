<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

/** Vendas – módulo da Fase 2 (estrutura pronta). */
class Venda extends Model
{
    use Auditavel, PertencePropriedade;

    protected $table = 'vendas';
    protected $guarded = ['id', 'propriedade_id'];
    protected $casts = ['data' => 'date', 'carencia_confirmada' => 'boolean'];

    public function comprador()
    {
        return $this->belongsTo(Contato::class, 'comprador_id');
    }

    public function itens()
    {
        return $this->hasMany(VendaAnimal::class);
    }

    public function anexos()
    {
        return $this->morphMany(Anexo::class, 'anexavel');
    }
}
