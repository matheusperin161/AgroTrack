import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';

/** Confirmação clara antes de excluir/ações sensíveis. */
export function Confirmar({
    aberto,
    onFechar,
    onConfirmar,
    titulo,
    texto,
    rotuloConfirmar = 'Sim, excluir',
    perigo = true,
    carregando,
    children,
}: {
    aberto: boolean;
    onFechar: () => void;
    onConfirmar: () => void;
    titulo: string;
    texto?: ReactNode;
    rotuloConfirmar?: string;
    perigo?: boolean;
    carregando?: boolean;
    children?: ReactNode;
}) {
    return (
        <Dialog open={aberto} onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="rounded-2xl sm:max-w-md">
                <DialogHeader>
                    <div className={`mb-2 grid size-14 place-items-center rounded-2xl ${perigo ? 'bg-terra-50 text-terra' : 'bg-sol-50 text-sol'}`}>
                        <AlertTriangle className="size-7" />
                    </div>
                    <DialogTitle className="text-xl">{titulo}</DialogTitle>
                    {texto && <DialogDescription className="text-base">{texto}</DialogDescription>}
                </DialogHeader>
                {children}
                <DialogFooter className="gap-2 sm:gap-2">
                    <Button variant="outline" onClick={onFechar}>
                        Cancelar
                    </Button>
                    <Button onClick={onConfirmar} disabled={carregando} className={perigo ? 'bg-terra hover:bg-terra/90 text-white' : ''}>
                        {rotuloConfirmar}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
