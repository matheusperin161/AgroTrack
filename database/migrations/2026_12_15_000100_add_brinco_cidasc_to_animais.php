<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Dois brincos: o da fazenda (manejo interno, coluna "brinco") e o oficial da CIDASC. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('animais', function (Blueprint $table) {
            $table->string('brinco_cidasc', 30)->nullable()->after('brinco')->comment('Brinco oficial da CIDASC (SIGEN+)');
            $table->unique(['propriedade_id', 'brinco_cidasc']);
        });
    }

    public function down(): void
    {
        Schema::table('animais', function (Blueprint $table) {
            $table->dropUnique(['propriedade_id', 'brinco_cidasc']);
            $table->dropColumn('brinco_cidasc');
        });
    }
};
