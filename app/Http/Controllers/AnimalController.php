<?php

namespace App\Http\Controllers;

use App\Models\Animal;
use App\Models\AnimalFoto;
use App\Models\Contato;
use App\Models\EventoReprodutivo;
use App\Models\Lote;
use App\Models\Movimentacao;
use App\Models\Pasto;
use App\Models\PastoOcupacao;
use App\Models\Pesagem;
use App\Models\Procedimento;
use App\Models\Produto;
use App\Models\Raca;
use App\Services\Categoria;
use App\Services\Desempenho;
use App\Services\Exportacao;
use App\Services\Reproducao;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class AnimalController extends Controller
{
    public function index(Request $request)
    {
        $filtros = $request->only(['busca', 'status', 'categoria', 'sexo', 'raca_id', 'lote_id', 'pasto_id', 'ordem']);
        $filtros['status'] ??= 'ativo';

        $animais = $this->consulta($filtros)
            ->with(['raca:id,nome,slug', 'lote:id,nome', 'pasto:id,nome', 'ultimaPesagem'])
            ->withCount('filhosComoMae')
            ->simplePaginate(30)
            ->withQueryString()
            ->through(fn (Animal $a) => $this->resumoLista($a));

        return Inertia::render('rebanho/index', [
            'animais' => $animais,
            'filtros' => $filtros,
            'opcoes' => $this->opcoes(),
            'totalGeral' => Animal::count(),
            'totalAtivos' => Animal::ativos()->count(),
        ]);
    }

    public function create(Request $request)
    {
        return Inertia::render('rebanho/form', [
            'animal' => null,
            'opcoes' => $this->opcoes(true),
            'padrao' => [
                'lote_id' => $request->integer('lote_id') ?: null,
                'mae_id' => $request->integer('mae_id') ?: null,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $dados = $this->validar($request);
        $animal = DB::transaction(function () use ($dados, $request) {
            $animal = Animal::create($dados);
            if (! empty($dados['peso_entrada_kg'])) {
                Pesagem::create([
                    'animal_id' => $animal->id,
                    'data' => $dados['data_entrada'] ?? $dados['data_nascimento'] ?? today(),
                    'peso_kg' => $dados['peso_entrada_kg'],
                    'tipo' => 'entrada',
                    'user_id' => $request->user()->id,
                ]);
            }
            Movimentacao::create([
                'animal_id' => $animal->id,
                'tipo' => match ($animal->origem) {
                    'comprado' => 'compra', 'transferido' => 'transferencia_entrada', default => 'nascimento'
                },
                'data' => $animal->data_entrada ?? $animal->data_nascimento ?? today(),
                'gta' => $animal->gta_entrada,
                'contato_id' => $animal->origem_contato_id,
                'pasto_destino_id' => $animal->pasto_id,
                'lote_destino_id' => $animal->lote_id,
                'user_id' => $request->user()->id,
            ]);
            $this->salvarFotos($request, $animal);

            return $animal;
        });

        if ($request->boolean('continuar')) {
            return redirect()->route('animais.create', ['lote_id' => $animal->lote_id])
                ->with('sucesso', "Animal {$animal->brinco} cadastrado! Cadastre o próximo.");
        }

        return redirect()->route('animais.show', $animal)->with('sucesso', "Animal {$animal->brinco} cadastrado!");
    }

    public function show(Animal $animal)
    {
        $animal->load([
            'raca', 'racaMae:id,nome', 'racaPai:id,nome', 'lote:id,nome', 'pasto:id,nome', 'origemContato:id,nome',
            'fotos', 'pesagens', 'movimentacoes.pastoOrigem:id,nome', 'movimentacoes.pastoDestino:id,nome',
            'movimentacoes.loteOrigem:id,nome', 'movimentacoes.loteDestino:id,nome',
            'aplicacoes.produto:id,nome,categoria,unidade', 'procedimentos', 'pendencias.protocolo:id,nome',
            'mae.mae:id,brinco,nome,sexo', 'mae.pai:id,brinco,nome,sexo', 'pai.mae:id,brinco,nome,sexo', 'pai.pai:id,brinco,nome,sexo',
        ]);
        $desempenho = Desempenho::resumo($animal);
        $carencia = $animal->aplicacoes->filter(fn ($a) => $a->carencia_ate && $a->carencia_ate->gte(today()))->sortByDesc('carencia_ate')->first();

        $custoSanidade = (float) $animal->aplicacoes->sum('custo');
        $alertas = [];
        if ($carencia) {
            $alertas[] = ['nivel' => 'aviso', 'texto' => 'Em carência de '.$carencia->produto->nome.' até '.$carencia->carencia_ate->format('d/m/Y').'. Não enviar para abate.'];
        }
        $atrasadas = $animal->pendencias->where('status', 'pendente')->filter(fn ($p) => $p->data_prevista->lt(today()));
        foreach ($atrasadas as $p) {
            $alertas[] = ['nivel' => 'critico', 'texto' => "{$p->titulo} atrasada desde ".$p->data_prevista->format('d/m/Y').'.'];
        }
        if ($desempenho['ultima_pesagem'] && now()->diffInDays($desempenho['ultima_pesagem'], true) > 90 && $animal->status === 'ativo') {
            $alertas[] = ['nivel' => 'info', 'texto' => 'Sem pesagem há mais de 90 dias.'];
        }

        $no = fn (?Animal $a) => $a ? ['id' => $a->id, 'brinco' => $a->brinco, 'nome' => $a->nome, 'sexo' => $a->sexo] : null;

        return Inertia::render('rebanho/show', [
            'animal' => array_merge($this->resumoLista($animal), [
                'sisbov' => $animal->sisbov,
                'rfid' => $animal->rfid,
                'raca' => $animal->raca,
                'raca_mae' => $animal->racaMae?->nome,
                'raca_pai' => $animal->racaPai?->nome,
                'data_nascimento' => $animal->data_nascimento?->toDateString(),
                'nascimento_estimado' => $animal->nascimento_estimado,
                'pelagem' => $animal->pelagem,
                'cor_hex' => $animal->cor_hex,
                'origem' => Animal::ORIGENS[$animal->origem] ?? $animal->origem,
                'origem_contato' => $animal->origemContato?->nome,
                'data_entrada' => $animal->data_entrada?->toDateString(),
                'valor_compra' => $animal->valor_compra,
                'gta_entrada' => $animal->gta_entrada,
                'peso_entrada_kg' => $animal->peso_entrada_kg,
                'castrado' => $animal->castrado,
                'reprodutor' => $animal->reprodutor,
                'data_saida' => $animal->data_saida?->toDateString(),
                'observacoes' => $animal->observacoes,
                'fotos' => $animal->fotos,
                'deleted_at' => $animal->deleted_at,
            ]),
            'desempenho' => $desempenho,
            'alertas' => $alertas,
            'sanidade' => [
                'aplicacoes' => $animal->aplicacoes->map(fn ($a) => [
                    'id' => $a->id, 'data' => $a->data->toDateString(), 'produto' => $a->produto?->nome,
                    'categoria' => Produto::CATEGORIAS[$a->produto?->categoria] ?? '', 'dose' => $a->dose,
                    'unidade' => $a->produto?->unidade, 'via' => Produto::VIAS[$a->via] ?? $a->via,
                    'carencia_ate' => $a->carencia_ate?->toDateString(), 'responsavel' => $a->responsavel, 'custo' => $a->custo,
                ]),
                'procedimentos' => $animal->procedimentos->map(fn ($p) => [
                    'id' => $p->id, 'data' => $p->data->toDateString(), 'tipo' => Procedimento::TIPOS[$p->tipo] ?? $p->tipo,
                    'diagnostico' => $p->diagnostico, 'resultado' => $p->resultado, 'responsavel' => $p->responsavel,
                ]),
                'pendencias' => $animal->pendencias->where('status', 'pendente')->values()->map(fn ($p) => [
                    'id' => $p->id, 'titulo' => $p->titulo, 'data_prevista' => $p->data_prevista->toDateString(),
                    'atrasada' => $p->data_prevista->lt(today()), 'manual' => $p->protocolo_id === null,
                ]),
                'carencia_ate' => $carencia?->carencia_ate?->toDateString(),
            ],
            'movimentacoes' => $animal->movimentacoes->map(fn ($m) => [
                'id' => $m->id, 'data' => $m->data->toDateString(), 'tipo' => Movimentacao::TIPOS[$m->tipo] ?? $m->tipo,
                'tipo_chave' => $m->tipo, 'gta' => $m->gta, 'causa' => $m->causa, 'observacao' => $m->observacao,
                'de' => $m->pastoOrigem?->nome ?? $m->loteOrigem?->nome, 'para' => $m->pastoDestino?->nome ?? $m->loteDestino?->nome,
            ]),
            'genealogia' => [
                'mae' => $no($animal->mae), 'pai' => $no($animal->pai),
                'avo_materna' => $no($animal->mae?->mae), 'avo_materno' => $no($animal->mae?->pai),
                'avo_paterna' => $no($animal->pai?->mae), 'avo_paterno' => $no($animal->pai?->pai),
                'pai_inseminacao' => $animal->pai_inseminacao, 'pai_semen' => $animal->pai_semen,
                'filhos' => $animal->filhos()->map(fn ($f) => $no($f) + [
                    'data_nascimento' => $f->data_nascimento?->toDateString(), 'status' => $f->status,
                ]),
            ],
            'reproducao' => $animal->sexo === 'F' ? [
                'situacao' => Reproducao::situacao($animal),
                'eventos' => $animal->eventosReprodutivos()->with('bezerro:id,brinco', 'touro:id,brinco')->latest('data')->latest('id')->limit(50)->get()
                    ->map(fn ($e) => ReproducaoController::evento($e)),
                'partos' => $animal->eventosReprodutivos()->where('tipo', 'parto')->count(),
            ] : null,
            'financeiro' => [
                'valor_compra' => $animal->valor_compra ?? 0,
                'sanidade' => $custoSanidade,
                'total' => ($animal->valor_compra ?? 0) + $custoSanidade,
                'valor_estimado' => ($desempenho['arrobas_atual'] && PropriedadeAtual::get()?->cotacao_arroba)
                    ? round($desempenho['arrobas_atual'] * PropriedadeAtual::get()->cotacao_arroba, 2) : null,
                'itens' => $animal->aplicacoes->where('custo', '>', 0)->map(fn ($a) => [
                    'data' => $a->data->toDateString(), 'descricao' => $a->produto?->nome, 'valor' => $a->custo,
                ])->values(),
            ],
        ]);
    }

    public function edit(Animal $animal)
    {
        $animal->load('fotos');

        return Inertia::render('rebanho/form', [
            'animal' => array_merge($animal->toArray(), [
                'data_nascimento' => $animal->data_nascimento?->toDateString(),
                'data_entrada' => $animal->data_entrada?->toDateString(),
                'fotos' => $animal->fotos,
            ]),
            'opcoes' => $this->opcoes(true, $animal),
            'padrao' => [],
        ]);
    }

    public function update(Request $request, Animal $animal)
    {
        $dados = $this->validar($request, $animal);
        DB::transaction(function () use ($animal, $dados, $request) {
            $origem = $animal->only(['pasto_id', 'lote_id', 'status']);
            $animal->update($dados);
            $this->registrarMudancas($animal, $origem, $request->user()->id);
            $this->salvarFotos($request, $animal);
        });

        return redirect()->route('animais.show', $animal)->with('sucesso', 'Alterações salvas!');
    }

    public function destroy(Animal $animal)
    {
        abort_unless(request()->user()->podeGerenciar(), 403, 'Seu perfil não pode excluir animais.');
        $animal->delete();

        return redirect()->route('animais.index')->with('sucesso', "Animal {$animal->brinco} excluído.")
            ->with('desfazer', ['url' => route('animais.restaurar', $animal->id), 'texto' => 'Desfazer']);
    }

    public function restaurar(int $id)
    {
        $animal = Animal::withTrashed()->findOrFail($id);
        $animal->restore();

        return redirect()->route('animais.show', $animal)->with('sucesso', "Animal {$animal->brinco} restaurado.");
    }

    /** Ações em lote: mover de pasto/lote, mudar status. */
    public function lote(Request $request)
    {
        $dados = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
            'acao' => ['required', Rule::in(['pasto', 'lote', 'status'])],
            'pasto_id' => ['nullable', 'required_if:acao,pasto', Rule::exists('pastos', 'id')->where('propriedade_id', PropriedadeAtual::id())],
            'lote_id' => ['nullable', 'required_if:acao,lote', Rule::exists('lotes', 'id')->where('propriedade_id', PropriedadeAtual::id())],
            'status' => ['nullable', 'required_if:acao,status', Rule::in(array_keys(Animal::STATUS))],
            'data' => ['nullable', 'date', 'before_or_equal:today'],
            'causa' => ['nullable', 'string', 'max:255'],
        ], [], ['ids' => 'animais', 'pasto_id' => 'pasto', 'lote_id' => 'lote']);

        $animais = Animal::whereIn('id', $dados['ids'])->get();
        DB::transaction(function () use ($animais, $dados, $request) {
            $grupo = (string) Str::uuid();
            foreach ($animais as $a) {
                $origem = $a->only(['pasto_id', 'lote_id', 'status']);
                $upd = match ($dados['acao']) {
                    'pasto' => ['pasto_id' => $dados['pasto_id']],
                    'lote' => ['lote_id' => $dados['lote_id']],
                    'status' => ['status' => $dados['status'], 'data_saida' => $dados['status'] === 'ativo' ? null : ($dados['data'] ?? today())],
                };
                $a->update($upd);
                $this->registrarMudancas($a, $origem, $request->user()->id, $grupo, $dados['data'] ?? null, $dados['causa'] ?? null);
            }
        });

        return back()->with('sucesso', $animais->count().' animal(is) atualizado(s)!');
    }

    public function exportar(Request $request, string $formato)
    {
        $filtros = $request->only(['busca', 'status', 'categoria', 'sexo', 'raca_id', 'lote_id', 'pasto_id', 'ordem']);
        $filtros['status'] ??= 'ativo';
        $animais = $this->consulta($filtros)->with(['raca:id,nome', 'lote:id,nome', 'pasto:id,nome', 'ultimaPesagem'])
            ->withCount('filhosComoMae')->get()->map(fn ($a) => $this->resumoLista($a));

        return $formato === 'pdf'
            ? Exportacao::rebanhoPdf($animais, $filtros)
            : Exportacao::rebanhoExcel($animais);
    }

    public function excluirFoto(AnimalFoto $foto)
    {
        abort_unless(Animal::whereKey($foto->animal_id)->exists(), 404);
        \Storage::disk('public')->delete($foto->caminho);
        $foto->delete();

        return back()->with('sucesso', 'Foto removida.');
    }

    // ---------------- helpers ----------------

    private function consulta(array $f)
    {
        $q = Animal::query();
        if (($f['status'] ?? null) && $f['status'] !== 'todos') {
            $q->where('animais.status', $f['status']);
        }
        if ($busca = trim($f['busca'] ?? '')) {
            $q->where(fn ($w) => $w->where('brinco', 'ilike', "%{$busca}%")
                ->orWhere('nome', 'ilike', "%{$busca}%")->orWhere('sisbov', 'ilike', "%{$busca}%")->orWhere('brinco_cidasc', 'ilike', "%{$busca}%")->orWhere('tatuagem', 'ilike', "%{$busca}%"));
        }
        foreach (['sexo', 'raca_id', 'lote_id', 'pasto_id'] as $c) {
            if (! empty($f[$c])) {
                $q->where("animais.$c", $f[$c]);
            }
        }
        if (! empty($f['categoria'])) {
            $q->categoria($f['categoria']);
        }
        match ($f['ordem'] ?? 'brinco') {
            'recentes' => $q->latest('animais.id'),
            'idade' => $q->orderBy('data_nascimento'),
            default => $q->orderByRaw('length(brinco), brinco'),
        };

        return $q;
    }

    private function resumoLista(Animal $a): array
    {
        $peso = $a->ultimaPesagem?->peso_kg ?? $a->peso_entrada_kg;

        return [
            'id' => $a->id,
            'brinco' => $a->brinco,
            'brinco_cidasc' => $a->brinco_cidasc,
            'tatuagem' => $a->tatuagem,
            'nome' => $a->nome,
            'sexo' => $a->sexo,
            'categoria' => $a->categoria,
            'categoria_rotulo' => $a->categoria_rotulo,
            'idade_meses' => $a->idade_meses,
            'raca' => $a->raca?->nome,
            'raca_slug' => $a->raca?->slug,
            'lote' => $a->lote?->nome,
            'lote_id' => $a->lote_id,
            'pasto' => $a->pasto?->nome,
            'pasto_id' => $a->pasto_id,
            'status' => $a->status,
            'status_rotulo' => Animal::STATUS[$a->status] ?? $a->status,
            'peso_atual' => $peso,
            'arrobas' => Desempenho::arrobas($peso),
            'ultima_pesagem' => $a->ultimaPesagem?->data?->toDateString(),
        ];
    }

    private function opcoes(bool $completo = false, ?Animal $editando = null): array
    {
        $o = [
            'racas' => Raca::orderBy('nome')->get(['id', 'nome', 'slug', 'is_cruzamento', 'cor_pelagem']),
            'lotes' => Lote::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'pastos' => Pasto::where('ativo', true)->orderBy('nome')->get(['id', 'nome']),
            'categorias' => Categoria::ROTULOS,
            'status' => Animal::STATUS,
        ];
        if ($completo) {
            $o['origens'] = Animal::ORIGENS;
            $o['contatos'] = Contato::orderBy('nome')->get(['id', 'nome', 'tipo']);
            $o['femeas'] = Animal::where('sexo', 'F')->when($editando, fn ($q) => $q->whereKeyNot($editando->id))->orderByRaw('length(brinco), brinco')
                ->get(['id', 'brinco', 'brinco_cidasc', 'tatuagem', 'nome']);
            // Só touros; ao editar, o pai já gravado continua na lista mesmo que não esteja marcado como touro.
            $o['touros'] = Animal::where(fn ($q) => $q->where(fn ($t) => $t->touros())->when($editando?->pai_id, fn ($w) => $w->orWhere('id', $editando->pai_id)))
                ->when($editando, fn ($q) => $q->whereKeyNot($editando->id))->orderByRaw('length(brinco), brinco')
                ->get(['id', 'brinco', 'brinco_cidasc', 'tatuagem', 'nome']);
            $o['semens'] = EventoReprodutivo::whereNotNull('semen')->distinct()->pluck('semen')
                ->merge(Animal::whereNotNull('pai_semen')->distinct()->pluck('pai_semen'))->unique()->sort()->values();
        }

        return $o;
    }

    private function validar(Request $request, ?Animal $animal = null): array
    {
        $prop = PropriedadeAtual::id();
        $doProp = fn ($tabela) => Rule::exists($tabela, 'id')->where('propriedade_id', $prop);

        $dados = $request->validate([
            'brinco' => ['required', 'string', 'max:30',
                Rule::unique('animais', 'brinco')->where('propriedade_id', $prop)->ignore($animal?->id)],
            'brinco_cidasc' => ['nullable', 'string', 'max:30',
                Rule::unique('animais', 'brinco_cidasc')->where('propriedade_id', $prop)->ignore($animal?->id)],
            'tatuagem' => ['nullable', 'string', 'max:30'],
            'nome' => ['nullable', 'string', 'max:100'],
            'raca_id' => ['nullable', 'exists:racas,id'],
            'raca_mae_id' => ['nullable', 'exists:racas,id'],
            'raca_pai_id' => ['nullable', 'exists:racas,id'],
            'sexo' => ['required', Rule::in(['M', 'F'])],
            'castrado' => ['boolean'],
            'reprodutor' => ['boolean'],
            'data_nascimento' => ['nullable', 'date', 'before_or_equal:today'],
            'idade_meses' => ['nullable', 'integer', 'min:0', 'max:300'],
            'pelagem' => ['nullable', 'string', 'max:50'],
            'cor_hex' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'origem' => ['required', Rule::in(array_keys(Animal::ORIGENS))],
            'origem_contato_id' => ['nullable', $doProp('contatos')],
            'data_entrada' => ['nullable', 'date', 'before_or_equal:today'],
            'valor_compra' => ['nullable', 'numeric', 'min:0'],
            'gta_entrada' => ['nullable', 'string', 'max:30'],
            'mae_id' => ['nullable', $doProp('animais'), Rule::notIn([$animal?->id])],
            'pai_id' => ['nullable', $doProp('animais'), Rule::notIn([$animal?->id])],
            'pai_inseminacao' => ['boolean'],
            'pai_semen' => ['nullable', 'string', 'max:120'],
            'lote_id' => ['nullable', $doProp('lotes')],
            'pasto_id' => ['nullable', $doProp('pastos')],
            'peso_entrada_kg' => ['nullable', 'numeric', 'min:1', 'max:1500'],
            'status' => ['sometimes', Rule::in(array_keys(Animal::STATUS))],
            'observacoes' => ['nullable', 'string', 'max:2000'],
            'fotos' => ['nullable', 'array', 'max:10'],
            'fotos.*' => ['file', 'mimes:jpg,jpeg,png,webp,heic,heif', 'max:15360'],
        ], [
            'brinco.unique' => 'O brinco :input já está cadastrado.',
            'brinco_cidasc.unique' => 'O brinco CIDASC :input já está em outro animal.',
            'mae_id.not_in' => 'O animal não pode ser mãe dele mesmo.',
            'pai_id.not_in' => 'O animal não pode ser pai dele mesmo.',
            'cor_hex.regex' => 'Cor inválida.',
        ], [
            'raca_id' => 'raça', 'raca_mae_id' => 'raça da mãe', 'raca_pai_id' => 'raça do pai',
            'data_nascimento' => 'data de nascimento', 'data_entrada' => 'data de entrada', 'mae_id' => 'mãe',
            'pai_id' => 'pai', 'pai_semen' => 'touro do sêmen', 'lote_id' => 'lote', 'pasto_id' => 'pasto', 'peso_entrada_kg' => 'peso de entrada',
            'origem_contato_id' => 'vendedor', 'valor_compra' => 'valor de compra', 'gta_entrada' => 'GTA',
        ]);

        if (empty($dados['data_nascimento']) && isset($dados['idade_meses'])) {
            $dados['data_nascimento'] = today()->subMonths((int) $dados['idade_meses'])->toDateString();
            $dados['nascimento_estimado'] = true;
        } elseif (! empty($dados['data_nascimento']) && $request->has('data_nascimento')) {
            $dados['nascimento_estimado'] = $request->boolean('nascimento_estimado');
        }
        if (! empty($dados['mae_id']) && Animal::whereKey($dados['mae_id'])->value('sexo') !== 'F') {
            throw ValidationException::withMessages(['mae_id' => 'A mãe precisa ser uma fêmea.']);
        }
        if (! empty($dados['pai_inseminacao'])) {
            $dados['pai_id'] = null;
        } elseif (array_key_exists('pai_inseminacao', $dados)) {
            $dados['pai_semen'] = null;
        }
        // O pai já gravado pode continuar; um pai novo precisa ser touro.
        if (! empty($dados['pai_id']) && (int) $dados['pai_id'] !== $animal?->pai_id && ! Animal::touros()->whereKey($dados['pai_id'])->exists()) {
            throw ValidationException::withMessages(['pai_id' => 'O pai precisa ser um touro. Marque "Reprodutor (touro)" no cadastro do macho.']);
        }
        unset($dados['idade_meses'], $dados['fotos']);

        return $dados;
    }

    /** Adiciona fotos pela ficha do animal (câmera do celular ou galeria). */
    public function adicionarFotos(Request $request, Animal $animal)
    {
        $request->validate(
            ['fotos' => ['required', 'array', 'max:10'], 'fotos.*' => ['file', 'mimes:jpg,jpeg,png,webp,heic,heif', 'max:15360']],
            ['fotos.required' => 'Escolha uma foto.', 'fotos.*.mimes' => 'Envie a foto em JPG, PNG, WEBP ou HEIC.', 'fotos.*.max' => 'A foto pode ter no máximo 15 MB.'],
        );
        $this->salvarFotos($request, $animal);

        return back()->with('sucesso', count($request->file('fotos')) > 1 ? 'Fotos adicionadas!' : 'Foto adicionada!');
    }

    private function salvarFotos(Request $request, Animal $animal): void
    {
        foreach ((array) $request->file('fotos', []) as $i => $arquivo) {
            $animal->fotos()->create([
                'caminho' => $arquivo->store('animais/'.$animal->id, 'public'),
                'ordem' => $animal->fotos()->count() + $i,
            ]);
        }
    }

    private function registrarMudancas(Animal $a, array $antes, int $userId, ?string $grupo = null, $data = null, $causa = null): void
    {
        $base = ['animal_id' => $a->id, 'data' => $data ?? today(), 'user_id' => $userId, 'grupo_uuid' => $grupo];
        if ($antes['pasto_id'] != $a->pasto_id) {
            Movimentacao::create($base + ['tipo' => 'mudanca_pasto', 'pasto_origem_id' => $antes['pasto_id'], 'pasto_destino_id' => $a->pasto_id]);
            if ($a->pasto_id) {
                PastoOcupacao::firstOrCreate(['pasto_id' => $a->pasto_id, 'lote_id' => $a->lote_id, 'saida' => null], ['entrada' => $data ?? today()]);
            }
        }
        if ($antes['lote_id'] != $a->lote_id) {
            Movimentacao::create($base + ['tipo' => 'mudanca_lote', 'lote_origem_id' => $antes['lote_id'], 'lote_destino_id' => $a->lote_id]);
        }
        if ($antes['status'] !== $a->status) {
            $tipo = match ($a->status) {
                'morto' => 'morte', 'desaparecido' => 'desaparecimento', 'transferido' => 'transferencia_saida',
                'vendido' => 'venda', default => 'reativacao',
            };
            Movimentacao::create($base + ['tipo' => $tipo, 'causa' => $causa]);
        }
    }
}
