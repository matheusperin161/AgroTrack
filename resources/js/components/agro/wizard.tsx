import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

/** Indicador de etapas do formulário (wizard). */
export function Etapas({ etapas, atual, onIr }: { etapas: string[]; atual: number; onIr?: (i: number) => void }) {
    return (
        <ol className="mb-6 flex items-center gap-2" aria-label="Etapas">
            {etapas.map((e, i) => (
                <li key={e} className="flex flex-1 items-center gap-2">
                    <button
                        type="button"
                        disabled={!onIr || i > atual}
                        onClick={() => onIr?.(i)}
                        className={cn(
                            'flex min-h-12 items-center gap-2 rounded-xl text-left font-semibold',
                            i <= atual ? 'text-mata dark:text-capim' : 'text-muted-foreground',
                        )}
                        aria-current={i === atual ? 'step' : undefined}
                    >
                        <span
                            className={cn(
                                'grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold transition-colors',
                                i < atual ? 'bg-broto text-white' : i === atual ? 'bg-mata dark:bg-capim dark:text-mata text-white' : 'bg-muted',
                            )}
                        >
                            {i < atual ? <Check className="size-5" /> : i + 1}
                        </span>
                        <span className={cn('hidden sm:inline', i !== atual && 'hidden md:inline')}>{e}</span>
                    </button>
                    {i < etapas.length - 1 && <span className={cn('h-1 flex-1 rounded-full', i < atual ? 'bg-broto' : 'bg-muted')} />}
                </li>
            ))}
        </ol>
    );
}
