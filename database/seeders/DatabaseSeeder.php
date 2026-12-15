<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RacaSeeder::class);

        // Fazenda de exemplo só quando pedida: AGROTRACK_DEMO=true no .env
        if (! app()->isProduction() && config('agrotrack.demo')) {
            $this->call(DemonstracaoSeeder::class);
        }
    }
}
