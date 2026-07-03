export type TipoVinculo = 'CLT' | 'TERCEIRO' | 'COMISSIONADO';

export interface Tecnico {
  id: string;
  nome: string;
  telefone_whatsapp: string;
  tipo_vinculo: TipoVinculo;
  ativo: boolean;
  chave_pix?: string;
  observacoes?: string;
  criado_em?: string;
  atualizado_em?: string;
}

export interface TecnicoCreateInput {
  nome: string;
  telefone_whatsapp: string;
  tipo_vinculo: TipoVinculo;
  ativo?: boolean;
  chave_pix?: string;
  observacoes?: string;
}

export interface TecnicoUpdateInput {
  nome?: string;
  telefone_whatsapp?: string;
  tipo_vinculo?: TipoVinculo;
  ativo?: boolean;
  chave_pix?: string;
  observacoes?: string;
}
