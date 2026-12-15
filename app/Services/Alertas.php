<?php

namespace App\Services;

use App\Models\Alerta;
use App\Models\Animal;
use App\Models\Pendencia;
use App\Models\Produto;
use App\Notifications\Canais\CanalNotificacao;
use App\Support\PropriedadeAtual;

/**
 * Central de alertas: varre estoque e pendências e registra alertas
 * (sem duplicar, usando a coluna "chave"). Envio por e-mail/WhatsApp
 * fica nos canais de App\Notifications\Canais.
 */
class Alertas
{
    public static function atualizar(): void
    {
        $propId = PropriedadeAtual::id();
        if (! $propId) {
            return;
        }
        $ativas = [];

        foreach (Produto::where('ativo', true)->withSum('lotes', 'quantidade')->get() as $p) {
            $saldo = (float) $p->lotes_sum_quantidade;
            if ($p->estoque_minimo > 0 && $saldo < $p->estoque_minimo) {
                $ativas[] = self::registrar('estoque_minimo', "estoque_minimo:{$p->id}", 'aviso',
                    "{$p->nome} abaixo do mínimo",
                    'Há '.Estoque::fmt($saldo)." {$p->unidade}; mínimo de ".Estoque::fmt($p->estoque_minimo).'.',
                    "/estoque/{$p->id}");
            }
            foreach ($p->lotes()->where('quantidade', '>', 0)->whereNotNull('validade')->get() as $l) {
                $lote = $l->lote_fabricante ? " (lote {$l->lote_fabricante})" : '';
                if ($l->validade->lt(today())) {
                    $ativas[] = self::registrar('vencido', "vencido:{$l->id}", 'critico',
                        "{$p->nome}{$lote} vencido",
                        'Venceu em '.$l->validade->format('d/m/Y').'. Não use e dê baixa no estoque.',
                        "/estoque/{$p->id}");
                } elseif ($l->validade->lte(today()->addDays(30))) {
                    $ativas[] = self::registrar('vencendo', "vencendo:{$l->id}", 'aviso',
                        "{$p->nome}{$lote} vence em ".today()->diffInDays($l->validade).' dia(s)',
                        'Validade '.$l->validade->format('d/m/Y').'.',
                        "/estoque/{$p->id}");
                }
            }
        }

        $atrasadas = Pendencia::abertas()->where('data_prevista', '<', today())->count();
        if ($atrasadas > 0) {
            $ativas[] = self::registrar('pendencia_atrasada', 'pendencias_atrasadas', 'critico',
                "{$atrasadas} pendência(s) sanitária(s) atrasada(s)",
                'Veja a lista em "O que falta fazer".', '/sanidade/pendencias');
        }

        // Reprodução: toques atrasados e partos chegando
        $toque = (int) config('agrotrack.reproducao.dias_diagnostico');
        $semToque = Animal::where('status', 'ativo')->where('situacao_reprodutiva', 'inseminada')->where('ultima_cobertura', '<', today()->subDays($toque))->count();
        if ($semToque > 0) {
            $ativas[] = self::registrar('toque_atrasado', 'toque_atrasado', 'aviso',
                "{$semToque} vaca(s) esperando o toque",
                "Inseminadas há mais de {$toque} dias sem diagnóstico de gestação.", '/reproducao?situacao=inseminadas');
        }
        $partos = Animal::where('status', 'ativo')->where('situacao_reprodutiva', 'prenhe')->whereBetween('previsao_parto', [today()->subDays(15), today()->addDays(7)])->count();
        if ($partos > 0) {
            $ativas[] = self::registrar('parto_proximo', 'parto_proximo', 'aviso',
                "{$partos} parto(s) previsto(s) para os próximos dias",
                'Deixe as vacas em pasto perto da sede e acompanhe.', '/reproducao?situacao=prenhes');
        }

        // Remove alertas que deixaram de valer
        Alerta::whereNotIn('id', array_filter($ativas))->whereNull('lido_em')->delete();
    }

    private static function registrar(string $tipo, string $chave, string $nivel, string $titulo, string $msg, string $link): int
    {
        $alerta = Alerta::updateOrCreate(
            ['propriedade_id' => PropriedadeAtual::id(), 'chave' => $chave],
            ['tipo' => $tipo, 'nivel' => $nivel, 'titulo' => $titulo, 'mensagem' => $msg, 'link' => $link]
        );
        if ($alerta->wasRecentlyCreated) {
            app(CanalNotificacao::class)->enviar($alerta);
        }

        return $alerta->id;
    }
}
