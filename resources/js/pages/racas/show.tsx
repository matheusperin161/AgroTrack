import { Sequencia } from '@/components/agro/animacoes';
import { Bovino3D } from '@/components/agro/bovino3d';
import { Indicador, Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { kg } from '@/lib/formato';
import type { Raca } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { useState } from 'react';

const PORTE: Record<string, string> = { pequeno: 'Pequeno', medio: 'Médio', grande: 'Grande' };

export default function RacaShow({ raca: r, animais, editavel }: { raca: Raca; animais: number; editavel: boolean }) {
    const [sexo, setSexo] = useState<'M' | 'F'>('M');
    return (
        <AppLayout largura="larga">
            <Head title={r.nome} />
            <div className="mb-5 flex items-center gap-3">
                <Link href={route('racas.index')} className="bg-card shadow-suave grid size-12 place-items-center rounded-xl" aria-label="Voltar">
                    <ArrowLeft className="size-5" />
                </Link>
                <div className="flex-1">
                    <h1 className="text-3xl font-extrabold">{r.nome}</h1>
                    <p className="text-muted-foreground">{r.origem}</p>
                </div>
                {editavel && (
                    <Button asChild variant="outline">
                        <Link href={route('racas.edit', r.id)}>
                            <Pencil /> Editar
                        </Link>
                    </Button>
                )}
            </div>
            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                <div className="cartao relative overflow-hidden">
                    <Bovino3D
                        raca={r}
                        sexo={sexo}
                        cenario="pasto"
                        className="to-capim-50 dark:to-card h-[360px] bg-gradient-to-b from-[#dcebc6] sm:h-[480px] dark:from-[#123620]"
                    />
                    <div className="bg-card/90 shadow-suave absolute top-3 right-3 flex rounded-xl p-1 backdrop-blur">
                        {(['M', 'F'] as const).map((s) => (
                            <button
                                key={s}
                                onClick={() => setSexo(s)}
                                className={`min-h-10 rounded-lg px-4 font-bold ${sexo === s ? 'bg-mata text-white' : ''}`}
                            >
                                {s === 'M' ? 'Macho' : 'Fêmea'}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                        {r.aptidao && <Selo tom="verde">{r.aptidao}</Selo>}
                        {r.porte && <Selo>Porte {PORTE[r.porte]?.toLowerCase()}</Selo>}
                        {r.tem_cupim && <Selo>Com cupim</Selo>}
                        <Selo>{r.tem_chifres ? 'Com chifres' : 'Mocha (sem chifres)'}</Selo>
                    </div>
                    <Sequencia className="grid grid-cols-2 gap-3">
                        <Indicador tom="mata" rotulo="Macho adulto" valor={kg(r.peso_macho_kg, 0)} detalhe="peso médio" />
                        <Indicador tom="capim" rotulo="Fêmea adulta" valor={kg(r.peso_femea_kg, 0)} detalhe="peso médio" />
                    </Sequencia>
                    {r.caracteristicas && (
                        <div className="cartao p-5">
                            <h2 className="mb-2 text-lg font-bold">Características</h2>
                            <p className="leading-relaxed">{r.caracteristicas}</p>
                        </div>
                    )}
                    <dl className="cartao grid gap-3 p-5">
                        {r.clima && (
                            <div>
                                <dt className="text-muted-foreground text-sm font-semibold">Clima indicado</dt>
                                <dd className="font-bold">{r.clima}</dd>
                            </div>
                        )}
                        {r.is_cruzamento && (
                            <div>
                                <dt className="text-muted-foreground text-sm font-semibold">Cruzamento</dt>
                                <dd className="font-bold">
                                    {r.raca_mae?.nome} (mãe) × {r.raca_pai?.nome} (pai)
                                </dd>
                            </div>
                        )}
                        <div>
                            <dt className="text-muted-foreground text-sm font-semibold">No seu rebanho</dt>
                            <dd className="font-bold">
                                {animais} {animais === 1 ? 'animal ativo' : 'animais ativos'}{' '}
                                {animais > 0 && (
                                    <Link className="text-broto-600 ml-2 underline" href={route('animais.index', { raca_id: r.id })}>
                                        ver
                                    </Link>
                                )}
                            </dd>
                        </div>
                    </dl>
                    <p className="text-muted-foreground text-sm">
                        Modelo 3D ilustrativo, com cor, cupim, chifres e porte da raça. Modelos realistas podem ser adicionados em{' '}
                        <code>public/models/racas/{r.slug}.glb</code>.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
