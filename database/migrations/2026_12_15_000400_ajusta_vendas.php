<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Venda por cabeça e percentual de Funrural guardado na venda. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vendas', function (Blueprint $table) {
            $table->decimal('preco_cabeca', 12, 2)->nullable()->after('preco_kg');
            $table->decimal('funrural_percentual', 5, 2)->nullable()->after('desconto_funrural');
            $table->date('vencimento')->nullable()->after('prazo_dias');
            $table->unsignedInteger('quantidade_animais')->default(0)->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('vendas', function (Blueprint $table) {
            $table->dropColumn(['preco_cabeca', 'funrural_percentual', 'vencimento', 'quantidade_animais']);
        });
    }
};
