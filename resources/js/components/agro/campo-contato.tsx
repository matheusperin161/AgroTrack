import { Input } from '@/components/ui/input';
import { useId } from 'react';

/**
 * Campo para escolher ou digitar um contato (comprador, fornecedor).
 * Mostra os já cadastrados como sugestão; um nome novo é cadastrado ao salvar.
 */
export function CampoContato({
    valor,
    onChange,
    opcoes,
    placeholder,
    rotuloAria,
}: {
    valor: string;
    onChange: (v: string) => void;
    opcoes: { id: number; nome: string }[];
    placeholder?: string;
    rotuloAria?: string;
}) {
    const id = useId();
    return (
        <>
            <Input
                list={id}
                value={valor}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder ?? 'Escolha ou digite um nome'}
                autoComplete="off"
                aria-label={rotuloAria}
            />
            <datalist id={id}>
                {opcoes.map((c) => (
                    <option key={c.id} value={c.nome} />
                ))}
            </datalist>
        </>
    );
}

export function contatoNovo(valor: string, opcoes: { nome: string }[]) {
    const v = valor.trim().toLowerCase();
    return v !== '' && !opcoes.some((c) => c.nome.toLowerCase() === v);
}
