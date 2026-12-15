<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Pasto extends Model
{
    use HasFactory, PertencePropriedade;

    protected $table = 'pastos';

    protected $guarded = ['id'];

    protected $casts = ['ativo' => 'boolean', 'area_ha' => 'float', 'capacidade_ua' => 'float'];

    public function animais()
    {
        return $this->hasMany(Animal::class);
    }

    public function lotes()
    {
        return $this->hasMany(Lote::class);
    }

    public function ocupacoes()
    {
        return $this->hasMany(PastoOcupacao::class);
    }
}
