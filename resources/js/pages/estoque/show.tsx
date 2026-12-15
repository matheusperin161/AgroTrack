import { Sequencia } from '@/components/agro/animacoes';
import { Campo, Escolha, Selecao } from '@/components/agro/campo';
import { Confirmar } from '@/components/agro/confirmar';
import { Indicador, Selo } from '@/components/agro/indicador';
import { NivelEstoque } from '@/components/agro/nivel-estoque';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { data, hojeIso, moeda, numero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Opcao, SharedData } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { ArrowDownCircle, ArrowLeft, ArrowUpCircle, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ProdutoResumo } from './index';

type Props = {
    produto: ProdutoResumo & {
        fabricante: string | null;
        principio_ativo: string | null;
        fornecedor: string | null;
        dose_padrao: number | null;
        via_padrao: string | null;
        lotes: {
            id: number;
            lote_fabricante: string | null;
            validade: string | null;
            quantidade: number;
            custo_unitario: number;
            situacao: string | null;
        }[];
    };
    movimentos: {
        id: number;
        data: string;
        tipo: 'entrada' | 'saida';
        motivo: string;
        quantidade: number;
        custo_unitario: number;
        nota_fiscal: string | null;
        observacao: string | null;
        usuario: string | null;
        contato: string | null;
    }[];
    opcoes: { fornecedores: Opcao[]; lotes_animais: Opcao[]; motivos_saida: Record<string, string> };
};

export default function ProdutoShow({ produto: p, movimentos, opcoes }: Props) {
    const { auth } = usePage<SharedData>().props;
    const [modal, setModal] = useState<null | 'entrada' | 'saida'>(null);
    const [excluir, setExcluir] = useState(false);

    return (
        <AppLayout>
            <Head title={p.nome} />
            <div className="mb-5 flex items-center gap-3">
                <Link href={route('estoque.index')} className="bg-card shadow-suave grid size-12 place-items-center rounded-xl" aria-label="Voltar">
                    <ArrowLeft className="size-5" />
                </Link>
                <div className="min-w-0 flex-1">
                    <h1 className="text-2xl font-extrabold sm:text-3xl">{p.nome}</h1>
                    <p className="text-muted-foreground">{[p.categoria_rotulo, p.fabricante, p.principio_ativo].filter(Boolean).join(' · ')}</p>
                </div>
                <Button asChild variant="outline" className="hidden sm:inline-flex">
                    <Link href={route('estoque.edit', p.id)}>
                        <Pencil /> Editar
                    </Link>
                </Button>
                {auth.pode_gerenciar && (
                    <Button variant="outline" onClick={() => setExcluir(true)} aria-label="Excluir produto">
                        <Trash2 className="text-terra" />
                    </Button>
                )}
            </div>

            <div className="mb-6 grid grid-cols-2 gap-3">
                <Button size="lg" onClick={() => setModal('entrada')} className="h-16 text-lg">
                    <ArrowDownCircle className="!size-6" /> Entrada
                </Button>
                <Button size="lg" variant="escuro" onClick={() => setModal('saida')} className="h-16 text-lg">
                    <ArrowUpCircle className="!size-6" /> Saída
                </Button>
            </div>

            <Sequencia className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador
                    tom="mata"
                    rotulo="Saldo"
                    valor={
                        <>
                            {numero(p.saldo, 2)} <span className="text-lg">{p.unidade}</span>
                        </>
                    }
                    detalhe={<NivelEstoque saldo={p.saldo} minimo={p.estoque_minimo} className="mt-2 bg-white/20" />}
                />
                <Indicador rotulo="Valor em estoque" valor={moeda(p.valor)} detalhe={`custo médio ${moeda(p.custo_medio, 2)}/${p.unidade}`} />
                <Indicador
                    rotulo="Estoque mínimo"
                    valor={`${numero(p.estoque_minimo)} ${p.unidade}`}
                    tom={p.situacao === 'baixo' ? 'aviso' : 'branco'}
                />
                <Indicador
                    rotulo="Carência"
                    valor={p.carencia_dias ? `${p.carencia_dias} dias` : 'Sem carência'}
                    detalhe={p.dose_padrao ? `dose padrão ${numero(p.dose_padrao, 2)} ${p.unidade}` : undefined}
                    tom="capim"
                />
            </Sequencia>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
                <section className="cartao p-5">
                    <h2 className="mb-3 text-xl font-bold">Lotes do fabricante</h2>
                    {p.lotes.length === 0 ? (
                        <p className="text-muted-foreground">Nenhum lote. Registre uma entrada.</p>
                    ) : (
                        <ul className="space-y-2">
                            {p.lotes.map((l) => (
                                <li
                                    key={l.id}
                                    className={cn(
                                        'flex items-center justify-between rounded-xl p-3',
                                        l.quantidade <= 0
                                            ? 'opacity-50'
                                            : l.situacao === 'vencido'
                                              ? 'bg-terra-50 dark:bg-terra/15'
                                              : l.situacao === 'vencendo'
                                                ? 'bg-sol-50 dark:bg-sol/15'
                                                : 'bg-muted',
                                    )}
                                >
                                    <div>
                                        <div className="font-bold">{l.lote_fabricante ?? 'Sem número de lote'}</div>
                                        <div className="text-muted-foreground text-sm">Validade {data(l.validade)}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-extrabold">
                                            {numero(l.quantidade, 2)} {p.unidade}
                                        </div>
                                        {l.situacao === 'vencido' && l.quantidade > 0 && <Selo tom="alerta">Vencido</Selo>}
                                        {l.situacao === 'vencendo' && l.quantidade > 0 && <Selo tom="aviso">Vencendo</Selo>}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
                <section className="cartao p-5">
                    <h2 className="mb-3 text-xl font-bold">Movimentações</h2>
                    <ul className="divide-y">
                        {movimentos.map((m, i) => (
                            <motion.li
                                key={m.id}
                                initial={{ opacity: 0, x: 12 }}
                                animate={{ opacity: 1, x: 0, transition: { delay: i * 0.02 } }}
                                className="flex items-center gap-3 py-3"
                            >
                                <span
                                    className={cn(
                                        'grid size-10 shrink-0 place-items-center rounded-xl',
                                        m.tipo === 'entrada' ? 'bg-capim text-mata' : 'bg-muted',
                                    )}
                                >
                                    {m.tipo === 'entrada' ? <ArrowDownCircle className="size-5" /> : <ArrowUpCircle className="size-5" />}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="font-semibold">{m.motivo}</div>
                                    <div className="text-muted-foreground truncate text-sm">
                                        {data(m.data)}
                                        {m.nota_fiscal ? ` · NF ${m.nota_fiscal}` : ''}
                                        {m.contato ? ` · ${m.contato}` : ''}
                                        {m.observacao ? ` · ${m.observacao}` : ''}
                                    </div>
                                </div>
                                <div className={cn('text-right font-extrabold', m.tipo === 'entrada' ? 'text-broto-600' : '')}>
                                    {m.tipo === 'entrada' ? '+' : '−'}
                                    {numero(m.quantidade, 2)}
                                </div>
                            </motion.li>
                        ))}
                        {movimentos.length === 0 && <li className="text-muted-foreground py-3">Nenhuma movimentação.</li>}
                    </ul>
                </section>
            </div>

            <ModalMovimento tipo={modal} produto={p} opcoes={opcoes} onFechar={() => setModal(null)} />
            <Confirmar
                aberto={excluir}
                onFechar={() => setExcluir(false)}
                onConfirmar={() => router.delete(route('estoque.destroy', p.id))}
                titulo={`Excluir ${p.nome}?`}
                texto="O histórico é mantido e você pode desfazer logo em seguida."
            />
        </AppLayout>
    );
}

function ModalMovimento({
    tipo,
    produto: p,
    opcoes,
    onFechar,
}: {
    tipo: null | 'entrada' | 'saida';
    produto: Props['produto'];
    opcoes: Props['opcoes'];
    onFechar: () => void;
}) {
    const {
        data: d,
        setData,
        post,
        processing,
        errors,
        reset,
    } = useForm({
        quantidade: '',
        custo_unitario: p.custo_medio ? String(p.custo_medio) : '',
        lote_fabricante: '',
        validade: '',
        data: hojeIso(),
        nota_fiscal: '',
        contato_id: '',
        motivo: 'trato',
        produto_lote_id: '',
        lote_id: '',
        observacao: '',
        lancar_despesa: true,
        despesa_paga: true,
        vencimento: '',
    });
    const totalCompra = Number(d.quantidade || 0) * Number(d.custo_unitario || 0);
    if (!tipo) return null;
    const enviar = (e: React.FormEvent) => {
        e.preventDefault();
        post(route(tipo === 'entrada' ? 'estoque.entrada' : 'estoque.saida', p.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onFechar();
            },
        });
    };
    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">{tipo === 'entrada' ? 'Registrar entrada (compra)' : 'Registrar saída'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={enviar} className="space-y-4">
                    <Campo rotulo={`Quantidade (${p.unidade})`} obrigatorio erro={errors.quantidade}>
                        <Input
                            autoFocus
                            type="number"
                            inputMode="decimal"
                            step="0.001"
                            min={0}
                            value={d.quantidade}
                            onChange={(e) => setData('quantidade', e.target.value)}
                            className="text-2xl font-bold"
                        />
                    </Campo>
                    {tipo === 'entrada' ? (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Campo rotulo={`Custo por ${p.unidade} (R$)`} erro={errors.custo_unitario}>
                                <Input
                                    type="number"
                                    inputMode="decimal"
                                    step="0.0001"
                                    min={0}
                                    value={d.custo_unitario}
                                    onChange={(e) => setData('custo_unitario', e.target.value)}
                                />
                            </Campo>
                            <Campo rotulo="Nota fiscal" erro={errors.nota_fiscal}>
                                <Input value={d.nota_fiscal} onChange={(e) => setData('nota_fiscal', e.target.value)} />
                            </Campo>
                            <Campo rotulo="Lote do fabricante" erro={errors.lote_fabricante}>
                                <Input value={d.lote_fabricante} onChange={(e) => setData('lote_fabricante', e.target.value)} />
                            </Campo>
                            <Campo rotulo="Validade" erro={errors.validade}>
                                <Input type="date" value={d.validade} onChange={(e) => setData('validade', e.target.value)} />
                            </Campo>
                            <Campo rotulo="Fornecedor" erro={errors.contato_id} className="sm:col-span-2">
                                <Selecao value={d.contato_id} onChange={(e) => setData('contato_id', e.target.value)}>
                                    <option value="">Não informado</option>
                                    {opcoes.fornecedores.map((f) => (
                                        <option key={f.id} value={f.id}>
                                            {f.nome}
                                        </option>
                                    ))}
                                </Selecao>
                            </Campo>
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Campo rotulo="Motivo" erro={errors.motivo}>
                                <Selecao value={d.motivo} onChange={(e) => setData('motivo', e.target.value)}>
                                    {Object.entries(opcoes.motivos_saida).map(([k, v]) => (
                                        <option key={k} value={k}>
                                            {v}
                                        </option>
                                    ))}
                                </Selecao>
                            </Campo>
                            <Campo rotulo="Lote do produto" erro={errors.produto_lote_id} dica="Vazio = usa o que vence primeiro">
                                <Selecao value={d.produto_lote_id} onChange={(e) => setData('produto_lote_id', e.target.value)}>
                                    <option value="">Automático</option>
                                    {p.lotes
                                        .filter((l) => l.quantidade > 0)
                                        .map((l) => (
                                            <option key={l.id} value={l.id}>
                                                {l.lote_fabricante ?? 'Sem lote'} · {numero(l.quantidade, 2)}
                                            </option>
                                        ))}
                                </Selecao>
                            </Campo>
                            {d.motivo === 'trato' && (
                                <Campo rotulo="Para qual lote de animais" erro={errors.lote_id} className="sm:col-span-2">
                                    <Selecao value={d.lote_id} onChange={(e) => setData('lote_id', e.target.value)}>
                                        <option value="">Não informado</option>
                                        {opcoes.lotes_animais.map((l) => (
                                            <option key={l.id} value={l.id}>
                                                {l.nome}
                                            </option>
                                        ))}
                                    </Selecao>
                                </Campo>
                            )}
                        </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo rotulo="Data" erro={errors.data}>
                            <Input type="date" max={hojeIso()} value={d.data} onChange={(e) => setData('data', e.target.value)} />
                        </Campo>
                        <Campo rotulo="Observação" erro={errors.observacao}>
                            <Input value={d.observacao} onChange={(e) => setData('observacao', e.target.value)} />
                        </Campo>
                    </div>
                    {tipo === 'entrada' && (
                        <div className="cartao-capim space-y-3 p-4">
                            <Campo
                                rotulo={`Lançar também em Despesas?${totalCompra > 0 ? ` (${totalCompra.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})` : ''}`}
                            >
                                <Escolha
                                    valor={d.lancar_despesa ? 's' : 'n'}
                                    onChange={(v) => setData('lancar_despesa', v === 's')}
                                    opcoes={[
                                        { valor: 's', rotulo: 'Sim, lançar' },
                                        { valor: 'n', rotulo: 'Não' },
                                    ]}
                                />
                            </Campo>
                            {d.lancar_despesa && totalCompra <= 0 && (
                                <p className="text-sm font-semibold">Coloque o custo por {p.unidade} para lançar o valor da compra.</p>
                            )}
                            {d.lancar_despesa && totalCompra > 0 && (
                                <>
                                    <Escolha
                                        valor={d.despesa_paga ? 's' : 'n'}
                                        onChange={(v) => setData('despesa_paga', v === 's')}
                                        opcoes={[
                                            { valor: 's', rotulo: 'Já paguei' },
                                            { valor: 'n', rotulo: 'Vou pagar depois' },
                                        ]}
                                    />
                                    {!d.despesa_paga && (
                                        <Campo rotulo="Vencimento" erro={errors.vencimento}>
                                            <Input type="date" value={d.vencimento} onChange={(e) => setData('vencimento', e.target.value)} />
                                        </Campo>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                    <p className="text-muted-foreground text-sm">
                        Aplicações de vacinas e remédios dão baixa sozinhas quando registradas em Sanidade.
                    </p>
                    <Button type="submit" size="lg" className="w-full" disabled={processing}>
                        Salvar {tipo}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
