import { Cabecalho } from '@/components/agro/cabecalho';
import { Campo, Escolha, Interruptor, Selecao } from '@/components/agro/campo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { Opcao } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { Check } from 'lucide-react';

type Props = {
    produto: Record<string, never> | null;
    categorias: Record<string, string>;
    unidades: Record<string, string>;
    vias: Record<string, string>;
    medicamentos: string[];
    fornecedores: Opcao[];
};

export default function ProdutoForm({ produto, categorias, unidades, vias, medicamentos, fornecedores }: Props) {
    const v = (k: string, d: unknown = '') => (produto?.[k] ?? d) as never;
    const { data, setData, post, put, processing, errors } = useForm({
        nome: v('nome'),
        categoria: v('categoria', 'vacina'),
        unidade: v('unidade', 'ml'),
        fabricante: v('fabricante'),
        principio_ativo: v('principio_ativo'),
        fornecedor_id: v('fornecedor_id'),
        carencia_dias: v('carencia_dias', 0),
        dose_padrao: v('dose_padrao'),
        via_padrao: v('via_padrao'),
        estoque_minimo: v('estoque_minimo', 0),
        ativo: v('ativo', true),
        quantidade_inicial: '',
        custo_unitario: '',
        lote_fabricante: '',
        validade: '',
        nota_fiscal: '',
        lancar_despesa: true,
        despesa_paga: true,
        vencimento: '',
    });
    const medicamento = medicamentos.includes(data.categoria);
    const set = (k: keyof typeof data) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setData(k, e.target.value as never);
    const salvar = (e: React.FormEvent) => {
        e.preventDefault();
        if (produto) put(route('estoque.update', produto.id));
        else post(route('estoque.store'));
    };

    return (
        <AppLayout largura="estreita">
            <Head title={produto ? 'Editar produto' : 'Novo produto'} />
            <Cabecalho
                titulo={produto ? `Editar ${produto.nome}` : 'Novo produto'}
                voltar={produto ? route('estoque.show', produto.id) : route('estoque.index')}
            />
            <form onSubmit={salvar} className="cartao space-y-5 p-5 sm:p-7">
                <Campo rotulo="Nome do produto" obrigatorio erro={errors.nome}>
                    <Input autoFocus value={data.nome} onChange={set('nome')} placeholder="Ex.: Vacina contra clostridioses" />
                </Campo>
                <Campo rotulo="Categoria" erro={errors.categoria}>
                    <Escolha
                        valor={data.categoria}
                        colunas={2}
                        onChange={(c) => setData('categoria', c as never)}
                        opcoes={Object.entries(categorias).map(([k, r]) => ({ valor: k, rotulo: r }))}
                    />
                </Campo>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Campo rotulo="Unidade" erro={errors.unidade}>
                        <Selecao value={data.unidade} onChange={set('unidade')}>
                            {Object.entries(unidades).map(([k, r]) => (
                                <option key={k} value={k}>
                                    {r}
                                </option>
                            ))}
                        </Selecao>
                    </Campo>
                    <Campo rotulo="Estoque mínimo" erro={errors.estoque_minimo} dica="Avisamos quando ficar abaixo">
                        <Input type="number" inputMode="decimal" min={0} step="0.001" value={data.estoque_minimo} onChange={set('estoque_minimo')} />
                    </Campo>
                    <Campo rotulo="Fabricante" erro={errors.fabricante}>
                        <Input value={data.fabricante} onChange={set('fabricante')} />
                    </Campo>
                    <Campo rotulo="Fornecedor" erro={errors.fornecedor_id}>
                        <Selecao value={data.fornecedor_id} onChange={set('fornecedor_id')}>
                            <option value="">Não informado</option>
                            {fornecedores.map((f) => (
                                <option key={f.id} value={f.id}>
                                    {f.nome}
                                </option>
                            ))}
                        </Selecao>
                    </Campo>
                </div>
                {medicamento && (
                    <div className="cartao-capim grid gap-4 p-4 sm:grid-cols-2">
                        <Campo rotulo="Carência para abate (dias)" erro={errors.carencia_dias} dica="Está na bula. Bloqueia venda no período.">
                            <Input type="number" inputMode="numeric" min={0} value={data.carencia_dias} onChange={set('carencia_dias')} />
                        </Campo>
                        <Campo rotulo="Princípio ativo" erro={errors.principio_ativo}>
                            <Input value={data.principio_ativo} onChange={set('principio_ativo')} />
                        </Campo>
                        <Campo rotulo={`Dose padrão (${data.unidade})`} erro={errors.dose_padrao}>
                            <Input type="number" inputMode="decimal" step="0.001" value={data.dose_padrao} onChange={set('dose_padrao')} />
                        </Campo>
                        <Campo rotulo="Via de aplicação" erro={errors.via_padrao}>
                            <Selecao value={data.via_padrao} onChange={set('via_padrao')}>
                                <option value="">Não informada</option>
                                {Object.entries(vias).map(([k, r]) => (
                                    <option key={k} value={k}>
                                        {r}
                                    </option>
                                ))}
                            </Selecao>
                        </Campo>
                    </div>
                )}
                {!produto && (
                    <>
                        <h2 className="pt-2 text-lg font-bold">Quantidade que você já tem (opcional)</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Campo rotulo={`Quantidade (${data.unidade})`} erro={errors.quantidade_inicial}>
                                <Input
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    step="0.001"
                                    value={data.quantidade_inicial}
                                    onChange={set('quantidade_inicial')}
                                />
                            </Campo>
                            <Campo rotulo={`Custo por ${data.unidade} (R$)`} erro={errors.custo_unitario}>
                                <Input
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    step="0.0001"
                                    value={data.custo_unitario}
                                    onChange={set('custo_unitario')}
                                />
                            </Campo>
                            <Campo rotulo="Lote do fabricante" erro={errors.lote_fabricante}>
                                <Input value={data.lote_fabricante} onChange={set('lote_fabricante')} />
                            </Campo>
                            <Campo rotulo="Validade" erro={errors.validade}>
                                <Input type="date" value={data.validade} onChange={set('validade')} />
                            </Campo>
                        </div>
                        {Number(data.quantidade_inicial) > 0 && Number(data.custo_unitario) > 0 && (
                            <div className="cartao-capim space-y-3 p-4">
                                <Campo
                                    rotulo={`Lançar esta compra em Despesas? (${(Number(data.quantidade_inicial) * Number(data.custo_unitario)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})`}
                                >
                                    <Escolha
                                        valor={data.lancar_despesa ? 's' : 'n'}
                                        onChange={(v) => setData('lancar_despesa', (v === 's') as never)}
                                        opcoes={[
                                            { valor: 's', rotulo: 'Sim, lançar' },
                                            { valor: 'n', rotulo: 'Não (já tinha em estoque)' },
                                        ]}
                                    />
                                </Campo>
                                {data.lancar_despesa && (
                                    <Escolha
                                        valor={data.despesa_paga ? 's' : 'n'}
                                        onChange={(v) => setData('despesa_paga', (v === 's') as never)}
                                        opcoes={[
                                            { valor: 's', rotulo: 'Já paguei' },
                                            { valor: 'n', rotulo: 'Vou pagar depois' },
                                        ]}
                                    />
                                )}
                                {data.lancar_despesa && !data.despesa_paga && (
                                    <Campo rotulo="Vencimento" erro={errors.vencimento}>
                                        <Input type="date" value={data.vencimento} onChange={set('vencimento')} />
                                    </Campo>
                                )}
                            </div>
                        )}
                    </>
                )}
                {produto && (
                    <Interruptor
                        marcado={!!data.ativo}
                        onChange={(x) => setData('ativo', x as never)}
                        rotulo="Produto ativo"
                        descricao="Inativos não aparecem para aplicação"
                    />
                )}
                <Button type="submit" size="lg" className="w-full" disabled={processing}>
                    <Check /> Salvar produto
                </Button>
            </form>
        </AppLayout>
    );
}
