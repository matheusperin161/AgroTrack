<?php

namespace App\Models;

use App\Models\Concerns\PertencePropriedade;
use Illuminate\Database\Eloquent\Model;

class Contato extends Model
{
    use PertencePropriedade;

    public const TIPOS = [
        'fornecedor' => 'Fornecedor',
        'comprador' => 'Comprador',
        'frigorifico' => 'Frigorífico',
        'leilao' => 'Leilão',
        'produtor' => 'Produtor',
        'veterinario' => 'Veterinário',
        'outro' => 'Outro',
    ];

    protected $table = 'contatos';

    protected $guarded = ['id'];

    /**
     * Devolve o id do contato escolhido ou digitado. Se o nome (ou CPF/CNPJ)
     * já existe na fazenda, reaproveita; senão cadastra na hora.
     */
    public static function resolver(?int $id, ?string $nome, string $tipo, ?string $documento = null, array $extras = []): ?int
    {
        if ($id) {
            return $id;
        }
        $nome = trim(preg_replace('/\s+/', ' ', (string) $nome));
        $doc = preg_replace('/\D/', '', (string) $documento) ?: null;
        if ($nome === '' && ! $doc) {
            return null;
        }
        $existente = $doc ? static::whereRaw("regexp_replace(coalesce(cpf_cnpj, ''), '[^0-9]', '', 'g') = ?", [$doc])->first() : null;
        $existente ??= $nome !== '' ? static::whereRaw('lower(nome) = lower(?)', [$nome])->first() : null;
        if ($existente) {
            if ($doc && ! $existente->cpf_cnpj) {
                $existente->update(['cpf_cnpj' => $doc]);
            }

            return $existente->id;
        }

        return static::create(array_filter([
            'tipo' => $tipo, 'nome' => $nome !== '' ? $nome : 'CNPJ '.$doc, 'cpf_cnpj' => $doc,
        ] + $extras, fn ($v) => $v !== null && $v !== ''))->id;
    }
}
