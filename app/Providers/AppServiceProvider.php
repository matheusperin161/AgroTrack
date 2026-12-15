<?php

namespace App\Providers;

use App\Integracoes\Balanca\BalancaInterface;
use App\Integracoes\Balanca\BalancaManual;
use App\Integracoes\Balanca\LeitorRfidInterface;
use App\Integracoes\Cidasc\CidascApiIntegration;
use App\Integracoes\Cidasc\CidascArquivoIntegration;
use App\Integracoes\Cidasc\CidascIntegration;
use App\Notifications\Canais\CanaisCompostos;
use App\Notifications\Canais\CanalNotificacao;
use App\Notifications\Canais\EmailCanal;
use App\Notifications\Canais\WhatsAppCanal;
use Illuminate\Http\Client\Factory as Http;
use Illuminate\Support\Carbon;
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
    }
}
