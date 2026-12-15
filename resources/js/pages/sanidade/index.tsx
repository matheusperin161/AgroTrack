import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconePrancheta, IconeSeringa } from '@/components/agro/icones';
import { IlustracaoCalendario } from '@/components/agro/ilustracoes';
import { Indicador, Selo } from '@/components/agro/indicador';
import { NumeroAnimado } from '@/components/agro/numero-animado';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data, diasAte, mesAno, numero, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { Head, Link } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { CalendarCheck, ClipboardList, Plus, Scissors, Syringe } from 'lucide-react';

type Item = {
    id: number;
    tipo: 'aplicacao' | 'procedimento';
    data: string;
    titulo: string;
    categoria: string;
    qtd: number;
    brincos: string[];
    dose?: number;
    unidade?: string;
    carencia_ate?: string | null;
    responsavel?: string | null;
    resultado?: string | null;
    diagnostico?: string | null;
    animal_id: number | null;
};
type Props = { historico: Item[]; resumo: { em_carencia: number; pendentes_semana: number; atrasadas: number; aplicacoes_mes: number } };

export default function SanidadeIndex({ historico, resumo }: Props) {
    const meses = historico.reduce<Record<string, Item[]>>((acc, i) => {
        const k = i.data.slice(0, 7);
        (acc[k] ??= []).push(i);
        return acc;
    }, {});
    return (
        <AppLayout>
            <Head title="Manejo e sanidade" />
            <Cabecalho
                titulo="Manejo e sanidade"
                icone={<IconeSeringa />}
                subtitulo="Vacinas, remédios, procedimentos e o que falta fazer."
                acoes={
                    <Button asChild>
                        <Link href={route('sanidade.create')}>
                            <Plus /> Registrar manejo
                        </Link>
                    </Button>
                }
            />

            <Sequencia className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Link href={route('sanidade.pendencias')} className="col-span-2 lg:col-span-1">
                    <Indicador
                        tom={resumo.atrasadas ? 'alerta' : 'mata'}
                        rotulo="O que falta fazer"
                        valor={<NumeroAnimado valor={resumo.pendentes_semana} />}
                        detalhe={resumo.atrasadas ? `${plural(resumo.atrasadas, 'atrasada', 'atrasadas')} · toque para ver` : 'nos próximos 7 dias'}
                        icone={<CalendarCheck />}
                    />
                </Link>
                <Indicador
                    tom={resumo.em_carencia ? 'aviso' : 'branco'}
                    rotulo="Animais em carência"
                    valor={<NumeroAnimado valor={resumo.em_carencia} />}
                    detalhe="não podem ir para abate"
                />
                <Indicador rotulo="Aplicações no mês" valor={<NumeroAnimado valor={resumo.aplicacoes_mes} />} />
                <Link href={route('protocolos.index')}>
                    <Indicador
                        tom="capim"
                        rotulo="Calendário sanitário"
                        valor={<span className="text-xl">Protocolos</span>}
                        detalhe="vacinas que se repetem"
                        icone={<ClipboardList />}
                    />
                </Link>
            </Sequencia>

            <div className="my-6 grid grid-cols-2 gap-3">
                <Button asChild size="lg" className="h-16 text-lg">
                    <Link href={route('sanidade.create', { tipo: 'aplicacao' })}>
                        <Syringe className="!size-6" /> Vacina ou remédio
                    </Link>
                </Button>
                <Button asChild size="lg" variant="escuro" className="h-16 text-lg">
                    <Link href={route('sanidade.create', { tipo: 'procedimento' })}>
                        <Scissors className="!size-6" /> Procedimento
                    </Link>
                </Button>
            </div>

            <h2 className="mb-3 text-xl font-bold">Histórico</h2>
            {historico.length === 0 ? (
                <EstadoVazio
                    ilustracao={<IlustracaoCalendario className="w-full" />}
                    titulo="Nenhum manejo registrado"
                    texto="Registre vacinas e remédios para controlar a carência e saber o que já foi feito em cada animal."
                />
            ) : (
                Object.entries(meses).map(([mes, itens]) => (
                    <section key={mes} className="mb-6">
                        <h3 className="text-muted-foreground mb-2 text-sm font-bold tracking-wide uppercase">{mesAno(mes + '-01')}</h3>
                        <Sequencia className="space-y-2" atraso={0.03}>
                            {itens.map((i) => {
                                const carencia = i.carencia_ate && diasAte(i.carencia_ate) >= 0;
                                const conteudo = (
                                    <div className="cartao flex items-center gap-3 p-4">
                                        <motion.span
                                            whileHover={{ scale: 1.1, rotate: -6 }}
                                            className={cn(
                                                'grid size-12 shrink-0 place-items-center rounded-xl',
                                                i.tipo === 'aplicacao' ? 'bg-capim text-mata' : 'bg-muted',
                                            )}
                                        >
                                            {i.tipo === 'aplicacao' ? <Syringe /> : <IconePrancheta />}
                                        </motion.span>
                                        <div className="min-w-0 flex-1">
                                            <div className="font-bold">{i.titulo}</div>
                                            <div className="text-muted-foreground truncate text-sm">
                                                {data(i.data)} · {i.qtd === 1 ? `brinco ${i.brincos[0] ?? ''}` : `${i.qtd} animais`}
                                                {i.dose ? ` · ${numero(i.dose, 2)} ${i.unidade}` : ''}
                                                {i.resultado ? ` · ${i.resultado}` : ''}
                                                {i.responsavel ? ` · ${i.responsavel}` : ''}
                                            </div>
                                        </div>
                                        {carencia && <Selo tom="aviso">Carência até {data(i.carencia_ate)}</Selo>}
                                    </div>
                                );
                                return (
                                    <ItemSequencia key={i.tipo + i.id}>
                                        {i.animal_id ? <Link href={route('animais.show', i.animal_id)}>{conteudo}</Link> : conteudo}
                                    </ItemSequencia>
                                );
                            })}
                        </Sequencia>
                    </section>
                ))
            )}
        </AppLayout>
    );
}
