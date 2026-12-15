<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

/** Reprodução – fase futura. */
class EstacaoMonta extends Model
{
    use PertencePropriedade;

    protected $table = 'estacoes_monta';

    protected $guarded = ['id'];

    protected $casts = ['inicio' => 'date', 'fim' => 'date'];
}
