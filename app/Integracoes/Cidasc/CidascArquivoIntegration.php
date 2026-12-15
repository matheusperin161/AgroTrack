<?php

namespace App\Integracoes\Cidasc;

use App\Models\Animal;
use App\Models\Propriedade;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Fase 1: integração por arquivos. Gera a estratificação do rebanho no
 * formato usado na declaração/atualização de rebanho (faixas etárias por sexo).
 *
 * ATENÇÃO: as faixas abaixo seguem o padrão usual das declarações estaduais
 * (0-12, 13-24, 25-36 e acima de 36 meses). Confirme com o modelo atual da
 * CIDASC e ajuste FAIXAS se necessário.
 */
class CidascArquivoIntegration implements CidascIntegration
{
    public const FAIXAS = [
        '0 a 12 meses' => [0, 12],
        '13 a 24 meses' => [13, 24],
        '25 a 36 meses' => [25, 36],
        'Acima de 36 meses' => [37, 9999],
    ];

    public function relatorioAtualizacaoRebanho(Propriedade $propriedade): Collection
    {
        $animais = Animal::withoutGlobalScope('propriedade')
            ->where('propriedade_id', $propriedade->id)
            ->where('status', 'ativo')
            ->get(['sexo', 'data_nascimento']);

        return collect(self::FAIXAS)->map(function ($faixa, $rotulo) use ($animais) {
            [$min, $max] = $faixa;
            $naFaixa = $animais->filter(function ($a) use ($min, $max) {
                $m = $a->data_nascimento ? (int) Carbon::parse($a->data_nascimento)->diffInMonths(today()) : null;

                return $m !== null && $m >= $min && $m <= $max;
            });

            return [
                'faixa' => $rotulo,
                'machos' => $naFaixa->where('sexo', 'M')->count(),
                'femeas' => $naFaixa->where('sexo', 'F')->count(),
                'total' => $naFaixa->count(),
            ];
        })->values()->push([
            'faixa' => 'Sem data de nascimento',
            'machos' => $animais->whereNull('data_nascimento')->where('sexo', 'M')->count(),
            'femeas' => $animais->whereNull('data_nascimento')->where('sexo', 'F')->count(),
            'total' => $animais->whereNull('data_nascimento')->count(),
        ]);
    }

    public function enviarAtualizacaoRebanho(Propriedade $propriedade): string
    {
        throw IntegracaoIndisponivel::semApi();
    }

    public function consultarGtas(Propriedade $propriedade, \DateTimeInterface $desde): Collection
    {
        throw IntegracaoIndisponivel::semApi();
    }

    public function suportaSincronizacao(): bool
    {
        return false;
    }
}
