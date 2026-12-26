import { Bovino3D } from '@/components/agro/bovino3d';
import { AnimalEscolhido, BuscaAnimal, type AnimalBusca } from '@/components/agro/busca-animal';
import { Cabecalho } from '@/components/agro/cabecalho';
import { AreaTexto, Campo, Escolha, Interruptor, Selecao } from '@/components/agro/campo';
import { Etapas } from '@/components/agro/wizard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { hojeIso } from '@/lib/formato';
import { comprimirFotos } from '@/lib/imagem';
import type { Opcao } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Camera, Check, ImagePlus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

type RacaOpcao = Opcao & { slug: string; is_cruzamento: boolean; cor_pelagem: string };
type Props = {
    animal: (Record<string, unknown> & { id: number; brinco: string; fotos: { id: number; url: string }[] }) | null;
    opcoes: {
        racas: RacaOpcao[];
        lotes: Opcao[];
        pastos: Opcao[];
        origens: Record<string, string>;
        status: Record<string, string>;
        contatos: (Opcao & { tipo: string })[];
        femeas: AnimalBusca[];
        touros: AnimalBusca[];
        semens: string[];
    };
    padrao: { lote_id?: number | null; mae_id?: number | null };
};

const CAMPOS_ETAPA: string[][] = [
    [
        'brinco',
        'brinco_cidasc',
        'tatuagem',
        'sexo',
        'nome',
        'raca_id',
        'raca_mae_id',
        'raca_pai_id',
        'data_nascimento',
        'idade_meses',
        'pelagem',
        'cor_hex',
    ],
    ['origem', 'origem_contato_id', 'data_entrada', 'valor_compra', 'gta_entrada', 'mae_id', 'pai_id', 'pai_semen'],
    ['lote_id', 'pasto_id', 'peso_entrada_kg', 'status', 'observacoes', 'fotos'],
];

export default function AnimalForm({ animal, opcoes, padrao }: Props) {
    const editando = !!animal;
    const v = (k: string, d: unknown = '') => (animal?.[k] ?? d) as never;
    const [etapa, setEtapa] = useState(0);
    const [usarIdade, setUsarIdade] = useState(false);
    const [cruzamento, setCruzamento] = useState(!!animal?.raca_mae_id);

    const { data, setData, post, processing, errors, transform } = useForm({
        brinco: v('brinco'),
        brinco_cidasc: v('brinco_cidasc'),
        tatuagem: v('tatuagem'),
        sexo: v('sexo', ''),
        nome: v('nome'),
        raca_id: v('raca_id'),
        raca_mae_id: v('raca_mae_id'),
        raca_pai_id: v('raca_pai_id'),
        data_nascimento: v('data_nascimento'),
        nascimento_estimado: v('nascimento_estimado', false),
        idade_meses: '',
        pelagem: v('pelagem'),
        cor_hex: v('cor_hex'),
        castrado: v('castrado', false),
        reprodutor: v('reprodutor', false),
        origem: v('origem', 'nascido'),
        origem_contato_id: v('origem_contato_id'),
        data_entrada: v('data_entrada'),
        valor_compra: v('valor_compra'),
        gta_entrada: v('gta_entrada'),
        mae_id: v('mae_id', padrao.mae_id ?? ''),
        pai_id: v('pai_id'),
        pai_inseminacao: v('pai_inseminacao', false),
        pai_semen: v('pai_semen'),
        lote_id: v('lote_id', padrao.lote_id ?? ''),
        pasto_id: v('pasto_id'),
        peso_entrada_kg: v('peso_entrada_kg'),
        status: v('status', 'ativo'),
        observacoes: v('observacoes'),
        fotos: [] as File[],
        continuar: false,
    });

    const [tipoPai, setTipoPai] = useState<'touro' | 'inseminacao' | null>(animal?.pai_inseminacao ? 'inseminacao' : animal?.pai_id ? 'touro' : null);
    const mudarTipoPai = (t: 'touro' | 'inseminacao') => {
        const novo = t === tipoPai ? null : t; // tocar de novo desmarca (pai não informado)
        setTipoPai(novo);
        setData((d) => ({
            ...d,
            pai_inseminacao: (novo === 'inseminacao') as never,
            pai_id: (novo === 'touro' ? d.pai_id : '') as never,
            pai_semen: (novo === 'inseminacao' ? d.pai_semen : '') as never,
        }));
    };
    const mae = opcoes.femeas.find((x) => String(x.id) === String(data.mae_id));
    const pai = opcoes.touros.find((x) => String(x.id) === String(data.pai_id));

    const racaSel = useMemo(() => opcoes.racas.find((r) => String(r.id) === String(data.raca_id)), [data.raca_id, opcoes.racas]);
    const etapaComErro = CAMPOS_ETAPA.findIndex((cs) =>
        cs.some((c) => errors[c as keyof typeof errors] || Object.keys(errors).some((e) => e.startsWith(c + '.'))),
    );

    const podeAvancar = etapa === 0 ? data.brinco && data.sexo : true;
    const salvar = (continuar = false) => {
        transform((d) => {
            const limpo = Object.fromEntries(Object.entries({ ...d, continuar }).map(([k, val]) => [k, val === '' ? null : val]));
            if (!usarIdade) delete limpo.idade_meses;
            else delete limpo.data_nascimento;
            if (!cruzamento) {
                limpo.raca_mae_id = null;
                limpo.raca_pai_id = null;
            }
            return editando ? { ...limpo, _method: 'put' } : limpo;
        });
        post(editando ? route('animais.update', animal!.id) : route('animais.store'), {
            forceFormData: true,
            preserveScroll: true,
            onError: (e) => {
                const i = CAMPOS_ETAPA.findIndex((cs) => cs.some((c) => Object.keys(e).some((k) => k === c || k.startsWith(c + '.'))));
                if (i >= 0) setEtapa(i);
            },
        });
    };

    const etapas = ['Identificação', 'Origem e família', 'Manejo e fotos'];

    return (
        <AppLayout largura="normal">
            <Head title={editando ? `Editar ${animal!.brinco}` : 'Novo animal'} />
            <Cabecalho
                titulo={editando ? `Editar animal ${animal!.brinco}` : 'Novo animal'}
                subtitulo="Só o brinco e o sexo são obrigatórios. O resto você completa quando quiser."
                voltar={editando ? route('animais.show', animal!.id) : route('animais.index')}
            />

            <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
                <form
                    className="cartao p-5 sm:p-7"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (etapa < 2) setEtapa(etapa + 1);
                        else salvar();
                    }}
                >
                    <Etapas etapas={etapas} atual={etapa} onIr={setEtapa} />
                    {etapaComErro >= 0 && etapaComErro !== etapa && (
                        <button
                            type="button"
                            onClick={() => setEtapa(etapaComErro)}
                            className="bg-terra-50 text-terra mb-4 w-full rounded-xl p-3 text-left font-semibold"
                        >
                            Há um erro na etapa “{etapas[etapaComErro]}”. Toque para corrigir.
                        </button>
                    )}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={etapa}
                            initial={{ opacity: 0, x: 24 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -24 }}
                            transition={{ duration: 0.2 }}
                            className="space-y-5"
                        >
                            {etapa === 0 && (
                                <>
                                    <div className="grid gap-5 sm:grid-cols-2">
                                        <Campo
                                            rotulo="Número do brinco"
                                            id="brinco"
                                            obrigatorio
                                            erro={errors.brinco}
                                            dica="O número que vocês usam no manejo"
                                        >
                                            <Input
                                                id="brinco"
                                                autoFocus
                                                inputMode="numeric"
                                                value={data.brinco}
                                                onChange={(e) => setData('brinco', e.target.value as never)}
                                                className="text-xl font-bold"
                                                placeholder="Ex.: 1234"
                                            />
                                        </Campo>
                                        <Campo
                                            rotulo="Brinco CIDASC"
                                            id="brinco_cidasc"
                                            erro={errors.brinco_cidasc}
                                            dica="Opcional. O brinco oficial, como está no SIGEN+"
                                        >
                                            <Input
                                                id="brinco_cidasc"
                                                inputMode="numeric"
                                                value={data.brinco_cidasc}
                                                onChange={(e) => setData('brinco_cidasc', e.target.value as never)}
                                                className="text-xl font-bold"
                                            />
                                        </Campo>
                                        <Campo
                                            rotulo="Brinco da fazenda (tatuagem)"
                                            id="tatuagem"
                                            erro={errors.tatuagem}
                                            dica="Opcional. A tatuagem do animal"
                                        >
                                            <Input
                                                id="tatuagem"
                                                value={data.tatuagem}
                                                onChange={(e) => setData('tatuagem', e.target.value as never)}
                                                className="text-xl font-bold"
                                            />
                                        </Campo>
                                        <Campo rotulo="Nome ou apelido" id="nome" erro={errors.nome} dica="Opcional">
                                            <Input id="nome" value={data.nome} onChange={(e) => setData('nome', e.target.value as never)} />
                                        </Campo>
                                    </div>
                                    <Campo rotulo="Sexo" obrigatorio erro={errors.sexo}>
                                        <Escolha
                                            valor={data.sexo}
                                            onChange={(s) => setData('sexo', s as never)}
                                            opcoes={[
                                                { valor: 'M', rotulo: '♂ Macho' },
                                                { valor: 'F', rotulo: '♀ Fêmea' },
                                            ]}
                                        />
                                    </Campo>
                                    {data.sexo === 'M' && (
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <Interruptor
                                                marcado={!!data.castrado}
                                                onChange={(x) => setData('castrado', x as never)}
                                                rotulo="Castrado"
                                            />
                                            <Interruptor
                                                marcado={!!data.reprodutor}
                                                onChange={(x) => setData('reprodutor', x as never)}
                                                rotulo="Reprodutor (touro)"
                                            />
                                        </div>
                                    )}
                                    <Campo rotulo="Raça" id="raca" erro={errors.raca_id}>
                                        <Selecao
                                            id="raca"
                                            value={cruzamento ? '__cruz' : data.raca_id}
                                            onChange={(e) => {
                                                if (e.target.value === '__cruz') {
                                                    setCruzamento(true);
                                                    setData('raca_id', '' as never);
                                                } else {
                                                    setCruzamento(false);
                                                    setData('raca_id', e.target.value as never);
                                                }
                                            }}
                                        >
                                            <option value="">Não informada</option>
                                            {opcoes.racas.map((r) => (
                                                <option key={r.id} value={r.id}>
                                                    {r.nome}
                                                </option>
                                            ))}
                                            <option value="__cruz">Cruzamento (escolher raças da mãe e do pai)…</option>
                                        </Selecao>
                                    </Campo>
                                    {cruzamento && (
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <Campo rotulo="Raça da mãe" erro={errors.raca_mae_id}>
                                                <Selecao value={data.raca_mae_id} onChange={(e) => setData('raca_mae_id', e.target.value as never)}>
                                                    <option value="">Escolha</option>
                                                    {opcoes.racas
                                                        .filter((r) => !r.is_cruzamento)
                                                        .map((r) => (
                                                            <option key={r.id} value={r.id}>
                                                                {r.nome}
                                                            </option>
                                                        ))}
                                                </Selecao>
                                            </Campo>
                                            <Campo rotulo="Raça do pai" erro={errors.raca_pai_id}>
                                                <Selecao value={data.raca_pai_id} onChange={(e) => setData('raca_pai_id', e.target.value as never)}>
                                                    <option value="">Escolha</option>
                                                    {opcoes.racas
                                                        .filter((r) => !r.is_cruzamento)
                                                        .map((r) => (
                                                            <option key={r.id} value={r.id}>
                                                                {r.nome}
                                                            </option>
                                                        ))}
                                                </Selecao>
                                            </Campo>
                                        </div>
                                    )}
                                    <div>
                                        <div className="mb-2 flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setUsarIdade(false)}
                                                className={`min-h-11 rounded-full px-4 font-semibold ${!usarIdade ? 'bg-mata text-white' : 'bg-muted'}`}
                                            >
                                                Sei a data de nascimento
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setUsarIdade(true)}
                                                className={`min-h-11 rounded-full px-4 font-semibold ${usarIdade ? 'bg-mata text-white' : 'bg-muted'}`}
                                            >
                                                Só sei a idade
                                            </button>
                                        </div>
                                        {usarIdade ? (
                                            <Campo
                                                rotulo="Idade estimada (meses)"
                                                erro={errors.idade_meses}
                                                dica="O sistema calcula a data aproximada."
                                            >
                                                <Input
                                                    type="number"
                                                    inputMode="numeric"
                                                    min={0}
                                                    value={data.idade_meses}
                                                    onChange={(e) => setData('idade_meses', e.target.value)}
                                                />
                                            </Campo>
                                        ) : (
                                            <Campo rotulo="Data de nascimento" erro={errors.data_nascimento}>
                                                <Input
                                                    type="date"
                                                    max={hojeIso()}
                                                    value={data.data_nascimento}
                                                    onChange={(e) => setData('data_nascimento', e.target.value as never)}
                                                />
                                            </Campo>
                                        )}
                                    </div>
                                    <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                                        <Campo rotulo="Pelagem / cor" erro={errors.pelagem}>
                                            <Input
                                                value={data.pelagem}
                                                onChange={(e) => setData('pelagem', e.target.value as never)}
                                                placeholder="Ex.: branca, vermelha, malhada"
                                            />
                                        </Campo>
                                        <Campo rotulo="Cor no 3D">
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="color"
                                                    value={data.cor_hex || racaSel?.cor_pelagem || '#d8d2c4'}
                                                    onChange={(e) => setData('cor_hex', e.target.value as never)}
                                                    className="border-input bg-card h-12 w-16 cursor-pointer rounded-xl border-2 p-1"
                                                    aria-label="Cor do animal no modelo 3D"
                                                />
                                                {data.cor_hex && (
                                                    <Button type="button" variant="ghost" size="sm" onClick={() => setData('cor_hex', '' as never)}>
                                                        Padrão
                                                    </Button>
                                                )}
                                            </div>
                                        </Campo>
                                    </div>
                                </>
                            )}

                            {etapa === 1 && (
                                <>
                                    <Campo rotulo="Origem" erro={errors.origem}>
                                        <Escolha
                                            valor={data.origem}
                                            colunas={1}
                                            onChange={(o) => setData('origem', o as never)}
                                            opcoes={Object.entries(opcoes.origens).map(([k, r]) => ({ valor: k, rotulo: r }))}
                                        />
                                    </Campo>
                                    {data.origem !== 'nascido' && (
                                        <div className="cartao-capim grid gap-4 p-4 sm:grid-cols-2">
                                            <Campo rotulo={data.origem === 'comprado' ? 'Comprado de' : 'Veio de'} erro={errors.origem_contato_id}>
                                                <Selecao
                                                    value={data.origem_contato_id}
                                                    onChange={(e) => setData('origem_contato_id', e.target.value as never)}
                                                >
                                                    <option value="">Não informado</option>
                                                    {opcoes.contatos.map((c) => (
                                                        <option key={c.id} value={c.id}>
                                                            {c.nome}
                                                        </option>
                                                    ))}
                                                </Selecao>
                                            </Campo>
                                            <Campo rotulo="Data de entrada" erro={errors.data_entrada}>
                                                <Input
                                                    type="date"
                                                    max={hojeIso()}
                                                    value={data.data_entrada}
                                                    onChange={(e) => setData('data_entrada', e.target.value as never)}
                                                />
                                            </Campo>
                                            {data.origem === 'comprado' && (
                                                <Campo rotulo="Valor pago (R$)" erro={errors.valor_compra}>
                                                    <Input
                                                        type="number"
                                                        inputMode="decimal"
                                                        step="0.01"
                                                        min={0}
                                                        value={data.valor_compra}
                                                        onChange={(e) => setData('valor_compra', e.target.value as never)}
                                                    />
                                                </Campo>
                                            )}
                                            <Campo rotulo="GTA de entrada" erro={errors.gta_entrada}>
                                                <Input value={data.gta_entrada} onChange={(e) => setData('gta_entrada', e.target.value as never)} />
                                            </Campo>
                                        </div>
                                    )}
                                    <div className="space-y-5">
                                        <Campo
                                            rotulo="Mãe"
                                            id="mae"
                                            erro={errors.mae_id}
                                            dica={mae ? undefined : 'Se for da fazenda, pesquise pelo brinco'}
                                        >
                                            {mae ? (
                                                <AnimalEscolhido animal={mae} onRemover={() => setData('mae_id', '' as never)} />
                                            ) : (
                                                <BuscaAnimal
                                                    id="mae"
                                                    animais={opcoes.femeas}
                                                    onEscolher={(x) => setData('mae_id', x.id as never)}
                                                    vazio="Nenhuma fêmea encontrada"
                                                />
                                            )}
                                        </Campo>
                                        <div className="space-y-3">
                                            <Campo rotulo="Pai" erro={errors.pai_id}>
                                                <Escolha
                                                    valor={tipoPai}
                                                    onChange={mudarTipoPai}
                                                    opcoes={[
                                                        { valor: 'touro', rotulo: 'Touro' },
                                                        { valor: 'inseminacao', rotulo: 'Inseminação' },
                                                    ]}
                                                />
                                            </Campo>
                                            {tipoPai === 'touro' &&
                                                (pai ? (
                                                    <AnimalEscolhido animal={pai} onRemover={() => setData('pai_id', '' as never)} />
                                                ) : opcoes.touros.length ? (
                                                    <BuscaAnimal
                                                        animais={opcoes.touros}
                                                        mostrarTodos
                                                        onEscolher={(x) => setData('pai_id', x.id as never)}
                                                        vazio="Nenhum touro encontrado"
                                                        rotuloAria="Pesquisar touro pelo brinco"
                                                    />
                                                ) : (
                                                    <p className="bg-capim-50 dark:bg-secondary rounded-xl p-3 text-sm">
                                                        Nenhum touro cadastrado. Edite o macho e marque <b>Reprodutor (touro)</b> para ele aparecer
                                                        aqui.
                                                    </p>
                                                ))}
                                            {tipoPai === 'inseminacao' && (
                                                <Campo rotulo="Touro do sêmen" id="pai_semen" erro={errors.pai_semen} dica="Opcional">
                                                    <Input
                                                        id="pai_semen"
                                                        list="semens"
                                                        autoComplete="off"
                                                        value={data.pai_semen}
                                                        onChange={(e) => setData('pai_semen', e.target.value as never)}
                                                    />
                                                    <datalist id="semens">
                                                        {opcoes.semens.map((x) => (
                                                            <option key={x} value={x} />
                                                        ))}
                                                    </datalist>
                                                </Campo>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}

                            {etapa === 2 && (
                                <>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <Campo rotulo="Lote" erro={errors.lote_id}>
                                            <Selecao value={data.lote_id} onChange={(e) => setData('lote_id', e.target.value as never)}>
                                                <option value="">Sem lote</option>
                                                {opcoes.lotes.map((o) => (
                                                    <option key={o.id} value={o.id}>
                                                        {o.nome}
                                                    </option>
                                                ))}
                                            </Selecao>
                                        </Campo>
                                        <Campo rotulo="Pasto / piquete" erro={errors.pasto_id}>
                                            <Selecao value={data.pasto_id} onChange={(e) => setData('pasto_id', e.target.value as never)}>
                                                <option value="">Não informado</option>
                                                {opcoes.pastos.map((o) => (
                                                    <option key={o.id} value={o.id}>
                                                        {o.nome}
                                                    </option>
                                                ))}
                                            </Selecao>
                                        </Campo>
                                        {!editando && (
                                            <Campo rotulo="Peso de entrada (kg)" erro={errors.peso_entrada_kg} dica="Vira a primeira pesagem">
                                                <Input
                                                    type="number"
                                                    inputMode="decimal"
                                                    step="0.1"
                                                    min={1}
                                                    value={data.peso_entrada_kg}
                                                    onChange={(e) => setData('peso_entrada_kg', e.target.value as never)}
                                                />
                                            </Campo>
                                        )}
                                        {editando && (
                                            <Campo rotulo="Situação" erro={errors.status}>
                                                <Selecao value={data.status} onChange={(e) => setData('status', e.target.value as never)}>
                                                    {Object.entries(opcoes.status).map(([k, r]) => (
                                                        <option key={k} value={k}>
                                                            {r}
                                                        </option>
                                                    ))}
                                                </Selecao>
                                            </Campo>
                                        )}
                                    </div>
                                    <Campo rotulo="Fotos" erro={errors.fotos ?? Object.entries(errors).find(([k]) => k.startsWith('fotos.'))?.[1]}>
                                        <div className="grid grid-cols-2 gap-2">
                                            <label className="border-input hover:border-broto bg-capim-50 dark:bg-secondary flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-4 text-center">
                                                <Camera className="text-broto size-8" />
                                                <span className="font-semibold">Tirar foto</span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    capture="environment"
                                                    className="sr-only"
                                                    onChange={async (e) => {
                                                        const novas = await comprimirFotos(e.target.files);
                                                        setData('fotos', [...data.fotos, ...novas]);
                                                        e.target.value = '';
                                                    }}
                                                />
                                            </label>
                                            <label className="border-input hover:border-broto bg-capim-50 dark:bg-secondary flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-4 text-center">
                                                <ImagePlus className="text-broto size-8" />
                                                <span className="font-semibold">Da galeria</span>
                                                <span className="text-muted-foreground text-xs">até 10 fotos</span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    multiple
                                                    className="sr-only"
                                                    onChange={async (e) => {
                                                        const novas = await comprimirFotos(e.target.files);
                                                        setData('fotos', [...data.fotos, ...novas]);
                                                        e.target.value = '';
                                                    }}
                                                />
                                            </label>
                                        </div>
                                        {(data.fotos.length > 0 || (animal?.fotos?.length ?? 0) > 0) && (
                                            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                                                {animal?.fotos?.map((f) => (
                                                    <div key={f.id} className="relative">
                                                        <img src={f.url} alt="" className="aspect-square w-full rounded-xl object-cover" />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                confirm('Remover esta foto?') &&
                                                                router.delete(route('animais.fotos.destroy', f.id), { preserveScroll: true })
                                                            }
                                                            className="bg-terra absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-white"
                                                            aria-label="Remover foto"
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </button>
                                                    </div>
                                                ))}
                                                {data.fotos.map((f, i) => (
                                                    <div key={i} className="relative">
                                                        <img
                                                            src={URL.createObjectURL(f)}
                                                            alt=""
                                                            className="aspect-square w-full rounded-xl object-cover"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setData(
                                                                    'fotos',
                                                                    data.fotos.filter((_, j) => j !== i),
                                                                )
                                                            }
                                                            className="bg-mata absolute top-1 right-1 grid size-9 place-items-center rounded-lg text-white"
                                                            aria-label="Tirar foto da lista"
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </Campo>
                                    <Campo rotulo="Observações" erro={errors.observacoes}>
                                        <AreaTexto value={data.observacoes} onChange={(e) => setData('observacoes', e.target.value as never)} />
                                    </Campo>
                                </>
                            )}
                        </motion.div>
                    </AnimatePresence>

                    <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:justify-between">
                        {etapa > 0 ? (
                            <Button type="button" variant="outline" onClick={() => setEtapa(etapa - 1)}>
                                <ArrowLeft /> Voltar
                            </Button>
                        ) : (
                            <span />
                        )}
                        <div className="flex flex-col gap-3 sm:flex-row">
                            {etapa < 2 && (
                                <Button type="button" variant="ghost" disabled={!podeAvancar || processing} onClick={() => salvar()}>
                                    Salvar agora
                                </Button>
                            )}
                            {etapa === 2 && !editando && (
                                <Button type="button" variant="outline" disabled={processing} onClick={() => salvar(true)}>
                                    Salvar e cadastrar outro
                                </Button>
                            )}
                            {etapa < 2 ? (
                                <Button type="submit" disabled={!podeAvancar}>
                                    Próximo <ArrowRight />
                                </Button>
                            ) : (
                                <Button type="submit" size="lg" disabled={processing}>
                                    <Check /> Salvar animal
                                </Button>
                            )}
                        </div>
                    </div>
                </form>

                <aside className="hidden lg:block">
                    <div className="cartao sticky top-24 overflow-hidden">
                        <Bovino3D
                            raca={racaSel?.slug ?? null}
                            cor={data.cor_hex || undefined}
                            sexo={(data.sexo || undefined) as 'M' | 'F' | undefined}
                            className="from-capim-50 to-card dark:from-secondary h-72 bg-gradient-to-b"
                        />
                        <div className="p-5">
                            <div className="text-muted-foreground text-sm font-semibold">Pré-visualização</div>
                            <div className="text-2xl font-extrabold">{data.brinco || 'Brinco'}</div>
                            <div className="text-muted-foreground">
                                {[data.nome, racaSel?.nome, data.sexo === 'M' ? 'Macho' : data.sexo === 'F' ? 'Fêmea' : null]
                                    .filter(Boolean)
                                    .join(' · ') || 'Preencha os dados'}
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </AppLayout>
    );
}
