import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { Indicador, Selo } from '@/components/agro/indicador';
import { Paginacao } from '@/components/agro/paginacao';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data, moeda } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Paginado } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ChevronRight, Phone, Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { FormFuncionario, type FuncionarioDados } from './show';

type Props = {
    funcionarios: Paginado<FuncionarioDados>;
    inativos: boolean;
    resumo: { ativos: number; folha_mensal: number; pago_mes: number };
    contratos: Record<string, string>;
};

export default function Funcionarios({ funcionarios, inativos, resumo, contratos }: Props) {
    const [novo, setNovo] = useState(false);
    return (
        <AppLayout>
            <Head title="Funcionários" />
            <Cabecalho
                titulo="Funcionários"
                icone={<Users />}
                subtitulo="Equipe da fazenda, salários, vales e diárias."
                acoes={
                    <Button onClick={() => setNovo(true)}>
                        <Plus /> Novo funcionário
                    </Button>
                }
            />
            <Sequencia className="mb-5 grid grid-cols-3 gap-3">
                <Indicador tom="mata" rotulo="Na equipe" valor={resumo.ativos} />
                <Indicador rotulo="Folha mensal" valor={<span className="text-2xl">{moeda(resumo.folha_mensal, 0)}</span>} detalhe="mensalistas" />
                <Indicador tom="capim" rotulo="Pago este mês" valor={<span className="text-2xl">{moeda(resumo.pago_mes, 0)}</span>} />
            </Sequencia>
            <div className="mb-4 flex gap-2">
                {[
                    [false, 'Ativos'],
                    [true, 'Desligados'],
                ].map(([v, r]) => (
                    <button
                        key={String(v)}
                        onClick={() => router.get(route('funcionarios.index'), { inativos: v ? 1 : undefined }, { preserveState: true })}
                        className={cn('min-h-11 rounded-full px-4 font-semibold', inativos === v ? 'bg-mata text-white' : 'bg-card shadow-suave')}
                    >
                        {r as string}
                    </button>
                ))}
            </div>
            {funcionarios.data.length === 0 ? (
                <EstadoVazio
                    titulo={inativos ? 'Ninguém desligado' : 'Nenhum funcionário'}
                    texto="Cadastre a equipe para controlar salários, vales e diárias. Cada pagamento já entra em Despesas."
                    acoes={
                        !inativos && (
                            <Button onClick={() => setNovo(true)}>
                                <Plus /> Cadastrar funcionário
                            </Button>
                        )
                    }
                />
            ) : (
                <Sequencia className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" atraso={0.03}>
                    {funcionarios.data.map((f) => (
                        <ItemSequencia key={f.id}>
                            <Link href={route('funcionarios.show', f.id)} className="cartao flex items-center gap-3 p-4">
                                <span className="bg-capim text-mata grid size-14 shrink-0 place-items-center rounded-2xl text-xl font-extrabold">
                                    {f.nome
                                        .split(' ')
                                        .map((p) => p[0])
                                        .slice(0, 2)
                                        .join('')}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="truncate font-bold">{f.nome}</div>
                                    <div className="text-muted-foreground truncate text-sm">
                                        {[
                                            f.funcao,
                                            f.contrato,
                                            f.salario ? `${moeda(f.salario)}${f.tipo_contrato === 'diarista' ? '/dia' : '/mês'}` : null,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </div>
                                    <div className="mt-1 flex flex-wrap gap-1">
                                        {f.pago_mes > 0 ? (
                                            <Selo tom="verde">Pago no mês: {moeda(f.pago_mes)}</Selo>
                                        ) : (
                                            f.ativo && <Selo tom="aviso">Nada pago este mês</Selo>
                                        )}
                                        {f.ultimo_pagamento && <Selo>Último: {data(f.ultimo_pagamento)}</Selo>}
                                    </div>
                                </div>
                                {f.telefone && (
                                    <a
                                        href={`tel:${f.telefone.replace(/\D/g, '')}`}
                                        onClick={(e) => e.stopPropagation()}
                                        className="bg-muted grid size-11 place-items-center rounded-xl"
                                        aria-label={`Ligar para ${f.nome}`}
                                    >
                                        <Phone className="size-5" />
                                    </a>
                                )}
                                <ChevronRight className="text-muted-foreground size-5" />
                            </Link>
                        </ItemSequencia>
                    ))}
                </Sequencia>
            )}
            <Paginacao pagina={funcionarios} />
            {novo && <FormFuncionario funcionario={null} contratos={contratos} onFechar={() => setNovo(false)} />}
        </AppLayout>
    );
}
