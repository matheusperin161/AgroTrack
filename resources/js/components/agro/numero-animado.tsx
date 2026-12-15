import { animate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/** Número que "conta" até o valor ao aparecer na tela. */
export function NumeroAnimado({
    valor,
    formatar = (n) => Math.round(n).toLocaleString('pt-BR'),
    duracao = 1.1,
}: {
    valor: number;
    formatar?: (n: number) => string;
    duracao?: number;
}) {
    const ref = useRef<HTMLSpanElement>(null);
    const visivel = useInView(ref, { once: true });
    const reduzir = useReducedMotion();
    const [atual, setAtual] = useState(reduzir ? valor : 0);

    useEffect(() => {
        if (!visivel) return;
        if (reduzir) {
            setAtual(valor);
            return;
        }
        const c = animate(0, valor, { duration: duracao, ease: [0.16, 1, 0.3, 1], onUpdate: setAtual });
        return () => c.stop();
    }, [visivel, valor, reduzir, duracao]);

    return (
        <span ref={ref} className="numero">
            {formatar(atual)}
        </span>
    );
}
