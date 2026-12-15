<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Protocolo extends Model
{
    use PertencePropriedade;

    protected $table = 'protocolos';

    protected $guarded = ['id', 'propriedade_id'];

    protected $casts = ['ativo' => 'boolean'];

    public function produto()
    {
        return $this->belongsTo(Produto::class)->withTrashed();
    }

    public function pendencias()
    {
        return $this->hasMany(Pendencia::class);
    }

    /** Lista de meses de campanha (1-12). */
    public function getMesesAttribute(): array
    {
        return $this->meses_campanha ? array_map('intval', explode(',', $this->meses_campanha)) : [];
    }
}
