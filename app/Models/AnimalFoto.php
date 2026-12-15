<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class AnimalFoto extends Model
{
    protected $table = 'animal_fotos';

    protected $guarded = ['id'];

    protected $appends = ['url'];

    public function getUrlAttribute(): string
    {
        return Storage::disk('public')->url($this->caminho);
    }

    public function animal()
    {
        return $this->belongsTo(Animal::class);
    }
}
