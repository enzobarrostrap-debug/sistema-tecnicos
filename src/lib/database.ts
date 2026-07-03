export const createTablesSQL = `
-- Tabela de Técnicos
CREATE TABLE IF NOT EXISTS tecnicos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  telefone_whatsapp TEXT NOT NULL UNIQUE,
  tipo_vinculo TEXT NOT NULL CHECK (tipo_vinculo IN ('CLT', 'TERCEIRO', 'COMISSIONADO')),
  ativo BOOLEAN DEFAULT true,
  observacoes TEXT,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Serviços
CREATE TABLE IF NOT EXISTS servicos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_servico TEXT NOT NULL,
  codigo_servico TEXT,
  valor_clt NUMERIC(10,2) NOT NULL,
  valor_terceiro NUMERIC(10,2) NOT NULL,
  ativo BOOLEAN DEFAULT true,
  categoria TEXT,
  observacoes TEXT,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Exceções por Técnico
CREATE TABLE IF NOT EXISTS excecoes_tecnicos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tecnico_id UUID NOT NULL REFERENCES tecnicos(id) ON DELETE CASCADE,
  servico_id UUID NOT NULL REFERENCES servicos(id) ON DELETE CASCADE,
  valor_excecao_clt NUMERIC(10,2),
  valor_excecao_terceiro NUMERIC(10,2),
  motivo TEXT NOT NULL,
  ativo BOOLEAN DEFAULT true,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tecnico_id, servico_id)
);

-- Tabela de Ordens de Serviço
CREATE TABLE IF NOT EXISTS ordens_servico (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tecnico_id UUID REFERENCES tecnicos(id),
  numero_os TEXT NOT NULL,
  data_execucao DATE NOT NULL,
  origem TEXT NOT NULL CHECK (origem IN ('WHATSAPP', 'MANUAL')),
  status TEXT NOT NULL DEFAULT 'RECEBIDA' CHECK (status IN ('RECEBIDA', 'AGUARDANDO_CLASSIFICACAO', 'VALIDADA', 'CALCULADA', 'FECHADA', 'CANCELADA')),
  print_os_url TEXT,
  print_os_storage_path TEXT,
  mensagem_origem_id TEXT,
  observacoes TEXT,
  valor_total_calculado NUMERIC(10,2) DEFAULT 0,
  eh_colaborativo BOOLEAN DEFAULT false,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Técnicos por Ordem (para ordens colaborativas)
CREATE TABLE IF NOT EXISTS ordens_tecnicos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ordem_servico_id UUID NOT NULL REFERENCES ordens_servico(id) ON DELETE CASCADE,
  tecnico_id UUID NOT NULL REFERENCES tecnicos(id),
  percentual_divisao NUMERIC(5,2) DEFAULT 50.00,
  valor_final NUMERIC(10,2) DEFAULT 0,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(ordem_servico_id, tecnico_id)
);

-- Tabela de Itens da Ordem
CREATE TABLE IF NOT EXISTS itens_ordem (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ordem_servico_id UUID NOT NULL REFERENCES ordens_servico(id) ON DELETE CASCADE,
  servico_id UUID NOT NULL REFERENCES servicos(id),
  quantidade INTEGER NOT NULL DEFAULT 1,
  valor_unitario_aplicado NUMERIC(10,2) NOT NULL,
  origem_valor TEXT NOT NULL CHECK (origem_valor IN ('TABELA_PADRAO', 'EXCECAO_TECNICO')),
  observacoes TEXT
);

-- Tabela de Histórico da Ordem
CREATE TABLE IF NOT EXISTS historico_ordem (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ordem_servico_id UUID NOT NULL REFERENCES ordens_servico(id) ON DELETE CASCADE,
  evento TEXT NOT NULL,
  descricao TEXT NOT NULL,
  payload_json JSONB,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Sessões do Fluxo WhatsApp
CREATE TABLE IF NOT EXISTS sessoes_fluxo_whatsapp (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tecnico_id UUID NOT NULL REFERENCES tecnicos(id),
  telefone TEXT NOT NULL,
  ordem_servico_id UUID REFERENCES ordens_servico(id) ON DELETE SET NULL,
  etapa_atual TEXT NOT NULL DEFAULT 'AGUARDANDO_IMAGEM',
  status TEXT NOT NULL DEFAULT 'ABERTA' CHECK (status IN ('ABERTA', 'CONCLUIDA', 'EXPIRADA', 'CANCELADA')),
  ultimo_payload_recebido JSONB,
  criada_em TIMESTAMPTZ DEFAULT NOW(),
  atualizada_em TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_ordens_tecnico ON ordens_servico(tecnico_id);
CREATE INDEX IF NOT EXISTS idx_ordens_status ON ordens_servico(status);
CREATE INDEX IF NOT EXISTS idx_ordens_data ON ordens_servico(data_execucao);
CREATE INDEX IF NOT EXISTS idx_itens_ordem ON itens_ordem(ordem_servico_id);
CREATE INDEX IF NOT EXISTS idx_historico_ordem ON historico_ordem(ordem_servico_id);
CREATE INDEX IF NOT EXISTS idx_excecoes_tecnico ON excecoes_tecnicos(tecnico_id);
CREATE INDEX IF NOT EXISTS idx_sessoes_telefone ON sessoes_fluxo_whatsapp(telefone, status);
CREATE INDEX IF NOT EXISTS idx_ordens_tecnicos_ordem ON ordens_tecnicos(ordem_servico_id);
CREATE INDEX IF NOT EXISTS idx_ordens_tecnicos_tecnico ON ordens_tecnicos(tecnico_id);

-- Habilitar Row Level Security
ALTER TABLE tecnicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE servicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE excecoes_tecnicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ordens_servico ENABLE ROW LEVEL SECURITY;
ALTER TABLE itens_ordem ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_ordem ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessoes_fluxo_whatsapp ENABLE ROW LEVEL SECURITY;

-- Políticas RLS (allow all for demo - adjust for production)
CREATE POLICY "Allow all access to tecnicos" ON tecnicos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to servicos" ON servicos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to excecoes_tecnicos" ON excecoes_tecnicos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to ordens_servico" ON ordens_servico FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to itens_ordem" ON itens_ordem FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to historico_ordem" ON historico_ordem FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to sessoes_fluxo_whatsapp" ON sessoes_fluxo_whatsapp FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to ordens_tecnicos" ON ordens_tecnicos FOR ALL USING (true) WITH CHECK (true);
`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const checkDatabaseConnection = async (supabaseClient: any) => {
  try {
    const { error } = await supabaseClient.from('tecnicos').select('id').limit(1);
    
    if (error && error.message.includes('table') && error.message.includes('not found')) {
      return { connected: false, error: 'Tabelas não existem. Execute o SQL no Supabase.' };
    }
    
    return { connected: !error, error: error?.message };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    return { connected: false, error: message };
  }
};
