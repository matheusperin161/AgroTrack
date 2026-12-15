import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Confirmar } from '@/components/agro/confirmar';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { Indicador } from '@/components/agro/indicador';
import { Paginacao } from '@/components/agro/paginacao';
import { ModalCobertura, ModalParto, ModalToque, type OpcoesReproducao } from '@/components/agro/reproducao-modais';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { data as fmtData, mesAno } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Paginado } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { Baby, CalendarHeart, HeartPulse, Repeat, Search, Stethoscope, Syringe, Trash2 } from 'lucide-react';
import { useState } from 'react';

type Situacao = { codigo: string; rotulo: string; tom: 'bom' | 'info' | 'alerta' | 'neutro'; detalhe: string };
type Femea = {
    id: number;
    brinco: string;
    brinco_cidasc: string | null;
    nome: string | null;
    raca: string | null;
    lote: string | null;
    idade_meses: number | null;
    situacao: Situacao;
};
type ItemAgenda = {
    tipo: 'toque' | 'cio' | 'parto' | 'apta';
    data: string;
    atrasado: boolean;
    texto: string;
    animal: { id: number; brinco: string; nome: string | null };
};
type Evento = {
    id: number;
    tipo: string;
    tipo_rotulo: string;
    data: string;
    femea: { id: number; brinco: string } | null;
    resultado: string | null;
    semen: string | null;
    protocolo: string | null;
    responsavel: string | null;
    previsao_parto: string | null;
    bezerro: { id: number; brinco: string } | null;
    sexo_cria: string | null;
};
type Props = {
    situacao: string;
    busca: string;
    situacoes: Record<string, string>;
    contagem: Record<string, number>;
    femeas: Paginado<Femea>;
    indicadores: {
        taxa_prenhez: number | null;
        taxa_concepcao_ia: number | null;
        diagnosticos: number;
        intervalo_partos: number | null;
        partos_12m: number;
        inseminacoes_12m: number;
    };
    agenda: ItemAgenda[];
    partosPorMes: { mes: string; total: number }[];
    recentes: Evento[];
    opcoes: OpcoesReproducao;
};

const TONS: Record<Situacao['tom'], string> = {
    bom: 'bg-capim text-mata dark:bg-mata dark:text-capim',
    info: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
    alerta: 'bg-terra-50 text-terra dark:bg-terra/20',
    neutro: 'bg-muted text-muted-foreground',
};
const AGENDA = {
    toque: { icone: Stethoscope, cor: 'bg-sky-500', rotulo: 'Toque' },
    cio: { icone: Repeat, cor: 'bg-sol', rotulo: 'Cio' },
    parto: { icone: Baby, cor: 'bg-broto', rotulo: 'Parto' },
    apta: { icone: Syringe, cor: 'bg-mata', rotulo: 'Inseminar' },
};

export default function Reproducao({ situacao, busca, situacoes, contagem, femeas, indicadores, agenda, partosPorMes, recentes, opcoes }: Props) {
    const [modal, setModal] = useState<{ tipo: 'cobertura' | 'toque' | 'parto'; ids: number[] } | null>(null);
    const [excluir, setExcluir] = useState<Evento | null>(null);
    const [termo, setTermo] = useState(busca);
    const maxMes = Math.max(1, ...partosPorMes.map((m) => m.total));
    const ir = (p: Record<string, string>) =>
        router.get(route('reproducao.index'), { situacao, busca: termo, ...p }, { preserveState: true, preserveScroll: true, replace: true });
    const atrasados = agenda.filter((a) => a.atrasado).length;

    return (
        <AppLayout>
            <Head title="Reprodução" />
            <Cabecalho
                titulo="Reprodução"
                icone={<HeartPulse />}
                subtitulo="Inseminação, toque e partos, com as previsões de cada vaca."
                acoes={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => setModal({ tipo: 'toque', ids: [] })}>
                            <Stethoscope /> Toque
                        </Button>
                        <Button variant="outline" onClick={() => setModal({ tipo: 'parto', ids: [] })}>
                            <Baby /> Parto
                        </Button>
                        <Button onClick={() => setModal({ tipo: 'cobertura', ids: [] })}>
                            <Syringe /> Inseminar
                        </Button>
                    </div>
                }
            />

            <Sequencia className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador
                    tom="mata"
                    rotulo="Prenhes"
                    valor={contagem.prenhes}
                    icone={<CalendarHeart />}
                    detalhe={partosPorMes[0]?.total ? `${partosPorMes[0].total} parto(s) este mês` : 'Nenhum parto este mês'}
                />
                <Indicador
                    rotulo="Aguardando toque"
                    valor={contagem.inseminadas}
                    icone={<Stethoscope />}
                    detalhe={atrasados ? `${atrasados} item(ns) atrasado(s) na agenda` : 'Em dia'}
                />
                <Indicador
                    tom="capim"
                    rotulo="Prontas para inseminar"
                    valor={contagem.aptas}
                    icone={<Syringe />}
                    detalhe={`${contagem.paridas} parida(s) em descanso`}
                />
                <Indicador
                    rotulo="Taxa de prenhez (12 meses)"
                    valor={indicadores.taxa_prenhez !== null ? `${indicadores.taxa_prenhez}%` : '—'}
                    icone={<HeartPulse />}
                    detalhe={
                        [
                            indicadores.taxa_concepcao_ia !== null && `Concepção na IA ${indicadores.taxa_concepcao_ia}%`,
                            indicadores.intervalo_partos && `IEP ${indicadores.intervalo_partos} dias`,
                        ]
                            .filter(Boolean)
                            .join(' · ') || `${indicadores.inseminacoes_12m} inseminações`
                    }
                />
            </Sequencia>

            <div className="mt-6 grid gap-6 lg:grid-cols-5">
                <ItemSequencia className="bg-card shadow-suave rounded-2xl p-5 lg:col-span-3">
                    <h2 className="mb-3 text-lg font-bold">Próximos 30 dias</h2>
                    {agenda.length === 0 ? (
                        <p className="text-muted-foreground">Nada agendado. Registre as inseminações para ver os toques e partos previstos aqui.</p>
                    ) : (
                        <ul className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
                            {agenda.map((a, i) => {
                                const c = AGENDA[a.tipo];
                                const Icone = c.icone;
                                return (
                                    <li
                                        key={i}
                                        className={cn(
                                            'flex items-center gap-3 rounded-xl p-2',
                                            a.atrasado ? 'bg-terra-50 dark:bg-terra/15' : 'hover:bg-muted',
                                        )}
                                    >
                                        <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg text-white', c.cor)}>
                                            <Icone className="size-4" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate">
                                                <Link href={route('animais.show', a.animal.id)} className="font-bold hover:underline">
                                                    {a.animal.brinco}
                                                </Link>{' '}
                                                <span className="text-muted-foreground">{a.texto}</span>
                                            </p>
                                        </div>
                                        <span className={cn('shrink-0 text-sm font-semibold', a.atrasado && 'text-terra')}>
                                            {a.atrasado ? 'atrasado' : fmtData(a.data).slice(0, 5)}
                                        </span>
                                        {a.tipo === 'toque' && (
                                            <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'toque', ids: [a.animal.id] })}>
                                                Fazer
                                            </Button>
                                        )}
                                        {a.tipo === 'parto' && (
                                            <Button size="sm" variant="ghost" onClick={() => setModal({ tipo: 'parto', ids: [a.animal.id] })}>
                                                Pariu
                                            </Button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </ItemSequencia>
                <ItemSequencia className="bg-card shadow-suave rounded-2xl p-5 lg:col-span-2">
                    <h2 className="text-lg font-bold">Calendário de nascimentos</h2>
                    <p className="text-muted-foreground mb-3 text-sm">Partos previstos por mês</p>
                    <div className="flex h-44 items-end gap-1.5">
                        {partosPorMes.map((m, i) => (
                            <div key={m.mes} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                                <span className="text-xs font-bold">{m.total || ''}</span>
                                <motion.div
                                    initial={{ height: 0 }}
                                    animate={{ height: `${(m.total / maxMes) * 100}%` }}
                                    transition={{ delay: i * 0.04, type: 'spring', stiffness: 120, damping: 18 }}
                                    className={cn('min-h-1 w-full rounded-t-md', m.total ? 'bg-broto' : 'bg-muted')}
                                />
                                <span className="text-muted-foreground text-[10px] capitalize">{mesAno(m.mes + '-01').slice(0, 3)}</span>
                            </div>
                        ))}
                    </div>
                </ItemSequencia>
            </div>

            <section className="mt-8">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                    {Object.entries(situacoes).map(([k, v]) => (
                        <button
                            key={k}
                            onClick={() => ir({ situacao: k })}
                            className={cn(
                                'rounded-full px-4 py-2 text-sm font-semibold transition',
                                situacao === k ? 'bg-mata text-white' : 'bg-card hover:bg-capim',
                            )}
                        >
                            {v} <span className="opacity-70">({contagem[k] ?? 0})</span>
                        </button>
                    ))}
                </div>
                <form
                    className="relative mb-3 max-w-md"
                    onSubmit={(e) => {
                        e.preventDefault();
                        ir({ busca: termo });
                    }}
                >
                    <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                        value={termo}
                        onChange={(e) => setTermo(e.target.value)}
                        className="pl-9"
                        placeholder="Buscar brinco ou nome"
                        aria-label="Buscar fêmea"
                    />
                </form>
                {femeas.data.length === 0 ? (
                    <EstadoVazio
                        titulo="Nenhuma fêmea nesta lista"
                        texto={situacao === 'aptas' ? 'Quando houver vacas prontas para inseminar, elas aparecem aqui.' : 'Tente outra aba.'}
                    />
                ) : (
                    <Sequencia className="grid gap-2 md:grid-cols-2">
                        {femeas.data.map((f) => (
                            <ItemSequencia key={f.id} className="bg-card shadow-suave flex flex-wrap items-center gap-3 rounded-2xl p-3">
                                <Link
                                    href={route('animais.show', f.id)}
                                    className="bg-capim/70 text-mata dark:bg-mata dark:text-capim grid h-12 min-w-14 place-items-center rounded-xl px-2 text-lg font-extrabold"
                                >
                                    {f.brinco}
                                </Link>
                                <div className="min-w-0 flex-1">
                                    <p className="flex flex-wrap items-center gap-2">
                                        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', TONS[f.situacao.tom])}>
                                            {f.situacao.rotulo}
                                        </span>
                                        <span className="text-muted-foreground truncate text-sm">
                                            {[f.nome, f.raca, f.lote].filter(Boolean).join(' · ')}
                                        </span>
                                    </p>
                                    <p className="text-muted-foreground mt-1 text-sm">{f.situacao.detalhe}</p>
                                </div>
                                {(f.situacao.codigo === 'apta' || f.situacao.codigo === 'novilha') && (
                                    <Button size="sm" onClick={() => setModal({ tipo: 'cobertura', ids: [f.id] })}>
                                        <Syringe /> Inseminar
                                    </Button>
                                )}
                                {f.situacao.codigo === 'inseminada' && (
                                    <Button size="sm" variant="outline" onClick={() => setModal({ tipo: 'toque', ids: [f.id] })}>
                                        <Stethoscope /> Toque
                                    </Button>
                                )}
                                {f.situacao.codigo === 'prenhe' && (
                                    <Button size="sm" variant="outline" onClick={() => setModal({ tipo: 'parto', ids: [f.id] })}>
                                        <Baby /> Parto
                                    </Button>
                                )}
                            </ItemSequencia>
                        ))}
                    </Sequencia>
                )}
                <Paginacao pagina={femeas} />
            </section>

            {recentes.length > 0 && (
                <section className="mt-8">
                    <h2 className="mb-3 text-lg font-bold">Últimos registros</h2>
                    <ul className="bg-card shadow-suave divide-y rounded-2xl">
                        {recentes.map((e) => (
                            <li key={e.id} className="flex items-center gap-3 p-3">
                                <span className="text-muted-foreground w-20 shrink-0 text-sm">{fmtData(e.data)}</span>
                                <div className="min-w-0 flex-1 text-sm">
                                    <b>{e.tipo_rotulo}</b> ·{' '}
                                    {e.femea && (
                                        <Link href={route('animais.show', e.femea.id)} className="font-semibold hover:underline">
                                            {e.femea.brinco}
                                        </Link>
                                    )}
                                    <span className="text-muted-foreground">
                                        {e.resultado && ` · ${e.resultado}`}
                                        {e.semen && ` · ${e.semen}`}
                                        {e.protocolo && ` · ${e.protocolo}`}
                                        {e.responsavel && ` · ${e.responsavel}`}
                                        {e.previsao_parto && ` · parto previsto ${fmtData(e.previsao_parto)}`}
                                    </span>
                                    {e.bezerro && (
                                        <>
                                            {' '}
                                            · bezerro{' '}
                                            <Link href={route('animais.show', e.bezerro.id)} className="font-semibold hover:underline">
                                                {e.bezerro.brinco}
                                            </Link>
                                        </>
                                    )}
                                </div>
                                <Button variant="ghost" size="icon" aria-label="Excluir registro" onClick={() => setExcluir(e)}>
                                    <Trash2 className="text-terra" />
                                </Button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {modal?.tipo === 'cobertura' && <ModalCobertura opcoes={opcoes} iniciais={modal.ids} onFechar={() => setModal(null)} />}
            {modal?.tipo === 'toque' && <ModalToque opcoes={opcoes} iniciais={modal.ids} onFechar={() => setModal(null)} />}
            {modal?.tipo === 'parto' && <ModalParto opcoes={opcoes} inicial={modal.ids[0] ?? null} onFechar={() => setModal(null)} />}
            <Confirmar
                aberto={!!excluir}
                onFechar={() => setExcluir(null)}
                titulo={`Excluir ${excluir?.tipo_rotulo.toLowerCase()} de ${excluir?.femea?.brinco}?`}
                texto={excluir?.bezerro ? 'O bezerro continua no rebanho.' : 'A situação da vaca é recalculada.'}
                onConfirmar={() => {
                    if (excluir) router.delete(route('reproducao.destroy', excluir.id), { preserveScroll: true, onFinish: () => setExcluir(null) });
                }}
            />
        </AppLayout>
    );
}
