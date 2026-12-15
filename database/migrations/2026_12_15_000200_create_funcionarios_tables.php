<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Funcionários da fazenda e seus pagamentos (que viram despesas). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('funcionarios', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->string('nome');
            $table->string('funcao')->nullable();
            $table->string('telefone', 30)->nullable();
            $table->string('cpf', 14)->nullable();
            $table->string('pix')->nullable();
            $table->string('tipo_contrato', 15)->default('mensal'); // mensal | diarista | temporario
            $table->decimal('salario', 12, 2)->nullable()->comment('Salário mensal ou valor da diária');
            $table->unsignedTinyInteger('dia_pagamento')->nullable();
            $table->date('admissao')->nullable();
            $table->date('demissao')->nullable();
            $table->boolean('ativo')->default(true);
            $table->text('observacoes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::table('lancamentos_financeiros', function (Blueprint $table) {
            $table->foreignId('funcionario_id')->nullable()->after('animal_id')->constrained('funcionarios')->nullOnDelete();
            $table->foreignId('produto_id')->nullable()->after('funcionario_id')->constrained('produtos')->nullOnDelete();
            $table->string('referencia', 30)->nullable()->after('descricao')->comment('Ex.: salário 12/2026, diárias, NF');
            $table->decimal('quantidade', 10, 2)->nullable()->comment('Ex.: número de diárias');
            $table->text('observacoes')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('lancamentos_financeiros', function (Blueprint $table) {
            $table->dropConstrainedForeignId('funcionario_id');
            $table->dropConstrainedForeignId('produto_id');
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn(['referencia', 'quantidade', 'observacoes']);
        });
        Schema::dropIfExists('funcionarios');
    }
};
