<?php

namespace App\Models;

use App\Models\Concerns\Auditavel;
use App\Models\Concerns\PertencePropriedade;
use App\Services\Categoria;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

class Animal extends Model
{
    use Auditavel, HasFactory, PertencePropriedade, SoftDeletes;

    public const STATUS = [
        'ativo' => 'Ativo',
        'vendido' => 'Vendido',
        'morto' => 'Morto',
        'desaparecido' => 'Desaparecido',
        'transferido' => 'Transferido',
    ];

    public const ORIGENS = [
        'nascido' => 'Nascido na fazenda',
        'comprado' => 'Comprado',
        'transferido' => 'Transferido de outra propriedade',
    ];

    protected $table = 'animais';

    protected $guarded = ['id', 'propriedade_id'];

    protected $casts = [
        'data_nascimento' => 'date',
        'data_entrada' => 'date',
        'data_saida' => 'date',
        'ultima_cobertura' => 'date',
        'previsao_parto' => 'date',
        'ultimo_parto' => 'date',
        'nascimento_estimado' => 'boolean',
        'castrado' => 'boolean',
        'reprodutor' => 'boolean',
        'pai_inseminacao' => 'boolean',
        'valor_compra' => 'float',
        'peso_entrada_kg' => 'float',
    ];

    // ---------- Relações ----------
    public function raca()
    {
        return $this->belongsTo(Raca::class);
    }

    public function racaMae()
    {
        return $this->belongsTo(Raca::class, 'raca_mae_id');
    }

    public function racaPai()
    {
        return $this->belongsTo(Raca::class, 'raca_pai_id');
    }

    public function mae()
    {
        return $this->belongsTo(Animal::class, 'mae_id');
    }

    public function pai()
    {
        return $this->belongsTo(Animal::class, 'pai_id');
    }

    public function filhosComoMae()
    {
        return $this->hasMany(Animal::class, 'mae_id');
    }

    public function filhosComoPai()
    {
        return $this->hasMany(Animal::class, 'pai_id');
    }

    public function eventosReprodutivos()
    {
        return $this->hasMany(EventoReprodutivo::class, 'femea_id');
    }

    public function lote()
    {
        return $this->belongsTo(Lote::class);
    }

    public function pasto()
    {
        return $this->belongsTo(Pasto::class);
    }

    public function origemContato()
    {
        return $this->belongsTo(Contato::class, 'origem_contato_id');
    }

    public function fotos()
    {
        return $this->hasMany(AnimalFoto::class)->orderBy('ordem');
    }

    public function pesagens()
    {
        return $this->hasMany(Pesagem::class)->orderBy('data');
    }

    public function ultimaPesagem()
    {
        return $this->hasOne(Pesagem::class)->ofMany(['data' => 'max', 'id' => 'max']);
    }

    public function movimentacoes()
    {
        return $this->hasMany(Movimentacao::class)->orderByDesc('data');
    }

    public function aplicacoes()
    {
        return $this->hasMany(Aplicacao::class)->orderByDesc('data');
    }

    public function procedimentos()
    {
        return $this->hasMany(Procedimento::class)->orderByDesc('data');
    }

    public function pendencias()
    {
        return $this->hasMany(Pendencia::class)->orderBy('data_prevista');
    }

    // ---------- Escopos ----------
    public function scopeAtivos(Builder $q): Builder
    {
        return $q->where('animais.status', 'ativo');
    }

    /** Machos que podem ser pai: marcados como reprodutor e não castrados. */
    public function scopeTouros(Builder $q): Builder
    {
        return $q->where('sexo', 'M')->where('reprodutor', true)->where('castrado', false);
    }

    /**
     * Acha o animal por qualquer identificação. O número do brinco tem prioridade;
     * a tatuagem só vale se for de um animal só (ela pode se repetir).
     */
    public static function porIdentificacao(string $codigo): ?self
    {
        $codigo = trim($codigo);
        if ($codigo === '') {
            return null;
        }
        $animal = static::where(fn ($q) => $q->where('brinco', $codigo)->orWhere('brinco_cidasc', $codigo)->orWhere('sisbov', $codigo)->orWhere('rfid', $codigo))
            ->orderByRaw('brinco = ? desc', [$codigo])->first();
        if ($animal) {
            return $animal;
        }
        $tatuados = static::where('tatuagem', $codigo)->take(2)->get();

        return $tatuados->count() === 1 ? $tatuados->first() : null;
    }

    /** Animais com alguma carência de medicamento/vacina ainda em vigor. */
    public function scopeEmCarencia(Builder $q, ?Carbon $data = null): Builder
    {
        $data ??= today();

        return $q->whereHas('aplicacoes', fn ($a) => $a->whereDate('carencia_ate', '>=', $data));
    }

    /** Filtra pela categoria calculada (traduzida em faixas de data). */
    public function scopeCategoria(Builder $q, string $categoria): Builder
    {
        return Categoria::aplicarFiltro($q, $categoria);
    }

    // ---------- Atributos calculados ----------
    public function getIdadeMesesAttribute(): ?int
    {
        return $this->data_nascimento ? (int) $this->data_nascimento->diffInMonths(today()) : null;
    }

    public function getCategoriaAttribute(): ?string
    {
        return Categoria::calcular($this);
    }

    public function getCategoriaRotuloAttribute(): ?string
    {
        return Categoria::rotulo($this->categoria, $this->sexo);
    }

    public function getPesoAtualAttribute(): ?float
    {
        $ultima = $this->relationLoaded('ultimaPesagem') ? $this->ultimaPesagem : $this->ultimaPesagem()->first();

        return $ultima ? (float) $ultima->peso_kg : $this->peso_entrada_kg;
    }

    public function getCarenciaAteAttribute(): ?string
    {
        $data = $this->aplicacoes()->max('carencia_ate');

        return $data && Carbon::parse($data)->gte(today()) ? Carbon::parse($data)->toDateString() : null;
    }

    public function filhos()
    {
        return Animal::where(fn ($q) => $q->where('mae_id', $this->id)->orWhere('pai_id', $this->id))->orderBy('data_nascimento')->get();
    }
}
