<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** A referência guarda a chave da nota (44 dígitos) ou o código do boleto (até 48). */
    public function up(): void
    {
        Schema::table('lancamentos_financeiros', function (Blueprint $table) {
            $table->string('referencia', 60)->nullable()->change();
            $table->index(['propriedade_id', 'referencia']);
        });
    }

    public function down(): void
    {
        Schema::table('lancamentos_financeiros', function (Blueprint $table) {
            $table->dropIndex(['propriedade_id', 'referencia']);
            $table->string('referencia', 30)->nullable()->change();
        });
    }
};
