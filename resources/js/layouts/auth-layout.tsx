import { Avisos } from '@/components/agro/avisos';
import { Bovino3D } from '@/components/agro/bovino3d';
import { Logo } from '@/components/agro/logo';
import { Link } from '@inertiajs/react';
import { motion } from 'framer-motion';

/** Tela de boas-vindas/login: boi girando devagar sobre um pasto estilizado. */
export default function AuthLayout({ children, title, description }: { children: React.ReactNode; title: string; description?: string }) {
    return (
        <div className="bg-background grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
            <div className="to-creme dark:to-background relative flex flex-col overflow-hidden bg-gradient-to-b from-[#dcebc6] via-[#eef4e3] lg:min-h-dvh dark:from-[#123620] dark:via-[#0f2617]">
                <div className="relative z-10 p-5 lg:p-10">
                    <Link href={route('home')} aria-label="Página inicial">
                        <Logo />
                    </Link>
                </div>
                <Bovino3D raca="nelore" cenario="pasto" girar interativo={false} className="h-60 sm:h-72 lg:absolute lg:inset-0 lg:h-full" />
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="relative z-10 hidden p-10 lg:mt-auto lg:block"
                >
                    <h2 className="max-w-md text-4xl leading-tight font-extrabold">Seu rebanho na palma da mão.</h2>
                    <p className="text-muted-foreground mt-3 max-w-md text-lg">
                        Pesagens, vacinas, estoque e muito mais. Simples de usar, até no curral.
                    </p>
                </motion.div>
            </div>
            <div className="flex items-start justify-center px-5 py-8 sm:items-center sm:px-10">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
                    <h1 className="text-3xl font-extrabold">{title}</h1>
                    {description && <p className="text-muted-foreground mt-2 text-lg">{description}</p>}
                    <div className="mt-8">{children}</div>
                </motion.div>
            </div>
            <Avisos />
        </div>
    );
}
