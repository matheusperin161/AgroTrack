<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Funcionario extends Model
{
    use Auditavel, HasFactory, PertencePropriedade, SoftDeletes;

    public const CONTRATOS = ['mensal' => 'Mensalista', 'diarista' => 'Diarista', 'temporario' => 'Temporário / safra'];

    public const TIPOS_PAGAMENTO = [
        'salario' => 'Salário', 'adiantamento' => 'Adiantamento (vale)', 'diarias' => 'Diárias',
        'decimo_terceiro' => '13º salário', 'ferias' => 'Férias', 'rescisao' => 'Rescisão', 'bonus' => 'Bônus / gratificação', 'outro' => 'Outro',
    ];

    protected $guarded = ['id', 'propriedade_id'];

    protected $casts = ['admissao' => 'date', 'demissao' => 'date', 'ativo' => 'boolean', 'salario' => 'float'];

    public function pagamentos()
    {
        return $this->hasMany(LancamentoFinanceiro::class)->where('tipo', 'despesa')->latest('data');
    }
}
