/** Formatação pt-BR: datas dd/mm/aaaa, R$, kg e arroba. */
const nf = (min = 0, max = 2) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: min, maximumFractionDigits: max });

export const KG_POR_ARROBA = 15;

export function data(iso?: string | null): string {
    if (!iso) return '—';
    const [a, m, d] = iso.substring(0, 10).split('-');
    return `${d}/${m}/${a}`;
}

export function dataCurta(iso?: string | null): string {
    if (!iso) return '—';
    const [, m, d] = iso.substring(0, 10).split('-');
    return `${d}/${m}`;
}

export function mesAno(iso: string): string {
    const [a, m] = iso.split('-');
    const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    return `${meses[Number(m) - 1]}/${a.substring(2)}`;
}

export function moeda(v?: number | string | null, casas = 2): string {
    if (v === null || v === undefined || v === '') return '—';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: casas, maximumFractionDigits: casas }).format(
        Number(v),
    );
}

export function numero(v?: number | string | null, casas = 0, min = 0): string {
    if (v === null || v === undefined || v === '') return '—';
    return nf(min, casas).format(Number(v));
}

export function kg(v?: number | string | null, casas = 1): string {
    if (v === null || v === undefined || v === '') return '—';
    return `${nf(0, casas).format(Number(v))} kg`;
}

export function arroba(v?: number | string | null): string {
    if (v === null || v === undefined || v === '') return '—';
    return `${nf(1, 2).format(Number(v))} @`;
}

export function gmd(v?: number | null): string {
    if (v === null || v === undefined) return '—';
    return `${nf(3, 3).format(v)} kg/dia`;
}

export function idade(meses?: number | null): string {
    if (meses === null || meses === undefined) return 'Idade não informada';
    if (meses < 1) return 'Menos de 1 mês';
    if (meses < 24) return `${meses} ${meses === 1 ? 'mês' : 'meses'}`;
    const anos = Math.floor(meses / 12);
    const resto = meses % 12;
    return `${anos} anos${resto ? ` e ${resto} ${resto === 1 ? 'mês' : 'meses'}` : ''}`;
}

export function diasAte(iso: string): number {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const d = new Date(iso.substring(0, 10) + 'T00:00:00');
    return Math.round((d.getTime() - hoje.getTime()) / 86400000);
}

export function hojeIso(): string {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().substring(0, 10);
}

export function plural(n: number, um: string, varios: string): string {
    return `${numero(n)} ${n === 1 ? um : varios}`;
}
