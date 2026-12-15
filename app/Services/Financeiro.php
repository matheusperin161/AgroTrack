<?php

namespace App\Services;

use App\Models\CategoriaFinanceira;
use App\Models\EstoqueMovimento;
use App\Models\LancamentoFinanceiro;
use App\Models\Produto;
use Illuminate\Support\Carbon;

class Financeiro
{
    /** Categoria de despesa sugerida para cada categoria de produto do estoque. */
    public const CATEGORIA_POR_PRODUTO = [
        'vacina' => 'Medicamentos e vacinas', 'vermifugo' => 'Medicamentos e vacinas', 'antibiotico' => 'Medicamentos e vacinas',
        'sal_mineral' => 'Alimentação (ração, sal, silagem)', 'racao' => 'Alimentação (ração, sal, silagem)',
        'suplemento' => 'Alimentação (ração, sal, silagem)', 'silagem' => 'Alimentação (ração, sal, silagem)',
        'semen' => 'Reprodução (sêmen, protocolos)', 'reproducao' => 'Reprodução (sêmen, protocolos)',
        'outros' => 'Outras despesas',
    ];

    /** Lança a compra de um produto do estoque como despesa. */
    public static function despesaDaCompra(Produto $produto, EstoqueMovimento $mov, array $opcoes = []): ?LancamentoFinanceiro
    {
        $valor = round((float) $mov->quantidade * (float) $mov->custo_unitario, 2);
        if ($valor <= 0) {
            return null;
        }
        $pago = $opcoes['pago'] ?? true;
        $data = Carbon::parse($mov->data);

        return LancamentoFinanceiro::create([
            'tipo' => 'despesa',
            'categoria_id' => CategoriaFinanceira::idPorNome(self::CATEGORIA_POR_PRODUTO[$produto->categoria] ?? 'Outras despesas'),
            'descricao' => "Compra: {$produto->nome} (".Estoque::fmt($mov->quantidade)." {$produto->unidade})",
            'referencia' => $mov->nota_fiscal ? "NF {$mov->nota_fiscal}" : null,
            'valor' => $valor,
            'data' => $data,
            'vencimento' => $pago ? null : ($opcoes['vencimento'] ?? $data),
            'pago_em' => $pago ? $data : null,
            'contato_id' => $mov->contato_id,
            'produto_id' => $produto->id,
            'origem_type' => EstoqueMovimento::class,
            'origem_id' => $mov->id,
            'user_id' => auth()->id(),
        ]);
    }
}
