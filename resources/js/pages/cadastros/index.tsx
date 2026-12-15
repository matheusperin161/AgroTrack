import { Aba, Abas } from '@/components/agro/abas';
import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Interruptor, Selecao } from '@/components/agro/campo';
import { EstadoVazio } from '@/components/agro/estado-vazio';
import { IconeCeleiro } from '@/components/agro/icones';
import { Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { numero, plural } from '@/lib/formato';
import { cn } from '@/lib/utils';
import { Head, Link, useForm } from '@inertiajs/react';
import { Fence, Pencil, Phone, Plus, Tag, Users } from 'lucide-react';
import { useState } from 'react';

type Pasto = {
    id: number;
    nome: string;
    area_ha: string | null;
    capacidade_ua: string | null;
    forrageira: string | null;
    ativo: boolean;
    observacoes: string | null;
    animais_count: number;
    lotacao_ua_ha: number | null;
};
type Lote = {
    id: number;
    nome: string;
    descricao: string | null;
    pasto_id: number | null;
    pasto: { nome: string } | null;
    ativo: boolean;
    animais_count: number;
};
type Contato = {
    id: number;
    tipo: string;
    nome: string;
    cpf_cnpj: string | null;
    telefone: string | null;
    email: string | null;
    cidade: string | null;
    uf: string | null;
    observacoes: string | null;
};
type Props = { pastos: Pasto[]; lotes: Lote[]; contatos: Contato[]; tiposContato: Record<string, string> };
type Edicao = { tipo: 'pasto'; item: Pasto | null } | { tipo: 'lote'; item: Lote | null } | { tipo: 'contato'; item: Contato | null };

export default function Cadastros({ pastos, lotes, contatos, tiposContato }: Props) {
    const [aba, setAba] = useState('pastos');
    const [edicao, setEdicao] = useState<Edicao | null>(null);
    const novo = () =>
        setEdicao(
            aba === 'pastos' ? { tipo: 'pasto', item: null } : aba === 'lotes' ? { tipo: 'lote', item: null } : { tipo: 'contato', item: null },
        );
    return (
        <AppLayout>
            <Head title="Pastos, lotes e contatos" />
            <Cabecalho
                titulo="Pastos, lotes e contatos"
                icone={<IconeCeleiro />}
                acoes={
                    <Button onClick={novo}>
                        <Plus /> {aba === 'pastos' ? 'Novo pasto' : aba === 'lotes' ? 'Novo lote' : 'Novo contato'}
                    </Button>
                }
            />
            <Abas
                valor={aba}
                onChange={setAba}
                id="cad"
                abas={[
                    { valor: 'pastos', rotulo: 'Pastos', icone: <Fence /> },
                    { valor: 'lotes', rotulo: 'Lotes', icone: <Tag /> },
                    { valor: 'contatos', rotulo: 'Contatos', icone: <Users /> },
                ]}
            >
                <Aba value="pastos">
                    {pastos.length === 0 ? (
                        <EstadoVazio
                            titulo="Nenhum pasto"
                            texto="Cadastre seus piquetes para saber onde cada animal está."
                            acoes={
                                <Button onClick={novo}>
                                    <Plus /> Cadastrar pasto
                                </Button>
                            }
                        />
                    ) : (
                        <Sequencia className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {pastos.map((p) => {
                                const ocup = p.capacidade_ua ? Math.min(100, ((p.animais_count * 0.8) / Number(p.capacidade_ua)) * 100) : null;
                                return (
                                    <ItemSequencia key={p.id} className={cn('cartao p-5', !p.ativo && 'opacity-60')}>
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <h3 className="text-lg font-bold">{p.nome}</h3>
                                                <p className="text-muted-foreground text-sm">
                                                    {[p.area_ha && `${numero(p.area_ha, 1)} ha`, p.forrageira].filter(Boolean).join(' · ') ||
                                                        'Sem detalhes'}
                                                </p>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Editar"
                                                onClick={() => setEdicao({ tipo: 'pasto', item: p })}
                                            >
                                                <Pencil />
                                            </Button>
                                        </div>
                                        <Link href={route('animais.index', { pasto_id: p.id })} className="mt-3 block text-2xl font-extrabold">
                                            {plural(p.animais_count, 'animal', 'animais')}
                                        </Link>
                                        {p.lotacao_ua_ha != null && (
                                            <p className="text-muted-foreground text-sm">Lotação {numero(p.lotacao_ua_ha, 2)} UA/ha</p>
                                        )}
                                        {ocup != null && (
                                            <div className="bg-muted mt-2 h-2.5 overflow-hidden rounded-full">
                                                <div
                                                    className={cn(
                                                        'h-full rounded-full transition-all duration-1000',
                                                        ocup > 90 ? 'bg-terra' : ocup > 70 ? 'bg-sol' : 'bg-broto',
                                                    )}
                                                    style={{ width: `${ocup}%` }}
                                                />
                                            </div>
                                        )}
                                    </ItemSequencia>
                                );
                            })}
                        </Sequencia>
                    )}
                </Aba>
                <Aba value="lotes">
                    {lotes.length === 0 ? (
                        <EstadoVazio
                            titulo="Nenhum lote"
                            texto="Lotes agrupam animais para manejar todos de uma vez."
                            acoes={
                                <Button onClick={novo}>
                                    <Plus /> Cadastrar lote
                                </Button>
                            }
                        />
                    ) : (
                        <Sequencia className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {lotes.map((l) => (
                                <ItemSequencia key={l.id} className={cn('cartao p-5', !l.ativo && 'opacity-60')}>
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h3 className="text-lg font-bold">{l.nome}</h3>
                                            <p className="text-muted-foreground text-sm">
                                                {l.descricao || (l.pasto ? `No ${l.pasto.nome}` : 'Sem pasto definido')}
                                            </p>
                                        </div>
                                        <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => setEdicao({ tipo: 'lote', item: l })}>
                                            <Pencil />
                                        </Button>
                                    </div>
                                    <Link href={route('animais.index', { lote_id: l.id })} className="mt-3 block text-2xl font-extrabold">
                                        {plural(l.animais_count, 'animal', 'animais')}
                                    </Link>
                                    {!l.ativo && <Selo>Inativo</Selo>}
                                </ItemSequencia>
                            ))}
                        </Sequencia>
                    )}
                </Aba>
                <Aba value="contatos">
                    {contatos.length === 0 ? (
                        <EstadoVazio
                            titulo="Nenhum contato"
                            texto="Fornecedores, compradores, frigoríficos e veterinários."
                            acoes={
                                <Button onClick={novo}>
                                    <Plus /> Cadastrar contato
                                </Button>
                            }
                        />
                    ) : (
                        <Sequencia className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {contatos.map((c) => (
                                <ItemSequencia key={c.id} className="cartao p-5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <Selo tom="verde">{tiposContato[c.tipo] ?? c.tipo}</Selo>
                                            <h3 className="mt-1 text-lg font-bold">{c.nome}</h3>
                                            <p className="text-muted-foreground text-sm">{[c.cidade, c.uf].filter(Boolean).join(' / ')}</p>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Editar"
                                            onClick={() => setEdicao({ tipo: 'contato', item: c })}
                                        >
                                            <Pencil />
                                        </Button>
                                    </div>
                                    {c.telefone && (
                                        <a
                                            href={`tel:${c.telefone.replace(/\D/g, '')}`}
                                            className="text-mata dark:text-capim mt-2 inline-flex min-h-11 items-center gap-2 font-semibold"
                                        >
                                            <Phone className="size-4" /> {c.telefone}
                                        </a>
                                    )}
                                </ItemSequencia>
                            ))}
                        </Sequencia>
                    )}
                </Aba>
            </Abas>
            {edicao && (
                <FormCadastro
                    key={edicao.tipo + (edicao.item?.id ?? 'n')}
                    edicao={edicao}
                    pastos={pastos}
                    tiposContato={tiposContato}
                    onFechar={() => setEdicao(null)}
                />
            )}
        </AppLayout>
    );
}

function FormCadastro({
    edicao,
    pastos,
    tiposContato,
    onFechar,
}: {
    edicao: Edicao;
    pastos: Pasto[];
    tiposContato: Record<string, string>;
    onFechar: () => void;
}) {
    const i = (edicao.item ?? {}) as Record<string, unknown>;
    const s = (k: string, d = '') => (i[k] == null ? d : String(i[k]));
    const { data, setData, post, processing, errors } = useForm<Record<string, string | boolean>>({
        nome: s('nome'),
        ativo: i.ativo === undefined ? true : !!i.ativo,
        ...(edicao.tipo === 'pasto'
            ? { area_ha: s('area_ha'), capacidade_ua: s('capacidade_ua'), forrageira: s('forrageira'), observacoes: s('observacoes') }
            : {}),
        ...(edicao.tipo === 'lote' ? { descricao: s('descricao'), pasto_id: s('pasto_id') } : {}),
        ...(edicao.tipo === 'contato'
            ? {
                  tipo: s('tipo', 'fornecedor'),
                  cpf_cnpj: s('cpf_cnpj'),
                  telefone: s('telefone'),
                  email: s('email'),
                  cidade: s('cidade'),
                  uf: s('uf', 'SC'),
                  observacoes: s('observacoes'),
              }
            : {}),
    });
    const rota = edicao.tipo === 'pasto' ? 'cadastros.pastos' : edicao.tipo === 'lote' ? 'cadastros.lotes' : 'cadastros.contatos';
    const salvar = (e: React.FormEvent) => {
        e.preventDefault();
        post(route(rota, edicao.item?.id), { preserveScroll: true, onSuccess: onFechar });
    };
    const t = (k: string, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
        <Campo rotulo={rotulo} erro={errors[k]}>
            <Input value={String(data[k] ?? '')} onChange={(e) => setData(k, e.target.value)} {...extra} />
        </Campo>
    );
    const titulo = { pasto: 'pasto', lote: 'lote', contato: 'contato' }[edicao.tipo];
    return (
        <Dialog open onOpenChange={(v) => !v && onFechar()}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl">{edicao.item ? `Editar ${titulo}` : `Novo ${titulo}`}</DialogTitle>
                </DialogHeader>
                <form onSubmit={salvar} className="space-y-4">
                    {edicao.tipo === 'contato' && (
                        <Campo rotulo="Tipo" erro={errors.tipo}>
                            <Selecao value={String(data.tipo)} onChange={(e) => setData('tipo', e.target.value)}>
                                {Object.entries(tiposContato).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                    )}
                    {t('nome', 'Nome', { autoFocus: true, required: true })}
                    {edicao.tipo === 'pasto' && (
                        <div className="grid grid-cols-2 gap-4">
                            {t('area_ha', 'Área (ha)', { type: 'number', step: '0.01', inputMode: 'decimal' })}
                            {t('capacidade_ua', 'Capacidade (UA)', { type: 'number', step: '0.1', inputMode: 'decimal' })}
                            <div className="col-span-2">{t('forrageira', 'Capim / forrageira', { placeholder: 'Ex.: Tifton 85' })}</div>
                        </div>
                    )}
                    {edicao.tipo === 'lote' && (
                        <>
                            {t('descricao', 'Descrição', { placeholder: 'Ex.: Garrotes para engorda' })}
                            <Campo rotulo="Pasto" erro={errors.pasto_id}>
                                <Selecao value={String(data.pasto_id)} onChange={(e) => setData('pasto_id', e.target.value)}>
                                    <option value="">Nenhum</option>
                                    {pastos.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.nome}
                                        </option>
                                    ))}
                                </Selecao>
                            </Campo>
                        </>
                    )}
                    {edicao.tipo === 'contato' && (
                        <div className="grid grid-cols-2 gap-4">
                            {t('telefone', 'Telefone', { type: 'tel', inputMode: 'tel' })}
                            {t('cpf_cnpj', 'CPF/CNPJ')}
                            <div className="col-span-2">{t('email', 'E-mail', { type: 'email' })}</div>
                            {t('cidade', 'Cidade')}
                            {t('uf', 'UF', { maxLength: 2 })}
                        </div>
                    )}
                    {edicao.tipo !== 'contato' && edicao.item && (
                        <Interruptor marcado={!!data.ativo} onChange={(v) => setData('ativo', v)} rotulo="Ativo" />
                    )}
                    <Button type="submit" size="lg" className="w-full" disabled={processing}>
                        Salvar
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
