<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'telefone',
        'propriedade_atual_id',
    ];

    public const PERFIS = [
        'proprietario' => 'Proprietário',
        'gerente' => 'Gerente',
        'operador' => 'Peão / operador',
        'veterinario' => 'Veterinário',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function propriedades()
    {
        return $this->belongsToMany(Propriedade::class)->withPivot('perfil')->withTimestamps();
    }

    public function propriedadeAtual()
    {
        return $this->belongsTo(Propriedade::class, 'propriedade_atual_id');
    }

    /** Perfil do usuário na propriedade atual. */
    public function perfil(): ?string
    {
        return $this->propriedades()->whereKey($this->propriedade_atual_id)->first()?->pivot->perfil;
    }

    /** Operador (peão) só faz lançamentos: não edita cadastros nem exclui. */
    public function podeGerenciar(): bool
    {
        return in_array($this->perfil(), ['proprietario', 'gerente'], true);
    }
}
