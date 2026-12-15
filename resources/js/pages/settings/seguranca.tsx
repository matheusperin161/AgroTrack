import { Campo, Selecao } from '@/components/agro/campo';
import { Confirmar } from '@/components/agro/confirmar';
import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Copy, KeyRound, LogOut, MonitorSmartphone, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';

type Token = {
    id: number;
    nome: string | null;
    final: string;
    ip: string | null;
    aparelho: string;
    criado_em: string | null;
    ultimo_uso_em: string | null;
    expira_em: string | null;
    atual: boolean;
    fazenda: string | null;
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Segurança', href: '/settings/seguranca' }];

function quando(iso: string | null) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function Seguranca({ sessoes, tokensApi, novoToken }: { sessoes: Token[]; tokensApi: Token[]; novoToken: string | null }) {
    const [revogar, setRevogar] = useState<Token | null>(null);
    const [copiado, setCopiado] = useState(false);
    const f = useForm({ nome: '', dias: '90', senha: '' });
    const outros = sessoes.filter((s) => !s.atual).length;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Segurança" />
            <SettingsLayout>
                <div className="space-y-10">
                    <section className="space-y-4">
                        <HeadingSmall
                            title="Aparelhos conectados"
                            description="Cada login gera um token único de 64 caracteres, que vale só para aquele aparelho e expira sozinho. Ao sair, ele é cancelado."
                        />
                        <ul className="space-y-2">
                            {sessoes.map((s) => (
                                <li key={s.id} className="bg-card flex items-center gap-3 rounded-2xl border p-3">
                                    <MonitorSmartphone className="text-broto size-6 shrink-0" />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold">
                                            {s.aparelho}{' '}
                                            {s.atual && (
                                                <span className="bg-broto/20 text-mata dark:text-broto ml-1 rounded-full px-2 py-0.5 text-xs">
                                                    este aparelho
                                                </span>
                                            )}
                                        </p>
                                        <p className="text-muted-foreground truncate text-sm">
                                            IP {s.ip ?? '—'} · último uso {quando(s.ultimo_uso_em)} · expira {quando(s.expira_em)} · token …{s.final}
                                        </p>
                                    </div>
                                    {!s.atual && (
                                        <Button variant="ghost" size="icon" aria-label="Desconectar" onClick={() => setRevogar(s)}>
                                            <LogOut />
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {outros > 0 && (
                            <Button variant="outline" onClick={() => router.post(route('seguranca.sair-outros'), {}, { preserveScroll: true })}>
                                <LogOut /> Sair de todos os outros aparelhos ({outros})
                            </Button>
                        )}
                        <p className="text-muted-foreground text-sm">
                            <ShieldCheck className="text-broto mr-1 inline size-4" />
                            Ao trocar a senha, os outros aparelhos são desconectados automaticamente.
                        </p>
                    </section>

                    <section className="space-y-4">
                        <HeadingSmall
                            title="Tokens de API"
                            description="Para ligar balança, leitor RFID ou outro sistema ao AgroTrack. Envie no cabeçalho: Authorization: Bearer <token>. Cada token vale só para a fazenda atual."
                        />
                        {novoToken && (
                            <div className="border-broto bg-broto/10 space-y-2 rounded-2xl border-2 p-4">
                                <p className="font-semibold">Copie o token agora. Por segurança ele não aparece de novo.</p>
                                <div className="flex gap-2">
                                    <Input
                                        readOnly
                                        value={novoToken}
                                        className="font-mono text-xs"
                                        onFocus={(e) => e.target.select()}
                                        aria-label="Novo token"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            navigator.clipboard?.writeText(novoToken);
                                            setCopiado(true);
                                        }}
                                    >
                                        {copiado ? <Check /> : <Copy />} {copiado ? 'Copiado' : 'Copiar'}
                                    </Button>
                                </div>
                            </div>
                        )}
                        <form
                            className="grid gap-3 sm:grid-cols-[1fr_9rem_10rem_auto] sm:items-end"
                            onSubmit={(e) => {
                                e.preventDefault();
                                f.post(route('seguranca.tokens.store'), {
                                    preserveScroll: true,
                                    onSuccess: () => {
                                        f.reset('nome', 'senha');
                                        setCopiado(false);
                                    },
                                });
                            }}
                        >
                            <Campo rotulo="Nome do token" erro={f.errors.nome}>
                                <Input value={f.data.nome} onChange={(e) => f.setData('nome', e.target.value)} placeholder="Ex.: Balança do curral" />
                            </Campo>
                            <Campo rotulo="Validade">
                                <Selecao value={f.data.dias} onChange={(e) => f.setData('dias', e.target.value)}>
                                    <option value="30">30 dias</option>
                                    <option value="90">90 dias</option>
                                    <option value="365">1 ano</option>
                                    <option value="">Sem validade</option>
                                </Selecao>
                            </Campo>
                            <Campo rotulo="Sua senha" erro={f.errors.senha}>
                                <Input
                                    type="password"
                                    autoComplete="current-password"
                                    value={f.data.senha}
                                    onChange={(e) => f.setData('senha', e.target.value)}
                                />
                            </Campo>
                            <Button type="submit" disabled={!f.data.nome || !f.data.senha || f.processing}>
                                <KeyRound /> Criar token
                            </Button>
                        </form>
                        {tokensApi.length === 0 ? (
                            <p className="text-muted-foreground text-sm">Nenhum token de API criado.</p>
                        ) : (
                            <ul className="space-y-2">
                                {tokensApi.map((t) => (
                                    <li key={t.id} className="bg-card flex items-center gap-3 rounded-2xl border p-3">
                                        <KeyRound className="text-broto size-6 shrink-0" />
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold">
                                                {t.nome} <span className="text-muted-foreground font-mono text-xs">…{t.final}</span>
                                            </p>
                                            <p className="text-muted-foreground truncate text-sm">
                                                {t.fazenda} · criado {quando(t.criado_em)} · último uso {quando(t.ultimo_uso_em)} ·{' '}
                                                {t.expira_em ? `expira ${quando(t.expira_em)}` : 'sem validade'}
                                            </p>
                                        </div>
                                        <Button variant="ghost" size="icon" aria-label="Revogar" onClick={() => setRevogar(t)}>
                                            <Trash2 className="text-terra" />
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
                <Confirmar
                    aberto={!!revogar}
                    onFechar={() => setRevogar(null)}
                    titulo={revogar?.nome && revogar.nome !== 'Login' ? `Revogar o token "${revogar.nome}"?` : 'Desconectar este aparelho?'}
                    texto="Quem estiver usando esse token perde o acesso na hora."
                    rotuloConfirmar="Sim, revogar"
                    onConfirmar={() => {
                        if (revogar)
                            router.delete(route('seguranca.tokens.destroy', revogar.id), { preserveScroll: true, onFinish: () => setRevogar(null) });
                    }}
                />
            </SettingsLayout>
        </AppLayout>
    );
}
