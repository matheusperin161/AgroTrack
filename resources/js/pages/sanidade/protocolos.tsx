import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Escolha, Interruptor, Selecao } from '@/components/agro/campo';
import { Confirmar } from '@/components/agro/confirmar';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IlustracaoCalendario } from '@/components/agro/ilustracoes';
import { Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { Opcao } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { CalendarClock, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { useState } from 'react';

type Protocolo = {
    id: number;
    nome: string;
    descricao: string | null;
    acao: 'aplicacao' | 'procedimento';
    produto_id: number | null;
    procedimento_tipo: string | null;
    sexo: 'M' | 'F' | null;
    idade_min_dias: number | null;
    idade_max_dias: number | null;
    reforco_dias: number | null;
    repetir_dias: number | null;
    meses_campanha: string | null;
    ativo: boolean;
    abertas_count: number;
    acao_rotulo: string;
};
type Props = { protocolos: Protocolo[]; produtos: Opcao[]; procedimentos: Record<string, string> };
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const meses = (d: number | null) => (d == null ? '' : String(Math.round(d / 30.44)));

function descrever(p: Protocolo) {
    const partes: string[] = [];
    partes.push(p.sexo === 'F' ? 'Fêmeas' : p.sexo === 'M' ? 'Machos' : 'Todos os animais');
    if (p.idade_min_dias != null || p.idade_max_dias != null)
        partes.push(`de ${meses(p.idade_min_dias) || 0} a ${p.idade_max_dias != null ? Math.floor((p.idade_max_dias + 1) / 30.44) - 1 : '∞'} meses`);
    return partes.join(' ');
}

export default function Protocolos({ protocolos, produtos, procedimentos }: Props) {
    const [editando, setEditando] = useState<Protocolo | null | 'novo'>(null);
    const [excluir, setExcluir] = useState<Protocolo | null>(null);
    return (
        <AppLayout>
            <Head title="Calendário sanitário" />
            <Cabecalho
                titulo="Calendário sanitário"
                voltar={route('sanidade.pendencias')}
                subtitulo="Regras que criam as tarefas de vacinação sozinhas."
                acoes={
                    <Button onClick={() => setEditando('novo')}>
                        <Plus /> Novo protocolo
                    </Button>
                }
            />
            {protocolos.length === 0 ? (
                <EstadoVazio
                    ilustracao={<IlustracaoCalendario className="w-full" />}
                    titulo="Nenhum protocolo"
                    texto="Ex.: Brucelose em fêmeas de 3 a 8 meses. O sistema avisa quando cada bezerra chegar na idade."
                    acoes={
                        <Button size="lg" onClick={() => setEditando('novo')}>
                            <Plus /> Criar protocolo
                        </Button>
                    }
                />
            ) : (
                <Sequencia className="grid gap-3 md:grid-cols-2">
                    {protocolos.map((p) => (
                        <ItemSequencia key={p.id} className={cn('cartao p-5', !p.ativo && 'opacity-60')}>
                            <div className="flex items-start gap-3">
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-lg font-bold">{p.nome}</h3>
                                    <p className="text-muted-foreground">
                                        {p.acao_rotulo} · {descrever(p)}
                                    </p>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setEditando(p)} aria-label="Editar">
                                    <Pencil />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => setExcluir(p)} aria-label="Excluir">
                                    <Trash2 className="text-terra" />
                                </Button>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                                {p.reforco_dias && (
                                    <Selo>
                                        <CalendarClock className="size-3.5" /> reforço em {p.reforco_dias} dias
                                    </Selo>
                                )}
                                {p.repetir_dias && (
                                    <Selo>
                                        <Repeat className="size-3.5" /> repete a cada {p.repetir_dias} dias
                                    </Selo>
                                )}
                                {p.meses_campanha && (
                                    <Selo tom="escuro">
                                        Campanha:{' '}
                                        {p.meses_campanha
                                            .split(',')
                                            .map((m) => MESES[Number(m) - 1])
                                            .join(', ')}
                                    </Selo>
                                )}
                                {p.abertas_count > 0 && <Selo tom="aviso">{p.abertas_count} pendente(s)</Selo>}
                                {!p.ativo && <Selo>Pausado</Selo>}
                            </div>
                            {p.descricao && <p className="text-muted-foreground mt-2 text-sm">{p.descricao}</p>}
                        </ItemSequencia>
                    ))}
                </Sequencia>
            )}
            {editando && (
                <FormProtocolo
                    key={editando === 'novo' ? 'novo' : editando.id}
                    protocolo={editando === 'novo' ? null : editando}
                    produtos={produtos}
                    procedimentos={procedimentos}
                    onFechar={() => setEditando(null)}
                />
            )}
            <Confirmar
                aberto={!!excluir}
                onFechar={() => setExcluir(null)}
                onConfirmar={() => excluir && router.delete(route('protocolos.destroy', excluir.id), { onSuccess: () => setExcluir(null) })}
                titulo={`Excluir "${excluir?.nome}"?`}
                texto="As tarefas abertas deste protocolo serão canceladas. O histórico de aplicações não muda."
            />
        </AppLayout>
    );
}

function FormProtocolo({
    protocolo: p,
    produtos,
    procedimentos,
    onFechar,
}: {
    protocolo: Protocolo | null;
    produtos: Opcao[];
    procedimentos: Record<string, string>;
    onFechar: () => void;
}) {
    const { data, setData, post, put, processing, errors } = useForm({
        nome: p?.nome ?? '',
        descricao: p?.descricao ?? '',
        acao: p?.acao ?? 'aplicacao',
        produto_id: p?.produto_id ? String(p.produto_id) : '',
        procedimento_tipo: p?.procedimento_tipo ?? '',
        sexo: p?.sexo ?? '',
        idade_min_meses: meses(p?.idade_min_dias ?? null),
        idade_max_meses: p?.idade_max_dias != null ? String(Math.floor((p.idade_max_dias + 1) / 30.44) - 1) : '',
        reforco_dias: p?.reforco_dias ? String(p.reforco_dias) : '',
        repetir_dias: p?.repetir_dias ? String(p.repetir_dias) : '',
        meses_campanha: p?.meses_campanha ? p.meses_campanha.split(',').map(Number) : ([] as number[]),
        ativo: p?.ativo ?? true,
    });
    const salvar = (e: React.FormEvent) => {
        e.preventDefault();
        const op = { preserveScroll: true, onSuccess: onFechar };
        if (p) put(route('protocolos.update', p.id), op);
        else post(route('protocolos.store'), op);
    };
    const alternarMes = (m: number) =>
        setData(
            'meses_campanha',
            data.meses_campanha.includes(m) ? data.meses_campanha.filter((x) => x !== m) : [...data.meses_campanha, m].sort((a, b) => a - b),
        );
    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">{p ? 'Editar protocolo' : 'Novo protocolo'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={salvar} className="space-y-4">
                    <Campo rotulo="Nome" obrigatorio erro={errors.nome}>
                        <Input value={data.nome} onChange={(e) => setData('nome', e.target.value)} placeholder="Ex.: Brucelose B19" />
                    </Campo>
                    <Escolha
                        valor={data.acao}
                        onChange={(v) => setData('acao', v)}
                        opcoes={[
                            { valor: 'aplicacao', rotulo: 'Aplicar produto' },
                            { valor: 'procedimento', rotulo: 'Procedimento' },
                        ]}
                    />
                    {data.acao === 'aplicacao' ? (
                        <Campo rotulo="Produto" erro={errors.produto_id}>
                            <Selecao value={data.produto_id} onChange={(e) => setData('produto_id', e.target.value)}>
                                <option value="">Escolha</option>
                                {produtos.map((x) => (
                                    <option key={x.id} value={x.id}>
                                        {x.nome}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                    ) : (
                        <Campo rotulo="Procedimento" erro={errors.procedimento_tipo}>
                            <Selecao value={data.procedimento_tipo} onChange={(e) => setData('procedimento_tipo', e.target.value)}>
                                <option value="">Escolha</option>
                                {Object.entries(procedimentos).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                    )}
                    <Campo rotulo="Para quais animais" erro={errors.sexo}>
                        <Escolha
                            valor={data.sexo}
                            colunas={3}
                            onChange={(v) => setData('sexo', v)}
                            opcoes={[
                                { valor: '', rotulo: 'Todos' },
                                { valor: 'F', rotulo: 'Fêmeas' },
                                { valor: 'M', rotulo: 'Machos' },
                            ]}
                        />
                    </Campo>
                    <div className="grid grid-cols-2 gap-4">
                        <Campo rotulo="Idade mínima (meses)" erro={errors.idade_min_meses}>
                            <Input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                value={data.idade_min_meses}
                                onChange={(e) => setData('idade_min_meses', e.target.value)}
                            />
                        </Campo>
                        <Campo rotulo="Idade máxima (meses)" erro={errors.idade_max_meses}>
                            <Input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                value={data.idade_max_meses}
                                onChange={(e) => setData('idade_max_meses', e.target.value)}
                            />
                        </Campo>
                        <Campo rotulo="Reforço após (dias)" erro={errors.reforco_dias} dica="Segunda dose">
                            <Input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                value={data.reforco_dias}
                                onChange={(e) => setData('reforco_dias', e.target.value)}
                            />
                        </Campo>
                        <Campo rotulo="Repetir a cada (dias)" erro={errors.repetir_dias} dica="Ex.: 365 = anual">
                            <Input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                value={data.repetir_dias}
                                onChange={(e) => setData('repetir_dias', e.target.value)}
                            />
                        </Campo>
                    </div>
                    <Campo rotulo="Meses de campanha (opcional)" dica="Só gera tarefas nesses meses">
                        <div className="grid grid-cols-6 gap-1.5">
                            {MESES.map((m, i) => (
                                <button
                                    type="button"
                                    key={m}
                                    onClick={() => alternarMes(i + 1)}
                                    aria-pressed={data.meses_campanha.includes(i + 1)}
                                    className={cn(
                                        'min-h-11 rounded-lg text-sm font-bold',
                                        data.meses_campanha.includes(i + 1) ? 'bg-broto text-white' : 'bg-muted',
                                    )}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </Campo>
                    <Campo rotulo="Observação" erro={errors.descricao}>
                        <Input value={data.descricao} onChange={(e) => setData('descricao', e.target.value)} />
                    </Campo>
                    {p && <Interruptor marcado={data.ativo} onChange={(v) => setData('ativo', v)} rotulo="Protocolo ativo" />}
                    <Button type="submit" size="lg" className="w-full" disabled={processing}>
                        Salvar
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
