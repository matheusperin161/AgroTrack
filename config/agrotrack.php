<?php

return [
    'demo' => env('AGROTRACK_DEMO', false),
    // Envia alertas críticos por e-mail ao proprietário/gerentes
    'alertas_email' => env('AGROTRACK_ALERTAS_EMAIL', false),

    'whatsapp' => [
        'token' => env('AGROTRACK_WHATSAPP_TOKEN'),
    ],

    // Integração CIDASC: "arquivo" (padrão) ou "api" (somente com convênio)
    'cidasc' => [
        'driver' => env('CIDASC_DRIVER', 'arquivo'),
        'api_url' => env('CIDASC_API_URL'),
        'api_token' => env('CIDASC_API_TOKEN'),
    ],
];
