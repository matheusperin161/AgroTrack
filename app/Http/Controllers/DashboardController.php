<?php

namespace App\Http\Controllers;

use App\Models\Alerta;
use App\Models\Animal;
use App\Models\Pendencia;
use App\Models\Pesagem;
use App\Models\Venda;
use App\Services\Alertas;
use App\Services\Desempenho;
use App\Services\Estoque;
use App\Support\PropriedadeAtual;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function __invoke()
    {
        Alertas::atualizar();
        $prop = PropriedadeAtual::get();

        $ativos = Animal::ativos()->withCount('filhosComoMae')->with('ultimaPesagem')->get(['id', 'sexo', 'data_nascimento', 'castrado', 'reprodutor', 'peso_entrada_kg']);
        $porCategoria = $ativos->groupBy(fn ($a) => $a->categoria_rotulo ?? 'Sem idade')->map->count()->sortDesc();
        $pesos = $ativos->map(fn ($a) => $a->ultimaPesagem?->peso_kg ?? $a->peso_entrada_kg)->filter();
        $pesoMedio = $pesos->count() ? round($pesos->avg(), 1) : null;
        $arrobasTotal = $pesos->sum(fn ($p) => Desempenho::arrobas($p));
        $gmds = Desempenho::gmdPorAnimal()->pluck('gmd')->filter(fn ($g) => $g !== null);

        $evolucao = Pesagem::query()->whereHas('animal', fn ($q) => $q->where('status', 'ativo'))
            ->where('data', '>=', today()->subMonths(11)->startOfMonth())
            ->selectRaw("to_char(date_trunc('month', data), 'YYYY-MM') as mes, round(avg(peso_kg)::numeric, 1) as peso_medio")
            ->groupBy('mes')->orderBy('mes')->get();

        return Inertia::render('dashboard', [
            'indicadores' => [
                'cabecas' => $ativos->count(),
                'machos' => $ativos->where('sexo', 'M')->count(),
                'femeas' => $ativos->where('sexo', 'F')->count(),
                'peso_medio' => $pesoMedio,
                'gmd_medio' => $gmds->count() ? round($gmds->avg(), 3) : null,
                'arrobas_total' => round($arrobasTotal, 1),
                'valor_rebanho' => $prop?->cotacao_arroba ? round($arrobasTotal * $prop->cotacao_arroba, 2) : null,
                'cotacao_arroba' => $prop?->cotacao_arroba,
                'valor_estoque' => Estoque::valorTotal(),
                'vendas_mes' => (float) Venda::where('status', 'concluida')->where('data', '>=', today()->startOfMonth())->sum('valor_liquido'),
            ],
            'porCategoria' => $porCategoria->map(fn ($v, $k) => ['categoria' => $k, 'qtd' => $v])->values(),
            'evolucao' => $evolucao,
            'pendencias' => Pendencia::abertas()->whereHas('animal', fn ($q) => $q->where('status', 'ativo'))
                ->where('data_prevista', '<=', today()->addDays(7))
                ->select('titulo', DB::raw('min(data_prevista) as data'), DB::raw('count(*) as qtd'))
                ->groupBy('titulo')->orderBy('data')->take(6)->get()
                ->map(fn ($p) => ['titulo' => $p->titulo, 'data' => $p->data, 'qtd' => $p->qtd, 'atrasada' => $p->data < today()->toDateString()]),
            'alertas' => Alerta::naoLidos()->orderByRaw("case nivel when 'critico' then 0 when 'aviso' then 1 else 2 end")->latest()->take(6)
                ->get(['id', 'tipo', 'nivel', 'titulo', 'mensagem', 'link']),
            'vazio' => Animal::count() === 0,
        ]);
    }
}
