<?php

namespace App\Http\Controllers;

use App\Models\Animal;
use App\Models\Lote;
use App\Models\Pendencia;
use App\Services\Sanidade;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** "O que falta fazer": pendências do calendário sanitário e tarefas que o usuário adiciona. */
class PendenciaController extends Controller
{
    public function index(Request $request)
    {
        Sanidade::gerarPendencias();
        $loteId = $request->integer('lote_id') ?: null;

        $pendencias = Pendencia::abertas()
            ->doRebanhoAtivo($loteId)
            ->with(['animal:id,brinco,nome,lote_id,sexo', 'animal.lote:id,nome', 'protocolo:id,nome,acao,produto_id,procedimento_tipo'])
            // As do calendário aparecem com 90 dias de antecedência; as adicionadas à mão, sempre.
            ->where(fn ($q) => $q->where('data_prevista', '<=', today()->addDays(90))->orWhereNull('protocolo_id'))
            ->orderBy('data_prevista')->get();

        $mapa = fn ($p) => [
            'id' => $p->id, 'titulo' => $p->titulo, 'data_prevista' => $p->data_prevista->toDateString(),
            'atrasada' => $p->data_prevista->lt(today()), 'dias' => (int) today()->diffInDays($p->data_prevista, false),
            'animal' => $p->animal ? ['id' => $p->animal->id, 'brinco' => $p->animal->brinco, 'nome' => $p->animal->nome, 'lote' => $p->animal->lote?->nome] : null,
            'protocolo_id' => $p->protocolo_id, 'acao' => $p->protocolo?->acao,
        ];

        // Agrupado por tarefa (protocolo + data) para "fazer de uma vez" no curral
        $grupos = $pendencias->groupBy(fn ($p) => $p->titulo.'|'.$p->data_prevista->toDateString().'|'.($p->protocolo_id ?? 'manual'))
            ->map(fn ($g) => [
                'titulo' => $g->first()->titulo,
                'data_prevista' => $g->first()->data_prevista->toDateString(),
                'atrasada' => $g->first()->data_prevista->lt(today()),
                'protocolo_id' => $g->first()->protocolo_id,
                'acao' => $g->first()->protocolo?->acao,
                'produto_id' => $g->first()->protocolo?->produto_id,
                'procedimento' => $g->first()->protocolo?->procedimento_tipo,
                'itens' => $g->map($mapa)->values(),
            ])->values();

        return Inertia::render('sanidade/pendencias', [
            'grupos' => $grupos,
            'calendario' => $pendencias->groupBy(fn ($p) => $p->data_prevista->toDateString())->map->count(),
            'resumo' => [
                'atrasadas' => $pendencias->filter(fn ($p) => $p->data_prevista->lt(today()))->count(),
                'hoje' => $pendencias->filter(fn ($p) => $p->data_prevista->isToday())->count(),
                'semana' => $pendencias->filter(fn ($p) => $p->data_prevista->between(today(), today()->addDays(7)))->count(),
                'total' => $pendencias->count(),
            ],
            'lotes' => Lote::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'loteId' => $loteId,
            'animais' => Animal::ativos()->orderByRaw('length(brinco), brinco')->get(['id', 'brinco', 'brinco_cidasc', 'tatuagem', 'nome']),
        ]);
    }

    /** Tarefa adicionada à mão: geral da fazenda, de um lote inteiro ou de animais escolhidos. */
    public function store(Request $request)
    {
        $prop = PropriedadeAtual::id();
        $d = $request->validate([
            'titulo' => ['required', 'string', 'max:120'],
            'data_prevista' => ['required', 'date', 'after_or_equal:today'],
            'para' => ['required', Rule::in(['fazenda', 'lote', 'animais'])],
            'lote_id' => ['nullable', 'required_if:para,lote', Rule::exists('lotes', 'id')->where('propriedade_id', $prop)],
            'animais' => ['nullable', 'required_if:para,animais', 'array'],
            'animais.*' => ['integer', Rule::exists('animais', 'id')->where('propriedade_id', $prop)],
        ], [
            'titulo.required' => 'Escreva o que precisa ser feito.',
            'data_prevista.after_or_equal' => 'Escolha hoje ou uma data futura.',
            'lote_id.required_if' => 'Escolha o lote.',
            'animais.required_if' => 'Escolha pelo menos um animal.',
        ], ['titulo' => 'tarefa', 'data_prevista' => 'data', 'lote_id' => 'lote']);

        $ids = match ($d['para']) {
            'lote' => Animal::ativos()->where('lote_id', $d['lote_id'])->pluck('id')->all(),
            'animais' => Animal::ativos()->whereIn('id', $d['animais'])->pluck('id')->all(),
            default => [null],
        };
        if (! $ids) {
            throw ValidationException::withMessages($d['para'] === 'lote'
                ? ['lote_id' => 'Este lote não tem animais ativos.']
                : ['animais' => 'Os animais escolhidos não estão mais ativos.']);
        }

        DB::transaction(function () use ($ids, $d) {
            foreach ($ids as $id) {
                Pendencia::create(['animal_id' => $id, 'titulo' => $d['titulo'], 'data_prevista' => $d['data_prevista']]);
            }
        });

        return back()->with('sucesso', 'Tarefa adicionada!');
    }

    /** Marca como feita sem registrar aplicação (ex.: feito fora do sistema). */
    public function concluir(Request $request)
    {
        $ids = $request->validate(['ids' => ['required', 'array'], 'ids.*' => ['integer']])['ids'];
        $pends = Pendencia::abertas()->whereIn('id', $ids)->with('protocolo')->get();
        foreach ($pends as $p) {
            Sanidade::marcarFeita($p);
        }

        return back()->with('sucesso', $pends->count().' pendência(s) marcada(s) como feita(s).')
            ->with('desfazer', ['url' => route('sanidade.pendencias.reabrir', ['ids' => $pends->pluck('id')->all()]), 'texto' => 'Desfazer']);
    }

    public function reabrir(Request $request)
    {
        $ids = array_map('intval', (array) $request->input('ids', []));
        $n = Pendencia::whereIn('id', $ids)->where('status', 'feita')->update(['status' => 'pendente', 'feita_em' => null]);
        // Remove reforços gerados automaticamente que ainda estão abertos
        Pendencia::whereIn('animal_id', Pendencia::whereIn('id', $ids)->pluck('animal_id'))
            ->where('dose_numero', 2)->where('status', 'pendente')->where('created_at', '>=', now()->subHour())->delete();

        return back()->with('sucesso', "{$n} pendência(s) reaberta(s).");
    }

    public function cancelar(Pendencia $pendencia)
    {
        $pendencia->update(['status' => 'cancelada']);

        return back()->with('sucesso', 'Pendência cancelada.');
    }
}
