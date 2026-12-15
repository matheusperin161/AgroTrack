<?php

use App\Models\Propriedade;
use App\Services\Alertas;
use App\Services\Sanidade;
use App\Support\PropriedadeAtual;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

/** Gera pendências dos protocolos e atualiza alertas de todas as fazendas. */
Artisan::command('agrotrack:rotina-diaria', function () {
    foreach (Propriedade::all() as $p) {
        PropriedadeAtual::definir($p);
        $n = Sanidade::gerarPendencias();
        Alertas::atualizar();
        $this->info("{$p->nome}: {$n} pendência(s) nova(s), alertas atualizados.");
    }
    PropriedadeAtual::definir(null);
})->purpose('Rotina diária do AgroTrack (pendências sanitárias e alertas)');

Schedule::command('agrotrack:rotina-diaria')->dailyAt('05:30')->timezone('America/Sao_Paulo');
