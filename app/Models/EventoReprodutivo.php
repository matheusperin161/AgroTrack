<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class EventoReprodutivo extends Model
{
    use Auditavel, PertencePropriedade;

    public const TIPOS = [
        'inseminacao' => 'Inseminação (IA)',
        'iatf' => 'IATF',
        'monta_natural' => 'Monta natural',
        'diagnostico' => 'Diagnóstico de gestação',
        'parto' => 'Parto',
        'aborto' => 'Aborto',
    ];

    public const COBERTURAS = ['inseminacao', 'iatf', 'monta_natural'];

    public const TIPOS_PARTO = ['normal' => 'Normal', 'assistido' => 'Assistido', 'cesariana' => 'Cesariana', 'natimorto' => 'Natimorto'];

    protected $table = 'eventos_reprodutivos';

    protected $guarded = ['id'];

    protected $casts = [
        'data' => 'date', 'previsao_parto' => 'date', 'previsao_diagnostico' => 'date',
        'peso_cria_kg' => 'float', 'escore_corporal' => 'float', 'dias_gestacao' => 'integer',
    ];

    public function femea()
    {
        return $this->belongsTo(Animal::class, 'femea_id')->withTrashed();
    }

    public function touro()
    {
        return $this->belongsTo(Animal::class, 'touro_id');
    }

    public function bezerro()
    {
        return $this->belongsTo(Animal::class, 'bezerro_id');
    }

    public function semenRaca()
    {
        return $this->belongsTo(Raca::class, 'semen_raca_id');
    }

    public function cobertura()
    {
        return $this->belongsTo(self::class, 'cobertura_id');
    }

    public function produto()
    {
        return $this->belongsTo(Produto::class);
    }

    public function ehCobertura(): bool
    {
        return in_array($this->tipo, self::COBERTURAS, true);
    }
}
