import { IconeBalanca, IconeBoi, IconeCaixa, IconeSeringa } from '@/components/agro/icones';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { Head, Link } from '@inertiajs/react';

export default function Welcome() {
    const itens = [
        { icone: <IconeBoi size={28} />, t: 'Rebanho organizado', d: 'Cadastro, genealogia e importação da sua planilha.' },
        { icone: <IconeBalanca size={28} />, t: 'Pesagem no curral', d: 'Brinco, peso, Enter. GMD calculado na hora.' },
        { icone: <IconeSeringa size={28} />, t: 'Vacinas em dia', d: 'Calendário sanitário e aviso de carência.' },
        { icone: <IconeCaixa size={28} />, t: 'Estoque sob controle', d: 'Alertas de validade e estoque baixo.' },
    ];
    return (
        <AuthLayout title="Controle total no campo" description="Gestão de gado de corte simples, bonita e completa.">
            <Head title="Bem-vindo" />
            <ul className="mb-8 grid gap-3 sm:grid-cols-2">
                {itens.map((i) => (
                    <li key={i.t} className="cartao flex gap-3 p-4">
                        <span className="bg-capim text-mata grid size-12 shrink-0 place-items-center rounded-xl">{i.icone}</span>
                        <span>
                            <span className="block font-bold">{i.t}</span>
                            <span className="text-muted-foreground text-sm">{i.d}</span>
                        </span>
                    </li>
                ))}
            </ul>
            <div className="grid gap-3 sm:grid-cols-2">
                <Button asChild size="lg">
                    <Link href={route('register')}>Começar agora</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                    <Link href={route('login')}>Já tenho conta</Link>
                </Button>
            </div>
        </AuthLayout>
    );
}
