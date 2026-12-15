import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type Simples = { current_page: number; prev_page_url: string | null; next_page_url: string | null };

/**
 * Paginação "rápida": o servidor busca só a página + 1 registro (simplePaginate),
 * sem contar a tabela inteira. Mostra Anterior / página atual / Próxima.
 */
export function Paginacao({ pagina }: { pagina: Simples }) {
    if (!pagina.prev_page_url && !pagina.next_page_url) return null;
    const botao = 'flex min-h-12 items-center gap-1 rounded-xl px-4 font-bold';
    return (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Paginação">
            {pagina.prev_page_url ? (
                <Link href={pagina.prev_page_url} preserveScroll className={cn(botao, 'bg-card shadow-suave hover:bg-capim')}>
                    <ChevronLeft className="size-5" /> Anterior
                </Link>
            ) : (
                <span className={cn(botao, 'text-muted-foreground')}>
                    <ChevronLeft className="size-5" /> Anterior
                </span>
            )}
            <span className="bg-mata grid min-h-12 min-w-12 place-items-center rounded-xl px-3 font-bold text-white" aria-current="page">
                {pagina.current_page}
            </span>
            {pagina.next_page_url ? (
                <Link href={pagina.next_page_url} preserveScroll className={cn(botao, 'bg-card shadow-suave hover:bg-capim')}>
                    Próxima <ChevronRight className="size-5" />
                </Link>
            ) : (
                <span className={cn(botao, 'text-muted-foreground')}>
                    Próxima <ChevronRight className="size-5" />
                </span>
            )}
        </nav>
    );
}
