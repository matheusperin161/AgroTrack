<?php

namespace App\Http\Controllers;

use App\Models\Animal;
use App\Models\EventoReprodutivo;
use App\Models\Lote;
use App\Models\Produto;
use App\Models\Raca;
use App\Services\Reproducao;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ReproducaoController extends Controller
{
    public const PROTOCOLOS = ['Ovsynch', 'J-Synch', 'P4 + BE (D0-D8-D10)', 'P4 + BE + eCG', 'Implante de 3 usos', 'Cio natural'];

    public function index(Request $request)
    {
        $sit = $request->query('situacao', 'aptas');
        $sit = array_key_exists($sit, Reproducao::SITUACOES) ? $sit : 'aptas';
        $busca = trim((string) $request->query('busca'));

        $base = fn () => Animal::where('sexo', 'F')->where('status', 'ativo');
        $contagem = [];
        foreach (array_keys(Reproducao::SITUACOES) as $s) {
            $contagem[$s] = Reproducao::filtrar($s === 'todas' ? $base() : Reproducao::femeasReproducao(), $s)->count();
        }
        $contagem['novilhas'] = Reproducao::filtrar($base(), 'novilhas')->count();

        $q = $sit === 'novilhas' || $sit === 'todas' ? $base() : Reproducao::femeasReproducao();
        $femeas = Reproducao::filtrar($q, $sit)->with('raca:id,nome', 'lote:id,nome')
            ->when($busca, fn ($w) => $w->where(fn ($v) => $v->where('brinco', 'ilike', "%{$busca}%")->orWhere('brinco_cidasc', 'ilike', "%{$busca}%")->orWhere('tatuagem', 'ilike', "%{$busca}%")->orWhere('nome', 'ilike', "%{$busca}%")))
            ->orderByRaw($sit === 'prenhes' ? 'previsao_parto asc nulls last' : ($sit === 'inseminadas' ? 'ultima_cobertura asc' : 'brinco asc'))
            ->simplePaginate(30)->withQueryString()
            ->through(fn (Animal $a) => self::femea($a));

        return Inertia::render('reproducao/index', [
            'situacao' => $sit,
            'busca' => $busca,
            'situacoes' => Reproducao::SITUACOES,
            'contagem' => $contagem,
            'femeas' => $femeas,
            'indicadores' => Reproducao::indicadores(),
            'agenda' => array_slice(Reproducao::agenda(30), 0, 60),
            'partosPorMes' => Reproducao::partosPorMes(),
            'recentes' => EventoReprodutivo::with('femea:id,brinco,nome', 'bezerro:id,brinco')->latest('data')->latest('id')->limit(15)->get()->map(fn ($e) => self::evento($e)),
            'opcoes' => $this->opcoes(),
        ]);
    }

    public function coberturas(Request $request)
    {
        $prop = PropriedadeAtual::id();
        $d = $request->validate([
            'femeas' => ['required', 'array', 'min:1', 'max:500'],
            'femeas.*' => ['integer', Rule::exists('animais', 'id')->where('propriedade_id', $prop)],
            'tipo' => ['required', Rule::in(EventoReprodutivo::COBERTURAS)],
            'data' => ['required', 'date', 'before_or_equal:today'],
            'touro_id' => ['nullable', Rule::exists('animais', 'id')->where('propriedade_id', $prop)->where('sexo', 'M')],
            'semen' => ['nullable', 'string', 'max:120'],
            'semen_raca_id' => ['nullable', Rule::exists('racas', 'id')->where(fn ($q) => $q->whereNull('propriedade_id')->orWhere('propriedade_id', $prop))],
            'produto_id' => ['nullable', Rule::exists('produtos', 'id')->where('propriedade_id', $prop)],
            'protocolo' => ['nullable', 'string', 'max:80'],
            'responsavel' => ['nullable', 'string', 'max:80'],
            'escore_corporal' => ['nullable', 'numeric', 'between:1,9'],
            'observacao' => ['nullable', 'string', 'max:1000'],
            'ignorar_prenhez' => ['boolean'],
        ], ['femeas.required' => 'Escolha pelo menos uma fêmea.'], ['responsavel' => 'inseminador', 'produto_id' => 'sêmen do estoque']);

        $ev = Reproducao::registrarCoberturas($d['femeas'], $d);
        $p = $ev[0]->previsao_parto?->format('d/m/Y');
        $toque = $ev[0]->previsao_diagnostico?->format('d/m/Y');

        return back()->with('sucesso', count($ev).' fêmea(s) '.($d['tipo'] === 'monta_natural' ? 'cobertas' : 'inseminadas').". Toque em {$toque}; se emprenharem, parto por volta de {$p}.");
    }

    public function diagnosticos(Request $request)
    {
        $prop = PropriedadeAtual::id();
        $d = $request->validate([
            'data' => ['required', 'date', 'before_or_equal:today'],
            'responsavel' => ['nullable', 'string', 'max:80'],
            'itens' => ['required', 'array', 'min:1'],
            'itens.*.femea_id' => ['required', 'integer', Rule::exists('animais', 'id')->where('propriedade_id', $prop)->where('sexo', 'F')],
            'itens.*.resultado' => ['required', Rule::in(['prenhe', 'vazia'])],
            'itens.*.dias_gestacao' => ['nullable', 'integer', 'between:20,300'],
        ], ['itens.required' => 'Marque prenhe ou vazia em pelo menos uma fêmea.']);

        $n = Reproducao::registrarDiagnosticos($d['itens'], $d);
        $prenhes = collect($d['itens'])->where('resultado', 'prenhe')->count();

        return back()->with('sucesso', "Toque registrado em {$n} fêmea(s): {$prenhes} prenhe(s).");
    }

    public function parto(Request $request, Animal $animal)
    {
        abort_unless($animal->sexo === 'F', 404);
        $prop = PropriedadeAtual::id();
        $natimorto = $request->input('tipo_parto') === 'natimorto';
        $d = $request->validate([
            'data' => ['required', 'date', 'before_or_equal:today'],
            'tipo_parto' => ['required', Rule::in(array_keys(EventoReprodutivo::TIPOS_PARTO))],
            'sexo_cria' => ['required', Rule::in(['M', 'F'])],
            'brinco_cria' => [Rule::requiredIf(! $natimorto), 'nullable', 'string', 'max:30', Rule::unique('animais', 'brinco')->where('propriedade_id', $prop)->whereNull('deleted_at')],
            'brinco_cidasc_cria' => ['nullable', 'string', 'max:30', Rule::unique('animais', 'brinco_cidasc')->where('propriedade_id', $prop)->whereNull('deleted_at')],
            'nome_cria' => ['nullable', 'string', 'max:80'],
            'peso_cria_kg' => ['nullable', 'numeric', 'between:5,80'],
            'responsavel' => ['nullable', 'string', 'max:80'],
            'observacao' => ['nullable', 'string', 'max:1000'],
        ], ['brinco_cria.required' => 'Informe o brinco do bezerro.', 'brinco_cria.unique' => 'Já existe um animal com esse brinco.'], ['sexo_cria' => 'sexo do bezerro', 'peso_cria_kg' => 'peso ao nascer']);

        $ev = Reproducao::registrarParto($animal, $d);

        return back()->with('sucesso', $ev->bezerro_id
            ? "Parto registrado! Bezerro {$d['brinco_cria']} cadastrado como filho de {$animal->brinco}."
            : 'Parto registrado (natimorto).');
    }

    public function aborto(Request $request, Animal $animal)
    {
        $d = $request->validate(['data' => ['required', 'date', 'before_or_equal:today'], 'observacao' => ['nullable', 'string', 'max:1000']]);
        Reproducao::registrarAborto($animal, $d);

        return back()->with('sucesso', "Aborto registrado para {$animal->brinco}. Ela volta para a lista de vazias.");
    }

    public function destroy(EventoReprodutivo $evento)
    {
        $temBezerro = (bool) $evento->bezerro_id;
        Reproducao::excluir($evento);

        return back()->with('sucesso', 'Registro excluído.'.($temBezerro ? ' O bezerro continua cadastrado no rebanho.' : ''));
    }

    public static function femea(Animal $a): array
    {
        return [
            'id' => $a->id, 'brinco' => $a->brinco, 'brinco_cidasc' => $a->brinco_cidasc, 'nome' => $a->nome,
            'raca' => $a->raca?->nome, 'lote' => $a->lote?->nome, 'idade_meses' => $a->idade_meses,
            'situacao' => Reproducao::situacao($a),
            'ultima_cobertura' => $a->ultima_cobertura?->toDateString(), 'previsao_parto' => $a->previsao_parto?->toDateString(), 'ultimo_parto' => $a->ultimo_parto?->toDateString(),
        ];
    }

    public static function evento(EventoReprodutivo $e): array
    {
        return [
            'id' => $e->id, 'tipo' => $e->tipo, 'tipo_rotulo' => EventoReprodutivo::TIPOS[$e->tipo] ?? $e->tipo, 'data' => $e->data->toDateString(),
            'femea' => $e->femea ? ['id' => $e->femea->id, 'brinco' => $e->femea->brinco, 'nome' => $e->femea->nome] : null,
            'resultado' => $e->resultado, 'semen' => $e->semen, 'touro' => $e->touro?->brinco, 'protocolo' => $e->protocolo, 'responsavel' => $e->responsavel,
            'previsao_diagnostico' => $e->previsao_diagnostico?->toDateString(), 'previsao_parto' => $e->previsao_parto?->toDateString(),
            'dias_gestacao' => $e->dias_gestacao, 'tipo_parto' => $e->tipo_parto, 'sexo_cria' => $e->sexo_cria, 'peso_cria_kg' => $e->peso_cria_kg,
            'bezerro' => $e->bezerro ? ['id' => $e->bezerro->id, 'brinco' => $e->bezerro->brinco] : null, 'observacao' => $e->observacao,
        ];
    }

    private function opcoes(): array
    {
        $cfg = config('agrotrack.reproducao');

        return [
            // lista compacta de fêmeas ativas, para escolher na inseminação/toque/parto
            'femeas' => Animal::with('raca:id,grupo,gestacao_dias,is_cruzamento,raca_mae_id,raca_pai_id')->where('sexo', 'F')->where('status', 'ativo')->orderBy('brinco')
                ->get(['id', 'brinco', 'brinco_cidasc', 'nome', 'raca_id', 'lote_id', 'data_nascimento', 'situacao_reprodutiva', 'ultima_cobertura', 'previsao_parto', 'ultimo_parto'])
                ->map(fn (Animal $a) => [
                    'id' => $a->id, 'brinco' => $a->brinco, 'cidasc' => $a->brinco_cidasc, 'nome' => $a->nome, 'lote_id' => $a->lote_id,
                    'sit' => $a->situacao_reprodutiva, 'cobertura' => $a->ultima_cobertura?->toDateString(), 'parto' => $a->previsao_parto?->toDateString(),
                    'gestacao' => Reproducao::gestacaoDaRaca($a->raca), 'rotulo' => Reproducao::situacao($a)['rotulo'],
                ]),
            'touros' => Animal::with('raca:id,grupo,gestacao_dias,is_cruzamento,raca_mae_id,raca_pai_id')->where('sexo', 'M')->where('status', 'ativo')->where('castrado', false)
                ->orderByDesc('reprodutor')->orderBy('brinco')->limit(200)->get(['id', 'brinco', 'nome', 'raca_id', 'reprodutor'])
                ->map(fn ($a) => ['id' => $a->id, 'nome' => trim($a->brinco.' '.($a->nome ?? '')), 'gestacao' => Reproducao::gestacaoDaRaca($a->raca)]),
            'racas' => Raca::with('racaMae', 'racaPai')->where(fn ($q) => $q->whereNull('propriedade_id')->orWhere('propriedade_id', PropriedadeAtual::id()))->orderBy('nome')->get()
                ->map(fn ($r) => ['id' => $r->id, 'nome' => $r->nome, 'gestacao' => Reproducao::gestacaoDaRaca($r)]),
            'semens' => Produto::where('categoria', 'semen')->where('ativo', true)->withSum('lotes', 'quantidade')->orderBy('nome')->get()
                ->map(fn ($p) => ['id' => $p->id, 'nome' => $p->nome, 'saldo' => (float) $p->lotes_sum_quantidade]),
            'lotes' => Lote::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'protocolos' => self::PROTOCOLOS,
            'inseminadores' => EventoReprodutivo::whereNotNull('responsavel')->distinct()->orderBy('responsavel')->limit(30)->pluck('responsavel'),
            'tipos' => EventoReprodutivo::TIPOS,
            'tiposParto' => EventoReprodutivo::TIPOS_PARTO,
            'prazos' => ['toque' => $cfg['dias_diagnostico'], 'espera' => $cfg['dias_espera_pos_parto'], 'meta' => $cfg['dias_meta_prenhez'], 'novilha' => $cfg['idade_novilha_meses'], 'padrao' => Reproducao::GESTACAO_PADRAO],
        ];
    }
}
