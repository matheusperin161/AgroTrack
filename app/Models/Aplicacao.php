<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Aplicacao extends Model
{
    use Auditavel, PertencePropriedade;

    protected $table = 'aplicacoes';

    protected $guarded = ['id'];

    protected $casts = ['data' => 'date', 'carencia_ate' => 'date', 'dose' => 'float', 'custo' => 'float'];

    public function animal()
    {
        return $this->belongsTo(Animal::class);
    }

    public function produto()
    {
        return $this->belongsTo(Produto::class)->withTrashed();
    }

    public function produtoLote()
    {
        return $this->belongsTo(ProdutoLote::class);
    }
}
