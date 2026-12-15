<!DOCTYPE html>
<html lang="pt-BR">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="theme-color" content="#0B3D1E">
        <meta name="description" content="AgroTrack – Controle total no campo. Gestão de gado de corte.">
        <link rel="icon" type="image/png" href="/brand/favicon.png">
        <link rel="apple-touch-icon" href="/brand/icone-192.png">
        <link rel="manifest" href="/manifest.webmanifest">

        <title inertia>{{ config('app.name', 'AgroTrack') }}</title>

        <script>
            // Aplica o tema antes de renderizar (evita "piscar" claro/escuro)
            (function () {
                var t = localStorage.getItem('appearance') || 'light';
                if (t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                }
            })();
        </script>

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
