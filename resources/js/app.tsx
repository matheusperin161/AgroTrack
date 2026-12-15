/* eslint-disable @typescript-eslint/no-explicit-any */
import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { route as routeFn } from 'ziggy-js';
import { initializeTheme } from './hooks/use-appearance';

declare global {
    const route: typeof routeFn;
}

const appName = import.meta.env.VITE_APP_NAME || 'AgroTrack';

createInertiaApp({
    title: (title) => (title ? `${title} · ${appName}` : appName),
    resolve: (name) => {
        const paginas = import.meta.glob<{ default: React.FunctionComponent<any> }>('./pages/**/*.tsx');
        const pagina = paginas[`./pages/${name}.tsx`];
        if (!pagina) throw new Error(`Página não encontrada: ${name}`);
        return pagina().then((m) => m.default);
    },
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#4CAF50',
        showSpinner: false,
    },
});

// This will set light / dark mode on load...
initializeTheme();
