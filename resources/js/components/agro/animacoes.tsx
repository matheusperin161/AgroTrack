import { motion, type HTMLMotionProps } from 'framer-motion';

/** Container que faz os filhos entrarem em sequência. */
export function Sequencia({ children, className, atraso = 0.05, ...p }: HTMLMotionProps<'div'> & { atraso?: number }) {
    return (
        <motion.div
            className={className}
            initial="oculto"
            animate="visivel"
            variants={{ visivel: { transition: { staggerChildren: atraso } } }}
            {...p}
        >
            {children}
        </motion.div>
    );
}

export const itemSequencia = {
    oculto: { opacity: 0, y: 14 },
    visivel: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 26 } },
} as const;

export function ItemSequencia({ children, className, ...p }: HTMLMotionProps<'div'>) {
    return (
        <motion.div className={className} variants={itemSequencia} {...p}>
            {children}
        </motion.div>
    );
}

/** Check animado (salvo com sucesso). */
export function CheckAnimado({ tamanho = 72 }: { tamanho?: number }) {
    return (
        <motion.svg width={tamanho} height={tamanho} viewBox="0 0 52 52" initial="i" animate="a" aria-hidden>
            <motion.circle
                cx="26"
                cy="26"
                r="24"
                fill="#4CAF50"
                variants={{ i: { scale: 0 }, a: { scale: 1, transition: { type: 'spring', stiffness: 300, damping: 18 } } }}
                style={{ originX: '50%', originY: '50%' }}
            />
            <motion.path
                d="M15 27l7 7 15-16"
                fill="none"
                stroke="#fff"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                variants={{ i: { pathLength: 0 }, a: { pathLength: 1, transition: { delay: 0.2, duration: 0.35 } } }}
            />
        </motion.svg>
    );
}
