<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

/** Venda de animais (regras em App\Services\Vendas). */
class Venda extends Model
{
    use Auditavel, PertencePropriedade;

    protected $table = 'vendas';

    protected $guarded = ['id', 'propriedade_id'];

    protected $casts = [
        'data' => 'date', 'vencimento' => 'date', 'carencia_confirmada' => 'boolean',
        'valor_bruto' => 'float', 'valor_liquido' => 'float', 'arrobas' => 'float', 'preco_arroba' => 'float', 'preco_kg' => 'float', 'preco_cabeca' => 'float',
        'peso_vivo_fazenda_kg' => 'float', 'peso_vivo_embarque_kg' => 'float', 'peso_carcaca_fria_kg' => 'float', 'quebra_percentual' => 'float',
        'rendimento_carcaca' => 'float', 'rendimento_esperado' => 'float', 'desconto_funrural' => 'float', 'funrural_percentual' => 'float',
        'desconto_frete' => 'float', 'desconto_comissao' => 'float', 'outros_descontos' => 'float', 'bonificacoes' => 'float',
    ];

    public function comprador()
    {
        return $this->belongsTo(Contato::class, 'comprador_id');
    }

    public function itens()
    {
        return $this->hasMany(VendaAnimal::class);
    }

    public function anexos()
    {
        return $this->morphMany(Anexo::class, 'anexavel');
    }
}
