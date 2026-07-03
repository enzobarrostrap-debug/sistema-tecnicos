-- ============================================
-- Migração 007: Receita Operadora para Infraestrutura
-- ============================================

ALTER TABLE itens_tipos_os_infra ADD COLUMN IF NOT EXISTS valor_base_operadora NUMERIC(10,2) DEFAULT 0;
COMMENT ON COLUMN itens_tipos_os_infra.valor_base_operadora IS 'Receita que a Operadora paga para a Empreiteira por esse item de infra.';
