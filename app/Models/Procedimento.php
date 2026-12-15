<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Procedimento extends Model
{
    use Auditavel, PertencePropriedade;

    public const TIPOS = [
        'castracao' => 'Castração',
        'descorna' => 'Descorna',
        'marcacao' => 'Marcação a fogo',
        'brincagem' => 'Brincagem',
        'exame_brucelose' => 'Exame de brucelose',
        'exame_tuberculose' => 'Exame de tuberculose',
        'tratamento' => 'Tratamento de doença',
        'vermifugacao' => 'Vermifugação',
        'casqueamento' => 'Casqueamento',
        'outro' => 'Outro',
    ];

    protected $table = 'procedimentos';

    protected $guarded = ['id'];

    protected $casts = ['data' => 'date'];

    public function animal()
    {
        return $this->belongsTo(Animal::class);
    }
}
