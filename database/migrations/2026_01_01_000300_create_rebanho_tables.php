<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Rebanho: animais, fotos, pesagens e movimentações.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('animais', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->string('brinco', 30);
            $table->string('sisbov', 30)->nullable()->comment('Número SISBOV / brinco oficial');
            $table->string('rfid', 30)->nullable()->comment('Identificação eletrônica (bastão RFID)');
            $table->string('nome')->nullable();
            $table->foreignId('raca_id')->nullable()->constrained('racas')->nullOnDelete();
            $table->foreignId('raca_mae_id')->nullable()->constrained('racas')->nullOnDelete();
            $table->foreignId('raca_pai_id')->nullable()->constrained('racas')->nullOnDelete();
            $table->char('sexo', 1); // M | F
            $table->boolean('castrado')->default(false);
            $table->boolean('reprodutor')->default(false)->comment('Macho inteiro usado como touro');
            $table->date('data_nascimento')->nullable();
            $table->boolean('nascimento_estimado')->default(false);
            $table->string('pelagem')->nullable();
            $table->string('cor_hex', 7)->nullable()->comment('Cor ajustada para o modelo 3D');
            // nascido | comprado | transferido
            $table->string('origem', 15)->default('nascido');
            $table->foreignId('origem_contato_id')->nullable()->constrained('contatos')->nullOnDelete();
            $table->date('data_entrada')->nullable();
            $table->decimal('valor_compra', 12, 2)->nullable();
            $table->string('gta_entrada', 30)->nullable();
            $table->foreignId('mae_id')->nullable()->constrained('animais')->nullOnDelete();
            $table->foreignId('pai_id')->nullable()->constrained('animais')->nullOnDelete();
            $table->foreignId('lote_id')->nullable()->constrained('lotes')->nullOnDelete();
            $table->foreignId('pasto_id')->nullable()->constrained('pastos')->nullOnDelete();
            $table->decimal('peso_entrada_kg', 8, 2)->nullable();
            // ativo | vendido | morto | desaparecido | transferido
            $table->string('status', 15)->default('ativo');
            $table->date('data_saida')->nullable();
            $table->text('observacoes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['propriedade_id', 'brinco']);
            $table->index(['propriedade_id', 'status']);
            $table->index('sisbov');
        });

        Schema::create('animal_fotos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('animal_id')->constrained('animais')->cascadeOnDelete();
            $table->string('caminho');
            $table->string('legenda')->nullable();
            $table->unsignedSmallInteger('ordem')->default(0);
            $table->timestamps();
        });

        Schema::create('pesagens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('animal_id')->constrained('animais')->cascadeOnDelete();
            $table->date('data');
            $table->decimal('peso_kg', 8, 2);
            // rotina | entrada | desmama | saida | embarque
            $table->string('tipo', 15)->default('rotina');
            // manual | balanca | importacao
            $table->string('fonte', 15)->default('manual');
            $table->string('grupo_uuid', 36)->nullable()->comment('Agrupa pesagens lançadas na mesma sessão de curral');
            $table->string('observacao')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['animal_id', 'data']);
        });

        Schema::create('movimentacoes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('propriedade_id')->constrained('propriedades')->cascadeOnDelete();
            $table->foreignId('animal_id')->constrained('animais')->cascadeOnDelete();
            // nascimento | compra | venda | morte | transferencia_entrada | transferencia_saida
            // | desaparecimento | mudanca_pasto | mudanca_lote | reativacao
            $table->string('tipo', 25);
            $table->date('data');
            $table->string('causa')->nullable()->comment('Causa da morte, motivo etc.');
            $table->string('gta', 30)->nullable();
            $table->string('documento')->nullable();
            $table->foreignId('pasto_origem_id')->nullable()->constrained('pastos')->nullOnDelete();
            $table->foreignId('pasto_destino_id')->nullable()->constrained('pastos')->nullOnDelete();
            $table->foreignId('lote_origem_id')->nullable()->constrained('lotes')->nullOnDelete();
            $table->foreignId('lote_destino_id')->nullable()->constrained('lotes')->nullOnDelete();
            $table->foreignId('contato_id')->nullable()->constrained('contatos')->nullOnDelete();
            $table->unsignedBigInteger('venda_id')->nullable();
            $table->string('grupo_uuid', 36)->nullable();
            $table->text('observacao')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['propriedade_id', 'tipo', 'data']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('movimentacoes');
        Schema::dropIfExists('pesagens');
        Schema::dropIfExists('animal_fotos');
        Schema::dropIfExists('animais');
    }
};
