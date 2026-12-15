import { cn } from '@/lib/utils';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { IlustracaoBoi } from '../ilustracoes';
import { podeUsar3D, resolverParametros, type ParametrosBovino, type RacaLike } from './parametros';

const Cena = lazy(() => import('./cena'));

type Props = {
    /** Slug da raça ("nelore") ou objeto da raça vindo do backend. */
    raca?: string | RacaLike | null;
    /** Cor ajustada do animal (sobrepõe a da raça). */
    cor?: string | null;
    sexo?: 'M' | 'F';
    interativo?: boolean;
    girar?: boolean;
    animar?: boolean;
    cenario?: 'pasto' | 'neutro';
    className?: string;
    /** Força a imagem estática (ex.: miniaturas em listas). */
    estatico?: boolean;
};

/**
 * <Bovino3D raca="nelore" />
 * Carrega o 3D só quando aparece na tela. Usa o GLB da raça se existir em
 * /models/racas/{slug}.glb; senão desenha o modelo procedural. Em aparelhos
 * fracos ou com "reduzir animações" ligado, mostra uma ilustração estática.
 */
export function Bovino3D({
    raca,
    cor,
    sexo,
    interativo = true,
    girar = false,
    animar = true,
    cenario = 'neutro',
    className,
    estatico = false,
}: Props) {
    const p: ParametrosBovino = useMemo(() => resolverParametros(raca, { cor: cor ?? undefined, sexo }), [raca, cor, sexo]);
    const ref = useRef<HTMLDivElement>(null);
    const [visivel, setVisivel] = useState(false);
    const [usar3D, setUsar3D] = useState(false);

    useEffect(() => setUsar3D(!estatico && podeUsar3D()), [estatico]);
    useEffect(() => {
        if (!usar3D || !ref.current) return;
        const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisivel(true), { rootMargin: '120px' });
        io.observe(ref.current);
        return () => io.disconnect();
    }, [usar3D]);

    const imagem = (
        <IlustracaoBoi
            cor={p.cor}
            corSecundaria={p.padrao !== 'solida' ? p.corSecundaria : null}
            cupim={p.cupim}
            chifres={p.chifres}
            className="h-full w-full object-contain p-2"
        />
    );

    return (
        <div ref={ref} className={cn('relative overflow-hidden', className)}>
            {usar3D && visivel ? (
                <Suspense fallback={<div className="absolute inset-0 grid place-items-center opacity-60">{imagem}</div>}>
                    <Cena p={p} interativo={interativo} girar={girar} cenario={cenario} animar={animar} />
                </Suspense>
            ) : (
                imagem
            )}
            {usar3D && interativo && visivel && (
                <div className="text-muted-foreground pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold backdrop-blur dark:bg-black/40">
                    Arraste para girar · pinça para zoom
                </div>
            )}
        </div>
    );
}
