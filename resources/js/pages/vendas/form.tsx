import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Escolha, Interruptor, Selecao } from '@/components/agro/campo';
import { CampoContato, contatoNovo } from '@/components/agro/campo-contato';
import { Selo } from '@/components/agro/indicador';
import { Etapas } from '@/components/agro/wizard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { data as fmtData, hojeIso, kg, moeda, numero, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Opcao } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

type AnimalVenda = {
    id: number;
    brinco: string;
    brinco_cidasc: string | null;
    nome: string | null;
    sexo: 'M' | 'F';
    categoria: string | null;
    raca: string | null;
    lote_id: number | null;
    lote: string | null;
    peso: number | null;
    pesado_em: string | null;
    carencia: { produto: string; ate: string } | null;
};
type Props = {
    animais: AnimalVenda[];
    preSelecionados: number[];
    lotes: Opcao[];
    compradores: (Opcao & { tipo: string })[];
    padroes: { preco_arroba: number | null; rendimento: number; funrural: number };
    tipos: Record<string, string>;
    formas: Record<string, string>;
};

const n = (v: string | number | null | undefined) => Number(String(v ?? '').replace(',', '.')) || 0;

export default function NovaVenda({ animais, preSelecionados, lotes, compradores, padroes, tipos, formas }: Props) {
    const [etapa, setEtapa] = useState(0);
    const [filtro, setFiltro] = useState('');
    const [pesos, setPesos] = useState<Record<number, string>>(() => Object.fromEntries(animais.map((a) => [a.id, a.peso ? String(a.peso) : ''])));
    const f = useForm({
        data: hojeIso(),
        tipo_venda: 'rendimento_carcaca',
        comprador_nome: '',
        comprador_documento: '',
        comprador_cidade: '',
        ids: preSelecionados,
        preco_cabeca: '',
        preco_kg: '',
        preco_arroba: padroes.preco_arroba ? String(padroes.preco_arroba) : '',
        quebra_percentual: '3',
        peso_vivo_embarque_kg: '',
        peso_carcaca_fria_kg: '',
        rendimento_esperado: String(padroes.rendimento),
        funrural_percentual: String(padroes.funrural),
        desconto_frete: '',
        desconto_comissao: '',
        outros_descontos: '',
        bonificacoes: '',
        bonificacao_descricao: '',
        forma_pagamento: 'pix',
        prazo_dias: '0',
        gta: '',
        nota_fiscal: '',
        observacoes: '',
        confirmar_carencia: false,
    });
    const d = f.data;
    const sel = new Set(d.ids);
    const escolhidos = animais.filter((a) => sel.has(a.id));
    const emCarencia = escolhidos.filter((a) => a.carencia);
    const visiveis = useMemo(
        () =>
            animais.filter(
                (a) =>
                    !filtro || a.brinco.includes(filtro) || a.brinco_cidasc?.includes(filtro) || a.nome?.toLowerCase().includes(filtro.toLowerCase()),
            ),
        [animais, filtro],
    );
    const alternar = (id: number) => f.setData('ids', sel.has(id) ? d.ids.filter((x) => x !== id) : [...d.ids, id]);
    const grupoLote = (id: number) => {
        const ids = animais.filter((a) => a.lote_id === id).map((a) => a.id);
        const todos = ids.every((x) => sel.has(x));
        f.setData('ids', todos ? d.ids.filter((x) => !ids.includes(x)) : Array.from(new Set([...d.ids, ...ids])));
    };

    // mesmo cálculo do servidor (App\Services\Vendas::calcular)
    const calc = useMemo(() => {
        const qtd = escolhidos.length;
        const pesoFazenda = escolhidos.reduce((s, a) => s + n(pesos[a.id]), 0);
        let bruto = 0,
            embarque = 0,
            quebra = n(d.quebra_percentual),
            carcaca = 0,
            arrobas = 0;
        if (d.tipo_venda === 'cabeca') bruto = n(d.preco_cabeca) * qtd;
        else if (d.tipo_venda === 'peso_vivo') {
            embarque = d.peso_vivo_embarque_kg ? n(d.peso_vivo_embarque_kg) : pesoFazenda * (1 - quebra / 100);
            if (d.peso_vivo_embarque_kg && pesoFazenda) quebra = (1 - embarque / pesoFazenda) * 100;
            bruto = embarque * n(d.preco_kg);
        } else {
            carcaca = d.peso_carcaca_fria_kg ? n(d.peso_carcaca_fria_kg) : (pesoFazenda * n(d.rendimento_esperado)) / 100;
            arrobas = carcaca / 15;
            bruto = arrobas * n(d.preco_arroba);
        }
        bruto = Math.round(bruto * 100) / 100;
        const funrural = Math.round(bruto * n(d.funrural_percentual)) / 100;
        const liquido = bruto - funrural - n(d.desconto_frete) - n(d.desconto_comissao) - n(d.outros_descontos) + n(d.bonificacoes);
        return { qtd, pesoFazenda, embarque, quebra, carcaca, arrobas, bruto, funrural, liquido };
    }, [escolhidos, pesos, d]);

    const precoOk = d.tipo_venda === 'cabeca' ? n(d.preco_cabeca) > 0 : d.tipo_venda === 'peso_vivo' ? n(d.preco_kg) > 0 : n(d.preco_arroba) > 0;
    const podeAvancar = etapa === 0 ? d.ids.length > 0 && (emCarencia.length === 0 || d.confirmar_carencia) : etapa === 1 ? precoOk : true;
    f.transform((x) => ({ ...x, itens: x.ids.map((id) => ({ animal_id: id, peso_kg: pesos[id] ? n(pesos[id]) : null })) }));
    const salvar = () =>
        f.post(route('vendas.store'), {
            onError: (e) => {
                if (e.carencia || e.itens) setEtapa(0);
                else if (e.preco_arroba || e.preco_kg || e.preco_cabeca) setEtapa(1);
            },
        });

    const campo = (k: keyof typeof d, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, dica?: string) => (
        <Campo rotulo={rotulo} erro={f.errors[k as keyof typeof f.errors]} dica={dica}>
            <Input
                value={String(d[k])}
                onChange={(e) => f.setData(k, e.target.value as never)}
                inputMode="decimal"
                type="number"
                step="0.01"
                min={0}
                {...extra}
            />
        </Campo>
    );

    return (
        <AppLayout semBotao>
            <Head title="Nova venda" />
            <Cabecalho titulo="Nova venda" voltar={route('vendas.index')} />
            <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
                <div>
                    <Etapas etapas={['Animais', 'Preço e pesos', 'Descontos e dados']} atual={etapa} onIr={setEtapa} />
                    <AnimatePresence mode="wait">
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
                                    <div className="flex items-center justify-between">
                                        <motion.span
                                            key={d.ids.length}
                                            initial={{ scale: 1.25 }}
                                            animate={{ scale: 1 }}
                                            className="text-2xl font-extrabold"
                                        >
                                            {plural(d.ids.length, 'animal escolhido', 'animais escolhidos')}
                                        </motion.span>
                                        {d.ids.length > 0 && (
                                            <Button variant="ghost" size="sm" onClick={() => f.setData('ids', [])}>
                                                Limpar
                                            </Button>
                                        )}
                                    </div>
                                    {lotes.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {lotes.map((l) => {
                                                const ids = animais.filter((a) => a.lote_id === l.id);
                                                if (!ids.length) return null;
                                                const on = ids.every((a) => sel.has(a.id));
                                                return (
                                                    <button
                                                        key={l.id}
                                                        type="button"
                                                        onClick={() => grupoLote(l.id)}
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
                                    )}
                                    <div className="bg-muted flex h-12 items-center gap-2 rounded-xl px-4">
                                        <Search className="size-5" />
                                        <input
                                            value={filtro}
                                            onChange={(e) => setFiltro(e.target.value)}
                                            inputMode="numeric"
                                            placeholder="Brinco da fazenda ou CIDASC"
                                            className="flex-1 bg-transparent outline-none"
                                            aria-label="Filtrar animais"
                                        />
                                    </div>
                                    <div className="grid max-h-[26rem] gap-2 overflow-y-auto sm:grid-cols-2">
                                        {visiveis.map((a) => (
                                            <button
                                                key={a.id}
                                                type="button"
                                                onClick={() => alternar(a.id)}
                                                aria-pressed={sel.has(a.id)}
                                                className={cn(
                                                    'flex min-h-14 items-center gap-3 rounded-xl border-2 p-2 text-left transition',
                                                    sel.has(a.id) ? 'border-broto bg-capim-50 dark:bg-secondary' : 'border-input bg-card',
                                                    a.carencia && 'border-terra/50',
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'grid h-11 min-w-14 place-items-center rounded-lg px-2 font-extrabold',
                                                        sel.has(a.id) ? 'bg-broto text-white' : 'bg-muted',
                                                    )}
                                                >
                                                    {a.brinco}
                                                </span>
                                                <span className="min-w-0 flex-1 text-sm">
                                                    <span className="block truncate font-semibold">
                                                        {[a.categoria, a.raca].filter(Boolean).join(' · ') || (a.sexo === 'M' ? 'Macho' : 'Fêmea')}
                                                    </span>
                                                    <span className="text-muted-foreground">{a.peso ? kg(a.peso) : 'sem peso'}</span>
                                                    {a.carencia && (
                                                        <span className="text-terra block font-semibold">Carência até {fmtData(a.carencia.ate)}</span>
                                                    )}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                    {emCarencia.length > 0 && (
                                        <div className="bg-terra-50 dark:bg-terra/15 rounded-xl p-4">
                                            <p className="text-terra flex items-center gap-2 font-bold">
                                                <AlertTriangle className="size-5" /> {plural(emCarencia.length, 'animal está', 'animais estão')} em
                                                carência
                                            </p>
                                            <p className="text-sm">
                                                {emCarencia
                                                    .map((a) => `${a.brinco} (${a.carencia!.produto}, até ${fmtData(a.carencia!.ate)})`)
                                                    .join(', ')}
                                                . Animais em carência não podem ir para abate.
                                            </p>
                                            <div className="mt-2">
                                                <Interruptor
                                                    marcado={d.confirmar_carencia}
                                                    onChange={(v) => f.setData('confirmar_carencia', v)}
                                                    rotulo="Vender assim mesmo (não é para abate)"
                                                    descricao="Fica registrado na venda"
                                                />
                                            </div>
                                        </div>
                                    )}
                                    {(f.errors as Record<string, string>).carencia && (
                                        <p className="text-terra font-semibold">{(f.errors as Record<string, string>).carencia}</p>
                                    )}
                                    {(f.errors as Record<string, string>).itens && (
                                        <p className="text-terra font-semibold">{(f.errors as Record<string, string>).itens}</p>
                                    )}
                                </>
                            )}
                            {etapa === 1 && (
                                <>
                                    <Campo rotulo="Como vai vender">
                                        <Escolha
                                            valor={d.tipo_venda}
                                            colunas={1}
                                            onChange={(v) => f.setData('tipo_venda', v)}
                                            opcoes={Object.entries(tipos).map(([k, v]) => ({
                                                valor: k,
                                                rotulo: v,
                                                descricao:
                                                    k === 'cabeca'
                                                        ? 'Preço fixo por animal'
                                                        : k === 'peso_vivo'
                                                          ? 'Pesado na balança, com quebra de embarque'
                                                          : 'Frigorífico: paga pela carcaça (1 @ = 15 kg)',
                                            }))}
                                        />
                                    </Campo>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        {d.tipo_venda === 'cabeca' &&
                                            campo('preco_cabeca', 'Preço por cabeça (R$)', { autoFocus: true, className: 'text-xl font-bold' })}
                                        {d.tipo_venda === 'peso_vivo' && (
                                            <>
                                                {campo('preco_kg', 'Preço por kg vivo (R$)', { autoFocus: true, className: 'text-xl font-bold' })}
                                                {campo('quebra_percentual', 'Quebra de embarque (%)', { step: '0.1' }, 'Geralmente de 2% a 4%')}
                                                {campo('peso_vivo_embarque_kg', 'Peso de embarque (kg)', {}, 'Se já pesou no embarque, coloque aqui')}
                                            </>
                                        )}
                                        {d.tipo_venda === 'rendimento_carcaca' && (
                                            <>
                                                {campo('preco_arroba', 'Preço da arroba (R$)', { autoFocus: true, className: 'text-xl font-bold' })}
                                                {campo('rendimento_esperado', 'Rendimento esperado (%)', { step: '0.1' }, 'Para estimar a carcaça')}
                                                {campo(
                                                    'peso_carcaca_fria_kg',
                                                    'Peso de carcaça (kg)',
                                                    {},
                                                    'Coloque quando o frigorífico mandar o romaneio',
                                                )}
                                            </>
                                        )}
                                    </div>
                                    {d.tipo_venda !== 'cabeca' && (
                                        <div>
                                            <h3 className="mb-2 font-bold">Peso de cada animal (kg)</h3>
                                            <p className="text-muted-foreground mb-2 text-sm">
                                                Já vem com a última pesagem. Ajuste se pesou de novo.
                                            </p>
                                            <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                                                {escolhidos.map((a) => (
                                                    <label key={a.id} className="bg-muted flex items-center gap-2 rounded-xl p-2">
                                                        <span className="w-16 shrink-0 font-bold">{a.brinco}</span>
                                                        <Input
                                                            value={pesos[a.id] ?? ''}
                                                            onChange={(e) => setPesos((p) => ({ ...p, [a.id]: e.target.value }))}
                                                            type="number"
                                                            inputMode="decimal"
                                                            className="h-10"
                                                            aria-label={`Peso do ${a.brinco}`}
                                                        />
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                            {etapa === 2 && (
                                <>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        {campo('funrural_percentual', 'Funrural (%)', { step: '0.01' }, 'Confira a alíquota com seu contador')}
                                        {campo('desconto_frete', 'Frete (R$)')}
                                        {campo('desconto_comissao', 'Comissão (R$)')}
                                        {campo('outros_descontos', 'Outros descontos (R$)')}
                                        {campo('bonificacoes', 'Bonificação (R$)', {}, 'Ex.: prêmio por acabamento')}
                                        <Campo
                                            rotulo="Comprador / frigorífico"
                                            erro={f.errors.comprador_nome}
                                            dica={
                                                contatoNovo(d.comprador_nome, compradores) ? 'Comprador novo: será cadastrado ao salvar.' : undefined
                                            }
                                        >
                                            <CampoContato
                                                valor={d.comprador_nome}
                                                onChange={(v) => f.setData('comprador_nome', v)}
                                                opcoes={compradores}
                                                placeholder="Escolha ou digite o nome"
                                            />
                                        </Campo>
                                        {contatoNovo(d.comprador_nome, compradores) && (
                                            <>
                                                <Campo rotulo="CPF/CNPJ do comprador" erro={f.errors.comprador_documento}>
                                                    <Input
                                                        value={d.comprador_documento}
                                                        onChange={(e) => f.setData('comprador_documento', e.target.value)}
                                                        inputMode="numeric"
                                                        placeholder="Opcional"
                                                    />
                                                </Campo>
                                                <Campo rotulo="Cidade do comprador" erro={f.errors.comprador_cidade}>
                                                    <Input
                                                        value={d.comprador_cidade}
                                                        onChange={(e) => f.setData('comprador_cidade', e.target.value)}
                                                        placeholder="Opcional"
                                                    />
                                                </Campo>
                                            </>
                                        )}
                                        <Campo rotulo="Data da venda" erro={f.errors.data}>
                                            <Input type="date" max={hojeIso()} value={d.data} onChange={(e) => f.setData('data', e.target.value)} />
                                        </Campo>
                                        <Campo rotulo="Forma de pagamento">
                                            <Selecao value={d.forma_pagamento} onChange={(e) => f.setData('forma_pagamento', e.target.value)}>
                                                {Object.entries(formas).map(([k, v]) => (
                                                    <option key={k} value={k}>
                                                        {v}
                                                    </option>
                                                ))}
                                            </Selecao>
                                        </Campo>
                                        {campo('prazo_dias', 'Prazo para receber (dias)', { step: '1' }, '0 = à vista')}
                                        <Campo rotulo="GTA" erro={f.errors.gta}>
                                            <Input value={d.gta} onChange={(e) => f.setData('gta', e.target.value)} />
                                        </Campo>
                                        <Campo rotulo="Nota fiscal" erro={f.errors.nota_fiscal}>
                                            <Input value={d.nota_fiscal} onChange={(e) => f.setData('nota_fiscal', e.target.value)} />
                                        </Campo>
                                    </div>
                                    <p className="text-muted-foreground text-sm">
                                        Ao salvar, os animais saem do rebanho como vendidos e a receita entra no financeiro. Dá para cancelar depois.
                                    </p>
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
                                    <Button size="lg" className="flex-1" disabled={f.processing} onClick={salvar}>
                                        <Check /> Registrar venda
                                    </Button>
                                )}
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
                <aside className="lg:sticky lg:top-24 lg:self-start">
                    <div className="bg-mata shadow-elevada rounded-2xl p-5 text-white">
                        <div className="text-capim text-sm font-semibold">Valor líquido estimado</div>
                        <motion.div
                            key={Math.round(calc.liquido)}
                            initial={{ opacity: 0.4, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-3xl font-extrabold"
                        >
                            {moeda(calc.liquido)}
                        </motion.div>
                        <dl className="mt-3 space-y-1 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-capim/80">Animais</dt>
                                <dd className="font-semibold">{calc.qtd}</dd>
                            </div>
                            {calc.pesoFazenda > 0 && (
                                <div className="flex justify-between">
                                    <dt className="text-capim/80">Peso na fazenda</dt>
                                    <dd className="font-semibold">{kg(calc.pesoFazenda)}</dd>
                                </div>
                            )}
                            {d.tipo_venda === 'peso_vivo' && (
                                <div className="flex justify-between">
                                    <dt className="text-capim/80">Embarque ({numero(calc.quebra, 1)}% quebra)</dt>
                                    <dd className="font-semibold">{kg(calc.embarque)}</dd>
                                </div>
                            )}
                            {d.tipo_venda === 'rendimento_carcaca' && (
                                <div className="flex justify-between">
                                    <dt className="text-capim/80">Carcaça</dt>
                                    <dd className="font-semibold">
                                        {kg(calc.carcaca)} · {numero(calc.arrobas, 1)} @
                                    </dd>
                                </div>
                            )}
                            <div className="flex justify-between border-t border-white/15 pt-1">
                                <dt className="text-capim/80">Bruto</dt>
                                <dd className="font-semibold">{moeda(calc.bruto)}</dd>
                            </div>
                            {calc.funrural > 0 && (
                                <div className="flex justify-between">
                                    <dt className="text-capim/80">Funrural</dt>
                                    <dd>− {moeda(calc.funrural)}</dd>
                                </div>
                            )}
                        </dl>
                        {emCarencia.length > 0 && (
                            <Selo tom="alerta" className="mt-3">
                                {emCarencia.length} em carência
                            </Selo>
                        )}
                    </div>
                </aside>
            </div>
        </AppLayout>
    );
}
