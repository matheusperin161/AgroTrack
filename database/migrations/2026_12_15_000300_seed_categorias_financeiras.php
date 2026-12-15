<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Categorias padrão (globais, propriedade_id nulo). Cada fazenda pode criar as suas. */
return new class extends Migration
{
    public const DESPESAS = [
        'Mão de obra', 'Medicamentos e vacinas', 'Alimentação (ração, sal, silagem)', 'Compra de animais',
        'Combustível', 'Máquinas e manutenção', 'Pastagem e adubação', 'Energia e água',
        'Veterinário', 'Frete', 'Impostos e taxas', 'Outras despesas',
    ];

    public const RECEITAS = ['Venda de animais', 'Outras receitas'];

    public function up(): void
    {
        $agora = now();
        foreach (self::DESPESAS as $n) {
            DB::table('categorias_financeiras')->updateOrInsert(['propriedade_id' => null, 'nome' => $n, 'tipo' => 'despesa'], ['created_at' => $agora, 'updated_at' => $agora]);
        }
        foreach (self::RECEITAS as $n) {
            DB::table('categorias_financeiras')->updateOrInsert(['propriedade_id' => null, 'nome' => $n, 'tipo' => 'receita'], ['created_at' => $agora, 'updated_at' => $agora]);
        }
    }

    public function down(): void
    {
        DB::table('categorias_financeiras')->whereNull('propriedade_id')->delete();
    }
};
