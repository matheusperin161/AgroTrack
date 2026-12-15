import { Cabecalho } from '@/components/agro/cabecalho';
import { Confirmar } from '@/components/agro/confirmar';
import { Indicador, Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data, kg, moeda, numero } from '@/lib/formato';
import { Head, Link, router } from '@inertiajs/react';
import { FileText, Undo2 } from 'lucide-react';
import { useState } from 'react';
import type { VendaResumo } from './index';

type Venda = VendaResumo &
    Record<string, unknown> & {
        gta: string | null;
        nota_fiscal: string | null;
        observacoes: string | null;
        preco_kg: number | null;
        preco_cabeca: number | null;
        peso_vivo_fazenda_kg: number | null;
        peso_vivo_embarque_kg: number | null;
        quebra_percentual: number | null;
        peso_carcaca_fria_kg: number | null;
        rendimento_carcaca: number | null;
        funrural_percentual: number | null;
        desconto_funrural: number;
        desconto_frete: number;
        desconto_comissao: number;
        outros_descontos: number;
        bonificacoes: number;
        bonificacao_descricao: string | null;
        itens: {
            id: number;
            animal_id: number;
            brinco: string;
            brinco_cidasc: string | null;
            sexo: string;
            raca: string | null;
            peso: number | null;
            valor: number;
        }[];
    };

export default function VendaShow({ venda: v }: { venda: Venda }) {
    const [cancelar, setCancelar] = useState(false);
    const linhas: [string, string | null, boolean?][] = [
        ['Peso vivo na fazenda', v.peso_vivo_fazenda_kg ? kg(v.peso_vivo_fazenda_kg) : null],
        [`Peso de embarque (quebra ${numero(v.quebra_percentual ?? 0, 1)}%)`, v.peso_vivo_embarque_kg ? kg(v.peso_vivo_embarque_kg) : null],
        [
            `Carcaça (rendimento ${numero(v.rendimento_carcaca ?? 0, 1)}%)`,
            v.peso_carcaca_fria_kg ? `${kg(v.peso_carcaca_fria_kg)} · ${numero(v.arrobas ?? 0, 2)} @` : null,
        ],
        ['Preço por cabeça', v.preco_cabeca ? moeda(v.preco_cabeca) : null],
        ['Preço por kg', v.preco_kg ? moeda(v.preco_kg) : null],
        ['Preço da arroba', v.preco_arroba ? moeda(v.preco_arroba) : null],
        ['Valor bruto', moeda(v.valor_bruto), true],
        [`(−) Funrural ${numero(v.funrural_percentual ?? 0, 2)}%`, v.desconto_funrural ? moeda(v.desconto_funrural) : null],
        ['(−) Frete', v.desconto_frete ? moeda(v.desconto_frete) : null],
        ['(−) Comissão', v.desconto_comissao ? moeda(v.desconto_comissao) : null],
        ['(−) Outros descontos', v.outros_descontos ? moeda(v.outros_descontos) : null],
        [`(+) Bonificação ${v.bonificacao_descricao ?? ''}`, v.bonificacoes ? moeda(v.bonificacoes) : null],
    ];
    return (
        <AppLayout>
            <Head title={`Venda ${data(v.data)}`} />
            <Cabecalho
                titulo={`Venda de ${data(v.data)}`}
                voltar={route('vendas.index')}
                subtitulo={[v.comprador ?? 'Comprador não informado', v.tipo_rotulo].join(' · ')}
                acoes={
                    <div className="flex gap-2">
                        <Button asChild variant="outline">
                            <a href={route('vendas.romaneio', v.id)}>
                                <FileText /> Romaneio PDF
                            </a>
                        </Button>
                        {v.status === 'concluida' && (
                            <Button variant="outline" onClick={() => setCancelar(true)}>
                                <Undo2 className="text-terra" /> Cancelar
                            </Button>
                        )}
                    </div>
                }
            />
            {v.status === 'cancelada' && (
                <p className="bg-terra-50 text-terra dark:bg-terra/15 mb-4 rounded-xl p-3 font-semibold">
                    Venda cancelada. Os animais voltaram para o rebanho.
                </p>
            )}
            {v.carencia_confirmada && (
                <p className="bg-sol-50 dark:bg-sol/15 mb-4 rounded-xl p-3 font-semibold">
                    Venda registrada com animal em carência, por confirmação.
                </p>
            )}
            <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador tom="mata" rotulo="Valor líquido" valor={<span className="text-2xl">{moeda(v.valor_liquido)}</span>} />
                <Indicador rotulo="Animais" valor={v.quantidade_animais} />
                <Indicador
                    rotulo="Média por animal"
                    valor={<span className="text-2xl">{moeda(v.valor_liquido / Math.max(1, v.quantidade_animais))}</span>}
                />
                <Indicador
                    tom={v.vencimento ? 'aviso' : 'capim'}
                    rotulo="Recebimento"
                    valor={<span className="text-xl">{v.vencimento ? data(v.vencimento) : 'À vista'}</span>}
                    detalhe={[v.gta && `GTA ${v.gta}`, v.nota_fiscal && `NF ${v.nota_fiscal}`].filter(Boolean).join(' · ') || undefined}
                />
            </div>
            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                <section className="cartao overflow-x-auto p-5">
                    <h2 className="mb-3 text-xl font-bold">Animais</h2>
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-muted-foreground border-b text-sm">
                                <th className="py-2">Brinco</th>
                                <th className="py-2">CIDASC</th>
                                <th className="py-2">Sexo</th>
                                <th className="py-2 text-right">Peso</th>
                                <th className="py-2 text-right">Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            {v.itens.map((i) => (
                                <tr key={i.id} className="border-b last:border-0">
                                    <td className="py-2.5 font-bold">
                                        <Link href={route('animais.show', i.animal_id)} className="underline-offset-2 hover:underline">
                                            {i.brinco}
                                        </Link>
                                    </td>
                                    <td className="text-muted-foreground py-2.5 text-sm">{i.brinco_cidasc ?? '—'}</td>
                                    <td className="py-2.5">{i.sexo === 'M' ? 'M' : 'F'}</td>
                                    <td className="py-2.5 text-right">{i.peso ? kg(i.peso) : '—'}</td>
                                    <td className="py-2.5 text-right font-semibold">{moeda(i.valor)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
                <section className="cartao p-5">
                    <h2 className="mb-3 text-xl font-bold">Cálculo</h2>
                    <dl className="divide-y">
                        {linhas
                            .filter(([, val]) => val)
                            .map(([r, val, forte]) => (
                                <div key={r} className="flex justify-between gap-3 py-2">
                                    <dt className={forte ? 'font-bold' : 'text-muted-foreground'}>{r}</dt>
                                    <dd className={forte ? 'font-bold' : 'font-semibold'}>{val}</dd>
                                </div>
                            ))}
                        <div className="flex justify-between gap-3 pt-3 text-lg">
                            <dt className="font-extrabold">Valor líquido</dt>
                            <dd className="text-broto-600 font-extrabold">{moeda(v.valor_liquido)}</dd>
                        </div>
                    </dl>
                    {v.observacoes && <p className="text-muted-foreground mt-3 text-sm">{v.observacoes}</p>}
                    {v.status === 'concluida' && (
                        <Selo tom="verde" className="mt-3">
                            Receita lançada no financeiro
                        </Selo>
                    )}
                </section>
            </div>
            <Confirmar
                aberto={cancelar}
                onFechar={() => setCancelar(false)}
                onConfirmar={() => router.post(route('vendas.cancelar', v.id))}
                titulo="Cancelar esta venda?"
                texto="Os animais voltam para o rebanho como ativos e a receita é apagada."
                rotuloConfirmar="Sim, cancelar venda"
            />
        </AppLayout>
    );
}
