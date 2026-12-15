import { Campo, Escolha, Selecao } from '@/components/agro/campo';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { data as fmtData, hojeIso } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { useForm } from '@inertiajs/react';
import { CalendarClock, Check, Search, X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';

export type FemeaOpcao = {
    id: number;
    brinco: string;
    cidasc: string | null;
    nome: string | null;
    lote_id: number | null;
    sit: string | null;
    cobertura: string | null;
    parto: string | null;
    gestacao: number | null;
    rotulo: string;
};
export type OpcoesReproducao = {
    femeas: FemeaOpcao[];
    touros: { id: number; nome: string; gestacao: number | null }[];
    racas: { id: number; nome: string; gestacao: number | null }[];
    semens: { id: number; nome: string; saldo: number }[];
    lotes: { id: number; nome: string }[];
    protocolos: string[];
    inseminadores: string[];
    tipos: Record<string, string>;
    tiposParto: Record<string, string>;
    prazos: { toque: number; espera: number; meta: number; novilha: number; padrao: number };
};

function somaDias(iso: string, dias: number) {
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + dias);
    return d.toISOString().slice(0, 10);
}

function diasEntre(de: string, ate: string) {
    return Math.round((new Date(ate + 'T12:00:00').getTime() - new Date(de + 'T12:00:00').getTime()) / 86400000);
}

function Lista({ id, valores }: { id: string; valores: string[] }) {
    return (
        <datalist id={id}>
            {valores.map((v) => (
                <option key={v} value={v} />
            ))}
        </datalist>
    );
}

/** Busca e escolhe fêmeas pelo brinco (fazenda ou CIDASC) ou nome. */
function EscolherFemeas({
    femeas,
    escolhidas,
    onChange,
    lotes,
    filtro,
}: {
    femeas: FemeaOpcao[];
    escolhidas: number[];
    onChange: (ids: number[]) => void;
    lotes?: { id: number; nome: string }[];
    filtro?: (f: FemeaOpcao) => boolean;
}) {
    const [busca, setBusca] = useState('');
    const disponiveis = femeas.filter((f) => (filtro ? filtro(f) : true));
    const termo = busca.trim().toLowerCase();
    const achadas = termo
        ? disponiveis
              .filter(
                  (f) =>
                      !escolhidas.includes(f.id) &&
                      (f.brinco.toLowerCase().includes(termo) || (f.cidasc ?? '').includes(termo) || (f.nome ?? '').toLowerCase().includes(termo)),
              )
              .slice(0, 8)
        : [];
    const porId = useMemo(() => new Map(femeas.map((f) => [f.id, f])), [femeas]);
    const adicionar = (ids: number[]) => onChange(Array.from(new Set([...escolhidas, ...ids])));
    return (
        <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
                <div className="relative min-w-0 flex-1">
                    <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                if (achadas[0]) {
                                    adicionar([achadas[0].id]);
                                    setBusca('');
                                }
                            }
                        }}
                        className="pl-9"
                        placeholder="Brinco da fazenda, CIDASC ou nome"
                        aria-label="Buscar fêmea"
                    />
                </div>
                {lotes && lotes.length > 0 && (
                    <Selecao
                        className="w-auto"
                        value=""
                        onChange={(e) =>
                            e.target.value && adicionar(disponiveis.filter((f) => String(f.lote_id) === e.target.value).map((f) => f.id))
                        }
                        aria-label="Adicionar lote inteiro"
                    >
                        <option value="">+ Lote inteiro</option>
                        {lotes.map((l) => (
                            <option key={l.id} value={l.id}>
                                {l.nome} ({disponiveis.filter((f) => f.lote_id === l.id).length})
                            </option>
                        ))}
                    </Selecao>
                )}
            </div>
            {achadas.length > 0 && (
                <ul className="bg-card divide-y rounded-xl border">
                    {achadas.map((f) => (
                        <li key={f.id}>
                            <button
                                type="button"
                                className="hover:bg-muted flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
                                onClick={() => {
                                    adicionar([f.id]);
                                    setBusca('');
                                }}
                            >
                                <span>
                                    <b>{f.brinco}</b> {f.nome && <span className="text-muted-foreground">{f.nome}</span>}
                                </span>
                                <span className="text-muted-foreground text-xs">{f.rotulo}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {termo && achadas.length === 0 && <p className="text-muted-foreground text-sm">Nenhuma fêmea encontrada com “{busca}”.</p>}
            {escolhidas.length > 0 && (
                <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                    {escolhidas.map((id) => (
                        <span
                            key={id}
                            className="bg-capim text-mata dark:bg-mata dark:text-capim inline-flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-sm font-semibold"
                        >
                            {porId.get(id)?.brinco}
                            <button
                                type="button"
                                className="rounded-full p-0.5 hover:bg-black/10"
                                aria-label={`Tirar ${porId.get(id)?.brinco}`}
                                onClick={() => onChange(escolhidas.filter((x) => x !== id))}
                            >
                                <X className="size-3.5" />
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}

export function ModalCobertura({ opcoes, iniciais, onFechar }: { opcoes: OpcoesReproducao; iniciais: number[]; onFechar: () => void }) {
    const idProt = useId();
    const idIns = useId();
    const f = useForm({
        femeas: iniciais,
        tipo: 'iatf',
        data: hojeIso(),
        touro_id: '',
        semen: '',
        semen_raca_id: '',
        produto_id: '',
        protocolo: '',
        responsavel: opcoes.inseminadores[0] ?? '',
        escore_corporal: '',
        observacao: '',
        ignorar_prenhez: false,
    });
    const d = f.data;
    const ia = d.tipo !== 'monta_natural';
    const prenhesEscolhidas = d.femeas.filter((id) => opcoes.femeas.find((x) => x.id === id)?.sit === 'prenhe').length;

    // gestação: média entre a raça da vaca e a do touro/sêmen (igual ao servidor)
    const gTouro = ia
        ? opcoes.racas.find((r) => String(r.id) === d.semen_raca_id)?.gestacao
        : opcoes.touros.find((t) => String(t.id) === d.touro_id)?.gestacao;
    const gestacoes = d.femeas.map((id) => {
        const g = [opcoes.femeas.find((x) => x.id === id)?.gestacao, gTouro].filter((v): v is number => !!v);
        return g.length ? Math.round(g.reduce((a, b) => a + b, 0) / g.length) : opcoes.prazos.padrao;
    });
    const gMin = gestacoes.length ? Math.min(...gestacoes) : (gTouro ?? opcoes.prazos.padrao);
    const gMax = gestacoes.length ? Math.max(...gestacoes) : gMin;
    const semen = opcoes.semens.find((s) => String(s.id) === d.produto_id);

    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">Registrar inseminação</DialogTitle>
                    <DialogDescription>
                        Escolha uma ou várias vacas (ex.: o lote todo da IATF). O sistema já calcula o toque e o parto.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        f.post(route('reproducao.coberturas'), { preserveScroll: true, onSuccess: onFechar });
                    }}
                >
                    <Escolha
                        valor={d.tipo}
                        onChange={(v) => f.setData('tipo', v)}
                        colunas={3}
                        opcoes={[
                            { valor: 'iatf', rotulo: 'IATF' },
                            { valor: 'inseminacao', rotulo: 'IA no cio' },
                            { valor: 'monta_natural', rotulo: 'Monta natural' },
                        ]}
                    />
                    <Campo rotulo={`Fêmeas (${d.femeas.length})`} erro={f.errors.femeas}>
                        <EscolherFemeas
                            femeas={opcoes.femeas}
                            escolhidas={d.femeas}
                            onChange={(ids) => f.setData('femeas', ids)}
                            lotes={opcoes.lotes}
                            filtro={(x) => x.sit !== 'prenhe' || d.femeas.includes(x.id)}
                        />
                    </Campo>
                    {prenhesEscolhidas > 0 && <p className="text-terra text-sm font-semibold">{prenhesEscolhidas} fêmea(s) estão prenhes.</p>}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo rotulo="Data" erro={f.errors.data}>
                            <Input type="date" max={hojeIso()} value={d.data} onChange={(e) => f.setData('data', e.target.value)} />
                        </Campo>
                        {ia ? (
                            <Campo rotulo="Inseminador" erro={f.errors.responsavel}>
                                <Input
                                    list={idIns}
                                    value={d.responsavel}
                                    onChange={(e) => f.setData('responsavel', e.target.value)}
                                    placeholder="Quem inseminou"
                                />
                                <Lista id={idIns} valores={opcoes.inseminadores} />
                            </Campo>
                        ) : (
                            <Campo rotulo="Touro" erro={f.errors.touro_id}>
                                <Selecao value={d.touro_id} onChange={(e) => f.setData('touro_id', e.target.value)}>
                                    <option value="">Não informado</option>
                                    {opcoes.touros.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.nome}
                                        </option>
                                    ))}
                                </Selecao>
                            </Campo>
                        )}
                        {ia && (
                            <>
                                <Campo rotulo="Sêmen (touro / partida)" erro={f.errors.semen}>
                                    <Input value={d.semen} onChange={(e) => f.setData('semen', e.target.value)} placeholder="Ex.: Angus REAL 1234" />
                                </Campo>
                                <Campo rotulo="Raça do sêmen" erro={f.errors.semen_raca_id} dica="Usada para prever o parto">
                                    <Selecao value={d.semen_raca_id} onChange={(e) => f.setData('semen_raca_id', e.target.value)}>
                                        <option value="">Não informada</option>
                                        {opcoes.racas.map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.nome}
                                            </option>
                                        ))}
                                    </Selecao>
                                </Campo>
                                <Campo
                                    rotulo="Baixar dose do estoque"
                                    erro={f.errors.produto_id ?? (f.errors as Record<string, string>).quantidade}
                                    dica={
                                        opcoes.semens.length
                                            ? semen
                                                ? `Saldo: ${semen.saldo} dose(s); sai ${d.femeas.length}`
                                                : 'Opcional'
                                            : 'Cadastre o sêmen no Estoque (categoria Sêmen) para dar baixa automática'
                                    }
                                >
                                    <Selecao
                                        value={d.produto_id}
                                        onChange={(e) => f.setData('produto_id', e.target.value)}
                                        disabled={!opcoes.semens.length}
                                    >
                                        <option value="">Não baixar</option>
                                        {opcoes.semens.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.nome} ({s.saldo})
                                            </option>
                                        ))}
                                    </Selecao>
                                </Campo>
                                {d.tipo === 'iatf' && (
                                    <Campo rotulo="Protocolo" erro={f.errors.protocolo}>
                                        <Input
                                            list={idProt}
                                            value={d.protocolo}
                                            onChange={(e) => f.setData('protocolo', e.target.value)}
                                            placeholder="Ex.: P4 + BE (D0-D8-D10)"
                                        />
                                        <Lista id={idProt} valores={opcoes.protocolos} />
                                    </Campo>
                                )}
                            </>
                        )}
                        <Campo rotulo="Escore corporal (1 a 9)" erro={f.errors.escore_corporal}>
                            <Input
                                type="number"
                                step="0.5"
                                min={1}
                                max={9}
                                inputMode="decimal"
                                value={d.escore_corporal}
                                onChange={(e) => f.setData('escore_corporal', e.target.value)}
                                placeholder="Opcional"
                            />
                        </Campo>
                    </div>

                    <div className="bg-mata space-y-2 rounded-2xl p-4 text-white">
                        <p className="text-capim flex items-center gap-2 text-sm font-semibold">
                            <CalendarClock className="size-4" /> Previsões
                        </p>
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div>
                                <p className="text-capim/80 text-xs">Retorno de cio (se não pegar)</p>
                                <p className="font-bold">
                                    {fmtData(somaDias(d.data, 18))} a {fmtData(somaDias(d.data, 24))}
                                </p>
                            </div>
                            <div>
                                <p className="text-capim/80 text-xs">Toque / ultrassom</p>
                                <p className="font-bold">{fmtData(somaDias(d.data, opcoes.prazos.toque))}</p>
                            </div>
                            <div>
                                <p className="text-capim/80 text-xs">Parto previsto</p>
                                <p className="text-broto text-lg font-extrabold">
                                    {fmtData(somaDias(d.data, gMin))}
                                    {gMax !== gMin && ` a ${fmtData(somaDias(d.data, gMax))}`}
                                </p>
                            </div>
                        </div>
                        <p className="text-capim/70 text-xs">
                            Gestação de {gMin}
                            {gMax !== gMin && `–${gMax}`} dias, pela raça da vaca e do {ia ? 'sêmen' : 'touro'}.
                        </p>
                    </div>

                    {prenhesEscolhidas > 0 && (
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={d.ignorar_prenhez} onChange={(e) => f.setData('ignorar_prenhez', e.target.checked)} />{' '}
                            Registrar mesmo assim (o toque anterior estava errado)
                        </label>
                    )}
                    <Button type="submit" size="lg" className="w-full" disabled={f.processing || d.femeas.length === 0}>
                        <Check /> Salvar {d.femeas.length > 1 ? `${d.femeas.length} inseminações` : ia ? 'inseminação' : 'cobertura'}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export function ModalToque({ opcoes, iniciais, onFechar }: { opcoes: OpcoesReproducao; iniciais: number[]; onFechar: () => void }) {
    const hoje = hojeIso();
    const candidatas = opcoes.femeas
        .filter((x) => x.sit === 'inseminada' || iniciais.includes(x.id))
        .sort((a, b) => (a.cobertura ?? '').localeCompare(b.cobertura ?? ''));
    const [res, setRes] = useState<Record<number, { resultado: 'prenhe' | 'vazia' | ''; dias: string }>>(() =>
        Object.fromEntries(candidatas.map((c) => [c.id, { resultado: '', dias: '' }])),
    );
    const [extra, setExtra] = useState<number[]>([]);
    const f = useForm({
        data: hoje,
        responsavel: opcoes.inseminadores[0] ?? '',
        itens: [] as { femea_id: number; resultado: string; dias_gestacao: number | null }[],
    });
    const linhas = [...candidatas, ...opcoes.femeas.filter((x) => extra.includes(x.id) && !candidatas.some((c) => c.id === x.id))];
    const marcadas = Object.entries(res).filter(([, v]) => v.resultado).length;
    f.transform((x) => ({
        ...x,
        itens: Object.entries(res)
            .filter(([, v]) => v.resultado)
            .map(([id, v]) => ({ femea_id: Number(id), resultado: v.resultado, dias_gestacao: v.dias ? Number(v.dias) : null })),
    }));
    const marcar = (id: number, v: Partial<{ resultado: 'prenhe' | 'vazia' | ''; dias: string }>) =>
        setRes((r) => ({ ...r, [id]: { ...(r[id] ?? { resultado: '', dias: '' }), ...v } }));

    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">Toque / diagnóstico de gestação</DialogTitle>
                    <DialogDescription>
                        Marque prenhe ou vazia. Se o veterinário disser os dias de gestação, a previsão de parto fica mais precisa.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        f.post(route('reproducao.diagnosticos'), { preserveScroll: true, onSuccess: onFechar });
                    }}
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo rotulo="Data do toque" erro={f.errors.data}>
                            <Input type="date" max={hoje} value={f.data.data} onChange={(e) => f.setData('data', e.target.value)} />
                        </Campo>
                        <Campo rotulo="Veterinário / responsável">
                            <Input value={f.data.responsavel} onChange={(e) => f.setData('responsavel', e.target.value)} />
                        </Campo>
                    </div>
                    <Campo rotulo="Incluir outra fêmea (sem inseminação registrada)">
                        <EscolherFemeas
                            femeas={opcoes.femeas}
                            escolhidas={[]}
                            onChange={(ids) => {
                                setExtra((e) => [...e, ...ids]);
                                ids.forEach((id) => marcar(id, {}));
                            }}
                        />
                    </Campo>
                    {(f.errors as Record<string, string>).itens && (
                        <p className="text-terra text-sm font-semibold">{(f.errors as Record<string, string>).itens}</p>
                    )}
                    {linhas.length === 0 ? (
                        <p className="text-muted-foreground">Nenhuma vaca aguardando toque.</p>
                    ) : (
                        <ul className="space-y-2">
                            {linhas.map((x) => {
                                const r = res[x.id] ?? { resultado: '', dias: '' };
                                const dias = x.cobertura ? diasEntre(x.cobertura, f.data.data) : null;
                                return (
                                    <li key={x.id} className="bg-muted flex flex-wrap items-center gap-2 rounded-xl p-2">
                                        <div className="min-w-24 flex-1">
                                            <p className="font-bold">
                                                {x.brinco} {x.nome && <span className="text-muted-foreground font-normal">{x.nome}</span>}
                                            </p>
                                            <p className="text-muted-foreground text-xs">
                                                {x.cobertura ? `Coberta em ${fmtData(x.cobertura)} · ${dias} dias` : 'Sem cobertura registrada'}
                                            </p>
                                        </div>
                                        <div className="flex gap-1">
                                            {(['prenhe', 'vazia'] as const).map((v) => (
                                                <button
                                                    key={v}
                                                    type="button"
                                                    onClick={() => marcar(x.id, { resultado: r.resultado === v ? '' : v })}
                                                    className={cn(
                                                        'rounded-lg border-2 px-3 py-2 text-sm font-bold transition',
                                                        r.resultado === v
                                                            ? v === 'prenhe'
                                                                ? 'border-broto bg-broto text-white'
                                                                : 'border-terra bg-terra text-white'
                                                            : 'bg-card border-transparent',
                                                    )}
                                                >
                                                    {v === 'prenhe' ? 'Prenhe' : 'Vazia'}
                                                </button>
                                            ))}
                                        </div>
                                        {r.resultado === 'prenhe' && (
                                            <Input
                                                className="h-10 w-28"
                                                type="number"
                                                inputMode="numeric"
                                                min={20}
                                                max={300}
                                                placeholder="Dias gest."
                                                aria-label={`Dias de gestação de ${x.brinco}`}
                                                value={r.dias}
                                                onChange={(e) => marcar(x.id, { dias: e.target.value })}
                                            />
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    <Button type="submit" size="lg" className="w-full" disabled={f.processing || marcadas === 0}>
                        <Check /> Salvar toque ({marcadas})
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export function ModalParto({ opcoes, inicial, onFechar }: { opcoes: OpcoesReproducao; inicial: number | null; onFechar: () => void }) {
    const [mae, setMae] = useState<number | null>(inicial);
    const [aborto, setAborto] = useState(false);
    const f = useForm({
        data: hojeIso(),
        tipo_parto: 'normal',
        sexo_cria: 'M',
        brinco_cria: '',
        brinco_cidasc_cria: '',
        nome_cria: '',
        peso_cria_kg: '',
        responsavel: '',
        observacao: '',
    });
    const vaca = opcoes.femeas.find((x) => x.id === mae);
    const prenhes = opcoes.femeas.filter((x) => x.sit === 'prenhe').sort((a, b) => (a.parto ?? '').localeCompare(b.parto ?? ''));
    const natimorto = f.data.tipo_parto === 'natimorto';
    const salvar = (e: React.FormEvent) => {
        e.preventDefault();
        if (!mae) return;
        if (aborto) f.post(route('reproducao.aborto', mae), { preserveScroll: true, onSuccess: onFechar });
        else f.post(route('reproducao.parto', mae), { preserveScroll: true, onSuccess: onFechar });
    };
    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">Registrar parto</DialogTitle>
                    <DialogDescription>O bezerro entra no rebanho já ligado à mãe (e ao pai, se o touro for da fazenda).</DialogDescription>
                </DialogHeader>
                <form className="space-y-4" onSubmit={salvar}>
                    {vaca ? (
                        <div className="bg-capim/60 dark:bg-mata flex items-center justify-between rounded-xl p-3">
                            <div>
                                <p className="font-bold">
                                    Mãe: {vaca.brinco} {vaca.nome}
                                </p>
                                <p className="text-muted-foreground text-sm">{vaca.parto ? `Parto previsto ${fmtData(vaca.parto)}` : vaca.rotulo}</p>
                            </div>
                            <Button type="button" variant="ghost" size="sm" onClick={() => setMae(null)}>
                                Trocar
                            </Button>
                        </div>
                    ) : (
                        <Campo rotulo="Mãe">
                            <div className="space-y-2">
                                {prenhes.slice(0, 6).map((x) => (
                                    <button
                                        key={x.id}
                                        type="button"
                                        onClick={() => setMae(x.id)}
                                        className="bg-muted hover:bg-capim flex w-full justify-between rounded-xl px-3 py-2 text-left"
                                    >
                                        <b>{x.brinco}</b>
                                        <span className="text-muted-foreground text-sm">parto {fmtData(x.parto)}</span>
                                    </button>
                                ))}
                                <EscolherFemeas femeas={opcoes.femeas} escolhidas={[]} onChange={(ids) => setMae(ids[0] ?? null)} />
                            </div>
                        </Campo>
                    )}
                    <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={aborto} onChange={(e) => setAborto(e.target.checked)} /> Foi aborto (perdeu a gestação)
                    </label>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo rotulo={aborto ? 'Data do aborto' : 'Data do parto'} erro={f.errors.data}>
                            <Input type="date" max={hojeIso()} value={f.data.data} onChange={(e) => f.setData('data', e.target.value)} />
                        </Campo>
                        {!aborto && (
                            <Campo rotulo="Como foi" erro={f.errors.tipo_parto}>
                                <Selecao value={f.data.tipo_parto} onChange={(e) => f.setData('tipo_parto', e.target.value)}>
                                    {Object.entries(opcoes.tiposParto).map(([k, v]) => (
                                        <option key={k} value={k}>
                                            {v}
                                        </option>
                                    ))}
                                </Selecao>
                            </Campo>
                        )}
                    </div>
                    {!aborto && (
                        <>
                            <Campo rotulo="Sexo do bezerro" erro={f.errors.sexo_cria}>
                                <Escolha
                                    valor={f.data.sexo_cria}
                                    onChange={(v) => f.setData('sexo_cria', v)}
                                    opcoes={[
                                        { valor: 'M', rotulo: 'Macho' },
                                        { valor: 'F', rotulo: 'Fêmea' },
                                    ]}
                                />
                            </Campo>
                            {!natimorto && (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Campo rotulo="Brinco do bezerro" obrigatorio erro={f.errors.brinco_cria}>
                                        <Input value={f.data.brinco_cria} onChange={(e) => f.setData('brinco_cria', e.target.value)} autoFocus />
                                    </Campo>
                                    <Campo rotulo="Peso ao nascer (kg)" erro={f.errors.peso_cria_kg}>
                                        <Input
                                            type="number"
                                            step="0.1"
                                            inputMode="decimal"
                                            value={f.data.peso_cria_kg}
                                            onChange={(e) => f.setData('peso_cria_kg', e.target.value)}
                                            placeholder="Opcional"
                                        />
                                    </Campo>
                                    <Campo rotulo="Brinco CIDASC" erro={f.errors.brinco_cidasc_cria}>
                                        <Input
                                            value={f.data.brinco_cidasc_cria}
                                            onChange={(e) => f.setData('brinco_cidasc_cria', e.target.value)}
                                            placeholder="Opcional"
                                        />
                                    </Campo>
                                    <Campo rotulo="Nome" erro={f.errors.nome_cria}>
                                        <Input
                                            value={f.data.nome_cria}
                                            onChange={(e) => f.setData('nome_cria', e.target.value)}
                                            placeholder="Opcional"
                                        />
                                    </Campo>
                                </div>
                            )}
                        </>
                    )}
                    {vaca && !aborto && (
                        <p className="text-muted-foreground text-sm">
                            Depois do parto, {vaca.brinco} fica em descanso por {opcoes.prazos.espera} dias e deve emprenhar de novo até{' '}
                            {fmtData(somaDias(f.data.data, opcoes.prazos.meta))} para manter um bezerro por ano.
                        </p>
                    )}
                    <Button type="submit" size="lg" className="w-full" disabled={!mae || f.processing}>
                        <Check /> {aborto ? 'Registrar aborto' : 'Registrar parto'}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
