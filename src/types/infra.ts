export interface TipoOsInfra {
  id: string;
  nome: string;
  descricao?: string;
  ativo: boolean;
  ordem: number;
  criado_em: string;
  atualizado_em: string;
  itens?: ItemTipoOsInfra[];
}

export type TipoCobrancaInfra = 'POR_UNIDADE' | 'FIXO';

export interface ItemTipoOsInfra {
  id: string;
  tipo_os_id: string;
  nome: string;
  unidade: string;
  tipo_cobranca: TipoCobrancaInfra;
  valor_padrao_clt: number;
  valor_padrao_terceiro: number;
  valor_padrao_comissionado?: number;
  valor_base_operadora: number;
  obrigatorio: boolean;
  ordem: number;
  criado_em: string;
}

export interface ExcecaoTecnicoInfra {
  id: string;
  tecnico_id: string;
  item_infra_id: string;
  valor_excecao_clt: number;
  valor_excecao_terceiro: number;
  ativo: boolean;
  criado_em: string;
}

export interface ItemOsInfra {
  id: string;
  ordem_servico_id: string;
  tipo_os_id: string;
  item_id: string;
  quantidade: number;
  valor_unitario_aplicado: number;
  valor_total: number;
  origem_valor: string;
  observacoes?: string;
  criado_em: string;
  tipo_os?: TipoOsInfra;
  item_infra?: ItemTipoOsInfra;
}
