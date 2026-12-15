<?php

namespace App\Models;

use App\Support\PropriedadeAtual;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Raca extends Model
{
    use HasFactory;

    protected $table = 'racas';

    protected $guarded = ['id'];

    protected $casts = [
        'tem_cupim' => 'boolean',
        'tem_chifres' => 'boolean',
        'is_cruzamento' => 'boolean',
        'peso_macho_kg' => 'float',
        'peso_femea_kg' => 'float',
        'escala_porte' => 'float',
    ];

    protected $appends = ['modelo_url'];

    protected static function booted(): void
    {
        // Catálogo padrão (propriedade_id null) + raças próprias da fazenda atual
        static::addGlobalScope('visiveis', function (Builder $q) {
            if ($id = PropriedadeAtual::id()) {
                $q->where(fn ($w) => $w->whereNull('racas.propriedade_id')->orWhere('racas.propriedade_id', $id));
            }
        });
        static::saving(function (Raca $r) {
            if (empty($r->slug)) {
                $r->slug = Str::slug($r->nome);
            }
        });
    }

    /**
     * GLB específico da raça (campo modelo_3d ou /models/racas/{slug}.glb).
     * Null = o frontend desenha o bovino procedural com os parâmetros da raça.
     */
    public function getModeloUrlAttribute(): ?string
    {
        if ($this->modelo_3d) {
            return $this->modelo_3d;
        }
        $especifico = "models/racas/{$this->slug}.glb";

        return file_exists(public_path($especifico)) ? '/'.$especifico : null;
    }

    public function animais()
    {
        return $this->hasMany(Animal::class);
    }

    public function racaMae()
    {
        return $this->belongsTo(Raca::class, 'raca_mae_id');
    }

    public function racaPai()
    {
        return $this->belongsTo(Raca::class, 'raca_pai_id');
    }
}
