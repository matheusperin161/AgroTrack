import { Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Selecao } from '@/components/agro/campo';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconeBalanca } from '@/components/agro/icones';
import { Indicador } from '@/components/agro/indicador';
import { NumeroAnimado } from '@/components/agro/numero-animado';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data, gmd, kg, mesAno, numero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type R = { animal_id: number; brinco: string; nome: string | null; peso_atual: number; gmd: number; arrobas: number; projecao: string | null };
type Props = {
    melhores: R[];
    piores: R[];
    recentes: { id: number; data: string; peso_kg: number; brinco: string; nome: string | null; animal_id: number }[];
    evolucao: { mes: string; peso_medio: string }[];
    resumo: { gmd_medio: number | null; animais_pesados: number; prontos_abate: number; meta: number };
    lotes: { id: number; nome: string }[];
    loteId: number | null;
};

export default function PesagensIndex({ melhores, piores, recentes, evolucao, resumo, lotes, loteId }: Props) {
    return (
        <AppLayout>
            <Head title="Pesagens" />
            <Cabecalho
                titulo="Pesagens e desempenho"
                icone={<IconeBalanca />}
                acoes={
                    <Button asChild size="lg">
                        <Link href={route('pesagens.rapida')}>
                            <IconeBalanca /> Pesar no curral
                        </Link>
                    </Button>
                }
            />
            {resumo.animais_pesados === 0 && recentes.length === 0 ? (
                <EstadoVazio
                    titulo="Nenhuma pesagem ainda"
                    texto="Use a pesagem rápida no curral: digite o brinco, o peso e pronto."
                    acoes={
                        <Button asChild size="lg">
                            <Link href={route('pesagens.rapida')}>Começar a pesar</Link>
                        </Button>
                    }
                />
            ) : (
                <>
                    <div className="mb-4 flex justify-end">
                        <Selecao
                            className="sm:w-64"
                            value={loteId ?? ''}
                            onChange={(e) =>
                                router.get(route('pesagens.index'), e.target.value ? { lote_id: e.target.value } : {}, { preserveScroll: true })
                            }
                            aria-label="Filtrar por lote"
                        >
                            <option value="">Todo o rebanho</option>
                            {lotes.map((l) => (
                                <option key={l.id} value={l.id}>
                                    {l.nome}
                                </option>
                            ))}
                        </Selecao>
                    </div>
                    <Sequencia className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                        <Indicador
                            tom="mata"
                            rotulo="GMD médio"
                            valor={
                                resumo.gmd_medio !== null ? (
                                    <>
                                        <NumeroAnimado valor={resumo.gmd_medio} formatar={(n) => numero(n, 3, 3)} />{' '}
                                        <span className="text-lg">kg/dia</span>
                                    </>
                                ) : (
                                    '—'
                                )
                            }
                            detalhe="entre as duas últimas pesagens"
                        />
                        <Indicador
                            rotulo="Animais com GMD"
                            valor={<NumeroAnimado valor={resumo.animais_pesados} />}
                            detalhe="pesados ao menos 2 vezes"
                        />
                        <Indicador
                            tom="capim"
                            rotulo="Prontos para abate"
                            valor={<NumeroAnimado valor={resumo.prontos_abate} />}
                            detalhe={`com ${numero(resumo.meta)} kg ou mais`}
                            className="col-span-2 lg:col-span-1"
                        />
                    </Sequencia>
                    <div className="mt-6 grid gap-6 lg:grid-cols-2">
                        <Ranking titulo="Melhor desempenho" icone={<TrendingUp className="text-broto" />} lista={melhores} bom />
                        <Ranking titulo="Precisa de atenção" icone={<TrendingDown className="text-terra" />} lista={piores} />
                    </div>
                    <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
                        <section className="cartao p-5">
                            <h2 className="mb-4 text-xl font-bold">Peso médio do rebanho</h2>
                            <div className="h-64">
                                <ResponsiveContainer>
                                    <AreaChart
                                        data={evolucao.map((e) => ({ mes: mesAno(e.mes), peso: Number(e.peso_medio) }))}
                                        margin={{ left: -12, right: 8 }}
                                    >
                                        <defs>
                                            <linearGradient id="gP" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#4CAF50" stopOpacity={0.4} />
                                                <stop offset="100%" stopColor="#4CAF50" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid vertical={false} stroke="var(--border)" />
                                        <XAxis
                                            dataKey="mes"
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{ fill: 'var(--muted-foreground)', fontSize: 13 }}
                                        />
                                        <YAxis
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{ fill: 'var(--muted-foreground)', fontSize: 13 }}
                                            domain={['dataMin - 20', 'dataMax + 20']}
                                            tickFormatter={(v) => numero(v)}
                                        />
                                        <Tooltip
                                            formatter={(v) => [kg(Number(v)), 'Peso médio']}
                                            contentStyle={{ borderRadius: 12, border: 'none' }}
                                        />
                                        <Area type="monotone" dataKey="peso" stroke="#0B3D1E" strokeWidth={3} fill="url(#gP)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </section>
                        <section className="cartao p-5">
                            <h2 className="mb-3 text-xl font-bold">Últimas pesagens</h2>
                            <ul className="divide-y">
                                {recentes.map((p) => (
                                    <li key={p.id}>
                                        <Link
                                            href={route('animais.show', { animal: p.animal_id, aba: 'pesagens' })}
                                            className="flex min-h-12 items-center gap-3 py-2"
                                        >
                                            <span className="bg-muted grid h-10 min-w-14 place-items-center rounded-lg px-2 font-bold">
                                                {p.brinco}
                                            </span>
                                            <span className="flex-1 font-bold">{kg(p.peso_kg)}</span>
                                            <span className="text-muted-foreground text-sm">{data(p.data)}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </div>
                </>
            )}
        </AppLayout>
    );
}

function Ranking({ titulo, icone, lista, bom = false }: { titulo: string; icone: React.ReactNode; lista: R[]; bom?: boolean }) {
    const max = Math.max(...lista.map((l) => Math.abs(l.gmd)), 0.01);
    return (
        <section className="cartao p-5">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                {icone} {titulo}
            </h2>
            <ol className="space-y-2">
                {lista.map((r, i) => (
                    <li key={r.animal_id}>
                        <Link href={route('animais.show', r.animal_id)} className="hover:bg-muted flex items-center gap-3 rounded-xl p-2">
                            <span className="text-muted-foreground w-5 text-right font-bold">{i + 1}</span>
                            <span
                                className={cn(
                                    'grid h-10 min-w-14 place-items-center rounded-lg px-2 font-bold',
                                    bom ? 'bg-capim text-mata' : 'bg-terra-50 text-terra',
                                )}
                            >
                                {r.brinco}
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="flex justify-between text-sm">
                                    <span className="font-semibold">{kg(r.peso_atual, 0)}</span>
                                    <span className={cn('font-bold', bom ? 'text-broto-600' : 'text-terra')}>{gmd(r.gmd)}</span>
                                </div>
                                <div className="bg-muted mt-1 h-2.5 overflow-hidden rounded-full">
                                    <div
                                        className={cn('h-full rounded-full transition-all duration-700', bom ? 'bg-broto' : 'bg-terra')}
                                        style={{ width: `${Math.max(4, (Math.abs(r.gmd) / max) * 100)}%` }}
                                    />
                                </div>
                                {bom && r.projecao && <div className="text-muted-foreground mt-0.5 text-xs">Abate previsto: {data(r.projecao)}</div>}
                            </div>
                        </Link>
                    </li>
                ))}
            </ol>
        </section>
    );
}
