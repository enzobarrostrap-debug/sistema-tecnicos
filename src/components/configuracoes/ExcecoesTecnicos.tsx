import { useState, useEffect } from 'react';
import { Tecnico, Servico, ExcecaoTecnico } from '../../types';
import { tecnicosService } from '../../services/tecnicosService';
import { servicosConfigService } from '../../services/servicosConfigService';
import { Table } from '../ui/Table';
import { EmptyView } from '../ui/StateViews';
import { TableSkeleton } from '../ui/Skeleton';
import { ConfirmDialog } from '../ui/Modal';
import { Plus, Trash2, Save } from 'lucide-react';

interface ExcecoesTecnicosProps {
  excecoes: ExcecaoTecnico[];
  onUpdate: () => void;
}

export function ExcecoesTecnicos({ excecoes, onUpdate }: ExcecoesTecnicosProps) {
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [novo, setNovo] = useState({
    tecnico_id: '',
    servico_id: '',
    valor_excecao_clt: undefined as number | undefined,
    valor_excecao_terceiro: undefined as number | undefined,
    motivo: '',
  });
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: string | null; nome: string }>({ open: false, id: null, nome: '' });

  useEffect(() => {
    const loadData = async () => {
      const [t, s] = await Promise.all([
        tecnicosService.getAtivos(),
        servicosConfigService.getAllServicos(),
      ]);
      setTecnicos(t);
      setServicos(s);
    };
    loadData();
  }, []);

  const criarExcecao = async () => {
    if (!novo.tecnico_id || !novo.servico_id || !novo.motivo) return;
    if (novo.valor_excecao_clt === undefined && novo.valor_excecao_terceiro === undefined) return;

    await servicosConfigService.createExcecao({
      tecnico_id: novo.tecnico_id,
      servico_id: novo.servico_id,
      valor_excecao_clt: novo.valor_excecao_clt,
      valor_excecao_terceiro: novo.valor_excecao_terceiro,
      motivo: novo.motivo,
    });

    setNovo({
      tecnico_id: '',
      servico_id: '',
      valor_excecao_clt: undefined,
      valor_excecao_terceiro: undefined,
      motivo: '',
    });
    setMostrarForm(false);
    onUpdate();
  };

  const toggleExcecao = async (id: string) => {
    const exc = excecoes.find(e => e.id === id);
    if (!exc) return;
    await servicosConfigService.updateExcecao(id, { ativo: !exc.ativo });
    onUpdate();
  };

  const excluirExcecao = async (id: string) => {
    await servicosConfigService.deleteExcecao(id);
    onUpdate();
  };

  const handleToggleExcecao = (exc: ExcecaoTecnico) => {
    setConfirmDelete({ 
      open: true, 
      id: exc.id, 
      nome: `${getTecnicoNome(exc.tecnico_id)} - ${getServicoNome(exc.servico_id)}` 
    });
  };

  const handleDeleteExcecao = (exc: ExcecaoTecnico) => {
    setConfirmDelete({ 
      open: true, 
      id: exc.id, 
      nome: `${getTecnicoNome(exc.tecnico_id)} - ${getServicoNome(exc.servico_id)}` 
    });
  };

  const confirmToggle = async () => {
    if (confirmDelete.id) {
      await toggleExcecao(confirmDelete.id);
      setConfirmDelete({ open: false, id: null, nome: '' });
    }
  };

  const confirmDeleteExcecao = async () => {
    if (confirmDelete.id) {
      await excluirExcecao(confirmDelete.id);
      setConfirmDelete({ open: false, id: null, nome: '' });
    }
  };

  const getTecnicoNome = (id: string) => tecnicos.find(t => t.id === id)?.nome || id;
  const getServicoNome = (id: string) => servicos.find(s => s.id === id)?.nome_servico || id;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-medium text-lg">Exceções por Técnico</h3>
        <button
          onClick={() => setMostrarForm(!mostrarForm)}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200"
        >
          <Plus size={16} />
          Nova Exceção
        </button>
      </div>

      {mostrarForm && (
        <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--code-bg)]">
          <h4 className="font-medium mb-4">Nova Exceção</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <select
              value={novo.tecnico_id}
              onChange={(e) => setNovo({ ...novo, tecnico_id: e.target.value })}
              className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            >
              <option value="">Selecione o técnico...</option>
              {tecnicos.map((t) => (
                <option key={t.id} value={t.id}>{t.nome} ({t.tipo_vinculo})</option>
              ))}
            </select>
            <select
              value={novo.servico_id}
              onChange={(e) => setNovo({ ...novo, servico_id: e.target.value })}
              className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            >
              <option value="">Selecione o serviço...</option>
              {servicos.map((s) => (
                <option key={s.id} value={s.id}>{s.nome_servico}</option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Valor CLT (opcional)"
              value={novo.valor_excecao_clt ?? ''}
              onChange={(e) => setNovo({ ...novo, valor_excecao_clt: e.target.value ? parseFloat(e.target.value) : undefined })}
              className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor Terceiro (opcional)"
              value={novo.valor_excecao_terceiro ?? ''}
              onChange={(e) => setNovo({ ...novo, valor_excecao_terceiro: e.target.value ? parseFloat(e.target.value) : undefined })}
              className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
          </div>
          <div className="mt-4">
            <input
              type="text"
              placeholder="Motivo da exceção *"
              value={novo.motivo}
              onChange={(e) => setNovo({ ...novo, motivo: e.target.value })}
              className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            />
          </div>
          <button
            onClick={criarExcecao}
            className="mt-4 flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:opacity-90 transition-all duration-200"
          >
            <Save size={16} />
            Salvar Exceção
          </button>
        </div>
      )}

      {excecoes.length === 0 ? (
        <EmptyView 
          title="Nenhuma exceção cadastrada" 
          message="Crie uma exceção para personalizar valores por técnico"
        />
      ) : (
        <Table
          data={excecoes}
          columns={[
            { key: 'tecnico_id', header: 'Técnico', render: (exc) => getTecnicoNome(exc.tecnico_id) },
            { key: 'servico_id', header: 'Serviço', render: (exc) => getServicoNome(exc.servico_id) },
            { 
              key: 'valor_excecao_clt', 
              header: 'Exceção CLT', 
              sortable: true,
              render: (exc) => exc.valor_excecao_clt !== undefined ? `R$ ${exc.valor_excecao_clt.toFixed(2)}` : '-'
            },
            { 
              key: 'valor_excecao_terceiro', 
              header: 'Exceção Terceiro', 
              sortable: true,
              render: (exc) => exc.valor_excecao_terceiro !== undefined ? `R$ ${exc.valor_excecao_terceiro.toFixed(2)}` : '-'
            },
            { key: 'motivo', header: 'Motivo' },
            { 
              key: 'ativo', 
              header: 'Status',
              render: (exc) => (
                <button
                  onClick={() => handleToggleExcecao(exc)}
                  className={`badge ${exc.ativo ? 'badge-success' : 'badge-error'}`}
                >
                  {exc.ativo ? 'Ativa' : 'Inativa'}
                </button>
              )
            },
            { 
              key: 'acoes', 
              header: 'Ações',
              render: (exc) => (
                <button
                  onClick={() => handleDeleteExcecao(exc)}
                  className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-all duration-200"
                >
                  <Trash2 size={16} />
                </button>
              )
            },
          ]}
          keyExtractor={(exc) => exc.id}
        />
      )}

      <ConfirmDialog
        isOpen={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, id: null, nome: '' })}
        onConfirm={confirmDelete.id ? confirmDeleteExcecao : confirmToggle}
        title="Confirmar ação"
        message={`Tem certeza que deseja excluir a exceção "${confirmDelete.nome}"?`}
        confirmText="Excluir"
        variant="danger"
      />
    </div>
  );
}
