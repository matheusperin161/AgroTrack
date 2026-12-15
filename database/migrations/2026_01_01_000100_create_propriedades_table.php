<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Propriedades (fazendas) e vínculo multiusuário com perfis.
 * Uma conta (usuário proprietário) pode ter várias propriedades.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('propriedades', function (Blueprint $table) {
            $table->id();
            $table->string('nome');
            $table->string('codigo_estabelecimento')->nullable()->comment('Código da propriedade/estabelecimento na CIDASC (SIGEN+)');
            $table->string('inscricao_estadual')->nullable();
            $table->string('municipio')->nullable();
            $table->string('uf', 2)->default('SC');
            $table->decimal('area_ha', 10, 2)->nullable();
            $table->decimal('cotacao_arroba', 10, 2)->nullable()->comment('Cotação da arroba informada pelo usuário (R$)');
            $table->decimal('meta_peso_abate_kg', 8, 2)->default(540)->comment('Peso vivo alvo de abate');
            $table->decimal('rendimento_carcaca_padrao', 5, 2)->default(50)->comment('% usado para estimar arrobas');
            $table->timestamps();
        });

        Schema::create('propriedade_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            // proprietario | gerente | operador | veterinario
            $table->string('perfil', 20)->default('operador');
            $table->timestamps();
            $table->unique(['propriedade_id', 'user_id']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('propriedade_atual_id')->nullable()->after('password')->constrained('propriedades')->nullOnDelete();
            $table->string('telefone')->nullable()->after('email');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('propriedade_atual_id');
            $table->dropColumn('telefone');
        });
        Schema::dropIfExists('propriedade_user');
        Schema::dropIfExists('propriedades');
    }
};
