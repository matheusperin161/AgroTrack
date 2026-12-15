import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Camera } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/**
 * Leitor de QR code / código de barras pela câmera do celular.
 * A biblioteca é carregada só quando o leitor é aberto (carregamento preguiçoso).
 */
export function LeitorCodigo({ aberto, onFechar, onLeitura }: { aberto: boolean; onFechar: () => void; onLeitura: (codigo: string) => void }) {
    const [erro, setErro] = useState<string | null>(null);
    const leitorRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

    useEffect(() => {
        if (!aberto) return;
        let cancelado = false;
        setErro(null);
        (async () => {
            try {
                const { Html5Qrcode } = await import('html5-qrcode');
                await new Promise((r) => setTimeout(r, 50));
                if (cancelado) return;
                const leitor = new Html5Qrcode('leitor-codigo-video');
                leitorRef.current = leitor as never;
                await leitor.start(
                    { facingMode: 'environment' },
                    { fps: 10, qrbox: { width: 260, height: 160 } },
                    (texto) => {
                        if (navigator.vibrate) navigator.vibrate(80);
                        onLeitura(texto.trim());
                        onFechar();
                    },
                    () => {},
                );
            } catch {
                setErro('Não foi possível abrir a câmera. Verifique se o navegador tem permissão para usar a câmera.');
            }
        })();
        return () => {
            cancelado = true;
            const l = leitorRef.current;
            leitorRef.current = null;
            l?.stop().then(() => l.clear()).catch(() => {});
        };
    }, [aberto, onFechar, onLeitura]);

    return (
        <Dialog open={aberto} onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="rounded-2xl sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <Camera className="text-broto" /> Ler brinco pela câmera
                    </DialogTitle>
                    <DialogDescription>Aponte a câmera para o QR code ou código de barras do brinco.</DialogDescription>
                </DialogHeader>
                <div id="leitor-codigo-video" className="bg-mata aspect-[4/3] w-full overflow-hidden rounded-xl" />
                {erro && <p className="text-terra text-sm font-medium">{erro}</p>}
                <Button variant="outline" onClick={onFechar}>
                    Cancelar
                </Button>
            </DialogContent>
        </Dialog>
    );
}
