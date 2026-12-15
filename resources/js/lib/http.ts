/** fetch JSON com o token CSRF do Laravel (cookie XSRF-TOKEN). */
function xsrf(): string {
    const m = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : '';
}

export async function http<T = unknown>(
    url: string,
    opcoes: { method?: string; corpo?: unknown } = {},
): Promise<{ ok: boolean; status: number; dados: T }> {
    const r = await fetch(url, {
        method: opcoes.method ?? 'GET',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-XSRF-TOKEN': xsrf() },
        body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
        credentials: 'same-origin',
    });
    const dados = (await r.json().catch(() => ({}))) as T;
    return { ok: r.ok, status: r.status, dados };
}

export function primeiroErro(dados: unknown): string {
    const d = dados as { message?: string; mensagem?: string; errors?: Record<string, string[]> };
    if (d?.errors) return Object.values(d.errors)[0]?.[0] ?? 'Erro ao salvar.';
    return d?.mensagem ?? d?.message ?? 'Erro ao salvar.';
}
