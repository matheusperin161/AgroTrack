import { NumeroAnimado } from '@/components/agro/numero-animado';
import { data as fData, mesAno, moeda } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Receipt, Scale } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export type Financeiro = {
    inicio: string;
    fim: string;
    despesas: number;
    despesas_pagas: number;
    receitas: number;
    saldo: number;
    custo_cabeca: number | null;
    lancamentos: number;
    por_categoria: { nome: string; total: number }[];
    meses: { mes: string; despesas: number; receitas: number }[];
    a_pagar_total: number;
    vencidas: number;
    proximas: { id: number; descricao: string; valor: number; vencimento: string }[];
};

const CORES = ['#0B3D1E', '#4CAF50', '#8BC34A', '#C5A94D', '#B5734A', '#6A8D73', '#A3B18A', '#5B8C5A', '#D9A441', '#7A5C3E'];

export function PainelFinanceiro({ f, periodo, periodos }: { f: Financeiro; periodo: string; periodos: Record<string, string> }) {
    const maxCat = Math.max(1, ...f.por_categoria.map((c) => c.total));
    const curto = (n: number) =>
        Math.abs(n) >= 1000
            ? `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`
            : n.toLocaleString('pt-BR', { maximumFractionDigits: 0 });

    return (
        <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Dinheiro da fazenda</h2>
                <div className="bg-card shadow-suave flex flex-wrap gap-1 rounded-full p-1" role="tablist" aria-label="Período">
                    {Object.entries(periodos).map(([k, v]) => (
                        <button
                            key={k}
                            role="tab"
                            aria-selected={periodo === k}
                            onClick={() =>
                                router.get(
                                    route('dashboard'),
                                    { periodo: k },
                                    { preserveScroll: true, preserveState: true, only: ['financeiro', 'periodo'] },
                                )
                            }
                            className={cn(
                                'relative rounded-full px-3 py-1.5 text-sm font-semibold transition',
                                periodo === k ? 'text-white' : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {periodo === k && (
                                <motion.span
                                    layoutId="periodo-ativo"
                                    className="bg-mata absolute inset-0 rounded-full"
                                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                                />
                            )}
                            <span className="relative">{v}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <div className="bg-terra-50 dark:bg-terra/20 rounded-2xl p-5">
                    <p className="text-terra flex items-center gap-1 text-sm font-semibold">
                        <ArrowDownRight className="size-4" /> Despesas
                    </p>
                    <p className="text-mata mt-1 text-3xl font-extrabold dark:text-white">
                        <NumeroAnimado valor={f.despesas} formatar={(n) => moeda(n, 0)} />
                    </p>
                    <p className="text-muted-foreground text-sm">
                        {f.lancamentos} lançamento(s) · {moeda(f.despesas - f.despesas_pagas, 0)} a pagar
                    </p>
                </div>
                <div className="bg-capim/80 dark:bg-secondary rounded-2xl p-5">
                    <p className="text-mata dark:text-broto flex items-center gap-1 text-sm font-semibold">
                        <ArrowUpRight className="size-4" /> Receitas
                    </p>
                    <p className="text-mata mt-1 text-3xl font-extrabold dark:text-white">
                        <NumeroAnimado valor={f.receitas} formatar={(n) => moeda(n, 0)} />
                    </p>
                    <p className="text-muted-foreground text-sm">vendas de animais e outras</p>
                </div>
                <div className={cn('rounded-2xl p-5', f.saldo >= 0 ? 'bg-mata text-white' : 'bg-terra text-white')}>
                    <p className="flex items-center gap-1 text-sm font-semibold opacity-80">
                        <Scale className="size-4" /> Saldo do período
                    </p>
                    <p className="mt-1 text-3xl font-extrabold">
                        <NumeroAnimado valor={f.saldo} formatar={(n) => moeda(n, 0)} />
                    </p>
                    <p className="text-sm opacity-80">
                        {fData(f.inicio)} a {fData(f.fim)}
                    </p>
                </div>
                <div className="bg-card shadow-suave rounded-2xl p-5">
                    <p className="text-muted-foreground text-sm font-semibold">Custo por cabeça</p>
                    <p className="text-mata mt-1 text-3xl font-extrabold dark:text-white">{f.custo_cabeca !== null ? moeda(f.custo_cabeca) : '—'}</p>
                    <p className="text-muted-foreground text-sm">despesas ÷ cabeças hoje</p>
                </div>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
                <div className="cartao p-5 lg:col-span-2">
                    <h3 className="font-bold">Receitas × despesas</h3>
                    <p className="text-muted-foreground mb-3 text-sm">Últimos 6 meses</p>
                    <div className="h-60">
                        <ResponsiveContainer>
                            <BarChart
                                data={f.meses.map((m) => ({ ...m, rotulo: mesAno(m.mes + '-01') }))}
                                margin={{ left: -6, right: 4, top: 4 }}
                                barGap={4}
                            >
                                <CartesianGrid vertical={false} stroke="var(--border)" />
                                <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                                    tickFormatter={curto}
                                    width={56}
                                />
                                <Tooltip
                                    formatter={(v, n) => [moeda(Number(v)), n === 'receitas' ? 'Receitas' : 'Despesas']}
                                    cursor={{ fill: 'var(--muted)' }}
                                    contentStyle={{ borderRadius: 12, border: 'none', boxShadow: 'var(--shadow-elevada)' }}
                                />
                                <Legend formatter={(v) => (v === 'receitas' ? 'Receitas' : 'Despesas')} iconType="circle" />
                                <Bar dataKey="receitas" fill="#4CAF50" radius={[6, 6, 0, 0]} maxBarSize={28} animationDuration={900} />
                                <Bar dataKey="despesas" fill="#B5734A" radius={[6, 6, 0, 0]} maxBarSize={28} animationDuration={900} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="cartao p-5">
                    <div className="mb-3 flex items-center justify-between">
                        <h3 className="font-bold">Onde o dinheiro foi</h3>
                        <Link href={route('despesas.index')} className="text-broto-600 flex items-center text-sm font-bold">
                            Despesas <ChevronRight className="size-4" />
                        </Link>
                    </div>
                    {f.por_categoria.length === 0 ? (
                        <p className="text-muted-foreground text-sm">Nenhuma despesa no período.</p>
                    ) : (
                        <ul className="space-y-3">
                            {f.por_categoria.slice(0, 7).map((c, i) => (
                                <li key={c.nome}>
                                    <div className="flex justify-between gap-2 text-sm">
                                        <span className="truncate font-semibold">{c.nome}</span>
                                        <span className="shrink-0 font-bold">{moeda(c.total, 0)}</span>
                                    </div>
                                    <div className="bg-muted mt-1 h-2.5 overflow-hidden rounded-full">
                                        <motion.div
                                            className="h-full rounded-full"
                                            style={{ background: CORES[i % CORES.length] }}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(c.total / maxCat) * 100}%` }}
                                            transition={{ delay: 0.1 + i * 0.06, duration: 0.6 }}
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            <div className="cartao mt-4 p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-bold">
                        <Receipt className="text-broto size-5" /> Contas a pagar
                    </h3>
                    <p className="text-sm">
                        <b>{moeda(f.a_pagar_total, 0)}</b> em aberto
                        {f.vencidas > 0 && <span className="text-terra font-bold"> · {moeda(f.vencidas, 0)} vencido</span>}
                    </p>
                </div>
                {f.proximas.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Nenhuma conta em aberto. 👏</p>
                ) : (
                    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                        {f.proximas.map((c) => {
                            const vencida = c.vencimento < new Date().toISOString().slice(0, 10);
                            return (
                                <li key={c.id}>
                                    <Link
                                        href={route('despesas.index', { situacao: 'a_pagar' })}
                                        className={cn('block rounded-xl p-3', vencida ? 'bg-terra-50 dark:bg-terra/15' : 'bg-muted')}
                                    >
                                        <p className="truncate text-sm font-semibold">{c.descricao}</p>
                                        <p className="font-extrabold">{moeda(c.valor)}</p>
                                        <p className={cn('text-xs', vencida ? 'text-terra font-bold' : 'text-muted-foreground')}>
                                            {vencida ? 'venceu ' : 'vence '}
                                            {fData(c.vencimento)}
                                        </p>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </section>
    );
}
