<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\TokenAcesso;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Aparelhos conectados (tokens de sessão) e tokens de API do usuário. */
class SegurancaController extends Controller
{
    public function edit(Request $request)
    {
        $atual = $request->attributes->get('token_sessao');
        $map = fn (TokenAcesso $t) => [
            'id' => $t->id, 'nome' => $t->nome, 'final' => $t->ultimos4, 'ip' => $t->ip, 'aparelho' => self::aparelho($t->user_agent),
            'criado_em' => $t->created_at?->toIso8601String(), 'ultimo_uso_em' => $t->ultimo_uso_em?->toIso8601String(),
            'expira_em' => $t->expira_em?->toIso8601String(), 'atual' => $atual?->id === $t->id, 'fazenda' => $t->propriedade?->nome,
        ];
        $tokens = TokenAcesso::with('propriedade:id,nome')->ativos()->where('user_id', $request->user()->id)->latest('ultimo_uso_em')->latest('id')->get();

        return Inertia::render('settings/seguranca', [
            'sessoes' => $tokens->where('tipo', 'sessao')->values()->map($map),
            'tokensApi' => $tokens->where('tipo', 'api')->values()->map($map),
            'novoToken' => $request->session()->get('novo_token'),
        ]);
    }

    public function criarToken(Request $request)
    {
        $d = $request->validate([
            'nome' => ['required', 'string', 'max:60'],
            'dias' => ['nullable', 'integer', 'in:30,90,365'],
            'senha' => ['required', 'current_password'],
        ], ['senha.current_password' => 'Senha incorreta.'], ['senha' => 'senha']);
        [, $texto] = TokenAcesso::emitir($request->user(), 'api', [
            'nome' => $d['nome'], 'propriedade_id' => PropriedadeAtual::id(),
            'expira_em' => ! empty($d['dias']) ? now()->addDays((int) $d['dias']) : null,
        ]);

        return back()->with('novo_token', $texto)->with('sucesso', 'Token criado. Copie agora: ele não aparece de novo.');
    }

    public function revogar(Request $request, TokenAcesso $token)
    {
        abort_unless($token->user_id === $request->user()->id, 404);
        $token->revogar();

        return back()->with('sucesso', $token->tipo === 'api' ? 'Token revogado.' : 'Aparelho desconectado.');
    }

    public function sairOutros(Request $request)
    {
        $atual = $request->attributes->get('token_sessao');
        $n = TokenAcesso::ativos()->where('user_id', $request->user()->id)->where('tipo', 'sessao')
            ->when($atual, fn ($q) => $q->whereKeyNot($atual->id))->update(['revogado_em' => now()]);

        return back()->with('sucesso', $n ? "{$n} aparelho(s) desconectado(s)." : 'Nenhum outro aparelho conectado.');
    }

    public static function aparelho(?string $ua): string
    {
        $ua = (string) $ua;
        $so = match (true) {
            str_contains($ua, 'iPhone') => 'iPhone', str_contains($ua, 'iPad') => 'iPad', str_contains($ua, 'Android') => 'Android',
            str_contains($ua, 'Mac OS') => 'Mac', str_contains($ua, 'Windows') => 'Windows', str_contains($ua, 'Linux') => 'Linux', default => 'Aparelho',
        };
        $nav = match (true) {
            str_contains($ua, 'Edg/') => 'Edge', str_contains($ua, 'OPR/') => 'Opera', str_contains($ua, 'Firefox') => 'Firefox',
            str_contains($ua, 'Chrome') => 'Chrome', str_contains($ua, 'Safari') => 'Safari', default => null,
        };

        return $nav ? "{$nav} no {$so}" : $so;
    }
}
