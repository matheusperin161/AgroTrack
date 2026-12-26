<?php

namespace App\Services;

use App\Support\PropriedadeAtual;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class Exportacao
{
    public static function excel(string $nomeArquivo, string $titulo, array $cabecalhos, iterable $linhas)
    {
        $book = new Spreadsheet;
        $s = $book->getActiveSheet()->setTitle(mb_substr($titulo, 0, 31));
        $s->fromArray($cabecalhos, null, 'A1');
        $i = 2;
        foreach ($linhas as $l) {
            $s->fromArray(array_values($l), null, 'A'.$i++);
        }
        $ultima = $s->getHighestColumn();
        $s->getStyle("A1:{$ultima}1")->getFont()->setBold(true)->getColor()->setRGB('FFFFFF');
        $s->getStyle("A1:{$ultima}1")->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('0B3D1E');
        $s->freezePane('A2');
        $s->setAutoFilter("A1:{$ultima}".max(1, $i - 1));
        foreach (range(1, count($cabecalhos)) as $c) {
            $s->getColumnDimensionByColumn($c)->setAutoSize(true);
        }

        return response()->streamDownload(fn () => (new Xlsx($book))->save('php://output'), $nomeArquivo, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public static function pdf(string $view, array $dados, string $nomeArquivo, string $orientacao = 'portrait')
    {
        $dados['propriedade'] = PropriedadeAtual::get();
        $dados['geradoEm'] = now()->format('d/m/Y H:i');

        return Pdf::loadView($view, $dados)->setPaper('a4', $orientacao)->download($nomeArquivo);
    }

    public static function rebanhoExcel(Collection $animais)
    {
        return self::excel('rebanho-'.now()->format('Y-m-d').'.xlsx', 'Rebanho',
            ['Número do brinco', 'Brinco CIDASC', 'Tatuagem', 'Nome', 'Sexo', 'Categoria', 'Idade (meses)', 'Raça', 'Lote', 'Pasto', 'Peso atual (kg)', 'Arrobas', 'Última pesagem', 'Status'],
            $animais->map(fn ($a) => [
                $a['brinco'], $a['brinco_cidasc'] ?? null, $a['tatuagem'] ?? null, $a['nome'], $a['sexo'] === 'M' ? 'Macho' : 'Fêmea', $a['categoria_rotulo'], $a['idade_meses'],
                $a['raca'], $a['lote'], $a['pasto'], $a['peso_atual'], $a['arrobas'],
                $a['ultima_pesagem'] ? date('d/m/Y', strtotime($a['ultima_pesagem'])) : null, $a['status_rotulo'],
            ]));
    }

    public static function rebanhoPdf(Collection $animais, array $filtros)
    {
        $porCategoria = $animais->groupBy('categoria_rotulo')->map->count()->sortDesc();

        return self::pdf('pdf.rebanho', [
            'titulo' => 'Inventário do rebanho',
            'animais' => $animais,
            'porCategoria' => $porCategoria,
            'pesoMedio' => round((float) $animais->avg('peso_atual'), 1),
        ], 'rebanho-'.now()->format('Y-m-d').'.pdf', 'landscape');
    }
}
