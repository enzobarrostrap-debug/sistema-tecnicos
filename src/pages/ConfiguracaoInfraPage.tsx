import { useState, useEffect } from 'react';
import { TipoOsInfra } from '../types';
import { infraConfigService } from '../services/infraConfigService';
import { Save, AlertCircle } from 'lucide-react';

export function ConfiguracaoInfraPage() {
  const [tipos, setTipos] = useState<TipoOsInfra[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    loadTipos();
  }, []);

  const loadTipos = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await infraConfigService.getTiposInfra();
      setTipos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar configurações de infraestrutura');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTipoAtivo = async (id: string, ativo: boolean) => {
    try {
      await infraConfigService.updateTipoInfra(id, { ativo });
      setTipos(tipos.map(t => t.id === id ? { ...t, ativo } : t));
    } catch {
      setError('Erro ao atualizar status do tipo');
    }
  };

  const handleUpdateItem = async (tipoId: string, itemId: string, field: 'valor_padrao_clt' | 'valor_padrao_terceiro' | 'valor_padrao_comissionado' | 'valor_base_operadora', value: string) => {
    const numValue = parseFloat(value.replace(',', '.')) || 0;
    
    try {
      await infraConfigService.updateItemTipoInfra(itemId, { [field]: numValue });
      
      setTipos(tipos.map(t => {
        if (t.id === tipoId && t.itens) {
          return {
            ...t,
            itens: t.itens.map(i => i.id === itemId ? { ...i, [field]: numValue } : i)
          };
        }
        return t;
      }));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      setError('Erro ao atualizar valor');
    }
  };

  if (loading) {
    return <div className="p-6 text-[var(--text)]">Carregando configurações...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1">Configuração de Infraestrutura</h1>
          <p className="text-[var(--text)]">Cadastre os valores base de cada item da OS de infraestrutura.</p>
        </div>
        
        {success && (
          <div className="flex items-center gap-2 text-green-500 bg-green-50 px-4 py-2 rounded-lg border border-green-200">
            <Save size={16} />
            <span className="text-sm font-medium">Salvo</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-800 rounded-lg flex items-center gap-2">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      <div className="space-y-6">
        {tipos.map(tipo => (
          <div key={tipo.id} className="bg-[var(--bg)] border border-[var(--border)] rounded-lg overflow-hidden">
            {/* Header do Tipo */}
            <div className="p-4 bg-[var(--code-bg)] border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <span className="text-xl">🏗️</span>
                  {tipo.nome}
                </h2>
                <p className="text-sm text-[var(--text)] mt-1">{tipo.descricao}</p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <span className={`text-sm font-medium ${tipo.ativo ? 'text-green-500' : 'text-red-500'}`}>
                  {tipo.ativo ? 'Ativo' : 'Inativo'}
                </span>
                <input
                  type="checkbox"
                  checked={tipo.ativo}
                  onChange={(e) => handleToggleTipoAtivo(tipo.id, e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500 relative"></div>
              </label>
            </div>

            {/* Lista de Itens do Tipo */}
            {tipo.itens && tipo.itens.length > 0 && (
              <div className="p-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border)]">
                        <th className="py-2 px-3 font-medium text-sm">Item</th>
                        <th className="py-2 px-3 font-medium text-sm">Unidade</th>
                        <th className="py-2 px-3 font-medium text-sm text-center text-green-600">Receita OP (R$)</th>
                        <th className="py-2 px-3 font-medium text-sm text-center">Valor CLT (R$)</th>
                        <th className="py-2 px-3 font-medium text-sm text-center">Valor Terceiro (R$)</th>
                        <th className="py-2 px-3 font-medium text-sm text-center">Valor Comissionado (R$)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {tipo.itens.map(item => (
                        <tr key={item.id} className="hover:bg-[var(--code-bg)] transition-colors">
                          <td className="py-3 px-3">
                            <span className="font-medium text-[var(--text-h)]">{item.nome}</span>
                            {item.tipo_cobranca === 'FIXO' && (
                              <span className="ml-2 text-xs py-0.5 px-1.5 bg-blue-100 text-blue-800 rounded">Preço Fixo</span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span className="text-sm bg-[var(--social-bg)] px-2 py-1 rounded">
                              / {item.unidade}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.valor_base_operadora || 0}
                              onChange={(e) => handleUpdateItem(tipo.id, item.id, 'valor_base_operadora', e.target.value)}
                              className="w-full max-w-[120px] p-2 text-right border-2 border-green-500/30 rounded bg-green-50 text-green-700 font-bold mx-auto block"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.valor_padrao_clt}
                              onChange={(e) => handleUpdateItem(tipo.id, item.id, 'valor_padrao_clt', e.target.value)}
                              className="w-full max-w-[120px] p-2 text-right border border-[var(--border)] rounded bg-[var(--bg)] focus:border-[var(--accent)] mx-auto block"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.valor_padrao_terceiro}
                              onChange={(e) => handleUpdateItem(tipo.id, item.id, 'valor_padrao_terceiro', e.target.value)}
                              className="w-full max-w-[120px] p-2 text-right border border-[var(--border)] rounded bg-[var(--bg)] focus:border-[var(--accent)] mx-auto block"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.valor_padrao_comissionado || 0}
                              onChange={(e) => handleUpdateItem(tipo.id, item.id, 'valor_padrao_comissionado', e.target.value)}
                              placeholder={`${(item.valor_padrao_clt * 0.7).toFixed(2)} (est.)`}
                              className="w-full max-w-[120px] p-2 text-right border border-[var(--border)] rounded bg-[var(--bg)] focus:border-[var(--accent)] mx-auto block italic"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}

        {tipos.length === 0 && (
          <div className="text-center p-8 border border-dashed border-[var(--border)] rounded-lg text-[var(--text)]">
            Nenhum tipo de infraestrutura encontrado no banco de dados.
          </div>
        )}
      </div>
    </div>
  );
}
