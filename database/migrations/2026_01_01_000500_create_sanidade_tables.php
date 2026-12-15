<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Sanidade: aplicações (uma linha por animal, agrupadas por grupo_uuid),
 * procedimentos, protocolos do calendário sanitário e pendências.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('aplicacoes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->foreignId('animal_id')->constrained('animais')->cascadeOnDelete();
            $table->foreignId('produto_id')->constrained('produtos')->restrictOnDelete();
            $table->foreignId('produto_lote_id')->nullable()->constrained('produto_lotes')->nullOnDelete();
            $table->date('data');
            $table->decimal('dose', 10, 3);
            $table->string('via', 20)->nullable(); // subcutanea | intramuscular | oral | pour_on | intravenosa | topica
            $table->string('responsavel')->nullable();
            $table->unsignedSmallInteger('carencia_dias')->default(0);
            $table->date('carencia_ate')->nullable();
            $table->decimal('custo', 12, 2)->default(0);
            $table->string('grupo_uuid', 36)->nullable();
            $table->string('observacao')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['animal_id', 'carencia_ate']);
        });

        Schema::create('procedimentos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->foreignId('animal_id')->constrained('animais')->cascadeOnDelete();
            // castracao | descorna | marcacao | brincagem | exame_brucelose | exame_tuberculose
            // | tratamento | vermifugacao | casqueamento | outro
            $table->string('tipo', 25);
            $table->date('data');
            $table->string('diagnostico')->nullable();
            $table->string('resultado')->nullable(); // ex.: negativo / positivo
            $table->string('responsavel')->nullable();
            $table->string('grupo_uuid', 36)->nullable();
            $table->text('observacao')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('protocolos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->string('nome');
            $table->text('descricao')->nullable();
            // aplicacao | procedimento
            $table->string('acao', 15);
            $table->foreignId('produto_id')->nullable()->constrained('produtos')->nullOnDelete();
            $table->string('procedimento_tipo', 25)->nullable();
            // Regras de elegibilidade
            $table->char('sexo', 1)->nullable(); // M | F | null = ambos
            $table->unsignedInteger('idade_min_dias')->nullable();
            $table->unsignedInteger('idade_max_dias')->nullable();
            // Reforço: gera nova pendência N dias depois de cumprida
            $table->unsignedInteger('reforco_dias')->nullable();
            // Repetição periódica (ex.: anual = 365)
            $table->unsignedInteger('repetir_dias')->nullable();
            // Data fixa de campanha (ex.: aftosa em maio/novembro) – meses separados por vírgula
            $table->string('meses_campanha')->nullable();
            $table->boolean('ativo')->default(true);
            $table->timestamps();
        });

        Schema::create('pendencias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->foreignId('animal_id')->constrained('animais')->cascadeOnDelete();
            $table->foreignId('protocolo_id')->nullable()->constrained('protocolos')->nullOnDelete();
            $table->string('titulo');
            $table->date('data_prevista');
            // pendente | feita | cancelada
            $table->string('status', 10)->default('pendente');
            $table->timestamp('feita_em')->nullable();
            $table->foreignId('aplicacao_id')->nullable()->constrained('aplicacoes')->nullOnDelete();
            $table->foreignId('procedimento_id')->nullable()->constrained('procedimentos')->nullOnDelete();
            $table->unsignedSmallInteger('dose_numero')->default(1);
            $table->timestamps();
            $table->index(['propriedade_id', 'status', 'data_prevista']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pendencias');
        Schema::dropIfExists('protocolos');
        Schema::dropIfExists('procedimentos');
        Schema::dropIfExists('aplicacoes');
    }
};
