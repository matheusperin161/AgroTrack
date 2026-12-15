<?php

namespace App\Models;

use App\Support\PropriedadeAtual;
use Illuminate\Database\Eloquent\Model;

class CategoriaFinanceira extends Model
{
    protected $table = 'categorias_financeiras';

    protected $guarded = ['id'];

    /** Categorias padrão + as criadas pela fazenda atual. */
    public function scopeVisiveis($q, string $tipo)
    {
        return $q->where('tipo', $tipo)
            ->where(fn ($w) => $w->whereNull('propriedade_id')->orWhere('propriedade_id', PropriedadeAtual::id()))
            ->orderByRaw('propriedade_id is not null')->orderBy('id');
    }

    public static function idPorNome(string $nome, string $tipo = 'despesa'): ?int
    {
        return static::visiveis($tipo)->where('nome', $nome)->value('id');
    }
}
