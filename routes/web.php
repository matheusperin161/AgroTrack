<?php

use App\Http\Controllers\AnimalController;
use App\Http\Controllers\BuscaController;
use App\Http\Controllers\CadastroController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DespesaController;
use App\Http\Controllers\FuncionarioController;
use App\Http\Controllers\ImportacaoController;
use App\Http\Controllers\PendenciaController;
use App\Http\Controllers\PesagemController;
use App\Http\Controllers\ProdutoController;
use App\Http\Controllers\PropriedadeController;
use App\Http\Controllers\ProtocoloController;
use App\Http\Controllers\RacaController;
use App\Http\Controllers\ReproducaoController;
use App\Http\Controllers\SanidadeController;
use App\Http\Controllers\VendaController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return auth()->check() ? redirect()->route('dashboard') : Inertia::render('welcome');
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('inicio', DashboardController::class)->name('dashboard');
    Route::get('busca', BuscaController::class)->name('busca');
    Route::get('mais', [PropriedadeController::class, 'mais'])->name('mais');

    // Rebanho
    Route::get('rebanho/exportar/{formato}', [AnimalController::class, 'exportar'])->whereIn('formato', ['excel', 'pdf'])->name('animais.exportar');
    Route::post('rebanho/lote', [AnimalController::class, 'lote'])->name('animais.lote');
    Route::post('rebanho/{id}/restaurar', [AnimalController::class, 'restaurar'])->name('animais.restaurar');
    Route::delete('rebanho/fotos/{foto}', [AnimalController::class, 'excluirFoto'])->name('animais.fotos.destroy');
    Route::post('rebanho/{animal}/fotos', [AnimalController::class, 'adicionarFotos'])->name('animais.fotos.store');
    Route::resource('rebanho', AnimalController::class)->parameters(['rebanho' => 'animal'])->names('animais');

    // Importação de planilha
    Route::get('importar', [ImportacaoController::class, 'create'])->name('importacao.create');
    Route::get('importar/modelo', [ImportacaoController::class, 'modelo'])->name('importacao.modelo');
    Route::post('importar', [ImportacaoController::class, 'store'])->name('importacao.store');
    Route::get('importar/{importacao}/mapear', [ImportacaoController::class, 'mapear'])->name('importacao.mapear');
    Route::post('importar/{importacao}/mapear', [ImportacaoController::class, 'validar'])->name('importacao.validar');
    Route::get('importar/{importacao}/previa', [ImportacaoController::class, 'previa'])->name('importacao.previa');
    Route::post('importar/{importacao}/importar', [ImportacaoController::class, 'importar'])->name('importacao.importar');
    Route::get('importar/{importacao}/relatorio', [ImportacaoController::class, 'relatorio'])->name('importacao.relatorio');

    // Raças
    Route::resource('racas', RacaController::class)->except(['destroy']);

    // Pesagens
    Route::get('pesagens', [PesagemController::class, 'index'])->name('pesagens.index');
    Route::get('pesagens/curral', [PesagemController::class, 'rapida'])->name('pesagens.rapida');
    Route::get('pesagens/animal', [PesagemController::class, 'animal'])->name('pesagens.animal');
    Route::post('pesagens', [PesagemController::class, 'store'])->name('pesagens.store');
    Route::post('pesagens/lote', [PesagemController::class, 'lote'])->name('pesagens.lote');
    Route::delete('pesagens/{pesagem}', [PesagemController::class, 'destroy'])->name('pesagens.destroy');

    // Manejo / Sanidade
    Route::get('manejo', [SanidadeController::class, 'index'])->name('sanidade.index');
    Route::get('manejo/registrar', [SanidadeController::class, 'create'])->name('sanidade.create');
    Route::post('manejo/registrar', [SanidadeController::class, 'store'])->name('sanidade.store');
    Route::get('manejo/o-que-falta', [PendenciaController::class, 'index'])->name('sanidade.pendencias');
    Route::post('manejo/o-que-falta', [PendenciaController::class, 'store'])->name('sanidade.pendencias.store');
    Route::post('manejo/o-que-falta/concluir', [PendenciaController::class, 'concluir'])->name('sanidade.pendencias.concluir');
    Route::post('manejo/o-que-falta/reabrir', [PendenciaController::class, 'reabrir'])->name('sanidade.pendencias.reabrir');
    Route::post('manejo/o-que-falta/{pendencia}/cancelar', [PendenciaController::class, 'cancelar'])->name('sanidade.pendencias.cancelar');
    Route::get('manejo/protocolos', [ProtocoloController::class, 'index'])->name('protocolos.index');
    Route::post('manejo/protocolos', [ProtocoloController::class, 'store'])->name('protocolos.store');
    Route::put('manejo/protocolos/{protocolo}', [ProtocoloController::class, 'update'])->name('protocolos.update');
    Route::delete('manejo/protocolos/{protocolo}', [ProtocoloController::class, 'destroy'])->name('protocolos.destroy');

    // Estoque
    Route::post('estoque/{id}/restaurar', [ProdutoController::class, 'restaurar'])->name('estoque.restaurar');
    Route::post('estoque/{produto}/entrada', [ProdutoController::class, 'entrada'])->name('estoque.entrada');
    Route::post('estoque/{produto}/saida', [ProdutoController::class, 'saida'])->name('estoque.saida');
    Route::resource('estoque', ProdutoController::class)->parameters(['estoque' => 'produto']);

    // Vendas (Fase 2)
    // Vendas
    Route::get('reproducao', [ReproducaoController::class, 'index'])->name('reproducao.index');
    Route::post('reproducao/coberturas', [ReproducaoController::class, 'coberturas'])->name('reproducao.coberturas');
    Route::post('reproducao/diagnosticos', [ReproducaoController::class, 'diagnosticos'])->name('reproducao.diagnosticos');
    Route::post('reproducao/{animal}/parto', [ReproducaoController::class, 'parto'])->name('reproducao.parto');
    Route::post('reproducao/{animal}/aborto', [ReproducaoController::class, 'aborto'])->name('reproducao.aborto');
    Route::delete('reproducao/eventos/{evento}', [ReproducaoController::class, 'destroy'])->name('reproducao.destroy');

    Route::get('vendas', [VendaController::class, 'index'])->name('vendas.index');
    Route::get('vendas/nova', [VendaController::class, 'create'])->name('vendas.create');
    Route::post('vendas', [VendaController::class, 'store'])->name('vendas.store');
    Route::get('vendas/{venda}', [VendaController::class, 'show'])->name('vendas.show');
    Route::post('vendas/{venda}/cancelar', [VendaController::class, 'cancelar'])->name('vendas.cancelar');
    Route::get('vendas/{venda}/romaneio', [VendaController::class, 'romaneio'])->name('vendas.romaneio');

    // Funcionários
    Route::resource('funcionarios', FuncionarioController::class)->only(['index', 'store', 'show', 'update', 'destroy']);
    Route::post('funcionarios/{funcionario}/pagar', [FuncionarioController::class, 'pagar'])->name('funcionarios.pagar');

    // Despesas
    Route::get('despesas', [DespesaController::class, 'index'])->name('despesas.index');
    Route::post('despesas', [DespesaController::class, 'store'])->name('despesas.store');
    Route::put('despesas/{despesa}', [DespesaController::class, 'update'])->name('despesas.update');
    Route::delete('despesas/{despesa}', [DespesaController::class, 'destroy'])->name('despesas.destroy');
    Route::post('despesas/{despesa}/pagar', [DespesaController::class, 'pagar'])->name('despesas.pagar');
    Route::post('despesas/ler-codigo', [DespesaController::class, 'lerCodigo'])->name('despesas.ler-codigo');
    Route::post('despesas/categorias', [DespesaController::class, 'categoria'])->name('despesas.categorias');

    // Cadastros
    Route::get('cadastros', [CadastroController::class, 'index'])->name('cadastros.index');
    Route::post('cadastros/pastos/{pasto?}', [CadastroController::class, 'salvarPasto'])->name('cadastros.pastos');
    Route::post('cadastros/lotes/{lote?}', [CadastroController::class, 'salvarLote'])->name('cadastros.lotes');
    Route::post('cadastros/contatos/{contato?}', [CadastroController::class, 'salvarContato'])->name('cadastros.contatos');

    // Propriedade, alertas, relatórios
    Route::get('configuracoes/propriedade', [PropriedadeController::class, 'edit'])->name('propriedade.edit');
    Route::put('configuracoes/propriedade', [PropriedadeController::class, 'update'])->name('propriedade.update');
    Route::post('configuracoes/propriedade/nova', [PropriedadeController::class, 'criar'])->name('propriedade.criar');
    Route::post('configuracoes/propriedade/{id}/trocar', [PropriedadeController::class, 'trocar'])->name('propriedade.trocar');
    Route::post('configuracoes/propriedade/usuarios', [PropriedadeController::class, 'convidar'])->name('propriedade.convidar');
    Route::get('configuracoes/auditoria', [PropriedadeController::class, 'auditoria'])->name('auditoria');
    Route::get('alertas', [PropriedadeController::class, 'alertas'])->name('alertas');
    Route::post('alertas/{alerta}/ler', [PropriedadeController::class, 'lerAlerta'])->name('alertas.ler');
    Route::get('relatorios', [PropriedadeController::class, 'relatorios'])->name('relatorios');
    Route::get('relatorios/cidasc/{formato}', [PropriedadeController::class, 'relatorioCidasc'])->whereIn('formato', ['excel', 'pdf'])->name('relatorios.cidasc');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
