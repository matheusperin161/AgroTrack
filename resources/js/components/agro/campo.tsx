import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/** Campo de formulário: rótulo grande, dica e mensagem de erro em português. */
export function Campo({
    rotulo,
    id,
    erro,
    dica,
    obrigatorio,
    children,
    className,
}: {
    rotulo: string;
    id?: string;
    erro?: string;
    dica?: ReactNode;
    obrigatorio?: boolean;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('space-y-1.5', className)}>
            <label htmlFor={id} className="text-mata dark:text-capim block text-[15px] font-semibold">
                {rotulo}{' '}
                {obrigatorio && (
                    <span className="text-terra" aria-label="obrigatório">
                        *
                    </span>
                )}
            </label>
            {children}
            {dica && !erro && <p className="text-muted-foreground text-sm">{dica}</p>}
            {erro && (
                <p className="text-terra flex items-center gap-1.5 text-sm font-medium" role="alert">
                    {erro}
                </p>
            )}
        </div>
    );
}

/** Select nativo estilizado (melhor no celular que dropdown customizado). */
export function Selecao({ className, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <select
            className={cn(
                'border-input bg-card focus-visible:ring-ring h-12 w-full appearance-none rounded-xl border-2 bg-[length:20px] bg-[right_12px_center] bg-no-repeat px-4 pr-10 text-base focus-visible:ring-2 disabled:opacity-50',
                'seta-select',
                className,
            )}
            {...p}
        >
            {children}
        </select>
    );
}

export function AreaTexto({ className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return (
        <textarea
            className={cn(
                'border-input bg-card focus-visible:ring-ring min-h-24 w-full rounded-xl border-2 px-4 py-3 text-base focus-visible:ring-2',
                className,
            )}
            {...p}
        />
    );
}

/** Botões grandes de escolha (ex.: Macho/Fêmea) – mais fácil que select no curral. */
export function Escolha<T extends string>({
    valor,
    opcoes,
    onChange,
    colunas = 2,
}: {
    valor: T | null | undefined;
    opcoes: { valor: T; rotulo: string; icone?: ReactNode; descricao?: string }[];
    onChange: (v: T) => void;
    colunas?: number;
}) {
    return (
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }} role="radiogroup">
            {opcoes.map((o) => (
                <button
                    type="button"
                    key={o.valor}
                    role="radio"
                    aria-checked={valor === o.valor}
                    onClick={() => onChange(o.valor)}
                    className={cn(
                        'flex min-h-14 min-w-0 items-center gap-2 rounded-xl border-2 px-3 py-2 text-left font-semibold transition-all sm:gap-3 sm:px-4 [&>svg]:size-6 [&>svg]:shrink-0',
                        valor === o.valor
                            ? 'border-broto bg-capim-50 text-mata ring-broto/30 dark:bg-secondary dark:text-capim ring-4'
                            : 'border-input bg-card hover:border-broto/60',
                    )}
                >
                    {o.icone}
                    <span className="min-w-0 break-words hyphens-auto" lang="pt-BR">
                        {o.rotulo}
                        {o.descricao && <span className="text-muted-foreground block text-sm font-normal">{o.descricao}</span>}
                    </span>
                </button>
            ))}
        </div>
    );
}

export function Interruptor({
    marcado,
    onChange,
    rotulo,
    descricao,
}: {
    marcado: boolean;
    onChange: (v: boolean) => void;
    rotulo: string;
    descricao?: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={marcado}
            onClick={() => onChange(!marcado)}
            className="bg-card border-input flex min-h-14 w-full items-center justify-between gap-4 rounded-xl border-2 px-4 py-2 text-left"
        >
            <span>
                <span className="font-semibold">{rotulo}</span>
                {descricao && <span className="text-muted-foreground block text-sm">{descricao}</span>}
            </span>
            <span className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', marcado ? 'bg-broto' : 'bg-input')}>
                <span className={cn('absolute top-1 size-5 rounded-full bg-white shadow transition-all', marcado ? 'left-6' : 'left-1')} />
            </span>
        </button>
    );
}
