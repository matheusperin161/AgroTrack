import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';

export function Paginacao({ links }: { links: { url: string | null; label: string; active: boolean }[] }) {
    if (links.length <= 3) return null;
    const rotulo = (l: string) => l.replace('&laquo; Anterior', '‹').replace('Próximo &raquo;', '›').replace('&laquo; Previous', '‹').replace('Next &raquo;', '›').replace(/&laquo;|&raquo;/g, '');
    return (
        <nav className="mt-6 flex flex-wrap justify-center gap-1.5" aria-label="Paginação">
            {links.map((l, i) =>
                l.url ? (
                    <Link key={i} href={l.url} preserveScroll className={cn('grid min-h-12 min-w-12 place-items-center rounded-xl px-3 font-bold', l.active ? 'bg-mata text-white' : 'bg-card shadow-suave hover:bg-capim')}>
                        {rotulo(l.label)}
                    </Link>
                ) : (
                    <span key={i} className="text-muted-foreground grid min-h-12 min-w-12 place-items-center px-3">{rotulo(l.label)}</span>
                ),
            )}
        </nav>
    );
}
