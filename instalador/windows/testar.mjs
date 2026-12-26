// Passos de uso no navegador (Edge) para testar.ps1. A sessão fica em telas/sessao.json.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import process from 'node:process';
import { chromium } from 'playwright';

const acao = process.argv[2];
const url = 'http://127.0.0.1:8765';
const conta = { email: 'teste@fazenda.test', senha: 'senha-de-teste' };
const sessao = 'telas/sessao.json';
mkdirSync('telas', { recursive: true });

const navegador = await chromium.launch({ channel: process.env.CANAL ?? 'msedge' });
const contexto = await navegador.newContext({
    baseURL: url,
    locale: 'pt-BR',
    viewport: { width: 1366, height: 768 },
    storageState: acao !== 'usar' && acao !== 'entrar' && existsSync(sessao) ? sessao : undefined,
});
const pagina = await contexto.newPage();
const falhas = [];
pagina.on('pageerror', (e) => falhas.push(e.message));
pagina.on('response', (r) => r.status() >= 400 && falhas.push(`${r.status()} ${r.url()}`));
// Sem internet: tudo que a tela usa precisa vir do próprio computador
await contexto.route(
    (u) => /^https?:$/.test(u.protocol) && u.hostname !== '127.0.0.1',
    (r) => {
        falhas.push(`pediu internet: ${r.request().url()}`);
        return r.abort();
    },
);

/** Mesmo pedido que o formulário faz, com o token CSRF do cookie. */
async function enviar(metodo, caminho, corpo) {
    const xsrf = (await contexto.cookies()).find((c) => c.name === 'XSRF-TOKEN').value;
    const r = await contexto.request.fetch(caminho, {
        method: metodo,
        headers: { Accept: 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(xsrf) },
        ...corpo,
    });
    assert.ok(r.status() < 400, `${metodo} ${caminho}: ${r.status()} ${(await r.text()).slice(0, 300)}`);
    return r;
}
async function buscar() {
    const r = await contexto.request.get('/busca?q=1234', { headers: { Accept: 'application/json' } });
    assert.ok(r.ok(), `busca: ${r.status()}`);
    return r.text();
}

if (acao === 'usar') {
    await pagina.goto('/register');
    await pagina.fill('#name', 'João da Conceição');
    await pagina.fill('#email', conta.email);
    await pagina.fill('#password', conta.senha);
    await pagina.fill('#password_confirmation', conta.senha);
    await pagina.click('button[type=submit]');
    await pagina.waitForURL('**/inicio');
    await pagina.waitForTimeout(2500);
    await pagina.screenshot({ path: 'telas/inicio.png' });

    const r = await enviar('POST', '/rebanho', {
        multipart: {
            brinco: '1234',
            nome: 'Estrela',
            sexo: 'F',
            origem: 'nascido',
            data_nascimento: '2024-03-10',
            'fotos[]': { name: 'foto.png', mimeType: 'image/png', buffer: await pagina.screenshot() },
        },
    });
    await pagina.goto(new URL(r.url()).pathname);
    await pagina.waitForTimeout(2500);
    await pagina.screenshot({ path: 'telas/animal.png' });
    const pdf = await enviar('GET', '/rebanho/exportar/pdf');
    assert.equal((await pdf.body()).subarray(0, 4).toString(), '%PDF');
    const excel = await enviar('GET', '/rebanho/exportar/excel');
    assert.equal((await excel.body()).subarray(0, 2).toString(), 'PK');
    for (const tela of ['racas', 'pesagens', 'manejo', 'estoque', 'vendas', 'despesas', 'reproducao', 'funcionarios', 'relatorios']) {
        await pagina.goto(`/${tela}`);
        await pagina.waitForTimeout(500);
    }
}
if (acao === 'entrar') {
    await pagina.goto('/login');
    assert.equal(await pagina.getByText('Esqueci a senha').count(), 0);
    await pagina.fill('#email', conta.email);
    await pagina.fill('#password', process.env.NOVA_SENHA);
    await pagina.click('button[type=submit]');
    await pagina.waitForURL('**/inicio');
}

const achado = await buscar();
assert.match(achado, /1234/);
const id = JSON.stringify(JSON.parse(achado)).match(/"id":(\d+)/)[1];
await pagina.goto(`/rebanho/${id}`);
const foto = await pagina.locator('img[src*="/storage/"]').first().getAttribute('src');
assert.equal((await contexto.request.get(foto)).headers()['content-type'], 'image/png');

if (acao === 'excluir') {
    await enviar('DELETE', `/rebanho/${id}`, { maxRedirects: 0 });
    assert.doesNotMatch(await buscar(), /1234/);
}
await contexto.storageState({ path: sessao });
await navegador.close();
assert.deepEqual(falhas, []);
console.log(`ok: ${acao}`);
