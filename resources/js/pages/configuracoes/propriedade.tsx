import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Selecao } from '@/components/agro/campo';
import { IconeFerramentas } from '@/components/agro/icones';
import { Selo } from '@/components/agro/indicador';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Check, History, Moon, Palette, Plus, UserPlus, UserRound } from 'lucide-react';

type Props = {
    dados: Record<string, string | number | null>;
    usuarios: { id: number; name: string; email: string; perfil: string }[];
    perfis: Record<string, string>;
};
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

export default function ConfigPropriedade({ dados, usuarios, perfis }: Props) {
    const { auth } = usePage<SharedData>().props;
    const v = (k: string, d = '') => (dados[k] == null ? d : String(dados[k]));
    const form = useForm({
        nome: v('nome'),
        codigo_estabelecimento: v('codigo_estabelecimento'),
        inscricao_estadual: v('inscricao_estadual'),
        municipio: v('municipio'),
        uf: v('uf', 'SC'),
        area_ha: v('area_ha'),
        cotacao_arroba: v('cotacao_arroba'),
        meta_peso_abate_kg: v('meta_peso_abate_kg', '540'),
        rendimento_carcaca_padrao: v('rendimento_carcaca_padrao', '50'),
    });
    const convite = useForm({ email: '', perfil: 'operador' });
    const nova = useForm({ nome: '' });
    const pode = auth.pode_gerenciar;
    const t = (k: keyof typeof form.data, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, dica?: string) => (
        <Campo rotulo={rotulo} erro={form.errors[k]} dica={dica}>
            <Input value={form.data[k]} onChange={(e) => form.setData(k, e.target.value)} disabled={!pode} {...extra} />
        </Campo>
    );

    return (
        <AppLayout largura="estreita">
            <Head title="Configurações" />
            <Cabecalho titulo="Configurações" icone={<IconeFerramentas />} />
            <div className="mb-6 grid grid-cols-3 gap-2">
                <Button asChild variant="outline">
                    <Link href={route('profile.edit')}>
                        <UserRound /> Perfil
                    </Link>
                </Button>
                <Button asChild variant="outline">
                    <Link href={route('appearance')}>
                        <Palette /> Aparência
                    </Link>
                </Button>
                {pode && (
                    <Button asChild variant="outline">
                        <Link href={route('auditoria')}>
                            <History /> Histórico
                        </Link>
                    </Button>
                )}
            </div>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    form.put(route('propriedade.update'), { preserveScroll: true });
                }}
                className="cartao mb-6 space-y-4 p-5 sm:p-7"
            >
                <h2 className="text-xl font-bold">Dados da propriedade</h2>
                {t('nome', 'Nome da fazenda', { required: true })}
                <div className="grid gap-4 sm:grid-cols-2">
                    {t('codigo_estabelecimento', 'Código do estabelecimento (CIDASC)', {}, 'Está na ficha sanitária')}
                    {t('inscricao_estadual', 'Inscrição estadual')}
                    {t('municipio', 'Município')}
                    <Campo rotulo="UF" erro={form.errors.uf}>
                        <Selecao value={form.data.uf} onChange={(e) => form.setData('uf', e.target.value)} disabled={!pode}>
                            {UFS.map((u) => (
                                <option key={u}>{u}</option>
                            ))}
                        </Selecao>
                    </Campo>
                    {t('area_ha', 'Área total (ha)', { type: 'number', step: '0.01', inputMode: 'decimal' })}
                    {t(
                        'cotacao_arroba',
                        'Cotação da arroba (R$)',
                        { type: 'number', step: '0.01', inputMode: 'decimal' },
                        'Usada para estimar o valor do rebanho',
                    )}
                    {t('meta_peso_abate_kg', 'Meta de peso para abate (kg)', { type: 'number', inputMode: 'numeric' })}
                    {t(
                        'rendimento_carcaca_padrao',
                        'Rendimento de carcaça (%)',
                        { type: 'number', step: '0.1', inputMode: 'decimal' },
                        '50% é o padrão; 1 @ = 15 kg de carcaça',
                    )}
                </div>
                {pode && (
                    <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
                        <Check /> Salvar
                    </Button>
                )}
            </form>

            <section className="cartao mb-6 p-5 sm:p-7">
                <h2 className="mb-3 text-xl font-bold">Quem tem acesso</h2>
                <ul className="mb-4 divide-y">
                    {usuarios.map((u) => (
                        <li key={u.id} className="flex items-center justify-between gap-2 py-3">
                            <div className="min-w-0">
                                <div className="font-semibold">{u.name}</div>
                                <div className="text-muted-foreground truncate text-sm">{u.email}</div>
                            </div>
                            <Selo tom={u.perfil === 'proprietario' ? 'escuro' : 'verde'}>{perfis[u.perfil] ?? u.perfil}</Selo>
                        </li>
                    ))}
                </ul>
                {auth.perfil === 'proprietario' && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            convite.post(route('propriedade.convidar'), { preserveScroll: true, onSuccess: () => convite.reset('email') });
                        }}
                        className="bg-muted/50 grid gap-3 rounded-xl p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end"
                    >
                        <Campo rotulo="E-mail da pessoa" erro={convite.errors.email} dica="Ela precisa ter criado uma conta">
                            <Input type="email" value={convite.data.email} onChange={(e) => convite.setData('email', e.target.value)} />
                        </Campo>
                        <Campo rotulo="Perfil" erro={convite.errors.perfil}>
                            <Selecao value={convite.data.perfil} onChange={(e) => convite.setData('perfil', e.target.value)}>
                                {Object.entries(perfis).map(([k, r]) => (
                                    <option key={k} value={k}>
                                        {r}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                        <Button type="submit" disabled={convite.processing}>
                            <UserPlus /> Dar acesso
                        </Button>
                    </form>
                )}
            </section>

            <section className="cartao p-5 sm:p-7">
                <h2 className="mb-1 text-xl font-bold">Outra propriedade</h2>
                <p className="text-muted-foreground mb-3">Cada fazenda tem rebanho, estoque e usuários separados. Troque pelo menu lateral.</p>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        nova.post(route('propriedade.criar'));
                    }}
                    className="flex gap-2"
                >
                    <Input
                        placeholder="Nome da nova fazenda"
                        value={nova.data.nome}
                        onChange={(e) => nova.setData('nome', e.target.value)}
                        aria-label="Nome da nova fazenda"
                    />
                    <Button type="submit" variant="escuro" disabled={nova.processing || !nova.data.nome}>
                        <Plus /> Criar
                    </Button>
                </form>
                {nova.errors.nome && <p className="text-terra mt-1 text-sm font-semibold">{nova.errors.nome}</p>}
            </section>
            <p className="text-muted-foreground mt-4 flex items-center justify-center gap-2 text-sm">
                <Moon className="size-4" /> Tema escuro: botão no menu ou em Aparência.
            </p>
        </AppLayout>
    );
}
