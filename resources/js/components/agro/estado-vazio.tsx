import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { IlustracaoBoi } from './ilustracoes';

/** Estado vazio bonito: ilustração + mensagem + o que fazer. */
export function EstadoVazio({
    titulo,
    texto,
    acoes,
    ilustracao,
    className,
}: {
    titulo: string;
    texto?: string;
    acoes?: ReactNode;
    ilustracao?: ReactNode;
    className?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn('cartao flex flex-col items-center px-6 py-10 text-center', className)}
        >
            <div className="mb-4 w-56 max-w-full">{ilustracao ?? <IlustracaoBoi className="w-full" />}</div>
            <h3 className="text-xl font-bold">{titulo}</h3>
            {texto && <p className="text-muted-foreground mt-2 max-w-md">{texto}</p>}
            {acoes && <div className="mt-6 flex flex-wrap justify-center gap-3">{acoes}</div>}
        </motion.div>
    );
}
