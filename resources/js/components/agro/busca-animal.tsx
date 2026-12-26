import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

export type AnimalBusca = { id: number; brinco: string; brinco_cidasc?: string | null; tatuagem?: string | null; nome: string | null };

const MAX = 8;

/** Ordena por: número exato, começa com o termo, contém o termo. */
function buscar(animais: AnimalBusca[], termo: string): AnimalBusca[] {
    const t = termo.trim().toLowerCase();
    if (!t) return [];
    const nota = (a: AnimalBusca) => {
        const brinco = a.brinco.toLowerCase();
        if (brinco === t) return 0;
        const outros = [a.brinco_cidasc, a.tatuagem, a.nome].map((x) => (x ?? '').toLowerCase());
        if (outros.includes(t)) return 1;
        if (brinco.startsWith(t)) return 2;
        if (brinco.includes(t)) return 3;
        return outros.some((x) => x.includes(t)) ? 4 : 9;
    };
    return animais
        .map((a) => ({ a, n: nota(a) }))
        .filter((x) => x.n < 9)
        .sort((x, y) => x.n - y.n)
        .map((x) => x.a);
}

/** Pesquisa um animal digitando o número do brinco (ou CIDASC, tatuagem, nome). */
export function BuscaAnimal({
    id,
    animais,
    onEscolher,
    mostrarTodos = false,
    vazio = 'Nenhum animal encontrado',
    rotuloAria,
}: {
    id?: string;
    animais: AnimalBusca[];
    onEscolher: (a: AnimalBusca) => void;
    /** Mostra a lista antes de digitar (bom para listas curtas, como touros). */
    mostrarTodos?: boolean;
    vazio?: string;
    rotuloAria?: string;
}) {
    const [termo, setTermo] = useState('');
    const digitou = termo.trim() !== '';
    const achados = useMemo(() => (digitou ? buscar(animais, termo) : mostrarTodos ? animais : []), [animais, termo, digitou, mostrarTodos]);
    const escolher = (a: AnimalBusca) => {
        setTermo('');
        onEscolher(a);
    };

    return (
        <div className="space-y-2">
            <div className="relative">
                <Search className="text-muted-foreground absolute top-1/2 left-4 size-5 -translate-y-1/2" aria-hidden />
                <Input
                    id={id}
                    value={termo}
                    onChange={(e) => setTermo(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key !== 'Enter') return;
                        e.preventDefault(); // Enter escolhe o animal, não envia o formulário
                        if (digitou && achados[0]) escolher(achados[0]);
                    }}
                    onBlur={() => {
                        // Digitou o brinco completo e seguiu adiante sem tocar na lista
                        const exato = animais.find((a) => a.brinco.toLowerCase() === termo.trim().toLowerCase());
                        if (exato) escolher(exato);
                    }}
                    className="pl-12"
                    placeholder="Digite o número do brinco"
                    autoComplete="off"
                    aria-label={rotuloAria}
                />
            </div>
            {achados.length > 0 && (
                <ul className="bg-card divide-y overflow-hidden rounded-xl border">
                    {achados.slice(0, MAX).map((a) => (
                        <li key={a.id}>
                            <button
                                type="button"
                                // evita que o onBlur do campo mude a lista antes do toque
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => escolher(a)}
                                className="hover:bg-muted flex min-h-12 w-full flex-wrap items-center gap-x-2 px-4 py-2 text-left"
                            >
                                <b>{a.brinco}</b>
                                <Detalhe animal={a} />
                            </button>
                        </li>
                    ))}
                    {achados.length > MAX && (
                        <li className="text-muted-foreground px-4 py-2 text-sm">Mais {achados.length - MAX}. Digite mais números para achar.</li>
                    )}
                </ul>
            )}
            {digitou && achados.length === 0 && (
                <p className="text-muted-foreground text-sm">
                    {vazio} com “{termo}”.
                </p>
            )}
        </div>
    );
}

function Detalhe({ animal: a }: { animal: AnimalBusca }) {
    const partes = [a.nome, a.tatuagem && `Tatuagem ${a.tatuagem}`, a.brinco_cidasc && `CIDASC ${a.brinco_cidasc}`].filter(Boolean);
    return partes.length ? <span className="text-muted-foreground text-sm">{partes.join(' · ')}</span> : null;
}

/** Animal já escolhido, com botão para trocar. */
export function AnimalEscolhido({ animal, onRemover, className }: { animal: AnimalBusca; onRemover: () => void; className?: string }) {
    return (
        <div className={cn('border-broto bg-capim-50 dark:bg-secondary flex min-h-12 items-center gap-2 rounded-xl border-2 pl-4', className)}>
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 py-1">
                <b>{animal.brinco}</b>
                <Detalhe animal={animal} />
            </span>
            <button
                type="button"
                onClick={onRemover}
                className="grid size-11 shrink-0 place-items-center rounded-xl"
                aria-label={`Tirar ${animal.brinco}`}
            >
                <X className="size-5" />
            </button>
        </div>
    );
}
