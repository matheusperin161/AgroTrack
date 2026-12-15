<?php

namespace App\Http\Middleware;

use App\Models\Alerta;
use App\Models\Pendencia;
use App\Support\PropriedadeAtual;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();
        $prop = PropriedadeAtual::get();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
                'perfil' => $user ? $user->perfil() : null,
                'pode_gerenciar' => $user ? $user->podeGerenciar() : false,
            ],
            'propriedade' => $prop ? $prop->only(['id', 'nome', 'cotacao_arroba', 'meta_peso_abate_kg', 'rendimento_carcaca_padrao', 'codigo_estabelecimento']) : null,
            'propriedades' => $user ? $user->propriedades()->get(['propriedades.id', 'nome']) : [],
            'contadores' => fn () => $prop ? [
                'alertas' => Alerta::naoLidos()->count(),
                'pendencias_atrasadas' => Pendencia::abertas()->where('data_prevista', '<', today())->count(),
            ] : null,
            'flash' => [
                'sucesso' => fn () => $request->session()->get('sucesso'),
                'erro' => fn () => $request->session()->get('erro'),
                'desfazer' => fn () => $request->session()->get('desfazer'),
            ],
        ];
    }
}
