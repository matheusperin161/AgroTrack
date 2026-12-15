<?php

namespace Database\Seeders;

use App\Models\Raca;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Catálogo padrão de raças de corte (propriedade_id = null, visível a todos).
 * Pesos são médias aproximadas de animais adultos em boas condições.
 */
class RacaSeeder extends Seeder
{
    public function run(): void
    {
        $racas = [
            ['Nelore', 'Índia (gado Ongole), adaptada no Brasil', 'Corte', 'grande', 'zebuino', 900, 500,
                'Raça mais numerosa do Brasil. Rústica, resistente ao calor e a parasitas, ótima habilidade materna e boa eficiência em pasto. Pelagem branca a cinza, cupim desenvolvido, orelhas curtas.',
                'Tropical, quente e úmido', '#e7e3da', '#a9a49b', 'solida', true, true, 1.05],
            ['Angus', 'Escócia (Aberdeen e Angus)', 'Corte (carne marmorizada)', 'medio', 'taurino', 850, 550,
                'Referência em qualidade de carne e marmoreio. Mocha (sem chifres), precoce, fértil e de parto fácil. Muito usada em cruzamento industrial com Nelore.',
                'Temperado a subtropical', '#1d1b1a', null, 'solida', false, false, 1.0],
            ['Hereford', 'Inglaterra (Herefordshire)', 'Corte', 'medio', 'taurino', 900, 600,
                'Pelagem vermelha com cara branca característica. Dócil, boa conversão em pasto e carne macia. Muito difundida no Sul do Brasil.',
                'Temperado a subtropical (Sul)', '#8a3b1f', '#f4f0e6', 'cara_branca', false, true, 1.0],
            ['Brangus', 'Estados Unidos (5/8 Angus × 3/8 Brahman)', 'Corte', 'medio', 'sintetico', 900, 550,
                'Une a carne de qualidade do Angus à rusticidade do Brahman. Preta e mocha, com leve cupim e pele solta.',
                'Tropical e subtropical', '#211f1d', null, 'solida', true, false, 1.02],
            ['Braford', 'Estados Unidos e Brasil (5/8 Hereford × 3/8 Zebu)', 'Corte', 'grande', 'sintetico', 950, 600,
                'Sintético adaptado ao calor, com pigmentação ao redor dos olhos (menos problemas oculares) e cara branca.',
                'Tropical e subtropical', '#93401f', '#f3eee3', 'cara_branca', true, true, 1.05],
            ['Brahman', 'Estados Unidos (a partir de zebuínos indianos)', 'Corte', 'grande', 'zebuino', 900, 550,
                'Zebuíno de grande porte, cinza claro, orelhas pendentes e cupim alto. Muito tolerante ao calor e a carrapatos; ótimo para cruzamentos.',
                'Tropical', '#c9c4ba', '#8e8a83', 'solida', true, true, 1.08],
            ['Senepol', 'Ilhas Virgens (Caribe)', 'Corte', 'medio', 'adaptado', 850, 550,
                'Taurino adaptado ao trópico: vermelho, mocho, pelo curto e tolerante ao calor. Precoce e dócil.',
                'Tropical', '#9b3c1d', null, 'solida', false, false, 1.0],
            ['Charolês', 'França (região de Charolles)', 'Corte', 'grande', 'taurino', 1100, 750,
                'Grande porte e musculatura, alto ganho de peso e rendimento de carcaça. Pelagem branca a creme.',
                'Temperado a subtropical', '#efe6cf', null, 'solida', false, true, 1.15],
            ['Limousin', 'França (Limousin)', 'Corte', 'grande', 'taurino', 1000, 650,
                'Excelente musculatura e rendimento de carcaça, carne magra. Pelagem dourada-avermelhada, mais clara ao redor dos olhos e focinho.',
                'Temperado a subtropical', '#b5651d', '#e2b57c', 'solida', false, true, 1.1],
            ['Simental', 'Suíça (vale do Simme)', 'Dupla aptidão (corte e leite)', 'grande', 'taurino', 1100, 700,
                'Grande porte, crescimento rápido e boa produção de leite das matrizes. Pelagem vermelha a amarela com cara branca e manchas.',
                'Temperado a subtropical', '#c0702e', '#f5efe2', 'malhada', false, true, 1.15],
            ['Tabapuã', 'Brasil (Tabapuã, SP)', 'Corte', 'grande', 'zebuino', 850, 500,
                'Zebuíno mocho brasileiro, branco ou cinza, dócil, precoce e muito fértil.',
                'Tropical', '#e6e2d8', '#b0aba1', 'solida', true, false, 1.03],
            ['Guzerá', 'Índia (Gujarat)', 'Dupla aptidão (corte e leite)', 'grande', 'zebuino', 850, 500,
                'Zebuíno rústico com chifres grandes em forma de lira, pelagem cinza escura nos machos. Resistente à seca.',
                'Tropical e semiárido', '#8d8a85', '#5c5a57', 'solida', true, true, 1.08],
            ['Canchim', 'Brasil (Embrapa, São Carlos – 5/8 Charolês × 3/8 Zebu)', 'Corte', 'grande', 'sintetico', 950, 600,
                'Sintético brasileiro, creme, une o crescimento do Charolês à rusticidade do zebu. Muito usado como raça paterna.',
                'Tropical e subtropical', '#e9dfc6', null, 'solida', true, true, 1.08],
            ['Devon', 'Inglaterra (Devon)', 'Corte', 'medio', 'taurino', 850, 550,
                'Vermelho intenso, rústico em pasto, carne de boa qualidade. Tradicional no Sul do Brasil.',
                'Temperado a subtropical', '#8e2f1a', null, 'solida', false, true, 0.98],
            ['Wagyu', 'Japão', 'Corte (marmoreio extremo)', 'medio', 'taurino', 750, 450,
                'Famosa pelo marmoreio e maciez excepcionais. Pelagem preta ou vermelha, crescimento mais lento.',
                'Temperado', '#232020', null, 'solida', false, true, 0.95],
            ['Crioulo Lageano', 'Brasil (planalto de Lages, SC)', 'Corte', 'medio', 'adaptado', 700, 450,
                'Raça local catarinense, de origem ibérica, adaptada ao frio do planalto. Chifres longos e pelagem variada. Conservação genética importante.',
                'Subtropical de altitude (frio)', '#8a5a3a', '#efe7d8', 'malhada', false, true, 0.95],
            ['Caracu', 'Brasil (origem ibérica)', 'Corte', 'grande', 'adaptado', 900, 550,
                'Taurino brasileiro adaptado ao calor, pelagem amarelo-caramelo, rústico e com boa habilidade materna.',
                'Tropical e subtropical', '#c48a3f', null, 'solida', false, true, 1.05],
            ['Bonsmara', 'África do Sul', 'Corte', 'medio', 'sintetico', 850, 500,
                'Sintético adaptado (5/8 Afrikaner × 3/8 Hereford/Shorthorn), vermelho, fértil e eficiente em pasto.',
                'Tropical e subtropical', '#9a4a24', null, 'solida', true, true, 1.0],
            ['Santa Gertrudis', 'Estados Unidos (5/8 Shorthorn × 3/8 Brahman)', 'Corte', 'grande', 'sintetico', 950, 600,
                'Primeira raça sintética dos EUA, vermelho-cereja, pele solta e boa tolerância ao calor.',
                'Tropical e subtropical', '#8f2e1e', null, 'solida', true, true, 1.06],
            ['Red Angus', 'Escócia / Estados Unidos', 'Corte', 'medio', 'taurino', 850, 550,
                'Variedade vermelha do Angus, com as mesmas qualidades de carne e mocha. Pelagem vermelha absorve menos calor.',
                'Temperado a subtropical', '#7e2d17', null, 'solida', false, false, 1.0],
        ];

        foreach ($racas as [$nome, $origem, $aptidao, $porte, $grupo, $pm, $pf, $car, $clima, $cor, $cor2, $padrao, $cupim, $chifres, $escala]) {
            Raca::updateOrCreate(['propriedade_id' => null, 'slug' => Str::slug($nome)], [
                'nome' => $nome, 'origem' => $origem, 'aptidao' => $aptidao, 'porte' => $porte, 'grupo' => $grupo,
                'peso_macho_kg' => $pm, 'peso_femea_kg' => $pf, 'caracteristicas' => $car, 'clima' => $clima,
                'cor_pelagem' => $cor, 'cor_secundaria' => $cor2, 'padrao_pelagem' => $padrao,
                'tem_cupim' => $cupim, 'tem_chifres' => $chifres, 'escala_porte' => $escala,
            ]);
        }

        $nelore = Raca::where('slug', 'nelore')->first();
        $angus = Raca::where('slug', 'angus')->first();
        Raca::updateOrCreate(['propriedade_id' => null, 'slug' => 'cruzamento-angus-nelore'], [
            'nome' => 'Cruzamento Angus × Nelore', 'origem' => 'Cruzamento industrial (F1)', 'aptidao' => 'Corte',
            'porte' => 'medio', 'grupo' => 'sintetico', 'peso_macho_kg' => 880, 'peso_femea_kg' => 520,
            'caracteristicas' => 'Meio-sangue muito usado no Brasil: heterose (vigor híbrido), precocidade e carne de melhor qualidade que o Nelore puro.',
            'clima' => 'Tropical e subtropical', 'cor_pelagem' => '#2a2725', 'padrao_pelagem' => 'solida',
            'tem_cupim' => true, 'tem_chifres' => false, 'escala_porte' => 1.0,
            'is_cruzamento' => true, 'raca_mae_id' => $nelore?->id, 'raca_pai_id' => $angus?->id,
        ]);
    }
}
