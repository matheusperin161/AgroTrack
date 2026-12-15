<?php

namespace App\Http\Controllers;

use App\Models\Animal;
use App\Models\Aplicacao;
use App\Models\Lote;
use App\Models\Pasto;
use App\Models\Pendencia;
use App\Models\Procedimento;
use App\Models\Produto;
use App\Services\Sanidade;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class SanidadeController extends Controller
{
    public function index(Request $request)
    {
        $aplicacoes = Aplicacao::with(['produto:id,nome,unidade,categoria', 'animal:id,brinco'])
            ->latest('data')->latest('id')->take(300)->get()
            ->groupBy(fn ($a) => $a->grupo_uuid ?? 'a'.$a->id)
            ->map(function ($g) {
                $a = $g->first();

                return [
                    'id' => $a->id, 'tipo' => 'aplicacao', 'data' => $a->data->toDateString(), 'titulo' => $a->produto?->nome,
                    'categoria' => Produto::CATEGORIAS[$a->produto?->categoria] ?? '', 'qtd' => $g->count(),
                    'brincos' => $g->pluck('animal.brinco')->filter()->take(6)->values(), 'dose' => $a->dose, 'unidade' => $a->produto?->unidade,
                    'carencia_ate' => $a->carencia_ate?->toDateString(), 'responsavel' => $a->responsavel,
                    'animal_id' => $g->count() === 1 ? $a->animal_id : null,
                ];
            });
        $procedimentos = Procedimento::with('animal:id,brinco')->latest('data')->latest('id')->take(300)->get()
            ->groupBy(fn ($p) => $p->grupo_uuid ?? 'p'.$p->id)
            ->map(function ($g) {
                $p = $g->first();

                return [
                    'id' => $p->id, 'tipo' => 'procedimento', 'data' => $p->data->toDateString(), 'titulo' => Procedimento::TIPOS[$p->tipo] ?? $p->tipo,
                    'categoria' => 'Procedimento', 'qtd' => $g->count(), 'brincos' => $g->pluck('animal.brinco')->filter()->take(6)->values(),
                    'resultado' => $p->resultado, 'diagnostico' => $p->diagnostico, 'responsavel' => $p->responsavel,
                    'animal_id' => $g->count() === 1 ? $p->animal_id : null,
                ];
            });

        return Inertia::render('sanidade/index', [
            'historico' => $aplicacoes->values()->concat($procedimentos->values())->sortByDesc('data')->values()->take(60),
            'resumo' => [
                'em_carencia' => Animal::ativos()->emCarencia()->count(),
                'pendentes_semana' => Pendencia::abertas()->whereBetween('data_prevista', [today()->subYears(5), today()->addDays(7)])->count(),
                'atrasadas' => Pendencia::abertas()->where('data_prevista', '<', today())->count(),
                'aplicacoes_mes' => Aplicacao::where('data', '>=', today()->startOfMonth())->count(),
            ],
        ]);
    }

    /** Wizard de registro: 1) o quê  2) em quais animais  3) detalhes. */
    public function create(Request $request)
    {
        $preIds = array_map('intval', (array) $request->input('ids', []));
        $pendencia = $request->integer('pendencia_id') ? Pendencia::with('protocolo')->find($request->integer('pendencia_id')) : null;
        if ($pendencia) {
            $preIds = [$pendencia->animal_id];
        }

        return Inertia::render('sanidade/registrar', [
            'produtos' => Produto::where('ativo', true)->whereIn('categoria', [...Produto::MEDICAMENTOS, 'outros'])
                ->withSum('lotes', 'quantidade')->orderBy('nome')
                ->with(['lotesComSaldo:id,produto_id,lote_fabricante,validade,quantidade'])
                ->get()->map(fn ($p) => [
                    'id' => $p->id, 'nome' => $p->nome, 'categoria' => Produto::CATEGORIAS[$p->categoria], 'unidade' => $p->unidade,
                    'saldo' => (float) $p->lotes_sum_quantidade, 'dose_padrao' => $p->dose_padrao, 'via_padrao' => $p->via_padrao,
                    'carencia_dias' => $p->carencia_dias,
                    'lotes' => $p->lotesComSaldo->map(fn ($l) => ['id' => $l->id, 'rotulo' => trim(($l->lote_fabricante ?: 'Sem lote').($l->validade ? ' · val. '.$l->validade->format('d/m/Y') : '')), 'vencido' => $l->validade?->lt(today())]),
                ]),
            'procedimentos' => Procedimento::TIPOS,
            'vias' => Produto::VIAS,
            'animais' => Animal::ativos()->orderByRaw('length(brinco), brinco')->get(['id', 'brinco', 'nome', 'sexo', 'lote_id', 'pasto_id', 'data_nascimento']),
            'lotes' => Lote::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'pastos' => Pasto::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'preSelecionados' => $preIds,
            'preProduto' => $pendencia?->protocolo?->acao === 'aplicacao' ? $pendencia->protocolo->produto_id : null,
            'preProcedimento' => $pendencia?->protocolo?->acao === 'procedimento' ? $pendencia->protocolo->procedimento_tipo : null,
            'tipoInicial' => $request->input('tipo'),
        ]);
    }

    public function store(Request $request)
    {
        $prop = PropriedadeAtual::id();
        $base = $request->validate([
            'tipo' => ['required', Rule::in(['aplicacao', 'procedimento'])],
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', Rule::exists('animais', 'id')->where('propriedade_id', $prop)],
            'data' => ['required', 'date', 'before_or_equal:today'],
            'responsavel' => ['nullable', 'string', 'max:100'],
            'observacao' => ['nullable', 'string', 'max:255'],
        ], ['ids.required' => 'Selecione pelo menos um animal.'], ['ids' => 'animais']);

        if ($base['tipo'] === 'aplicacao') {
            $d = $request->validate([
                'produto_id' => ['required', Rule::exists('produtos', 'id')->where('propriedade_id', $prop)],
                'produto_lote_id' => ['nullable', 'exists:produto_lotes,id'],
                'dose' => ['required', 'numeric', 'gt:0'],
                'via' => ['nullable', Rule::in(array_keys(Produto::VIAS))],
                'carencia_dias' => ['nullable', 'integer', 'min:0', 'max:365'],
                'permitir_negativo' => ['boolean'],
            ], [], ['produto_id' => 'produto']);
            $produto = Produto::findOrFail($d['produto_id']);
            $aps = Sanidade::aplicar($produto, $base['ids'], $d + $base);
            $msg = "{$produto->nome} aplicado em {$aps->count()} animal(is)!";
            if ($aps->first()?->carencia_ate) {
                $msg .= ' Carência até '.$aps->first()->carencia_ate->format('d/m/Y').'.';
            }
        } else {
            $d = $request->validate([
                'procedimento' => ['required', Rule::in(array_keys(Procedimento::TIPOS))],
                'diagnostico' => ['nullable', 'string', 'max:255'],
                'resultado' => ['nullable', 'string', 'max:100'],
            ]);
            $procs = Sanidade::registrarProcedimento($d['procedimento'], $base['ids'], $d + $base);
            $msg = Procedimento::TIPOS[$d['procedimento']]." registrado(a) em {$procs->count()} animal(is)!";
        }

        if ($base['ids'] && count($base['ids']) === 1 && $request->input('voltar') === 'animal') {
            return redirect()->route('animais.show', $base['ids'][0])->with('sucesso', $msg);
        }

        return redirect()->route('sanidade.pendencias')->with('sucesso', $msg);
    }
}
