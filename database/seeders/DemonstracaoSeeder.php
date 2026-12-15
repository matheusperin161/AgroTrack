<?php

namespace Database\Seeders;

use App\Models\Animal;
use App\Models\Contato;
use App\Models\Lote;
use App\Models\Movimentacao;
use App\Models\Pasto;
use App\Models\Pendencia;
use App\Models\Pesagem;
use App\Models\Produto;
use App\Models\Propriedade;
use App\Models\Protocolo;
use App\Models\Raca;
use App\Models\User;
use App\Services\Estoque;
use App\Services\Sanidade;
use App\Support\PropriedadeAtual;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;

/**
 * Fazenda de demonstração com ~50 animais realistas, pesagens, estoque,
 * protocolos sanitários e aplicações (algumas em carência).
 *
 * Login: demo@agrotrack.com.br / agrotrack  (somente para desenvolvimento!)
 */
class DemonstracaoSeeder extends Seeder
{
    private array $racas;

    public function run(): void
    {
        mt_srand(42);
        $user = User::updateOrCreate(['email' => 'demo@agrotrack.com.br'], [
            'name' => 'Produtor Demonstração', 'password' => Hash::make('agrotrack'), 'email_verified_at' => now(),
        ]);
        $prop = Propriedade::create([
            'nome' => 'Fazenda Boa Vista', 'municipio' => 'Lages', 'uf' => 'SC', 'area_ha' => 420,
            'codigo_estabelecimento' => '4209300000123', 'cotacao_arroba' => 325.00,
            'meta_peso_abate_kg' => 520, 'rendimento_carcaca_padrao' => 52,
        ]);
        $prop->usuarios()->attach($user->id, ['perfil' => 'proprietario']);
        $user->update(['propriedade_atual_id' => $prop->id]);
        PropriedadeAtual::definir($prop);
        auth()->setUser($user);

        $this->racas = Raca::pluck('id', 'slug')->all();

        // Pastos e lotes
        $pastos = collect([
            ['Invernada do Rio', 85, 70, 'Tifton 85'], ['Potreiro da Sede', 22, 18, 'Azevém + aveia (inverno)'],
            ['Campo Nativo Alto', 140, 80, 'Campo nativo melhorado'], ['Piquete 1', 12, 15, 'Jiggs'],
            ['Piquete 2', 12, 15, 'Jiggs'], ['Maternidade', 18, 20, 'Pensacola'],
        ])->map(fn ($p) => Pasto::create(['nome' => $p[0], 'area_ha' => $p[1], 'capacidade_ua' => $p[2], 'forrageira' => $p[3]]));

        $lotes = [
            'cria' => Lote::create(['nome' => 'Vacas de cria', 'descricao' => 'Matrizes com bezerro ao pé', 'pasto_id' => $pastos[5]->id]),
            'recria' => Lote::create(['nome' => 'Recria', 'descricao' => 'Desmamados até 18 meses', 'pasto_id' => $pastos[2]->id]),
            'engorda' => Lote::create(['nome' => 'Engorda', 'descricao' => 'Terminação em pasto com suplemento', 'pasto_id' => $pastos[0]->id]),
            'novilhas' => Lote::create(['nome' => 'Novilhas de reposição', 'pasto_id' => $pastos[1]->id]),
        ];

        $fornecedor = Contato::create(['tipo' => 'fornecedor', 'nome' => 'Agropecuária Planalto', 'cidade' => 'Lages', 'uf' => 'SC', 'telefone' => '(49) 3222-0000']);
        $vendedor = Contato::create(['tipo' => 'produtor', 'nome' => 'Sítio São José', 'cidade' => 'São Joaquim', 'uf' => 'SC']);
        Contato::create(['tipo' => 'frigorifico', 'nome' => 'Frigorífico Serra Catarinense', 'cpf_cnpj' => '00.000.000/0001-00', 'cidade' => 'Lages', 'uf' => 'SC']);

        // Touros
        $touroAngus = $this->animal('900', 'M', 'angus', 60, $lotes['cria'], $pastos[5], ['nome' => 'Brutus', 'reprodutor' => true, 'origem' => 'comprado', 'origem_contato_id' => $vendedor->id, 'valor_compra' => 18000, 'gta_entrada' => '42-000123']);
        $touroNelore = $this->animal('901', 'M', 'nelore', 72, $lotes['cria'], $pastos[5], ['nome' => 'Imperador', 'reprodutor' => true]);

        // Vacas (algumas com mãe na fazenda para a árvore genealógica ter avós)
        $avo = $this->animal('500', 'F', 'nelore', 140, $lotes['cria'], $pastos[5], ['nome' => 'Rainha']);
        $vacas = collect([$avo]);
        $racasVaca = ['nelore', 'nelore', 'nelore', 'cruzamento-angus-nelore', 'hereford', 'braford', 'nelore', 'tabapua', 'nelore', 'brangus', 'nelore', 'nelore'];
        foreach ($racasVaca as $i => $slug) {
            $vacas->push($this->animal((string) (501 + $i), 'F', $slug, mt_rand(40, 110), $lotes['cria'], $pastos[5], [
                'nome' => ['Mimosa', 'Estrela', 'Pintada', 'Morena', 'Faceira', 'Bonita', 'Princesa', 'Serena', 'Jóia', 'Neblina', 'Garoa', 'Aurora'][$i],
                'mae_id' => $i < 2 ? $avo->id : null,
                'pai_id' => $i < 2 ? $touroNelore->id : null,
            ]));
        }

        // Bezerros(as) ao pé (filhos das vacas)
        $n = 1001;
        foreach ($vacas->slice(1, 10) as $i => $vaca) {
            $sexo = $i % 2 ? 'M' : 'F';
            $pai = $i % 3 ? $touroAngus : $touroNelore;
            $slug = $pai->id === $touroAngus->id ? 'cruzamento-angus-nelore' : 'nelore';
            $this->animal((string) $n++, $sexo, $slug, mt_rand(3, 8), $lotes['cria'], $pastos[5], ['mae_id' => $vaca->id, 'pai_id' => $pai->id]);
        }

        // Recria: garrotes e novilhas
        foreach (range(1, 8) as $i) {
            $this->animal((string) $n++, $i % 3 ? 'M' : 'F', ['nelore', 'cruzamento-angus-nelore', 'braford', 'nelore'][$i % 4], mt_rand(11, 17), $lotes['recria'], $pastos[2], [
                'mae_id' => $vacas[$i % 6 + 3]->id, 'castrado' => $i % 2 === 0,
            ]);
        }
        foreach (range(1, 6) as $i) {
            $this->animal((string) $n++, 'F', ['nelore', 'hereford', 'angus'][$i % 3], mt_rand(14, 26), $lotes['novilhas'], $pastos[1]);
        }

        // Engorda: bois comprados
        foreach (range(1, 12) as $i) {
            $this->animal((string) (2000 + $i), 'M', ['nelore', 'angus', 'cruzamento-angus-nelore', 'braford', 'charoles', 'nelore'][$i % 6], mt_rand(22, 34), $lotes['engorda'], $pastos[0], [
                'castrado' => true, 'origem' => 'comprado', 'origem_contato_id' => $vendedor->id,
                'data_entrada' => today()->subDays(mt_rand(200, 320))->toDateString(), 'valor_compra' => mt_rand(2600, 3400), 'gta_entrada' => '42-00'.(4500 + $i),
            ]);
        }
        // Um animal morto e um vendido (histórico)
        $morto = $this->animal('2050', 'M', 'nelore', 20, $lotes['recria'], $pastos[2]);
        $morto->update(['status' => 'morto', 'data_saida' => today()->subDays(40)]);
        Movimentacao::create(['animal_id' => $morto->id, 'tipo' => 'morte', 'data' => today()->subDays(40), 'causa' => 'Picada de cobra', 'user_id' => $user->id]);

        // ---------- Estoque ----------
        $p = fn ($d, $entrada) => tap(Produto::create($d + ['fornecedor_id' => $fornecedor->id]), fn ($prod) => Estoque::entrada($prod, $entrada + ['contato_id' => $fornecedor->id, 'nota_fiscal' => (string) mt_rand(10000, 99999), 'data' => today()->subDays(mt_rand(20, 90))]));
        $clostridiose = $p(['nome' => 'Vacina polivalente clostridioses', 'categoria' => 'vacina', 'unidade' => 'ml', 'fabricante' => 'Lab. Exemplo', 'carencia_dias' => 21, 'dose_padrao' => 5, 'via_padrao' => 'subcutanea', 'estoque_minimo' => 200],
            ['quantidade' => 500, 'custo_unitario' => 0.42, 'lote_fabricante' => 'CL2611', 'validade' => today()->addMonths(8)->toDateString()]);
        $brucelose = $p(['nome' => 'Vacina brucelose B19', 'categoria' => 'vacina', 'unidade' => 'dose', 'fabricante' => 'Lab. Exemplo', 'carencia_dias' => 0, 'dose_padrao' => 1, 'via_padrao' => 'subcutanea', 'estoque_minimo' => 10],
            ['quantidade' => 25, 'custo_unitario' => 6.5, 'lote_fabricante' => 'B19-077', 'validade' => today()->addDays(20)->toDateString()]);
        $raiva = $p(['nome' => 'Vacina antirrábica', 'categoria' => 'vacina', 'unidade' => 'ml', 'fabricante' => 'Lab. Exemplo', 'carencia_dias' => 0, 'dose_padrao' => 2, 'via_padrao' => 'subcutanea', 'estoque_minimo' => 50],
            ['quantidade' => 40, 'custo_unitario' => 0.9, 'lote_fabricante' => 'RV55', 'validade' => today()->addMonths(5)->toDateString()]);
        $ivermectina = $p(['nome' => 'Ivermectina 1%', 'categoria' => 'vermifugo', 'unidade' => 'ml', 'principio_ativo' => 'Ivermectina', 'carencia_dias' => 35, 'dose_padrao' => 5, 'via_padrao' => 'subcutanea', 'estoque_minimo' => 100],
            ['quantidade' => 500, 'custo_unitario' => 0.18, 'lote_fabricante' => 'IV1-889', 'validade' => today()->addYear()->toDateString()]);
        $oxitetra = $p(['nome' => 'Oxitetraciclina LA', 'categoria' => 'antibiotico', 'unidade' => 'ml', 'principio_ativo' => 'Oxitetraciclina', 'carencia_dias' => 28, 'dose_padrao' => 20, 'via_padrao' => 'intramuscular', 'estoque_minimo' => 100],
            ['quantidade' => 250, 'custo_unitario' => 0.35, 'lote_fabricante' => 'OX-31', 'validade' => today()->subDays(10)->toDateString()]);
        Estoque::entrada($oxitetra, ['quantidade' => 100, 'custo_unitario' => 0.37, 'lote_fabricante' => 'OX-44', 'validade' => today()->addMonths(14)->toDateString()]);
        $p(['nome' => 'Sal mineral 80 P', 'categoria' => 'sal_mineral', 'unidade' => 'saco', 'estoque_minimo' => 10], ['quantidade' => 6, 'custo_unitario' => 145, 'validade' => today()->addMonths(10)->toDateString()]);
        $p(['nome' => 'Proteinado seca', 'categoria' => 'suplemento', 'unidade' => 'saco', 'estoque_minimo' => 15], ['quantidade' => 40, 'custo_unitario' => 98, 'validade' => today()->addMonths(6)->toDateString()]);
        $p(['nome' => 'Ração terminação 14%', 'categoria' => 'racao', 'unidade' => 'kg', 'estoque_minimo' => 1000], ['quantidade' => 3500, 'custo_unitario' => 1.65, 'validade' => today()->addMonths(3)->toDateString()]);
        $p(['nome' => 'Silagem de milho', 'categoria' => 'silagem', 'unidade' => 'kg', 'estoque_minimo' => 0], ['quantidade' => 60000, 'custo_unitario' => 0.22]);

        // ---------- Protocolos (calendário sanitário) ----------
        Protocolo::create(['nome' => 'Brucelose (fêmeas 3 a 8 meses)', 'acao' => 'aplicacao', 'produto_id' => $brucelose->id, 'sexo' => 'F',
            'idade_min_dias' => 91, 'idade_max_dias' => 243, 'descricao' => 'Vacinação obrigatória de bezerras com B19 entre 3 e 8 meses (feita por médico-veterinário cadastrado).']);
        Protocolo::create(['nome' => 'Clostridioses', 'acao' => 'aplicacao', 'produto_id' => $clostridiose->id, 'idade_min_dias' => 90,
            'reforco_dias' => 30, 'repetir_dias' => 365, 'descricao' => 'Primeira dose aos 3 meses, reforço 30 dias depois e revacinação anual.']);
        Protocolo::create(['nome' => 'Raiva (anual)', 'acao' => 'aplicacao', 'produto_id' => $raiva->id, 'idade_min_dias' => 90, 'repetir_dias' => 365, 'meses_campanha' => '4,5']);
        Protocolo::create(['nome' => 'Vermifugação estratégica', 'acao' => 'aplicacao', 'produto_id' => $ivermectina->id, 'idade_min_dias' => 120, 'repetir_dias' => 180, 'meses_campanha' => '5,9']);

        // ---------- Aplicações históricas ----------
        $engorda = Animal::where('lote_id', $lotes['engorda']->id)->pluck('id')->all();
        Sanidade::aplicar($ivermectina, array_slice($engorda, 0, 4), ['dose' => 10, 'data' => today()->subDays(12)->toDateString(), 'responsavel' => 'João (capataz)']);
        Sanidade::aplicar($clostridiose, Animal::where('lote_id', $lotes['recria']->id)->ativos()->pluck('id')->all(), ['dose' => 5, 'data' => today()->subDays(150)->toDateString(), 'responsavel' => 'João (capataz)']);
        $doente = Animal::where('brinco', '2003')->first();
        Sanidade::aplicar($oxitetra, [$doente->id], ['dose' => 25, 'data' => today()->subDays(6)->toDateString(), 'responsavel' => 'Dra. Ana (veterinária)', 'produto_lote_id' => $oxitetra->lotesComSaldo()->where('lote_fabricante', 'OX-44')->value('id')]);
        Sanidade::registrarProcedimento('tratamento', [$doente->id], ['data' => today()->subDays(6)->toDateString(), 'diagnostico' => 'Tristeza parasitária bovina', 'responsavel' => 'Dra. Ana (veterinária)']);
        Sanidade::registrarProcedimento('exame_brucelose', $vacas->take(6)->pluck('id')->all(), ['data' => today()->subDays(70)->toDateString(), 'resultado' => 'Negativo', 'responsavel' => 'Dra. Ana (veterinária)']);
        Sanidade::registrarProcedimento('castracao', Animal::where('lote_id', $lotes['recria']->id)->where('sexo', 'M')->where('castrado', true)->pluck('id')->all(), ['data' => today()->subDays(100)->toDateString()]);

        Sanidade::gerarPendencias();
        // Deixa algumas pendências atrasadas para a demonstração
        Pendencia::abertas()->inRandomOrder()->take(5)->update(['data_prevista' => today()->subDays(mt_rand(3, 15))]);

        auth()->logout();
    }

    /** Cria animal + série de pesagens realista. */
    private function animal(string $brinco, string $sexo, string $slug, int $idadeMeses, Lote $lote, Pasto $pasto, array $extra = []): Animal
    {
        $nasc = today()->subMonths($idadeMeses)->subDays(mt_rand(0, 25));
        $comprado = ($extra['origem'] ?? 'nascido') === 'comprado';
        $entrada = isset($extra['data_entrada']) ? Carbon::parse($extra['data_entrada']) : ($comprado ? today()->subMonths(min($idadeMeses - 1, 10)) : null);

        $a = Animal::create(array_merge([
            'brinco' => $brinco, 'sexo' => $sexo, 'raca_id' => $this->racas[$slug] ?? null,
            'data_nascimento' => $nasc->toDateString(), 'nascimento_estimado' => $comprado,
            'origem' => 'nascido', 'lote_id' => $lote->id, 'pasto_id' => $pasto->id,
            'brinco_cidasc' => mt_rand(0, 5) ? '42'.str_pad((string) mt_rand(1, 999999999), 9, '0', STR_PAD_LEFT) : null,
            'sisbov' => mt_rand(0, 3) ? '1054200'.str_pad((string) mt_rand(1, 99999999), 8, '0', STR_PAD_LEFT) : null,
            'data_entrada' => $entrada?->toDateString(),
        ], $extra));

        Movimentacao::create([
            'animal_id' => $a->id, 'tipo' => $comprado ? 'compra' : 'nascimento',
            'data' => $entrada ?? $nasc, 'gta' => $a->gta_entrada, 'contato_id' => $a->origem_contato_id,
            'pasto_destino_id' => $pasto->id, 'lote_destino_id' => $lote->id,
        ]);

        // Pesagens a cada ~60 dias nos últimos 10 meses (ou desde a entrada)
        $inicio = ($entrada ?? $nasc)->copy()->max(today()->subMonths(10));
        $gmdBase = $sexo === 'M' ? 0.62 : 0.5;
        if ($slug === 'angus' || $slug === 'cruzamento-angus-nelore' || $slug === 'charoles') {
            $gmdBase += 0.12;
        }
        $data = $inicio->copy();
        $peso = $this->pesoNaIdade($nasc->diffInMonths($data), $sexo);
        $primeira = true;
        while ($data->lte(today())) {
            $idadeAgora = $nasc->diffInMonths($data);
            if ($idadeAgora >= 1) {
                Pesagem::create([
                    'animal_id' => $a->id, 'data' => $data->toDateString(), 'peso_kg' => round($peso, 1),
                    'tipo' => $primeira ? 'entrada' : 'rotina', 'fonte' => 'manual',
                ]);
                if ($primeira) {
                    $a->updateQuietly(['peso_entrada_kg' => round($peso, 1)]);
                }
                $primeira = false;
            }
            $dias = mt_rand(50, 70);
            // GMD menor no inverno (jun–ago no planalto)
            $fator = in_array($data->month, [6, 7, 8], true) ? 0.55 : 1.0;
            $gmd = max(0.05, ($gmdBase + (mt_rand(-20, 20) / 100)) * $fator);
            if ($idadeAgora > 36) {
                $gmd *= 0.25; // adulto: quase estável
            }
            $peso += $gmd * $dias;
            $data->addDays($dias);
        }

        return $a;
    }

    private function pesoNaIdade(float $meses, string $sexo): float
    {
        $curva = [0 => 32, 3 => 105, 7 => 190, 12 => 255, 18 => 330, 24 => 410, 30 => 480, 36 => 520, 60 => 560];
        $peso = 560;
        $ant = [0, 32];
        foreach ($curva as $m => $p) {
            if ($meses <= $m) {
                $peso = $ant[1] + ($p - $ant[1]) * (($meses - $ant[0]) / max(1, $m - $ant[0]));
                break;
            }
            $ant = [$m, $p];
        }
        $peso *= $sexo === 'F' ? 0.86 : 1.0;

        return $peso * (1 + mt_rand(-8, 8) / 100);
    }
}
