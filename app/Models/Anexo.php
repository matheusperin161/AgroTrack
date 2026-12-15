<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Anexo extends Model
{
    protected $table = 'anexos';

    protected $guarded = ['id'];

    public function anexavel()
    {
        return $this->morphTo();
    }
}
