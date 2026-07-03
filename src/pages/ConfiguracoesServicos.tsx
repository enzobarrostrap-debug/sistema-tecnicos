import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Servico, ExcecaoTecnico } from '../types';
import { servicosConfigService } from '../services/servicosConfigService';
import { TabelaServicos } from '../components/configuracoes/TabelaServicos';
import { ExcecoesTecnicos } from '../components/configuracoes/ExcecoesTecnicos';
import { useToast } from '../components/ui/Toast';
import { LoadingView } from '../components/ui/StateViews';
import { useAutoRefresh, StorageEventType } from '../hooks/useAutoRefresh';
import { Settings, Wrench, AlertTriangle, Database, Brain, Shield } from 'lucide-react';
import { getAntiFraudConfig, saveAntiFraudConfig, AntiFraudConfig } from '../services/calculoProducaoService';

export function ConfiguracoesServicos() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [excecoes, setExcecoes] = useState<ExcecaoTecnico[]>([]);
  const [activeTab, setActiveTab] = useState<'servicos' | 'excecoes'>('servicos');
  const [antiFraud, setAntiFraud] = useState<AntiFraudConfig>(getAntiFraudConfig());
  const [showAntiFraud, setShowAntiFraud] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [s, e] = await Promise.all([
        servicosConfigService.getAllServicos(),
        servicosConfigService.getAllExcecoes(),
      ]);
      setServicos(s);
      setExcecoes(e);
    } catch {
      addToast('error', 'Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const handleExternalUpdate = useCallback((key: StorageEventType) => {
    if (['SERVICOS', 'EXCECOES', 'TECNICOS'].includes(key)) {
      console.log('[Configuracoes] Atualizando dados...');
      loadData();
    }
  }, []);

  useAutoRefresh({ onUpdate: handleExternalUpdate, enabled: true });

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Settings size={28} className="text-[var(--accent)]" />
          <h1 className="text-2xl font-medium text-[var(--text-h)]">
            Configurações
          </h1>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <button
            onClick={() => navigate('/configuracoes/infra')}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
          >
            <Settings size={16} />
            Infraestrutura
          </button>
          <button
            onClick={() => navigate('/configuracoes/banco')}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
          >
            <Database size={16} />
            Banco
          </button>
          <button
            onClick={() => navigate('/configuracoes/ia')}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
          >
            <Brain size={16} />
            IA
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[var(--border)]">
        <button
          onClick={() => setActiveTab('servicos')}
          className={`
            flex items-center gap-2 px-4 py-3 border-b-2 transition-all duration-200
            ${activeTab === 'servicos' 
              ? 'border-[var(--accent)] text-[var(--accent)]' 
              : 'border-transparent text-[var(--text)] hover:text-[var(--text-h)]'
            }
          `}
        >
          <Wrench size={18} />
          Tabela de Serviços
        </button>
        <button
          onClick={() => setActiveTab('excecoes')}
          className={`
            flex items-center gap-2 px-4 py-3 border-b-2 transition-all duration-200
            ${activeTab === 'excecoes' 
              ? 'border-[var(--accent)] text-[var(--accent)]' 
              : 'border-transparent text-[var(--text)] hover:text-[var(--text-h)]'
            }
          `}
        >
          <AlertTriangle size={18} />
          Exceções por Técnico
        </button>
      </div>

      {loading ? (
        <LoadingView />
      ) : activeTab === 'servicos' ? (
        <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
          <h2 className="text-lg font-medium mb-4">Tabela de Serviços</h2>
          <TabelaServicos servicos={servicos} onUpdate={loadData} />
        </div>
      ) : (
        <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
          <ExcecoesTecnicos excecoes={excecoes} onUpdate={loadData} />
        </div>
      )}

      <div className="border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <button
          onClick={() => setShowAntiFraud(!showAntiFraud)}
          className="w-full flex items-center justify-between p-4 hover:bg-[var(--social-bg)] transition-all duration-200"
        >
          <div className="flex items-center gap-2">
            <Shield size={20} className="text-[var(--warning)]" />
            <span className="font-medium">Proteção Antifraude</span>
          </div>
          <span className="text-sm text-[var(--text)]">{showAntiFraud ? '▲' : '▼'}</span>
        </button>

        {showAntiFraud && (
          <div className="p-4 border-t border-[var(--border)] space-y-4">
            <p className="text-sm text-[var(--text)]">
              Bloqueia ordens com valor ou quantidade de itens acima dos limites definidos.
            </p>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={antiFraud.enabled}
                onChange={(e) => {
                  const novo = { ...antiFraud, enabled: e.target.checked };
                  setAntiFraud(novo);
                  saveAntiFraudConfig(novo);
                  addToast('success', 'Antifraude atualizado');
                }}
                className="w-4 h-4 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
              />
              <span className="text-sm font-medium">Ativar proteção antifraude</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Valor Máximo por OS (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={antiFraud.maxValorTotal}
                  onChange={(e) => {
                    const novo = { ...antiFraud, maxValorTotal: Number(e.target.value) || 0 };
                    setAntiFraud(novo);
                    saveAntiFraudConfig(novo);
                  }}
                  className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
                  disabled={!antiFraud.enabled}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Quantidade Máx. de Itens</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={antiFraud.maxQuantidadeItens}
                  onChange={(e) => {
                    const novo = { ...antiFraud, maxQuantidadeItens: Number(e.target.value) || 0 };
                    setAntiFraud(novo);
                    saveAntiFraudConfig(novo);
                  }}
                  className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
                  disabled={!antiFraud.enabled}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
