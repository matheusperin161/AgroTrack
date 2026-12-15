/** Ilustrações leves (SVG) para estados vazios e fallback do 3D. */
export function IlustracaoBoi({
    cor = '#e7e3da',
    corSecundaria,
    cupim = true,
    chifres = true,
    className,
}: {
    cor?: string;
    corSecundaria?: string | null;
    cupim?: boolean;
    chifres?: boolean;
    className?: string;
}) {
    const sombra = 'rgba(11,61,30,.12)';
    return (
        <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Ilustração de um bovino">
            <ellipse cx="120" cy="156" rx="92" ry="9" fill={sombra} />
            <path d="M0 150 Q60 132 120 142 T240 136 V170 H0Z" fill="#cfe2b0" />
            <path d="M0 158 Q70 146 130 154 T240 150 V170 H0Z" fill="#9cc26b" />
            {/* pernas */}
            {[62, 82, 148, 168].map((x) => (
                <g key={x}>
                    <rect x={x} y="104" width="13" height="44" rx="6" fill={cor} stroke="#00000014" />
                    <rect x={x} y="140" width="13" height="9" rx="3" fill="#3b2f2a" />
                </g>
            ))}
            {/* corpo */}
            <rect x="48" y="60" width="140" height="62" rx="31" fill={cor} stroke="#00000012" />
            {corSecundaria && <ellipse cx="96" cy="84" rx="18" ry="13" fill={corSecundaria} opacity=".85" />}
            {cupim && <path d="M150 62 q10 -22 26 -6 q4 6 2 10Z" fill={cor} stroke="#00000012" />}
            {/* cauda */}
            <path d="M50 76 q-14 18 -8 46" stroke={cor} strokeWidth="5" fill="none" strokeLinecap="round" />
            <circle cx="42" cy="124" r="5" fill="#3b2f2a" />
            {/* cabeça */}
            <g transform="translate(178 46)">
                <path d="M2 18 q8 -16 26 -12 q18 4 20 26 q2 22 -8 30 q-10 6 -22 0 q-14 -8 -16 -44Z" fill={corSecundaria ?? cor} stroke="#00000014" />
                <ellipse cx="34" cy="58" rx="13" ry="9" fill="#5a4640" />
                <circle cx="30" cy="57" r="2" fill="#2b201c" />
                <circle cx="38" cy="57" r="2" fill="#2b201c" />
                <circle cx="22" cy="28" r="3.2" fill="#1d1513" />
                <circle cx="40" cy="28" r="3.2" fill="#1d1513" />
                <ellipse cx="2" cy="22" rx="11" ry="5" fill={cor} transform="rotate(-20 2 22)" stroke="#00000014" />
                <ellipse cx="56" cy="20" rx="10" ry="5" fill={cor} transform="rotate(20 56 20)" stroke="#00000014" />
                {chifres && (
                    <>
                        <path d="M14 10 q-6 -12 2 -18" stroke="#efe6d2" strokeWidth="5" fill="none" strokeLinecap="round" />
                        <path d="M42 8 q6 -12 -2 -18" stroke="#efe6d2" strokeWidth="5" fill="none" strokeLinecap="round" />
                    </>
                )}
            </g>
        </svg>
    );
}

export function IlustracaoCaixas({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 220 150" className={className} aria-hidden>
            <ellipse cx="110" cy="138" rx="90" ry="8" fill="rgba(11,61,30,.1)" />
            <rect x="30" y="70" width="70" height="64" rx="10" fill="#d9e7c4" />
            <rect x="30" y="70" width="70" height="16" rx="8" fill="#b9d29a" />
            <rect x="108" y="54" width="82" height="80" rx="10" fill="#4caf50" />
            <rect x="108" y="54" width="82" height="18" rx="8" fill="#3e9a43" />
            <rect x="70" y="22" width="60" height="50" rx="10" fill="#0b3d1e" />
            <rect x="92" y="36" width="16" height="22" rx="4" fill="#4caf50" />
            <path d="M100 40 v14 M94 47 h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </svg>
    );
}

export function IlustracaoCalendario({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 220 150" className={className} aria-hidden>
            <ellipse cx="110" cy="138" rx="80" ry="8" fill="rgba(11,61,30,.1)" />
            <rect x="45" y="22" width="130" height="110" rx="16" fill="#fff" stroke="#d9e7c4" strokeWidth="3" />
            <rect x="45" y="22" width="130" height="30" rx="14" fill="#0b3d1e" />
            {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3, 4].map((c) => (
                    <rect
                        key={`${r}${c}`}
                        x={58 + c * 22}
                        y={62 + r * 16}
                        width="14"
                        height="10"
                        rx="3"
                        fill={r === 1 && c === 2 ? '#4caf50' : '#eef4e3'}
                    />
                )),
            )}
            <circle cx="160" cy="118" r="20" fill="#4caf50" />
            <path d="M151 118 l6 6 12 -13" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
