import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Selecao } from '@/components/agro/campo';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconeBalanca, IconeBoi, IconeSeringa } from '@/components/agro/icones';
import { Selo } from '@/components/agro/indicador';
import { Paginacao } from '@/components/agro/paginacao';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { arroba, idade, kg, numero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { AnimalLista, Opcao, Paginado } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Download, FileSpreadsheet, FileText, MapPin, Plus, Search, SlidersHorizontal, Tag, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type Filtros = {
    busca?: string;
    status?: string;
    categoria?: string;
    sexo?: string;
    raca_id?: string;
    lote_id?: string;
    pasto_id?: string;
    ordem?: string;
};
type Props = {
    animais: Paginado<AnimalLista>;
    filtros: Filtros;
    opcoes: { racas: Opcao[]; lotes: Opcao[]; pastos: Opcao[]; categorias: Record<string, string>; status: Record<string, string> };
    totalGeral: number;
    totalAtivos: number;
};

export default function RebanhoIndex({ animais, filtros, opcoes, totalGeral, totalAtivos }: Props) {
    const [busca, setBusca] = useState(filtros.busca ?? '');
    const [maisFiltros, setMaisFiltros] = useState(false);
    const [sel, setSel] = useState<Set<number>>(new Set());
    const [acao, setAcao] = useState<null | 'pasto' | 'lote' | 'status'>(null);

    const aplicar = (novo: Partial<Filtros>) => {
        const f = Object.fromEntries(Object.entries({ ...filtros, ...novo }).filter(([, v]) => v !== '' && v !== undefined && v !== null));
        router.get(route('animais.index'), f, { preserveState: true, preserveScroll: true, replace: true });
    };

    useEffect(() => {
        if ((filtros.busca ?? '') === busca) return;
        const t = setTimeout(() => aplicar({ busca }), 350);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [busca]);

    const ids = useMemo(() => [...sel], [sel]);
    const alternar = (id: number) =>
        setSel((s) => {
            const n = new Set(s);
            if (n.has(id)) n.delete(id);
            else n.add(id);
            return n;
        });
    const todosMarcados = animais.data.length > 0 && animais.data.every((a) => sel.has(a.id));
    const filtrosAtivos =
        ['sexo', 'raca_id', 'lote_id', 'pasto_id'].filter((k) => filtros[k as keyof Filtros]).length +
        (filtros.status && filtros.status !== 'ativo' ? 1 : 0);
    const exportar = (formato: 'excel' | 'pdf') => (window.location.href = route('animais.exportar', { formato, ...filtros }));

    if (totalGeral === 0) {
        return (
            <AppLayout>
                <Head title="Rebanho" />
                <Cabecalho titulo="Rebanho" icone={<IconeBoi />} />
                <EstadoVazio
                    titulo="Nenhum animal ainda"
                    texto="Cadastre o primeiro animal ou importe sua planilha: o sistema reconhece as colunas automaticamente."
                    acoes={
                        <>
                            <Button asChild size="lg">
                                <Link href={route('animais.create')}>
                                    <Plus /> Cadastrar o primeiro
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
            <Head title="Rebanho" />
            <Cabecalho
                titulo="Rebanho"
                icone={<IconeBoi />}
                subtitulo={`${numero(totalAtivos)} ${totalAtivos === 1 ? 'animal ativo' : 'animais ativos'} no rebanho`}
                acoes={
                    <>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline">
                                    <Download /> Exportar
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl">
                                <DropdownMenuItem className="min-h-11 text-base" onSelect={() => exportar('excel')}>
                                    <FileSpreadsheet /> Planilha Excel
                                </DropdownMenuItem>
                                <DropdownMenuItem className="min-h-11 text-base" onSelect={() => exportar('pdf')}>
                                    <FileText /> PDF para imprimir
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button asChild variant="outline">
                            <Link href={route('importacao.create')}>
                                <Upload /> Importar
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={route('animais.create')}>
                                <Plus /> Novo animal
                            </Link>
                        </Button>
                    </>
                }
            />

            {/* Busca e filtros */}
            <div className="mb-4 flex gap-2">
                <div className="bg-card shadow-suave flex h-12 flex-1 items-center gap-2 rounded-xl px-4">
                    <Search className="text-muted-foreground size-5" />
                    <input
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Brinco (fazenda ou CIDASC) ou nome"
                        className="h-full flex-1 bg-transparent outline-none"
                        aria-label="Filtrar animais"
                    />
                    {busca && (
                        <button onClick={() => setBusca('')} aria-label="Limpar busca">
                            <X className="size-5" />
                        </button>
                    )}
                </div>
                <Button variant="outline" onClick={() => setMaisFiltros(true)} className="relative">
                    <SlidersHorizontal /> <span className="hidden sm:inline">Filtros</span>
                    {filtrosAtivos > 0 && (
                        <span className="bg-broto absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full text-xs text-white">
                            {filtrosAtivos}
                        </span>
                    )}
                </Button>
            </div>
            <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
                {[['', 'Todos'], ...Object.entries(opcoes.categorias)].map(([k, v]) => (
                    <button
                        key={k}
                        onClick={() => aplicar({ categoria: k })}
                        className={cn(
                            'min-h-11 shrink-0 rounded-full px-4 font-semibold transition-colors',
                            (filtros.categoria ?? '') === k ? 'bg-mata text-white' : 'bg-card shadow-suave hover:bg-capim',
                        )}
                    >
                        {v}
                    </button>
                ))}
            </div>

            {animais.data.length === 0 ? (
                <EstadoVazio
                    titulo="Nenhum animal encontrado"
                    texto="Tente mudar a busca ou os filtros."
                    acoes={
                        <Button variant="outline" onClick={() => router.get(route('animais.index'))}>
                            Limpar filtros
                        </Button>
                    }
                />
            ) : (
                <>
                    <div className="mb-2 flex items-center gap-3 px-1">
                        <label className="flex min-h-12 items-center gap-3 font-semibold">
                            <Checkbox
                                className="size-6"
                                checked={todosMarcados}
                                onCheckedChange={(v) => setSel(v ? new Set([...sel, ...animais.data.map((a) => a.id)]) : new Set())}
                            />
                            Selecionar todos desta página
                        </label>
                    </div>
                    <Sequencia className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" atraso={0.025}>
                        {animais.data.map((a) => (
                            <ItemSequencia key={a.id}>
                                <div
                                    className={cn(
                                        'cartao hover:shadow-elevada flex items-stretch overflow-hidden transition-shadow',
                                        sel.has(a.id) && 'ring-broto ring-3',
                                    )}
                                >
                                    <label className="hover:bg-capim-50 dark:hover:bg-secondary flex w-14 shrink-0 cursor-pointer items-center justify-center border-r">
                                        <Checkbox
                                            className="size-6"
                                            checked={sel.has(a.id)}
                                            onCheckedChange={() => alternar(a.id)}
                                            aria-label={`Selecionar ${a.brinco}`}
                                        />
                                    </label>
                                    <Link href={route('animais.show', a.id)} className="flex min-w-0 flex-1 items-center gap-3 p-3">
                                        <div
                                            className={cn(
                                                'grid h-14 min-w-16 place-items-center rounded-xl px-2 text-lg font-extrabold',
                                                a.sexo === 'F' ? 'bg-capim text-mata' : 'bg-mata text-white',
                                            )}
                                        >
                                            {a.brinco}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate font-bold">{a.nome || a.categoria_rotulo || 'Animal'}</span>
                                                {a.status !== 'ativo' && (
                                                    <Selo tom={a.status === 'vendido' ? 'verde' : 'alerta'}>{a.status_rotulo}</Selo>
                                                )}
                                            </div>
                                            <div className="text-muted-foreground truncate text-sm">
                                                {[
                                                    a.sexo === 'M' ? 'Macho' : 'Fêmea',
                                                    a.nome ? a.categoria_rotulo : null,
                                                    a.raca,
                                                    idade(a.idade_meses),
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </div>
                                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
                                                <span className="font-bold">{kg(a.peso_atual)}</span>
                                                {a.arrobas && <span className="text-muted-foreground">{arroba(a.arrobas)}</span>}
                                                {a.lote && (
                                                    <span className="text-muted-foreground inline-flex items-center gap-1">
                                                        <Tag className="size-3.5" />
                                                        {a.lote}
                                                    </span>
                                                )}
                                                {a.brinco_cidasc && <span className="text-muted-foreground">CIDASC {a.brinco_cidasc}</span>}
                                                {a.tatuagem && <span className="text-muted-foreground">Tatuagem {a.tatuagem}</span>}
                                            </div>
                                        </div>
                                        <ChevronRight className="text-muted-foreground size-5 shrink-0" />
                                    </Link>
                                </div>
                            </ItemSequencia>
                        ))}
                    </Sequencia>
                    <Paginacao pagina={animais} />
                </>
            )}

            {/* Barra de ações em lote */}
            <AnimatePresence>
                {sel.size > 0 && (
                    <motion.div
                        initial={{ y: 120 }}
                        animate={{ y: 0 }}
                        exit={{ y: 120 }}
                        className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-50 lg:right-28 lg:bottom-6 lg:left-[19rem]"
                    >
                        <div className="bg-mata shadow-elevada mx-auto flex max-w-4xl flex-wrap items-center gap-2 rounded-2xl p-3 text-white">
                            <span className="px-2 font-bold">
                                {sel.size} {sel.size === 1 ? 'selecionado' : 'selecionados'}
                            </span>
                            <div className="flex flex-1 flex-wrap justify-end gap-2">
                                <Button size="sm" variant="ghost" className="text-white hover:bg-white/10" asChild>
                                    <Link href={route('pesagens.rapida', { ids })}>
                                        <IconeBalanca /> Pesar
                                    </Link>
                                </Button>
                                <Button size="sm" variant="ghost" className="text-white hover:bg-white/10" asChild>
                                    <Link href={route('sanidade.create', { ids })}>
                                        <IconeSeringa /> Vacinar
                                    </Link>
                                </Button>
                                <Button size="sm" variant="ghost" className="text-white hover:bg-white/10" onClick={() => setAcao('pasto')}>
                                    <MapPin /> Pasto
                                </Button>
                                <Button size="sm" variant="ghost" className="text-white hover:bg-white/10" onClick={() => setAcao('lote')}>
                                    <Tag /> Lote
                                </Button>
                                <Button size="sm" variant="ghost" className="text-white hover:bg-white/10" onClick={() => setAcao('status')}>
                                    Status
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-white hover:bg-white/10"
                                    onClick={() => setSel(new Set())}
                                    aria-label="Limpar seleção"
                                >
                                    <X />
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AcaoLote
                acao={acao}
                ids={ids}
                opcoes={opcoes}
                onFechar={() => setAcao(null)}
                onFeito={() => {
                    setAcao(null);
                    setSel(new Set());
                }}
            />

            {/* Filtros avançados */}
            <Dialog open={maisFiltros} onOpenChange={setMaisFiltros}>
                <DialogContent className="rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-xl">Filtrar rebanho</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo rotulo="Situação">
                            <Selecao value={filtros.status ?? 'ativo'} onChange={(e) => aplicar({ status: e.target.value })}>
                                {Object.entries(opcoes.status).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                                <option value="todos">Todos</option>
                            </Selecao>
                        </Campo>
                        <Campo rotulo="Sexo">
                            <Selecao value={filtros.sexo ?? ''} onChange={(e) => aplicar({ sexo: e.target.value })}>
                                <option value="">Ambos</option>
                                <option value="M">Machos</option>
                                <option value="F">Fêmeas</option>
                            </Selecao>
                        </Campo>
                        {(['raca_id', 'lote_id', 'pasto_id'] as const).map((c) => (
                            <Campo key={c} rotulo={{ raca_id: 'Raça', lote_id: 'Lote', pasto_id: 'Pasto' }[c]}>
                                <Selecao value={filtros[c] ?? ''} onChange={(e) => aplicar({ [c]: e.target.value })}>
                                    <option value="">Todos</option>
                                    {opcoes[{ raca_id: 'racas', lote_id: 'lotes', pasto_id: 'pastos' }[c] as 'racas'].map((o) => (
                                        <option key={o.id} value={o.id}>
                                            {o.nome}
                                        </option>
                                    ))}
                                </Selecao>
                            </Campo>
                        ))}
                        <Campo rotulo="Ordenar por">
                            <Selecao value={filtros.ordem ?? 'brinco'} onChange={(e) => aplicar({ ordem: e.target.value })}>
                                <option value="brinco">Brinco</option>
                                <option value="recentes">Cadastrados recentemente</option>
                                <option value="idade">Mais velhos primeiro</option>
                            </Selecao>
                        </Campo>
                    </div>
                    <div className="mt-2 flex gap-2">
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => {
                                router.get(route('animais.index'));
                                setMaisFiltros(false);
                            }}
                        >
                            Limpar
                        </Button>
                        <Button className="flex-1" onClick={() => setMaisFiltros(false)}>
                            Ver resultados
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

function AcaoLote({
    acao,
    ids,
    opcoes,
    onFechar,
    onFeito,
}: {
    acao: null | 'pasto' | 'lote' | 'status';
    ids: number[];
    opcoes: Props['opcoes'];
    onFechar: () => void;
    onFeito: () => void;
}) {
    const [valor, setValor] = useState('');
    const [dataMov, setDataMov] = useState('');
    const [causa, setCausa] = useState('');
    const [enviando, setEnviando] = useState(false);
    useEffect(() => {
        setValor('');
        setCausa('');
    }, [acao]);
    if (!acao) return null;
    const titulos = { pasto: 'Mudar de pasto', lote: 'Mudar de lote', status: 'Mudar situação' };
    const lista =
        acao === 'pasto'
            ? opcoes.pastos.map((p) => [String(p.id), p.nome])
            : acao === 'lote'
              ? opcoes.lotes.map((p) => [String(p.id), p.nome])
              : Object.entries(opcoes.status);
    const enviar = () => {
        setEnviando(true);
        router.post(
            route('animais.lote'),
            {
                ids,
                acao,
                [`${acao}_id`]: acao !== 'status' ? valor : undefined,
                status: acao === 'status' ? valor : undefined,
                data: dataMov || undefined,
                causa: causa || undefined,
            },
            {
                preserveScroll: true,
                onSuccess: onFeito,
                onFinish: () => setEnviando(false),
            },
        );
    };
    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">
                        {titulos[acao]} · {ids.length} {ids.length === 1 ? 'animal' : 'animais'}
                    </DialogTitle>
                </DialogHeader>
                <div className="grid max-h-[50vh] gap-2 overflow-y-auto">
                    {lista.map(([k, v]) => (
                        <button
                            key={k}
                            onClick={() => setValor(k)}
                            className={cn(
                                'min-h-14 rounded-xl border-2 px-4 text-left font-semibold',
                                valor === k ? 'border-broto bg-capim-50 dark:bg-secondary' : 'border-input',
                            )}
                        >
                            {v}
                        </button>
                    ))}
                    {lista.length === 0 && (
                        <p className="text-muted-foreground">
                            Nenhum cadastrado.{' '}
                            <Link href={route('cadastros.index')} className="font-semibold underline">
                                Cadastrar agora
                            </Link>
                        </p>
                    )}
                </div>
                {acao === 'status' && ['morto', 'desaparecido', 'transferido'].includes(valor) && (
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Campo rotulo="Data">
                            <Input type="date" value={dataMov} onChange={(e) => setDataMov(e.target.value)} />
                        </Campo>
                        <Campo rotulo={valor === 'morto' ? 'Causa da morte' : 'Observação'}>
                            <Input value={causa} onChange={(e) => setCausa(e.target.value)} />
                        </Campo>
                    </div>
                )}
                {acao === 'status' && valor === 'vendido' && (
                    <p className="bg-sol-50 text-sol rounded-xl p-3 text-sm font-semibold">
                        Dica: o módulo de Vendas (próxima fase) vai registrar peso, valores e documentos da venda.
                    </p>
                )}
                <Button size="lg" disabled={!valor || enviando} onClick={enviar}>
                    Aplicar
                </Button>
            </DialogContent>
        </Dialog>
    );
}
