import { Aba, Abas } from '@/components/agro/abas';
import { Sequencia } from '@/components/agro/animacoes';
import { Bovino3D } from '@/components/agro/bovino3d';
import { Confirmar } from '@/components/agro/confirmar';
import { FotosAnimal } from '@/components/agro/fotos-animal';
import { IconeBalanca, IconeDna, IconeMoeda, IconeSeringa } from '@/components/agro/icones';
import { Indicador, Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { arroba, data, dataCurta, gmd, idade, kg, moeda, numero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Raca, SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, ArrowRightLeft, CalendarClock, HeartPulse, Info, LayoutDashboard, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type No = { id: number; brinco: string; nome: string | null; sexo: string } | null;
type Props = {
    animal: Record<string, never> & {
        id: number;
        brinco: string;
        nome: string | null;
        sexo: 'M' | 'F';
        categoria_rotulo: string | null;
        idade_meses: number | null;
        raca: Raca | null;
        raca_mae: string | null;
        raca_pai: string | null;
        lote: string | null;
        pasto: string | null;
        status: string;
        status_rotulo: string;
        peso_atual: number | null;
        sisbov: string | null;
        rfid: string | null;
        data_nascimento: string | null;
        nascimento_estimado: boolean;
        pelagem: string | null;
        cor_hex: string | null;
        origem: string;
        origem_contato: string | null;
        data_entrada: string | null;
        valor_compra: number | null;
        gta_entrada: string | null;
        castrado: boolean;
        reprodutor: boolean;
        observacoes: string | null;
        fotos: { id: number; url: string }[];
        data_saida: string | null;
    };
    desempenho: {
        serie: { id: number; data: string; peso_kg: number; arrobas: number; gmd: number | null; tipo: string }[];
        peso_atual: number | null;
        arrobas_atual: number | null;
        gmd_periodo: number | null;
        gmd_recente: number | null;
        meta_peso: number;
        projecao_abate: string | null;
        ultima_pesagem: string | null;
    };
    alertas: { nivel: string; texto: string }[];
    sanidade: {
        aplicacoes: {
            id: number;
            data: string;
            produto: string;
            categoria: string;
            dose: number;
            unidade: string;
            via: string;
            carencia_ate: string | null;
            responsavel: string | null;
            custo: number;
        }[];
        procedimentos: { id: number; data: string; tipo: string; diagnostico: string | null; resultado: string | null; responsavel: string | null }[];
        pendencias: { id: number; titulo: string; data_prevista: string; atrasada: boolean; manual: boolean }[];
        carencia_ate: string | null;
    };
    movimentacoes: {
        id: number;
        data: string;
        tipo: string;
        tipo_chave: string;
        gta: string | null;
        causa: string | null;
        observacao: string | null;
        de: string | null;
        para: string | null;
    }[];
    genealogia: Record<'mae' | 'pai' | 'avo_materna' | 'avo_materno' | 'avo_paterna' | 'avo_paterno', No> & {
        pai_inseminacao: boolean;
        pai_semen: string | null;
        filhos: (NonNullable<No> & { data_nascimento: string | null; status: string })[];
    };
    financeiro: {
        valor_compra: number;
        sanidade: number;
        total: number;
        valor_estimado: number | null;
        itens: { data: string; descricao: string; valor: number }[];
    };
};

type EventoRepro = {
    id: number;
    tipo: string;
    tipo_rotulo: string;
    data: string;
    resultado: string | null;
    semen: string | null;
    touro: string | null;
    protocolo: string | null;
    responsavel: string | null;
    previsao_parto: string | null;
    previsao_diagnostico: string | null;
    dias_gestacao: number | null;
    tipo_parto: string | null;
    sexo_cria: string | null;
    bezerro: { id: number; brinco: string } | null;
};
type Repro = { situacao: { codigo: string; rotulo: string; tom: string; detalhe: string }; eventos: EventoRepro[]; partos: number } | null;

export default function AnimalShow({
    animal: a,
    desempenho: d,
    alertas,
    sanidade,
    movimentacoes,
    genealogia: g,
    financeiro: f,
    reproducao: r,
}: Props & { reproducao: Repro }) {
    const { auth } = usePage<SharedData>().props;
    const [aba, setAba] = useState(() => new URLSearchParams(window.location.search).get('aba') ?? 'resumo');
    const [excluir, setExcluir] = useState(false);

    return (
        <AppLayout>
            <Head title={`Animal ${a.brinco}`} />
            <div className="mb-5 flex items-center gap-3">
                <Link
                    href={route('animais.index')}
                    className="bg-card shadow-suave grid size-12 shrink-0 place-items-center rounded-xl"
                    aria-label="Voltar ao rebanho"
                >
                    <ArrowLeft className="size-5" />
                </Link>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-extrabold sm:text-3xl">Brinco {a.brinco}</h1>
                        {a.nome && <span className="text-muted-foreground text-xl font-semibold">“{a.nome}”</span>}
                        <Selo tom={a.status === 'ativo' ? 'verde' : 'alerta'}>{a.status_rotulo}</Selo>
                    </div>
                    {a.brinco_cidasc && <p className="text-mata dark:text-capim font-semibold">Brinco CIDASC {a.brinco_cidasc}</p>}
                    <p className="text-muted-foreground">
                        {[
                            a.sexo === 'M' ? 'Macho' : 'Fêmea',
                            a.categoria_rotulo,
                            a.raca?.nome ?? (a.raca_mae ? `${a.raca_mae} × ${a.raca_pai}` : null),
                            idade(a.idade_meses),
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                </div>
                <div className="hidden gap-2 sm:flex">
                    <Button asChild variant="outline">
                        <Link href={route('animais.edit', a.id)}>
                            <Pencil /> Editar
                        </Link>
                    </Button>
                    {auth.pode_gerenciar && (
                        <Button variant="outline" onClick={() => setExcluir(true)} aria-label="Excluir">
                            <Trash2 className="text-terra" />
                        </Button>
                    )}
                </div>
            </div>

            <Abas
                id="animal"
                valor={aba}
                onChange={setAba}
                abas={[
                    { valor: 'resumo', rotulo: 'Resumo', icone: <LayoutDashboard /> },
                    { valor: 'pesagens', rotulo: 'Pesagens', icone: <IconeBalanca /> },
                    { valor: 'sanidade', rotulo: 'Sanidade', icone: <IconeSeringa />, selo: sanidade.pendencias.filter((p) => p.atrasada).length },
                    { valor: 'movimentacoes', rotulo: 'Movimentações', icone: <ArrowRightLeft /> },
                    { valor: 'genealogia', rotulo: 'Genealogia', icone: <IconeDna /> },
                    ...(r ? [{ valor: 'reproducao', rotulo: 'Reprodução', icone: <HeartPulse /> }] : []),
                    { valor: 'financeiro', rotulo: 'Financeiro', icone: <IconeMoeda /> },
                ]}
            >
                <Aba value="resumo">
                    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
                        <div className="cartao overflow-hidden">
                            <Bovino3D
                                raca={a.raca}
                                cor={a.cor_hex}
                                sexo={a.sexo}
                                className="from-capim-50 to-card dark:from-secondary h-72 bg-gradient-to-b sm:h-96"
                            />
                            <FotosAnimal animalId={a.id} brinco={a.brinco} fotos={a.fotos} />
                        </div>
                        <div className="space-y-4">
                            {alertas.map((al, i) => (
                                <div
                                    key={i}
                                    className={cn(
                                        'flex gap-3 rounded-2xl p-4 font-semibold',
                                        al.nivel === 'critico'
                                            ? 'bg-terra-50 text-terra'
                                            : al.nivel === 'aviso'
                                              ? 'bg-sol-50 text-sol'
                                              : 'bg-muted text-muted-foreground',
                                    )}
                                >
                                    {al.nivel === 'info' ? <Info className="shrink-0" /> : <AlertTriangle className="shrink-0" />}
                                    {al.texto}
                                </div>
                            ))}
                            <Sequencia className="grid grid-cols-2 gap-3">
                                <Indicador
                                    tom="mata"
                                    rotulo="Peso atual"
                                    valor={kg(d.peso_atual, 0)}
                                    detalhe={d.ultima_pesagem ? `em ${data(d.ultima_pesagem)}` : 'sem pesagem'}
                                />
                                <Indicador rotulo="Arrobas" valor={arroba(d.arrobas_atual)} detalhe="estimadas" />
                                <Indicador
                                    rotulo="GMD recente"
                                    valor={d.gmd_recente !== null ? numero(d.gmd_recente, 3, 3) : '—'}
                                    detalhe="kg por dia"
                                    tom={d.gmd_recente !== null && d.gmd_recente < 0.2 ? 'aviso' : 'branco'}
                                />
                                <Indicador
                                    tom="capim"
                                    rotulo="Idade"
                                    valor={a.idade_meses !== null ? `${a.idade_meses} m` : '—'}
                                    detalhe={
                                        a.data_nascimento ? `${a.nascimento_estimado ? 'aprox. ' : ''}${data(a.data_nascimento)}` : 'não informada'
                                    }
                                />
                            </Sequencia>
                            {d.projecao_abate && a.status === 'ativo' && (
                                <div className="cartao-capim flex items-center gap-3 p-4">
                                    <CalendarClock className="text-mata size-8 shrink-0" />
                                    <div>
                                        <div className="font-bold">
                                            Previsão para {kg(d.meta_peso, 0)}: {data(d.projecao_abate)}
                                        </div>
                                        <div className="text-muted-foreground text-sm">Pelo GMD atual. Meta ajustável em Configurações.</div>
                                    </div>
                                </div>
                            )}
                            <dl className="cartao grid grid-cols-2 gap-x-4 gap-y-3 p-5 text-sm sm:text-base">
                                {[
                                    ['Número do brinco', a.brinco],
                                    ['Brinco CIDASC', a.brinco_cidasc],
                                    ['Brinco da fazenda (tatuagem)', a.tatuagem],
                                    ['Lote', a.lote],
                                    ['Pasto', a.pasto],
                                    ['SISBOV', a.sisbov],
                                    ['Pelagem', a.pelagem],
                                    ['Origem', a.origem],
                                    ['Comprado de', a.origem_contato],
                                    ['Entrada', a.data_entrada && data(a.data_entrada)],
                                    ['GTA entrada', a.gta_entrada],
                                    ['Castrado', a.sexo === 'M' ? (a.castrado ? 'Sim' : 'Não') : null],
                                    ['Saída', a.data_saida && data(a.data_saida)],
                                ]
                                    .filter(([, v]) => v)
                                    .map(([k, v]) => (
                                        <div key={k as string}>
                                            <dt className="text-muted-foreground font-medium">{k}</dt>
                                            <dd className="font-bold">{v}</dd>
                                        </div>
                                    ))}
                                {a.observacoes && (
                                    <div className="col-span-2">
                                        <dt className="text-muted-foreground font-medium">Observações</dt>
                                        <dd>{a.observacoes}</dd>
                                    </div>
                                )}
                            </dl>
                        </div>
                    </div>
                </Aba>

                <Aba value="pesagens">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-muted-foreground">
                            GMD no período: <b className="text-foreground">{gmd(d.gmd_periodo)}</b>
                        </div>
                        <Button asChild>
                            <Link href={route('pesagens.rapida', { ids: [a.id] })}>
                                <Plus /> Nova pesagem
                            </Link>
                        </Button>
                    </div>
                    {d.serie.length > 0 ? (
                        <>
                            <div className="cartao mb-4 h-72 p-4">
                                <ResponsiveContainer>
                                    <LineChart
                                        data={d.serie.map((s) => ({ ...s, rotulo: dataCurta(s.data) }))}
                                        margin={{ left: -10, right: 12, top: 10 }}
                                    >
                                        <CartesianGrid vertical={false} stroke="var(--border)" />
                                        <XAxis
                                            dataKey="rotulo"
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{ fill: 'var(--muted-foreground)', fontSize: 13 }}
                                        />
                                        <YAxis
                                            tickLine={false}
                                            axisLine={false}
                                            domain={['dataMin - 20', (m: number) => Math.max(m + 20, d.meta_peso + 10)]}
                                            tick={{ fill: 'var(--muted-foreground)', fontSize: 13 }}
                                            tickFormatter={(v) => numero(v)}
                                        />
                                        <Tooltip
                                            formatter={(v) => [kg(Number(v)), 'Peso']}
                                            labelFormatter={(_, p) => (p?.[0] ? data(p[0].payload.data) : '')}
                                            contentStyle={{ borderRadius: 12, border: 'none' }}
                                        />
                                        <ReferenceLine
                                            y={d.meta_peso}
                                            stroke="#c98a12"
                                            strokeDasharray="6 4"
                                            label={{
                                                value: `Meta ${numero(d.meta_peso)} kg`,
                                                fill: '#c98a12',
                                                position: 'insideTopLeft',
                                                fontWeight: 700,
                                            }}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="peso_kg"
                                            stroke="#4CAF50"
                                            strokeWidth={3.5}
                                            dot={{ r: 5, fill: '#0B3D1E', strokeWidth: 0 }}
                                            activeDot={{ r: 7 }}
                                            animationDuration={1000}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="cartao divide-y overflow-hidden">
                                {[...d.serie].reverse().map((s) => (
                                    <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                                        <div className="w-24 font-semibold">{data(s.data)}</div>
                                        <div className="flex-1 text-lg font-extrabold">
                                            {kg(s.peso_kg)} <span className="text-muted-foreground text-sm font-semibold">{arroba(s.arrobas)}</span>
                                        </div>
                                        <div
                                            className={cn(
                                                'text-right text-sm font-bold',
                                                s.gmd === null
                                                    ? 'text-muted-foreground'
                                                    : s.gmd >= 0.5
                                                      ? 'text-broto-600'
                                                      : s.gmd < 0.2
                                                        ? 'text-terra'
                                                        : 'text-sol',
                                            )}
                                        >
                                            {s.gmd === null ? s.tipo : gmd(s.gmd)}
                                        </div>
                                        <button
                                            onClick={() =>
                                                confirm(`Excluir a pesagem de ${data(s.data)}?`) &&
                                                router.delete(route('pesagens.destroy', s.id), { preserveScroll: true })
                                            }
                                            className="text-muted-foreground hover:text-terra grid size-10 place-items-center rounded-lg"
                                            aria-label="Excluir pesagem"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <p className="cartao text-muted-foreground p-6">Nenhuma pesagem ainda.</p>
                    )}
                </Aba>

                <Aba value="sanidade">
                    <div className="mb-4 flex flex-wrap justify-end gap-2">
                        <Button asChild variant="outline">
                            <Link href={route('sanidade.create', { ids: [a.id], tipo: 'procedimento' })}>
                                <Plus /> Procedimento
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={route('sanidade.create', { ids: [a.id], tipo: 'aplicacao' })}>
                                <IconeSeringa /> Vacina / remédio
                            </Link>
                        </Button>
                    </div>
                    {sanidade.pendencias.length > 0 && (
                        <section className="mb-5">
                            <h3 className="mb-2 font-bold">Pendentes</h3>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {sanidade.pendencias.map((p) => {
                                    const classe = cn(
                                        'flex items-center justify-between rounded-xl p-4 text-left font-semibold',
                                        p.atrasada ? 'bg-terra-50 text-terra' : 'bg-capim-50 dark:bg-secondary',
                                    );
                                    const conteudo = (
                                        <>
                                            <span>
                                                {p.titulo}
                                                <span className="block text-sm font-normal">
                                                    {p.atrasada ? 'Atrasada desde ' : 'Prevista para '}
                                                    {data(p.data_prevista)}
                                                </span>
                                            </span>
                                            <span className="bg-broto rounded-lg px-3 py-2 text-sm text-white">{p.manual ? 'Já fiz' : 'Fazer'}</span>
                                        </>
                                    );
                                    return p.manual ? (
                                        <button
                                            key={p.id}
                                            type="button"
                                            className={classe}
                                            onClick={() =>
                                                router.post(route('sanidade.pendencias.concluir'), { ids: [p.id] }, { preserveScroll: true })
                                            }
                                        >
                                            {conteudo}
                                        </button>
                                    ) : (
                                        <Link key={p.id} href={route('sanidade.create', { pendencia_id: p.id })} className={classe}>
                                            {conteudo}
                                        </Link>
                                    );
                                })}
                            </div>
                        </section>
                    )}
                    <h3 className="mb-2 font-bold">Histórico</h3>
                    <div className="cartao divide-y">
                        {[
                            ...sanidade.aplicacoes.map((x) => ({
                                ...x,
                                k: 'a' + x.id,
                                titulo: x.produto,
                                sub: `${x.categoria} · ${numero(x.dose, 2)} ${x.unidade} · ${x.via ?? ''}`,
                            })),
                            ...sanidade.procedimentos.map((x) => ({
                                ...x,
                                k: 'p' + x.id,
                                titulo: x.tipo,
                                sub: [x.diagnostico, x.resultado].filter(Boolean).join(' · '),
                                carencia_ate: null,
                            })),
                        ]
                            .sort((x, y) => y.data.localeCompare(x.data))
                            .map((x) => (
                                <div key={x.k} className="flex items-start gap-3 px-4 py-3">
                                    <div className="w-24 shrink-0 font-semibold">{data(x.data)}</div>
                                    <div className="min-w-0 flex-1">
                                        <div className="font-bold">{x.titulo}</div>
                                        <div className="text-muted-foreground text-sm">
                                            {x.sub}
                                            {x.responsavel ? ` · ${x.responsavel}` : ''}
                                        </div>
                                    </div>
                                    {x.carencia_ate && (
                                        <Selo tom={x.carencia_ate >= new Date().toISOString().slice(0, 10) ? 'aviso' : 'neutro'}>
                                            carência até {data(x.carencia_ate)}
                                        </Selo>
                                    )}
                                </div>
                            ))}
                        {sanidade.aplicacoes.length + sanidade.procedimentos.length === 0 && (
                            <p className="text-muted-foreground p-5">Nenhum registro.</p>
                        )}
                    </div>
                </Aba>

                <Aba value="movimentacoes">
                    <ol className="border-capim relative ml-4 border-l-2 pl-6">
                        {movimentacoes.map((m) => (
                            <li key={m.id} className="mb-5">
                                <span className="bg-broto ring-background absolute -left-[9px] mt-1.5 size-4 rounded-full ring-4" />
                                <div className="text-muted-foreground text-sm font-semibold">{data(m.data)}</div>
                                <div className="font-bold">{m.tipo}</div>
                                <div className="text-muted-foreground text-sm">
                                    {[
                                        m.de && m.para ? `${m.de} → ${m.para}` : m.para ? `para ${m.para}` : null,
                                        m.causa,
                                        m.gta && `GTA ${m.gta}`,
                                        m.observacao,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </div>
                            </li>
                        ))}
                        {movimentacoes.length === 0 && <p className="text-muted-foreground">Nenhuma movimentação.</p>}
                    </ol>
                </Aba>

                <Aba value="genealogia">
                    <div className="cartao overflow-x-auto p-5">
                        <div className="grid min-w-[560px] grid-cols-3 items-center gap-4">
                            <div className="space-y-3">
                                <NoArvore no={g.avo_materna} papel="Avó materna" />
                                <NoArvore no={g.avo_materno} papel="Avô materno" />
                                <NoArvore no={g.avo_paterna} papel="Avó paterna" />
                                <NoArvore no={g.avo_paterno} papel="Avô paterno" />
                            </div>
                            <div className="space-y-16">
                                <NoArvore no={g.mae} papel="Mãe" />
                                <NoArvore
                                    no={g.pai}
                                    papel="Pai"
                                    semNo={g.pai_inseminacao ? `Inseminação${g.pai_semen ? ` · ${g.pai_semen}` : ''}` : undefined}
                                />
                            </div>
                            <div>
                                <div className="bg-mata shadow-elevada rounded-2xl p-4 text-center text-white">
                                    <div className="text-capim text-sm">Este animal</div>
                                    <div className="text-2xl font-extrabold">{a.brinco}</div>
                                    {a.nome && <div>{a.nome}</div>}
                                </div>
                            </div>
                        </div>
                    </div>
                    <h3 className="mt-6 mb-2 text-lg font-bold">Filhos ({g.filhos.length})</h3>
                    {g.filhos.length ? (
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {g.filhos.map((fi) => (
                                <Link key={fi.id} href={route('animais.show', fi.id)} className="cartao flex items-center gap-3 p-3">
                                    <span
                                        className={cn(
                                            'grid h-12 min-w-14 place-items-center rounded-xl font-bold',
                                            fi.sexo === 'F' ? 'bg-capim text-mata' : 'bg-mata text-white',
                                        )}
                                    >
                                        {fi.brinco}
                                    </span>
                                    <span>
                                        <span className="block font-semibold">{fi.nome ?? (fi.sexo === 'M' ? 'Macho' : 'Fêmea')}</span>
                                        <span className="text-muted-foreground text-sm">
                                            Nasc. {data(fi.data_nascimento)}
                                            {fi.status !== 'ativo' ? ` · ${fi.status}` : ''}
                                        </span>
                                    </span>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">Nenhum filho registrado.</p>
                    )}
                    {a.sexo === 'F' && (
                        <Button asChild variant="outline" className="mt-3">
                            <Link href={route('animais.create', { mae_id: a.id })}>
                                <Plus /> Registrar cria desta vaca
                            </Link>
                        </Button>
                    )}
                </Aba>

                {r && (
                    <Aba value="reproducao">
                        <div className={cn('rounded-2xl p-5', r.situacao.tom === 'alerta' ? 'bg-terra-50 dark:bg-terra/20' : 'bg-mata text-white')}>
                            <p className={cn('text-sm font-semibold', r.situacao.tom === 'alerta' ? 'text-terra' : 'text-capim')}>
                                Situação reprodutiva · {r.partos} parto(s)
                            </p>
                            <p className="mt-1 text-2xl font-extrabold">{r.situacao.rotulo}</p>
                            <p className={cn('mt-1', r.situacao.tom === 'alerta' ? '' : 'text-capim/90')}>{r.situacao.detalhe}</p>
                            <Button asChild variant={r.situacao.tom === 'alerta' ? 'default' : 'secondary'} className="mt-3">
                                <Link href={route('reproducao.index', { situacao: 'todas', busca: a.brinco })}>
                                    <HeartPulse /> Lançar inseminação, toque ou parto
                                </Link>
                            </Button>
                        </div>
                        <h3 className="mt-6 mb-2 text-lg font-bold">Histórico</h3>
                        {r.eventos.length ? (
                            <ol className="border-capim dark:border-mata ml-3 space-y-4 border-l-2 pl-5">
                                {r.eventos.map((e) => (
                                    <li key={e.id} className="relative">
                                        <span className="bg-broto ring-background absolute top-1.5 -left-[27px] size-3 rounded-full ring-4" />
                                        <p className="font-bold">
                                            {e.tipo_rotulo} <span className="text-muted-foreground font-normal">· {data(e.data)}</span>
                                        </p>
                                        <p className="text-muted-foreground text-sm">
                                            {[
                                                e.resultado && (e.resultado === 'prenhe' ? 'Prenhe' : 'Vazia'),
                                                e.dias_gestacao && `${e.dias_gestacao} dias de gestação`,
                                                e.semen && `Sêmen ${e.semen}`,
                                                e.touro && `Touro ${e.touro}`,
                                                e.protocolo,
                                                e.responsavel,
                                                e.previsao_diagnostico && e.tipo !== 'diagnostico' && `toque ${data(e.previsao_diagnostico)}`,
                                                e.previsao_parto && `parto previsto ${data(e.previsao_parto)}`,
                                                e.tipo_parto && e.tipo_parto !== 'normal' && e.tipo_parto,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                            {e.bezerro && (
                                                <>
                                                    {' '}
                                                    · cria{' '}
                                                    <Link
                                                        href={route('animais.show', e.bezerro.id)}
                                                        className="text-foreground font-semibold underline"
                                                    >
                                                        {e.bezerro.brinco}
                                                    </Link>
                                                </>
                                            )}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <p className="text-muted-foreground">Nenhum registro de reprodução ainda.</p>
                        )}
                    </Aba>
                )}

                <Aba value="financeiro">
                    <Sequencia className="grid gap-3 sm:grid-cols-3">
                        <Indicador rotulo="Valor de compra" valor={moeda(f.valor_compra)} />
                        <Indicador rotulo="Sanidade (vacinas e remédios)" valor={moeda(f.sanidade)} />
                        <Indicador
                            tom="mata"
                            rotulo="Custo acumulado"
                            valor={moeda(f.total)}
                            detalhe={
                                f.valor_estimado
                                    ? `Valor estimado hoje: ${moeda(f.valor_estimado)}`
                                    : 'Informe a cotação da arroba para estimar o valor'
                            }
                        />
                    </Sequencia>
                    <p className="text-muted-foreground mt-4 text-sm">
                        Custos de alimentação, mão de obra e rateios entram com o módulo Financeiro (próxima fase).
                    </p>
                    {f.itens.length > 0 && (
                        <div className="cartao mt-4 divide-y">
                            {f.itens.map((it, i) => (
                                <div key={i} className="flex justify-between px-4 py-3">
                                    <span>
                                        {data(it.data)} · {it.descricao}
                                    </span>
                                    <b>{moeda(it.valor)}</b>
                                </div>
                            ))}
                        </div>
                    )}
                </Aba>
            </Abas>

            <div className="mt-6 flex gap-2 sm:hidden">
                <Button asChild variant="outline" className="flex-1">
                    <Link href={route('animais.edit', a.id)}>
                        <Pencil /> Editar
                    </Link>
                </Button>
                {auth.pode_gerenciar && (
                    <Button variant="outline" onClick={() => setExcluir(true)}>
                        <Trash2 className="text-terra" /> Excluir
                    </Button>
                )}
            </div>

            <Confirmar
                aberto={excluir}
                onFechar={() => setExcluir(false)}
                onConfirmar={() => router.delete(route('animais.destroy', a.id))}
                titulo={`Excluir o animal ${a.brinco}?`}
                texto="O animal sai das listas e relatórios. Você poderá desfazer logo em seguida. Se ele foi vendido ou morreu, prefira mudar a situação em vez de excluir."
            />
        </AppLayout>
    );
}

function NoArvore({ no, papel, semNo }: { no: No; papel: string; semNo?: string }) {
    return no ? (
        <Link
            href={route('animais.show', no.id)}
            className={cn(
                'shadow-suave block rounded-2xl p-3 transition-transform hover:-translate-y-0.5',
                no.sexo === 'F' ? 'bg-capim text-mata' : 'bg-card',
            )}
        >
            <div className="text-muted-foreground text-xs font-bold uppercase">{papel}</div>
            <div className="font-extrabold">{no.brinco}</div>
            {no.nome && <div className="truncate text-sm">{no.nome}</div>}
        </Link>
    ) : (
        <div className="border-input text-muted-foreground rounded-2xl border-2 border-dashed p-3">
            <div className="text-xs font-bold uppercase">{papel}</div>
            <div className={cn(semNo && 'text-foreground font-bold')}>{semNo ?? 'Não informado'}</div>
        </div>
    );
}
