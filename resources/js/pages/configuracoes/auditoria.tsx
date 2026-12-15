import { Cabecalho } from '@/components/agro/cabecalho';
import { Selo } from '@/components/agro/indicador';
import { Paginacao } from '@/components/agro/paginacao';
import AppLayout from '@/layouts/app-layout';
import type { Paginado } from '@/types';
import { Head } from '@inertiajs/react';
import { History } from 'lucide-react';

type Registro = {
    id: number;
    quando: string;
    usuario: string;
    evento: string;
    tipo: string;
    registro_id: number;
    antes: Record<string, unknown> | null;
    depois: Record<string, unknown> | null;
};
const EVENTOS: Record<string, string> = { created: 'Criou', updated: 'Alterou', deleted: 'Excluiu', restored: 'Restaurou' };
const TIPOS: Record<string, string> = {
    Animal: 'animal',
    Pesagem: 'pesagem',
    Produto: 'produto',
    Aplicacao: 'aplicação',
    Protocolo: 'protocolo',
    Propriedade: 'propriedade',
    Movimentacao: 'movimentação',
    Lote: 'lote',
    Pasto: 'pasto',
};

export default function Auditoria({ registros }: { registros: Paginado<Registro> }) {
    return (
        <AppLayout largura="estreita">
            <Head title="Histórico de alterações" />
            <Cabecalho titulo="Histórico de alterações" icone={<History />} voltar={route('propriedade.edit')} subtitulo="Quem fez o quê e quando." />
            <ul className="space-y-2">
                {registros.data.map((r) => {
                    const campos = Object.keys(r.depois ?? r.antes ?? {}).filter(
                        (k) => !['updated_at', 'created_at', 'id', 'propriedade_id'].includes(k),
                    );
                    return (
                        <li key={r.id} className="cartao p-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <Selo tom={r.evento === 'deleted' ? 'alerta' : r.evento === 'created' ? 'verde' : 'neutro'}>
                                    {EVENTOS[r.evento] ?? r.evento}
                                </Selo>
                                <span className="font-bold">
                                    {TIPOS[r.tipo] ?? r.tipo} #{r.registro_id}
                                </span>
                            </div>
                            <div className="text-muted-foreground mt-1 text-sm">
                                {r.usuario} · {new Date(r.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                            </div>
                            {r.evento === 'updated' && campos.length > 0 && (
                                <div className="text-muted-foreground mt-1 truncate text-sm">Campos: {campos.slice(0, 6).join(', ')}</div>
                            )}
                        </li>
                    );
                })}
                {registros.data.length === 0 && <li className="text-muted-foreground">Nenhum registro.</li>}
            </ul>
            <Paginacao pagina={registros} />
        </AppLayout>
    );
}
