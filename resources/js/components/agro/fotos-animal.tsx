import { Confirmar } from '@/components/agro/confirmar';
import { comprimirFotos } from '@/lib/imagem';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { useState } from 'react';

type Foto = { id: number; url: string };

/** Fotos na ficha do animal: tirar com a câmera ou escolher da galeria, ver em tela cheia e remover. */
export function FotosAnimal({
    animalId,
    brinco,
    fotos,
    podeEditar = true,
}: {
    animalId: number;
    brinco: string;
    fotos: Foto[];
    podeEditar?: boolean;
}) {
    const [enviando, setEnviando] = useState(false);
    const [aberta, setAberta] = useState<Foto | null>(null);
    const [remover, setRemover] = useState<Foto | null>(null);
    const [erro, setErro] = useState<string | null>(null);

    const enviar = async (lista: FileList | null) => {
        if (!lista?.length) return;
        setEnviando(true);
        setErro(null);
        const arquivos = await comprimirFotos(lista);
        router.post(
            route('animais.fotos.store', animalId),
            { fotos: arquivos },
            {
                forceFormData: true,
                preserveScroll: true,
                onError: (e) => setErro(Object.values(e)[0] ?? 'Não foi possível enviar a foto.'),
                onFinish: () => setEnviando(false),
            },
        );
    };

    const botao = 'flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold transition';
    return (
        <div className="space-y-3 p-3">
            {fotos.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                    {fotos.map((ft) => (
                        <button
                            key={ft.id}
                            type="button"
                            onClick={() => setAberta(ft)}
                            className="shrink-0 overflow-hidden rounded-xl focus-visible:ring-2"
                            aria-label="Ver foto"
                        >
                            <img
                                src={ft.url}
                                alt={`Foto do animal ${brinco}`}
                                loading="lazy"
                                className="size-24 object-cover transition hover:scale-105"
                            />
                        </button>
                    ))}
                </div>
            )}
            {podeEditar && (
                <div className="flex gap-2">
                    <label className={cn(botao, 'bg-broto hover:bg-broto/90 text-white', enviando && 'pointer-events-none opacity-60')}>
                        {enviando ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />}{' '}
                        {enviando ? 'Enviando…' : 'Tirar foto'}
                        <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="sr-only"
                            onChange={(e) => {
                                enviar(e.target.files);
                                e.target.value = '';
                            }}
                        />
                    </label>
                    <label className={cn(botao, 'bg-muted hover:bg-capim', enviando && 'pointer-events-none opacity-60')}>
                        <ImagePlus className="size-5" /> Da galeria
                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="sr-only"
                            onChange={(e) => {
                                enviar(e.target.files);
                                e.target.value = '';
                            }}
                        />
                    </label>
                </div>
            )}
            {erro && <p className="text-terra text-sm font-semibold">{erro}</p>}

            <AnimatePresence>
                {aberta && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[70] grid place-items-center bg-black/85 p-4"
                        onClick={() => setAberta(null)}
                        role="dialog"
                        aria-label="Foto do animal"
                    >
                        <motion.img
                            initial={{ scale: 0.92 }}
                            animate={{ scale: 1 }}
                            src={aberta.url}
                            alt={`Foto do animal ${brinco}`}
                            className="max-h-[85dvh] max-w-full rounded-2xl object-contain"
                            onClick={(e) => e.stopPropagation()}
                        />
                        <div className="absolute top-4 right-4 flex gap-2">
                            {podeEditar && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setRemover(aberta);
                                    }}
                                    className="bg-terra grid size-12 place-items-center rounded-xl text-white"
                                    aria-label="Remover foto"
                                >
                                    <Trash2 />
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setAberta(null)}
                                className="grid size-12 place-items-center rounded-xl bg-white/15 text-white"
                                aria-label="Fechar"
                            >
                                <X />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            <Confirmar
                aberto={!!remover}
                onFechar={() => setRemover(null)}
                titulo="Remover esta foto?"
                texto="A foto será apagada."
                rotuloConfirmar="Sim, remover"
                onConfirmar={() =>
                    remover &&
                    router.delete(route('animais.fotos.destroy', remover.id), {
                        preserveScroll: true,
                        onSuccess: () => {
                            setRemover(null);
                            setAberta(null);
                        },
                    })
                }
            />
        </div>
    );
}
