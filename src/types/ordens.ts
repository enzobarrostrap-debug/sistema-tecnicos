export type OrigemOrdem = 'WHATSAPP' | 'MANUAL';
export type StatusOrdem = 'RECEBIDA' | 'AGUARDANDO_CLASSIFICACAO' | 'VALIDADA' | 'CALCULADA' | 'FECHADA' | 'CANCELADA';
export type OrigemValor = 'TABELA_PADRAO' | 'EXCECAO_TECNICO';

export interface OrdemTecnico {
  id: string;
  ordem_servico_id: string;
  tecnico_id: string;
  percentual_divisao: number;
  valor_final: number;
  tecnico?: import('./tecnicos').Tecnico;
}

export interface OrdemServico {
  id: string;
  tecnico_id?: string;
  numero_os: string;
  data_execucao: string;
  origem: OrigemOrdem;
  status: StatusOrdem;
  categoria?: 'GERAL' | 'INFRA';
  print_os_url?: string;
  print_os_storage_path?: string;
  mensagem_origem_id?: string;
  observacoes?: string;
  valor_total_calculado?: number;
  valor_receita_operadora?: number;
  eh_colaborativo?: boolean;
  // Dados do cliente extraídos por OCR
  codigo_cliente?: string;
  nome_cliente?: string;
  endereco_cliente?: string;
  telefone_cliente?: string;
  dados_ocr_json?: Record<string, string>;
  criado_em: string;
  atualizado_em: string;
  tecnico?: import('./tecnicos').Tecnico;
  tecnicos?: OrdemTecnico[];
  itens?: ItemOrdem[];
  historico?: HistoricoOrdem[];
}

export interface OrdemServicoCreateInput {
  tecnico_id?: string;
  numero_os: string;
  data_execucao: string;
  origem: OrigemOrdem;
  status?: StatusOrdem;
  categoria?: 'GERAL' | 'INFRA';
  print_os_url?: string;
  print_os_storage_path?: string;
  mensagem_origem_id?: string;
  observacoes?: string;
  eh_colaborativo?: boolean;
}

export interface OrdemServicoUpdateInput {
  tecnico_id?: string;
  numero_os?: string;
  data_execucao?: string;
  status?: StatusOrdem;
  categoria?: 'GERAL' | 'INFRA';
  print_os_url?: string;
  print_os_storage_path?: string;
  observacoes?: string;
  valor_total_calculado?: number;
  valor_receita_operadora?: number;
  eh_colaborativo?: boolean;
  codigo_cliente?: string;
  nome_cliente?: string;
  endereco_cliente?: string;
  telefone_cliente?: string;
}

export interface ItemOrdem {
  id: string;
  ordem_servico_id: string;
  servico_id: string;
  quantidade: number;
  valor_unitario_aplicado: number;
  origem_valor: OrigemValor;
  observacoes?: string;
  servico?: import('./servicos').Servico;
}

export interface ItemOrdemCreateInput {
  ordem_servico_id: string;
  servico_id: string;
  quantidade: number;
  valor_unitario_aplicado: number;
  origem_valor: OrigemValor;
  observacoes?: string;
}

export interface HistoricoOrdem {
  id: string;
  ordem_servico_id: string;
  evento: string;
  descricao: string;
  payload_json?: string;
  criado_em: string;
}

export interface HistoricoOrdemCreateInput {
  ordem_servico_id: string;
  evento: string;
  descricao: string;
  payload_json?: string;
}
