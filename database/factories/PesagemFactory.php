<?php

namespace Database\Factories;

use App\Models\Animal;
use App\Models\Pesagem;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Pesagem> */
class PesagemFactory extends Factory
{
    public function definition(): array
    {
        return [
            'animal_id' => Animal::factory(),
            'data' => today()->toDateString(),
            'peso_kg' => fake()->numberBetween(180, 550),
        ];
    }
}
