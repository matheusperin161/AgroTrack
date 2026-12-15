import { Sequencia } from '@/components/agro/animacoes';
import { Bovino3D } from '@/components/agro/bovino3d';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconeBalanca, IconeBoi, IconeCaixa, IconeGrafico, IconeMoeda, IconePrancheta } from '@/components/agro/icones';
import { Indicador } from '@/components/agro/indicador';
import { NumeroAnimado } from '@/components/agro/numero-animado';
import { PainelFinanceiro, type Financeiro } from '@/components/agro/painel-financeiro';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data as fData, mesAno, moeda, numero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { AlertTriangle, Baby, CalendarHeart, ChevronRight, HeartPulse, Info, Stethoscope, Syringe, Upload } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type Props = {
    indicadores: {
        cabecas: number;
        machos: number;
        femeas: number;
        peso_medio: number | null;
        gmd_medio: number | null;
        arrobas_total: number;
        valor_rebanho: number | null;
        cotacao_arroba: string | null;
        valor_estoque: number;
        vendas_mes: number;
    };
    porCategoria: { categoria: string; qtd: number }[];
    evolucao: { mes: string; peso_medio: string }[];
    pendencias: { titulo: string; data: string; qtd: number; atrasada: boolean }[];
    alertas: { id: number; tipo: string; nivel: string; titulo: string; mensagem: string; link: string | null }[];
    vazio: boolean;
    periodo: string;
    periodos: Record<string, string>;
    financeiro: Financeiro;
    reproducao: { prenhes: number; inseminadas: number; partos_30d: number; aptas: number; proximo_parto: string | null };
};

function saudacao() {
    const h = new Date().getHours();
    return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default function Dashboard({
    indicadores: i,
    porCategoria,
    evolucao,
    pendencias,
    alertas,
    vazio,
    periodo,
    periodos,
    financeiro,
    reproducao: r,
}: Props) {
    const { auth, propriedade } = usePage<SharedData>().props;
    const primeiroNome = auth.user.name.split(' ')[0];

    if (vazio) {
        return (
            <AppLayout>
                <Head title="Início" />
                <h1 className="mt-4 mb-6 text-3xl font-extrabold">
                    {saudacao()}, {primeiroNome}!
                </h1>
                <EstadoVazio
                    titulo="Nenhum animal ainda"
                    texto="Comece cadastrando o primeiro animal ou importe a planilha que você já usa. Leva poucos minutos."
                    acoes={
                        <>
                            <Button asChild size="lg">
                                <Link href={route('animais.create')}>
                                    <IconeBoi /> Cadastrar o primeiro
                                </Link>
                            </Button>
                            <Button asChild size="lg" variant="outline">
                                <Link href={route('importacao.create')}>
                                    <Upload /> Importar planilha
                                </Link>
                            </Button>
                        </>
                    }
                />
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <Head title="Início" />
            <div className="mt-2 mb-6 grid items-center gap-4 lg:grid-cols-[1fr_auto]">
                <div>
                    <p className="text-muted-foreground font-semibold">{propriedade?.nome}</p>
                    <h1 className="text-3xl font-extrabold sm:text-4xl">
                        {saudacao()}, {primeiroNome}!
                    </h1>
                </div>
            </div>

            <Sequencia className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <Indicador
                    tom="mata"
                    rotulo="Cabeças no rebanho"
                    valor={<NumeroAnimado valor={i.cabecas} />}
                    detalhe={`${numero(i.machos)} machos · ${numero(i.femeas)} fêmeas`}
                    icone={<IconeBoi />}
                    className="col-span-2 sm:col-span-1"
                />
                <Indicador
                    rotulo="Peso médio"
                    valor={
                        i.peso_medio ? (
                            <>
                                <NumeroAnimado valor={i.peso_medio} /> <span className="text-lg font-bold">kg</span>
                            </>
                        ) : (
                            '—'
                        )
                    }
                    detalhe={`${numero(i.arrobas_total, 0)} @ no rebanho`}
                    icone={<IconeBalanca />}
                />
                <Indicador
                    rotulo="GMD médio"
                    valor={
                        i.gmd_medio !== null ? (
                            <>
                                <NumeroAnimado
                                    valor={i.gmd_medio}
                                    formatar={(n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                                />{' '}
                                <span className="text-lg font-bold">kg</span>
                            </>
                        ) : (
                            '—'
                        )
                    }
                    detalhe="ganho por dia"
                    icone={<IconeGrafico />}
                />
                <Indicador
                    tom="capim"
                    rotulo="Valor estimado"
                    valor={i.valor_rebanho ? <NumeroAnimado valor={i.valor_rebanho} formatar={(n) => moeda(n, 0)} /> : '—'}
                    detalhe={
                        i.cotacao_arroba ? (
                            `Arroba a ${moeda(i.cotacao_arroba)}`
                        ) : (
                            <Link href={route('propriedade.edit')} className="font-semibold underline">
                                Informe a cotação da arroba
                            </Link>
                        )
                    }
                    icone={<IconeMoeda />}
                />
            </Sequencia>

            <PainelFinanceiro f={financeiro} periodo={periodo} periodos={periodos} />

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
                {/* Pendências da semana */}
                <section className="cartao p-5 lg:col-span-2">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="flex items-center gap-2 text-xl font-bold">
                            <IconePrancheta className="text-broto" /> O que fazer esta semana
                        </h2>
                        <Link href={route('sanidade.pendencias')} className="text-broto-600 flex min-h-12 items-center font-bold">
                            Ver tudo <ChevronRight className="size-5" />
                        </Link>
                    </div>
                    {pendencias.length === 0 ? (
                        <p className="text-muted-foreground bg-capim-50 dark:bg-secondary rounded-xl p-4">
                            Tudo em dia! Nenhuma vacina ou procedimento para os próximos 7 dias. 🎉
                        </p>
                    ) : (
                        <ul className="space-y-2">
                            {pendencias.map((p, k) => (
                                <motion.li
                                    key={p.titulo}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0, transition: { delay: 0.1 + k * 0.05 } }}
                                >
                                    <Link
                                        href={route('sanidade.pendencias')}
                                        className={cn(
                                            'flex min-h-14 items-center gap-3 rounded-xl px-4 py-2',
                                            p.atrasada ? 'bg-terra-50 dark:bg-terra/15' : 'bg-capim-50 dark:bg-secondary',
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'grid size-11 shrink-0 place-items-center rounded-xl text-lg font-extrabold',
                                                p.atrasada ? 'bg-terra text-white' : 'bg-broto text-white',
                                            )}
                                        >
                                            {p.qtd}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-bold">{p.titulo}</span>
                                            <span className={cn('text-sm', p.atrasada ? 'text-terra font-semibold' : 'text-muted-foreground')}>
                                                {p.atrasada ? `Atrasada desde ${fData(p.data)}` : `Até ${fData(p.data)}`}
                                            </span>
                                        </span>
                                        <ChevronRight className="text-muted-foreground size-5" />
                                    </Link>
                                </motion.li>
                            ))}
                        </ul>
                    )}
                </section>

                {/* Alertas + 3D decorativo */}
                <section className="cartao relative overflow-hidden p-5">
                    <h2 className="mb-3 text-xl font-bold">Alertas</h2>
                    {alertas.length === 0 ? (
                        <p className="text-muted-foreground">Nenhum alerta no momento.</p>
                    ) : (
                        <ul className="relative z-10 space-y-2">
                            {alertas.map((a) => (
                                <li key={a.id}>
                                    <Link
                                        href={a.link ?? route('alertas')}
                                        className={cn(
                                            'flex gap-3 rounded-xl p-3',
                                            a.nivel === 'critico'
                                                ? 'bg-terra-50 dark:bg-terra/15'
                                                : a.nivel === 'aviso'
                                                  ? 'bg-sol-50 dark:bg-sol/15'
                                                  : 'bg-muted',
                                        )}
                                    >
                                        {a.nivel === 'info' ? (
                                            <Info className="text-muted-foreground size-5 shrink-0" />
                                        ) : (
                                            <AlertTriangle className={cn('size-5 shrink-0', a.nivel === 'critico' ? 'text-terra' : 'text-sol')} />
                                        )}
                                        <span className="min-w-0">
                                            <span className="block leading-snug font-bold">{a.titulo}</span>
                                            {a.mensagem && <span className="text-muted-foreground line-clamp-2 text-sm">{a.mensagem}</span>}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <Bovino3D
                        raca="nelore"
                        interativo={false}
                        girar
                        animar
                        className="pointer-events-none mx-auto -mb-5 h-40 w-full max-w-xs opacity-90"
                    />
                </section>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
                <section className="cartao p-5 lg:col-span-2">
                    <h2 className="mb-1 text-xl font-bold">Evolução do peso médio</h2>
                    <p className="text-muted-foreground mb-4 text-sm">Média das pesagens de cada mês (kg)</p>
                    <div className="h-64">
                        <ResponsiveContainer>
                            <AreaChart
                                data={evolucao.map((e) => ({ mes: mesAno(e.mes), peso: Number(e.peso_medio) }))}
                                margin={{ left: -12, right: 8, top: 8 }}
                            >
                                <defs>
                                    <linearGradient id="gPeso" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#4CAF50" stopOpacity={0.45} />
                                        <stop offset="100%" stopColor="#4CAF50" stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid vertical={false} stroke="var(--border)" />
                                <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 13 }} />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: 'var(--muted-foreground)', fontSize: 13 }}
                                    domain={['dataMin - 20', 'dataMax + 20']}
                                    tickFormatter={(v) => numero(v)}
                                />
                                <Tooltip
                                    formatter={(v) => [`${numero(Number(v), 1)} kg`, 'Peso médio']}
                                    contentStyle={{ borderRadius: 12, border: 'none', boxShadow: 'var(--shadow-elevada)' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="peso"
                                    stroke="#0B3D1E"
                                    strokeWidth={3}
                                    fill="url(#gPeso)"
                                    dot={{ r: 4, fill: '#0B3D1E' }}
                                    animationDuration={1200}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </section>
                <section className="cartao p-5">
                    <h2 className="mb-4 text-xl font-bold">Cabeças por categoria</h2>
                    <div style={{ height: Math.max(180, porCategoria.length * 44) }}>
                        <ResponsiveContainer>
                            <BarChart data={porCategoria} layout="vertical" margin={{ left: 0, right: 28 }}>
                                <XAxis type="number" hide />
                                <YAxis
                                    type="category"
                                    dataKey="categoria"
                                    width={84}
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: 'var(--foreground)', fontSize: 14, fontWeight: 600 }}
                                />
                                <Tooltip
                                    formatter={(v) => [v, 'Cabeças']}
                                    cursor={{ fill: 'var(--muted)' }}
                                    contentStyle={{ borderRadius: 12, border: 'none' }}
                                />
                                <Bar
                                    dataKey="qtd"
                                    fill="#4CAF50"
                                    radius={[0, 8, 8, 0]}
                                    barSize={26}
                                    label={{ position: 'right', fill: 'var(--foreground)', fontWeight: 700 }}
                                    animationDuration={900}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>
            </div>

            <section className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-xl font-bold">
                        <HeartPulse className="text-broto" /> Reprodução
                    </h2>
                    <Link href={route('reproducao.index')} className="text-broto-600 flex min-h-12 items-center font-bold">
                        Abrir <ChevronRight className="size-5" />
                    </Link>
                </div>
                <Sequencia className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    <Indicador
                        tom="mata"
                        rotulo="Vacas prenhes"
                        valor={<NumeroAnimado valor={r.prenhes} />}
                        detalhe={r.proximo_parto ? `Próximo parto ${fData(r.proximo_parto)}` : 'Nenhum parto previsto'}
                        icone={<CalendarHeart />}
                    />
                    <Indicador
                        rotulo="Partos em 30 dias"
                        valor={<NumeroAnimado valor={r.partos_30d} />}
                        detalhe="prepare o piquete maternidade"
                        icone={<Baby />}
                    />
                    <Indicador
                        tom={r.inseminadas ? 'aviso' : 'branco'}
                        rotulo="Aguardando toque"
                        valor={<NumeroAnimado valor={r.inseminadas} />}
                        detalhe="inseminadas sem diagnóstico"
                        icone={<Stethoscope />}
                    />
                    <Indicador
                        tom="capim"
                        rotulo="Prontas para inseminar"
                        valor={<NumeroAnimado valor={r.aptas} />}
                        detalhe={
                            <Link href={route('reproducao.index', { situacao: 'aptas' })} className="font-semibold underline">
                                Ver quais
                            </Link>
                        }
                        icone={<Syringe />}
                    />
                </Sequencia>
            </section>

            <Sequencia className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4">
                <Indicador
                    rotulo="Valor em estoque"
                    valor={<NumeroAnimado valor={i.valor_estoque} formatar={(n) => moeda(n, 0)} />}
                    detalhe={
                        <Link href={route('estoque.index')} className="font-semibold underline">
                            Ver estoque
                        </Link>
                    }
                    icone={<IconeCaixa />}
                />
                <Indicador
                    rotulo="Vendas do mês"
                    valor={<NumeroAnimado valor={i.vendas_mes} formatar={(n) => moeda(n, 0)} />}
                    detalhe={
                        <Link href={route('vendas.index')} className="font-semibold underline">
                            Ver vendas
                        </Link>
                    }
                    icone={<IconeMoeda />}
                />
            </Sequencia>
        </AppLayout>
    );
}
