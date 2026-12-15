<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Propriedade extends Model
{
    use HasFactory;

    protected $table = 'propriedades';

    protected $guarded = ['id'];

    protected $casts = [
        'area_ha' => 'decimal:2',
        'cotacao_arroba' => 'decimal:2',
        'meta_peso_abate_kg' => 'decimal:2',
        'rendimento_carcaca_padrao' => 'decimal:2',
    ];

    public function usuarios()
    {
        return $this->belongsToMany(User::class)->withPivot('perfil')->withTimestamps();
    }

    public function animais()
    {
        return $this->hasMany(Animal::class);
    }
}
