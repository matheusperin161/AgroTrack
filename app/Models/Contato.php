<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Contato extends Model
{
    use PertencePropriedade;

    public const TIPOS = [
        'fornecedor' => 'Fornecedor',
        'comprador' => 'Comprador',
        'frigorifico' => 'Frigorífico',
        'leilao' => 'Leilão',
        'produtor' => 'Produtor',
        'veterinario' => 'Veterinário',
        'outro' => 'Outro',
    ];

    protected $table = 'contatos';
    protected $guarded = ['id'];
}
