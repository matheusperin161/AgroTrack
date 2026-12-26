import { Aba, Abas } from '@/components/agro/abas';
import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { AnimalEscolhido, BuscaAnimal, type AnimalBusca } from '@/components/agro/busca-animal';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Escolha, Selecao } from '@/components/agro/campo';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconePrancheta } from '@/components/agro/icones';
import { IlustracaoCalendario } from '@/components/agro/ilustracoes';
import { Indicador, Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { data, hojeIso, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Opcao } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Play, Plus, X } from 'lucide-react';
import { useState } from 'react';

type ItemP = {
    id: number;
    titulo: string;
    data_prevista: string;
    atrasada: boolean;
    dias: number;
    animal: { id: number; brinco: string; nome: string | null; lote: string | null } | null;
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
    animais: AnimalBusca[];
};

function quando(g: Grupo) {
    const d = Math.round((new Date(g.data_prevista + 'T12:00').getTime() - new Date(new Date().toDateString()).getTime() - 432e5) / 864e5);
    if (d < 0) return `Atrasada há ${plural(-d, 'dia', 'dias')}`;
    if (d === 0) return 'Hoje';
    if (d === 1) return 'Amanhã';
    return `Em ${d} dias · ${data(g.data_prevista)}`;
}

export default function Pendencias({ grupos, calendario, resumo, lotes, loteId, animais }: Props) {
    const [aba, setAba] = useState('lista');
    const [nova, setNova] = useState(false);
    const botaoAdicionar = (
        <Button onClick={() => setNova(true)}>
            <Plus /> Adicionar tarefa
        </Button>
    );
    return (
        <AppLayout>
            <Head title="O que falta fazer" />
            <Cabecalho
                titulo="O que falta fazer"
                icone={<IconePrancheta />}
                voltar={route('sanidade.index')}
                subtitulo="O calendário sanitário entra sozinho. Adicione aqui as suas tarefas."
                acoes={
                    <>
                        {botaoAdicionar}
                        <Button asChild variant="outline">
                            <Link href={route('protocolos.index')}>Calendário sanitário</Link>
                        </Button>
                    </>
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
                            texto="Nenhuma vacina, manejo ou tarefa para os próximos 90 dias."
                            acoes={botaoAdicionar}
                        />
                    ) : (
                        <Sequencia className="space-y-3" atraso={0.04}>
                            {grupos.map((g) => (
                                <CartaoGrupo key={`${g.titulo}|${g.data_prevista}|${g.protocolo_id ?? 'manual'}`} g={g} />
                            ))}
                        </Sequencia>
                    )}
                </Aba>
                <Aba value="calendario">
                    <Calendario calendario={calendario} />
                </Aba>
            </Abas>
            {nova && <NovaTarefa lotes={lotes} animais={animais} onFechar={() => setNova(false)} />}
        </AppLayout>
    );
}

function NovaTarefa({ lotes, animais, onFechar }: { lotes: Opcao[]; animais: AnimalBusca[]; onFechar: () => void }) {
    const f = useForm({
        titulo: '',
        data_prevista: hojeIso(),
        para: 'fazenda' as 'fazenda' | 'lote' | 'animais',
        lote_id: '',
        animais: [] as number[],
    });
    const escolhidos = f.data.animais.map((id) => animais.find((a) => a.id === id)).filter((a): a is AnimalBusca => !!a);
    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">Adicionar tarefa</DialogTitle>
                </DialogHeader>
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        f.post(route('sanidade.pendencias.store'), { preserveScroll: true, onSuccess: onFechar });
                    }}
                >
                    <Campo rotulo="O que precisa ser feito?" id="titulo" obrigatorio erro={f.errors.titulo}>
                        <Input
                            id="titulo"
                            autoFocus
                            maxLength={120}
                            value={f.data.titulo}
                            onChange={(e) => f.setData('titulo', e.target.value)}
                            placeholder="Ex.: arrumar a cerca do pasto 2"
                        />
                    </Campo>
                    <Campo rotulo="Para quando?" id="data_prevista" obrigatorio erro={f.errors.data_prevista}>
                        <Input
                            id="data_prevista"
                            type="date"
                            min={hojeIso()}
                            value={f.data.data_prevista}
                            onChange={(e) => f.setData('data_prevista', e.target.value)}
                        />
                    </Campo>
                    <Campo rotulo="É para quem?" erro={f.errors.para}>
                        <Escolha
                            valor={f.data.para}
                            colunas={3}
                            onChange={(v) => f.setData('para', v)}
                            opcoes={[
                                { valor: 'fazenda', rotulo: 'Fazenda' },
                                { valor: 'lote', rotulo: 'Um lote' },
                                { valor: 'animais', rotulo: 'Animais' },
                            ]}
                        />
                    </Campo>
                    {f.data.para === 'lote' && (
                        <Campo rotulo="Lote" id="lote" erro={f.errors.lote_id}>
                            <Selecao id="lote" value={f.data.lote_id} onChange={(e) => f.setData('lote_id', e.target.value)}>
                                <option value="">Escolha</option>
                                {lotes.map((l) => (
                                    <option key={l.id} value={l.id}>
                                        {l.nome}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                    )}
                    {f.data.para === 'animais' && (
                        <Campo rotulo="Animais" id="animais" erro={f.errors.animais}>
                            <BuscaAnimal
                                id="animais"
                                animais={animais.filter((a) => !f.data.animais.includes(a.id))}
                                onEscolher={(a) => f.setData('animais', [...f.data.animais, a.id])}
                            />
                            {escolhidos.map((a) => (
                                <AnimalEscolhido
                                    key={a.id}
                                    animal={a}
                                    className="mt-2"
                                    onRemover={() =>
                                        f.setData(
                                            'animais',
                                            f.data.animais.filter((x) => x !== a.id),
                                        )
                                    }
                                />
                            ))}
                        </Campo>
                    )}
                    <Button type="submit" className="w-full" disabled={f.processing}>
                        <Plus /> Adicionar tarefa
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function CartaoGrupo({ g }: { g: Grupo }) {
    const [aberto, setAberto] = useState(false);
    const ids = g.itens.map((i) => i.id);
    const manual = g.protocolo_id === null;
    const daFazenda = g.itens.every((i) => !i.animal);
    const fazer = route('sanidade.create', {
        ids: g.itens.flatMap((i) => (i.animal ? [i.animal.id] : [])),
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
                            {quando(g)} · {daFazenda ? 'Tarefa da fazenda' : plural(g.itens.length, 'animal', 'animais')}
                        </span>
                    </span>
                    <ChevronDown className={cn('size-5 transition-transform', aberto && 'rotate-180')} />
                </button>
                <div className="flex gap-2">
                    {!manual && (
                        <Button asChild className="flex-1 sm:flex-none">
                            <Link href={fazer}>
                                <Play /> Fazer agora
                            </Link>
                        </Button>
                    )}
                    <Button
                        variant={manual ? 'default' : 'outline'}
                        className="flex-1 sm:flex-none"
                        onClick={() => router.post(route('sanidade.pendencias.concluir'), { ids }, { preserveScroll: true })}
                        title={manual ? 'Marcar como feita' : 'Já foi feito (sem registrar produto)'}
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
                                {i.animal ? (
                                    <Link href={route('animais.show', i.animal.id)} className="min-h-11 flex-1 content-center">
                                        <span className="font-bold">Brinco {i.animal.brinco}</span>
                                        {i.animal.nome && <span className="text-muted-foreground"> · {i.animal.nome}</span>}
                                        {i.animal.lote && <Selo className="ml-2">{i.animal.lote}</Selo>}
                                    </Link>
                                ) : (
                                    <span className="min-h-11 flex-1 content-center font-bold">Tarefa da fazenda</span>
                                )}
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
