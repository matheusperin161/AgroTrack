<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Reprodução (cria) e Financeiro – fases futuras, modelados desde já.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('estacoes_monta', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->string('nome');
            $table->date('inicio');
            $table->date('fim')->nullable();
            $table->timestamps();
        });

        Schema::create('eventos_reprodutivos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->foreignId('femea_id')->constrained('animais')->cascadeOnDelete();
            $table->foreignId('estacao_monta_id')->nullable()->constrained('estacoes_monta')->nullOnDelete();
            // inseminacao | monta_natural | diagnostico | parto | aborto
            $table->string('tipo', 20);
            $table->date('data');
            $table->foreignId('touro_id')->nullable()->constrained('animais')->nullOnDelete();
            $table->string('semen')->nullable()->comment('Touro/partida do sêmen na IA');
            $table->string('resultado', 15)->nullable(); // prenhe | vazia
            $table->date('previsao_parto')->nullable();
            $table->foreignId('bezerro_id')->nullable()->constrained('animais')->nullOnDelete();
            $table->string('responsavel')->nullable();
            $table->text('observacao')->nullable();
            $table->timestamps();
        });

        Schema::create('categorias_financeiras', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->nullable()->constrained('propriedades')->cascadeOnDelete();
            $table->string('nome');
            $table->string('tipo', 10); // receita | despesa
            $table->timestamps();
        });

        Schema::create('lancamentos_financeiros', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->string('tipo', 10); // receita | despesa
            $table->foreignId('categoria_id')->nullable()->constrained('categorias_financeiras')->nullOnDelete();
            $table->string('descricao');
            $table->decimal('valor', 14, 2);
            $table->date('data');
            $table->date('vencimento')->nullable();
            $table->date('pago_em')->nullable();
            $table->string('forma_pagamento')->nullable();
            $table->foreignId('contato_id')->nullable()->constrained('contatos')->nullOnDelete();
            $table->foreignId('lote_id')->nullable()->constrained('lotes')->nullOnDelete();
            $table->foreignId('animal_id')->nullable()->constrained('animais')->nullOnDelete();
            $table->foreignId('venda_id')->nullable()->constrained('vendas')->nullOnDelete();
            // Origem automática (ex.: App\Models\Aplicacao#12)
            $table->nullableMorphs('origem');
            $table->timestamps();
            $table->index(['propriedade_id', 'data']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lancamentos_financeiros');
        Schema::dropIfExists('categorias_financeiras');
        Schema::dropIfExists('eventos_reprodutivos');
        Schema::dropIfExists('estacoes_monta');
    }
};
