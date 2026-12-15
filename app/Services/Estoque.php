<?php

namespace App\Services;

use App\Models\EstoqueMovimento;
use App\Models\Produto;
use App\Models\ProdutoLote;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Regras de estoque: entradas por lote do fabricante, saídas consumindo
 * primeiro o lote que vence antes (PEPS por validade) e custo médio.
 */
class Estoque
{
    public static function entrada(Produto $produto, array $dados): EstoqueMovimento
    {
        return DB::transaction(function () use ($produto, $dados) {
            $qtd = (float) $dados['quantidade'];
            $custo = (float) ($dados['custo_unitario'] ?? 0);

            $lote = ProdutoLote::firstOrCreate(
                [
                    'produto_id' => $produto->id,
                    'lote_fabricante' => $dados['lote_fabricante'] ?? null,
                    'validade' => $dados['validade'] ?? null,
                ],
                ['quantidade' => 0, 'custo_unitario' => $custo]
            );

            // custo médio ponderado do produto
            $saldoAnterior = $produto->lotes()->sum('quantidade');
            $novoSaldo = $saldoAnterior + $qtd;
            if ($novoSaldo > 0 && $custo > 0) {
                $produto->custo_medio = round((($saldoAnterior * $produto->custo_medio) + ($qtd * $custo)) / $novoSaldo, 4);
                $produto->saveQuietly();
            }

            $lote->quantidade += $qtd;
            if ($custo > 0) {
                $lote->custo_unitario = $custo;
            }
            $lote->save();

            return EstoqueMovimento::create([
                'produto_id' => $produto->id,
                'produto_lote_id' => $lote->id,
                'tipo' => 'entrada',
                'motivo' => $dados['motivo'] ?? 'compra',
                'quantidade' => $qtd,
                'custo_unitario' => $custo,
                'data' => $dados['data'] ?? today(),
                'nota_fiscal' => $dados['nota_fiscal'] ?? null,
                'contato_id' => $dados['contato_id'] ?? null,
                'observacao' => $dados['observacao'] ?? null,
                'user_id' => auth()->id(),
            ]);
        });
    }

    /**
     * Saída do estoque. Se produto_lote_id vier, usa esse lote; senão consome
     * os lotes pela validade mais próxima. Retorna os movimentos gerados e o custo total.
     *
     * @return array{movimentos: EstoqueMovimento[], custo: float}
     */
    public static function saida(Produto $produto, float $quantidade, array $dados = []): array
    {
        return DB::transaction(function () use ($produto, $quantidade, $dados) {
            $saldo = (float) $produto->lotes()->lockForUpdate()->get(['id', 'quantidade'])->sum('quantidade');
            if ($quantidade > $saldo + 0.0001 && empty($dados['permitir_negativo'])) {
                throw ValidationException::withMessages([
                    'quantidade' => sprintf(
                        'Estoque insuficiente de %s: há %s %s e são necessários %s.',
                        $produto->nome, self::fmt($saldo), $produto->unidade, self::fmt($quantidade)
                    ),
                ]);
            }

            $lotes = ! empty($dados['produto_lote_id'])
                ? $produto->lotes()->whereKey($dados['produto_lote_id'])->get()
                : $produto->lotesComSaldo()->get();

            $restante = $quantidade;
            $movs = [];
            $custo = 0.0;
            foreach ($lotes as $lote) {
                if ($restante <= 0) {
                    break;
                }
                $usar = min($restante, (float) $lote->quantidade);
                if ($usar <= 0) {
                    continue;
                }
                $lote->decrement('quantidade', $usar);
                $custoUnit = $lote->custo_unitario ?: $produto->custo_medio;
                $custo += $usar * $custoUnit;
                $movs[] = self::registrarSaida($produto, $lote->id, $usar, $custoUnit, $dados);
                $restante -= $usar;
            }
            if ($restante > 0.0001) {
                // Só chega aqui com permitir_negativo: registra sem lote
                $custo += $restante * $produto->custo_medio;
                $movs[] = self::registrarSaida($produto, null, $restante, $produto->custo_medio, $dados);
            }

            return ['movimentos' => $movs, 'custo' => round($custo, 2)];
        });
    }

    private static function registrarSaida(Produto $p, ?int $loteId, float $qtd, float $custo, array $d): EstoqueMovimento
    {
        return EstoqueMovimento::create([
            'produto_id' => $p->id,
            'produto_lote_id' => $loteId,
            'tipo' => 'saida',
            'motivo' => $d['motivo'] ?? 'aplicacao',
            'quantidade' => $qtd,
            'custo_unitario' => $custo,
            'data' => $d['data'] ?? today(),
            'grupo_uuid' => $d['grupo_uuid'] ?? null,
            'lote_id' => $d['lote_id'] ?? null,
            'observacao' => $d['observacao'] ?? null,
            'user_id' => auth()->id(),
        ]);
    }

    /** Valor total do estoque da propriedade atual. */
    public static function valorTotal(): float
    {
        return (float) ProdutoLote::query()
            ->whereIn('produto_id', Produto::query()->select('id'))
            ->where('quantidade', '>', 0)
            ->sum(DB::raw('quantidade * custo_unitario'));
    }

    public static function fmt(float $n): string
    {
        return rtrim(rtrim(number_format($n, 3, ',', '.'), '0'), ',');
    }
}
