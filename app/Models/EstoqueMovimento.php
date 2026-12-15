<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EstoqueMovimento extends Model
{
    public const MOTIVOS = [
        'compra' => 'Compra',
        'aplicacao' => 'Aplicação em animais',
        'trato' => 'Trato / alimentação',
        'perda' => 'Perda',
        'vencimento' => 'Descarte por vencimento',
        'ajuste' => 'Ajuste de inventário',
        'devolucao' => 'Devolução',
    ];

    protected $table = 'estoque_movimentos';

    protected $guarded = ['id'];

    protected $casts = ['data' => 'date', 'quantidade' => 'float', 'custo_unitario' => 'float'];

    public function produto()
    {
        return $this->belongsTo(Produto::class)->withTrashed();
    }

    public function produtoLote()
    {
        return $this->belongsTo(ProdutoLote::class);
    }

    public function contato()
    {
        return $this->belongsTo(Contato::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
