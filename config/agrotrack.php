<?php

return [
    'demo' => env('AGROTRACK_DEMO', false),

    // Instalado no computador da fazenda (instalador/windows): sem e-mail, a senha se recupera pelo menu Iniciar.
    'local' => env('AGROTRACK_LOCAL', false),

    // Reprodução: prazos usados nas previsões (dias, salvo indicação).
    'reproducao' => [
        'dias_diagnostico' => (int) env('AGROTRACK_DIAS_TOQUE', 30),          // toque/ultrassom após a IA
        'dias_espera_pos_parto' => (int) env('AGROTRACK_ESPERA_POS_PARTO', 45), // descanso antes de inseminar de novo
        'dias_meta_prenhez' => (int) env('AGROTRACK_META_PRENHEZ', 85),       // emprenhar até X dias após o parto (1 bezerro/ano)
        'idade_novilha_meses' => (int) env('AGROTRACK_IDADE_NOVILHA', 14),    // idade mínima para inseminar novilhas
    ],

    // Validade do token de 64 caracteres gerado a cada login (horas).
    'token_sessao_horas' => (int) env('AGROTRACK_TOKEN_HORAS', 12),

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
