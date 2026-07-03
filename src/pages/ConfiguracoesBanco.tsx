import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast';
import { testSupabaseConnection, getDatabaseConfig, setDatabaseProvider, isSupabaseConfigured, getSupabaseConfig } from '../lib/databaseProvider';
import { migrateToSupabase, MigrationProgress } from '../services/dataMigrationService';
import { Database, Server, CheckCircle, Save, ArrowLeft, Copy, Check, Upload, Loader2 } from 'lucide-react';

const SQL_CRIAR_TABELAS = `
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
  tecnico_id UUID NOT NULL REFERENCES tecnicos(id),
  numero_os TEXT NOT NULL,
  data_execucao DATE NOT NULL,
  origem TEXT NOT NULL CHECK (origem IN ('WHATSAPP', 'MANUAL')),
  status TEXT NOT NULL DEFAULT 'RECEBIDA',
  print_os_url TEXT,
  print_os_storage_path TEXT,
  mensagem_origem_id TEXT,
  observacoes TEXT,
  valor_total_calculado NUMERIC(10,2) DEFAULT 0,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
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
  status TEXT NOT NULL DEFAULT 'ABERTA',
  ultimo_payload_recebido JSONB,
  criada_em TIMESTAMPTZ DEFAULT NOW(),
  atualizada_em TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_ordens_tecnico ON ordens_servico(tecnico_id);
CREATE INDEX IF NOT EXISTS idx_ordens_status ON ordens_servico(status);
CREATE INDEX IF NOT EXISTS idx_ordens_data ON ordens_servico(data_execucao);
CREATE INDEX IF NOT EXISTS idx_itens_ordem ON itens_ordem(ordem_servico_id);
CREATE INDEX IF NOT EXISTS idx_historico_ordem ON historico_ordem(ordem_servico_id);
CREATE INDEX IF NOT EXISTS idx_excecoes_tecnico ON excecoes_tecnicos(tecnico_id);
`;

export function ConfiguracoesBanco() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [testing, setTesting] = useState(false);
  const [config, setConfig] = useState(getDatabaseConfig());
  const [supabaseConfig, setSupabaseConfig] = useState(getSupabaseConfig());
  const [envVars, setEnvVars] = useState({
    url: supabaseConfig.url,
    key: supabaseConfig.key,
  });
  const [copied, setCopied] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState<MigrationProgress | null>(null);
  const [migrationResult, setMigrationResult] = useState<{ success: boolean; message: string; detalhes: Record<string, number> } | null>(null);

  useEffect(() => {
    if (isSupabaseConfigured()) {
      setSupabaseConfig(getSupabaseConfig());
    }
  }, []);

  const handleCopySQL = () => {
    navigator.clipboard.writeText(SQL_CRIAR_TABELAS);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    addToast('success', 'SQL copiado!');
  };

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const result = await testSupabaseConnection();
      if (result.success) {
        addToast('success', result.message);
        setConfig(getDatabaseConfig());
      } else {
        addToast('error', result.message);
      }
    } catch {
      addToast('error', 'Erro ao testar conexão');
    } finally {
      setTesting(false);
    }
  };

  const handleSaveEnvVars = () => {
    const url = envVars.url.trim();
    const key = envVars.key.trim();
    if (!url || !key) {
      addToast('error', 'Preencha URL e Anon Key');
      return;
    }
    localStorage.setItem('VITE_SUPABASE_URL', url);
    localStorage.setItem('VITE_SUPABASE_ANON_KEY', key);
    setSupabaseConfig({ url, key });
    setEnvVars({ url, key });
    addToast('success', 'Credenciais salvas. Conecte abaixo.');
  };

  const handleMigrate = async () => {
    if (!confirm('Isso irá migrar TODOS os dados do localStorage para o Supabase. As tabelas já devem existir no Supabase. Continuar?')) return;

    setMigrating(true);
    setMigrationProgress(null);
    setMigrationResult(null);

    const result = await migrateToSupabase((progress) => {
      setMigrationProgress(progress);
    });

    setMigrationResult(result);
    setMigrating(false);

    if (result.success) {
      addToast('success', result.message);
      setDatabaseProvider('supabase');
      setConfig(getDatabaseConfig());
    } else {
      addToast('error', result.message);
    }
  };

  const handleUseLocal = () => {
    setDatabaseProvider('local');
    setConfig(getDatabaseConfig());
    addToast('info', 'Usando banco de dados local');
  };

  const handleUseSupabase = async () => {
    setTesting(true);
    const result = await testSupabaseConnection();
    if (result.success) {
      setConfig(getDatabaseConfig());
      addToast('success', 'Agora usando Supabase!');
    } else {
      addToast('error', result.message);
    }
    setTesting(false);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/')}
          className="p-2 hover:bg-[var(--social-bg)] rounded transition-all duration-200"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-medium text-[var(--text-h)]">
            Configurações do Banco de Dados
          </h1>
          <p className="text-[var(--text)] text-sm">
            Configure onde os dados serão armazenados
          </p>
        </div>
      </div>

      <div className="p-6 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <div className="flex items-center gap-3 mb-4">
          <Database size={24} className="text-[var(--accent)]" />
          <h2 className="font-medium text-lg">Provedor Atual</h2>
        </div>

        <div className="flex items-center gap-3 p-4 rounded-lg bg-[var(--code-bg)]">
          {config.provider === 'supabase' ? (
            <>
              <CheckCircle size={20} className="text-green-500" />
              <span className="font-medium">Supabase</span>
            </>
          ) : (
            <>
              <Database size={20} className="text-blue-500" />
              <span className="font-medium">Local (localStorage)</span>
            </>
          )}
        </div>
      </div>

      <div className="p-6 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <div className="flex items-center gap-3 mb-4">
          <Server size={24} className="text-[var(--accent)]" />
          <h2 className="font-medium text-lg">Configurações Supabase</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Supabase URL</label>
            <input
              type="url"
              value={envVars.url || supabaseConfig.url}
              onChange={(e) => setEnvVars({ ...envVars, url: e.target.value })}
              placeholder="https://xxxxx.supabase.co"
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Anon Key</label>
            <input
              type="password"
              value={envVars.key || supabaseConfig.key}
              onChange={(e) => setEnvVars({ ...envVars, key: e.target.value })}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleSaveEnvVars}
              className="flex items-center gap-2 px-4 py-2 border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
            >
              <Save size={16} />
              Salvar Variáveis
            </button>

            <button
              onClick={handleTestConnection}
              disabled={testing || !supabaseConfig.url}
              className="flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200 disabled:opacity-50"
            >
              {testing ? 'Testando...' : 'Testar Conexão'}
            </button>
          </div>
        </div>
      </div>

      <div className="p-6 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <h2 className="font-medium text-lg mb-4">Alternar Banco de Dados</h2>

        <div className="flex gap-4">
          <button
            onClick={handleUseLocal}
            disabled={config.provider === 'local'}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded border transition-all duration-200 ${
              config.provider === 'local'
                ? 'border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--accent)]'
                : 'border-[var(--border)] hover:bg-[var(--social-bg)]'
            }`}
          >
            <Database size={18} />
            Usar Local
          </button>

          <button
            onClick={handleUseSupabase}
            disabled={config.provider === 'supabase' || testing}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded border transition-all duration-200 ${
              config.provider === 'supabase'
                ? 'border-green-500 bg-green-50 text-green-700'
                : 'border-[var(--border)] hover:bg-[var(--social-bg)]'
            } disabled:opacity-50`}
          >
            <Server size={18} />
            Usar Supabase
          </button>
        </div>
      </div>

      <div className="p-6 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <div className="flex items-center gap-3 mb-4">
          <Upload size={24} className="text-[var(--accent)]" />
          <h2 className="font-medium text-lg">Migrar Dados para Supabase</h2>
        </div>
        <p className="text-sm text-[var(--text)] mb-4">
          Transfira todos os dados do armazenamento local (localStorage) para o Supabase.
          As tabelas devem existir no Supabase antes da migração.
        </p>

        {migrationProgress && (
          <div className="mb-4 p-3 bg-[var(--code-bg)] rounded">
            <p className="text-sm font-medium mb-2">{migrationProgress.etapa}</p>
            <div className="w-full bg-[var(--border)] rounded-full h-2">
              <div
                className="bg-[var(--accent)] h-2 rounded-full transition-all duration-300"
                style={{ width: `${migrationProgress.total > 0 ? (migrationProgress.atual / migrationProgress.total) * 100 : 0}%` }}
              />
            </div>
            <p className="text-xs text-[var(--text)] mt-1">{migrationProgress.atual} de {migrationProgress.total}</p>
          </div>
        )}

        {migrationResult && (
          <div className={`mb-4 p-3 rounded ${migrationResult.success ? 'bg-green-50 dark:bg-green-900/20 border border-green-200' : 'bg-red-50 dark:bg-red-900/20 border border-red-200'}`}>
            <p className={`text-sm font-medium ${migrationResult.success ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
              {migrationResult.success ? 'Sucesso!' : 'Erro:'} {migrationResult.message}
            </p>
            {migrationResult.success && (
              <div className="mt-2 text-xs text-[var(--text)] space-y-1">
                {Object.entries(migrationResult.detalhes).filter(([, v]) => v > 0).map(([tabela, qtd]) => (
                  <p key={tabela}>{tabela}: {qtd} registros</p>
                ))}
              </div>
            )}
          </div>
        )}

        <button
          onClick={handleMigrate}
          disabled={migrating || !isSupabaseConfigured()}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded hover:opacity-90 transition-all duration-200 disabled:opacity-50"
        >
          {migrating ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {migrating ? 'Migrando...' : 'Iniciar Migração'}
        </button>
      </div>

      <div className="p-6 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-medium text-lg">Criar Tabelas no Supabase</h2>
          <button
            onClick={handleCopySQL}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
          >
            {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
            {copied ? 'Copiado!' : 'Copiar SQL'}
          </button>
        </div>
        
        <div className="space-y-3">
          <p className="text-sm text-[var(--text)]">
            Antes de usar o Supabase, você precisa criar as tabelas. Siga os passos:
          </p>
          
          <ol className="list-decimal list-inside text-sm text-[var(--text)] space-y-2">
            <li>Acesse seu painel Supabase</li>
            <li>Vá em <strong>SQL Editor</strong></li>
            <li>Cole o código SQL abaixo e clique em <strong>Run</strong></li>
            <li>Volte aqui e configure as credenciais</li>
          </ol>

          <details className="mt-4">
            <summary className="cursor-pointer text-[var(--accent)] font-medium">
              Ver código SQL
            </summary>
            <pre className="mt-2 p-4 bg-[var(--code-bg)] rounded text-xs overflow-auto max-h-96">
              {SQL_CRIAR_TABELAS}
            </pre>
          </details>
        </div>
      </div>

      <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
        <h3 className="font-medium text-yellow-800 dark:text-yellow-300 mb-2">
          Como obter as credenciais:
        </h3>
        <ol className="list-decimal list-inside text-sm text-yellow-700 dark:text-yellow-400 space-y-1">
          <li>Acesse seu painel Supabase</li>
          <li>Vá em Settings → API</li>
          <li>Copie a URL do projeto</li>
          <li>Copie a "anon public" key</li>
          <li>Cole as credenciais nos campos acima</li>
        </ol>
      </div>
    </div>
  );
}
