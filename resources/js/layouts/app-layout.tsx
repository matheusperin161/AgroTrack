import { Avisos } from '@/components/agro/avisos';
import { BotaoFlutuante } from '@/components/agro/botao-flutuante';
import { BuscaGlobal } from '@/components/agro/busca-global';
import {
    IconeBalanca,
    IconeBoi,
    IconeCaixa,
    IconeCasa,
    IconeCeleiro,
    IconeDna,
    IconeFerramentas,
    IconeGrafico,
    IconeMoeda,
    IconePrancheta,
    IconeSeringa,
} from '@/components/agro/icones';
import { Logo } from '@/components/agro/logo';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { motion, useReducedMotion } from 'framer-motion';
import { Baby, Bell, ChevronsUpDown, LayoutGrid, LogOut, Moon, Plus, Receipt, Settings, Sun, Upload, Users } from 'lucide-react';
import type { ReactNode } from 'react';

type Item = { rotulo: string; href: string; icone: ReactNode; prefixo: string[]; selo?: number; emBreve?: boolean };

function useNavegacao() {
    const { contadores } = usePage<SharedData>().props;
    const grupos: { titulo?: string; itens: Item[] }[] = [
        { itens: [{ rotulo: 'Início', href: route('dashboard'), icone: <IconeCasa />, prefixo: ['/inicio'] }] },
        {
            titulo: 'Rebanho',
            itens: [
                { rotulo: 'Animais', href: route('animais.index'), icone: <IconeBoi />, prefixo: ['/rebanho'] },
                { rotulo: 'Pesagens', href: route('pesagens.index'), icone: <IconeBalanca />, prefixo: ['/pesagens'] },
                { rotulo: 'Reprodução', href: route('reproducao.index'), icone: <Baby className="size-6" />, prefixo: ['/reproducao'] },
                { rotulo: 'Raças', href: route('racas.index'), icone: <IconeDna />, prefixo: ['/racas'] },
                { rotulo: 'Importar planilha', href: route('importacao.create'), icone: <Upload className="size-6" />, prefixo: ['/importar'] },
            ],
        },
        {
            titulo: 'Manejo',
            itens: [
                {
                    rotulo: 'O que falta fazer',
                    href: route('sanidade.pendencias'),
                    icone: <IconePrancheta />,
                    prefixo: ['/manejo/o-que-falta'],
                    selo: contadores?.pendencias_atrasadas,
                },
                { rotulo: 'Sanidade', href: route('sanidade.index'), icone: <IconeSeringa />, prefixo: ['/manejo/registrar', '/manejo/protocolos'] },
                { rotulo: 'Estoque', href: route('estoque.index'), icone: <IconeCaixa />, prefixo: ['/estoque'] },
            ],
        },
        {
            titulo: 'Negócio',
            itens: [
                { rotulo: 'Vendas', href: route('vendas.index'), icone: <IconeMoeda />, prefixo: ['/vendas'] },
                { rotulo: 'Despesas', href: route('despesas.index'), icone: <Receipt className="size-6" />, prefixo: ['/despesas'] },
                { rotulo: 'Funcionários', href: route('funcionarios.index'), icone: <Users className="size-6" />, prefixo: ['/funcionarios'] },
                { rotulo: 'Relatórios', href: route('relatorios'), icone: <IconeGrafico />, prefixo: ['/relatorios'] },
            ],
        },
        {
            titulo: 'Fazenda',
            itens: [
                { rotulo: 'Pastos, lotes e contatos', href: route('cadastros.index'), icone: <IconeCeleiro />, prefixo: ['/cadastros'] },
                { rotulo: 'Configurações', href: route('propriedade.edit'), icone: <IconeFerramentas />, prefixo: ['/configuracoes', '/settings'] },
            ],
        },
    ];
    return grupos;
}

function ativo(url: string, prefixos: string[]) {
    const caminho = url.split('?')[0];
    return prefixos.some((p) => caminho === p || caminho.startsWith(p + '/') || (p === '/manejo' && caminho === '/manejo'));
}

function MenuLateral() {
    const { url, props } = usePage<SharedData>();
    const grupos = useNavegacao();
    const manejoRaiz = url.split('?')[0] === '/manejo';

    return (
        <aside className="bg-sidebar text-sidebar-foreground fixed inset-y-0 left-0 z-30 hidden w-72 flex-col lg:flex">
            <div className="px-6 pt-6 pb-4">
                <Link href={route('dashboard')}>
                    <Logo claro />
                </Link>
            </div>
            <SeletorPropriedade />
            <nav className="flex-1 space-y-5 overflow-y-auto px-4 py-4" aria-label="Menu principal">
                {grupos.map((g, gi) => (
                    <div key={gi}>
                        {g.titulo && <div className="text-capim/50 mb-1.5 px-3 text-xs font-bold tracking-wider uppercase">{g.titulo}</div>}
                        <ul className="space-y-1">
                            {g.itens.map((i) => {
                                const on = ativo(url, i.prefixo) || (i.rotulo === 'Sanidade' && manejoRaiz);
                                return (
                                    <li key={i.rotulo}>
                                        <Link
                                            href={i.href}
                                            className={cn(
                                                'relative flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold transition-colors',
                                                on ? 'text-white' : 'text-capim/85 hover:bg-sidebar-accent hover:text-white',
                                            )}
                                            aria-current={on ? 'page' : undefined}
                                        >
                                            {on && (
                                                <motion.span
                                                    layoutId="menu-ativo"
                                                    className="bg-broto absolute inset-0 rounded-xl"
                                                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                                                />
                                            )}
                                            <span className="relative [&>svg]:size-6">{i.icone}</span>
                                            <span className="relative flex-1">{i.rotulo}</span>
                                            {!!i.selo && (
                                                <span className="bg-terra relative rounded-full px-2 py-0.5 text-xs font-bold text-white">
                                                    {i.selo}
                                                </span>
                                            )}
                                            {i.emBreve && (
                                                <span className="relative rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase">
                                                    Em breve
                                                </span>
                                            )}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>
            <MenuUsuario nome={props.auth.user.name} />
        </aside>
    );
}

function SeletorPropriedade({ mobile = false }: { mobile?: boolean }) {
    const { propriedade, propriedades } = usePage<SharedData>().props;
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className={cn(
                    'flex min-h-12 items-center gap-2 rounded-xl text-left',
                    mobile ? 'bg-card shadow-suave px-3' : 'bg-sidebar-accent/70 hover:bg-sidebar-accent mx-4 px-4 text-white',
                )}
            >
                <IconeCeleiro className={cn('size-5 shrink-0', mobile ? 'text-broto' : 'text-broto')} />
                <span className={cn('min-w-0 flex-1 truncate font-semibold', mobile && 'max-w-[9rem] text-sm')}>{propriedade?.nome}</span>
                <ChevronsUpDown className="size-4 shrink-0 opacity-60" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-64 rounded-xl" align="start">
                <DropdownMenuLabel>Suas propriedades</DropdownMenuLabel>
                {propriedades.map((p) => (
                    <DropdownMenuItem
                        key={p.id}
                        className="min-h-11 text-base"
                        onSelect={() => p.id !== propriedade?.id && router.post(route('propriedade.trocar', p.id))}
                    >
                        <IconeCeleiro className="text-broto" /> {p.nome} {p.id === propriedade?.id && '✓'}
                    </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    className="min-h-11 text-base"
                    onSelect={() => {
                        const nome = window.prompt('Nome da nova propriedade:');
                        if (nome?.trim()) router.post(route('propriedade.criar'), { nome: nome.trim() });
                    }}
                >
                    <Plus /> Nova propriedade
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function MenuUsuario({ nome }: { nome: string }) {
    const { appearance, updateAppearance } = useAppearance();
    const escuro = appearance === 'dark';
    return (
        <div className="border-sidebar-border flex items-center gap-2 border-t p-4">
            <DropdownMenu>
                <DropdownMenuTrigger className="hover:bg-sidebar-accent flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 text-left">
                    <span className="bg-broto text-mata grid size-10 shrink-0 place-items-center rounded-full font-extrabold">
                        {nome.charAt(0).toUpperCase()}
                    </span>
                    <span className="truncate font-semibold text-white">{nome}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 rounded-xl" side="top" align="start">
                    <DropdownMenuItem asChild className="min-h-11 text-base">
                        <Link href={route('profile.edit')}>
                            <Settings /> Meu perfil
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="min-h-11 text-base">
                        <Link method="post" href={route('logout')} as="button" className="w-full">
                            <LogOut /> Sair
                        </Link>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <button
                onClick={() => updateAppearance(escuro ? 'light' : 'dark')}
                className="hover:bg-sidebar-accent grid size-12 place-items-center rounded-xl text-white"
                aria-label={escuro ? 'Usar tema claro' : 'Usar tema escuro'}
                title={escuro ? 'Tema claro' : 'Tema escuro'}
            >
                {escuro ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </button>
        </div>
    );
}

function BarraInferior() {
    const { url, props } = usePage<SharedData>();
    const itens = [
        { rotulo: 'Início', href: route('dashboard'), icone: <IconeCasa />, prefixo: ['/inicio'] },
        {
            rotulo: 'Rebanho',
            href: route('animais.index'),
            icone: <IconeBoi />,
            prefixo: ['/rebanho', '/pesagens', '/racas', '/importar', '/reproducao'],
        },
        {
            rotulo: 'Manejo',
            href: route('sanidade.pendencias'),
            icone: <IconeSeringa />,
            prefixo: ['/manejo', '/estoque'],
            selo: props.contadores?.pendencias_atrasadas,
        },
        { rotulo: 'Vendas', href: route('vendas.index'), icone: <IconeMoeda />, prefixo: ['/vendas'] },
        {
            rotulo: 'Mais',
            href: route('mais'),
            icone: <LayoutGrid className="size-6" />,
            prefixo: ['/mais', '/cadastros', '/configuracoes', '/relatorios', '/alertas', '/settings', '/despesas', '/funcionarios'],
        },
    ];
    return (
        <nav
            className="bg-card/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
            aria-label="Menu principal"
        >
            <ul className="grid grid-cols-5">
                {itens.map((i) => {
                    const on = ativo(url, i.prefixo);
                    return (
                        <li key={i.rotulo}>
                            <Link
                                href={i.href}
                                className={cn(
                                    'relative flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold',
                                    on ? 'text-mata dark:text-broto' : 'text-muted-foreground',
                                )}
                                aria-current={on ? 'page' : undefined}
                            >
                                {on && (
                                    <motion.span
                                        layoutId="barra-ativa"
                                        className="bg-capim dark:bg-secondary absolute top-1.5 h-9 w-14 rounded-full"
                                    />
                                )}
                                <span className="relative [&>svg]:size-6">{i.icone}</span>
                                <span className="relative">{i.rotulo}</span>
                                {!!i.selo && (
                                    <span className="bg-terra absolute top-1.5 right-[calc(50%-1.6rem)] grid min-w-5 place-items-center rounded-full px-1 text-[10px] text-white">
                                        {i.selo}
                                    </span>
                                )}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

function BarraTopo() {
    const { contadores } = usePage<SharedData>().props;
    return (
        <header className="bg-background/85 sticky top-0 z-30 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
                <Link href={route('dashboard')} className="lg:hidden" aria-label="Início">
                    <Logo compacto />
                </Link>
                <BuscaGlobal className="flex-1 lg:max-w-xl" />
                <div className="hidden sm:block lg:hidden">
                    <SeletorPropriedade mobile />
                </div>
                <Link
                    href={route('alertas')}
                    className="bg-card text-mata shadow-suave dark:text-capim relative grid size-12 shrink-0 place-items-center rounded-xl"
                    aria-label={`Alertas${contadores?.alertas ? `: ${contadores.alertas} não lidos` : ''}`}
                >
                    <Bell className="size-5" />
                    {!!contadores?.alertas && (
                        <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="bg-terra absolute -top-1 -right-1 grid min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold text-white"
                        >
                            {contadores.alertas}
                        </motion.span>
                    )}
                </Link>
            </div>
        </header>
    );
}

interface AppLayoutProps {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    semBotao?: boolean;
    largura?: 'normal' | 'estreita' | 'larga';
}

export default function AppLayout({ children, semBotao = false, largura = 'normal' }: AppLayoutProps) {
    const { url } = usePage();
    const reduzir = useReducedMotion();
    const larguras = { normal: 'max-w-7xl', estreita: 'max-w-3xl', larga: 'max-w-[96rem]' };

    return (
        <div className="min-h-dvh">
            <a
                href="#conteudo"
                className="bg-broto sr-only z-[60] rounded-xl px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
            >
                Pular para o conteúdo
            </a>
            <MenuLateral />
            <div className="lg:pl-72">
                <BarraTopo />
                <motion.main
                    id="conteudo"
                    key={url.split('?')[0]}
                    initial={reduzir ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className={cn('pb-seguro mx-auto px-4 pt-2 sm:px-6 lg:px-8 lg:pb-12', larguras[largura])}
                >
                    {children}
                </motion.main>
            </div>
            <BarraInferior />
            {!semBotao && <BotaoFlutuante />}
            <Avisos />
        </div>
    );
}
