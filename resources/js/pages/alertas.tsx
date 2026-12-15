import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { Head, router } from '@inertiajs/react';
import { AlertTriangle, Bell, CircleAlert, Info } from 'lucide-react';

type Alerta = {
    id: number;
    tipo: string;
    nivel: 'info' | 'aviso' | 'critico';
    titulo: string;
    mensagem: string | null;
    link: string | null;
    lido_em: string | null;
    created_at: string;
};

export default function Alertas({ alertas }: { alertas: Alerta[] }) {
    const icone = { critico: <CircleAlert />, aviso: <AlertTriangle />, info: <Info /> };
    return (
        <AppLayout largura="estreita">
            <Head title="Alertas" />
            <Cabecalho titulo="Alertas" icone={<Bell />} subtitulo="Estoque baixo, produtos vencendo e tarefas atrasadas." />
            {alertas.length === 0 ? (
                <EstadoVazio titulo="Nenhum alerta" texto="Tudo certo por aqui!" />
            ) : (
                <Sequencia className="space-y-2" atraso={0.03}>
                    {alertas.map((a) => (
                        <ItemSequencia key={a.id}>
                            <button
                                onClick={() => router.post(route('alertas.ler', a.id))}
                                className={cn('cartao flex w-full items-start gap-3 p-4 text-left', a.lido_em && 'opacity-60')}
                            >
                                <span
                                    className={cn(
                                        'grid size-11 shrink-0 place-items-center rounded-xl',
                                        a.nivel === 'critico'
                                            ? 'bg-terra text-white'
                                            : a.nivel === 'aviso'
                                              ? 'bg-sol text-mata'
                                              : 'bg-capim text-mata',
                                    )}
                                >
                                    {icone[a.nivel]}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block font-bold">{a.titulo}</span>
                                    {a.mensagem && <span className="text-muted-foreground block text-sm">{a.mensagem}</span>}
                                    <span className="text-muted-foreground text-xs">
                                        {new Date(a.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                                    </span>
                                </span>
                                {!a.lido_em && <span className="bg-broto mt-2 size-2.5 shrink-0 rounded-full" aria-label="Não lido" />}
                            </button>
                        </ItemSequencia>
                    ))}
                </Sequencia>
            )}
        </AppLayout>
    );
}
