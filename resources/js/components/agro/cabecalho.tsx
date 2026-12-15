import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

export function Cabecalho({
    titulo,
    subtitulo,
    voltar,
    acoes,
    icone,
}: {
    titulo: ReactNode;
    subtitulo?: ReactNode;
    voltar?: string;
    acoes?: ReactNode;
    icone?: ReactNode;
}) {
    return (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-start gap-3">
                {voltar && (
                    <Link
                        href={voltar}
                        className="bg-card text-mata hover:bg-capim/60 shadow-suave dark:text-capim mt-0.5 grid size-12 shrink-0 place-items-center rounded-xl"
                        aria-label="Voltar"
                    >
                        <ArrowLeft className="size-5" />
                    </Link>
                )}
                {icone && (
                    <div className="bg-capim text-mata dark:bg-secondary dark:text-capim mt-0.5 hidden size-12 shrink-0 place-items-center rounded-xl sm:grid">
                        {icone}
                    </div>
                )}
                <div>
                    <h1 className="text-2xl font-extrabold sm:text-3xl">{titulo}</h1>
                    {subtitulo && <p className="text-muted-foreground mt-1">{subtitulo}</p>}
                </div>
            </div>
            {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
        </div>
    );
}
