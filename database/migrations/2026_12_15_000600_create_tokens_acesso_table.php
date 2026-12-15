<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tokens de acesso de 64 caracteres: um por login (tipo "sessao") e os de
     * integração (tipo "api"). Só o hash (HMAC-SHA256) fica no banco.
     */
    public function up(): void
    {
        Schema::create('tokens_acesso', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('propriedade_id')->nullable()->constrained('propriedades')->cascadeOnDelete();
            $table->string('tipo', 10); // sessao | api
            $table->string('nome')->nullable();
            $table->char('token_hash', 64)->unique();
            $table->string('ultimos4', 4);
            $table->string('ip', 45)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->timestamp('ultimo_uso_em')->nullable();
            $table->timestamp('expira_em')->nullable();
            $table->timestamp('revogado_em')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'tipo']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tokens_acesso');
    }
};
