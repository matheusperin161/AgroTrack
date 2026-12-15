import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconeCaixa } from '@/components/agro/icones';
import { IlustracaoCaixas } from '@/components/agro/ilustracoes';
import { Indicador, Selo } from '@/components/agro/indicador';
import { NivelEstoque } from '@/components/agro/nivel-estoque';
import { NumeroAnimado } from '@/components/agro/numero-animado';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data, moeda, numero } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

export type ProdutoResumo = {
    id: number;
    nome: string;
    categoria: string;
    categoria_rotulo: string;
    unidade: string;
    saldo: number;
    estoque_minimo: number;
    custo_medio: number;
    valor: number;
    carencia_dias: number;
    proxima_validade: string | null;
    situacao: 'ok' | 'baixo' | 'zerado';
    validade_situacao: 'ok' | 'vencendo' | 'vencido' | null;
    ativo: boolean;
};
type Props = {
    produtos: ProdutoResumo[];
    filtros: { categoria?: string; busca?: string };
    categorias: Record<string, string>;
    resumo: { valor_total: number; abaixo_minimo: number; vencendo: number; vencidos: number; total: number };
};

const CORES_CAT: Record<string, string> = {
    vacina: 'bg-[#e3f1df]',
    vermifugo: 'bg-[#efe7f6]',
    antibiotico: 'bg-[#fde8e3]',
    sal_mineral: 'bg-[#eef1f4]',
    racao: 'bg-[#fbf0d9]',
    suplemento: 'bg-[#f6ecdc]',
    silagem: 'bg-[#e6f0d3]',
    outros: 'bg-muted',
};
const EMOJI: Record<string, string> = {
    vacina: '💉',
    vermifugo: '🪱',
    antibiotico: '💊',
    sal_mineral: '🧂',
    racao: '🌾',
    suplemento: '🥣',
    silagem: '🌽',
    outros: '📦',
};

export default function EstoqueIndex({ produtos, filtros, categorias, resumo }: Props) {
    const [busca, setBusca] = useState(filtros.busca ?? '');
    useEffect(() => {
        if ((filtros.busca ?? '') === busca) return;
        const t = setTimeout(
            () => router.get(route('estoque.index'), { ...filtros, busca: busca || undefined }, { preserveState: true, replace: true }),
            350,
        );
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [busca]);

    return (
        <AppLayout>
            <Head title="Estoque" />
            <Cabecalho
                titulo="Estoque"
                icone={<IconeCaixa />}
                subtitulo="Vacinas, remédios, sal, ração e insumos."
                acoes={
                    <Button asChild>
                        <Link href={route('estoque.create')}>
                            <Plus /> Novo produto
                        </Link>
                    </Button>
                }
            />
            {resumo.total === 0 ? (
                <EstadoVazio
                    ilustracao={<IlustracaoCaixas className="w-full" />}
                    titulo="Estoque vazio"
                    texto="Cadastre vacinas, remédios e alimentos para saber o que tem, o que está vencendo e quanto vale."
                    acoes={
                        <Button asChild size="lg">
                            <Link href={route('estoque.create')}>
                                <Plus /> Cadastrar primeiro produto
                            </Link>
                        </Button>
                    }
                />
            ) : (
                <>
                    <Sequencia className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <Indicador
                            tom="mata"
                            rotulo="Valor total em estoque"
                            valor={<NumeroAnimado valor={resumo.valor_total} formatar={(n) => moeda(n, 0)} />}
                            icone={<IconeCaixa />}
                            className="col-span-2 lg:col-span-1"
                        />
                        <Indicador
                            tom={resumo.abaixo_minimo ? 'aviso' : 'branco'}
                            rotulo="Abaixo do mínimo"
                            valor={<NumeroAnimado valor={resumo.abaixo_minimo} />}
                            detalhe="hora de comprar"
                        />
                        <Indicador
                            tom={resumo.vencendo ? 'aviso' : 'branco'}
                            rotulo="Vencendo em 30 dias"
                            valor={<NumeroAnimado valor={resumo.vencendo} />}
                        />
                        <Indicador
                            tom={resumo.vencidos ? 'alerta' : 'branco'}
                            rotulo="Vencidos"
                            valor={<NumeroAnimado valor={resumo.vencidos} />}
                            detalhe="não usar"
                            className="col-span-2 sm:col-span-1"
                        />
                    </Sequencia>
                    <div className="my-5 flex flex-col gap-3 sm:flex-row">
                        <div className="bg-card shadow-suave flex h-12 flex-1 items-center gap-2 rounded-xl px-4 sm:max-w-sm">
                            <Search className="text-muted-foreground size-5" />
                            <input
                                value={busca}
                                onChange={(e) => setBusca(e.target.value)}
                                placeholder="Buscar produto"
                                className="h-full flex-1 bg-transparent outline-none"
                                aria-label="Buscar produto"
                            />
                        </div>
                        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                            {[['', 'Todos'], ...Object.entries(categorias)].map(([k, v]) => (
                                <button
                                    key={k}
                                    onClick={() =>
                                        router.get(route('estoque.index'), { ...filtros, categoria: k || undefined }, { preserveState: true })
                                    }
                                    className={cn(
                                        'min-h-11 shrink-0 rounded-full px-4 font-semibold',
                                        (filtros.categoria ?? '') === k ? 'bg-mata text-white' : 'bg-card shadow-suave',
                                    )}
                                >
                                    {v}
                                </button>
                            ))}
                        </div>
                    </div>
                    <Sequencia className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" atraso={0.03}>
                        {produtos.map((p) => (
                            <ItemSequencia key={p.id} whileHover={{ y: -3 }}>
                                <Link href={route('estoque.show', p.id)} className="cartao block p-4">
                                    <div className="flex items-start gap-3">
                                        <motion.span
                                            whileHover={{ rotate: [0, -8, 8, 0] }}
                                            className={cn('grid size-14 shrink-0 place-items-center rounded-2xl text-2xl', CORES_CAT[p.categoria])}
                                            aria-hidden
                                        >
                                            {EMOJI[p.categoria]}
                                        </motion.span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="leading-snug font-bold">{p.nome}</h3>
                                                <ChevronRight className="text-muted-foreground size-5 shrink-0" />
                                            </div>
                                            <div className="text-muted-foreground text-sm">
                                                {p.categoria_rotulo}
                                                {p.carencia_dias > 0 && ` · carência ${p.carencia_dias} dias`}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-3 flex items-end justify-between">
                                        <div>
                                            <span className="text-2xl font-extrabold">{numero(p.saldo, 2)}</span>{' '}
                                            <span className="text-muted-foreground font-semibold">{p.unidade}</span>
                                        </div>
                                        <div className="text-muted-foreground text-sm font-semibold">{moeda(p.valor)}</div>
                                    </div>
                                    <NivelEstoque saldo={p.saldo} minimo={p.estoque_minimo} className="mt-2" />
                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                        {p.situacao === 'zerado' && <Selo tom="alerta">Sem estoque</Selo>}
                                        {p.situacao === 'baixo' && <Selo tom="aviso">Abaixo do mínimo ({numero(p.estoque_minimo)})</Selo>}
                                        {p.validade_situacao === 'vencido' && <Selo tom="alerta">Lote vencido</Selo>}
                                        {p.validade_situacao === 'vencendo' && <Selo tom="aviso">Vence {data(p.proxima_validade)}</Selo>}
                                        {p.validade_situacao === 'ok' && p.proxima_validade && <Selo>Validade {data(p.proxima_validade)}</Selo>}
                                    </div>
                                </Link>
                            </ItemSequencia>
                        ))}
                    </Sequencia>
                </>
            )}
        </AppLayout>
    );
}
