import { CheckAnimado } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Escolha, Interruptor, Selecao } from '@/components/agro/campo';
import { Selo } from '@/components/agro/indicador';
import { Etapas } from '@/components/agro/wizard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { data as fmtData, hojeIso, numero, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Opcao } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Scissors, Search, Syringe } from 'lucide-react';
import { useMemo, useState } from 'react';

type ProdutoOp = {
    id: number;
    nome: string;
    categoria: string;
    unidade: string;
    saldo: number;
    dose_padrao: number | null;
    via_padrao: string | null;
    carencia_dias: number;
    lotes: { id: number; rotulo: string; vencido: boolean }[];
};
type AnimalOp = { id: number; brinco: string; nome: string | null; sexo: 'M' | 'F'; lote_id: number | null; pasto_id: number | null };
type Props = {
    produtos: ProdutoOp[];
    procedimentos: Record<string, string>;
    vias: Record<string, string>;
    animais: AnimalOp[];
    lotes: Opcao[];
    pastos: Opcao[];
    preSelecionados: number[];
    preProduto: number | null;
    preProcedimento: string | null;
    tipoInicial: string | null;
};

export default function Registrar({
    produtos,
    procedimentos,
    vias,
    animais,
    lotes,
    pastos,
    preSelecionados,
    preProduto,
    preProcedimento,
    tipoInicial,
}: Props) {
    const tipo0 = preProcedimento || tipoInicial === 'procedimento' ? 'procedimento' : 'aplicacao';
    const prod0 = produtos.find((p) => p.id === preProduto);
    const { data, setData, post, processing, errors, transform } = useForm({
        tipo: tipo0 as 'aplicacao' | 'procedimento',
        ids: preSelecionados,
        data: hojeIso(),
        responsavel: '',
        observacao: '',
        produto_id: prod0 ? String(prod0.id) : '',
        produto_lote_id: '',
        dose: prod0?.dose_padrao ? String(prod0.dose_padrao) : '',
        via: prod0?.via_padrao ?? '',
        carencia_dias: prod0 ? String(prod0.carencia_dias) : '',
        permitir_negativo: false,
        procedimento: preProcedimento ?? '',
        diagnostico: '',
        resultado: '',
    });
    const [etapa, setEtapa] = useState(preSelecionados.length && (preProduto || preProcedimento) ? 2 : 0);
    const [filtro, setFiltro] = useState('');
    const [feito, setFeito] = useState(false);
    const produto = produtos.find((p) => String(p.id) === data.produto_id);
    const selecionados = new Set(data.ids);
    const consumo = produto && data.dose ? Number(data.dose) * data.ids.length : 0;
    const faltara = produto ? consumo > produto.saldo : false;

    const visiveis = useMemo(
        () => animais.filter((a) => !filtro || a.brinco.includes(filtro) || a.nome?.toLowerCase().includes(filtro.toLowerCase())),
        [animais, filtro],
    );
    const alternar = (id: number) => setData('ids', selecionados.has(id) ? data.ids.filter((x) => x !== id) : [...data.ids, id]);
    const adicionarGrupo = (campo: 'lote_id' | 'pasto_id', id: number) => {
        const doGrupo = animais.filter((a) => a[campo] === id).map((a) => a.id);
        const todos = doGrupo.every((x) => selecionados.has(x));
        setData('ids', todos ? data.ids.filter((x) => !doGrupo.includes(x)) : Array.from(new Set([...data.ids, ...doGrupo])));
    };
    const escolherProduto = (id: string) => {
        const p = produtos.find((x) => String(x.id) === id);
        setData((d) => ({
            ...d,
            produto_id: id,
            produto_lote_id: '',
            dose: p?.dose_padrao ? String(p.dose_padrao) : '',
            via: p?.via_padrao ?? '',
            carencia_dias: p ? String(p.carencia_dias) : '',
        }));
    };
    const podeAvancar =
        etapa === 0 ? (data.tipo === 'aplicacao' ? !!data.produto_id : !!data.procedimento) : etapa === 1 ? data.ids.length > 0 : true;
    transform((d) => ({ ...d, voltar: d.ids.length === 1 && preSelecionados.length === 1 ? 'animal' : undefined }));
    const salvar = () =>
        post(route('sanidade.store'), {
            onSuccess: () => setFeito(true),
            onError: (e) => {
                if (e.ids) setEtapa(1);
                else if (e.produto_id || e.procedimento) setEtapa(0);
            },
        });

    return (
        <AppLayout largura="estreita" semBotao>
            <Head title="Registrar manejo" />
            <Cabecalho titulo="Registrar manejo" voltar={route('sanidade.index')} />
            <Etapas etapas={['O que foi feito', 'Em quais animais', 'Detalhes']} atual={etapa} onIr={setEtapa} />
            <AnimatePresence mode="wait">
                {feito ? (
                    <motion.div
                        key="ok"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="cartao grid place-items-center gap-3 p-10 text-center"
                    >
                        <CheckAnimado />
                        <p className="text-xl font-bold">Registrado!</p>
                    </motion.div>
                ) : (
                    <motion.div
                        key={etapa}
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -24 }}
                        transition={{ duration: 0.2 }}
                        className="cartao space-y-5 p-5 sm:p-7"
                    >
                        {etapa === 0 && (
                            <>
                                <Escolha
                                    valor={data.tipo}
                                    onChange={(t) => setData('tipo', t)}
                                    opcoes={[
                                        { valor: 'aplicacao', rotulo: 'Vacina ou remédio', icone: <Syringe />, descricao: 'Dá baixa no estoque' },
                                        { valor: 'procedimento', rotulo: 'Procedimento', icone: <Scissors />, descricao: 'Castração, exame...' },
                                    ]}
                                />
                                {data.tipo === 'aplicacao' ? (
                                    produtos.length === 0 ? (
                                        <p className="text-muted-foreground">Nenhum medicamento no estoque. Cadastre em Estoque primeiro.</p>
                                    ) : (
                                        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Produto">
                                            {produtos.map((p) => (
                                                <button
                                                    type="button"
                                                    key={p.id}
                                                    role="radio"
                                                    aria-checked={data.produto_id === String(p.id)}
                                                    onClick={() => escolherProduto(String(p.id))}
                                                    className={cn(
                                                        'min-h-16 rounded-xl border-2 p-3 text-left transition',
                                                        data.produto_id === String(p.id)
                                                            ? 'border-broto bg-capim-50 ring-broto/30 dark:bg-secondary ring-4'
                                                            : 'border-input bg-card hover:border-broto/60',
                                                    )}
                                                >
                                                    <div className="font-bold">{p.nome}</div>
                                                    <div className="text-muted-foreground text-sm">
                                                        {p.categoria} · {numero(p.saldo, 2)} {p.unidade} em estoque
                                                        {p.carencia_dias ? ` · carência ${p.carencia_dias}d` : ''}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )
                                ) : (
                                    <Escolha
                                        valor={data.procedimento}
                                        onChange={(v) => setData('procedimento', v)}
                                        colunas={2}
                                        opcoes={Object.entries(procedimentos).map(([k, v]) => ({ valor: k, rotulo: v }))}
                                    />
                                )}
                                {(errors.produto_id || errors.procedimento) && (
                                    <p className="text-terra font-semibold">{errors.produto_id || errors.procedimento}</p>
                                )}
                            </>
                        )}
                        {etapa === 1 && (
                            <>
                                <div className="flex items-center justify-between">
                                    <motion.span
                                        key={data.ids.length}
                                        initial={{ scale: 1.3 }}
                                        animate={{ scale: 1 }}
                                        className="text-2xl font-extrabold"
                                    >
                                        {plural(data.ids.length, 'animal selecionado', 'animais selecionados')}
                                    </motion.span>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setData('ids', data.ids.length === animais.length ? [] : animais.map((a) => a.id))}
                                    >
                                        {data.ids.length === animais.length ? 'Limpar' : 'Todos'}
                                    </Button>
                                </div>
                                {lotes.length > 0 && (
                                    <div>
                                        <div className="mb-2 font-semibold">Por lote</div>
                                        <div className="flex flex-wrap gap-2">
                                            {lotes.map((l) => {
                                                const ids = animais.filter((a) => a.lote_id === l.id);
                                                const on = ids.length > 0 && ids.every((a) => selecionados.has(a.id));
                                                return (
                                                    <button
                                                        key={l.id}
                                                        type="button"
                                                        onClick={() => adicionarGrupo('lote_id', l.id)}
                                                        className={cn(
                                                            'min-h-11 rounded-full px-4 font-semibold',
                                                            on ? 'bg-mata text-white' : 'bg-muted',
                                                        )}
                                                    >
                                                        {l.nome} ({ids.length})
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                                {pastos.length > 0 && (
                                    <div>
                                        <div className="mb-2 font-semibold">Por pasto</div>
                                        <div className="flex flex-wrap gap-2">
                                            {pastos.map((l) => {
                                                const ids = animais.filter((a) => a.pasto_id === l.id);
                                                if (!ids.length) return null;
                                                const on = ids.every((a) => selecionados.has(a.id));
                                                return (
                                                    <button
                                                        key={l.id}
                                                        type="button"
                                                        onClick={() => adicionarGrupo('pasto_id', l.id)}
                                                        className={cn(
                                                            'min-h-11 rounded-full px-4 font-semibold',
                                                            on ? 'bg-mata text-white' : 'bg-muted',
                                                        )}
                                                    >
                                                        {l.nome} ({ids.length})
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                                <div>
                                    <div className="mb-2 font-semibold">Ou um por um</div>
                                    <div className="bg-muted mb-2 flex h-12 items-center gap-2 rounded-xl px-4">
                                        <Search className="size-5" />
                                        <input
                                            value={filtro}
                                            onChange={(e) => setFiltro(e.target.value)}
                                            inputMode="numeric"
                                            placeholder="Brinco"
                                            className="flex-1 bg-transparent outline-none"
                                            aria-label="Filtrar por brinco"
                                        />
                                    </div>
                                    <div className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
                                        {visiveis.map((a) => (
                                            <button
                                                key={a.id}
                                                type="button"
                                                onClick={() => alternar(a.id)}
                                                aria-pressed={selecionados.has(a.id)}
                                                className={cn(
                                                    'min-h-12 rounded-xl border-2 font-bold transition',
                                                    selecionados.has(a.id) ? 'border-broto bg-broto text-white' : 'border-input bg-card',
                                                )}
                                            >
                                                {a.brinco}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                {errors.ids && <p className="text-terra font-semibold">{errors.ids}</p>}
                            </>
                        )}
                        {etapa === 2 && (
                            <>
                                <div className="bg-capim/50 dark:bg-secondary rounded-xl p-4 font-semibold">
                                    {data.tipo === 'aplicacao' ? produto?.nome : procedimentos[data.procedimento]} em{' '}
                                    {plural(data.ids.length, 'animal', 'animais')}
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Campo rotulo="Data" erro={errors.data}>
                                        <Input type="date" max={hojeIso()} value={data.data} onChange={(e) => setData('data', e.target.value)} />
                                    </Campo>
                                    <Campo rotulo="Responsável" erro={errors.responsavel}>
                                        <Input
                                            value={data.responsavel}
                                            onChange={(e) => setData('responsavel', e.target.value)}
                                            placeholder="Quem aplicou"
                                        />
                                    </Campo>
                                    {data.tipo === 'aplicacao' && produto && (
                                        <>
                                            <Campo rotulo={`Dose por animal (${produto.unidade})`} obrigatorio erro={errors.dose}>
                                                <Input
                                                    type="number"
                                                    inputMode="decimal"
                                                    step="0.01"
                                                    min={0}
                                                    value={data.dose}
                                                    onChange={(e) => setData('dose', e.target.value)}
                                                    className="text-xl font-bold"
                                                />
                                            </Campo>
                                            <Campo rotulo="Via" erro={errors.via}>
                                                <Selecao value={data.via} onChange={(e) => setData('via', e.target.value)}>
                                                    <option value="">Não informada</option>
                                                    {Object.entries(vias).map(([k, v]) => (
                                                        <option key={k} value={k}>
                                                            {v}
                                                        </option>
                                                    ))}
                                                </Selecao>
                                            </Campo>
                                            <Campo rotulo="Carência (dias)" erro={errors.carencia_dias} dica="Veio da bula. Altere se precisar.">
                                                <Input
                                                    type="number"
                                                    inputMode="numeric"
                                                    min={0}
                                                    value={data.carencia_dias}
                                                    onChange={(e) => setData('carencia_dias', e.target.value)}
                                                />
                                            </Campo>
                                            <Campo rotulo="Lote do frasco" erro={errors.produto_lote_id} dica="Automático usa o que vence primeiro">
                                                <Selecao value={data.produto_lote_id} onChange={(e) => setData('produto_lote_id', e.target.value)}>
                                                    <option value="">Automático</option>
                                                    {produto.lotes.map((l) => (
                                                        <option key={l.id} value={l.id}>
                                                            {l.rotulo}
                                                            {l.vencido ? ' (VENCIDO)' : ''}
                                                        </option>
                                                    ))}
                                                </Selecao>
                                            </Campo>
                                        </>
                                    )}
                                    {data.tipo === 'procedimento' && (
                                        <>
                                            <Campo rotulo="Resultado" erro={errors.resultado}>
                                                <Input
                                                    value={data.resultado}
                                                    onChange={(e) => setData('resultado', e.target.value)}
                                                    placeholder={data.procedimento === 'exame' ? 'Ex.: negativo' : ''}
                                                />
                                            </Campo>
                                            <Campo rotulo="Diagnóstico / motivo" erro={errors.diagnostico}>
                                                <Input value={data.diagnostico} onChange={(e) => setData('diagnostico', e.target.value)} />
                                            </Campo>
                                        </>
                                    )}
                                </div>
                                {produto && consumo > 0 && (
                                    <div className={cn('rounded-xl p-4', faltara ? 'bg-terra-50 dark:bg-terra/15' : 'bg-muted')}>
                                        <div className="font-semibold">
                                            Vai usar {numero(consumo, 2)} {produto.unidade} · em estoque {numero(produto.saldo, 2)} {produto.unidade}
                                        </div>
                                        {Number(data.carencia_dias) > 0 && (
                                            <div className="text-muted-foreground text-sm">
                                                Carência até{' '}
                                                {fmtData(
                                                    new Date(new Date(data.data + 'T12:00').getTime() + Number(data.carencia_dias) * 864e5)
                                                        .toISOString()
                                                        .slice(0, 10),
                                                )}
                                            </div>
                                        )}
                                        {faltara && (
                                            <div className="mt-2">
                                                <Selo tom="alerta">Estoque insuficiente</Selo>
                                                <Interruptor
                                                    marcado={data.permitir_negativo}
                                                    onChange={(v) => setData('permitir_negativo', v)}
                                                    rotulo="Registrar mesmo assim"
                                                    descricao="O estoque fica negativo até você lançar a compra"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                                {Object.entries(errors)
                                    .filter(([k]) => ['quantidade', 'permitir_negativo'].includes(k))
                                    .map(([k, v]) => (
                                        <p key={k} className="text-terra font-semibold">
                                            {v}
                                        </p>
                                    ))}
                            </>
                        )}
                        <div className="flex gap-3 pt-2">
                            {etapa > 0 && (
                                <Button variant="outline" size="lg" onClick={() => setEtapa(etapa - 1)}>
                                    <ArrowLeft /> Voltar
                                </Button>
                            )}
                            {etapa < 2 ? (
                                <Button size="lg" className="flex-1" disabled={!podeAvancar} onClick={() => setEtapa(etapa + 1)}>
                                    Continuar <ArrowRight />
                                </Button>
                            ) : (
                                <Button size="lg" className="flex-1" disabled={processing} onClick={salvar}>
                                    <Check /> Salvar
                                </Button>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </AppLayout>
    );
}
