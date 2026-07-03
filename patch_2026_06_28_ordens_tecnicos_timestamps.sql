-- Adiciona colunas criado_em e atualizado_em à tabela ordens_tecnicos
ALTER TABLE ordens_tecnicos ADD COLUMN IF NOT EXISTS criado_em TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE ordens_tecnicos ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMPTZ DEFAULT NOW();
