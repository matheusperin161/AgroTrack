<?php

namespace App\Services;

use App\Models\Animal;
use Illuminate\Database\Eloquent\Builder;

/**
 * Categoria zootécnica calculada pela idade e sexo.
 *
 * Regras (ajustáveis aqui):
 *  - até 12 meses ............ bezerro / bezerra
 *  - macho 12 a 24 meses ..... garrote
 *  - macho acima de 24 meses . touro (se marcado como reprodutor) ou boi
 *  - fêmea 12 a 36 meses ..... novilha (vira vaca antes se já tiver cria)
 *  - fêmea acima de 36 meses . vaca
 */
class Categoria
{
    public const BEZERRO_ATE_MESES = 12;

    public const GARROTE_ATE_MESES = 24;

    public const NOVILHA_ATE_MESES = 36;

    public const ROTULOS = [
        'bezerro' => 'Bezerro',
        'bezerra' => 'Bezerra',
        'garrote' => 'Garrote',
        'novilha' => 'Novilha',
        'boi' => 'Boi',
        'vaca' => 'Vaca',
        'touro' => 'Touro',
    ];

    public static function calcular(Animal $a): ?string
    {
        $meses = $a->idade_meses;
        if ($meses === null) {
            return null;
        }
        if ($a->sexo === 'M') {
            if ($meses < self::BEZERRO_ATE_MESES) {
                return 'bezerro';
            }
            if ($meses < self::GARROTE_ATE_MESES) {
                return 'garrote';
            }

            return $a->reprodutor && ! $a->castrado ? 'touro' : 'boi';
        }
        if ($meses < self::BEZERRO_ATE_MESES) {
            return 'bezerra';
        }
        $temCria = isset($a->filhos_como_mae_count)
            ? $a->filhos_como_mae_count > 0
            : $a->filhosComoMae()->exists();
        if ($meses < self::NOVILHA_ATE_MESES && ! $temCria) {
            return 'novilha';
        }

        return 'vaca';
    }

    public static function rotulo(?string $categoria, ?string $sexo = null): ?string
    {
        return $categoria ? (self::ROTULOS[$categoria] ?? ucfirst($categoria)) : null;
    }

    public static function aplicarFiltro(Builder $q, string $categoria): Builder
    {
        $hoje = today();
        $limBezerro = $hoje->copy()->subMonths(self::BEZERRO_ATE_MESES);
        $limGarrote = $hoje->copy()->subMonths(self::GARROTE_ATE_MESES);
        $limNovilha = $hoje->copy()->subMonths(self::NOVILHA_ATE_MESES);
        $temCria = fn ($w) => $w->whereExists(fn ($s) => $s->from('animais as f')->whereColumn('f.mae_id', 'animais.id'));

        return match ($categoria) {
            'bezerro' => $q->where('sexo', 'M')->where('data_nascimento', '>', $limBezerro),
            'bezerra' => $q->where('sexo', 'F')->where('data_nascimento', '>', $limBezerro),
            'garrote' => $q->where('sexo', 'M')->whereBetween('data_nascimento', [$limGarrote->copy()->addDay(), $limBezerro]),
            'boi' => $q->where('sexo', 'M')->where('data_nascimento', '<=', $limGarrote)
                ->where(fn ($w) => $w->where('reprodutor', false)->orWhere('castrado', true)),
            'touro' => $q->where('sexo', 'M')->where('data_nascimento', '<=', $limGarrote)
                ->where('reprodutor', true)->where('castrado', false),
            'novilha' => $q->where('sexo', 'F')->whereBetween('data_nascimento', [$limNovilha->copy()->addDay(), $limBezerro])
                ->whereNot($temCria),
            'vaca' => $q->where('sexo', 'F')->where(fn ($w) => $w->where('data_nascimento', '<=', $limNovilha)
                ->orWhere(fn ($x) => $x->where('data_nascimento', '<=', $limBezerro)->where($temCria))),
            default => $q,
        };
    }
}
