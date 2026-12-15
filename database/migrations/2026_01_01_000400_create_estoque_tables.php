<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Estoque: produtos, lotes do fabricante (validade/saldo) e movimentos.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('produtos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->string('nome');
            // vacina | vermifugo | antibiotico | sal_mineral | racao | suplemento | silagem | outros
            $table->string('categoria', 20);
            // dose | ml | kg | saco | unidade | litro
            $table->string('unidade', 10);
            $table->string('fabricante')->nullable();
            $table->string('principio_ativo')->nullable();
            $table->foreignId('fornecedor_id')->nullable()->constrained('contatos')->nullOnDelete();
            $table->unsignedSmallInteger('carencia_dias')->default(0)->comment('Carência para abate');
            $table->decimal('dose_padrao', 10, 3)->nullable();
            $table->string('via_padrao', 20)->nullable();
            $table->decimal('estoque_minimo', 12, 3)->default(0);
            $table->decimal('custo_medio', 12, 4)->default(0);
            $table->boolean('ativo')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('produto_lotes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('produto_id')->constrained('produtos')->cascadeOnDelete();
            $table->string('lote_fabricante')->nullable();
            $table->date('validade')->nullable();
            $table->decimal('quantidade', 12, 3)->default(0)->comment('Saldo atual deste lote');
            $table->decimal('custo_unitario', 12, 4)->default(0);
            $table->timestamps();
            $table->index(['produto_id', 'validade']);
        });

        Schema::create('estoque_movimentos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('produto_id')->constrained('produtos')->cascadeOnDelete();
            $table->foreignId('produto_lote_id')->nullable()->constrained('produto_lotes')->nullOnDelete();
            // entrada | saida
            $table->string('tipo', 10);
            // compra | aplicacao | trato | perda | vencimento | ajuste | devolucao
            $table->string('motivo', 15);
            $table->decimal('quantidade', 12, 3);
            $table->decimal('custo_unitario', 12, 4)->default(0);
            $table->date('data');
            $table->string('nota_fiscal')->nullable();
            $table->foreignId('contato_id')->nullable()->constrained('contatos')->nullOnDelete();
            $table->string('grupo_uuid', 36)->nullable()->comment('Liga à aplicação em lote que gerou a saída');
            $table->foreignId('lote_id')->nullable()->constrained('lotes')->nullOnDelete()->comment('Lote de animais (trato)');
            $table->string('observacao')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['produto_id', 'data']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estoque_movimentos');
        Schema::dropIfExists('produto_lotes');
        Schema::dropIfExists('produtos');
    }
};
