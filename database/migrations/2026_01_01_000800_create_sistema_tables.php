<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Infraestrutura: anexos, alertas, auditoria, importações, integrações.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('anexos', function (Blueprint $table) {
            $table->id();
            $table->morphs('anexavel'); // venda, movimento de estoque, movimentação…
            $table->string('tipo', 20)->nullable(); // romaneio | nota_fiscal | gta | foto | outro
            $table->string('nome_original');
            $table->string('caminho');
            $table->unsignedInteger('tamanho')->nullable();
            $table->timestamps();
        });

        Schema::create('alertas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            // estoque_minimo | vencendo | vencido | pendencia_atrasada | carencia | outro
            $table->string('tipo', 25);
            $table->string('nivel', 10)->default('aviso'); // info | aviso | critico
            $table->string('titulo');
            $table->text('mensagem')->nullable();
            $table->string('link')->nullable();
            $table->nullableMorphs('referencia');
            $table->string('chave')->nullable()->comment('Evita alertas duplicados');
            $table->timestamp('lido_em')->nullable();
            $table->timestamp('enviado_email_em')->nullable();
            $table->timestamp('enviado_whatsapp_em')->nullable();
            $table->timestamps();
            $table->unique(['propriedade_id', 'chave']);
        });

        Schema::create('auditoria', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->nullable()->constrained('propriedades')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->morphs('auditavel');
            $table->string('evento', 15); // created | updated | deleted | restored
            $table->json('antes')->nullable();
            $table->json('depois')->nullable();
            $table->string('ip', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('importacoes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('tipo', 20); // animais | pesagens | sigen
            $table->string('arquivo');
            $table->string('nome_original');
            $table->json('cabecalhos')->nullable();
            $table->json('mapeamento')->nullable();
            // enviado | mapeado | concluido
            $table->string('status', 15)->default('enviado');
            $table->unsignedInteger('total_linhas')->default(0);
            $table->unsignedInteger('importadas')->default(0);
            $table->unsignedInteger('recusadas')->default(0);
            $table->string('relatorio_recusadas')->nullable();
            $table->timestamps();
        });

        Schema::create('integracao_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->nullable()->constrained('propriedades')->nullOnDelete();
            $table->string('integracao', 20); // cidasc | balanca | rfid | whatsapp
            $table->string('operacao');
            $table->string('status', 10); // ok | erro
            $table->json('payload')->nullable();
            $table->text('mensagem')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('integracao_logs');
        Schema::dropIfExists('importacoes');
        Schema::dropIfExists('auditoria');
        Schema::dropIfExists('alertas');
        Schema::dropIfExists('anexos');
    }
};
