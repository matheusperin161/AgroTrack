import { Bovino3D } from '@/components/agro/bovino3d';
import { Cabecalho } from '@/components/agro/cabecalho';
import { AreaTexto, Campo, Escolha, Interruptor, Selecao } from '@/components/agro/campo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { Opcao, Raca } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { Check } from 'lucide-react';

export default function RacaForm({ raca, racas }: { raca: Raca | null; racas: Opcao[] }) {
    const { data, setData, post, put, processing, errors } = useForm({
        nome: raca?.nome ?? '',
        origem: raca?.origem ?? '',
        aptidao: raca?.aptidao ?? 'Corte',
        porte: raca?.porte ?? 'medio',
        grupo: raca?.grupo ?? '',
        peso_macho_kg: raca?.peso_macho_kg ?? '',
        peso_femea_kg: raca?.peso_femea_kg ?? '',
        caracteristicas: raca?.caracteristicas ?? '',
        clima: raca?.clima ?? '',
        cor_pelagem: raca?.cor_pelagem ?? '#d8d2c4',
        cor_secundaria: raca?.cor_secundaria ?? '',
        padrao_pelagem: raca?.padrao_pelagem ?? 'solida',
        tem_cupim: raca?.tem_cupim ?? false,
        tem_chifres: raca?.tem_chifres ?? true,
        escala_porte: raca?.escala_porte ?? 1,
        is_cruzamento: raca?.is_cruzamento ?? false,
        raca_mae_id: (raca as never as { raca_mae_id?: number })?.raca_mae_id ?? '',
        raca_pai_id: (raca as never as { raca_pai_id?: number })?.raca_pai_id ?? '',
    });
    const salvar = (e: React.FormEvent) => {
        e.preventDefault();
        if (raca) put(route('racas.update', raca.id));
        else post(route('racas.store'));
    };
    const set = (k: keyof typeof data) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
        setData(k, e.target.value as never);

    return (
        <AppLayout>
            <Head title={raca ? `Editar ${raca.nome}` : 'Nova raça'} />
            <Cabecalho
                titulo={raca ? `Editar ${raca.nome}` : 'Nova raça ou cruzamento'}
                voltar={raca ? route('racas.show', raca.id) : route('racas.index')}
            />
            <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                <form onSubmit={salvar} className="cartao space-y-5 p-5 sm:p-7">
                    <Interruptor
                        marcado={data.is_cruzamento}
                        onChange={(v) => setData('is_cruzamento', v)}
                        rotulo="É um cruzamento"
                        descricao="Ex.: Angus × Nelore (meio-sangue)"
                    />
                    <Campo rotulo="Nome" obrigatorio erro={errors.nome}>
                        <Input
                            value={data.nome}
                            onChange={set('nome')}
                            placeholder={data.is_cruzamento ? 'Ex.: Angus × Nelore' : 'Ex.: Nelore Mocho'}
                        />
                    </Campo>
                    {data.is_cruzamento && (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Campo rotulo="Raça da mãe" erro={errors.raca_mae_id}>
                                <Selecao value={data.raca_mae_id} onChange={set('raca_mae_id')}>
                                    <option value="">Escolha</option>
                                    {racas.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.nome}
                                        </option>
                                    ))}
                                </Selecao>
                            </Campo>
                            <Campo rotulo="Raça do pai" erro={errors.raca_pai_id}>
                                <Selecao value={data.raca_pai_id} onChange={set('raca_pai_id')}>
                                    <option value="">Escolha</option>
                                    {racas.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.nome}
                                        </option>
                                    ))}
                                </Selecao>
                            </Campo>
                        </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo rotulo="Origem" erro={errors.origem}>
                            <Input value={data.origem} onChange={set('origem')} />
                        </Campo>
                        <Campo rotulo="Aptidão" erro={errors.aptidao}>
                            <Input value={data.aptidao} onChange={set('aptidao')} />
                        </Campo>
                        <Campo rotulo="Grupo" erro={errors.grupo}>
                            <Selecao value={data.grupo} onChange={set('grupo')}>
                                <option value="">Não informado</option>
                                <option value="zebuino">Zebuína</option>
                                <option value="taurino">Taurina</option>
                                <option value="sintetico">Sintética</option>
                                <option value="adaptado">Adaptada</option>
                            </Selecao>
                        </Campo>
                        <Campo rotulo="Clima indicado" erro={errors.clima}>
                            <Input value={data.clima} onChange={set('clima')} />
                        </Campo>
                        <Campo rotulo="Peso médio do macho adulto (kg)" erro={errors.peso_macho_kg}>
                            <Input type="number" inputMode="numeric" value={data.peso_macho_kg} onChange={set('peso_macho_kg')} />
                        </Campo>
                        <Campo rotulo="Peso médio da fêmea adulta (kg)" erro={errors.peso_femea_kg}>
                            <Input type="number" inputMode="numeric" value={data.peso_femea_kg} onChange={set('peso_femea_kg')} />
                        </Campo>
                    </div>
                    <Campo rotulo="Porte">
                        <Escolha
                            valor={data.porte}
                            colunas={3}
                            onChange={(v) => setData('porte', v)}
                            opcoes={[
                                { valor: 'pequeno', rotulo: 'Pequeno' },
                                { valor: 'medio', rotulo: 'Médio' },
                                { valor: 'grande', rotulo: 'Grande' },
                            ]}
                        />
                    </Campo>
                    <Campo rotulo="Características" erro={errors.caracteristicas}>
                        <AreaTexto value={data.caracteristicas} onChange={set('caracteristicas')} />
                    </Campo>
                    <h2 className="pt-2 text-lg font-bold">Aparência no 3D</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo rotulo="Cor da pelagem" erro={errors.cor_pelagem}>
                            <input
                                type="color"
                                value={data.cor_pelagem}
                                onChange={set('cor_pelagem')}
                                className="border-input bg-card h-12 w-full rounded-xl border-2 p-1"
                            />
                        </Campo>
                        <Campo rotulo="Cor secundária (cara/manchas)" erro={errors.cor_secundaria}>
                            <input
                                type="color"
                                value={data.cor_secundaria || '#f2eee4'}
                                onChange={set('cor_secundaria')}
                                className="border-input bg-card h-12 w-full rounded-xl border-2 p-1"
                            />
                        </Campo>
                    </div>
                    <Campo rotulo="Padrão da pelagem">
                        <Escolha
                            valor={data.padrao_pelagem}
                            colunas={2}
                            onChange={(v) => setData('padrao_pelagem', v)}
                            opcoes={[
                                { valor: 'solida', rotulo: 'Uma cor' },
                                { valor: 'cara_branca', rotulo: 'Cara branca' },
                                { valor: 'malhada', rotulo: 'Malhada' },
                                { valor: 'pintada', rotulo: 'Pintada' },
                            ]}
                        />
                    </Campo>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Interruptor
                            marcado={data.tem_cupim}
                            onChange={(v) => setData('tem_cupim', v)}
                            rotulo="Tem cupim"
                            descricao="Zebuínos e sintéticos"
                        />
                        <Interruptor marcado={data.tem_chifres} onChange={(v) => setData('tem_chifres', v)} rotulo="Tem chifres" />
                    </div>
                    <Campo rotulo={`Tamanho no 3D: ${Number(data.escala_porte).toFixed(2)}×`}>
                        <input
                            type="range"
                            min={0.8}
                            max={1.2}
                            step={0.01}
                            value={data.escala_porte}
                            onChange={set('escala_porte')}
                            className="accent-broto h-12 w-full"
                        />
                    </Campo>
                    <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={processing}>
                        <Check /> Salvar raça
                    </Button>
                </form>
                <aside className="hidden lg:block">
                    <div className="cartao sticky top-24 overflow-hidden">
                        <Bovino3D
                            raca={{
                                slug: '',
                                cor_pelagem: data.cor_pelagem,
                                cor_secundaria: data.cor_secundaria || null,
                                padrao_pelagem: data.padrao_pelagem,
                                tem_cupim: data.tem_cupim,
                                tem_chifres: data.tem_chifres,
                                escala_porte: Number(data.escala_porte),
                            }}
                            className="from-capim-50 to-card dark:from-secondary h-80 bg-gradient-to-b"
                        />
                        <div className="p-4 text-center font-bold">{data.nome || 'Nova raça'}</div>
                    </div>
                </aside>
            </div>
        </AppLayout>
    );
}
