<?php

namespace App\Services;

use App\Models\Animal;
use App\Models\EventoReprodutivo;
use App\Models\Pesagem;
use App\Models\Produto;
use App\Models\Raca;
use App\Support\PropriedadeAtual;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Regras da reprodução: previsões (toque, retorno de cio, parto, quando a vaca
 * deve emprenhar de novo) e a situação reprodutiva de cada fêmea.
 */
class Reproducao
{
    /** Gestação média por grupo de raça (dias). */
    public const GESTACAO_GRUPO = ['zebuino' => 292, 'taurino' => 283, 'sintetico' => 287, 'adaptado' => 287];

    public const GESTACAO_PADRAO = 285;

    public const SITUACOES = ['aptas' => 'Prontas para inseminar', 'inseminadas' => 'Inseminadas (aguardando toque)', 'prenhes' => 'Prenhes', 'paridas' => 'Paridas em descanso', 'novilhas' => 'Novilhas ainda jovens', 'todas' => 'Todas as fêmeas'];

    public static function cfg(string $chave): int
    {
        return (int) config("agrotrack.reproducao.{$chave}");
    }

    // ------------------------------------------------------------- previsões

    public static function gestacaoDaRaca(?Raca $raca, int $nivel = 0): ?int
    {
        if (! $raca) {
            return null;
        }
        if ($raca->gestacao_dias) {
            return (int) $raca->gestacao_dias;
        }
        if ($raca->is_cruzamento && $nivel < 2) {
            $partes = array_filter([self::gestacaoDaRaca($raca->racaMae, $nivel + 1), self::gestacaoDaRaca($raca->racaPai, $nivel + 1)]);

            return $partes ? (int) round(array_sum($partes) / count($partes)) : null;
        }

        return self::GESTACAO_GRUPO[$raca->grupo] ?? null;
    }

    /** Gestação esperada: média entre a raça da vaca e a do touro/sêmen. */
    public static function gestacao(?Raca $racaVaca, ?Raca $racaTouro = null): int
    {
        $partes = array_filter([self::gestacaoDaRaca($racaVaca), self::gestacaoDaRaca($racaTouro)]);

        return $partes ? (int) round(array_sum($partes) / count($partes)) : self::GESTACAO_PADRAO;
    }

    /** @return array{diagnostico: string, retorno_cio_de: string, retorno_cio_ate: string, parto: string, gestacao: int} */
    public static function previsoes(CarbonInterface $cobertura, int $gestacao): array
    {
        $c = Carbon::parse($cobertura);

        return [
            'diagnostico' => $c->copy()->addDays(self::cfg('dias_diagnostico'))->toDateString(),
            'retorno_cio_de' => $c->copy()->addDays(18)->toDateString(),
            'retorno_cio_ate' => $c->copy()->addDays(24)->toDateString(),
            'parto' => $c->copy()->addDays($gestacao)->toDateString(),
            'gestacao' => $gestacao,
        ];
    }

    // ------------------------------------------------------------ lançamentos

    /** Insemina (IA/IATF) ou registra monta de uma ou várias fêmeas de uma vez. */
    public static function registrarCoberturas(array $femeaIds, array $d): array
    {
        return DB::transaction(function () use ($femeaIds, $d) {
            $femeas = Animal::with('raca.racaMae', 'raca.racaPai')->whereIn('id', $femeaIds)->lockForUpdate()->get();
            $erros = [];
            foreach ($femeas as $f) {
                if ($f->sexo !== 'F' || $f->status !== 'ativo') {
                    $erros[] = "{$f->brinco} não é uma fêmea ativa.";
                } elseif ($f->situacao_reprodutiva === 'prenhe' && empty($d['ignorar_prenhez'])) {
                    $erros[] = "{$f->brinco} está prenhe (parto previsto ".$f->previsao_parto?->format('d/m/Y').').';
                }
            }
            if ($erros) {
                throw ValidationException::withMessages(['femeas' => implode(' ', $erros)]);
            }

            $touro = ! empty($d['touro_id']) ? Animal::with('raca')->find($d['touro_id']) : null;
            $racaTouro = ! empty($d['semen_raca_id']) ? Raca::with('racaMae', 'racaPai')->find($d['semen_raca_id']) : $touro?->raca;
            $data = Carbon::parse($d['data']);
            $grupo = (string) Str::uuid();

            if (! empty($d['produto_id']) && in_array($d['tipo'], ['inseminacao', 'iatf'], true)) {
                Estoque::saida(Produto::findOrFail($d['produto_id']), count($femeas), [
                    'motivo' => 'inseminacao', 'data' => $data, 'grupo_uuid' => $grupo,
                    'observacao' => 'Inseminação de '.count($femeas).' fêmea(s)',
                ]);
            }

            $eventos = [];
            foreach ($femeas as $f) {
                $p = self::previsoes($data, self::gestacao($f->raca, $racaTouro));
                $eventos[] = EventoReprodutivo::create([
                    'femea_id' => $f->id, 'tipo' => $d['tipo'], 'data' => $data,
                    'touro_id' => $touro?->id, 'semen' => $d['semen'] ?? null, 'semen_raca_id' => $racaTouro?->id,
                    'produto_id' => $d['produto_id'] ?? null, 'protocolo' => $d['protocolo'] ?? null,
                    'responsavel' => $d['responsavel'] ?? null, 'escore_corporal' => $d['escore_corporal'] ?? null,
                    'observacao' => $d['observacao'] ?? null, 'estacao_monta_id' => $d['estacao_monta_id'] ?? null,
                    'previsao_diagnostico' => $p['diagnostico'], 'previsao_parto' => $p['parto'],
                    'user_id' => auth()->id(), 'grupo_uuid' => $grupo,
                ]);
                self::recalcular($f);
            }

            return $eventos;
        });
    }

    /** Toque / ultrassom. Cada item: femea_id, resultado (prenhe|vazia), dias_gestacao opcional. */
    public static function registrarDiagnosticos(array $itens, array $d): int
    {
        return DB::transaction(function () use ($itens, $d) {
            $data = Carbon::parse($d['data']);
            $n = 0;
            foreach ($itens as $it) {
                $f = Animal::with('raca.racaMae', 'raca.racaPai')->findOrFail($it['femea_id']);
                $cob = self::ultimaCobertura($f);
                $previsao = null;
                if ($it['resultado'] === 'prenhe') {
                    $racaTouro = $cob?->semenRaca ?? $cob?->touro?->raca;
                    $gest = self::gestacao($f->raca, $racaTouro);
                    if (! empty($it['dias_gestacao'])) {
                        // a idade da gestação no ultrassom manda: concepção = toque − dias
                        $previsao = $data->copy()->subDays((int) $it['dias_gestacao'])->addDays($gest);
                    } else {
                        $previsao = $cob?->previsao_parto ?? ($cob ? $cob->data->copy()->addDays($gest) : null);
                    }
                }
                EventoReprodutivo::create([
                    'femea_id' => $f->id, 'tipo' => 'diagnostico', 'data' => $data, 'resultado' => $it['resultado'],
                    'dias_gestacao' => $it['dias_gestacao'] ?? null, 'cobertura_id' => $cob?->id, 'previsao_parto' => $previsao,
                    'responsavel' => $d['responsavel'] ?? null, 'observacao' => $it['observacao'] ?? null, 'user_id' => auth()->id(),
                ]);
                self::recalcular($f);
                $n++;
            }

            return $n;
        });
    }

    /** Parto: cria o bezerro já ligado à mãe (e ao pai, se o touro é da fazenda). */
    public static function registrarParto(Animal $mae, array $d): EventoReprodutivo
    {
        return DB::transaction(function () use ($mae, $d) {
            $cob = self::ultimaCobertura($mae);
            $data = Carbon::parse($d['data']);
            $bezerro = null;
            if (($d['tipo_parto'] ?? 'normal') !== 'natimorto') {
                $racaPai = $cob?->semenRaca ?? $cob?->touro?->raca;
                $porSemen = $cob && ! $cob->touro_id && $cob->tipo !== 'monta_natural';
                $bezerro = Animal::create([
                    'brinco' => $d['brinco_cria'], 'brinco_cidasc' => $d['brinco_cidasc_cria'] ?? null, 'nome' => $d['nome_cria'] ?? null,
                    'sexo' => $d['sexo_cria'], 'data_nascimento' => $data, 'origem' => 'nascido', 'status' => 'ativo',
                    'mae_id' => $mae->id, 'pai_id' => $cob?->touro_id,
                    'pai_inseminacao' => $porSemen, 'pai_semen' => $porSemen ? $cob->semen : null,
                    ...self::racaDaCria($mae->raca, $racaPai),
                    'lote_id' => $mae->lote_id, 'pasto_id' => $mae->pasto_id,
                    'peso_entrada_kg' => $d['peso_cria_kg'] ?? null,
                ]);
                if (! empty($d['peso_cria_kg'])) {
                    Pesagem::create(['animal_id' => $bezerro->id, 'peso_kg' => $d['peso_cria_kg'], 'data' => $data, 'tipo' => 'entrada', 'fonte' => 'manual', 'user_id' => auth()->id()]);
                }
            }
            $ev = EventoReprodutivo::create([
                'femea_id' => $mae->id, 'tipo' => 'parto', 'data' => $data, 'cobertura_id' => $cob?->id,
                'bezerro_id' => $bezerro?->id, 'sexo_cria' => $d['sexo_cria'] ?? null, 'peso_cria_kg' => $d['peso_cria_kg'] ?? null,
                'tipo_parto' => $d['tipo_parto'] ?? 'normal', 'responsavel' => $d['responsavel'] ?? null,
                'observacao' => $d['observacao'] ?? null, 'user_id' => auth()->id(),
            ]);
            self::recalcular($mae);

            return $ev;
        });
    }

    public static function registrarAborto(Animal $f, array $d): EventoReprodutivo
    {
        $ev = EventoReprodutivo::create(['femea_id' => $f->id, 'tipo' => 'aborto', 'data' => $d['data'], 'cobertura_id' => self::ultimaCobertura($f)?->id, 'observacao' => $d['observacao'] ?? null, 'user_id' => auth()->id()]);
        self::recalcular($f);

        return $ev;
    }

    public static function excluir(EventoReprodutivo $ev): void
    {
        DB::transaction(function () use ($ev) {
            $f = $ev->femea;
            $ev->delete();
            if ($f) {
                self::recalcular($f);
            }
        });
    }

    /** Raça do bezerro: mesma raça dos pais, um cruzamento cadastrado ou só as raças de pai e mãe. */
    public static function racaDaCria(?Raca $mae, ?Raca $pai): array
    {
        if (! $mae || ! $pai || $mae->id === $pai->id) {
            return ['raca_id' => ($mae ?? $pai)?->id];
        }
        $cruz = Raca::where('is_cruzamento', true)->where(fn ($q) => $q->where(['raca_mae_id' => $mae->id, 'raca_pai_id' => $pai->id])->orWhere(['raca_mae_id' => $pai->id, 'raca_pai_id' => $mae->id]))->first();

        return ['raca_id' => $cruz?->id, 'raca_mae_id' => $mae->id, 'raca_pai_id' => $pai->id];
    }

    public static function ultimaCobertura(Animal $f): ?EventoReprodutivo
    {
        return EventoReprodutivo::with('touro.raca', 'semenRaca.racaMae', 'semenRaca.racaPai')->where('femea_id', $f->id)
            ->whereIn('tipo', EventoReprodutivo::COBERTURAS)->latest('data')->latest('id')->first();
    }

    /** Refaz a situação reprodutiva da fêmea a partir do histórico. */
    public static function recalcular(Animal $f): void
    {
        $sit = null;
        $cob = null;
        $prev = null;
        $parto = null;
        foreach (EventoReprodutivo::where('femea_id', $f->id)->orderBy('data')->orderBy('id')->get() as $e) {
            if ($e->ehCobertura()) {
                [$sit, $cob, $prev] = ['inseminada', $e->data, $e->previsao_parto];
            } elseif ($e->tipo === 'diagnostico') {
                [$sit, $prev] = $e->resultado === 'prenhe' ? ['prenhe', $e->previsao_parto ?? $prev] : ['vazia', null];
            } elseif ($e->tipo === 'parto') {
                [$sit, $parto, $prev] = ['parida', $e->data, null];
            } elseif ($e->tipo === 'aborto') {
                [$sit, $prev] = ['vazia', null];
            }
        }
        $f->forceFill(['situacao_reprodutiva' => $sit, 'ultima_cobertura' => $cob, 'previsao_parto' => $prev, 'ultimo_parto' => $parto])->saveQuietly();
    }

    // ------------------------------------------------------------- consultas

    /** Fêmeas em idade de reprodução (já pariram ou passaram da idade mínima). */
    public static function femeasReproducao(): Builder
    {
        $limite = today()->subMonths(self::cfg('idade_novilha_meses'));

        return Animal::where('sexo', 'F')->where('status', 'ativo')
            ->where(fn ($q) => $q->whereNotNull('ultimo_parto')->orWhereNotNull('situacao_reprodutiva')->orWhere('data_nascimento', '<=', $limite)->orWhereNull('data_nascimento'));
    }

    public static function filtrar(Builder $q, string $sit): Builder
    {
        $espera = today()->subDays(self::cfg('dias_espera_pos_parto'));
        $limite = today()->subMonths(self::cfg('idade_novilha_meses'));

        return match ($sit) {
            'aptas' => $q->where(fn ($w) => $w
                ->where(fn ($v) => $v->where(fn ($s) => $s->whereNull('situacao_reprodutiva')->orWhere('situacao_reprodutiva', 'vazia'))
                    ->where(fn ($i) => $i->whereNotNull('ultimo_parto')->orWhere('data_nascimento', '<=', $limite)->orWhereNull('data_nascimento')))
                ->orWhere(fn ($v) => $v->where('situacao_reprodutiva', 'parida')->where('ultimo_parto', '<=', $espera))),
            'inseminadas' => $q->where('situacao_reprodutiva', 'inseminada'),
            'prenhes' => $q->where('situacao_reprodutiva', 'prenhe'),
            'paridas' => $q->where('situacao_reprodutiva', 'parida')->where('ultimo_parto', '>', $espera),
            'novilhas' => $q->whereNull('situacao_reprodutiva')->whereNull('ultimo_parto')->where('data_nascimento', '>', $limite),
            default => $q,
        };
    }

    /** Texto da situação e o que vem a seguir, para mostrar na tela. */
    public static function situacao(Animal $f): array
    {
        $hoje = today();
        $dias = fn (?CarbonInterface $d) => $d ? (int) $hoje->diffInDays($d, false) : null;
        $sit = $f->situacao_reprodutiva;

        if ($sit === 'prenhe') {
            $n = $dias($f->previsao_parto);

            return ['codigo' => 'prenhe', 'rotulo' => 'Prenhe', 'tom' => 'bom', 'detalhe' => $f->previsao_parto
                ? ('Parto previsto '.$f->previsao_parto->format('d/m/Y').($n >= 0 ? " (faltam {$n} dias)" : ' (atrasado '.abs($n).' dias)'))
                : 'Prenhe, sem data de cobertura'];
        }
        if ($sit === 'inseminada') {
            $toque = $f->ultima_cobertura?->copy()->addDays(self::cfg('dias_diagnostico'));
            $n = $dias($toque);

            return ['codigo' => 'inseminada', 'rotulo' => 'Inseminada', 'tom' => $n !== null && $n < 0 ? 'alerta' : 'info',
                'detalhe' => 'Coberta em '.$f->ultima_cobertura?->format('d/m/Y').' · toque '.($n !== null && $n < 0 ? 'atrasado desde ' : 'em ').$toque?->format('d/m/Y')
                    .($f->previsao_parto ? ' · se emprenhou, parto em '.$f->previsao_parto->format('d/m/Y') : '')];
        }
        if ($sit === 'parida' && $f->ultimo_parto) {
            $apta = $f->ultimo_parto->copy()->addDays(self::cfg('dias_espera_pos_parto'));
            $meta = $f->ultimo_parto->copy()->addDays(self::cfg('dias_meta_prenhez'));
            if ($apta->gt($hoje)) {
                return ['codigo' => 'parida', 'rotulo' => 'Parida', 'tom' => 'info', 'detalhe' => 'Pariu em '.$f->ultimo_parto->format('d/m/Y').' · pronta para inseminar a partir de '.$apta->format('d/m/Y').' · deve emprenhar até '.$meta->format('d/m/Y')];
            }

            return ['codigo' => 'apta', 'rotulo' => 'Pronta para inseminar', 'tom' => $meta->lt($hoje) ? 'alerta' : 'bom',
                'detalhe' => 'Pariu há '.(int) $f->ultimo_parto->diffInDays($hoje).' dias · '.($meta->lt($hoje) ? 'passou da meta de emprenhar ('.$meta->format('d/m/Y').')' : 'deve emprenhar até '.$meta->format('d/m/Y'))];
        }
        $aptaEm = $f->data_nascimento?->copy()->addMonths(self::cfg('idade_novilha_meses'));
        if (! $f->ultimo_parto && $aptaEm && $aptaEm->gt($hoje)) {
            return ['codigo' => 'novilha', 'rotulo' => 'Novilha', 'tom' => 'neutro', 'detalhe' => 'Idade para inseminar a partir de '.$aptaEm->format('d/m/Y')];
        }

        return ['codigo' => 'apta', 'rotulo' => $sit === 'vazia' ? 'Vazia · pronta para inseminar' : 'Pronta para inseminar', 'tom' => 'bom', 'detalhe' => $sit === 'vazia' ? 'Último toque deu vazia' : ($f->ultimo_parto ? 'Pariu em '.$f->ultimo_parto->format('d/m/Y') : 'Ainda sem cobertura registrada')];
    }

    /** Indicadores dos últimos 12 meses. */
    public static function indicadores(): array
    {
        $desde = today()->subYear();
        $diag = EventoReprodutivo::where('tipo', 'diagnostico')->where('data', '>=', $desde);
        $total = (clone $diag)->count();
        $prenhes = (clone $diag)->where('resultado', 'prenhe')->count();
        $ia = DB::table('eventos_reprodutivos as d')->join('eventos_reprodutivos as c', 'c.id', '=', 'd.cobertura_id')
            ->where('d.propriedade_id', PropriedadeAtual::id())->where('d.tipo', 'diagnostico')->where('d.data', '>=', $desde)->whereIn('c.tipo', ['inseminacao', 'iatf']);
        $iaTotal = (clone $ia)->count();
        $iaPrenhe = (clone $ia)->where('d.resultado', 'prenhe')->count();

        // intervalo entre partos (média, dias)
        $partos = EventoReprodutivo::where('tipo', 'parto')->orderBy('femea_id')->orderBy('data')->get(['femea_id', 'data'])->groupBy('femea_id');
        $intervalos = [];
        foreach ($partos as $lista) {
            for ($i = 1; $i < $lista->count(); $i++) {
                $intervalos[] = $lista[$i - 1]->data->diffInDays($lista[$i]->data);
            }
        }

        return [
            'taxa_prenhez' => $total ? round($prenhes / $total * 100, 1) : null,
            'taxa_concepcao_ia' => $iaTotal ? round($iaPrenhe / $iaTotal * 100, 1) : null,
            'diagnosticos' => $total,
            'intervalo_partos' => $intervalos ? (int) round(array_sum($intervalos) / count($intervalos)) : null,
            'partos_12m' => EventoReprodutivo::where('tipo', 'parto')->where('data', '>=', $desde)->count(),
            'inseminacoes_12m' => EventoReprodutivo::whereIn('tipo', ['inseminacao', 'iatf'])->where('data', '>=', $desde)->count(),
        ];
    }

    /** Próximos acontecimentos: toques, retornos de cio e partos. */
    public static function agenda(int $dias = 30): array
    {
        $ate = today()->addDays($dias);
        $toque = self::cfg('dias_diagnostico');
        $base = fn () => Animal::where('sexo', 'F')->where('status', 'ativo');
        $item = fn (Animal $a, string $tipo, CarbonInterface $data, string $texto) => [
            'tipo' => $tipo, 'data' => $data->toDateString(), 'atrasado' => $data->lt(today()), 'texto' => $texto,
            'animal' => ['id' => $a->id, 'brinco' => $a->brinco, 'nome' => $a->nome],
        ];
        $lista = [];
        foreach ($base()->where('situacao_reprodutiva', 'inseminada')->where('ultima_cobertura', '<=', $ate->copy()->subDays($toque))->orderBy('ultima_cobertura')->limit(200)->get() as $a) {
            $lista[] = $item($a, 'toque', $a->ultima_cobertura->copy()->addDays($toque), 'Fazer o toque (coberta em '.$a->ultima_cobertura->format('d/m').')');
        }
        foreach ($base()->where('situacao_reprodutiva', 'inseminada')->whereBetween('ultima_cobertura', [today()->subDays(24), $ate->copy()->subDays(18)])->limit(200)->get() as $a) {
            $de = $a->ultima_cobertura->copy()->addDays(18);
            if ($a->ultima_cobertura->copy()->addDays(24)->gte(today())) {
                $lista[] = $item($a, 'cio', $de->lt(today()) ? today() : $de, 'Observar retorno de cio até '.$a->ultima_cobertura->copy()->addDays(24)->format('d/m'));
            }
        }
        foreach ($base()->where('situacao_reprodutiva', 'prenhe')->whereNotNull('previsao_parto')->where('previsao_parto', '<=', $ate)->orderBy('previsao_parto')->limit(200)->get() as $a) {
            $lista[] = $item($a, 'parto', $a->previsao_parto, 'Parto previsto');
        }
        $espera = self::cfg('dias_espera_pos_parto');
        foreach ($base()->where('situacao_reprodutiva', 'parida')->whereBetween('ultimo_parto', [today()->subDays($espera), $ate->copy()->subDays($espera)])->limit(200)->get() as $a) {
            $lista[] = $item($a, 'apta', $a->ultimo_parto->copy()->addDays($espera), 'Fica pronta para inseminar (pariu em '.$a->ultimo_parto->format('d/m').')');
        }
        usort($lista, fn ($x, $y) => [$x['data'], $x['tipo']] <=> [$y['data'], $y['tipo']]);

        return $lista;
    }

    /** Partos previstos por mês (próximos 12 meses), para o calendário de nascimentos. */
    public static function partosPorMes(): array
    {
        $contagem = Animal::where('sexo', 'F')->where('status', 'ativo')->where('situacao_reprodutiva', 'prenhe')->whereNotNull('previsao_parto')
            ->where('previsao_parto', '<', today()->startOfMonth()->addMonths(12))->get(['previsao_parto'])
            ->groupBy(fn ($a) => max($a->previsao_parto->format('Y-m'), today()->format('Y-m')))->map->count();
        $r = [];
        for ($i = 0; $i < 12; $i++) {
            $m = today()->startOfMonth()->addMonths($i)->format('Y-m');
            $r[] = ['mes' => $m, 'total' => $contagem[$m] ?? 0];
        }

        return $r;
    }
}
