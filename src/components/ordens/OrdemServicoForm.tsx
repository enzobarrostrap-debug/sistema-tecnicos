import { useState, useEffect } from 'react';
import { OrdemServico, StatusOrdem, Servico, Tecnico } from '../../types';
import { tecnicosService } from '../../services/tecnicosService';
import { servicosConfigService } from '../../services/servicosConfigService';
import { ordensServicoService } from '../../services/ordensServicoService';
import { X, Plus, Trash2, Save, Bot } from 'lucide-react';

interface OrdemServicoFormProps {
  ordem?: OrdemServico;
  onSave: () => void;
  onCancel: () => void;
}

export function OrdemServicoForm({ ordem, onSave, onCancel }: OrdemServicoFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [itensSelecionados, setItensSelecionados] = useState<{ servico_id: string; quantidade: number }[]>([]);
  
  const [formData, setFormData] = useState({
    tecnico_id: ordem?.tecnico_id || '',
    numero_os: ordem?.numero_os || '',
    data_execucao: ordem?.data_execucao || new Date().toISOString().split('T')[0],
    observacoes: ordem?.observacoes || '',
    status: ordem?.status || 'RECEBIDA' as StatusOrdem,
    eh_colaborativo: ordem?.eh_colaborativo || false,
    tecnicos_ids: ordem?.tecnicos?.map(t => t.tecnico_id) || [] as string[],
    // Dados do cliente (OCR)
    codigo_cliente: ordem?.codigo_cliente || '',
    nome_cliente: ordem?.nome_cliente || '',
    endereco_cliente: ordem?.endereco_cliente || '',
    telefone_cliente: ordem?.telefone_cliente || '',
  });

  useEffect(() => {
    loadTecnicos();
    loadServicos();
    if (ordem?.itens) {
      setItensSelecionados(ordem.itens.map(i => ({
        servico_id: i.servico_id,
        quantidade: i.quantidade,
      })));
    }
  }, [ordem]);

  const loadTecnicos = async () => {
    const data = await tecnicosService.getAtivos();
    setTecnicos(data);
  };

  const loadServicos = async () => {
    const data = await servicosConfigService.getServicosAtivos();
    setServicos(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!formData.eh_colaborativo && !formData.tecnico_id) {
        throw new Error('Técnico é obrigatório');
      }

      if (formData.eh_colaborativo && formData.tecnicos_ids.length < 2) {
        throw new Error('Ordem colaborativa requer pelo menos 2 técnicos');
      }

      if (ordem) {
        await ordensServicoService.update(ordem.id, {
          tecnico_id: formData.eh_colaborativo ? undefined : formData.tecnico_id || undefined,
          numero_os: formData.numero_os,
          data_execucao: formData.data_execucao,
          observacoes: formData.observacoes,
          status: formData.status,
          eh_colaborativo: formData.eh_colaborativo,
          codigo_cliente: formData.codigo_cliente,
          nome_cliente: formData.nome_cliente,
          endereco_cliente: formData.endereco_cliente,
          telefone_cliente: formData.telefone_cliente,
        });

        if (formData.eh_colaborativo && formData.tecnicos_ids.length >= 2) {
          await ordensServicoService.atualizarTecnicosOrdem(ordem.id, formData.tecnicos_ids);
        } else if (!formData.eh_colaborativo) {
          await ordensServicoService.atualizarTecnicosOrdem(ordem.id, []);
        }
      } else {
        const novaOrdem = await ordensServicoService.create({
          tecnico_id: formData.eh_colaborativo ? undefined : formData.tecnico_id || undefined,
          numero_os: formData.numero_os,
          data_execucao: formData.data_execucao,
          origem: 'MANUAL',
          observacoes: formData.observacoes,
          eh_colaborativo: formData.eh_colaborativo,
        });

        if (formData.eh_colaborativo && formData.tecnicos_ids.length >= 2) {
          await ordensServicoService.atualizarTecnicosOrdem(novaOrdem.id, formData.tecnicos_ids);
        }
      }

      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setLoading(false);
    }
  };

  const adicionarItem = () => {
    if (servicos.length > 0) {
      setItensSelecionados([...itensSelecionados, { servico_id: servicos[0].id, quantidade: 1 }]);
    }
  };

  const removerItem = (index: number) => {
    const novos = [...itensSelecionados];
    novos.splice(index, 1);
    setItensSelecionados(novos);
  };

  const atualizarItem = (index: number, campo: string, valor: string | number) => {
    const novos = [...itensSelecionados];
    novos[index] = { ...novos[index], [campo]: valor };
    setItensSelecionados(novos);
  };

  const calcularOrdem = async () => {
    if (!ordem || itensSelecionados.length === 0) return;
    
    setLoading(true);
    try {
      await ordensServicoService.calcularOrdem(ordem.id, itensSelecionados);
      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao calcular');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 bg-red-100 border border-red-400 text-red-800 rounded">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {!formData.eh_colaborativo && (
          <div>
            <label className="block text-sm font-medium mb-1">Técnico *</label>
            <select
              value={formData.tecnico_id}
              onChange={(e) => setFormData({ ...formData, tecnico_id: e.target.value })}
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
              required={!formData.eh_colaborativo}
            >
              <option value="">Selecione...</option>
              {tecnicos.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t.tipo_vinculo})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Número da OS</label>
          <input
            type="text"
            value={formData.numero_os}
            onChange={(e) => setFormData({ ...formData, numero_os: e.target.value })}
            className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Data de Execução</label>
          <input
            type="date"
            value={formData.data_execucao}
            onChange={(e) => setFormData({ ...formData, data_execucao: e.target.value })}
            className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as StatusOrdem })}
            className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
          >
            <option value="RECEBIDA">Recebida</option>
            <option value="AGUARDANDO_CLASSIFICACAO">Aguardando Classificação</option>
            <option value="VALIDADA">Validada</option>
            <option value="CALCULADA">Calculada</option>
            <option value="FECHADA">Fechada</option>
            <option value="CANCELADA">Cancelada</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.eh_colaborativo}
              onChange={(e) => setFormData({ ...formData, eh_colaborativo: e.target.checked, tecnicos_ids: e.target.checked ? formData.tecnicos_ids : [] })}
              className="w-4 h-4 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
            />
            <span className="text-sm font-medium">Ordem Colaborativa (múltiplos técnicos)</span>
          </label>
          <p className="text-xs text-[var(--text)] mt-1">Quando ativado, o valor será dividido igualmente (50/50) entre os técnicos selecionados.</p>
        </div>

        {formData.eh_colaborativo && (
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Técnicos Participantes</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2 border border-[var(--border)] rounded bg-[var(--bg)]">
              {tecnicos.map((t) => (
                <label key={t.id} className="flex items-center gap-2 cursor-pointer p-1 hover:bg-[var(--code-bg)] rounded">
                  <input
                    type="checkbox"
                    checked={formData.tecnicos_ids.includes(t.id)}
                    onChange={(e) => {
                      const novos = e.target.checked
                        ? [...formData.tecnicos_ids, t.id]
                        : formData.tecnicos_ids.filter(id => id !== t.id);
                      setFormData({ ...formData, tecnicos_ids: novos });
                    }}
                    className="w-4 h-4 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
                  />
                  <span className="text-sm truncate">{t.nome}</span>
                </label>
              ))}
            </div>
            {formData.tecnicos_ids.length > 0 && (
              <div className="mt-2 p-2 bg-[var(--accent-bg)] rounded">
                <p className="text-xs font-medium text-[var(--accent)] mb-1">Técnicos selecionados ({formData.tecnicos_ids.length}):</p>
                <div className="flex flex-wrap gap-1">
                  {formData.tecnicos_ids.map(id => {
                    const tecnico = tecnicos.find(t => t.id === id);
                    return tecnico ? (
                      <span key={id} className="inline-flex items-center gap-1 px-2 py-0.5 bg-[var(--bg)] text-xs rounded border border-[var(--accent-border)]">
                        {tecnico.nome}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Observações</label>
        <textarea
          value={formData.observacoes}
          onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
          rows={3}
          className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
        />
      </div>

      {/* Print da OS */}
      {ordem?.print_os_url && (
        <div className="border border-[var(--border)] rounded-lg p-4">
          <label className="block text-sm font-medium mb-2">📎 Print da OS (WhatsApp)</label>
          <a href={ordem.print_os_url} target="_blank" rel="noopener noreferrer" title="Clique para ampliar">
            <img
              src={ordem.print_os_url}
              alt="Print da OS"
              className="max-h-48 rounded border border-[var(--border)] cursor-zoom-in object-contain hover:opacity-90 transition-opacity"
            />
          </a>
          <p className="text-xs text-[var(--text)] mt-1">Clique na imagem para ampliar</p>
        </div>
      )}

      {/* Dados do Cliente (OCR) */}
      {(ordem?.origem === 'WHATSAPP' || formData.nome_cliente || formData.codigo_cliente) && (
        <div className="border border-[var(--border)] rounded-lg p-4 bg-[var(--code-bg)]">
          <div className="flex items-center gap-2 mb-3">
            <Bot size={16} className="text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--accent)]">Dados do Cliente (extraídos por OCR)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1 text-[var(--text)]">Código do Cliente</label>
              <input
                type="text"
                value={formData.codigo_cliente}
                onChange={(e) => setFormData({ ...formData, codigo_cliente: e.target.value })}
                placeholder="Não identificado"
                className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 text-[var(--text)]">Nome do Cliente</label>
              <input
                type="text"
                value={formData.nome_cliente}
                onChange={(e) => setFormData({ ...formData, nome_cliente: e.target.value })}
                placeholder="Não identificado"
                className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 text-[var(--text)]">Endereço</label>
              <input
                type="text"
                value={formData.endereco_cliente}
                onChange={(e) => setFormData({ ...formData, endereco_cliente: e.target.value })}
                placeholder="Não identificado"
                className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 text-[var(--text)]">Telefone do Cliente</label>
              <input
                type="text"
                value={formData.telefone_cliente}
                onChange={(e) => setFormData({ ...formData, telefone_cliente: e.target.value })}
                placeholder="Não identificado"
                className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)] text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {ordem && (
        <div className="border-t border-[var(--border)] pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium">Itens da Ordem</h3>
            <button
              type="button"
              onClick={adicionarItem}
              className="flex items-center gap-1 px-3 py-1 text-sm bg-[var(--accent-bg)] text-[var(--accent)] rounded hover:bg-[var(--accent-border)] transition-all duration-200"
            >
              <Plus size={16} />
              Adicionar
            </button>
          </div>

          {itensSelecionados.length === 0 ? (
            <p className="text-sm text-[var(--text)]">Nenhum item adicionado</p>
          ) : (
            <div className="space-y-2">
              {itensSelecionados.map((item, index) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-[var(--code-bg)] rounded">
                  <select
                    value={item.servico_id}
                    onChange={(e) => atualizarItem(index, 'servico_id', e.target.value)}
                    className="flex-1 p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
                  >
                    {servicos.map((s) => (
                      <option key={s.id} value={s.id}>{s.nome_servico}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={item.quantidade}
                    onChange={(e) => atualizarItem(index, 'quantidade', parseInt(e.target.value) || 1)}
                    className="w-20 p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
                  />
                  <button
                    type="button"
                    onClick={() => removerItem(index)}
                    className="p-2 text-red-500 hover:bg-red-100 rounded transition-all duration-200"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {itensSelecionados.length > 0 && (
            <button
              type="button"
              onClick={calcularOrdem}
              disabled={loading}
              className="mt-3 flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200 disabled:opacity-50"
            >
              <Save size={16} />
              Calcular Ordem
            </button>
          )}
        </div>
      )}

      <div className="flex gap-3 pt-4 border-t border-[var(--border)]">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200 disabled:opacity-50"
        >
          <Save size={16} />
          {loading ? 'Salvando...' : 'Salvar'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
        >
          <X size={16} />
          Cancelar
        </button>
      </div>
    </form>
  );
}
