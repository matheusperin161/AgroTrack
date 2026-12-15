<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Lote extends Model
{
    use HasFactory, PertencePropriedade;

    protected $table = 'lotes';

    protected $guarded = ['id'];

    protected $casts = ['ativo' => 'boolean'];

    public function pasto()
    {
        return $this->belongsTo(Pasto::class);
    }

    public function animais()
    {
        return $this->hasMany(Animal::class);
    }
}
