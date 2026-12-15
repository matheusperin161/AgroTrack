<?php

namespace Database\Factories;

use App\Models\Produto;
use App\Models\Propriedade;
use App\Support\PropriedadeAtual;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Produto> */
class ProdutoFactory extends Factory
{
    public function definition(): array
    {
        return [
            'propriedade_id' => PropriedadeAtual::id() ?? Propriedade::factory(),
            'nome' => fake()->randomElement(['Ivermectina 1%', 'Vacina aftosa', 'Oxitetraciclina', 'Vermífugo oral']).' '.fake()->unique()->numberBetween(1, 9999),
            'categoria' => 'vermifugo',
            'unidade' => 'ml',
            'carencia_dias' => 35,
            'dose_padrao' => 5,
            'estoque_minimo' => 0,
            'custo_medio' => 0,
            'ativo' => true,
        ];
    }
}
