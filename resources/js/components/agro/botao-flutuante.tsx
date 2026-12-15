import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { HandCoins, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { IconeBalanca, IconeBoi, IconeSeringa } from './icones';

/** Botão "+" flutuante com as ações mais comuns. */
export function BotaoFlutuante() {
    const [aberto, setAberto] = useState(false);
    useEffect(() => {
        const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, []);

    const acoes = [
        { rotulo: 'Novo animal', href: route('animais.create'), icone: <IconeBoi size={26} /> },
        { rotulo: 'Pesagem', href: route('pesagens.rapida'), icone: <IconeBalanca size={26} /> },
        { rotulo: 'Vacina / remédio', href: route('sanidade.create', { tipo: 'aplicacao' }), icone: <IconeSeringa size={26} /> },
        { rotulo: 'Venda', href: route('vendas.create'), icone: <HandCoins className="size-6" /> },
    ];

    return (
        <>
            <AnimatePresence>
                {aberto && (
                    <motion.div
                        className="bg-mata/30 fixed inset-0 z-40 backdrop-blur-[2px]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setAberto(false)}
                    />
                )}
            </AnimatePresence>
            <div className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-50 flex flex-col items-end gap-3 lg:right-8 lg:bottom-8">
                <AnimatePresence>
                    {aberto &&
                        acoes.map((a, i) => (
                            <motion.div
                                key={a.rotulo}
                                initial={{ opacity: 0, y: 16, scale: 0.9 }}
                                animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: (acoes.length - i) * 0.04 } }}
                                exit={{ opacity: 0, y: 10, scale: 0.9 }}
                            >
                                <Link
                                    href={a.href}
                                    onClick={() => setAberto(false)}
                                    className="bg-card text-mata shadow-elevada dark:text-capim flex items-center gap-3 rounded-2xl py-2 pr-5 pl-2 text-base font-bold"
                                >
                                    <span className="bg-capim dark:bg-secondary grid size-12 place-items-center rounded-xl">{a.icone}</span>
                                    {a.rotulo}
                                </Link>
                            </motion.div>
                        ))}
                </AnimatePresence>
                <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setAberto((v) => !v)}
                    className={cn(
                        'bg-broto shadow-elevada grid size-16 place-items-center rounded-2xl text-white transition-colors',
                        aberto && 'bg-mata',
                    )}
                    aria-label={aberto ? 'Fechar ações rápidas' : 'Ações rápidas'}
                    aria-expanded={aberto}
                >
                    <motion.span animate={{ rotate: aberto ? 45 : 0 }}>
                        <Plus className="size-8" strokeWidth={2.6} />
                    </motion.span>
                </motion.button>
            </div>
        </>
    );
}
