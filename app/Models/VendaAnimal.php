<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class VendaAnimal extends Model
{
    protected $table = 'venda_animais';

    protected $guarded = ['id'];

    public function venda()
    {
        return $this->belongsTo(Venda::class);
    }

    public function animal()
    {
        return $this->belongsTo(Animal::class)->withTrashed();
    }
}
