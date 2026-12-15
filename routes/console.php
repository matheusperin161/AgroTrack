<?php

use App\Models\Animal;
use App\Models\Produto;
use App\Models\Propriedade;
use App\Models\User;
use App\Services\Alertas;
use App\Services\Sanidade;
use App\Support\PropriedadeAtual;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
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

/** Apaga a fazenda de exemplo (Fazenda Boa Vista) e o usuário demo, mantendo os dados reais. */
Artisan::command('agrotrack:limpar-exemplo {--force}', function () {
    $demo = User::where('email', 'demo@agrotrack.com.br')->first();
    if (! $demo) {
        return $this->info('Não há dados de exemplo.');
    }
    $props = $demo->propriedades()->get()->filter(fn ($p) => $p->usuarios()->count() === 1);
    if (! $this->option('force') && ! $this->confirm('Apagar '.$props->pluck('nome')->join(', ').' e o usuário demo?')) {
        return;
    }
    foreach ($props as $p) {
        DB::transaction(function () use ($p) {
            PropriedadeAtual::definir($p);
            Animal::withTrashed()->forceDelete();
            Produto::withTrashed()->forceDelete();
            $p->delete();
        });
    }
    PropriedadeAtual::definir(null);
    $demo->delete();
    $this->info('Dados de exemplo apagados.');
})->purpose('Apaga a fazenda e o usuário de exemplo');
