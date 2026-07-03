import { useState } from 'react';
import { Servico, ServicoCreateInput, ServicoUpdateInput } from '../../types';
import { servicosConfigService } from '../../services/servicosConfigService';
import { Pencil, Trash2, Plus, X, Save, Tag } from 'lucide-react';
import { ImportCSV } from './ImportCSV';

interface TabelaServicosProps {
  servicos: Servico[];
  onUpdate: () => void;
}

export function TabelaServicos({ servicos, onUpdate }: TabelaServicosProps) {
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editando, setEditando] = useState<Partial<Servico>>({});
  const [mostrarForm, setMostrarForm] = useState(false);
  const [novoServico, setNovoServico] = useState<ServicoCreateInput>({
    nome_servico: '',
    valor_base_operadora: 0,
    valor_clt: 0,
    valor_terceiro: 0,
    valor_comissionado: 0,
    categoria: 'Geral',
  });

  const [filtroCategoria, setFiltroCategoria] = useState<string>('Tudo');

  const iniciarEdicao = (servico: Servico) => {
    setEditandoId(servico.id);
    setEditando({
      nome_servico: servico.nome_servico,
      codigo_servico: servico.codigo_servico,
      valor_base_operadora: servico.valor_base_operadora,
      valor_clt: servico.valor_clt,
      valor_terceiro: servico.valor_terceiro,
      valor_comissionado: servico.valor_comissionado,
      categoria: servico.categoria,
      ativo: servico.ativo,
    });
  };

  const cancelarEdicao = () => {
    setEditandoId(null);
    setEditando({});
  };

  const salvarEdicao = async () => {
    if (!editandoId) return;
    
    await servicosConfigService.updateServico(editandoId, editando as ServicoUpdateInput);
    setEditandoId(null);
    setEditando({});
    onUpdate();
  };

  const toggleAtivo = async (id: string) => {
    await servicosConfigService.toggleServicoAtivo(id);
    onUpdate();
  };

  const excluirServico = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este serviço?')) {
      await servicosConfigService.deleteServico(id);
      onUpdate();
    }
  };

  const criarServico = async () => {
    if (!novoServico.nome_servico) return;
    
    await servicosConfigService.createServico(novoServico);
    setNovoServico({ nome_servico: '', valor_base_operadora: 0, valor_clt: 0, valor_terceiro: 0, valor_comissionado: 0 });
    setMostrarForm(false);
    onUpdate();
  };

  const categoriasPreset = ['Geral', 'Infraestrutura', 'Fibra', 'Combos/Pacotes', 'Bônus'];
  const categoriasUnicas = ['Tudo', ...Array.from(new Set(servicos.map(s => s.categoria).filter((c): c is string => Boolean(c))))];
  
  const servicosFiltrados = filtroCategoria === 'Tudo' ? servicos : servicos.filter(s => s.categoria === filtroCategoria);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Barra de Ações Superior */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        
        {/* Filtros em Bolhas */}
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {categoriasUnicas.map(cat => (
            <button
              key={cat}
              onClick={() => setFiltroCategoria(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                filtroCategoria === cat
                  ? 'bg-[var(--accent-bg)] border-[var(--accent)] text-[var(--accent)]'
                  : 'bg-[var(--bg-card)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--social-bg)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex gap-2 w-full sm:w-auto justify-end">
          <ImportCSV servicosAtuais={servicos} onUpdate={onUpdate} />
          
          <button
            onClick={() => setMostrarForm(!mostrarForm)}
            className="flex items-center gap-2 px-3 py-2 text-sm bg-gradient-to-r from-blue-500 to-blue-600 text-white font-medium rounded hover:opacity-90 ml-2 shadow-sm transition-all duration-200"
          >
            {mostrarForm ? <X size={16} /> : <Plus size={16} />}
            {mostrarForm ? 'Cancelar' : 'Manual'}
          </button>
        </div>
      </div>

      {mostrarForm && (
        <div className="p-5 border border-[var(--border)] rounded-2xl bg-[var(--code-bg)] shadow-sm">
          <h3 className="font-semibold text-lg text-[var(--accent)] mb-5">Criar Novo Serviço</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <input
              type="text"
              placeholder="Nome do serviço *"
              value={novoServico.nome_servico}
              onChange={(e) => setNovoServico({ ...novoServico, nome_servico: e.target.value })}
              className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
            <input
              type="text"
              placeholder="Código (opcional)"
              value={novoServico.codigo_servico || ''}
              onChange={(e) => setNovoServico({ ...novoServico, codigo_servico: e.target.value })}
              className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
            
            <div className="relative">
              <select
                value={novoServico.categoria || 'Geral'}
                onChange={(e) => setNovoServico({ ...novoServico, categoria: e.target.value })}
                className="w-full p-2 pl-8 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)] appearance-none focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                {categoriasPreset.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <Tag size={16} className="absolute left-2.5 top-3 text-[var(--text)]" />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-green-600 font-bold px-1">Receita (Operadora)</label>
              <input
                type="number"
                step="0.01"
                placeholder="R$ 0,00"
                value={novoServico.valor_base_operadora}
                onChange={(e) => setNovoServico({ ...novoServico, valor_base_operadora: parseFloat(e.target.value) || 0 })}
                className="p-2.5 border-2 border-green-500/30 rounded-xl bg-green-500/5 text-[var(--text-h)] focus:outline-none focus:border-green-500 transition-colors"
                title="Total que a Operadora paga para a Empreiteira"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-[var(--text)] font-medium px-1">Custo CLT</label>
              <input
                type="number"
                step="0.01"
                placeholder="R$ 0,00"
                value={novoServico.valor_clt}
                onChange={(e) => setNovoServico({ ...novoServico, valor_clt: parseFloat(e.target.value) || 0 })}
                className="p-2.5 border border-[var(--border)] rounded-xl bg-[var(--bg)] text-[var(--text-h)] focus:outline-none focus:border-[var(--accent)] transition-colors"
              />
            </div>
            
            <div className="flex flex-col gap-1">
              <label className="text-xs text-[var(--text)] font-medium px-1">Custo Terceiro</label>
              <input
                type="number"
                step="0.01"
                placeholder="R$ 0,00"
                value={novoServico.valor_terceiro}
                onChange={(e) => setNovoServico({ ...novoServico, valor_terceiro: parseFloat(e.target.value) || 0 })}
                className="p-2.5 border border-[var(--border)] rounded-xl bg-[var(--bg)] text-[var(--text-h)] focus:outline-none focus:border-[var(--accent)] transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs text-[var(--accent)] font-medium px-1">Custo Comissionado</label>
              <input
                type="number"
                step="0.01"
                placeholder="R$ 0,00"
                value={novoServico.valor_comissionado ?? ''}
                onChange={(e) => setNovoServico({ ...novoServico, valor_comissionado: parseFloat(e.target.value) || 0 })}
                className="p-2.5 border-2 border-indigo-500/30 rounded-xl bg-indigo-500/5 text-[var(--text-h)] focus:outline-none focus:border-indigo-500 transition-colors"
                title="Se for R$ 0, usará a regra nativa de 70% do CLT."
              />
            </div>
          </div>
          <button
            onClick={criarServico}
            className="mt-4 flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:opacity-90 transition-all duration-200"
          >
            <Save size={16} />
            Salvar Serviço
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="text-left p-3 text-sm font-medium text-[var(--text)]">Código</th>
              <th className="text-left p-3 text-sm font-medium text-[var(--text)]">Serviço/Combo</th>
              <th className="text-left p-3 text-sm font-medium text-[var(--text)]">Categoria</th>
              <th className="text-right p-3 text-sm font-medium text-green-600">Receita OP</th>
              <th className="text-right p-3 text-sm font-medium text-[var(--text)]">Val. CLT</th>
              <th className="text-right p-3 text-sm font-medium text-[var(--text)]">Val. Terceiro</th>
              <th className="text-right p-3 text-sm text-[var(--accent)] font-bold">Val. Comissão</th>
              <th className="text-center p-3 text-sm font-medium text-[var(--text)]">Status</th>
              <th className="text-center p-3 text-sm font-medium text-[var(--text)]">Ações</th>
            </tr>
          </thead>
          <tbody>
            {servicosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-[var(--text)]">
                  Nenhum serviço cadastrado
                </td>
              </tr>
            ) : (
              servicosFiltrados.map((servico) => (
                <tr key={servico.id} className="border-b border-[var(--border)] hover:bg-[var(--social-bg)] transition-all duration-200">
                  {editandoId === servico.id ? (
                    <>
                      <td className="p-3">
                        <input
                          type="text"
                          value={editando.codigo_servico || ''}
                          onChange={(e) => setEditando({ ...editando, codigo_servico: e.target.value })}
                          className="w-full p-1 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="text"
                          value={editando.nome_servico || ''}
                          onChange={(e) => setEditando({ ...editando, nome_servico: e.target.value })}
                          className="w-full p-1 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
                        />
                      </td>
                      <td className="p-3">
                          <select
                            value={editando.categoria || 'Geral'}
                            onChange={(e) => setEditando({ ...editando, categoria: e.target.value })}
                            className="w-full p-1 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)] appearance-none"
                          >
                            {categoriasPreset.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          step="0.01"
                          value={editando.valor_base_operadora || 0}
                          onChange={(e) => setEditando({ ...editando, valor_base_operadora: parseFloat(e.target.value) || 0 })}
                          className="w-full p-1 border-2 border-green-400 rounded bg-green-50 text-green-700 text-right font-medium"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          step="0.01"
                          value={editando.valor_clt || 0}
                          onChange={(e) => setEditando({ ...editando, valor_clt: parseFloat(e.target.value) || 0 })}
                          className="w-full p-1 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)] text-right"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          step="0.01"
                          value={editando.valor_terceiro || 0}
                          onChange={(e) => setEditando({ ...editando, valor_terceiro: parseFloat(e.target.value) || 0 })}
                          className="w-full p-1 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)] text-right"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          step="0.01"
                          value={editando.valor_comissionado ?? ''}
                          onChange={(e) => setEditando({ ...editando, valor_comissionado: parseFloat(e.target.value) || 0 })}
                          className="w-full p-1 border-2 border-indigo-400 rounded bg-indigo-50 text-[var(--accent)] text-right font-medium"
                          placeholder="Calcula 70% se zero"
                        />
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => salvarEdicao()}
                          className="p-1 text-green-600 hover:bg-green-100 rounded transition-all duration-200"
                        >
                          <Save size={16} />
                        </button>
                        <button
                          onClick={cancelarEdicao}
                          className="p-1 text-red-600 hover:bg-red-100 rounded transition-all duration-200 ml-1"
                        >
                          <X size={16} />
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="p-3 text-sm text-[var(--text)] font-mono">{servico.codigo_servico || '-'}</td>
                      <td className="p-3 font-medium text-[var(--text-h)]">
                        {servico.nome_servico}
                      </td>
                      <td className="p-3">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-md border
                          ${servico.categoria === 'Combos/Pacotes' ? 'bg-indigo-100 text-indigo-700 border-indigo-200' :
                            servico.categoria === 'Fibra' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                            servico.categoria === 'Bônus' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                            'bg-[var(--social-bg)] text-[var(--text)] border-[var(--border)]'
                          }`}
                        >
                          {servico.categoria || 'Geral'}
                        </span>
                      </td>
                      <td className="p-3 text-sm text-green-600 text-right font-bold">
                        R$ {servico.valor_base_operadora?.toFixed(2) || '0.00'}
                      </td>
                      <td className="p-3 text-sm text-[var(--text)] text-right font-mono">
                        R$ {servico.valor_clt.toFixed(2)}
                      </td>
                      <td className="p-3 text-sm text-[var(--text)] text-right font-mono">
                        R$ {servico.valor_terceiro.toFixed(2)}
                      </td>
                      <td className="p-3 text-sm text-[var(--accent)] font-bold text-right font-mono bg-[var(--accent-bg)]/30 rounded">
                        R$ {typeof servico.valor_comissionado === 'number' 
                              ? servico.valor_comissionado.toFixed(2) 
                              : (servico.valor_clt * 0.7).toFixed(2) + ' (70%)'}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => toggleAtivo(servico.id)}
                          className={`
                            px-2 py-1 text-xs rounded transition-all duration-200
                            ${servico.ativo 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                            }
                          `}
                        >
                          {servico.ativo ? 'Ativo' : 'Inativo'}
                        </button>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => iniciarEdicao(servico)}
                          className="p-1 text-blue-600 hover:bg-blue-100 rounded transition-all duration-200"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => excluirServico(servico.id)}
                          className="p-1 text-red-600 hover:bg-red-100 rounded transition-all duration-200 ml-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
