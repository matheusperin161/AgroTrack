import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LeitorCodigo } from './leitor-codigo';

type Resultado = {
    id: number;
    brinco: string;
    brinco_cidasc: string | null;
    tatuagem: string | null;
    nome: string | null;
    sexo: string;
    categoria: string | null;
    raca: string | null;
    status: string;
};

/** Busca pelo número do brinco, sempre visível no topo. Aceita digitação e câmera. */
export function BuscaGlobal({ className }: { className?: string }) {
    const [termo, setTermo] = useState('');
    const [resultados, setResultados] = useState<Resultado[]>([]);
    const [aberto, setAberto] = useState(false);
    const [camera, setCamera] = useState(false);
    const [ativo, setAtivo] = useState(0);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!termo.trim()) {
            setResultados([]);
            return;
        }
        const ctrl = new AbortController();
        const t = setTimeout(() => {
            fetch(route('busca', { q: termo }), { headers: { Accept: 'application/json' }, signal: ctrl.signal })
                .then((r) => r.json())
                .then((d) => {
                    setResultados(d);
                    setAtivo(0);
                })
                .catch(() => {});
        }, 180);
        return () => {
            clearTimeout(t);
            ctrl.abort();
        };
    }, [termo]);

    useEffect(() => {
        const fora = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setAberto(false);
        document.addEventListener('mousedown', fora);
        return () => document.removeEventListener('mousedown', fora);
    }, []);

    const ir = (r?: Resultado) => {
        setAberto(false);
        if (r) router.visit(route('animais.show', r.id));
        else if (termo.trim()) router.visit(route('busca', { q: termo.trim(), ir: 1 }));
        setTermo('');
    };

    const lido = useCallback((codigo: string) => router.visit(route('busca', { q: codigo, ir: 1 })), []);
    const fechar = useCallback(() => setCamera(false), []);

    return (
        <div ref={ref} className={cn('relative min-w-0', className)}>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    ir(resultados[ativo]);
                }}
                className="bg-card shadow-suave focus-within:ring-broto/40 flex h-12 items-center gap-2 rounded-xl pr-1 pl-4 ring-0 focus-within:ring-3"
                role="search"
            >
                <Search className="text-muted-foreground size-5 shrink-0" aria-hidden />
                <input
                    value={termo}
                    onChange={(e) => {
                        setTermo(e.target.value);
                        setAberto(true);
                    }}
                    onFocus={() => setAberto(true)}
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowDown') setAtivo((a) => Math.min(a + 1, resultados.length - 1));
                        if (e.key === 'ArrowUp') setAtivo((a) => Math.max(a - 1, 0));
                        if (e.key === 'Escape') setAberto(false);
                    }}
                    inputMode="search"
                    placeholder="Buscar brinco…"
                    aria-label="Buscar animal pelo número do brinco"
                    className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-base outline-none"
                />
                <button
                    type="button"
                    onClick={() => setCamera(true)}
                    className="bg-capim text-mata hover:bg-broto dark:bg-secondary dark:text-capim grid size-10 shrink-0 place-items-center rounded-lg transition-colors hover:text-white"
                    aria-label="Ler brinco com a câmera"
                    title="Ler com a câmera"
                >
                    <Camera className="size-5" />
                </button>
            </form>
            <AnimatePresence>
                {aberto && termo.trim() && (
                    <motion.ul
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="bg-popover shadow-elevada absolute inset-x-0 top-14 z-50 overflow-hidden rounded-2xl p-1.5"
                        role="listbox"
                    >
                        {resultados.length === 0 && (
                            <li className="text-muted-foreground px-4 py-3">Nenhum animal com “{termo}”. Pressione Enter para buscar no rebanho.</li>
                        )}
                        {resultados.map((r, i) => (
                            <li key={r.id} role="option" aria-selected={i === ativo}>
                                <button
                                    type="button"
                                    onMouseEnter={() => setAtivo(i)}
                                    onClick={() => ir(r)}
                                    className={cn(
                                        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left',
                                        i === ativo && 'bg-capim/60 dark:bg-secondary',
                                    )}
                                >
                                    <span className="bg-mata grid h-10 min-w-14 place-items-center rounded-lg px-2 font-bold text-white">
                                        {r.brinco}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-semibold">{r.nome || r.categoria || 'Animal'}</span>
                                        <span className="text-muted-foreground block truncate text-sm">
                                            {[
                                                r.sexo === 'M' ? 'Macho' : 'Fêmea',
                                                r.categoria,
                                                r.raca,
                                                r.brinco_cidasc ? `CIDASC ${r.brinco_cidasc}` : null,
                                                r.tatuagem ? `Tatuagem ${r.tatuagem}` : null,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                            {r.status !== 'ativo' && ` · ${r.status}`}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </motion.ul>
                )}
            </AnimatePresence>
            <LeitorCodigo aberto={camera} onFechar={fechar} onLeitura={lido} />
        </div>
    );
}
