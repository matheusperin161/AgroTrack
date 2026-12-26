<?php

namespace App\Services;

use App\Models\Animal;
use App\Models\CategoriaFinanceira;
use App\Models\LancamentoFinanceiro;
use App\Models\Movimentacao;
use App\Models\Venda;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Regras da venda de gado:
 *  - por cabeça: preço × nº de animais
 *  - por peso vivo: (peso de embarque, ou peso na fazenda − quebra) × R$/kg
 *  - por rendimento de carcaça: (carcaça ÷ 15) arrobas × R$/@
 * Descontos: Funrural (%), frete, comissão e outros; bonificação soma.
 */
class Vendas
{
    public const TIPOS = ['cabeca' => 'Por cabeça', 'peso_vivo' => 'Por peso vivo (kg)', 'rendimento_carcaca' => 'Por arroba (rendimento de carcaça)'];

    public const FUNRURAL_PADRAO = 1.5;

    /** @param array<int, array{animal_id:int, peso_kg:?float}> $itens */
    public static function calcular(string $tipo, array $itens, array $d): array
    {
        $n = count($itens);
        $pesoFazenda = round(array_sum(array_map(fn ($i) => (float) ($i['peso_kg'] ?? 0), $itens)), 2);
        if (! empty($d['peso_vivo_fazenda_kg'])) {
            $pesoFazenda = (float) $d['peso_vivo_fazenda_kg'];
        }
        $r = [
            'quantidade_animais' => $n, 'peso_vivo_fazenda_kg' => $pesoFazenda ?: null,
            'peso_vivo_embarque_kg' => null, 'quebra_percentual' => null, 'peso_carcaca_fria_kg' => null,
            'rendimento_carcaca' => null, 'rendimento_esperado' => null, 'arrobas' => null,
        ];

        switch ($tipo) {
            case 'cabeca':
                $bruto = (float) $d['preco_cabeca'] * $n;
                break;
            case 'peso_vivo':
                $quebra = (float) ($d['quebra_percentual'] ?? 0);
                $embarque = ! empty($d['peso_vivo_embarque_kg']) ? (float) $d['peso_vivo_embarque_kg'] : round($pesoFazenda * (1 - $quebra / 100), 2);
                if ($pesoFazenda > 0 && ! empty($d['peso_vivo_embarque_kg'])) {
                    $quebra = round((1 - $embarque / $pesoFazenda) * 100, 2);
                }
                $r['peso_vivo_embarque_kg'] = $embarque;
                $r['quebra_percentual'] = $quebra;
                $bruto = $embarque * (float) $d['preco_kg'];
                break;
            default: // rendimento_carcaca
                $esperado = (float) ($d['rendimento_esperado'] ?? 50);
                $carcaca = ! empty($d['peso_carcaca_fria_kg']) ? (float) $d['peso_carcaca_fria_kg'] : round($pesoFazenda * $esperado / 100, 2);
                $r['peso_carcaca_fria_kg'] = $carcaca;
                $r['rendimento_esperado'] = $esperado;
                $r['rendimento_carcaca'] = $pesoFazenda > 0 ? round($carcaca / $pesoFazenda * 100, 2) : null;
                $r['arrobas'] = round($carcaca / 15, 3);
                $bruto = $r['arrobas'] * (float) $d['preco_arroba'];
        }

        $bruto = round($bruto, 2);
        $pct = (float) ($d['funrural_percentual'] ?? 0);
        $funrural = round($bruto * $pct / 100, 2);
        $descontos = $funrural + (float) ($d['desconto_frete'] ?? 0) + (float) ($d['desconto_comissao'] ?? 0) + (float) ($d['outros_descontos'] ?? 0);

        return $r + [
            'valor_bruto' => $bruto,
            'funrural_percentual' => $pct,
            'desconto_funrural' => $funrural,
            'valor_liquido' => round($bruto - $descontos + (float) ($d['bonificacoes'] ?? 0), 2),
        ];
    }

    /** Animais em carência na data, com o produto e até quando. */
    public static function emCarencia(array $ids, Carbon $data): Collection
    {
        $aps = Sanidade::emCarencia($ids, $data);
        if ($aps->isEmpty()) {
            return collect();
        }
        $brincos = Animal::whereIn('id', $aps->keys())->pluck('brinco', 'id');

        return $aps->map(fn ($ap, $id) => ['animal_id' => $id, 'brinco' => $brincos[$id] ?? $id, 'produto' => $ap->produto?->nome, 'ate' => $ap->carencia_ate->toDateString()])->values();
    }

    public static function registrar(array $d): Venda
    {
        $data = Carbon::parse($d['data']);
        $ids = array_map(fn ($i) => (int) $i['animal_id'], $d['itens']);

        $carencia = self::emCarencia($ids, $data);
        if ($carencia->isNotEmpty() && empty($d['confirmar_carencia'])) {
            throw ValidationException::withMessages(['carencia' => 'Em carência: '.$carencia->map(fn ($c) => "brinco {$c['brinco']} ({$c['produto']}, até ".Carbon::parse($c['ate'])->format('d/m/Y').')')->join('; ').'. Animais em carência não podem ir para abate.']);
        }

        return DB::transaction(function () use ($d, $data, $ids, $carencia) {
            $animais = Animal::whereIn('id', $ids)->where('status', 'ativo')->lockForUpdate()->get()->keyBy('id');
            if ($animais->count() !== count(array_unique($ids))) {
                throw ValidationException::withMessages(['itens' => 'Algum animal escolhido já foi vendido ou não está mais ativo.']);
            }
            $calc = self::calcular($d['tipo_venda'], $d['itens'], $d);
            $prazo = (int) ($d['prazo_dias'] ?? 0);

            // Campo em branco no formulário chega como null; no banco, sem desconto é zero.
            foreach (['desconto_frete', 'desconto_comissao', 'outros_descontos', 'bonificacoes'] as $campo) {
                $d[$campo] = (float) ($d[$campo] ?? 0);
            }

            $venda = Venda::create(collect($d)->only([
                'data', 'comprador_id', 'tipo_venda', 'preco_arroba', 'preco_kg', 'preco_cabeca', 'desconto_frete', 'desconto_comissao',
                'outros_descontos', 'bonificacoes', 'bonificacao_descricao', 'forma_pagamento', 'prazo_dias', 'gta', 'nota_fiscal', 'observacoes',
            ])->all() + $calc + [
                'status' => 'concluida',
                'vencimento' => $prazo > 0 ? $data->copy()->addDays($prazo) : null,
                'carencia_confirmada' => $carencia->isNotEmpty(),
                'user_id' => auth()->id(),
            ]);

            // valor de cada animal: proporcional ao peso (ou igual, se sem peso / por cabeça)
            $pesoTotal = array_sum(array_map(fn ($i) => (float) ($i['peso_kg'] ?? 0), $d['itens']));
            $grupo = (string) Str::uuid();
            foreach ($d['itens'] as $i) {
                $peso = (float) ($i['peso_kg'] ?? 0);
                $fracao = $d['tipo_venda'] !== 'cabeca' && $pesoTotal > 0 ? $peso / $pesoTotal : 1 / count($d['itens']);
                $a = $animais[(int) $i['animal_id']];
                $venda->itens()->create([
                    'animal_id' => $a->id,
                    'peso_estimado_kg' => $a->peso_atual,
                    'peso_vivo_fazenda_kg' => $peso ?: null,
                    'valor' => round($calc['valor_bruto'] * $fracao, 2),
                ]);
                $a->update(['status' => 'vendido', 'data_saida' => $data]);
                Movimentacao::create([
                    'animal_id' => $a->id, 'tipo' => 'venda', 'data' => $data, 'gta' => $d['gta'] ?? null,
                    'contato_id' => $d['comprador_id'] ?? null, 'venda_id' => $venda->id, 'grupo_uuid' => $grupo,
                    'pasto_origem_id' => $a->pasto_id, 'lote_origem_id' => $a->lote_id, 'user_id' => auth()->id(),
                ]);
            }

            LancamentoFinanceiro::create([
                'tipo' => 'receita',
                'categoria_id' => CategoriaFinanceira::idPorNome('Venda de animais', 'receita'),
                'descricao' => "Venda de {$calc['quantidade_animais']} animal(is)",
                'referencia' => $d['nota_fiscal'] ?? null,
                'valor' => $calc['valor_liquido'],
                'data' => $data,
                'vencimento' => $venda->vencimento,
                'pago_em' => $prazo > 0 ? null : $data,
                'forma_pagamento' => $d['forma_pagamento'] ?? null,
                'contato_id' => $d['comprador_id'] ?? null,
                'venda_id' => $venda->id,
                'origem_type' => Venda::class,
                'origem_id' => $venda->id,
                'user_id' => auth()->id(),
            ]);

            return $venda;
        });
    }

    public static function cancelar(Venda $venda): void
    {
        DB::transaction(function () use ($venda) {
            foreach ($venda->itens()->with('animal')->get() as $item) {
                $item->animal?->update(['status' => 'ativo', 'data_saida' => null]);
            }
            Movimentacao::where('venda_id', $venda->id)->delete();
            LancamentoFinanceiro::where('venda_id', $venda->id)->delete();
            $venda->update(['status' => 'cancelada']);
        });
    }
}
