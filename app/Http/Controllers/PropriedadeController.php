<?php

namespace App\Http\Controllers;

use App\Integracoes\Cidasc\CidascIntegration;
use App\Models\Alerta;
use App\Models\Auditoria;
use App\Models\Propriedade;
use App\Models\User;
use App\Services\Alertas;
use App\Services\Exportacao;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class PropriedadeController extends Controller
{
    public function mais()
    {
        return Inertia::render('mais');
    }

    public function edit()
    {
        return Inertia::render('configuracoes/propriedade', [
            'dados' => PropriedadeAtual::get(),
            'usuarios' => PropriedadeAtual::get()->usuarios()->get(['users.id', 'name', 'email'])->map(fn ($u) => [
                'id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'perfil' => $u->pivot->perfil,
            ]),
            'perfis' => User::PERFIS,
        ]);
    }

    public function update(Request $request)
    {
        abort_unless($request->user()->podeGerenciar(), 403);
        PropriedadeAtual::get()->update($request->validate([
            'nome' => ['required', 'string', 'max:120'],
            'codigo_estabelecimento' => ['nullable', 'string', 'max:30'],
            'inscricao_estadual' => ['nullable', 'string', 'max:30'],
            'municipio' => ['nullable', 'string', 'max:80'],
            'uf' => ['required', 'string', 'size:2'],
            'area_ha' => ['nullable', 'numeric', 'min:0'],
            'cotacao_arroba' => ['nullable', 'numeric', 'min:0'],
            'meta_peso_abate_kg' => ['required', 'numeric', 'min:100', 'max:1200'],
            'rendimento_carcaca_padrao' => ['required', 'numeric', 'min:30', 'max:70'],
        ], [], [
            'codigo_estabelecimento' => 'código do estabelecimento', 'cotacao_arroba' => 'cotação da arroba',
            'meta_peso_abate_kg' => 'meta de peso de abate', 'rendimento_carcaca_padrao' => 'rendimento de carcaça',
        ]));

        return back()->with('sucesso', 'Configurações salvas!');
    }

    public function criar(Request $request)
    {
        $d = $request->validate(['nome' => ['required', 'string', 'max:120']]);
        $p = Propriedade::create($d);
        $p->usuarios()->attach($request->user()->id, ['perfil' => 'proprietario']);
        $request->user()->update(['propriedade_atual_id' => $p->id]);

        return redirect()->route('dashboard')->with('sucesso', "Propriedade {$p->nome} criada!");
    }

    public function trocar(Request $request, int $id)
    {
        $p = $request->user()->propriedades()->whereKey($id)->firstOrFail();
        $request->user()->update(['propriedade_atual_id' => $p->id]);

        return redirect()->route('dashboard')->with('sucesso', "Agora você está em {$p->nome}.");
    }

    public function convidar(Request $request)
    {
        abort_unless($request->user()->perfil() === 'proprietario', 403, 'Somente o proprietário pode adicionar usuários.');
        $d = $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'perfil' => ['required', Rule::in(array_keys(User::PERFIS))],
        ], ['email.exists' => 'Nenhum usuário com este e-mail. Peça para a pessoa criar a conta primeiro.']);
        $u = User::where('email', $d['email'])->first();
        PropriedadeAtual::get()->usuarios()->syncWithoutDetaching([$u->id => ['perfil' => $d['perfil']]]);

        return back()->with('sucesso', "{$u->name} agora tem acesso como ".User::PERFIS[$d['perfil']].'.');
    }

    public function alertas()
    {
        Alertas::atualizar();

        return Inertia::render('alertas', [
            'alertas' => Alerta::latest()->take(100)->get(),
        ]);
    }

    public function lerAlerta(Alerta $alerta)
    {
        $alerta->update(['lido_em' => now()]);

        return $alerta->link ? redirect($alerta->link) : back();
    }

    public function auditoria()
    {
        abort_unless(request()->user()->podeGerenciar(), 403);

        return Inertia::render('configuracoes/auditoria', [
            'registros' => Auditoria::with('user:id,name')->where('propriedade_id', PropriedadeAtual::id())
                ->latest('created_at')->simplePaginate(40)->through(fn ($r) => [
                    'id' => $r->id, 'quando' => $r->created_at->toIso8601String(), 'usuario' => $r->user?->name ?? 'Sistema',
                    'evento' => $r->evento, 'tipo' => class_basename($r->auditavel_type), 'registro_id' => $r->auditavel_id,
                    'antes' => $r->antes, 'depois' => $r->depois,
                ]),
        ]);
    }

    public function relatorios(CidascIntegration $cidasc)
    {
        return Inertia::render('relatorios', [
            'cidasc' => $cidasc->relatorioAtualizacaoRebanho(PropriedadeAtual::get()),
            'sincronizacao' => $cidasc->suportaSincronizacao(),
        ]);
    }

    public function relatorioCidasc(CidascIntegration $cidasc, string $formato)
    {
        $linhas = $cidasc->relatorioAtualizacaoRebanho(PropriedadeAtual::get());
        if ($formato === 'pdf') {
            return Exportacao::pdf('pdf.cidasc', ['titulo' => 'Atualização de rebanho (CIDASC)', 'linhas' => $linhas], 'atualizacao-rebanho-cidasc.pdf');
        }

        return Exportacao::excel('atualizacao-rebanho-cidasc.xlsx', 'Atualização de rebanho', ['Faixa etária', 'Machos', 'Fêmeas', 'Total'], $linhas->map(fn ($l) => array_values($l)));
    }
}
