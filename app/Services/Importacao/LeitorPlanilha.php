<?php

namespace App\Services\Importacao;

use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Reader\Csv;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;

/**
 * Lê planilhas Excel (xlsx/xls/ods) e CSV "fora do padrão": detecta
 * separador do CSV, pula linhas vazias no topo e acha a linha de cabeçalho.
 */
class LeitorPlanilha
{
    /** @return array{cabecalhos: string[], linhas: array<int, array<int, mixed>>} */
    public static function ler(string $caminho): array
    {
        $ext = strtolower(pathinfo($caminho, PATHINFO_EXTENSION));
        if ($ext === 'pdf') {
            // Inventário de Animais do SIGEN+ vira uma "planilha" com as colunas padrão
            return ['cabecalhos' => InventarioSigen::CABECALHOS, 'linhas' => InventarioSigen::ler($caminho)['animais']];
        }
        if (in_array($ext, ['csv', 'txt'], true)) {
            $reader = new Csv;
            $reader->setDelimiter(self::detectarSeparador($caminho));
            $reader->setInputEncoding(self::detectarEncoding($caminho));
        } else {
            $reader = IOFactory::createReaderForFile($caminho);
        }
        $reader->setReadDataOnly(false);
        $planilha = $reader->load($caminho)->getActiveSheet();

        $linhas = [];
        foreach ($planilha->getRowIterator() as $row) {
            $celulas = [];
            $it = $row->getCellIterator();
            $it->setIterateOnlyExistingCells(false);
            foreach ($it as $cell) {
                $v = $cell->getValue();
                if (is_numeric($v) && ExcelDate::isDateTime($cell)) {
                    $v = ExcelDate::excelToDateTimeObject($v)->format('Y-m-d');
                } elseif (is_string($v)) {
                    $v = trim($v);
                }
                $celulas[] = $v;
            }
            $linhas[] = $celulas;
        }

        // Remove linhas totalmente vazias e acha o cabeçalho (1ª linha com 2+ textos)
        $linhas = array_values(array_filter($linhas, fn ($l) => count(array_filter($l, fn ($c) => $c !== null && $c !== '')) > 0));
        $idxCab = 0;
        foreach ($linhas as $i => $l) {
            if (count(array_filter($l, fn ($c) => is_string($c) && ! is_numeric($c) && $c !== '')) >= 2) {
                $idxCab = $i;
                break;
            }
        }
        $cab = array_map(fn ($c) => (string) ($c ?? ''), $linhas[$idxCab] ?? []);
        // Corta colunas vazias à direita
        while ($cab && end($cab) === '') {
            array_pop($cab);
        }
        foreach ($cab as $i => $c) {
            if ($c === '') {
                $cab[$i] = 'Coluna '.($i + 1);
            }
        }
        $dados = array_map(fn ($l) => array_slice(array_pad($l, count($cab), null), 0, count($cab)), array_slice($linhas, $idxCab + 1));

        return ['cabecalhos' => $cab, 'linhas' => $dados];
    }

    private static function detectarSeparador(string $caminho): string
    {
        $amostra = file_get_contents($caminho, false, null, 0, 4096) ?: '';
        $cont = [';' => substr_count($amostra, ';'), ',' => substr_count($amostra, ','), "\t" => substr_count($amostra, "\t")];
        arsort($cont);

        return array_key_first($cont);
    }

    private static function detectarEncoding(string $caminho): string
    {
        $amostra = file_get_contents($caminho, false, null, 0, 8192) ?: '';

        return mb_check_encoding($amostra, 'UTF-8') ? 'UTF-8' : 'ISO-8859-1';
    }
}
