import { cn } from '@/lib/utils';
import * as Tabs from '@radix-ui/react-tabs';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function Abas({
    abas,
    valor,
    onChange,
    children,
    id = 'abas',
}: {
    abas: { valor: string; rotulo: string; icone?: ReactNode; selo?: number }[];
    valor: string;
    onChange: (v: string) => void;
    children: ReactNode;
    id?: string;
}) {
    return (
        <Tabs.Root value={valor} onValueChange={onChange}>
            <Tabs.List className="bg-card shadow-suave -mx-4 mb-5 flex gap-1 overflow-x-auto p-1.5 sm:mx-0 sm:rounded-2xl" aria-label="Seções">
                {abas.map((a) => (
                    <Tabs.Trigger
                        key={a.valor}
                        value={a.valor}
                        className={cn(
                            'relative flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-4 font-semibold transition-colors',
                            valor === a.valor ? 'text-white' : 'text-muted-foreground hover:text-mata',
                        )}
                    >
                        {valor === a.valor && (
                            <motion.span
                                layoutId={`${id}-ativa`}
                                className="bg-mata dark:bg-broto absolute inset-0 rounded-xl"
                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            />
                        )}
                        <span className="relative flex items-center gap-2 [&_svg]:size-5">
                            {a.icone}
                            {a.rotulo}
                        </span>
                        {!!a.selo && <span className="bg-terra relative rounded-full px-1.5 text-xs text-white">{a.selo}</span>}
                    </Tabs.Trigger>
                ))}
            </Tabs.List>
            {children}
        </Tabs.Root>
    );
}

export const Aba = Tabs.Content;
