/** Parâmetros visuais de cada raça para o bovino 3D procedural. */
export type ParametrosBovino = {
    cor: string;
    corSecundaria?: string | null;
    padrao?: 'solida' | 'cara_branca' | 'malhada' | 'pintada';
    cupim?: boolean;
    chifres?: boolean;
    escala?: number;
    sexo?: 'M' | 'F';
    modeloUrl?: string | null;
};

/** Presets das raças do catálogo (usados quando só o slug é informado). */
export const PRESETS: Record<string, ParametrosBovino> = {
    nelore: { cor: '#e7e3da', corSecundaria: '#a9a49b', cupim: true, chifres: true, escala: 1.05 },
    angus: { cor: '#1d1b1a', cupim: false, chifres: false },
    'red-angus': { cor: '#7e2d17', cupim: false, chifres: false },
    hereford: { cor: '#8a3b1f', corSecundaria: '#f4f0e6', padrao: 'cara_branca', chifres: true },
    brangus: { cor: '#211f1d', cupim: true, chifres: false, escala: 1.02 },
    braford: { cor: '#93401f', corSecundaria: '#f3eee3', padrao: 'cara_branca', cupim: true, escala: 1.05 },
    brahman: { cor: '#c9c4ba', corSecundaria: '#8e8a83', cupim: true, escala: 1.08 },
    senepol: { cor: '#9b3c1d', chifres: false },
    charoles: { cor: '#efe6cf', escala: 1.15 },
    limousin: { cor: '#b5651d', corSecundaria: '#e2b57c', escala: 1.1 },
    simental: { cor: '#c0702e', corSecundaria: '#f5efe2', padrao: 'malhada', escala: 1.15 },
    tabapua: { cor: '#e6e2d8', cupim: true, chifres: false, escala: 1.03 },
    guzera: { cor: '#8d8a85', corSecundaria: '#5c5a57', cupim: true, escala: 1.08 },
    canchim: { cor: '#e9dfc6', cupim: true, escala: 1.08 },
    devon: { cor: '#8e2f1a', escala: 0.98 },
    wagyu: { cor: '#232020', escala: 0.95 },
    'crioulo-lageano': { cor: '#8a5a3a', corSecundaria: '#efe7d8', padrao: 'malhada', escala: 0.95 },
    caracu: { cor: '#c48a3f', escala: 1.05 },
    bonsmara: { cor: '#9a4a24', cupim: true },
    'santa-gertrudis': { cor: '#8f2e1e', cupim: true, escala: 1.06 },
    'cruzamento-angus-nelore': { cor: '#2a2725', cupim: true, chifres: false },
};

export const PADRAO: ParametrosBovino = { cor: '#d8d2c4', cupim: false, chifres: true, escala: 1, padrao: 'solida' };

export type RacaLike = {
    slug?: string;
    cor_pelagem?: string;
    cor_secundaria?: string | null;
    padrao_pelagem?: ParametrosBovino['padrao'];
    tem_cupim?: boolean;
    tem_chifres?: boolean;
    escala_porte?: number;
    modelo_url?: string | null;
};

export function resolverParametros(raca?: string | RacaLike | null, extra?: Partial<ParametrosBovino>): ParametrosBovino {
    let p: ParametrosBovino = { ...PADRAO };
    if (typeof raca === 'string') {
        p = { ...p, ...(PRESETS[raca] ?? {}) };
    } else if (raca) {
        p = {
            ...p,
            ...(raca.slug ? PRESETS[raca.slug] : {}),
            cor: raca.cor_pelagem ?? p.cor,
            corSecundaria: raca.cor_secundaria ?? null,
            padrao: raca.padrao_pelagem ?? 'solida',
            cupim: raca.tem_cupim ?? p.cupim,
            chifres: raca.tem_chifres ?? p.chifres,
            escala: Number(raca.escala_porte ?? p.escala ?? 1),
            modeloUrl: raca.modelo_url ?? null,
        };
    }
    return { ...p, ...Object.fromEntries(Object.entries(extra ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== '')) };
}

/** Decide se o 3D deve ser usado neste aparelho. */
export function podeUsar3D(): boolean {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return false;
    if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return false;
    try {
        const c = document.createElement('canvas');
        return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
        return false;
    }
}
