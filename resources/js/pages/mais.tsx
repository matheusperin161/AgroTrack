import { ItemSequencia, Sequencia } from '@/components/agro/animacoes';
import {
    IconeBalanca,
    IconeCaixa,
    IconeCeleiro,
    IconeDna,
    IconeFerramentas,
    IconeGrafico,
    IconePrancheta,
    IconeSeringa,
} from '@/components/agro/icones';
import AppLayout from '@/layouts/app-layout';
import type { SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Baby, Bell, History, LogOut, Receipt, Upload, UserRound, Users } from 'lucide-react';
import type { ReactNode } from 'react';

export default function Mais() {
    const { auth, contadores } = usePage<SharedData>().props;
    const itens: { rotulo: string; href: string; icone: ReactNode; selo?: number }[] = [
        { rotulo: 'Reprodução', href: route('reproducao.index'), icone: <Baby className="size-7" /> },
        { rotulo: 'Pesagens', href: route('pesagens.index'), icone: <IconeBalanca /> },
        { rotulo: 'Estoque', href: route('estoque.index'), icone: <IconeCaixa /> },
        { rotulo: 'Sanidade', href: route('sanidade.index'), icone: <IconeSeringa /> },
        { rotulo: 'O que falta fazer', href: route('sanidade.pendencias'), icone: <IconePrancheta />, selo: contadores?.pendencias_atrasadas },
        { rotulo: 'Raças', href: route('racas.index'), icone: <IconeDna /> },
        { rotulo: 'Relatórios', href: route('relatorios'), icone: <IconeGrafico /> },
        { rotulo: 'Pastos e lotes', href: route('cadastros.index'), icone: <IconeCeleiro /> },
        { rotulo: 'Importar planilha', href: route('importacao.create'), icone: <Upload className="size-7" /> },
        { rotulo: 'Alertas', href: route('alertas'), icone: <Bell className="size-7" />, selo: contadores?.alertas },
        { rotulo: 'Despesas', href: route('despesas.index'), icone: <Receipt className="size-7" /> },
        { rotulo: 'Funcionários', href: route('funcionarios.index'), icone: <Users className="size-7" /> },
        { rotulo: 'Configurações', href: route('propriedade.edit'), icone: <IconeFerramentas /> },
        { rotulo: 'Meu perfil', href: route('profile.edit'), icone: <UserRound className="size-7" /> },
        ...(auth.pode_gerenciar ? [{ rotulo: 'Histórico de alterações', href: route('auditoria'), icone: <History className="size-7" /> }] : []),
    ];
    return (
        <AppLayout>
            <Head title="Mais" />
            <h1 className="mb-5 text-2xl font-extrabold">Mais opções</h1>
            <Sequencia className="grid grid-cols-3 gap-3 sm:grid-cols-4" atraso={0.03}>
                {itens.map((i) => (
                    <ItemSequencia key={i.rotulo} whileTap={{ scale: 0.95 }}>
                        <Link
                            href={i.href}
                            className="cartao relative flex aspect-square flex-col items-center justify-center gap-2 p-2 text-center text-sm font-bold"
                        >
                            <span className="bg-capim text-mata dark:bg-secondary dark:text-capim grid size-14 place-items-center rounded-2xl [&_svg]:size-7">
                                {i.icone}
                            </span>
                            {i.rotulo}
                            {!!i.selo && <span className="bg-terra absolute top-2 right-2 rounded-full px-2 text-xs text-white">{i.selo}</span>}
                        </Link>
                    </ItemSequencia>
                ))}
            </Sequencia>
            <Link
                method="post"
                href={route('logout')}
                as="button"
                className="text-terra mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl font-bold"
            >
                <LogOut className="size-5" /> Sair
            </Link>
        </AppLayout>
    );
}
