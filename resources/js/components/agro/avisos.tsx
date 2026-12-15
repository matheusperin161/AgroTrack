import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast, Toaster } from 'sonner';

/** Mostra as mensagens de sucesso/erro do servidor, com botão "Desfazer" quando houver. */
export function Avisos() {
    const { flash } = usePage<SharedData>().props;

    useEffect(() => {
        if (flash?.sucesso) {
            toast.success(flash.sucesso, {
                duration: flash.desfazer ? 8000 : 4000,
                action: flash.desfazer ? { label: flash.desfazer.texto, onClick: () => router.post(flash.desfazer!.url) } : undefined,
            });
        }
        if (flash?.erro) toast.error(flash.erro);
    }, [flash]);

    return (
        <Toaster
            position="top-center"
            richColors
            closeButton
            toastOptions={{ className: '!rounded-2xl !text-base !font-semibold !shadow-elevada', style: { fontFamily: 'inherit' } }}
            offset={16}
        />
    );
}
