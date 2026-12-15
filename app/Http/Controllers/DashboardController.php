<?php

namespace App\Http\Controllers;

use App\Models\Alerta;
use App\Models\Animal;
use App\Models\LancamentoFinanceiro;
use App\Models\Pendencia;
use App\Models\Venda;
use App\Services\Alertas;
use App\Services\Desempenho;
use App\Services\Estoque;
use App\Services\Reproducao;
use App\Support\PropriedadeAtual;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public const PERIODOS = ['mes' => 'Este mês', 'mes_passado' => 'Mês passado', 'trimestre' => 'Últimos 3 meses', 'ano' => 'Este ano', '12m' => 'Últimos 12 meses'];

    public function __invoke(Request $request)
    {
        $periodo = array_key_exists($request->query('periodo'), self::PERIODOS) ? $request->query('periodo') : 'mes';
        [$inicio, $fim] = self::intervalo($periodo);
        Alertas::atualizar();
        $prop = PropriedadeAtual::get();

        $ativos = Animal::ativos()->withCount('filhosComoMae')->with('ultimaPesagem')->get(['id', 'sexo', 'data_nascimento', 'castrado', 'reprodutor', 'peso_entrada_kg']);
        $porCategoria = $ativos->groupBy(fn ($a) => $a->categoria_rotulo ?? 'Sem idade')->map->count()->sortDesc();
        $pesos = $ativos->map(fn ($a) => $a->ultimaPesagem?->peso_kg ?? $a->peso_entrada_kg)->filter();
        $pesoMedio = $pesos->count() ? round($pesos->avg(), 1) : null;
        $arrobasTotal = $pesos->sum(fn ($p) => Desempenho::arrobas($p));
        $gmds = Desempenho::gmdPorAnimal()->pluck('gmd')->filter(fn ($g) => $g !== null);

        $evolucao = Desempenho::evolucaoPesoMedio();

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
            'periodo' => $periodo,
            'periodos' => self::PERIODOS,
            'financeiro' => self::financeiro($inicio, $fim, $ativos->count()),
            'reproducao' => [
                'prenhes' => Animal::ativos()->where('situacao_reprodutiva', 'prenhe')->count(),
                'inseminadas' => Animal::ativos()->where('situacao_reprodutiva', 'inseminada')->count(),
                'partos_30d' => Animal::ativos()->where('situacao_reprodutiva', 'prenhe')->whereBetween('previsao_parto', [today()->subDays(15), today()->addDays(30)])->count(),
                'aptas' => Reproducao::filtrar(Reproducao::femeasReproducao(), 'aptas')->count(),
                'proximo_parto' => Animal::ativos()->where('situacao_reprodutiva', 'prenhe')->whereNotNull('previsao_parto')->orderBy('previsao_parto')->value('previsao_parto'),
            ],
        ]);
    }

    /** @return array{0: CarbonInterface, 1: CarbonInterface} */
    public static function intervalo(string $periodo): array
    {
        return match ($periodo) {
            'mes_passado' => [today()->subMonthNoOverflow()->startOfMonth(), today()->subMonthNoOverflow()->endOfMonth()],
            'trimestre' => [today()->subMonthsNoOverflow(2)->startOfMonth(), today()->endOfMonth()],
            'ano' => [today()->startOfYear(), today()->endOfYear()],
            '12m' => [today()->subMonthsNoOverflow(11)->startOfMonth(), today()->endOfMonth()],
            default => [today()->startOfMonth(), today()->endOfMonth()],
        };
    }

    /** Despesas e receitas do período, por categoria e mês a mês, e contas a vencer. */
    public static function financeiro($inicio, $fim, int $cabecas): array
    {
        $doPeriodo = fn (string $tipo) => LancamentoFinanceiro::where('lancamentos_financeiros.tipo', $tipo)->whereBetween('data', [$inicio, $fim]);
        $despesas = (float) $doPeriodo('despesa')->sum('valor');
        $receitas = (float) $doPeriodo('receita')->sum('valor');
        $porCategoria = $doPeriodo('despesa')->leftJoin('categorias_financeiras as c', 'c.id', '=', 'lancamentos_financeiros.categoria_id')
            ->selectRaw("coalesce(c.nome, 'Sem categoria') as nome, sum(lancamentos_financeiros.valor) as total")->groupBy('c.nome')->orderByDesc('total')->get()
            ->map(fn ($r) => ['nome' => $r->nome, 'total' => (float) $r->total]);

        $meses = [];
        $de = today()->subMonthsNoOverflow(5)->startOfMonth();
        $linhas = LancamentoFinanceiro::where('data', '>=', $de)
            ->selectRaw("to_char(data, 'YYYY-MM') as mes, tipo, sum(valor) as total")->groupBy('mes', 'tipo')->get();
        for ($i = 0; $i < 6; $i++) {
            $m = $de->copy()->addMonths($i)->format('Y-m');
            $meses[] = [
                'mes' => $m,
                'despesas' => (float) ($linhas->first(fn ($l) => $l->mes === $m && $l->tipo === 'despesa')?->total ?? 0),
                'receitas' => (float) ($linhas->first(fn ($l) => $l->mes === $m && $l->tipo === 'receita')?->total ?? 0),
            ];
        }

        $aPagar = LancamentoFinanceiro::where('lancamentos_financeiros.tipo', 'despesa')->whereNull('pago_em');

        return [
            'inicio' => $inicio->toDateString(), 'fim' => $fim->toDateString(),
            'despesas' => $despesas,
            'despesas_pagas' => (float) $doPeriodo('despesa')->whereNotNull('pago_em')->sum('valor'),
            'receitas' => $receitas,
            'saldo' => round($receitas - $despesas, 2),
            'custo_cabeca' => $cabecas ? round($despesas / $cabecas, 2) : null,
            'lancamentos' => $doPeriodo('despesa')->count(),
            'por_categoria' => $porCategoria,
            'meses' => $meses,
            'a_pagar_total' => (float) (clone $aPagar)->sum('valor'),
            'vencidas' => (float) (clone $aPagar)->where('vencimento', '<', today())->sum('valor'),
            'proximas' => (clone $aPagar)->orderByRaw('coalesce(vencimento, data)')->limit(5)->get(['id', 'descricao', 'valor', 'vencimento', 'data'])
                ->map(fn ($l) => ['id' => $l->id, 'descricao' => $l->descricao, 'valor' => (float) $l->valor, 'vencimento' => ($l->vencimento ?? $l->data)->toDateString()]),
        ];
    }
}
