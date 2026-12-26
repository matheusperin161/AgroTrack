<?php

namespace App\Services\Importacao;

use Smalot\PdfParser\Parser;

/**
 * Lê o PDF "Inventário de Animais" emitido pelo SIGEN+ (CIDASC).
 * Cada linha da estratificação traz: Nº Brinco (oficial, 15 dígitos),
 * Nº Manejo (número do brinco no sistema), sexo, idade e data de nascimento.
 *
 * Só são usados dados dos animais e da unidade (nome, código oficial,
 * município). CPF, telefones e nomes de produtores são ignorados.
 */
class InventarioSigen
{
    public const CABECALHOS = ['Número do brinco', 'Brinco CIDASC', 'Sexo', 'Data de nascimento'];

    /** @return array{unidade: array{nome: ?string, codigo: ?string, municipio: ?string, uf: ?string}, animais: array<int, array{0: string, 1: string, 2: string, 3: string}>} */
    public static function ler(string $caminho): array
    {
        return self::interpretar((new Parser)->parseFile($caminho)->getText());
    }

    public static function interpretar(string $texto): array
    {
        if (! str_contains(mb_strtoupper($texto), 'INVENT') || ! preg_match('/N[ºo°]\s*Manejo|SIGEN/iu', $texto.' SIGEN')) {
            throw new \RuntimeException('Este PDF não parece um Inventário de Animais do SIGEN+.');
        }

        preg_match_all('/(\d{15})\s+(\d+)\s+(Macho|F[êe]mea)\s+\d+\s+\d+\s+(\d{2}\/\d{2}\/\d{4})/u', $texto, $m, PREG_SET_ORDER);
        $animais = array_map(fn ($r) => [$r[2], $r[1], str_starts_with($r[3], 'M') ? 'M' : 'F', $r[4]], $m);

        $unidade = ['nome' => null, 'codigo' => null, 'municipio' => null, 'uf' => null];
        if (preg_match('/Nome Unidade Explora[çc][ãa]o:\s*([^\t\n]+)/u', $texto, $x)) {
            $unidade['nome'] = trim($x[1]);
        }
        if (preg_match('/C[óo]digo Oficial:\s*([\d\-]+)/u', $texto, $x)) {
            $unidade['codigo'] = $x[1];
        }
        if (preg_match('/Localidade:\s*[^\n]*?-\s*([^\-\n]+?)\s*-\s*([A-Z]{2})\s*$/mu', $texto, $x)) {
            [$unidade['municipio'], $unidade['uf']] = [trim($x[1]), $x[2]];
        }

        return ['unidade' => $unidade, 'animais' => $animais];
    }
}
