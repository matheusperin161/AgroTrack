import { CheckAnimado } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Selecao } from '@/components/agro/campo';
import { Selo } from '@/components/agro/indicador';
import { Etapas } from '@/components/agro/wizard';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { data as fData } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, CheckCircle2, Download, FileSpreadsheet, LoaderCircle, UploadCloud, XCircle } from 'lucide-react';
import { useState } from 'react';

type Importacao = {
    id: number;
    nome_original: string;
    total_linhas: number;
    cabecalhos?: string[];
    mapeamento?: Record<string, number | null>;
    tipo?: string;
};
type Props =
    | {
          etapa: 'upload';
          recentes: {
              id: number;
              nome_original: string;
              status: string;
              importadas: number;
              recusadas: number;
              created_at: string;
              relatorio_recusadas: string | null;
          }[];
      }
    | { etapa: 'mapear'; importacao: Importacao; amostra: unknown[][]; campos: { chave: string; rotulo: string; obrigatorio: boolean }[] }
    | { etapa: 'previa'; importacao: Importacao; linhas: Linha[]; resumo: { validas: number; com_aviso: number; com_erro: number } };
type Linha = {
    linha: number;
    brinco: string;
    sexo: string | null;
    data_nascimento: string | null;
    peso: number | null;
    nome: string | null;
    erros: string[];
    avisos: string[];
};

const ETAPAS = ['Enviar planilha', 'Conferir colunas', 'Revisar e importar'];

export default function Importar(props: Props) {
    return (
        <AppLayout largura="normal">
            <Head title="Importar planilha" />
            <Cabecalho
                titulo="Importar planilha"
                subtitulo="Traga o rebanho que você já controla no Excel. Pode ser a sua planilha do jeito que está."
                voltar={route('animais.index')}
            />
            <div className="cartao p-5 sm:p-7">
                <Etapas etapas={ETAPAS} atual={{ upload: 0, mapear: 1, previa: 2 }[props.etapa]} />
                {props.etapa === 'upload' && <Upload recentes={props.recentes} />}
                {props.etapa === 'mapear' && <Mapear {...props} />}
                {props.etapa === 'previa' && <Previa {...props} />}
            </div>
        </AppLayout>
    );
}

function Upload({ recentes }: { recentes: Extract<Props, { etapa: 'upload' }>['recentes'] }) {
    const { setData, post, processing, errors, progress } = useForm<{ arquivo: File | null; tipo: string }>({ arquivo: null, tipo: 'animais' });
    const [arrastando, setArrastando] = useState(false);
    const enviar = (f: File | null) => {
        if (!f) return;
        setData('arquivo', f);
        setTimeout(() => post(route('importacao.store'), { forceFormData: true }), 0);
    };
    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="cartao-capim flex items-center gap-4 p-4">
                    <FileSpreadsheet className="text-mata size-10 shrink-0" />
                    <div>
                        <div className="font-bold">Primeira vez?</div>
                        <div className="text-muted-foreground text-sm">Baixe o modelo com as colunas certas e um exemplo preenchido.</div>
                    </div>
                </div>
                <Button asChild variant="outline" size="lg">
                    <a href={route('importacao.modelo')}>
                        <Download /> Baixar modelo de planilha
                    </a>
                </Button>
            </div>
            <label
                onDragOver={(e) => {
                    e.preventDefault();
                    setArrastando(true);
                }}
                onDragLeave={() => setArrastando(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setArrastando(false);
                    enviar(e.dataTransfer.files?.[0] ?? null);
                }}
                className={cn(
                    'flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-3 border-dashed p-6 text-center transition-colors',
                    arrastando ? 'border-broto bg-capim-50' : 'border-input hover:border-broto/70',
                    'dark:bg-secondary',
                )}
            >
                {processing ? (
                    <>
                        <LoaderCircle className="text-broto size-12 animate-spin" />
                        <span className="text-lg font-bold">Lendo planilha… {progress?.percentage ? `${progress.percentage}%` : ''}</span>
                    </>
                ) : (
                    <>
                        <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 2.2 }}>
                            <UploadCloud className="text-broto size-14" />
                        </motion.div>
                        <span className="text-xl font-bold">Toque para escolher a planilha</span>
                        <span className="text-muted-foreground">ou arraste o arquivo aqui · Excel, .csv ou o PDF do inventário do SIGEN+</span>
                    </>
                )}
                <input
                    type="file"
                    className="sr-only"
                    accept=".xlsx,.xls,.csv,.ods,.txt,.pdf"
                    onChange={(e) => enviar(e.target.files?.[0] ?? null)}
                />
            </label>
            {errors.arquivo && <p className="bg-terra-50 text-terra rounded-xl p-3 font-semibold">{errors.arquivo}</p>}
            <p className="text-muted-foreground text-sm">
                Também funciona com arquivos exportados do SIGEN+ (CIDASC), se você tiver: o sistema reconhece as colunas e você confere na próxima
                etapa.
            </p>
            {recentes.length > 0 && (
                <div>
                    <h3 className="mb-2 font-bold">Importações recentes</h3>
                    <ul className="divide-y rounded-xl border">
                        {recentes.map((r) => (
                            <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                                <span className="min-w-0 flex-1 truncate font-semibold">{r.nome_original}</span>
                                <span className="text-muted-foreground text-sm">{fData(r.created_at)}</span>
                                {r.status === 'concluido' ? (
                                    <Selo tom="verde">{r.importadas} importados</Selo>
                                ) : (
                                    <Link href={route('importacao.mapear', r.id)} className="text-broto-600 font-semibold">
                                        Continuar
                                    </Link>
                                )}
                                {r.recusadas > 0 && (
                                    <a href={route('importacao.relatorio', r.id)} className="text-terra text-sm font-semibold underline">
                                        {r.recusadas} recusadas (baixar)
                                    </a>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

function Mapear({ importacao, amostra, campos }: Extract<Props, { etapa: 'mapear' }>) {
    const [map, setMap] = useState<Record<string, number | null>>(importacao.mapeamento ?? {});
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const cab = importacao.cabecalhos ?? [];
    const usados = new Set(Object.values(map).filter((v) => v !== null && v !== undefined));
    const encontrados = campos.filter((c) => map[c.chave] !== null && map[c.chave] !== undefined).length;

    return (
        <div>
            <p className="mb-1 text-lg">
                Lemos <b>{importacao.total_linhas} linhas</b> de <b>{importacao.nome_original}</b>.
            </p>
            <p className="text-muted-foreground mb-5">
                Já ligamos {encontrados} colunas automaticamente. Confira se está certo: para cada informação do AgroTrack, escolha a coluna da sua
                planilha.
            </p>
            <div className="grid gap-3">
                {campos.map((c) => {
                    const idx = map[c.chave];
                    const exemplo =
                        idx !== null && idx !== undefined
                            ? amostra
                                  .map((l) => l[idx])
                                  .filter((x) => x !== null && x !== '')
                                  .slice(0, 2)
                                  .join(', ')
                            : '';
                    return (
                        <div
                            key={c.chave}
                            className={cn(
                                'grid items-center gap-2 rounded-xl p-3 sm:grid-cols-[1fr_1.2fr]',
                                idx !== null && idx !== undefined ? 'bg-capim-50 dark:bg-secondary' : 'bg-muted/60',
                            )}
                        >
                            <div>
                                <div className="font-bold">
                                    {c.rotulo} {c.obrigatorio && <span className="text-terra">*</span>}
                                </div>
                                {idx !== null && idx !== undefined ? (
                                    <div className="text-muted-foreground text-sm">
                                        A coluna “{cab[idx]}” da sua planilha é {c.rotulo.toLowerCase()}?
                                        {exemplo && (
                                            <>
                                                {' '}
                                                Ex.: <b>{exemplo}</b>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-muted-foreground text-sm">
                                        {c.obrigatorio ? 'Obrigatório: escolha a coluna' : 'Não encontrada (opcional)'}
                                    </div>
                                )}
                            </div>
                            <Selecao
                                value={idx ?? ''}
                                onChange={(e) => setMap({ ...map, [c.chave]: e.target.value === '' ? null : Number(e.target.value) })}
                                aria-label={`Coluna para ${c.rotulo}`}
                            >
                                <option value="">— Não importar —</option>
                                {cab.map((h, i) => (
                                    <option key={i} value={i} disabled={usados.has(i) && idx !== i}>
                                        {h}
                                    </option>
                                ))}
                            </Selecao>
                        </div>
                    );
                })}
            </div>
            {erro && <p className="bg-terra-50 text-terra mt-4 rounded-xl p-3 font-semibold">{erro}</p>}
            <div className="mt-6 flex justify-between gap-3">
                <Button variant="outline" asChild>
                    <Link href={route('importacao.create')}>Trocar arquivo</Link>
                </Button>
                <Button
                    size="lg"
                    disabled={enviando}
                    onClick={() => {
                        setEnviando(true);
                        router.post(
                            route('importacao.validar', importacao.id),
                            { mapeamento: map },
                            { onError: (e) => setErro(e.mapeamento), onFinish: () => setEnviando(false) },
                        );
                    }}
                >
                    Conferir linhas <ArrowRight />
                </Button>
            </div>
        </div>
    );
}

function Previa({ importacao, linhas, resumo }: Extract<Props, { etapa: 'previa' }>) {
    const [filtro, setFiltro] = useState<'todas' | 'erro' | 'aviso'>(resumo.com_erro ? 'erro' : 'todas');
    const [importando, setImportando] = useState(false);
    const visiveis = linhas.filter((l) => (filtro === 'erro' ? l.erros.length : filtro === 'aviso' ? l.avisos.length && !l.erros.length : true));

    return (
        <div>
            <div className="mb-5 grid gap-3 sm:grid-cols-3">
                <button
                    onClick={() => setFiltro('todas')}
                    className={cn('rounded-2xl p-4 text-left', filtro === 'todas' ? 'ring-broto ring-3' : '', 'bg-capim-50 dark:bg-secondary')}
                >
                    <CheckCircle2 className="text-broto mb-1" />
                    <div className="text-3xl font-extrabold">{resumo.validas}</div>
                    <div className="font-semibold">prontas para importar</div>
                </button>
                <button
                    onClick={() => setFiltro('aviso')}
                    className={cn('bg-sol-50 dark:bg-sol/15 rounded-2xl p-4 text-left', filtro === 'aviso' && 'ring-sol ring-3')}
                >
                    <AlertTriangle className="text-sol mb-1" />
                    <div className="text-3xl font-extrabold">{resumo.com_aviso}</div>
                    <div className="font-semibold">com aviso (importa assim mesmo)</div>
                </button>
                <button
                    onClick={() => setFiltro('erro')}
                    className={cn('bg-terra-50 dark:bg-terra/15 rounded-2xl p-4 text-left', filtro === 'erro' && 'ring-terra ring-3')}
                >
                    <XCircle className="text-terra mb-1" />
                    <div className="text-3xl font-extrabold">{resumo.com_erro}</div>
                    <div className="font-semibold">com erro (não serão importadas)</div>
                </button>
            </div>
            <div className="max-h-[55vh] overflow-auto rounded-xl border">
                <table className="w-full text-left text-sm sm:text-base">
                    <thead className="bg-muted sticky top-0">
                        <tr>
                            <th className="p-3">Linha</th>
                            <th className="p-3">Brinco</th>
                            <th className="p-3">Sexo</th>
                            <th className="hidden p-3 sm:table-cell">Nascimento</th>
                            <th className="hidden p-3 sm:table-cell">Peso</th>
                            <th className="p-3">Situação</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visiveis.map((l) => (
                            <tr
                                key={l.linha}
                                className={cn(
                                    'border-t align-top',
                                    l.erros.length ? 'bg-terra-50/70 dark:bg-terra/10' : l.avisos.length ? 'bg-sol-50/70 dark:bg-sol/10' : '',
                                )}
                            >
                                <td className="p-3 font-semibold">{l.linha}</td>
                                <td className="p-3 font-bold">{l.brinco || '—'}</td>
                                <td className="p-3">{l.sexo ?? '—'}</td>
                                <td className="hidden p-3 sm:table-cell">{fData(l.data_nascimento)}</td>
                                <td className="hidden p-3 sm:table-cell">{l.peso ?? '—'}</td>
                                <td className="p-3">
                                    {l.erros.map((e, i) => (
                                        <div key={i} className="text-terra font-semibold">
                                            ✕ {e}
                                        </div>
                                    ))}
                                    {l.avisos.map((e, i) => (
                                        <div key={i} className="text-sol font-medium">
                                            ! {e}
                                        </div>
                                    ))}
                                    {!l.erros.length && !l.avisos.length && <span className="text-broto-600 font-semibold">✓ OK</span>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {visiveis.length === 0 && <p className="text-muted-foreground p-6 text-center">Nada neste filtro.</p>}
            </div>
            <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
                <Button variant="outline" asChild>
                    <Link href={route('importacao.mapear', importacao.id)}>Voltar às colunas</Link>
                </Button>
                {importando ? (
                    <div className="flex items-center gap-3 font-bold">
                        <CheckAnimado tamanho={44} /> Importando…
                    </div>
                ) : (
                    <Button
                        size="lg"
                        disabled={resumo.validas === 0}
                        onClick={() => {
                            setImportando(true);
                            router.post(route('importacao.importar', importacao.id), {}, { onFinish: () => setImportando(false) });
                        }}
                    >
                        Importar {resumo.validas} {resumo.validas === 1 ? 'animal' : 'animais'}
                    </Button>
                )}
            </div>
            {resumo.com_erro > 0 && (
                <p className="text-muted-foreground mt-3 text-sm sm:text-right">
                    As linhas com erro vão para um relatório em Excel que você pode baixar, corrigir e importar de novo.
                </p>
            )}
        </div>
    );
}
