import { CheckAnimado } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Selecao } from '@/components/agro/campo';
import { IconeBalanca } from '@/components/agro/icones';
import { LeitorCodigo } from '@/components/agro/leitor-codigo';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { arroba, data, gmd, hojeIso, kg, numero } from '@/lib/formato';
import { http, primeiroErro } from '@/lib/http';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Camera, CornerDownLeft, ListOrdered, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

type Animal = {
    id: number;
    brinco: string;
    nome: string | null;
    sexo: string;
    categoria: string | null;
    raca: string | null;
    status: string;
    ultimo_peso: number | null;
    ultima_data: string | null;
};
type Lancada = { id: number; brinco: string; peso_kg: number; arrobas: number | null; gmd: number | null; aviso: string | null };
type Props = {
    lotes: { id: number; nome: string; animais_count: number }[];
    pastos: { id: number; nome: string; animais_count: number }[];
    fila: string[];
    grupo: string;
    meta: number;
};

/**
 * Pesagem no curral: digite o brinco, Enter, digite o peso, Enter, próximo.
 * Preparado para balança/bastão RFID: qualquer leitor que "digita" (modo teclado) já funciona.
 */
export default function PesagemRapida({ lotes, pastos, fila: filaInicial, grupo, meta }: Props) {
    const rendimento = Number(usePage<SharedData>().props.propriedade?.rendimento_carcaca_padrao ?? 50) / 100;
    const [fila, setFila] = useState<string[]>(filaInicial);
    const [brinco, setBrinco] = useState(filaInicial[0] ?? '');
    const [peso, setPeso] = useState('');
    const [dataPesagem, setDataPesagem] = useState(hojeIso());
    const [animal, setAnimal] = useState<Animal | null>(null);
    const [erro, setErro] = useState<string | null>(null);
    const [lancadas, setLancadas] = useState<Lancada[]>([]);
    const [ultimo, setUltimo] = useState<Lancada | null>(null);
    const [carregando, setCarregando] = useState(false);
    const [camera, setCamera] = useState(false);
    const refBrinco = useRef<HTMLInputElement>(null);
    const refPeso = useRef<HTMLInputElement>(null);

    useEffect(() => {
        refBrinco.current?.focus();
    }, []);
    useEffect(() => {
        setFila(filaInicial);
        setBrinco(filaInicial[0] ?? '');
    }, [filaInicial]);

    const buscar = useCallback(async (b: string) => {
        if (!b.trim()) return;
        setErro(null);
        setCarregando(true);
        const r = await http<Animal & { mensagem?: string }>(route('pesagens.animal', { brinco: b.trim() }));
        setCarregando(false);
        if (!r.ok) {
            setAnimal(null);
            setErro(r.dados.mensagem ?? 'Animal não encontrado.');
            refBrinco.current?.select();
            return;
        }
        setAnimal(r.dados);
        setTimeout(() => refPeso.current?.focus(), 30);
    }, []);

    const salvar = async () => {
        if (!animal || !peso) return;
        setCarregando(true);
        const r = await http<Lancada>(route('pesagens.store'), {
            method: 'POST',
            corpo: { animal_id: animal.id, peso_kg: Number(peso.replace(',', '.')), data: dataPesagem, grupo_uuid: grupo },
        });
        setCarregando(false);
        if (!r.ok) {
            setErro(primeiroErro(r.dados));
            return;
        }
        if (navigator.vibrate) navigator.vibrate(60);
        setLancadas((l) => [r.dados, ...l]);
        setUltimo(r.dados);
        const restante = fila.filter((f) => f !== animal.brinco);
        setFila(restante);
        setAnimal(null);
        setPeso('');
        setBrinco(restante[0] ?? '');
        setTimeout(() => {
            refBrinco.current?.focus();
            refBrinco.current?.select();
        }, 30);
        setTimeout(() => setUltimo((u) => (u?.id === r.dados.id ? null : u)), 3500);
    };

    const desfazer = async (l: Lancada) => {
        const r = await http(route('pesagens.destroy', l.id), { method: 'DELETE' });
        if (r.ok) setLancadas((x) => x.filter((y) => y.id !== l.id));
    };

    const carregarFila = (tipo: 'lote_id' | 'pasto_id', id: string) =>
        id && router.get(route('pesagens.rapida'), { [tipo]: id }, { preserveState: false });
    const lido = useCallback(
        (c: string) => {
            setBrinco(c);
            buscar(c);
        },
        [buscar],
    );

    return (
        <AppLayout semBotao largura="normal">
            <Head title="Pesagem no curral" />
            <Cabecalho
                titulo="Pesagem no curral"
                icone={<IconeBalanca />}
                subtitulo="Brinco → Enter → peso → Enter. Pronto, próximo animal."
                voltar={route('pesagens.index')}
            />
            <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
                <div className="space-y-4">
                    <div className="cartao space-y-5 p-5 sm:p-7">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                buscar(brinco);
                            }}
                        >
                            <label htmlFor="brinco" className="text-mata dark:text-capim mb-2 block text-lg font-bold">
                                1. Brinco
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="brinco"
                                    ref={refBrinco}
                                    value={brinco}
                                    onChange={(e) => {
                                        setBrinco(e.target.value);
                                        setAnimal(null);
                                        setErro(null);
                                    }}
                                    inputMode="numeric"
                                    autoComplete="off"
                                    placeholder="Digite ou leia o brinco"
                                    className="border-input bg-card focus:border-broto h-16 min-w-0 flex-1 rounded-2xl border-3 px-5 text-3xl font-extrabold tracking-wide outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setCamera(true)}
                                    className="bg-capim text-mata dark:bg-secondary dark:text-capim grid size-16 shrink-0 place-items-center rounded-2xl"
                                    aria-label="Ler brinco com a câmera"
                                >
                                    <Camera className="size-7" />
                                </button>
                                <Button type="submit" className="h-16 px-5" disabled={!brinco || carregando} aria-label="Buscar animal">
                                    <CornerDownLeft className="!size-6" />
                                </Button>
                            </div>
                        </form>
                        <AnimatePresence mode="wait">
                            {erro && (
                                <motion.p
                                    key="e"
                                    initial={{ opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className="bg-terra-50 text-terra flex items-center gap-2 rounded-xl p-4 text-lg font-bold"
                                >
                                    <AlertTriangle /> {erro}
                                </motion.p>
                            )}
                            {animal && (
                                <motion.div
                                    key={animal.id}
                                    initial={{ opacity: 0, scale: 0.97 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="bg-capim-50 dark:bg-secondary flex items-center gap-4 rounded-2xl p-4"
                                >
                                    <span
                                        className={cn(
                                            'grid h-16 min-w-20 place-items-center rounded-xl px-2 text-2xl font-extrabold',
                                            animal.sexo === 'F' ? 'bg-capim text-mata' : 'bg-mata text-white',
                                        )}
                                    >
                                        {animal.brinco}
                                    </span>
                                    <div className="min-w-0">
                                        <div className="text-lg font-bold">
                                            {animal.nome ?? animal.categoria ?? 'Animal'}{' '}
                                            {animal.status !== 'ativo' && <span className="text-terra">({animal.status})</span>}
                                        </div>
                                        <div className="text-muted-foreground">{[animal.categoria, animal.raca].filter(Boolean).join(' · ')}</div>
                                        <div className="font-semibold">
                                            Último peso: {animal.ultimo_peso ? `${kg(animal.ultimo_peso)} em ${data(animal.ultima_data)}` : 'nenhum'}
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                salvar();
                            }}
                        >
                            <label
                                htmlFor="peso"
                                className={cn('mb-2 block text-lg font-bold', animal ? 'text-mata dark:text-capim' : 'text-muted-foreground')}
                            >
                                2. Peso (kg)
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="peso"
                                    ref={refPeso}
                                    value={peso}
                                    onChange={(e) => setPeso(e.target.value.replace(/[^\d.,]/g, ''))}
                                    disabled={!animal}
                                    inputMode="decimal"
                                    autoComplete="off"
                                    placeholder="0"
                                    className="border-input bg-card focus:border-broto h-20 min-w-0 flex-1 rounded-2xl border-3 px-5 text-5xl font-extrabold outline-none disabled:opacity-40"
                                />
                                <Button type="submit" className="h-20 px-6 text-xl" disabled={!animal || !peso || carregando}>
                                    Salvar
                                </Button>
                            </div>
                            {animal && peso && (
                                <p className="text-muted-foreground mt-2 text-lg">
                                    ≈ <b>{arroba((Number(peso.replace(',', '.')) * rendimento) / 15)}</b>
                                    {Number(peso.replace(',', '.')) >= meta && (
                                        <span className="text-broto-600 ml-2 font-bold">· Atingiu a meta de abate!</span>
                                    )}
                                </p>
                            )}
                        </form>
                        <AnimatePresence>
                            {ultimo && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className="bg-broto/10 flex items-center gap-4 rounded-2xl p-3"
                                >
                                    <CheckAnimado tamanho={52} />
                                    <div>
                                        <div className="text-lg font-extrabold">
                                            {ultimo.brinco}: {kg(ultimo.peso_kg)} salvo!
                                        </div>
                                        <div className="text-muted-foreground">
                                            {ultimo.gmd !== null ? `GMD desde a última pesagem: ${gmd(ultimo.gmd)}` : 'Primeira pesagem deste animal'}
                                        </div>
                                        {ultimo.aviso && <div className="text-sol font-semibold">{ultimo.aviso}</div>}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                    <div className="cartao grid gap-4 p-5 sm:grid-cols-3">
                        <Campo rotulo="Data da pesagem">
                            <input
                                type="date"
                                max={hojeIso()}
                                value={dataPesagem}
                                onChange={(e) => setDataPesagem(e.target.value)}
                                className="border-input bg-card h-12 w-full rounded-xl border-2 px-3"
                            />
                        </Campo>
                        <Campo rotulo="Pesar um lote">
                            <Selecao defaultValue="" onChange={(e) => carregarFila('lote_id', e.target.value)}>
                                <option value="">Escolha</option>
                                {lotes.map((l) => (
                                    <option key={l.id} value={l.id}>
                                        {l.nome} ({l.animais_count})
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                        <Campo rotulo="Pesar um pasto">
                            <Selecao defaultValue="" onChange={(e) => carregarFila('pasto_id', e.target.value)}>
                                <option value="">Escolha</option>
                                {pastos.map((l) => (
                                    <option key={l.id} value={l.id}>
                                        {l.nome} ({l.animais_count})
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                    </div>
                </div>
                <div className="space-y-4">
                    {fila.length > 0 && (
                        <div className="cartao p-5">
                            <h2 className="mb-3 flex items-center gap-2 font-bold">
                                <ListOrdered className="text-broto" /> Faltam {fila.length}
                            </h2>
                            <div className="flex flex-wrap gap-2">
                                {fila.slice(0, 40).map((f) => (
                                    <button
                                        key={f}
                                        onClick={() => {
                                            setBrinco(f);
                                            buscar(f);
                                        }}
                                        className={cn('min-h-11 rounded-xl px-3 font-bold', f === brinco ? 'bg-mata text-white' : 'bg-muted')}
                                    >
                                        {f}
                                    </button>
                                ))}
                                {fila.length > 40 && <span className="text-muted-foreground self-center">+{fila.length - 40}</span>}
                            </div>
                        </div>
                    )}
                    <div className="cartao p-5">
                        <h2 className="mb-3 font-bold">Lançadas agora ({lancadas.length})</h2>
                        {lancadas.length === 0 ? (
                            <p className="text-muted-foreground">As pesagens desta sessão aparecem aqui.</p>
                        ) : (
                            <ul className="divide-y">
                                {lancadas.map((l) => (
                                    <motion.li
                                        key={l.id}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="flex items-center gap-3 py-2.5"
                                    >
                                        <span className="bg-mata grid h-11 min-w-14 place-items-center rounded-lg px-2 font-bold text-white">
                                            {l.brinco}
                                        </span>
                                        <span className="flex-1">
                                            <b className="text-lg">{kg(l.peso_kg)}</b>{' '}
                                            <span className="text-muted-foreground text-sm">
                                                {l.gmd !== null ? `${numero(l.gmd, 3, 3)} kg/dia` : ''}
                                            </span>
                                        </span>
                                        <button
                                            onClick={() => desfazer(l)}
                                            className="text-muted-foreground hover:text-terra flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold"
                                            aria-label={`Desfazer pesagem do ${l.brinco}`}
                                        >
                                            <Undo2 className="size-4" /> Desfazer
                                        </button>
                                    </motion.li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
            <LeitorCodigo aberto={camera} onFechar={() => setCamera(false)} onLeitura={lido} />
        </AppLayout>
    );
}
