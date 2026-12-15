<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Reprodução com inseminação: IA/IATF, toque, parto, previsões e situação de cada fêmea.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('eventos_reprodutivos', function (Blueprint $table) {
            $table->foreignId('cobertura_id')->nullable()->after('estacao_monta_id')->constrained('eventos_reprodutivos')->nullOnDelete()
                ->comment('Diagnóstico/parto: a inseminação ou monta a que se refere');
            $table->foreignId('semen_raca_id')->nullable()->after('semen')->constrained('racas')->nullOnDelete();
            $table->foreignId('produto_id')->nullable()->after('semen_raca_id')->constrained('produtos')->nullOnDelete()->comment('Dose de sêmen baixada do estoque');
            $table->string('protocolo')->nullable()->after('produto_id')->comment('Protocolo de IATF');
            $table->unsignedSmallInteger('dias_gestacao')->nullable()->after('resultado')->comment('Estimativa no toque/ultrassom');
            $table->date('previsao_diagnostico')->nullable()->after('previsao_parto');
            $table->string('sexo_cria', 1)->nullable()->after('bezerro_id');
            $table->decimal('peso_cria_kg', 6, 2)->nullable()->after('sexo_cria');
            $table->string('tipo_parto', 15)->nullable()->after('peso_cria_kg'); // normal | assistido | cesariana | natimorto
            $table->decimal('escore_corporal', 3, 1)->nullable()->after('tipo_parto');
            $table->foreignId('user_id')->nullable()->after('observacao')->constrained()->nullOnDelete();
            $table->uuid('grupo_uuid')->nullable()->after('user_id')->comment('Inseminações lançadas juntas (lote de IATF)');
            $table->index(['propriedade_id', 'tipo', 'data']);
            $table->index(['femea_id', 'data']);
        });

        Schema::table('animais', function (Blueprint $table) {
            // vazia | inseminada | prenhe | parida  (atualizado a cada evento reprodutivo)
            $table->string('situacao_reprodutiva', 12)->nullable()->after('status');
            $table->date('ultima_cobertura')->nullable()->after('situacao_reprodutiva');
            $table->date('previsao_parto')->nullable()->after('ultima_cobertura');
            $table->date('ultimo_parto')->nullable()->after('previsao_parto');
            $table->index(['propriedade_id', 'situacao_reprodutiva']);
        });

        Schema::table('racas', function (Blueprint $table) {
            $table->unsignedSmallInteger('gestacao_dias')->nullable()->after('escala_porte')->comment('Vazio = média do grupo');
        });

        $agora = now();
        DB::table('categorias_financeiras')->insertOrIgnore([
            ['propriedade_id' => null, 'nome' => 'Reprodução (sêmen, protocolos)', 'tipo' => 'despesa', 'created_at' => $agora, 'updated_at' => $agora],
        ]);
    }

    public function down(): void
    {
        Schema::table('racas', fn (Blueprint $t) => $t->dropColumn('gestacao_dias'));
        Schema::table('animais', function (Blueprint $table) {
            $table->dropIndex(['propriedade_id', 'situacao_reprodutiva']);
            $table->dropColumn(['situacao_reprodutiva', 'ultima_cobertura', 'previsao_parto', 'ultimo_parto']);
        });
        Schema::table('eventos_reprodutivos', function (Blueprint $table) {
            $table->dropIndex(['propriedade_id', 'tipo', 'data']);
            $table->dropIndex(['femea_id', 'data']);
            $table->dropConstrainedForeignId('cobertura_id');
            $table->dropConstrainedForeignId('semen_raca_id');
            $table->dropConstrainedForeignId('produto_id');
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn(['protocolo', 'dias_gestacao', 'previsao_diagnostico', 'sexo_cria', 'peso_cria_kg', 'tipo_parto', 'escore_corporal', 'grupo_uuid']);
        });
        DB::table('categorias_financeiras')->whereNull('propriedade_id')->where('nome', 'Reprodução (sêmen, protocolos)')->delete();
    }
};
