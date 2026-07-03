import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast';
import { evolutionApi } from '../integrations/whatsapp/evolutionApi';
import {
  MessageCircle,
  Save,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Wifi,
  WifiOff,
  Key,
  Terminal,
} from 'lucide-react';

const getEnvVar = (key: string): string =>
  localStorage.getItem(key) || (import.meta.env[key] as string) || '';

const setEnvVar = (key: string, value: string): void => {
  localStorage.setItem(key, value);
};

const getWebhookUrl = (): string => {
  const supabaseUrl = getEnvVar('VITE_SUPABASE_URL');
  if (!supabaseUrl) return '⚠️ Configure o Supabase primeiro (Configurações → Banco de Dados)';
  return `${supabaseUrl}/functions/v1/evolution-webhook`;
};

export function ConfiguracoesWhatsApp() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [config, setConfig] = useState({
    url: getEnvVar('EVOLUTION_API_URL'),
    apiKey: getEnvVar('EVOLUTION_API_KEY'),
    instance: getEnvVar('EVOLUTION_INSTANCE_NAME'),
  });

  const [webhookUrl, setWebhookUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [instanceStatus, setInstanceStatus] = useState<'open' | 'close' | 'error' | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setWebhookUrl(getWebhookUrl());
  }, []);

  const handleSave = () => {
    if (!config.url || !config.apiKey || !config.instance) {
      addToast('error', 'Preencha todos os campos antes de salvar.');
      return;
    }
    evolutionApi.setConfig(config.url, config.apiKey, config.instance);
    setEnvVar('EVOLUTION_API_URL', config.url);
    setEnvVar('EVOLUTION_API_KEY', config.apiKey);
    setEnvVar('EVOLUTION_INSTANCE_NAME', config.instance);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    addToast('success', 'Configurações salvas! Lembre-se de adicionar os Secrets no Supabase.');
  };

  const handleTestConnection = async () => {
    if (!config.url || !config.apiKey || !config.instance) {
      addToast('error', 'Preencha URL, API Key e Instância antes de testar.');
      return;
    }
    setTesting(true);
    setInstanceStatus(null);
    try {
      const status = await evolutionApi.getInstanceStatus();
      if (status) {
        const state = status.status as 'open' | 'close';
        setInstanceStatus(state);
        if (state === 'open') {
          addToast('success', '✅ WhatsApp conectado!');
        } else {
          addToast('error', `⚠️ Instância no estado: ${state}. Verifique o QR Code.`);
        }
      } else {
        setInstanceStatus('error');
        addToast('error', 'Não foi possível conectar à Evolution API. Verifique a URL e API Key.');
      }
    } catch (error: unknown) {
      setInstanceStatus('error');
      const msg = error instanceof Error ? error.message : 'Erro desconhecido';
      addToast('error', `Erro: ${msg}`);
    } finally {
      setTesting(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    if (text.startsWith('⚠️')) {
      addToast('error', 'Configure o Supabase primeiro para obter a URL correta.');
      return;
    }
    navigator.clipboard.writeText(text);
    addToast('success', `${label} copiado!`);
  };

  const secretsCommands = [
    { key: 'EVOLUTION_API_URL', label: 'URL da API', placeholder: 'https://sua-evolution.com' },
    { key: 'EVOLUTION_API_KEY', label: 'API Key', placeholder: 'sua-api-key' },
    { key: 'EVOLUTION_INSTANCE_NAME', label: 'Nome da Instância', placeholder: 'nome-da-instancia' },
  ];

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/')}
          className="p-2 hover:bg-[var(--social-bg)] rounded transition-all duration-200"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-medium text-[var(--text-h)]">
            Configurações do WhatsApp
          </h1>
          <p className="text-[var(--text)] text-sm">
            Integração via Evolution API + Supabase Edge Function
          </p>
        </div>
      </div>

      {/* ─── Credenciais Evolution API ─────────────────────────────────── */}
      <div className="p-6 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <div className="flex items-center gap-3 mb-6">
          <MessageCircle size={24} className="text-[var(--accent)]" />
          <h2 className="font-medium text-lg">Credenciais da Evolution API</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">URL da API</label>
            <input
              type="url"
              value={config.url}
              onChange={(e) => setConfig({ ...config, url: e.target.value })}
              placeholder="https://evolution-api.exemplo.com"
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">API Key</label>
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
              placeholder="Sua API Key da Evolution"
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Nome da Instância</label>
            <input
              type="text"
              value={config.instance}
              onChange={(e) => setConfig({ ...config, instance: e.target.value })}
              placeholder="minha-instancia"
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200"
            >
              {saved ? <Check size={18} /> : <Save size={18} />}
              {saved ? 'Salvo!' : 'Salvar'}
            </button>
            <button
              onClick={handleTestConnection}
              disabled={testing || !config.url || !config.apiKey}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200 disabled:opacity-50"
            >
              {testing ? (
                'Testando...'
              ) : instanceStatus === 'open' ? (
                <>
                  <Wifi size={16} className="text-green-500" /> Conectado
                </>
              ) : instanceStatus === 'close' || instanceStatus === 'error' ? (
                <>
                  <WifiOff size={16} className="text-red-500" /> Sem conexão
                </>
              ) : (
                'Testar Conexão'
              )}
            </button>
          </div>

          {instanceStatus && (
            <div
              className={`p-3 rounded flex items-center gap-2 text-sm ${
                instanceStatus === 'open'
                  ? 'bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                  : 'bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-300'
              }`}
            >
              {instanceStatus === 'open' ? <Wifi size={16} /> : <WifiOff size={16} />}
              {instanceStatus === 'open'
                ? 'WhatsApp conectado e pronto para receber mensagens!'
                : 'Instância desconectada. Verifique o QR Code no painel da Evolution API.'}
            </div>
          )}
        </div>
      </div>

      {/* ─── URL do Webhook (correta!) ─────────────────────────────────── */}
      <div className="p-6 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <div className="flex items-center gap-3 mb-4">
          <ExternalLink size={20} className="text-[var(--accent)]" />
          <h2 className="font-medium text-lg">URL do Webhook</h2>
        </div>

        <p className="text-sm text-[var(--text)] mb-3">
          Copie esta URL e cole no painel da Evolution API em{' '}
          <strong>Settings → Webhooks</strong>. Esta URL aponta para a Edge Function do Supabase
          que processa as mensagens.
        </p>

        <div className="flex gap-2">
          <input
            type="text"
            value={webhookUrl}
            readOnly
            className="flex-1 p-2 border border-[var(--border)] rounded bg-[var(--code-bg)] text-[var(--text-h)] text-sm font-mono"
          />
          <button
            onClick={() => copyToClipboard(webhookUrl, 'URL do webhook')}
            title="Copiar URL"
            className="p-2 border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-colors"
          >
            <Copy size={18} />
          </button>
        </div>

        <p className="text-xs text-[var(--text)] mt-2">
          ⚠️ Esta URL é da Edge Function do Supabase — diferente da URL da aplicação local.
        </p>
      </div>

      {/* ─── Guia de Secrets do Supabase ───────────────────────────────── */}
      <div className="p-6 border border-amber-300 dark:border-amber-700 rounded-lg bg-amber-50 dark:bg-amber-900/20">
        <div className="flex items-center gap-3 mb-4">
          <Key size={20} className="text-amber-600 dark:text-amber-400" />
          <h2 className="font-medium text-lg text-amber-800 dark:text-amber-300">
            ⚠️ Etapa obrigatória: Secrets da Edge Function
          </h2>
        </div>

        <p className="text-sm text-amber-800 dark:text-amber-300 mb-4">
          A Edge Function no Supabase precisa das credenciais da Evolution API para{' '}
          <strong>enviar mensagens de volta</strong> ao técnico. Adicione as 3 variáveis abaixo
          no painel do Supabase:
        </p>

        <ol className="text-sm text-amber-800 dark:text-amber-300 space-y-1 list-decimal list-inside mb-4">
          <li>Acesse seu projeto em <strong>supabase.com</strong></li>
          <li>Vá em <strong>Edge Functions → evolution-webhook → Secrets</strong></li>
          <li>Adicione as 3 variáveis abaixo:</li>
        </ol>

        <div className="space-y-2">
          {secretsCommands.map(({ key, placeholder }) => (
            <div key={key} className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2 p-2 bg-white dark:bg-gray-900 border border-amber-300 dark:border-amber-700 rounded font-mono text-xs">
                <Terminal size={12} className="text-amber-600 shrink-0" />
                <span className="text-amber-700 dark:text-amber-400 font-bold">{key}</span>
                <span className="text-gray-400 mx-1">=</span>
                <span className="text-gray-500">{placeholder}</span>
              </div>
              <button
                onClick={() => copyToClipboard(key, `Variável ${key}`)}
                title={`Copiar nome da variável: ${key}`}
                className="p-2 border border-amber-300 rounded hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
              >
                <Copy size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 p-3 bg-white dark:bg-gray-900 border border-amber-200 dark:border-amber-800 rounded text-xs font-mono text-gray-600 dark:text-gray-400">
          <p className="text-amber-700 dark:text-amber-500 font-semibold mb-1">
            Alternativa via Supabase CLI:
          </p>
          <p>supabase secrets set EVOLUTION_API_URL=https://...</p>
          <p>supabase secrets set EVOLUTION_API_KEY=sua-key</p>
          <p>supabase secrets set EVOLUTION_INSTANCE_NAME=instancia</p>
        </div>

        <p className="text-xs text-amber-700 dark:text-amber-400 mt-3">
          💡 Após adicionar os secrets, a Edge Function precisa ser redeploy. Use:{' '}
          <code className="bg-amber-100 dark:bg-amber-900/50 px-1 rounded">
            supabase functions deploy evolution-webhook
          </code>
        </p>
      </div>

      {/* ─── Fluxo resumido ────────────────────────────────────────────── */}
      <div className="p-5 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <h3 className="font-medium mb-3 text-[var(--text-h)]">📱 Fluxo de funcionamento</h3>
        <ol className="text-sm text-[var(--text)] space-y-2 list-decimal list-inside">
          <li>Técnico envia <strong>foto da OS</strong> no WhatsApp</li>
          <li>Evolution API recebe e chama o webhook do Supabase</li>
          <li>Sistema cria a OS e envia <strong>lista de serviços</strong> ao técnico</li>
          <li>Técnico responde com os <strong>números dos serviços</strong> (ex: 1, 3)</li>
          <li>Sistema calcula e envia o <strong>resumo com total</strong></li>
          <li>Técnico responde <strong>SIM</strong> para confirmar ou <strong>NÃO</strong> para revisão</li>
          <li>OS é registrada e técnico recebe confirmação ✅</li>
        </ol>
      </div>
    </div>
  );
}
