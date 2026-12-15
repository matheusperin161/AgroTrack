<?php

use App\Http\Middleware\AutenticarTokenApi;
use App\Http\Middleware\CabecalhosSeguranca;
use App\Http\Middleware\DefinirPropriedadeAtual;
use App\Http\Middleware\ExigirTokenSessao;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Routing\Middleware\SubstituteBindings;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->append(CabecalhosSeguranca::class);
        // A fazenda atual precisa estar definida ANTES de resolver os modelos da URL
        // ({animal}, {despesa}...), senão o filtro por fazenda não se aplica na busca.
        $middleware->prependToPriorityList(SubstituteBindings::class, ExigirTokenSessao::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, DefinirPropriedadeAtual::class);
        $middleware->prependToPriorityList(SubstituteBindings::class, AutenticarTokenApi::class);
        $middleware->alias(['token.api' => AutenticarTokenApi::class]);
        $middleware->web(append: [
            ExigirTokenSessao::class,
            DefinirPropriedadeAtual::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
