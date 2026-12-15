import { Aba, Abas } from '@/components/agro/abas';
import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconePrancheta } from '@/components/agro/icones';
import { IlustracaoCalendario } from '@/components/agro/ilustracoes';
import { Indicador, Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Opcao } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { useState } from 'react';

type ItemP = {
    id: number;
    titulo: string;
    data_prevista: string;
    atrasada: boolean;
    dias: number;
    animal: { id: number; brinco: string; nome: string | null; lote: string | null };
    protocolo_id: number | null;
    acao: string | null;
};
type Grupo = {
    titulo: string;
    data_prevista: string;
    atrasada: boolean;
    protocolo_id: number | null;
    acao: string | null;
    produto_id: number | null;
    procedimento: string | null;
    itens: ItemP[];
};
type Props = {
    grupos: Grupo[];
    calendario: Record<string, number>;
    resumo: { atrasadas: number; hoje: number; semana: number; total: number };
    lotes: Opcao[];
    loteId: number | null;
};

function quando(g: Grupo) {
    const d = Math.round((new Date(g.data_prevista + 'T12:00').getTime() - new Date(new Date().toDateString()).getTime() - 432e5) / 864e5);
    if (d < 0) return `Atrasada há ${plural(-d, 'dia', 'dias')}`;
    if (d === 0) return 'Hoje';
    if (d === 1) return 'Amanhã';
    return `Em ${d} dias · ${data(g.data_prevista)}`;
}

export default function Pendencias({ grupos, calendario, resumo, lotes, loteId }: Props) {
    const [aba, setAba] = useState('lista');
    return (
        <AppLayout>
            <Head title="O que falta fazer" />
            <Cabecalho
                titulo="O que falta fazer"
                icone={<IconePrancheta />}
                voltar={route('sanidade.index')}
                subtitulo="Gerado automaticamente pelo calendário sanitário."
                acoes={
                    <Button asChild variant="outline">
                        <Link href={route('protocolos.index')}>Calendário sanitário</Link>
                    </Button>
                }
            />
            <Sequencia className="mb-5 grid grid-cols-3 gap-3">
                <Indicador tom={resumo.atrasadas ? 'alerta' : 'branco'} rotulo="Atrasadas" valor={resumo.atrasadas} />
                <Indicador tom={resumo.hoje ? 'aviso' : 'branco'} rotulo="Hoje" valor={resumo.hoje} />
                <Indicador rotulo="Próximos 7 dias" valor={resumo.semana} />
            </Sequencia>
            {lotes.length > 0 && (
                <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    {[{ id: 0, nome: 'Todos os lotes' }, ...lotes].map((l) => (
                        <button
                            key={l.id}
                            onClick={() => router.get(route('sanidade.pendencias'), { lote_id: l.id || undefined }, { preserveState: true })}
                            className={cn(
                                'min-h-11 shrink-0 rounded-full px-4 font-semibold',
                                (loteId ?? 0) === l.id ? 'bg-mata text-white' : 'bg-card shadow-suave',
                            )}
                        >
                            {l.nome}
                        </button>
                    ))}
                </div>
            )}
            <Abas
                valor={aba}
                onChange={setAba}
                id="pend"
                abas={[
                    { valor: 'lista', rotulo: 'Lista' },
                    { valor: 'calendario', rotulo: 'Calendário' },
                ]}
            >
                <Aba value="lista">
                    {grupos.length === 0 ? (
                        <EstadoVazio
                            ilustracao={<IlustracaoCalendario className="w-full" />}
                            titulo="Tudo em dia!"
                            texto="Nenhuma vacina ou manejo pendente para os próximos 90 dias."
                        />
                    ) : (
                        <Sequencia className="space-y-3" atraso={0.04}>
                            {grupos.map((g) => (
                                <CartaoGrupo key={g.titulo + g.data_prevista} g={g} />
                            ))}
                        </Sequencia>
                    )}
                </Aba>
                <Aba value="calendario">
                    <Calendario calendario={calendario} />
                </Aba>
            </Abas>
        </AppLayout>
    );
}

function CartaoGrupo({ g }: { g: Grupo }) {
    const [aberto, setAberto] = useState(false);
    const ids = g.itens.map((i) => i.id);
    const fazer = route('sanidade.create', {
        ids: g.itens.map((i) => i.animal.id),
        tipo: g.acao ?? undefined,
        pendencia_id: g.itens.length === 1 ? g.itens[0].id : undefined,
    });
    return (
        <ItemSequencia className={cn('cartao overflow-hidden', g.atrasada && 'ring-terra/40 ring-2')}>
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <button onClick={() => setAberto(!aberto)} className="flex min-h-12 flex-1 items-center gap-3 text-left" aria-expanded={aberto}>
                    <span
                        className={cn(
                            'grid size-12 shrink-0 place-items-center rounded-xl text-lg font-extrabold',
                            g.atrasada ? 'bg-terra text-white' : 'bg-capim text-mata',
                        )}
                    >
                        {g.itens.length}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block font-bold">{g.titulo}</span>
                        <span className={cn('text-sm font-semibold', g.atrasada ? 'text-terra' : 'text-muted-foreground')}>
                            {quando(g)} · {plural(g.itens.length, 'animal', 'animais')}
                        </span>
                    </span>
                    <ChevronDown className={cn('size-5 transition-transform', aberto && 'rotate-180')} />
                </button>
                <div className="flex gap-2">
                    <Button asChild className="flex-1 sm:flex-none">
                        <Link href={fazer}>
                            <Play /> Fazer agora
                        </Link>
                    </Button>
                    <Button
                        variant="outline"
                        className="flex-1 sm:flex-none"
                        onClick={() => router.post(route('sanidade.pendencias.concluir'), { ids }, { preserveScroll: true })}
                        title="Já foi feito (sem registrar produto)"
                    >
                        <Check /> Já fiz
                    </Button>
                </div>
            </div>
            <AnimatePresence>
                {aberto && (
                    <motion.ul
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        className="bg-muted/50 divide-y overflow-hidden"
                    >
                        {g.itens.map((i) => (
                            <li key={i.id} className="flex items-center gap-3 px-4 py-2">
                                <Link href={route('animais.show', i.animal.id)} className="min-h-11 flex-1 content-center">
                                    <span className="font-bold">Brinco {i.animal.brinco}</span>
                                    {i.animal.nome && <span className="text-muted-foreground"> · {i.animal.nome}</span>}
                                    {i.animal.lote && <Selo className="ml-2">{i.animal.lote}</Selo>}
                                </Link>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Marcar como feita"
                                    onClick={() => router.post(route('sanidade.pendencias.concluir'), { ids: [i.id] }, { preserveScroll: true })}
                                >
                                    <Check />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Cancelar pendência"
                                    onClick={() => router.post(route('sanidade.pendencias.cancelar', i.id), {}, { preserveScroll: true })}
                                >
                                    <X />
                                </Button>
                            </li>
                        ))}
                    </motion.ul>
                )}
            </AnimatePresence>
        </ItemSequencia>
    );
}

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function Calendario({ calendario }: { calendario: Record<string, number> }) {
    const [ref, setRef] = useState(() => {
        const d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), 1);
    });
    const inicio = ref.getDay();
    const dias = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    const hoje = new Date().toDateString();
    const iso = (d: number) => `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const atrasadas = Object.entries(calendario)
        .filter(([k]) => new Date(k + 'T23:59') < new Date())
        .reduce((s, [, v]) => s + v, 0);
    return (
        <div className="cartao p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))}
                    aria-label="Mês anterior"
                >
                    <ChevronLeft />
                </Button>
                <h3 className="text-lg font-bold capitalize">{ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h3>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))}
                    aria-label="Próximo mês"
                >
                    <ChevronRight />
                </Button>
            </div>
            {atrasadas > 0 && (
                <p className="text-terra mb-3 text-sm font-semibold">
                    {plural(atrasadas, 'tarefa atrasada', 'tarefas atrasadas')} de dias anteriores.
                </p>
            )}
            <div className="grid grid-cols-7 gap-1 text-center">
                {SEMANA.map((s) => (
                    <div key={s} className="text-muted-foreground py-1 text-xs font-bold">
                        {s}
                    </div>
                ))}
                {Array.from({ length: inicio }).map((_, i) => (
                    <div key={'v' + i} />
                ))}
                {Array.from({ length: dias }, (_, i) => i + 1).map((d) => {
                    const n = calendario[iso(d)] ?? 0;
                    const eHoje = new Date(ref.getFullYear(), ref.getMonth(), d).toDateString() === hoje;
                    const passado = new Date(iso(d) + 'T23:59') < new Date();
                    return (
                        <motion.div
                            key={d}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1, transition: { delay: d * 0.008 } }}
                            className={cn(
                                'flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-semibold',
                                eHoje && 'ring-mata ring-2',
                                n ? (passado ? 'bg-terra text-white' : 'bg-capim text-mata') : 'bg-muted/40',
                            )}
                        >
                            {d}
                            {n > 0 && <span className="text-[11px] leading-none font-extrabold">{n}</span>}
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
