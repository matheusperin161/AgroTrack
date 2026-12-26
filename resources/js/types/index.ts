import { LucideIcon } from 'lucide-react';

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}

export interface Auth {
    user: User;
    perfil: 'proprietario' | 'gerente' | 'operador' | 'veterinario' | null;
    pode_gerenciar: boolean;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface Propriedade {
    id: number;
    nome: string;
    cotacao_arroba: string | null;
    meta_peso_abate_kg: string;
    rendimento_carcaca_padrao: string;
    codigo_estabelecimento: string | null;
}

export interface SharedData {
    name: string;
    auth: Auth;
    propriedade: Propriedade | null;
    propriedades: { id: number; nome: string }[];
    contadores: { alertas: number; pendencias_atrasadas: number } | null;
    flash: { sucesso?: string | null; erro?: string | null; desfazer?: { url: string; texto: string } | null };
    errors: Record<string, string>;
    [key: string]: unknown;
}

/** Resultado de simplePaginate(): busca a página + 1 registro, sem COUNT. */
export interface Paginado<T> {
    data: T[];
    current_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    from: number | null;
    to: number | null;
}

export interface AnimalLista {
    id: number;
    brinco: string;
    brinco_cidasc: string | null;
    tatuagem: string | null;
    nome: string | null;
    sexo: 'M' | 'F';
    categoria: string | null;
    categoria_rotulo: string | null;
    idade_meses: number | null;
    raca: string | null;
    raca_slug: string | null;
    lote: string | null;
    lote_id: number | null;
    pasto: string | null;
    pasto_id: number | null;
    status: string;
    status_rotulo: string;
    peso_atual: number | null;
    arrobas: number | null;
    ultima_pesagem: string | null;
}

export interface Raca {
    id: number;
    nome: string;
    slug: string;
    origem: string | null;
    aptidao: string | null;
    porte: string | null;
    grupo: string | null;
    peso_macho_kg: number | null;
    peso_femea_kg: number | null;
    caracteristicas: string | null;
    clima: string | null;
    foto: string | null;
    modelo_url: string | null;
    cor_pelagem: string;
    cor_secundaria: string | null;
    padrao_pelagem: 'solida' | 'cara_branca' | 'malhada' | 'pintada';
    tem_cupim: boolean;
    tem_chifres: boolean;
    escala_porte: number;
    is_cruzamento: boolean;
    propriedade_id: number | null;
    animais_count?: number;
    raca_mae?: { id: number; nome: string; slug: string } | null;
    raca_pai?: { id: number; nome: string; slug: string } | null;
}

export type Opcao = { id: number; nome: string };
