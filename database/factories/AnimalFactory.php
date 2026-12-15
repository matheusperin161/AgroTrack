<?php

namespace Database\Factories;

use App\Models\Animal;
use App\Models\Propriedade;
use App\Support\PropriedadeAtual;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Animal> */
class AnimalFactory extends Factory
{
    public function definition(): array
    {
        return [
            'propriedade_id' => PropriedadeAtual::id() ?? Propriedade::factory(),
            'brinco' => (string) fake()->unique()->numberBetween(1000, 99999),
            'sexo' => fake()->randomElement(['M', 'F']),
            'data_nascimento' => fake()->dateTimeBetween('-4 years', '-3 months')->format('Y-m-d'),
            'origem' => 'nascido',
            'status' => 'ativo',
        ];
    }

    public function macho(): static
    {
        return $this->state(['sexo' => 'M']);
    }

    public function femea(): static
    {
        return $this->state(['sexo' => 'F']);
    }

    public function idadeMeses(int $meses): static
    {
        return $this->state(['data_nascimento' => today()->subMonths($meses)->toDateString()]);
    }
}
