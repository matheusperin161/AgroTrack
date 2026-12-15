<?php

namespace App\Http\Controllers;

use App\Models\Animal;
use App\Models\Lote;
use App\Models\Pasto;
use App\Models\Pesagem;
use App\Services\Desempenho;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class PesagemController extends Controller
{
    public function index(Request $request)
    {
        $loteId = $request->integer('lote_id') ?: null;
        $gmds = Desempenho::gmdPorAnimal($loteId)->filter(fn ($g) => $g['gmd'] !== null);
        $meta = (float) (PropriedadeAtual::get()?->meta_peso_abate_kg ?? 540);

        $ranking = $gmds->sortByDesc('gmd')->values()->map(fn ($g) => $g + [
            'arrobas' => Desempenho::arrobas($g['peso_atual']),
            'projecao' => Desempenho::projecaoAbate($g['peso_atual'], $g['gmd'], $meta, \Carbon\Carbon::parse($g['data_atual'])),
        ]);

        $recentes = Pesagem::with('animal:id,brinco,nome')
            ->whereHas('animal')->latest('data')->latest('id')->take(15)->get()
            ->map(fn ($p) => ['id' => $p->id, 'data' => $p->data->toDateString(), 'peso_kg' => $p->peso_kg,
                'brinco' => $p->animal->brinco, 'nome' => $p->animal->nome, 'animal_id' => $p->animal_id]);

        // Evolução do peso médio por mês (últimos 12 meses)
        $evolucao = Pesagem::query()->whereHas('animal')
            ->where('data', '>=', today()->subMonths(12)->startOfMonth())
            ->selectRaw("to_char(date_trunc('month', data), 'YYYY-MM') as mes, round(avg(peso_kg)::numeric, 1) as peso_medio, count(*) as qtd")
            ->groupBy('mes')->orderBy('mes')->get();

        return Inertia::render('pesagens/index', [
            'melhores' => $ranking->take(10),
            'piores' => $ranking->reverse()->take(10)->values(),
            'recentes' => $recentes,
            'evolucao' => $evolucao,
            'resumo' => [
                'gmd_medio' => $gmds->count() ? round($gmds->avg('gmd'), 3) : null,
                'animais_pesados' => $gmds->count(),
                'prontos_abate' => $ranking->filter(fn ($r) => $r['peso_atual'] >= $meta)->count(),
                'meta' => $meta,
            ],
            'lotes' => Lote::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'loteId' => $loteId,
        ]);
    }

    /** Tela do curral: brinco → peso → Enter → próximo. */
    public function rapida(Request $request)
    {
        $fila = [];
        if ($loteId = $request->integer('lote_id')) {
            $fila = Animal::ativos()->where('lote_id', $loteId)->orderByRaw('length(brinco), brinco')->pluck('brinco');
        } elseif ($pastoId = $request->integer('pasto_id')) {
            $fila = Animal::ativos()->where('pasto_id', $pastoId)->orderByRaw('length(brinco), brinco')->pluck('brinco');
        } elseif ($ids = $request->input('ids')) {
            $fila = Animal::whereIn('id', (array) $ids)->orderByRaw('length(brinco), brinco')->pluck('brinco');
        }

        return Inertia::render('pesagens/rapida', [
            'lotes' => Lote::where('ativo', true)->orderBy('nome')->withCount(['animais' => fn ($q) => $q->where('status', 'ativo')])->get(['id', 'nome']),
            'pastos' => Pasto::where('ativo', true)->orderBy('nome')->withCount(['animais' => fn ($q) => $q->where('status', 'ativo')])->get(['id', 'nome']),
            'fila' => $fila,
            'grupo' => (string) Str::uuid(),
            'meta' => (float) (PropriedadeAtual::get()?->meta_peso_abate_kg ?? 540),
        ]);
    }

    /** Busca o animal pelo brinco para a tela rápida (JSON). */
    public function animal(Request $request)
    {
        $brinco = trim((string) $request->query('brinco'));
        $a = Animal::where(fn ($q) => $q->where('brinco', $brinco)->orWhere('rfid', $brinco)->orWhere('sisbov', $brinco))
            ->with(['ultimaPesagem', 'raca:id,nome'])->first();
        if (! $a) {
            return response()->json(['encontrado' => false, 'mensagem' => "Brinco {$brinco} não encontrado."], 404);
        }

        return response()->json([
            'encontrado' => true,
            'id' => $a->id, 'brinco' => $a->brinco, 'nome' => $a->nome, 'sexo' => $a->sexo,
            'categoria' => $a->categoria_rotulo, 'raca' => $a->raca?->nome, 'status' => $a->status,
            'ultimo_peso' => $a->ultimaPesagem?->peso_kg, 'ultima_data' => $a->ultimaPesagem?->data?->toDateString(),
        ]);
    }

    /** Lança uma pesagem (JSON para a tela rápida). Calcula GMD na resposta. */
    public function store(Request $request)
    {
        $dados = $request->validate([
            'animal_id' => ['required', Rule::exists('animais', 'id')->where('propriedade_id', PropriedadeAtual::id())],
            'peso_kg' => ['required', 'numeric', 'min:1', 'max:1500'],
            'data' => ['nullable', 'date', 'before_or_equal:today'],
            'tipo' => ['nullable', Rule::in(['rotina', 'entrada', 'desmama', 'saida', 'embarque'])],
            'grupo_uuid' => ['nullable', 'string', 'max:36'],
            'fonte' => ['nullable', Rule::in(['manual', 'balanca'])],
        ], [], ['peso_kg' => 'peso', 'animal_id' => 'animal']);

        $animal = Animal::with('ultimaPesagem')->findOrFail($dados['animal_id']);
        $anterior = $animal->ultimaPesagem;
        $data = \Carbon\Carbon::parse($dados['data'] ?? today());

        $p = Pesagem::create($dados + ['data' => $data, 'tipo' => $dados['tipo'] ?? 'rotina', 'fonte' => $dados['fonte'] ?? 'manual', 'user_id' => $request->user()->id]);

        $gmd = $anterior && $anterior->data->lt($data) ? Desempenho::gmd($anterior->peso_kg, $anterior->data, $p->peso_kg, $data) : null;
        $aviso = null;
        if ($anterior && abs($p->peso_kg - $anterior->peso_kg) / max($anterior->peso_kg, 1) > 0.3) {
            $aviso = 'Diferença grande em relação à última pesagem ('.number_format($anterior->peso_kg, 1, ',', '.').' kg). Confira o peso.';
        }

        if ($request->wantsJson()) {
            return response()->json([
                'id' => $p->id, 'brinco' => $animal->brinco, 'peso_kg' => $p->peso_kg,
                'arrobas' => Desempenho::arrobas($p->peso_kg), 'gmd' => $gmd, 'aviso' => $aviso,
            ]);
        }

        return back()->with('sucesso', "Pesagem do {$animal->brinco} salva!");
    }

    /** Mesmo peso para vários animais (ex.: pesagem média do lote na balança coletiva). */
    public function lote(Request $request)
    {
        $dados = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
            'peso_kg' => ['required', 'numeric', 'min:1', 'max:1500'],
            'data' => ['nullable', 'date', 'before_or_equal:today'],
        ], [], ['peso_kg' => 'peso médio']);
        $grupo = (string) Str::uuid();
        $ids = Animal::whereIn('id', $dados['ids'])->pluck('id');
        foreach ($ids as $id) {
            Pesagem::create(['animal_id' => $id, 'peso_kg' => $dados['peso_kg'], 'data' => $dados['data'] ?? today(),
                'tipo' => 'rotina', 'fonte' => 'manual', 'grupo_uuid' => $grupo, 'user_id' => $request->user()->id,
                'observacao' => 'Peso médio do lote']);
        }

        return back()->with('sucesso', $ids->count().' pesagem(ns) lançada(s)!');
    }

    public function destroy(Pesagem $pesagem)
    {
        abort_unless(Animal::whereKey($pesagem->animal_id)->exists(), 404);
        $pesagem->delete();

        if (request()->wantsJson()) {
            return response()->json(['ok' => true]);
        }

        return back()->with('sucesso', 'Pesagem excluída.');
    }
}
