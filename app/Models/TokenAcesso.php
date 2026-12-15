<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Token de acesso de 64 caracteres. O texto do token só existe na sessão do
 * usuário (ou na mão de quem criou o token de API); o banco guarda o HMAC.
 */
class TokenAcesso extends Model
{
    public const TAMANHO = 64;

    protected $table = 'tokens_acesso';

    protected $guarded = ['id'];

    protected $hidden = ['token_hash'];

    protected $casts = ['ultimo_uso_em' => 'datetime', 'expira_em' => 'datetime', 'revogado_em' => 'datetime'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function propriedade()
    {
        return $this->belongsTo(Propriedade::class);
    }

    public static function hash(string $token): string
    {
        return hash_hmac('sha256', $token, (string) config('app.key'));
    }

    /** @return array{0: self, 1: string} o registro e o token em texto (mostrado uma única vez) */
    public static function emitir(User $user, string $tipo, array $dados = []): array
    {
        $texto = Str::random(self::TAMANHO);
        $token = static::create($dados + [
            'user_id' => $user->id,
            'tipo' => $tipo,
            'token_hash' => static::hash($texto),
            'ultimos4' => substr($texto, -4),
        ]);

        return [$token, $texto];
    }

    /** Procura um token válido (não revogado, não expirado) do tipo pedido. */
    public static function validar(?string $texto, string $tipo): ?self
    {
        if (! is_string($texto) || strlen($texto) !== self::TAMANHO || ! ctype_alnum($texto)) {
            return null;
        }

        return static::ativos()->where('tipo', $tipo)->where('token_hash', static::hash($texto))->first();
    }

    public function scopeAtivos(Builder $q): Builder
    {
        return $q->whereNull('revogado_em')->where(fn ($q) => $q->whereNull('expira_em')->orWhere('expira_em', '>', now()));
    }

    public function revogar(): void
    {
        $this->forceFill(['revogado_em' => now()])->save();
    }

    /** Marca o uso no máximo a cada 5 minutos, para não escrever no banco a cada clique. */
    public function registrarUso(?string $ip = null): void
    {
        if (! $this->ultimo_uso_em || $this->ultimo_uso_em->lt(now()->subMinutes(5))) {
            $this->forceFill(['ultimo_uso_em' => now(), 'ip' => $ip ?? $this->ip])->saveQuietly();
        }
    }
}
