import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Bovino3D } from '@/components/agro/bovino3d';
import { Cabecalho } from '@/components/agro/cabecalho';
import { IconeDna } from '@/components/agro/icones';
import { Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { kg } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Raca } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';

const GRUPOS: Record<string, string> = { zebuino: 'Zebuína', taurino: 'Taurina', sintetico: 'Sintética', adaptado: 'Adaptada' };

export default function RacasIndex({ racas }: { racas: Raca[] }) {
    const [busca, setBusca] = useState('');
    const [grupo, setGrupo] = useState('');
    const lista = racas.filter(
        (r) =>
            (!busca || r.nome.toLowerCase().includes(busca.toLowerCase())) &&
            (!grupo || r.grupo === grupo || (grupo === 'cruzamento' && r.is_cruzamento)),
    );

    return (
        <AppLayout largura="larga">
            <Head title="Raças" />
            <Cabecalho
                titulo="Raças"
                icone={<IconeDna />}
                subtitulo="As principais raças de corte já vêm cadastradas. Toque para ver a ficha e o modelo 3D."
                acoes={
                    <Button asChild>
                        <Link href={route('racas.create')}>
                            <Plus /> Nova raça ou cruzamento
                        </Link>
                    </Button>
                }
            />
            <div className="mb-5 flex flex-col gap-3 sm:flex-row">
                <div className="bg-card shadow-suave flex h-12 flex-1 items-center gap-2 rounded-xl px-4 sm:max-w-sm">
                    <Search className="text-muted-foreground size-5" />
                    <input
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Buscar raça"
                        className="h-full flex-1 bg-transparent outline-none"
                        aria-label="Buscar raça"
                    />
                </div>
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    {[['', 'Todas'], ...Object.entries(GRUPOS), ['cruzamento', 'Cruzamentos']].map(([k, v]) => (
                        <button
                            key={k}
                            onClick={() => setGrupo(k)}
                            className={cn(
                                'min-h-11 shrink-0 rounded-full px-4 font-semibold',
                                grupo === k ? 'bg-mata text-white' : 'bg-card shadow-suave',
                            )}
                        >
                            {v}
                        </button>
                    ))}
                </div>
            </div>
            <Sequencia className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" atraso={0.03}>
                {lista.map((r) => (
                    <ItemSequencia key={r.id} whileHover={{ y: -4 }}>
                        <Link href={route('racas.show', r.id)} className="cartao group block overflow-hidden">
                            <div className="from-capim/70 to-capim-50 dark:from-secondary dark:to-card relative h-40 bg-gradient-to-b">
                                <Bovino3D raca={r} estatico interativo={false} className="h-full" />
                                <div className="absolute top-3 left-3 flex gap-1.5">
                                    {r.grupo && <Selo tom="escuro">{GRUPOS[r.grupo]}</Selo>}
                                    {r.is_cruzamento && <Selo tom="aviso">Cruzamento</Selo>}
                                </div>
                                {!!r.animais_count && (
                                    <span className="bg-broto absolute top-3 right-3 rounded-full px-2.5 py-1 text-xs font-bold text-white">
                                        {r.animais_count} no rebanho
                                    </span>
                                )}
                            </div>
                            <div className="p-4">
                                <h3 className="text-lg font-extrabold">{r.nome}</h3>
                                <p className="text-muted-foreground line-clamp-1 text-sm">{r.origem}</p>
                                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                                    <div className="bg-muted rounded-lg px-3 py-2">
                                        <div className="text-muted-foreground text-xs font-semibold">Macho adulto</div>
                                        <div className="font-bold">{kg(r.peso_macho_kg, 0)}</div>
                                    </div>
                                    <div className="bg-muted rounded-lg px-3 py-2">
                                        <div className="text-muted-foreground text-xs font-semibold">Fêmea adulta</div>
                                        <div className="font-bold">{kg(r.peso_femea_kg, 0)}</div>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    </ItemSequencia>
                ))}
            </Sequencia>
        </AppLayout>
    );
}
