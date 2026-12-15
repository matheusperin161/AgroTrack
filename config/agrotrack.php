<?php

return [
    'demo' => env('AGROTRACK_DEMO', false),

    // Ao ler nota fiscal pela câmera: consulta o nome da empresa pelo CNPJ (BrasilAPI)
    // e abre a página da NFC-e na Sefaz para pegar o total. false = só o que está no código.
    'consultas_externas' => env('AGROTRACK_CONSULTAS_EXTERNAS', true),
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
