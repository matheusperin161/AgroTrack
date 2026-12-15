<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Cadastros de apoio: raças, pastos, lotes, contatos (fornecedores/compradores),
 * ocupação de pastos (rodízio).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('racas', function (Blueprint $table) {
            $table->id();
            // null = raça do catálogo padrão (visível para todas as propriedades)
            $table->foreignId('propriedade_id')->nullable()->constrained('propriedades')->cascadeOnDelete();
            $table->string('nome');
            $table->string('slug');
            $table->string('origem')->nullable();
            $table->string('aptidao')->nullable();
            $table->string('porte')->nullable(); // pequeno | medio | grande
            $table->string('grupo')->nullable(); // zebuino | taurino | sintetico | adaptado
            $table->decimal('peso_macho_kg', 7, 2)->nullable();
            $table->decimal('peso_femea_kg', 7, 2)->nullable();
            $table->text('caracteristicas')->nullable();
            $table->string('clima')->nullable();
            $table->string('foto')->nullable();
            $table->string('modelo_3d')->nullable()->comment('Caminho de GLB específico; vazio = /models/racas/{slug}.glb ou modelo base');
            // Parâmetros visuais para o modelo 3D procedural
            $table->string('cor_pelagem', 7)->default('#d8d2c4');
            $table->string('cor_secundaria', 7)->nullable();
            $table->string('padrao_pelagem', 20)->default('solida'); // solida | cara_branca | malhada | pintada
            $table->boolean('tem_cupim')->default(false);
            $table->boolean('tem_chifres')->default(true);
            $table->decimal('escala_porte', 3, 2)->default(1.00);
            $table->boolean('is_cruzamento')->default(false);
            $table->foreignId('raca_mae_id')->nullable()->constrained('racas')->nullOnDelete();
            $table->foreignId('raca_pai_id')->nullable()->constrained('racas')->nullOnDelete();
            $table->timestamps();
            $table->unique(['propriedade_id', 'slug']);
        });

        Schema::create('pastos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->string('nome');
            $table->decimal('area_ha', 10, 2)->nullable();
            $table->decimal('capacidade_ua', 8, 2)->nullable()->comment('Capacidade de suporte em UA');
            $table->string('forrageira')->nullable();
            $table->boolean('ativo')->default(true);
            $table->text('observacoes')->nullable();
            $table->timestamps();
        });

        Schema::create('lotes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->string('nome');
            $table->string('descricao')->nullable();
            $table->foreignId('pasto_id')->nullable()->constrained('pastos')->nullOnDelete();
            $table->boolean('ativo')->default(true);
            $table->timestamps();
        });

        Schema::create('pasto_ocupacoes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pasto_id')->constrained('pastos')->cascadeOnDelete();
            $table->foreignId('lote_id')->nullable()->constrained('lotes')->nullOnDelete();
            $table->date('entrada');
            $table->date('saida')->nullable();
            $table->unsignedInteger('cabecas')->nullable();
            $table->timestamps();
        });

        Schema::create('contatos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            // fornecedor | comprador | frigorifico | leilao | produtor | veterinario | outro
            $table->string('tipo', 20);
            $table->string('nome');
            $table->string('cpf_cnpj', 20)->nullable();
            $table->string('telefone')->nullable();
            $table->string('email')->nullable();
            $table->string('cidade')->nullable();
            $table->string('uf', 2)->nullable();
            $table->string('codigo_estabelecimento')->nullable()->comment('Para transferências/compras de outra propriedade');
            $table->text('observacoes')->nullable();
            $table->timestamps();
            $table->index(['propriedade_id', 'tipo']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contatos');
        Schema::dropIfExists('pasto_ocupacoes');
        Schema::dropIfExists('lotes');
        Schema::dropIfExists('pastos');
        Schema::dropIfExists('racas');
    }
};
