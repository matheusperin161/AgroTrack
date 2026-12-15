import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Escolha, Interruptor, Selecao } from '@/components/agro/campo';
import { Confirmar } from '@/components/agro/confirmar';
import { Indicador, Selo } from '@/components/agro/indicador';
import { Paginacao } from '@/components/agro/paginacao';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { data, hojeIso, moeda } from '@/lib/formato';
import type { Paginado } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { Banknote, Check, Pencil, Phone, UserMinus } from 'lucide-react';
import { useState } from 'react';
import type { Despesa } from '../despesas/index';

export type FuncionarioDados = {
    id: number;
    nome: string;
    funcao: string | null;
    telefone: string | null;
    tipo_contrato: string;
    contrato: string;
    salario: number | null;
    admissao: string | null;
    demissao: string | null;
    ativo: boolean;
    pago_mes: number;
    ultimo_pagamento: string | null;
    cpf?: string | null;
    pix?: string | null;
    observacoes?: string | null;
    dia_pagamento?: number | null;
};
type Props = {
    funcionario: FuncionarioDados;
    pagamentos: Paginado<Despesa>;
    totalAno: number;
    tipos: Record<string, string>;
    contratos: Record<string, string>;
    formas: Record<string, string>;
};

export default function FuncionarioShow({ funcionario: f, pagamentos, totalAno, tipos, contratos, formas }: Props) {
    const [editar, setEditar] = useState(false);
    const [desligar, setDesligar] = useState(false);
    const mesRef = new Date().toLocaleDateString('pt-BR', { month: '2-digit', year: 'numeric' });
    const p = useForm({
        tipo: f.tipo_contrato === 'diarista' ? 'diarias' : 'salario',
        valor: f.tipo_contrato === 'mensal' && f.salario ? String(f.salario) : '',
        quantidade: '',
        data: hojeIso(),
        referencia: mesRef,
        forma_pagamento: 'pix',
        observacoes: '',
    });
    const diarias = p.data.tipo === 'diarias';
    const setQtd = (q: string) =>
        p.setData((d) => ({ ...d, quantidade: q, valor: f.salario && q ? String(Math.round(Number(q) * f.salario * 100) / 100) : d.valor }));
    const pagar = (e: React.FormEvent) => {
        e.preventDefault();
        p.post(route('funcionarios.pagar', f.id), { preserveScroll: true, onSuccess: () => p.reset('observacoes', 'quantidade') });
    };

    return (
        <AppLayout>
            <Head title={f.nome} />
            <Cabecalho
                titulo={f.nome}
                voltar={route('funcionarios.index')}
                subtitulo={[f.funcao, f.contrato, f.admissao ? `desde ${data(f.admissao)}` : null].filter(Boolean).join(' · ')}
                acoes={
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setEditar(true)}>
                            <Pencil /> Editar
                        </Button>
                        {f.ativo && (
                            <Button variant="outline" onClick={() => setDesligar(true)} aria-label="Desligar">
                                <UserMinus className="text-terra" />
                            </Button>
                        )}
                    </div>
                }
            />
            {!f.ativo && (
                <p className="bg-terra-50 text-terra dark:bg-terra/15 mb-4 rounded-xl p-3 font-semibold">Desligado(a) em {data(f.demissao)}.</p>
            )}
            <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador
                    tom="mata"
                    rotulo={f.tipo_contrato === 'diarista' ? 'Diária' : 'Salário'}
                    valor={<span className="text-2xl">{f.salario ? moeda(f.salario) : '—'}</span>}
                    detalhe={f.dia_pagamento ? `paga todo dia ${f.dia_pagamento}` : undefined}
                />
                <Indicador rotulo="Pago este mês" valor={<span className="text-2xl">{moeda(f.pago_mes)}</span>} />
                <Indicador tom="capim" rotulo={`Pago em ${new Date().getFullYear()}`} valor={<span className="text-2xl">{moeda(totalAno)}</span>} />
                <Indicador
                    rotulo="Contato"
                    valor={
                        <span className="text-lg">
                            {f.telefone ? (
                                <a href={`tel:${f.telefone.replace(/\D/g, '')}`} className="inline-flex items-center gap-2">
                                    <Phone className="size-4" />
                                    {f.telefone}
                                </a>
                            ) : (
                                '—'
                            )}
                        </span>
                    }
                    detalhe={f.pix ? `Pix: ${f.pix}` : undefined}
                />
            </div>
            <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
                <form onSubmit={pagar} className="cartao space-y-4 p-5">
                    <h2 className="flex items-center gap-2 text-xl font-bold">
                        <Banknote className="text-broto" /> Registrar pagamento
                    </h2>
                    <Selecao value={p.data.tipo} onChange={(e) => p.setData('tipo', e.target.value)} aria-label="Tipo de pagamento">
                        {Object.entries(tipos).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </Selecao>
                    <div className="grid grid-cols-2 gap-3">
                        {diarias && (
                            <Campo rotulo="Quantos dias" erro={p.errors.quantidade}>
                                <Input
                                    type="number"
                                    inputMode="decimal"
                                    step="0.5"
                                    min={0}
                                    value={p.data.quantidade}
                                    onChange={(e) => setQtd(e.target.value)}
                                />
                            </Campo>
                        )}
                        <Campo rotulo="Valor (R$)" obrigatorio erro={p.errors.valor}>
                            <Input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min={0}
                                value={p.data.valor}
                                onChange={(e) => p.setData('valor', e.target.value)}
                                className="text-xl font-bold"
                            />
                        </Campo>
                        <Campo rotulo="Data" erro={p.errors.data}>
                            <Input type="date" value={p.data.data} onChange={(e) => p.setData('data', e.target.value)} />
                        </Campo>
                        <Campo rotulo="Referência" erro={p.errors.referencia}>
                            <Input value={p.data.referencia} onChange={(e) => p.setData('referencia', e.target.value)} placeholder="Ex.: 12/2026" />
                        </Campo>
                        <Campo rotulo="Forma" erro={p.errors.forma_pagamento}>
                            <Selecao value={p.data.forma_pagamento} onChange={(e) => p.setData('forma_pagamento', e.target.value)}>
                                {Object.entries(formas).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                    </div>
                    <p className="text-muted-foreground text-sm">O pagamento entra automaticamente em Despesas, como mão de obra.</p>
                    <Button type="submit" size="lg" className="w-full" disabled={p.processing}>
                        <Check /> Registrar pagamento
                    </Button>
                </form>
                <section className="cartao p-5">
                    <h2 className="mb-3 text-xl font-bold">Histórico de pagamentos</h2>
                    <ul className="divide-y">
                        {pagamentos.data.map((l, i) => (
                            <motion.li
                                key={l.id}
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0, transition: { delay: i * 0.02 } }}
                                className="flex items-center justify-between gap-3 py-3"
                            >
                                <div className="min-w-0">
                                    <div className="truncate font-semibold">{l.descricao}</div>
                                    <div className="text-muted-foreground text-sm">
                                        {data(l.data)}
                                        {l.referencia ? ` · ref. ${l.referencia}` : ''}
                                        {l.forma_pagamento ? ` · ${formas[l.forma_pagamento] ?? l.forma_pagamento}` : ''}
                                    </div>
                                </div>
                                <div className="font-extrabold whitespace-nowrap">{moeda(l.valor)}</div>
                            </motion.li>
                        ))}
                        {pagamentos.data.length === 0 && <li className="text-muted-foreground py-3">Nenhum pagamento ainda.</li>}
                    </ul>
                    <Paginacao pagina={pagamentos} />
                    {f.observacoes && <p className="text-muted-foreground mt-3 text-sm">{f.observacoes}</p>}
                    {f.cpf && <Selo className="mt-2">CPF {f.cpf}</Selo>}
                </section>
            </div>
            {editar && <FormFuncionario funcionario={f} contratos={contratos} onFechar={() => setEditar(false)} />}
            <Confirmar
                aberto={desligar}
                onFechar={() => setDesligar(false)}
                onConfirmar={() => router.delete(route('funcionarios.destroy', f.id))}
                titulo={`Desligar ${f.nome}?`}
                texto="A pessoa sai da lista de ativos com a data de hoje. Os pagamentos continuam no histórico."
                rotuloConfirmar="Sim, desligar"
            />
        </AppLayout>
    );
}

export function FormFuncionario({
    funcionario: f,
    contratos,
    onFechar,
}: {
    funcionario: FuncionarioDados | null;
    contratos: Record<string, string>;
    onFechar: () => void;
}) {
    const s = (v: unknown) => (v == null ? '' : String(v));
    const form = useForm({
        nome: s(f?.nome),
        funcao: s(f?.funcao),
        telefone: s(f?.telefone),
        cpf: s(f?.cpf),
        pix: s(f?.pix),
        tipo_contrato: f?.tipo_contrato ?? 'mensal',
        salario: s(f?.salario),
        dia_pagamento: s(f?.dia_pagamento),
        admissao: s(f?.admissao),
        demissao: s(f?.demissao),
        ativo: f?.ativo ?? true,
        observacoes: s(f?.observacoes),
    });
    const salvar = (e: React.FormEvent) => {
        e.preventDefault();
        if (f) form.put(route('funcionarios.update', f.id), { preserveScroll: true, onSuccess: onFechar });
        else form.post(route('funcionarios.store'));
    };
    const t = (
        k: 'nome' | 'funcao' | 'telefone' | 'cpf' | 'pix' | 'salario' | 'dia_pagamento' | 'admissao' | 'demissao',
        rotulo: string,
        extra: React.InputHTMLAttributes<HTMLInputElement> = {},
    ) => (
        <Campo rotulo={rotulo} erro={form.errors[k]}>
            <Input value={form.data[k]} onChange={(e) => form.setData(k, e.target.value)} {...extra} />
        </Campo>
    );
    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">{f ? 'Editar funcionário' : 'Novo funcionário'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={salvar} className="space-y-4">
                    {t('nome', 'Nome', { autoFocus: true, required: true })}
                    <Campo rotulo="Contrato">
                        <Escolha
                            valor={form.data.tipo_contrato}
                            colunas={3}
                            onChange={(v) => form.setData('tipo_contrato', v)}
                            opcoes={Object.entries(contratos).map(([k, v]) => ({ valor: k, rotulo: v }))}
                        />
                    </Campo>
                    <div className="grid grid-cols-2 gap-4">
                        {t('funcao', 'Função', { placeholder: 'Ex.: Capataz, tratorista' })}
                        {t('salario', form.data.tipo_contrato === 'diarista' ? 'Valor da diária (R$)' : 'Salário (R$)', {
                            type: 'number',
                            step: '0.01',
                            inputMode: 'decimal',
                        })}
                        {t('telefone', 'Telefone', { type: 'tel', inputMode: 'tel' })}
                        {t('pix', 'Chave Pix')}
                        {t('admissao', 'Admissão', { type: 'date' })}
                        {t('dia_pagamento', 'Dia do pagamento', { type: 'number', min: 1, max: 31, inputMode: 'numeric' })}
                        {t('cpf', 'CPF')}
                        {f && t('demissao', 'Saída', { type: 'date' })}
                    </div>
                    {f && <Interruptor marcado={form.data.ativo} onChange={(v) => form.setData('ativo', v)} rotulo="Funcionário ativo" />}
                    <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
                        <Check /> Salvar
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
