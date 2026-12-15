import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import { ItemSequencia } from './animacoes';

/** Card de indicador (dashboard e resumos). */
export function Indicador({
    rotulo,
    valor,
    detalhe,
    icone,
    tom = 'branco',
    className,
}: {
    rotulo: string;
    valor: ReactNode;
    detalhe?: ReactNode;
    icone?: ReactNode;
    tom?: 'branco' | 'capim' | 'mata' | 'alerta' | 'aviso';
    className?: string;
}) {
    const tons = {
        branco: 'bg-card',
        capim: 'bg-capim/80 dark:bg-secondary',
        mata: 'bg-mata text-white dark:bg-mata-700',
        alerta: 'bg-terra-50 dark:bg-terra/20',
        aviso: 'bg-sol-50 dark:bg-sol/20',
    };
    return (
        <ItemSequencia className={cn('shadow-suave rounded-2xl p-5', tons[tom], className)}>
            <div className="flex items-start justify-between gap-3">
                <div className={cn('text-sm font-semibold', tom === 'mata' ? 'text-capim' : 'text-muted-foreground')}>{rotulo}</div>
                {icone && (
                    <div
                        className={cn(
                            'grid size-10 place-items-center rounded-xl',
                            tom === 'mata' ? 'text-broto bg-white/10' : 'bg-capim/70 text-mata dark:bg-mata dark:text-broto',
                        )}
                    >
                        {icone}
                    </div>
                )}
            </div>
            <div className={cn('mt-2 text-3xl font-extrabold tracking-tight', tom === 'mata' ? 'text-white' : 'text-mata dark:text-white')}>
                {valor}
            </div>
            {detalhe && <div className={cn('mt-1 text-sm', tom === 'mata' ? 'text-capim/80' : 'text-muted-foreground')}>{detalhe}</div>}
        </ItemSequencia>
    );
}

export function Selo({
    children,
    tom = 'neutro',
    className,
}: {
    children: ReactNode;
    tom?: 'neutro' | 'verde' | 'alerta' | 'aviso' | 'escuro';
    className?: string;
}) {
    const tons = {
        neutro: 'bg-muted text-muted-foreground',
        verde: 'bg-capim text-mata dark:bg-mata dark:text-capim',
        alerta: 'bg-terra-50 text-terra dark:bg-terra/20',
        aviso: 'bg-sol-50 text-sol dark:bg-sol/20',
        escuro: 'bg-mata text-white',
    };
    return (
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap', tons[tom], className)}>
            {children}
        </span>
    );
}
