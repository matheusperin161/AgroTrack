<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Vendas (Fase 2) – modelado desde já.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vendas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->date('data');
            $table->foreignId('comprador_id')->nullable()->constrained('contatos')->nullOnDelete();
            // peso_vivo | rendimento_carcaca
            $table->string('tipo_venda', 20);
            // rascunho | concluida | cancelada
            $table->string('status', 15)->default('rascunho');
            $table->decimal('peso_vivo_fazenda_kg', 12, 2)->nullable();
            $table->decimal('peso_vivo_embarque_kg', 12, 2)->nullable();
            $table->decimal('quebra_percentual', 5, 2)->nullable();
            $table->decimal('peso_carcaca_quente_kg', 12, 2)->nullable();
            $table->decimal('peso_carcaca_fria_kg', 12, 2)->nullable();
            $table->decimal('rendimento_carcaca', 5, 2)->nullable();
            $table->decimal('rendimento_esperado', 5, 2)->nullable();
            $table->decimal('arrobas', 12, 3)->nullable();
            $table->decimal('preco_arroba', 10, 2)->nullable();
            $table->decimal('preco_kg', 10, 2)->nullable();
            $table->decimal('valor_bruto', 14, 2)->default(0);
            $table->decimal('desconto_funrural', 12, 2)->default(0);
            $table->decimal('desconto_frete', 12, 2)->default(0);
            $table->decimal('desconto_comissao', 12, 2)->default(0);
            $table->decimal('outros_descontos', 12, 2)->default(0);
            $table->decimal('bonificacoes', 12, 2)->default(0);
            $table->string('bonificacao_descricao')->nullable();
            $table->decimal('valor_liquido', 14, 2)->default(0);
            $table->string('forma_pagamento')->nullable();
            $table->unsignedSmallInteger('prazo_dias')->nullable();
            $table->string('gta', 30)->nullable();
            $table->string('nota_fiscal', 30)->nullable();
            $table->boolean('carencia_confirmada')->default(false)->comment('Usuário confirmou venda com animal em carência');
            $table->text('observacoes')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('venda_animais', function (Blueprint $table) {
            $table->id();
            $table->foreignId('venda_id')->constrained('vendas')->cascadeOnDelete();
            $table->foreignId('animal_id')->constrained('animais')->restrictOnDelete();
            $table->decimal('peso_estimado_kg', 8, 2)->nullable();
            $table->decimal('peso_vivo_fazenda_kg', 8, 2)->nullable();
            $table->decimal('peso_vivo_embarque_kg', 8, 2)->nullable();
            $table->decimal('peso_carcaca_quente_kg', 8, 2)->nullable();
            $table->decimal('peso_carcaca_fria_kg', 8, 2)->nullable();
            $table->decimal('valor', 12, 2)->nullable();
            $table->timestamps();
            $table->unique(['venda_id', 'animal_id']);
        });

        Schema::table('movimentacoes', function (Blueprint $table) {
            $table->foreign('venda_id')->references('id')->on('vendas')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('movimentacoes', fn (Blueprint $t) => $t->dropForeign(['venda_id']));
        Schema::dropIfExists('venda_animais');
        Schema::dropIfExists('vendas');
    }
};
