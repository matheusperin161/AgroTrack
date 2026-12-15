<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Movimentacao extends Model
{
    use PertencePropriedade;

    public const TIPOS = [
        'nascimento' => 'Nascimento',
        'compra' => 'Compra',
        'venda' => 'Venda',
        'morte' => 'Morte',
        'transferencia_entrada' => 'Transferência (entrada)',
        'transferencia_saida' => 'Transferência (saída)',
        'desaparecimento' => 'Desaparecimento',
        'mudanca_pasto' => 'Mudança de pasto',
        'mudanca_lote' => 'Mudança de lote',
        'reativacao' => 'Reativação',
    ];

    protected $table = 'movimentacoes';

    protected $guarded = ['id'];

    protected $casts = ['data' => 'date'];

    public function animal()
    {
        return $this->belongsTo(Animal::class);
    }

    public function pastoOrigem()
    {
        return $this->belongsTo(Pasto::class, 'pasto_origem_id');
    }

    public function pastoDestino()
    {
        return $this->belongsTo(Pasto::class, 'pasto_destino_id');
    }

    public function loteOrigem()
    {
        return $this->belongsTo(Lote::class, 'lote_origem_id');
    }

    public function loteDestino()
    {
        return $this->belongsTo(Lote::class, 'lote_destino_id');
    }
}
