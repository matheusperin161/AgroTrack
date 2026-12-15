<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class IntegracaoLog extends Model
{
    protected $table = 'integracao_logs';

    protected $guarded = ['id'];

    protected $casts = ['payload' => 'array'];
}
