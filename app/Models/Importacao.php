<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Importacao extends Model
{
    use PertencePropriedade;

    protected $table = 'importacoes';

    protected $guarded = ['id'];

    protected $casts = ['cabecalhos' => 'array', 'mapeamento' => 'array'];
}
