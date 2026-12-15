<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

/** Financeiro – fase futura. Custos de aplicações já são lançados aqui. */
class LancamentoFinanceiro extends Model
{
    use PertencePropriedade;

    protected $table = 'lancamentos_financeiros';
    protected $guarded = ['id'];
    protected $casts = ['data' => 'date', 'vencimento' => 'date', 'pago_em' => 'date', 'valor' => 'float'];

    public function categoria()
    {
        return $this->belongsTo(CategoriaFinanceira::class);
    }

    public function origem()
    {
        return $this->morphTo();
    }
}
