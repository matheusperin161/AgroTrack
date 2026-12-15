import { Cabecalho } from '@/components/agro/cabecalho';
import { IconeGrafico } from '@/components/agro/icones';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { FileSpreadsheet, FileText, Info } from 'lucide-react';

type Linha = { faixa: string; machos: number; femeas: number; total: number };

export default function Relatorios({ cidasc, sincronizacao }: { cidasc: Linha[]; sincronizacao: boolean }) {
    const tot = cidasc.reduce((s, l) => ({ machos: s.machos + l.machos, femeas: s.femeas + l.femeas, total: s.total + l.total }), {
        machos: 0,
        femeas: 0,
        total: 0,
    });
    const max = Math.max(1, ...cidasc.map((l) => l.total));
    return (
        <AppLayout>
            <Head title="Relatórios" />
            <Cabecalho titulo="Relatórios" icone={<IconeGrafico />} subtitulo="Baixe em Excel ou PDF para imprimir ou enviar." />
            <section className="cartao mb-6 p-5 sm:p-7">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h2 className="text-xl font-bold">Atualização de rebanho (CIDASC)</h2>
                        <p className="text-muted-foreground">Animais ativos por faixa etária e sexo, no formato da declaração.</p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline">
                            <a href={route('relatorios.cidasc', 'excel')}>
                                <FileSpreadsheet /> Excel
                            </a>
                        </Button>
                        <Button asChild variant="outline">
                            <a href={route('relatorios.cidasc', 'pdf')}>
                                <FileText /> PDF
                            </a>
                        </Button>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-muted-foreground border-b text-sm">
                                <th className="py-2">Faixa etária</th>
                                <th className="py-2 text-right">Machos</th>
                                <th className="py-2 text-right">Fêmeas</th>
                                <th className="py-2 text-right">Total</th>
                                <th className="hidden w-1/3 py-2 sm:table-cell" />
                            </tr>
                        </thead>
                        <tbody>
                            {cidasc.map((l, i) => (
                                <tr key={l.faixa} className="border-b last:border-0">
                                    <td className="py-3 font-semibold">{l.faixa}</td>
                                    <td className="numero py-3 text-right">{l.machos}</td>
                                    <td className="numero py-3 text-right">{l.femeas}</td>
                                    <td className="numero py-3 text-right font-extrabold">{l.total}</td>
                                    <td className="hidden py-3 pl-4 sm:table-cell">
                                        <div className="bg-muted h-3 overflow-hidden rounded-full">
                                            <motion.div
                                                className="bg-broto h-full rounded-full"
                                                initial={{ width: 0 }}
                                                animate={{ width: `${(l.total / max) * 100}%` }}
                                                transition={{ delay: i * 0.08, duration: 0.8 }}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            <tr className="bg-capim/40 dark:bg-secondary font-extrabold">
                                <td className="rounded-l-xl px-2 py-3">Total</td>
                                <td className="py-3 text-right">{tot.machos}</td>
                                <td className="py-3 text-right">{tot.femeas}</td>
                                <td className="py-3 text-right">{tot.total}</td>
                                <td className="hidden rounded-r-xl sm:table-cell" />
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p className="text-muted-foreground mt-4 flex gap-2 text-sm">
                    <Info className="size-5 shrink-0" />
                    {sincronizacao
                        ? 'Envio automático para a CIDASC configurado.'
                        : 'O envio automático depende de acesso oficial (API) da CIDASC. Por enquanto, use este relatório para lançar no SIGEN+.'}
                </p>
            </section>
            <section className="grid gap-3 sm:grid-cols-2">
                <div className="cartao p-5">
                    <h3 className="font-bold">Rebanho completo</h3>
                    <p className="text-muted-foreground mb-3 text-sm">Lista com brinco, raça, categoria, peso e lote.</p>
                    <div className="flex gap-2">
                        <Button asChild variant="outline">
                            <a href={route('animais.exportar', 'excel')}>
                                <FileSpreadsheet /> Excel
                            </a>
                        </Button>
                        <Button asChild variant="outline">
                            <a href={route('animais.exportar', 'pdf')}>
                                <FileText /> PDF
                            </a>
                        </Button>
                    </div>
                </div>
                <div className="cartao p-5">
                    <h3 className="font-bold">Ganho de peso</h3>
                    <p className="text-muted-foreground mb-3 text-sm">Ranking de GMD e evolução do peso médio.</p>
                    <Button asChild variant="outline">
                        <Link href={route('pesagens.index')}>Abrir pesagens</Link>
                    </Button>
                </div>
            </section>
        </AppLayout>
    );
}
