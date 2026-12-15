<?php

namespace App\Services;

use App\Models\Animal;
use App\Models\Propriedade;
use App\Support\PropriedadeAtual;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Cálculos de desempenho: GMD, arrobas e projeção de abate.
 */
class Desempenho
{
    public const KG_POR_ARROBA = 15;

    /** Arrobas de carcaça estimadas a partir do peso vivo. */
    public static function arrobas(?float $pesoVivo, ?float $rendimento = null): ?float
    {
        if (! $pesoVivo) {
            return null;
        }
        $rendimento ??= (float) (PropriedadeAtual::get()?->rendimento_carcaca_padrao ?? 50);

        return round($pesoVivo * ($rendimento / 100) / self::KG_POR_ARROBA, 2);
    }

    /** GMD entre duas pesagens (kg/dia). */
    public static function gmd(float $pesoInicial, CarbonInterface $dataInicial, float $pesoFinal, CarbonInterface $dataFinal): ?float
    {
        $dias = $dataInicial->diffInDays($dataFinal);

        return $dias > 0 ? round(($pesoFinal - $pesoInicial) / $dias, 3) : null;
    }

    /**
     * Resumo de desempenho de um animal: série de pesagens com GMD entre elas,
     * GMD do período, GMD recente, arrobas e projeção para o peso de abate.
     */
    public static function resumo(Animal $animal, ?Propriedade $prop = null): array
    {
        $prop ??= PropriedadeAtual::get();
        $meta = (float) ($prop?->meta_peso_abate_kg ?? 540);
        $pesagens = $animal->relationLoaded('pesagens') ? $animal->pesagens : $animal->pesagens()->get();

        $serie = [];
        $anterior = null;
        foreach ($pesagens as $p) {
            $serie[] = [
                'id' => $p->id,
                'data' => $p->data->toDateString(),
                'peso_kg' => $p->peso_kg,
                'arrobas' => self::arrobas($p->peso_kg),
                'gmd' => $anterior ? self::gmd($anterior->peso_kg, $anterior->data, $p->peso_kg, $p->data) : null,
                'tipo' => $p->tipo,
            ];
            $anterior = $p;
        }

        $primeira = $pesagens->first();
        $ultima = $pesagens->last();
        $gmdPeriodo = ($primeira && $ultima && $primeira->id !== $ultima->id)
            ? self::gmd($primeira->peso_kg, $primeira->data, $ultima->peso_kg, $ultima->data) : null;
        $gmdRecente = count($serie) >= 2 ? end($serie)['gmd'] : null;

        $pesoAtual = $ultima?->peso_kg ?? $animal->peso_entrada_kg;
        $projecao = self::projecaoAbate($pesoAtual, $gmdRecente ?? $gmdPeriodo, $meta, $ultima?->data);

        return [
            'serie' => $serie,
            'peso_atual' => $pesoAtual,
            'arrobas_atual' => self::arrobas($pesoAtual),
            'gmd_periodo' => $gmdPeriodo,
            'gmd_recente' => $gmdRecente,
            'meta_peso' => $meta,
            'projecao_abate' => $projecao,
            'ultima_pesagem' => $ultima?->data?->toDateString(),
        ];
    }

    /** Data estimada em que o animal atinge a meta, ou null se não for possível estimar. */
    public static function projecaoAbate(?float $pesoAtual, ?float $gmd, float $meta, ?CarbonInterface $apartirDe = null): ?string
    {
        if (! $pesoAtual) {
            return null;
        }
        if ($pesoAtual >= $meta) {
            return today()->toDateString();
        }
        if (! $gmd || $gmd <= 0) {
            return null;
        }
        $dias = (int) ceil(($meta - $pesoAtual) / $gmd);
        $data = ($apartirDe ?? today())->copy()->addDays($dias);

        return $data->lt(today()) ? today()->toDateString() : $data->toDateString();
    }

    /**
     * GMD de cada animal ativo entre as duas últimas pesagens (via SQL, eficiente).
     * Retorna coleção [animal_id, brinco, nome, peso_atual, gmd, dias].
     */
    public static function gmdPorAnimal(?int $loteId = null): Collection
    {
        $propId = PropriedadeAtual::id();
        $sql = <<<'SQL'
            with ult as (
                select p.animal_id, p.peso_kg, p.data,
                       row_number() over (partition by p.animal_id order by p.data desc, p.id desc) as rn
                from pesagens p
                join animais a on a.id = p.animal_id
                where a.propriedade_id = ? and a.status = 'ativo' and a.deleted_at is null
            )
            select a.id as animal_id, a.brinco, a.nome, a.sexo, a.lote_id,
                   u1.peso_kg as peso_atual, u1.data as data_atual,
                   u2.peso_kg as peso_anterior, u2.data as data_anterior
            from animais a
            join ult u1 on u1.animal_id = a.id and u1.rn = 1
            left join ult u2 on u2.animal_id = a.id and u2.rn = 2
            where a.propriedade_id = ? and a.status = 'ativo' and a.deleted_at is null
        SQL;
        $binds = [$propId, $propId];
        if ($loteId) {
            $sql .= ' and a.lote_id = ?';
            $binds[] = $loteId;
        }

        return collect(DB::select($sql, $binds))->map(function ($r) {
            $dias = $r->data_anterior ? Carbon::parse($r->data_anterior)->diffInDays(Carbon::parse($r->data_atual)) : null;
            $gmd = ($dias && $dias > 0) ? round(($r->peso_atual - $r->peso_anterior) / $dias, 3) : null;

            return [
                'animal_id' => $r->animal_id,
                'brinco' => $r->brinco,
                'nome' => $r->nome,
                'sexo' => $r->sexo,
                'peso_atual' => (float) $r->peso_atual,
                'data_atual' => $r->data_atual,
                'gmd' => $gmd,
                'dias' => $dias,
            ];
        });
    }

    /**
     * Peso médio do rebanho ativo ao fim de cada mês (últimos 12 meses),
     * usando a pesagem mais recente de cada animal até aquela data.
     */
    public static function evolucaoPesoMedio(int $meses = 12): Collection
    {
        $sql = <<<'SQL'
            select to_char(m, 'YYYY-MM') as mes, round(avg(ult.peso_kg)::numeric, 1) as peso_medio, count(*) as animais
            from generate_series(date_trunc('month', current_date) - (? || ' months')::interval, date_trunc('month', current_date), interval '1 month') as m
            cross join lateral (
                select distinct on (p.animal_id) p.peso_kg
                from pesagens p
                join animais a on a.id = p.animal_id
                where a.propriedade_id = ? and a.status = 'ativo' and a.deleted_at is null
                  and p.data < m + interval '1 month'
                order by p.animal_id, p.data desc, p.id desc
            ) ult
            group by m
            order by m
        SQL;

        return collect(DB::select($sql, [$meses - 1, PropriedadeAtual::id()]));
    }
}
