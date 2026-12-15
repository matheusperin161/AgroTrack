<?php

namespace Database\Factories;

use App\Models\Propriedade;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Propriedade> */
class PropriedadeFactory extends Factory
{
    public function definition(): array
    {
        return [
            'nome' => 'Fazenda '.fake()->lastName(),
            'municipio' => fake()->randomElement(['Lages', 'Curitibanos', 'São Joaquim', 'Campos Novos', 'Chapecó']),
            'uf' => 'SC',
            'cotacao_arroba' => 320,
            'meta_peso_abate_kg' => 540,
            'rendimento_carcaca_padrao' => 50,
        ];
    }

    /** Vincula um usuário como proprietário e define como fazenda atual. */
    public function comDono(User $user, string $perfil = 'proprietario'): static
    {
        return $this->afterCreating(function (Propriedade $p) use ($user, $perfil) {
            $p->usuarios()->attach($user->id, ['perfil' => $perfil]);
            $user->forceFill(['propriedade_atual_id' => $p->id])->saveQuietly();
        });
    }
}
