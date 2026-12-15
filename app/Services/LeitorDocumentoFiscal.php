<?php

namespace App\Services;

use App\Models\CategoriaFinanceira;
use App\Models\Contato;
use App\Models\LancamentoFinanceiro;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Interpreta o que a câmera leu numa conta para virar despesa:
 * - código de barras ou linha digitável de boleto bancário (valor, vencimento, banco);
 * - código de barras de conta de consumo/tributo (água, luz, telefone, impostos);
 * - QR code de NFC-e (cupom fiscal) e código de barras/chave de NF-e (DANFE).
 *
 * Tudo que dá para tirar do próprio código é lido aqui, sem internet. Para NFC-e
 * emitida on-line, o valor só existe no portal da Sefaz: tentamos abrir a página
 * de consulta (apenas endereços .gov.br) e, se não der, o usuário digita o valor.
 */
class LeitorDocumentoFiscal
{
    public const BANCOS = [
        '001' => 'Banco do Brasil', '033' => 'Santander', '041' => 'Banrisul', '077' => 'Inter', '085' => 'Ailos',
        '104' => 'Caixa', '136' => 'Unicred', '197' => 'Stone', '208' => 'BTG Pactual', '237' => 'Bradesco',
        '260' => 'Nubank', '290' => 'PagBank', '323' => 'Mercado Pago', '336' => 'C6 Bank', '341' => 'Itaú',
        '389' => 'Mercantil', '422' => 'Safra', '748' => 'Sicredi', '756' => 'Sicoob', '070' => 'BRB', '004' => 'Banco do Nordeste',
    ];

    private const SEGMENTOS = [
        '1' => ['Prefeitura', 'Impostos e taxas'], '2' => ['Água e saneamento', 'Energia e água'],
        '3' => ['Energia elétrica / gás', 'Energia e água'], '4' => ['Telefone / internet', 'Outras despesas'],
        '5' => ['Órgão público', 'Impostos e taxas'], '6' => ['Conta', 'Outras despesas'],
        '7' => ['Multa de trânsito', 'Impostos e taxas'], '9' => ['Conta', 'Outras despesas'],
    ];

    /** Palavras no nome/atividade do emitente que indicam a categoria. */
    private const CATEGORIA_POR_PALAVRA = [
        'Combustível' => ['combust', 'posto', 'petrol', 'diesel', 'auto posto'],
        'Medicamentos e vacinas' => ['veterin', 'farmac', 'agropecu', 'vacina'],
        'Alimentação (ração, sal, silagem)' => ['racao', 'ração', 'nutri', 'sal mineral', 'cereal', 'grão', 'grao'],
        'Máquinas e manutenção' => ['peça', 'peca', 'mecan', 'trator', 'implement', 'pneu', 'maquin'],
        'Pastagem e adubação' => ['adubo', 'fertiliz', 'semente', 'calcar'],
        'Energia e água' => ['energia', 'celesc', 'eletric', 'saneamento', 'casan'],
    ];

    public function ler(string $codigo): array
    {
        $codigo = trim($codigo);
        if (preg_match('#^https?://|chNFe=|[?&]p=#i', $codigo)) {
            $r = $this->qrNfce($codigo);
        } else {
            $d = preg_replace('/\D/', '', $codigo);
            $r = match (true) {
                strlen($d) === 47 => $this->boleto($this->linhaParaBarras($d)),
                strlen($d) === 48 && $d[0] === '8' => $this->arrecadacao($this->linhaArrecadacaoParaBarras($d)),
                strlen($d) === 44 && $d[0] === '8' => $this->arrecadacao($d),
                strlen($d) === 44 && $d[3] === '9' && $this->dvBoletoOk($d) => $this->boleto($d),
                strlen($d) === 44 && $this->chaveValida($d) => $this->chaveNota($d),
                default => ['tipo' => 'desconhecido', 'aviso' => 'Não reconheci esse código. Aponte para o código de barras do boleto ou o QR code da nota.'],
            };
        }

        if (! empty($r['referencia'])) {
            $r['duplicada'] = LancamentoFinanceiro::where('referencia', $r['referencia'])->exists();
        }
        if (! empty($r['categoria'])) {
            $r['categoria_id'] = CategoriaFinanceira::idPorNome($r['categoria'], 'despesa');
        }
        if (! empty($r['fornecedor_documento'])) {
            $c = Contato::whereRaw("regexp_replace(coalesce(cpf_cnpj, ''), '[^0-9]', '', 'g') = ?", [$r['fornecedor_documento']])->first();
            if ($c) {
                $r['fornecedor_nome'] = $c->nome;
            }
        }

        return $r;
    }

    // ---------------------------------------------------------------- boletos

    public function boleto(string $b): array
    {
        $banco = substr($b, 0, 3);
        $valor = (int) substr($b, 9, 10) / 100;
        $nomeBanco = self::BANCOS[$banco] ?? "banco {$banco}";

        return [
            'tipo' => 'boleto',
            'descricao' => "Boleto {$nomeBanco}",
            'valor' => $valor > 0 ? $valor : null,
            'vencimento' => $this->vencimentoPorFator((int) substr($b, 5, 4)),
            'forma_pagamento' => 'boleto',
            'pago' => false,
            'referencia' => $b,
            'aviso' => $valor > 0 ? null : 'Boleto sem valor no código: digite o valor.',
        ];
    }

    public function arrecadacao(string $b): array
    {
        [$quem, $categoria] = self::SEGMENTOS[$b[1]] ?? ['Conta', 'Outras despesas'];
        $temValor = in_array($b[2], ['6', '7'], true);
        $valor = $temValor ? (int) substr($b, 4, 11) / 100 : null;

        return [
            'tipo' => 'conta',
            'descricao' => $quem,
            'valor' => $valor ?: null,
            'vencimento' => null,
            'forma_pagamento' => 'boleto',
            'pago' => false,
            'categoria' => $categoria,
            'referencia' => $b,
            'aviso' => 'Contas de consumo não trazem o vencimento no código: confira a data.',
        ];
    }

    /** Linha digitável (47) → código de barras (44). */
    public function linhaParaBarras(string $l): string
    {
        return substr($l, 0, 4).substr($l, 32, 1).substr($l, 33, 14).substr($l, 4, 5).substr($l, 10, 10).substr($l, 21, 10);
    }

    /** Linha de arrecadação (48, 4 blocos com dígito) → código de barras (44). */
    public function linhaArrecadacaoParaBarras(string $l): string
    {
        return substr($l, 0, 11).substr($l, 12, 11).substr($l, 24, 11).substr($l, 36, 11);
    }

    /**
     * O fator de vencimento conta dias desde 07/10/1997 e reiniciou em 1000 no dia
     * 22/02/2025 (quando passou de 9999). Fica com a data mais próxima de hoje.
     */
    public function vencimentoPorFator(int $fator, ?CarbonImmutable $hoje = null): ?string
    {
        if ($fator === 0) {
            return null;
        }
        $hoje ??= CarbonImmutable::today();
        $antigo = CarbonImmutable::create(1997, 10, 7)->addDays($fator);
        $novo = CarbonImmutable::create(2025, 2, 22)->addDays($fator - 1000);
        $data = abs($hoje->diffInDays($novo)) <= abs($hoje->diffInDays($antigo)) ? $novo : $antigo;

        return $data->toDateString();
    }

    private function dvBoletoOk(string $b): bool
    {
        $sem = substr($b, 0, 4).substr($b, 5);
        $soma = 0;
        $peso = 2;
        for ($i = strlen($sem) - 1; $i >= 0; $i--) {
            $soma += (int) $sem[$i] * $peso;
            $peso = $peso === 9 ? 2 : $peso + 1;
        }
        $dv = 11 - ($soma % 11);

        return (int) $b[4] === (in_array($dv, [0, 10, 11], true) ? 1 : $dv);
    }

    // ------------------------------------------------------------ notas fiscais

    public function chaveValida(string $c): bool
    {
        if (strlen($c) !== 44 || (int) substr($c, 4, 2) < 1 || (int) substr($c, 4, 2) > 12) {
            return false;
        }
        $soma = 0;
        $peso = 2;
        for ($i = 42; $i >= 0; $i--) {
            $soma += (int) $c[$i] * $peso;
            $peso = $peso === 9 ? 2 : $peso + 1;
        }
        $r = $soma % 11;

        return (int) $c[43] === ($r < 2 ? 0 : 11 - $r);
    }

    public function chaveNota(string $chave, array $extra = []): array
    {
        $modelo = substr($chave, 20, 2);
        $numero = ltrim(substr($chave, 25, 9), '0');
        $cnpj = substr($chave, 6, 14);
        $tipo = $modelo === '65' ? 'NFC-e' : 'NF-e';
        $fornecedor = $this->consultarCnpj($cnpj);
        $nome = $extra['fornecedor_nome'] ?? $fornecedor['nome'] ?? null;

        return array_filter([
            'tipo' => $modelo === '65' ? 'nfce' : 'nfe',
            'descricao' => trim(($nome ? $this->nomeCurto($nome).' · ' : '')."{$tipo} {$numero}"),
            'valor' => $extra['valor'] ?? null,
            'data' => $extra['data'] ?? null,
            'pago' => true,
            'fornecedor_nome' => $nome,
            'fornecedor_documento' => $cnpj,
            'categoria' => $this->categoriaPorTexto(($nome ?? '').' '.($fornecedor['atividade'] ?? '')),
            'referencia' => $chave,
            'aviso' => isset($extra['valor']) ? null : 'O valor não vem no código desta nota: digite o total.',
        ], fn ($v) => $v !== null) + ['pago' => true];
    }

    public function qrNfce(string $url): array
    {
        $query = parse_url($url, PHP_URL_QUERY) ?: $url;
        parse_str($query, $q);
        $extra = [];

        if (! empty($q['chNFe'])) { // QR versão 1 (até 2019)
            $chave = preg_replace('/\D/', '', $q['chNFe']);
            $extra['valor'] = isset($q['vNF']) ? (float) $q['vNF'] : null;
            if (! empty($q['dhEmi']) && ctype_xdigit($q['dhEmi'])) {
                $extra['data'] = substr((string) hex2bin($q['dhEmi']), 0, 10);
            }
        } else {
            $partes = explode('|', (string) ($q['p'] ?? ''));
            $chave = preg_replace('/\D/', '', $partes[0] ?? '');
            if (count($partes) >= 8) { // emitida em contingência: valor e dia vêm no QR
                $extra['valor'] = (float) $partes[4];
                $dia = (int) $partes[3];
                $mes = CarbonImmutable::create(2000 + (int) substr($chave, 2, 2), (int) substr($chave, 4, 2), 1);
                if ($dia >= 1 && $dia <= $mes->daysInMonth) {
                    $extra['data'] = $mes->day($dia)->toDateString();
                }
            } else {
                $extra = $this->consultarPortal($url);
            }
        }

        if (strlen($chave) !== 44) {
            return ['tipo' => 'desconhecido', 'aviso' => 'Esse QR code não parece ser de uma nota fiscal.'];
        }

        return $this->chaveNota($chave, array_filter($extra, fn ($v) => $v !== null));
    }

    /** Abre a página de consulta da NFC-e na Sefaz e tenta tirar total, emitente e data. */
    public function consultarPortal(string $url): array
    {
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));
        if (! config('agrotrack.consultas_externas', true) || ! preg_match('/\.gov\.br$/', $host) || ! in_array(parse_url($url, PHP_URL_SCHEME), ['http', 'https'], true)) {
            return [];
        }
        try {
            $html = Http::timeout(6)->withHeaders(['User-Agent' => 'Mozilla/5.0 AgroTrack'])->get($url)->body();
        } catch (Throwable) {
            return [];
        }
        $texto = html_entity_decode(strip_tags(preg_replace('/<(br|\/div|\/tr|\/li|\/p)[^>]*>/i', "\n", $html)), ENT_QUOTES, 'UTF-8');
        $r = [];
        if (preg_match('/class="[^"]*totalNumb txtMax[^"]*"[^>]*>\s*([\d\.]+,\d{2})/', $html, $m)
            || preg_match('/Valor (?:a pagar|total)[^\d]{0,30}([\d\.]+,\d{2})/iu', $texto, $m)) {
            $r['valor'] = (float) str_replace(['.', ','], ['', '.'], $m[1]);
        }
        if (preg_match('/class="[^"]*txtTopo[^"]*"[^>]*>\s*([^<]{3,120})</', $html, $m)) {
            $r['fornecedor_nome'] = trim(html_entity_decode($m[1], ENT_QUOTES, 'UTF-8'));
        }
        if (preg_match('/Emiss[ãa]o:?\s*(\d{2})\/(\d{2})\/(\d{4})/u', $texto, $m)) {
            $r['data'] = "{$m[3]}-{$m[2]}-{$m[1]}";
        }

        return $r;
    }

    /** Nome e atividade da empresa pelo CNPJ (BrasilAPI, dados públicos da Receita). */
    public function consultarCnpj(string $cnpj): array
    {
        $c = Contato::whereRaw("regexp_replace(coalesce(cpf_cnpj, ''), '[^0-9]', '', 'g') = ?", [$cnpj])->first();
        if ($c) {
            return ['nome' => $c->nome];
        }
        if (! config('agrotrack.consultas_externas', true)) {
            return [];
        }
        try {
            $r = Http::timeout(5)->get("https://brasilapi.com.br/api/cnpj/v1/{$cnpj}");
            if (! $r->ok()) {
                return [];
            }

            return ['nome' => $r->json('nome_fantasia') ?: $r->json('razao_social'), 'atividade' => $r->json('cnae_fiscal_descricao')];
        } catch (Throwable) {
            return [];
        }
    }

    private function categoriaPorTexto(string $texto): ?string
    {
        $t = mb_strtolower($texto);
        foreach (self::CATEGORIA_POR_PALAVRA as $cat => $palavras) {
            foreach ($palavras as $p) {
                if (str_contains($t, $p)) {
                    return $cat;
                }
            }
        }

        return null;
    }

    private function nomeCurto(string $nome): string
    {
        $nome = mb_convert_case(mb_strtolower(trim($nome)), MB_CASE_TITLE);

        return mb_strlen($nome) > 40 ? mb_substr($nome, 0, 40).'…' : $nome;
    }
}
