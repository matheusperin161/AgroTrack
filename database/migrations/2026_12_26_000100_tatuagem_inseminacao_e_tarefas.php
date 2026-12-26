<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Tatuagem (brinco da fazenda), pai por inseminação e tarefas próprias em "O que falta fazer". */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('animais', function (Blueprint $table) {
            $table->string('tatuagem', 30)->nullable()->after('brinco_cidasc')->comment('Brinco da fazenda: tatuagem do animal');
            $table->boolean('pai_inseminacao')->default(false)->after('pai_id')->comment('Filho de inseminação (sem touro da fazenda)');
            $table->string('pai_semen', 120)->nullable()->after('pai_inseminacao')->comment('Touro do sêmen');
            $table->index(['propriedade_id', 'tatuagem']);
        });

        // Tarefa sem animal = tarefa geral da fazenda
        Schema::table('pendencias', function (Blueprint $table) {
            $table->unsignedBigInteger('animal_id')->nullable()->change();
        });
    }

    public function down(): void
    {
        DB::table('pendencias')->whereNull('animal_id')->delete();
        Schema::table('pendencias', function (Blueprint $table) {
            $table->unsignedBigInteger('animal_id')->nullable(false)->change();
        });
        Schema::table('animais', function (Blueprint $table) {
            $table->dropIndex(['propriedade_id', 'tatuagem']);
            $table->dropColumn(['tatuagem', 'pai_inseminacao', 'pai_semen']);
        });
    }
};
