<?php

namespace App\Providers;

use App\Integracoes\Balanca\BalancaInterface;
use App\Integracoes\Balanca\BalancaManual;
use App\Integracoes\Balanca\LeitorRfidInterface;
use App\Integracoes\Cidasc\CidascApiIntegration;
use App\Integracoes\Cidasc\CidascArquivoIntegration;
use App\Integracoes\Cidasc\CidascIntegration;
use App\Listeners\TokenDeSessao;
use App\Notifications\Canais\CanaisCompostos;
use App\Notifications\Canais\CanalNotificacao;
use App\Notifications\Canais\EmailCanal;
use App\Notifications\Canais\WhatsAppCanal;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Client\Factory as Http;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(BalancaInterface::class, BalancaManual::class);
        $this->app->bind(LeitorRfidInterface::class, BalancaManual::class);

        $this->app->bind(CidascIntegration::class, function ($app) {
            $cfg = config('agrotrack.cidasc');

            return $cfg['driver'] === 'api' && $cfg['api_url'] && $cfg['api_token']
                ? new CidascApiIntegration($app->make(Http::class), $cfg['api_url'], $cfg['api_token'])
                : new CidascArquivoIntegration;
        });

        $this->app->bind(CanalNotificacao::class, fn ($app) => new CanaisCompostos([
            $app->make(EmailCanal::class),
            $app->make(WhatsAppCanal::class),
        ]));
    }

    public function boot(): void
    {
        Carbon::setLocale('pt_BR');

        Event::listen(Login::class, [TokenDeSessao::class, 'login']);
        Event::listen(Logout::class, [TokenDeSessao::class, 'logout']);
        RateLimiter::for('api', fn (Request $r) => Limit::perMinute(60)->by($r->bearerToken() ? hash('sha256', $r->bearerToken()) : $r->ip()));
    }
}
