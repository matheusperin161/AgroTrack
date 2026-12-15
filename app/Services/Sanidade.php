<?php

namespace App\Services;

use App\Models\Animal;
use App\Models\Aplicacao;
use App\Models\LancamentoFinanceiro;
use App\Models\Pendencia;
use App\Models\Procedimento;
use App\Models\Produto;
use App\Models\Protocolo;
use App\Support\PropriedadeAtual;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class Sanidade
{
    /**
     * Registra a aplicação de um produto em um ou vários animais:
     * dá baixa no estoque, calcula carência e custo, fecha pendências e gera reforços.
     *
     * @param  int[]  $animalIds
     * @return Collection<Aplicacao>
     */
    public static function aplicar(Produto $produto, array $animalIds, array $dados): Collection
    {
        return DB::transaction(function () use ($produto, $animalIds, $dados) {
            $grupo = (string) Str::uuid();
            $data = Carbon::parse($dados['data'] ?? today());
            $dose = (float) $dados['dose'];
            $carencia = (int) ($dados['carencia_dias'] ?? $produto->carencia_dias);
            $qtdTotal = $dose * count($animalIds);

            $saida = Estoque::saida($produto, $qtdTotal, [
                'motivo' => 'aplicacao',
                'data' => $data,
                'grupo_uuid' => $grupo,
                'produto_lote_id' => $dados['produto_lote_id'] ?? null,
                'permitir_negativo' => $dados['permitir_negativo'] ?? false,
                'observacao' => count($animalIds).' animal(is)',
            ]);
            $custoPorAnimal = count($animalIds) ? round($saida['custo'] / count($animalIds), 2) : 0;
            $loteProdutoId = $saida['movimentos'][0]->produto_lote_id ?? null;

            $aplicacoes = collect();
            foreach ($animalIds as $animalId) {
                $ap = Aplicacao::create([
                    'animal_id' => $animalId,
                    'produto_id' => $produto->id,
                    'produto_lote_id' => $loteProdutoId,
                    'data' => $data,
                    'dose' => $dose,
                    'via' => $dados['via'] ?? $produto->via_padrao,
                    'responsavel' => $dados['responsavel'] ?? auth()->user()?->name,
                    'carencia_dias' => $carencia,
                    'carencia_ate' => $carencia > 0 ? $data->copy()->addDays($carencia) : null,
                    'custo' => $custoPorAnimal,
                    'grupo_uuid' => $grupo,
                    'observacao' => $dados['observacao'] ?? null,
                    'user_id' => auth()->id(),
                ]);
                $aplicacoes->push($ap);
                self::concluirPendencias($animalId, $produto->id, null, $ap->id, null, $data);
            }

            if ($saida['custo'] > 0) {
                LancamentoFinanceiro::create([
                    'tipo' => 'despesa',
                    'descricao' => "Sanidade: {$produto->nome} em ".count($animalIds).' animal(is)',
                    'valor' => $saida['custo'],
                    'data' => $data,
                    'pago_em' => $data,
                    'origem_type' => Aplicacao::class,
                    'origem_id' => $aplicacoes->first()->id,
                ]);
            }

            return $aplicacoes;
        });
    }

    /** @param int[] $animalIds */
    public static function registrarProcedimento(string $tipo, array $animalIds, array $dados): Collection
    {
        return DB::transaction(function () use ($tipo, $animalIds, $dados) {
            $grupo = (string) Str::uuid();
            $data = Carbon::parse($dados['data'] ?? today());

            return collect($animalIds)->map(function ($animalId) use ($tipo, $dados, $grupo, $data) {
                $proc = Procedimento::create([
                    'animal_id' => $animalId,
                    'tipo' => $tipo,
                    'data' => $data,
                    'diagnostico' => $dados['diagnostico'] ?? null,
                    'resultado' => $dados['resultado'] ?? null,
                    'responsavel' => $dados['responsavel'] ?? auth()->user()?->name,
                    'grupo_uuid' => $grupo,
                    'observacao' => $dados['observacao'] ?? null,
                    'user_id' => auth()->id(),
                ]);
                if ($tipo === 'castracao') {
                    Animal::whereKey($animalId)->update(['castrado' => true]);
                }
                self::concluirPendencias($animalId, null, $tipo, null, $proc->id, $data);

                return $proc;
            });
        });
    }

    /** Fecha as pendências abertas que esta aplicação/procedimento cumpre e gera reforço. */
    private static function concluirPendencias(int $animalId, ?int $produtoId, ?string $procTipo, ?int $apId, ?int $procId, Carbon $data): void
    {
        $pendencias = Pendencia::abertas()
            ->where('animal_id', $animalId)
            ->whereHas('protocolo', function ($q) use ($produtoId, $procTipo) {
                $produtoId
                    ? $q->where('acao', 'aplicacao')->where('produto_id', $produtoId)
                    : $q->where('acao', 'procedimento')->where('procedimento_tipo', $procTipo);
            })
            ->where('data_prevista', '<=', $data->copy()->addDays(60))
            ->with('protocolo')
            ->get();

        foreach ($pendencias as $p) {
            self::marcarFeita($p, $apId, $procId, $data);
        }
    }

    public static function marcarFeita(Pendencia $p, ?int $apId = null, ?int $procId = null, ?Carbon $data = null): void
    {
        $data ??= today();
        $p->update([
            'status' => 'feita',
            'feita_em' => now(),
            'aplicacao_id' => $apId,
            'procedimento_id' => $procId,
        ]);

        $proto = $p->protocolo;
        if (! $proto) {
            return;
        }
        // Reforço (2ª dose) – somente após a 1ª dose
        if ($proto->reforco_dias && $p->dose_numero === 1) {
            Pendencia::firstOrCreate([
                'animal_id' => $p->animal_id,
                'protocolo_id' => $proto->id,
                'dose_numero' => 2,
                'status' => 'pendente',
            ], [
                'propriedade_id' => $p->propriedade_id,
                'titulo' => "{$proto->nome} (reforço)",
                'data_prevista' => $data->copy()->addDays($proto->reforco_dias),
            ]);
        } elseif ($proto->repetir_dias) {
            Pendencia::firstOrCreate([
                'animal_id' => $p->animal_id,
                'protocolo_id' => $proto->id,
                'status' => 'pendente',
            ], [
                'propriedade_id' => $p->propriedade_id,
                'titulo' => $proto->nome,
                'dose_numero' => 1,
                'data_prevista' => $data->copy()->addDays($proto->repetir_dias),
            ]);
        }
    }

    /**
     * Gera pendências de todos os protocolos ativos para os animais elegíveis
     * que ainda não têm pendência aberta nem aplicação recente. Idempotente.
     */
    public static function gerarPendencias(?Protocolo $somente = null): int
    {
        $protocolos = $somente ? collect([$somente]) : Protocolo::where('ativo', true)->get();
        $criadas = 0;

        foreach ($protocolos as $proto) {
            $q = Animal::ativos()->whereNotNull('data_nascimento');
            if ($proto->sexo) {
                $q->where('sexo', $proto->sexo);
            }
            // Elegível se ainda não passou da idade máxima
            if ($proto->idade_max_dias) {
                $q->where('data_nascimento', '>=', today()->subDays($proto->idade_max_dias));
            }
            // Já tem pendência aberta ou já cumpriu (e não repete)?
            $q->whereDoesntHave('pendencias', fn ($p) => $p->where('protocolo_id', $proto->id)
                ->where(fn ($w) => $w->where('status', 'pendente')
                    ->when(! $proto->repetir_dias, fn ($x) => $x->orWhere('status', 'feita'))));

            // Já recebeu este produto/procedimento recentemente (ou alguma vez, se não repete)?
            $janela = $proto->repetir_dias ? today()->subDays($proto->repetir_dias) : null;
            if ($proto->acao === 'aplicacao' && $proto->produto_id) {
                $q->whereDoesntHave('aplicacoes', fn ($a) => $a->where('produto_id', $proto->produto_id)
                    ->when($janela, fn ($w) => $w->where('data', '>=', $janela)));
            } elseif ($proto->procedimento_tipo) {
                $q->whereDoesntHave('procedimentos', fn ($a) => $a->where('tipo', $proto->procedimento_tipo)
                    ->when($janela, fn ($w) => $w->where('data', '>=', $janela)));
            }

            foreach ($q->get(['id', 'data_nascimento', 'propriedade_id']) as $animal) {
                $prevista = self::dataPrevista($proto, $animal->data_nascimento);
                if (! $prevista) {
                    continue;
                }
                Pendencia::create([
                    'propriedade_id' => $animal->propriedade_id,
                    'animal_id' => $animal->id,
                    'protocolo_id' => $proto->id,
                    'titulo' => $proto->nome,
                    'data_prevista' => $prevista,
                    'dose_numero' => 1,
                ]);
                $criadas++;
            }
        }

        return $criadas;
    }

    /** Data em que o animal entra na janela do protocolo (ou próxima campanha). */
    public static function dataPrevista(Protocolo $proto, Carbon $nascimento): ?Carbon
    {
        // Pendências novas nunca nascem no passado: se a janela já abriu, vence hoje.
        $inicio = $proto->idade_min_dias ? $nascimento->copy()->addDays($proto->idade_min_dias) : today();
        $inicio = $inicio->max(today());

        if ($proto->meses) {
            // Próximo mês de campanha a partir do início da janela
            $cand = $inicio->copy()->startOfMonth();
            for ($i = 0; $i < 24; $i++) {
                if (in_array($cand->month, $proto->meses, true)) {
                    $data = $cand->copy()->max($inicio);
                    if ($proto->idade_max_dias && $data->gt($nascimento->copy()->addDays($proto->idade_max_dias))) {
                        return null;
                    }

                    return $data;
                }
                $cand->addMonth();
            }

            return null;
        }

        return $inicio;
    }

    /** Animais da lista que estão em carência (para o bloqueio de venda). */
    public static function emCarencia(array $animalIds, ?Carbon $data = null): Collection
    {
        $data ??= today();

        return Aplicacao::with('produto:id,nome')
            ->whereIn('animal_id', $animalIds)
            ->whereDate('carencia_ate', '>=', $data)
            ->get()
            ->groupBy('animal_id')
            ->map(fn ($aps) => $aps->sortByDesc('carencia_ate')->first());
    }

    public static function propriedadeId(): ?int
    {
        return PropriedadeAtual::id();
    }
}
