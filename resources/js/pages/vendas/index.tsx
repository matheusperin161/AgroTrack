import { IconeMoeda } from '@/components/agro/icones';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { motion } from 'framer-motion';

export default function Vendas() {
    return (
        <AppLayout largura="estreita">
            <Head title="Vendas" />
            <div className="cartao mt-6 grid place-items-center gap-4 p-10 text-center">
                <motion.div animate={{ y: [0, -8, 0], rotate: [0, -4, 4, 0] }} transition={{ duration: 3, repeat: Infinity }} className="bg-capim text-mata grid size-24 place-items-center rounded-3xl [&_svg]:size-12"><IconeMoeda /></motion.div>
                <h1 className="text-2xl font-extrabold">Vendas chega na próxima fase</h1>
                <p className="text-muted-foreground max-w-md">Venda por cabeça, por kg vivo ou por arroba, romaneio e bloqueio automático de animais em carência. O banco de dados já está pronto para isso.</p>
                <Button asChild variant="outline"><Link href={route('animais.index')}>Ver rebanho</Link></Button>
            </div>
        </AppLayout>
    );
}
