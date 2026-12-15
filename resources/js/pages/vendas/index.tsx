import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconeMoeda } from '@/components/agro/icones';
import { Indicador, Selo } from '@/components/agro/indicador';
import { NumeroAnimado } from '@/components/agro/numero-animado';
import { Paginacao } from '@/components/agro/paginacao';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data, moeda, numero, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import type { Paginado } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ChevronRight, Plus } from 'lucide-react';

export type VendaResumo = {
    id: number;
    data: string;
    comprador: string | null;
    tipo_venda: string;
    tipo_rotulo: string;
    status: string;
    quantidade_animais: number;
    valor_bruto: number;
    valor_liquido: number;
    arrobas: number | null;
    preco_arroba: number | null;
    vencimento: string | null;
    carencia_confirmada: boolean;
};
type Props = {
    vendas: Paginado<VendaResumo>;
    resumo: { ano: number; receita: number; cabecas: number; arrobas: number; preco_medio_arroba: number; a_receber: number };
};

export default function Vendas({ vendas, resumo }: Props) {
    return (
        <AppLayout>
            <Head title="Vendas" />
            <Cabecalho
                titulo="Vendas"
                icone={<IconeMoeda />}
                subtitulo="Venda por cabeça, por kg vivo ou por arroba."
                acoes={
                    <Button asChild>
                        <Link href={route('vendas.create')}>
                            <Plus /> Nova venda
                        </Link>
                    </Button>
                }
            />
            <Sequencia className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador
                    tom="mata"
                    rotulo={`Receita em ${resumo.ano}`}
                    valor={<NumeroAnimado valor={resumo.receita} formatar={(n) => moeda(n, 0)} />}
                    className="col-span-2 lg:col-span-1"
                />
                <Indicador rotulo="Cabeças vendidas" valor={<NumeroAnimado valor={resumo.cabecas} />} />
                <Indicador
                    rotulo="Preço médio da @"
                    valor={resumo.preco_medio_arroba ? moeda(resumo.preco_medio_arroba) : '—'}
                    detalhe={resumo.arrobas ? `${numero(resumo.arrobas, 1)} @ vendidas` : undefined}
                />
                <Indicador
                    tom={resumo.a_receber ? 'aviso' : 'capim'}
                    rotulo="A receber"
                    valor={<span className="text-2xl">{moeda(resumo.a_receber, 0)}</span>}
                    className="col-span-2 sm:col-span-1"
                />
            </Sequencia>
            <div className="mt-6">
                {vendas.data.length === 0 ? (
                    <EstadoVazio
                        titulo="Nenhuma venda ainda"
                        texto="Escolha os animais, informe o preço e o sistema calcula Funrural, frete e o valor líquido. Animais em carência são bloqueados."
                        acoes={
                            <Button asChild size="lg">
                                <Link href={route('vendas.create')}>
                                    <Plus /> Registrar primeira venda
                                </Link>
                            </Button>
                        }
                    />
                ) : (
                    <Sequencia className="space-y-2" atraso={0.03}>
                        {vendas.data.map((v) => (
                            <ItemSequencia key={v.id}>
                                <Link
                                    href={route('vendas.show', v.id)}
                                    className={cn('cartao flex items-center gap-3 p-4', v.status === 'cancelada' && 'opacity-60')}
                                >
                                    <span className="bg-capim text-mata grid size-14 shrink-0 place-items-center rounded-2xl text-center leading-none">
                                        <span className="text-xl font-extrabold">{v.quantidade_animais}</span>
                                        <span className="text-[10px] font-bold">cab.</span>
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="truncate font-bold">{v.comprador ?? 'Comprador não informado'}</div>
                                        <div className="text-muted-foreground truncate text-sm">
                                            {data(v.data)} · {v.tipo_rotulo}
                                            {v.arrobas ? ` · ${numero(v.arrobas, 1)} @` : ''}
                                        </div>
                                        <div className="mt-1 flex flex-wrap gap-1">
                                            {v.status === 'cancelada' && <Selo tom="alerta">Cancelada</Selo>}
                                            {v.vencimento && v.status !== 'cancelada' && <Selo tom="aviso">Receber {data(v.vencimento)}</Selo>}
                                            {v.carencia_confirmada && <Selo tom="alerta">Com carência</Selo>}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-lg font-extrabold">{moeda(v.valor_liquido)}</div>
                                        <div className="text-muted-foreground text-xs">{plural(v.quantidade_animais, 'animal', 'animais')}</div>
                                    </div>
                                    <ChevronRight className="text-muted-foreground size-5" />
                                </Link>
                            </ItemSequencia>
                        ))}
                    </Sequencia>
                )}
                <Paginacao pagina={vendas} />
            </div>
        </AppLayout>
    );
}
