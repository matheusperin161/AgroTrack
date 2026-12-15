import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Escolha, Selecao } from '@/components/agro/campo';
import { CampoContato, contatoNovo } from '@/components/agro/campo-contato';
import { Confirmar } from '@/components/agro/confirmar';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { Indicador, Selo } from '@/components/agro/indicador';
import { LeitorCodigo } from '@/components/agro/leitor-codigo';
import { NumeroAnimado } from '@/components/agro/numero-animado';
import { Paginacao } from '@/components/agro/paginacao';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { data as fmtData, hojeIso, mesAno, moeda } from '@/lib/formato';
import { http } from '@/lib/http';
import { cn } from '@/lib/utils';
import type { Opcao, Paginado } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Receipt, ScanLine, Trash2, TriangleAlert } from 'lucide-react';
import { useCallback, useState } from 'react';

export type Despesa = {
    id: number;
    descricao: string;
    referencia: string | null;
    valor: number;
    data: string;
    vencimento: string | null;
    pago_em: string | null;
    categoria_id: number | null;
    categoria: string | null;
    funcionario_id: number | null;
    funcionario: string | null;
    contato_id: number | null;
    contato: string | null;
    lote_id: number | null;
    forma_pagamento: string | null;
    observacoes: string | null;
    automatica: boolean;
    quantidade: number | null;
};
type Opcoes = { categorias: Opcao[]; funcionarios: Opcao[]; contatos: Opcao[]; lotes: Opcao[]; formas: Record<string, string> };
type Props = {
    despesas: Paginado<Despesa>;
    filtros: { mes: string; categoria_id?: string; situacao?: string; busca?: string };
    resumo: { total: number; pago: number; a_pagar: number; vencidas: number };
    porCategoria: { nome: string; total: number }[];
    ultimosMeses: { mes: string; total: number }[];
    opcoes: Opcoes;
};
const CORES = ['#0B3D1E', '#4CAF50', '#8BC34A', '#C5A94D', '#B5734A', '#6A8D73', '#A3B18A', '#D9E7C4'];

function mudarMes(mes: string, delta: number) {
    const [a, m] = mes.split('-').map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function Despesas({ despesas, filtros, resumo, porCategoria, ultimosMeses, opcoes }: Props) {
    const [editando, setEditando] = useState<Despesa | null | 'nova' | 'ler'>(null);
    const [excluir, setExcluir] = useState<Despesa | null>(null);
    const filtrar = (f: Partial<Props['filtros']>) =>
        router.get(route('despesas.index'), { ...filtros, ...f }, { preserveState: true, preserveScroll: true });
    const max = Math.max(1, ...ultimosMeses.map((m) => m.total));

    return (
        <AppLayout>
            <Head title="Despesas" />
            <Cabecalho
                titulo="Despesas"
                icone={<Receipt />}
                subtitulo="Tudo o que sai do caixa da fazenda."
                acoes={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => setEditando('ler')}>
                            <ScanLine /> Ler boleto ou nota
                        </Button>
                        <Button onClick={() => setEditando('nova')}>
                            <Plus /> Nova despesa
                        </Button>
                    </div>
                }
            />

            <div className="mb-5 flex items-center justify-center gap-2">
                <Button variant="outline" size="icon" aria-label="Mês anterior" onClick={() => filtrar({ mes: mudarMes(filtros.mes, -1) })}>
                    <ChevronLeft />
                </Button>
                <h2 className="min-w-48 text-center text-xl font-extrabold capitalize">{mesAno(filtros.mes + '-01')}</h2>
                <Button variant="outline" size="icon" aria-label="Próximo mês" onClick={() => filtrar({ mes: mudarMes(filtros.mes, 1) })}>
                    <ChevronRight />
                </Button>
            </div>

            <Sequencia className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador
                    tom="mata"
                    rotulo="Total do mês"
                    valor={<NumeroAnimado valor={resumo.total} formatar={(n) => moeda(n, 0)} />}
                    className="col-span-2 lg:col-span-1"
                />
                <Indicador rotulo="Pago" valor={<NumeroAnimado valor={resumo.pago} formatar={(n) => moeda(n, 0)} />} />
                <Indicador
                    tom={resumo.a_pagar ? 'aviso' : 'branco'}
                    rotulo="A pagar"
                    valor={<NumeroAnimado valor={resumo.a_pagar} formatar={(n) => moeda(n, 0)} />}
                />
                <Indicador
                    tom={resumo.vencidas ? 'alerta' : 'branco'}
                    rotulo="Vencidas (todas)"
                    valor={<NumeroAnimado valor={resumo.vencidas} formatar={(n) => moeda(n, 0)} />}
                    className="col-span-2 sm:col-span-1"
                />
            </Sequencia>

            <div className="my-6 grid gap-4 lg:grid-cols-2">
                <section className="cartao p-5">
                    <h3 className="mb-3 font-bold">Por categoria</h3>
                    {porCategoria.length === 0 ? (
                        <p className="text-muted-foreground">Nada lançado neste mês.</p>
                    ) : (
                        <ul className="space-y-2.5">
                            {porCategoria.map((c, i) => (
                                <li key={c.nome}>
                                    <div className="flex justify-between text-sm font-semibold">
                                        <span>{c.nome}</span>
                                        <span>{moeda(c.total)}</span>
                                    </div>
                                    <div className="bg-muted mt-1 h-2.5 overflow-hidden rounded-full">
                                        <motion.div
                                            className="h-full rounded-full"
                                            style={{ background: CORES[i % CORES.length] }}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(c.total / resumo.total) * 100}%` }}
                                            transition={{ duration: 0.8, delay: i * 0.05 }}
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
                <section className="cartao p-5">
                    <h3 className="mb-3 font-bold">Últimos 6 meses</h3>
                    <div className="flex h-40 items-end gap-2">
                        {ultimosMeses.map((m, i) => (
                            <button
                                key={m.mes}
                                onClick={() => filtrar({ mes: m.mes })}
                                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                                aria-label={`${mesAno(m.mes + '-01')}: ${moeda(m.total)}`}
                            >
                                <span className="text-muted-foreground text-[11px] font-semibold">
                                    {m.total ? moeda(m.total / 1000, 1).replace('R$', '') + 'k' : ''}
                                </span>
                                <motion.span
                                    className={cn('w-full rounded-t-lg', m.mes === filtros.mes ? 'bg-mata' : 'bg-broto/70')}
                                    initial={{ height: 0 }}
                                    animate={{ height: `${Math.max(3, (m.total / max) * 100)}%` }}
                                    transition={{ delay: i * 0.06, duration: 0.6 }}
                                />
                                <span className="text-xs font-bold capitalize">
                                    {new Date(m.mes + '-15').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                                </span>
                            </button>
                        ))}
                    </div>
                </section>
            </div>

            <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                {[
                    ['', 'Todas'],
                    ['a_pagar', 'A pagar'],
                    ['pagas', 'Pagas'],
                ].map(([k, r]) => (
                    <button
                        key={k}
                        onClick={() => filtrar({ situacao: k || undefined })}
                        className={cn(
                            'min-h-11 shrink-0 rounded-full px-4 font-semibold',
                            (filtros.situacao ?? '') === k ? 'bg-mata text-white' : 'bg-card shadow-suave',
                        )}
                    >
                        {r}
                    </button>
                ))}
                <Selecao
                    value={filtros.categoria_id ?? ''}
                    onChange={(e) => filtrar({ categoria_id: e.target.value || undefined })}
                    className="h-11 w-auto min-w-52 shrink-0"
                    aria-label="Categoria"
                >
                    <option value="">Todas as categorias</option>
                    {opcoes.categorias.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.nome}
                        </option>
                    ))}
                </Selecao>
            </div>

            {despesas.data.length === 0 ? (
                <EstadoVazio
                    titulo="Nenhuma despesa"
                    texto="Lance aqui combustível, energia, manutenção... Compras do estoque e pagamentos de funcionários entram sozinhos."
                    acoes={
                        <Button onClick={() => setEditando('nova')}>
                            <Plus /> Lançar despesa
                        </Button>
                    }
                />
            ) : (
                <Sequencia className="space-y-2" atraso={0.02}>
                    {despesas.data.map((d) => {
                        const vencida = !d.pago_em && d.vencimento && d.vencimento < hojeIso();
                        return (
                            <ItemSequencia key={d.id} className="cartao flex items-center gap-3 p-4">
                                <button
                                    onClick={() => router.post(route('despesas.pagar', d.id), {}, { preserveScroll: true })}
                                    className={cn(
                                        'grid size-11 shrink-0 place-items-center rounded-xl border-2 transition',
                                        d.pago_em ? 'border-broto bg-broto text-white' : 'border-input',
                                    )}
                                    aria-label={d.pago_em ? 'Marcar como a pagar' : 'Marcar como paga'}
                                    title={d.pago_em ? 'Paga' : 'Marcar como paga'}
                                >
                                    {d.pago_em && <Check />}
                                </button>
                                <div className="min-w-0 flex-1">
                                    <div className="truncate font-bold">{d.descricao}</div>
                                    <div className="text-muted-foreground truncate text-sm">
                                        {fmtData(d.data)} · {d.categoria ?? 'Sem categoria'}
                                        {d.contato ? ` · ${d.contato}` : ''}
                                        {d.referencia ? ` · ${d.referencia}` : ''}
                                    </div>
                                    <div className="mt-1 flex flex-wrap gap-1">
                                        {!d.pago_em && (
                                            <Selo tom={vencida ? 'alerta' : 'aviso'}>
                                                {vencida ? 'Vencida' : 'Vence'} {fmtData(d.vencimento)}
                                            </Selo>
                                        )}
                                        {d.automatica && <Selo>{d.funcionario ? 'Funcionário' : 'Automática'}</Selo>}
                                    </div>
                                </div>
                                <div className="text-right text-lg font-extrabold whitespace-nowrap">{moeda(d.valor)}</div>
                                <div className="flex flex-col sm:flex-row">
                                    <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => setEditando(d)}>
                                        <Pencil />
                                    </Button>
                                    <Button variant="ghost" size="icon" aria-label="Excluir" onClick={() => setExcluir(d)}>
                                        <Trash2 className="text-terra" />
                                    </Button>
                                </div>
                            </ItemSequencia>
                        );
                    })}
                </Sequencia>
            )}
            <Paginacao pagina={despesas} />

            {editando && (
                <FormDespesa
                    key={typeof editando === 'string' ? editando : editando.id}
                    despesa={typeof editando === 'string' ? null : editando}
                    lerAoAbrir={editando === 'ler'}
                    opcoes={opcoes}
                    onFechar={() => setEditando(null)}
                />
            )}
            <Confirmar
                aberto={!!excluir}
                onFechar={() => setExcluir(null)}
                onConfirmar={() =>
                    excluir && router.delete(route('despesas.destroy', excluir.id), { preserveScroll: true, onSuccess: () => setExcluir(null) })
                }
                titulo="Excluir esta despesa?"
                texto={excluir ? `${excluir.descricao} · ${moeda(excluir.valor)}` : ''}
            />
        </AppLayout>
    );
}

type Leitura = {
    tipo: 'boleto' | 'conta' | 'nfce' | 'nfe' | 'desconhecido';
    descricao?: string;
    valor?: number | null;
    data?: string | null;
    vencimento?: string | null;
    pago?: boolean;
    forma_pagamento?: string;
    categoria_id?: number | null;
    fornecedor_nome?: string;
    fornecedor_documento?: string;
    referencia?: string;
    duplicada?: boolean;
    aviso?: string | null;
};
const NOME_LEITURA: Record<string, string> = {
    boleto: 'Boleto',
    conta: 'Conta de consumo / tributo',
    nfce: 'Cupom fiscal (NFC-e)',
    nfe: 'Nota fiscal (NF-e)',
};

function FormDespesa({
    despesa: d,
    opcoes,
    onFechar,
    lerAoAbrir = false,
}: {
    despesa: Despesa | null;
    opcoes: Opcoes;
    onFechar: () => void;
    lerAoAbrir?: boolean;
}) {
    const [novaCat, setNovaCat] = useState('');
    const [lendo, setLendo] = useState(lerAoAbrir);
    const [buscando, setBuscando] = useState(false);
    const [digitado, setDigitado] = useState('');
    const [leitura, setLeitura] = useState<Leitura | null>(null);
    const f = useForm({
        descricao: d?.descricao ?? '',
        valor: d ? String(d.valor) : '',
        data: d?.data ?? hojeIso(),
        categoria_id: d?.categoria_id ? String(d.categoria_id) : '',
        pago: d ? !!d.pago_em : true,
        vencimento: d?.vencimento ?? '',
        forma_pagamento: d?.forma_pagamento ?? '',
        funcionario_id: d?.funcionario_id ? String(d.funcionario_id) : '',
        contato_nome: d?.contato ?? '',
        contato_documento: '',
        referencia: d?.referencia ?? '',
        observacoes: d?.observacoes ?? '',
    });
    const salvar = (e: React.FormEvent) => {
        e.preventDefault();
        const op = { preserveScroll: true, onSuccess: onFechar };
        if (d) f.put(route('despesas.update', d.id), op);
        else f.post(route('despesas.store'), op);
    };
    const interpretar = useCallback(async (codigo: string) => {
        setBuscando(true);
        const r = await http<Leitura>(route('despesas.ler-codigo'), { method: 'POST', corpo: { codigo } });
        setBuscando(false);
        const l: Leitura = r.ok ? r.dados : { tipo: 'desconhecido', aviso: 'Não consegui ler esse código agora. Tente de novo.' };
        setLeitura(l);
        if (l.tipo === 'desconhecido') return;
        f.setData((x) => ({
            ...x,
            descricao: l.descricao ?? x.descricao,
            valor: l.valor ? l.valor.toFixed(2) : x.valor,
            data: l.data ?? x.data,
            pago: l.pago ?? x.pago,
            vencimento: l.vencimento ?? x.vencimento,
            forma_pagamento: l.forma_pagamento ?? x.forma_pagamento,
            categoria_id: l.categoria_id ? String(l.categoria_id) : x.categoria_id,
            contato_nome: l.fornecedor_nome ?? x.contato_nome,
            contato_documento: l.fornecedor_documento ?? x.contato_documento,
            referencia: l.referencia ?? x.referencia,
        }));
        setDigitado('');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const fecharLeitor = useCallback(() => setLendo(false), []);
    return (
        <Dialog open onOpenChange={(v) => !v && !lendo && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">{d ? 'Editar despesa' : 'Nova despesa'}</DialogTitle>
                </DialogHeader>
                <LeitorCodigo
                    aberto={lendo}
                    onFechar={fecharLeitor}
                    onLeitura={interpretar}
                    modo="documento"
                    titulo="Ler boleto ou nota"
                    descricao="Aponte para o código de barras do boleto ou para o QR code do cupom/nota. Deite o celular para boletos."
                />
                <form onSubmit={salvar} className="space-y-4">
                    {!d && (
                        <div className="bg-muted space-y-3 rounded-2xl p-3">
                            <Button type="button" size="lg" className="w-full" onClick={() => setLendo(true)} disabled={buscando}>
                                {buscando ? <Loader2 className="animate-spin" /> : <ScanLine />}{' '}
                                {buscando ? 'Lendo o código...' : 'Ler QR code ou código de barras'}
                            </Button>
                            <div className="flex gap-2">
                                <Input
                                    value={digitado}
                                    onChange={(e) => setDigitado(e.target.value)}
                                    placeholder="Ou cole a linha digitável / chave da nota"
                                    aria-label="Código do boleto ou chave da nota"
                                    inputMode="numeric"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={digitado.replace(/\D/g, '').length < 44 || buscando}
                                    onClick={() => interpretar(digitado)}
                                >
                                    Ler
                                </Button>
                            </div>
                            {leitura && (
                                <div
                                    className={cn(
                                        'rounded-xl p-3 text-sm',
                                        leitura.tipo === 'desconhecido' || leitura.duplicada
                                            ? 'bg-terra/10 text-terra'
                                            : 'bg-broto/15 text-mata dark:text-broto',
                                    )}
                                >
                                    {leitura.tipo !== 'desconhecido' && (
                                        <p className="font-semibold">
                                            <Check className="mr-1 inline size-4" />
                                            {NOME_LEITURA[leitura.tipo]} lido. Confira e salve.
                                        </p>
                                    )}
                                    {leitura.duplicada && (
                                        <p className="font-semibold">
                                            <TriangleAlert className="mr-1 inline size-4" />
                                            Este documento já foi lançado antes.
                                        </p>
                                    )}
                                    {leitura.aviso && <p>{leitura.aviso}</p>}
                                </div>
                            )}
                        </div>
                    )}
                    <Campo rotulo="O que foi pago" obrigatorio erro={f.errors.descricao}>
                        <Input
                            autoFocus
                            value={f.data.descricao}
                            onChange={(e) => f.setData('descricao', e.target.value)}
                            placeholder="Ex.: Diesel do trator"
                        />
                    </Campo>
                    <div className="grid grid-cols-2 gap-4">
                        <Campo rotulo="Valor (R$)" obrigatorio erro={f.errors.valor}>
                            <Input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min={0}
                                value={f.data.valor}
                                onChange={(e) => f.setData('valor', e.target.value)}
                                className="text-xl font-bold"
                            />
                        </Campo>
                        <Campo rotulo="Data" erro={f.errors.data}>
                            <Input type="date" value={f.data.data} onChange={(e) => f.setData('data', e.target.value)} />
                        </Campo>
                    </div>
                    <Campo rotulo="Categoria" erro={f.errors.categoria_id}>
                        <Selecao value={f.data.categoria_id} onChange={(e) => f.setData('categoria_id', e.target.value)}>
                            <option value="">Escolha</option>
                            {opcoes.categorias.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.nome}
                                </option>
                            ))}
                        </Selecao>
                    </Campo>
                    <div className="flex gap-2">
                        <Input
                            value={novaCat}
                            onChange={(e) => setNovaCat(e.target.value)}
                            placeholder="Ou crie uma categoria"
                            aria-label="Nova categoria"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            disabled={!novaCat}
                            onClick={() =>
                                router.post(
                                    route('despesas.categorias'),
                                    { nome: novaCat },
                                    { preserveState: true, preserveScroll: true, onSuccess: () => setNovaCat('') },
                                )
                            }
                        >
                            Criar
                        </Button>
                    </div>
                    <Campo rotulo="Já foi paga?">
                        <Escolha
                            valor={f.data.pago ? 's' : 'n'}
                            onChange={(v) => f.setData('pago', v === 's')}
                            opcoes={[
                                { valor: 's', rotulo: 'Sim, paga' },
                                { valor: 'n', rotulo: 'Não, a pagar' },
                            ]}
                        />
                    </Campo>
                    {!f.data.pago && (
                        <Campo rotulo="Vencimento" erro={f.errors.vencimento}>
                            <Input type="date" value={f.data.vencimento} onChange={(e) => f.setData('vencimento', e.target.value)} />
                        </Campo>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo rotulo="Forma de pagamento" erro={f.errors.forma_pagamento}>
                            <Selecao value={f.data.forma_pagamento} onChange={(e) => f.setData('forma_pagamento', e.target.value)}>
                                <option value="">Não informada</option>
                                {Object.entries(opcoes.formas).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                        <Campo
                            rotulo="Fornecedor / quem recebeu"
                            erro={f.errors.contato_nome}
                            dica={contatoNovo(f.data.contato_nome, opcoes.contatos) ? 'Novo: será cadastrado ao salvar.' : undefined}
                        >
                            <CampoContato valor={f.data.contato_nome} onChange={(v) => f.setData('contato_nome', v)} opcoes={opcoes.contatos} />
                        </Campo>
                        <Campo rotulo="Funcionário (se for mão de obra)" erro={f.errors.funcionario_id}>
                            <Selecao value={f.data.funcionario_id} onChange={(e) => f.setData('funcionario_id', e.target.value)}>
                                <option value="">Nenhum</option>
                                {opcoes.funcionarios.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.nome}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                        <Campo rotulo="Nota / referência" erro={f.errors.referencia}>
                            <Input value={f.data.referencia} onChange={(e) => f.setData('referencia', e.target.value)} />
                        </Campo>
                    </div>
                    <Button type="submit" size="lg" className="w-full" disabled={f.processing}>
                        <Check /> Salvar
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
