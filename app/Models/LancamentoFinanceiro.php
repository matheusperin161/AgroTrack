<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

/** Despesas e receitas: lançamentos manuais, compras do estoque, pagamentos de funcionários e vendas. */
class LancamentoFinanceiro extends Model
{
    use Auditavel, PertencePropriedade;

    protected $table = 'lancamentos_financeiros';

    protected $guarded = ['id'];

    protected $casts = ['data' => 'date', 'vencimento' => 'date', 'pago_em' => 'date', 'valor' => 'float', 'quantidade' => 'float'];

    public function categoria()
    {
        return $this->belongsTo(CategoriaFinanceira::class);
    }

    public function funcionario()
    {
        return $this->belongsTo(Funcionario::class)->withTrashed();
    }

    public function produto()
    {
        return $this->belongsTo(Produto::class)->withTrashed();
    }

    public function contato()
    {
        return $this->belongsTo(Contato::class);
    }

    public function venda()
    {
        return $this->belongsTo(Venda::class);
    }

    public function getPagoAttribute(): bool
    {
        return $this->pago_em !== null;
    }

    public function origem()
    {
        return $this->morphTo();
    }
}
