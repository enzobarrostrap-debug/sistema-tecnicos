-- ============================================
-- MIGRATIONS - Sistema Técnicos Campo
-- Execute estas migrações no Supabase SQL Editor
-- ============================================

-- ============================================
-- Migração 001: Adicionar tipo COMISSIONADO
-- ============================================

-- Atualizar constraint na tabela tecnicos
ALTER TABLE tecnicos DROP CONSTRAINT IF EXISTS tecnicos_tipo_vinculo_check;
ALTER TABLE tecnicos ADD CONSTRAINT tecnicos_tipo_vinculo_check 
  CHECK (tipo_vinculo IN ('CLT', 'TERCEIRO', 'COMISSIONADO'));

-- ============================================
-- Migração 002: Suporte a Ordens Colaborativas (múltiplos técnicos)
-- ============================================

-- Tornar tecnico_id opcional na tabela ordens_servico
ALTER TABLE ordens_servico ALTER COLUMN tecnico_id DROP NOT NULL;

-- Adicionar campo para identificar ordem colaborativa
ALTER TABLE ordens_servico ADD COLUMN IF NOT EXISTS eh_colaborativo BOOLEAN DEFAULT false;

-- Criar tabela de técnicos por ordem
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

-- Índices
CREATE INDEX IF NOT EXISTS idx_ordens_tecnicos_ordem ON ordens_tecnicos(ordem_servico_id);
CREATE INDEX IF NOT EXISTS idx_ordens_tecnicos_tecnico ON ordens_tecnicos(tecnico_id);

-- Habilitar RLS
ALTER TABLE ordens_tecnicos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to ordens_tecnicos" ON ordens_tecnicos;
CREATE POLICY "Allow all access to ordens_tecnicos" ON ordens_tecnicos FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- VIEWs Úteis
-- ============================================

-- View para produção por tipo de vínculo
CREATE OR REPLACE VIEW view_producao_por_tipo_vinculo AS
SELECT 
  t.tipo_vinculo,
  COUNT(o.id) as total_ordens,
  SUM(o.valor_total_calculado) as valor_total
FROM ordens_servico o
JOIN tecnicos t ON o.tecnico_id = t.id
WHERE o.status IN ('FECHADA', 'CALCULADA')
GROUP BY t.tipo_vinculo;

-- View para resumo de produção por técnico
CREATE OR REPLACE VIEW view_producao_tecnicos AS
SELECT 
  t.id as tecnico_id,
  t.nome as tecnico_nome,
  t.tipo_vinculo,
  COUNT(o.id) as quantidade_ordens,
  COALESCE(SUM(o.valor_total_calculado), 0) as valor_total,
  MIN(o.data_execucao) as primeira_os,
  MAX(o.data_execucao) as ultima_os
FROM tecnicos t
LEFT JOIN ordens_servico o ON t.id = o.tecnico_id 
  AND o.status IN ('FECHADA', 'CALCULADA')
WHERE t.ativo = true
GROUP BY t.id, t.nome, t.tipo_vinculo
ORDER BY valor_total DESC;

-- ============================================
-- Função para calcular valor comissão
-- ============================================

CREATE OR REPLACE FUNCTION calcular_valor_comissionado(
  p_valor_clt NUMERIC,
  p_percentual NUMERIC DEFAULT 70.00
) RETURNS NUMERIC AS $$
BEGIN
  RETURN p_valor_clt * (p_percentual / 100);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- Migração 003: Campo específico para Comissionados no Serviço
-- ============================================

-- Remover a trava matemática e permitir precisão única.
ALTER TABLE servicos ADD COLUMN IF NOT EXISTS valor_comissionado NUMERIC(10,2) DEFAULT NULL;
COMMENT ON COLUMN servicos.valor_comissionado IS 'Se NULL, o backend calculará 70% do CLT para manter integridade com dados antigos.';

-- ============================================
-- Migração 004: Chave PIX para Fechamento de Folha
-- ============================================

ALTER TABLE tecnicos ADD COLUMN IF NOT EXISTS chave_pix VARCHAR(255) DEFAULT '';
COMMENT ON COLUMN tecnicos.chave_pix IS 'Chave PIX do Técnico para o Módulo de Fechamento de Pagamentos';

-- ============================================
-- Migração 005: Motor de Lucratividade
-- ============================================

ALTER TABLE servicos ADD COLUMN IF NOT EXISTS valor_base_operadora NUMERIC(10,2) DEFAULT 0;
COMMENT ON COLUMN servicos.valor_base_operadora IS 'Receita que a Operadora paga para a Empreiteira por esse serviço.';

ALTER TABLE ordens_servico ADD COLUMN IF NOT EXISTS valor_receita_operadora NUMERIC(10,2) DEFAULT 0;
COMMENT ON COLUMN ordens_servico.valor_receita_operadora IS 'Receita blindada na hora do fechamento da OS (Protege contra mudanças no cfg).';

-- ============================================
-- Migração 006: Suporte a Comissionados na Infra
-- ============================================

ALTER TABLE itens_tipos_os_infra ADD COLUMN IF NOT EXISTS valor_padrao_comissionado NUMERIC(10,2) DEFAULT NULL;
COMMENT ON COLUMN itens_tipos_os_infra.valor_padrao_comissionado IS 'Se NULL, o backend calculará 70% do CLT para manter integridade.';

-- ============================================
-- Verificar migrações aplicadas
-- ============================================

SELECT conname as constraint_name, pg_get_constraintdef(oid) as definition
FROM pg_constraint 
WHERE conname = 'tecnicos_tipo_vinculo_check';
