<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Pesagem extends Model
{
    use Auditavel, HasFactory;

    protected $table = 'pesagens';

    protected $guarded = ['id'];

    protected $casts = ['data' => 'date', 'peso_kg' => 'float'];

    public function animal()
    {
        return $this->belongsTo(Animal::class);
    }
}
