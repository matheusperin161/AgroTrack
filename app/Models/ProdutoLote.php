<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProdutoLote extends Model
{
    protected $table = 'produto_lotes';

    protected $guarded = ['id'];

    protected $casts = ['validade' => 'date', 'quantidade' => 'float', 'custo_unitario' => 'float'];

    public function produto()
    {
        return $this->belongsTo(Produto::class);
    }
}
