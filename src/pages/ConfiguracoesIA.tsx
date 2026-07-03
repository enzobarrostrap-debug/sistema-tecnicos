import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast';
import { aiService } from '../integrations/ai/aiService';
import { Brain, Save, ArrowLeft, Check, AlertCircle, Key, Bot } from 'lucide-react';

export function ConfiguracoesIA() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const initialConfig = aiService.getConfig();
  const [config, setConfig] = useState({
    provider: initialConfig.provider,
    apiKey: initialConfig.apiKey,
    model: initialConfig.model,
  });
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    aiService.setConfig(config.provider, config.apiKey, config.model);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    addToast('success', 'Configurações de IA salvas!');
  };

  const handleTest = () => {
    if (!config.apiKey) {
      addToast('error', 'Por favor, insira uma API Key');
      return;
    }
    
    if (aiService.isConfigured()) {
      addToast('success', 'IA configurada e pronta para uso!');
    } else {
      addToast('error', 'Configure a API Key primeiro');
    }
  };

  const models = {
    openai: [
      { value: 'gpt-4o', label: 'GPT-4o (mais preciso)' },
      { value: 'gpt-4o-mini', label: 'GPT-4o Mini (mais rápido)' },
      { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
    ],
    anthropic: [
      { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
      { value: 'claude-3-haiku-20240307', label: 'Claude 3 Haiku (mais rápido)' },
    ],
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
            Configurações de IA
          </h1>
          <p className="text-[var(--text)] text-sm">
            Configure a inteligência artificial para reconhecer ordens de serviço
          </p>
        </div>
      </div>

      <div className="p-6 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <div className="flex items-center gap-3 mb-6">
          <Brain size={24} className="text-[var(--accent)]" />
          <h2 className="font-medium text-lg">Provedor de IA</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Provedor</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setConfig({ ...config, provider: 'openai' })}
                className={`flex items-center justify-center gap-2 p-3 rounded border transition-all duration-200 ${
                  config.provider === 'openai'
                    ? 'border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--accent)]'
                    : 'border-[var(--border)] hover:bg-[var(--social-bg)]'
                }`}
              >
                <Bot size={18} />
                OpenAI
              </button>
              <button
                onClick={() => setConfig({ ...config, provider: 'anthropic' })}
                className={`flex items-center justify-center gap-2 p-3 rounded border transition-all duration-200 ${
                  config.provider === 'anthropic'
                    ? 'border-[var(--accent)] bg-[var(--accent-bg)] text-[var(--accent)]'
                    : 'border-[var(--border)] hover:bg-[var(--social-bg)]'
                }`}
              >
                <Bot size={18} />
                Anthropic
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              <Key size={14} className="inline mr-1" />
              API Key
            </label>
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
              placeholder={config.provider === 'openai' 
                ? 'sk-...' 
                : 'sk-ant-...'}
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
            <p className="text-xs text-[var(--text)] mt-1">
              {config.provider === 'openai' 
                ? 'Obtenha em: https://platform.openai.com/api-keys'
                : 'Obtenha em: https://console.anthropic.com/keys'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Modelo</label>
            <select
              value={config.model}
              onChange={(e) => setConfig({ ...config, model: e.target.value })}
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            >
              {models[config.provider as keyof typeof models]?.map((model) => (
                <option key={model.value} value={model.value}>
                  {model.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200"
            >
              {saved ? <Check size={18} /> : <Save size={18} />}
              {saved ? 'Salvo!' : 'Salvar'}
            </button>
            <button
              onClick={handleTest}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
            >
              Testar Configuração
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <div className="flex items-start gap-2">
          <AlertCircle size={18} className="text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-800 dark:text-blue-300">
            <p className="font-medium mb-1">Como funciona:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>O técnico envia o print da OS pelo WhatsApp</li>
              <li>A IA analisa a imagem e extrai os dados</li>
              <li>O sistema identifica automaticamente os serviços</li>
              <li>O técnico confirma ou corrige as informações</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
        <h3 className="font-medium text-yellow-800 dark:text-yellow-300 mb-2">
          Custos:
        </h3>
        <p className="text-sm text-yellow-700 dark:text-yellow-400">
          O uso da IA é pago por quantidade de tokens processados. 
          Uma análise de OS custa aproximadamente R$ 0,01-0,05 por imagem, 
          dependendo do modelo escolhido.
        </p>
      </div>
    </div>
  );
}
