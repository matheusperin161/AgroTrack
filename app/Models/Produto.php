<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Produto extends Model
{
    use Auditavel, HasFactory, PertencePropriedade, SoftDeletes;

    public const CATEGORIAS = [
        'vacina' => 'Vacina',
        'vermifugo' => 'Vermífugo',
        'antibiotico' => 'Antibiótico',
        'sal_mineral' => 'Sal mineral',
        'racao' => 'Ração',
        'suplemento' => 'Suplemento',
        'silagem' => 'Silagem',
        'semen' => 'Sêmen',
        'reproducao' => 'Hormônios / protocolo IATF',
        'outros' => 'Outros',
    ];

    /** Categorias que são aplicadas no animal (geram carência). */
    public const MEDICAMENTOS = ['vacina', 'vermifugo', 'antibiotico'];

    public const UNIDADES = [
        'dose' => 'dose',
        'ml' => 'ml',
        'litro' => 'litro',
        'kg' => 'kg',
        'saco' => 'saco',
        'unidade' => 'unidade',
    ];

    public const VIAS = [
        'subcutanea' => 'Subcutânea',
        'intramuscular' => 'Intramuscular',
        'oral' => 'Oral',
        'pour_on' => 'Pour-on (dorso)',
        'intravenosa' => 'Intravenosa',
        'topica' => 'Tópica',
    ];

    protected $table = 'produtos';

    protected $guarded = ['id', 'propriedade_id'];

    protected $casts = [
        'ativo' => 'boolean',
        'estoque_minimo' => 'float',
        'custo_medio' => 'float',
        'dose_padrao' => 'float',
        'carencia_dias' => 'integer',
    ];

    public function lotes()
    {
        return $this->hasMany(ProdutoLote::class);
    }

    public function lotesComSaldo()
    {
        return $this->hasMany(ProdutoLote::class)->where('quantidade', '>', 0)->orderByRaw('validade is null, validade');
    }

    public function movimentos()
    {
        return $this->hasMany(EstoqueMovimento::class)->orderByDesc('data')->orderByDesc('id');
    }

    public function fornecedor()
    {
        return $this->belongsTo(Contato::class, 'fornecedor_id');
    }

    public function getSaldoAttribute(): float
    {
        return (float) ($this->lotes_sum_quantidade ?? $this->lotes()->sum('quantidade'));
    }
}
