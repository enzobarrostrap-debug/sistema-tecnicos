export interface Servico {
  id: string;
  nome_servico: string;
  codigo_servico?: string;
  valor_base_operadora: number;
  valor_clt: number;
  valor_terceiro: number;
  valor_comissionado?: number;
  ativo: boolean;
  categoria?: string;
  observacoes?: string;
  criado_em?: string;
  atualizado_em?: string;
}

export interface ServicoCreateInput {
  nome_servico: string;
  codigo_servico?: string;
  valor_base_operadora: number;
  valor_clt: number;
  valor_terceiro: number;
  valor_comissionado?: number;
  ativo?: boolean;
  categoria?: string;
  observacoes?: string;
}

export interface ServicoUpdateInput {
  nome_servico?: string;
  codigo_servico?: string;
  valor_base_operadora?: number;
  valor_clt?: number;
  valor_terceiro?: number;
  valor_comissionado?: number;
  ativo?: boolean;
  categoria?: string;
  observacoes?: string;
}

export interface ExcecaoTecnico {
  id: string;
  tecnico_id: string;
  servico_id: string;
  valor_excecao_clt?: number;
  valor_excecao_terceiro?: number;
  motivo: string;
  ativo: boolean;
  criado_em?: string;
  atualizado_em?: string;
}

export interface ExcecaoTecnicoCreateInput {
  tecnico_id: string;
  servico_id: string;
  valor_excecao_clt?: number;
  valor_excecao_terceiro?: number;
  motivo: string;
  ativo?: boolean;
}

export interface ExcecaoTecnicoUpdateInput {
  valor_excecao_clt?: number;
  valor_excecao_terceiro?: number;
  motivo?: string;
  ativo?: boolean;
}
