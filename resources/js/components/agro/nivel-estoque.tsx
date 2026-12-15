import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

/** Barra animada de nível do estoque (enche ao aparecer) com marca do mínimo. */
export function NivelEstoque({ saldo: s, minimo: m, className }: { saldo: number | string; minimo: number | string; className?: string }) {
    const saldo = Number(s) || 0;
    const minimo = Number(m) || 0;
    const referencia = Math.max(minimo * 2, saldo, 1);
    const pct = Math.min(100, (saldo / referencia) * 100);
    const pctMin = minimo > 0 ? Math.min(100, (minimo / referencia) * 100) : null;
    const tom = saldo <= 0 ? 'bg-terra' : minimo > 0 && saldo < minimo ? 'bg-sol' : 'bg-broto';
    return (
        <div
            className={cn('bg-muted relative h-3 overflow-hidden rounded-full', className)}
            role="meter"
            aria-valuenow={saldo}
            aria-valuemin={0}
            aria-valuemax={referencia}
            aria-label="Nível do estoque"
        >
            <motion.div
                className={cn('h-full rounded-full', tom)}
                initial={{ width: 0 }}
                whileInView={{ width: `${pct}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            />
            {pctMin !== null && <span className="bg-mata/60 absolute top-0 h-full w-0.5" style={{ left: `${pctMin}%` }} title="Estoque mínimo" />}
        </div>
    );
}
