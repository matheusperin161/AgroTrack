import { cn } from '@/lib/utils';

/** Logo AgroTrack: ícone oficial + nome. `claro` para fundos escuros. */
export function Logo({ claro = false, compacto = false, className }: { claro?: boolean; compacto?: boolean; className?: string }) {
    return (
        <div className={cn('flex items-center gap-3', className)}>
            <img src="/brand/icone.png" alt="" className="size-11 shrink-0 rounded-xl shadow-sm" width={44} height={44} />
            {!compacto && (
                <div className="leading-tight">
                    <div className={cn('text-xl font-extrabold tracking-tight', claro ? 'text-white' : 'text-mata dark:text-white')}>
                        Agro<span className="text-broto">Track</span>
                    </div>
                    <div className={cn('text-[10px] font-semibold tracking-[0.18em] uppercase', claro ? 'text-capim/80' : 'text-broto-600')}>
                        Controle total no campo
                    </div>
                </div>
            )}
        </div>
    );
}
