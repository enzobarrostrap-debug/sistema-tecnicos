import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Tecnico } from '../types';
import { tecnicosService } from '../services/tecnicosService';
import { TecnicoForm } from '../components/tecnicos/TecnicoForm';
import { useToast } from '../components/ui/Toast';
import { EmptyView } from '../components/ui/StateViews';
import { CardSkeleton } from '../components/ui/Skeleton';
import { ConfirmDialog } from '../components/ui/Modal';
import { useAutoRefresh, StorageEventType } from '../hooks/useAutoRefresh';
import { Users, Plus, Search, Phone, X, Pencil, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';

export function Tecnicos() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [busca, setBusca] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [tecnicoEditando, setTecnicoEditando] = useState<Tecnico | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: string | null; nome: string }>({ open: false, id: null, nome: '' });

  const handleExternalUpdate = useCallback((key: StorageEventType) => {
    if (key === 'TECNICOS') {
      console.log('[Tecnicos] Atualizando dados...');
      loadTecnicos();
    }
  }, []);

  useAutoRefresh({ onUpdate: handleExternalUpdate, enabled: true });

  useEffect(() => {
    loadTecnicos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (id) {
      const tec = tecnicos.find(t => t.id === id);
      setTecnicoEditando(tec || null);
      setMostrarForm(true);
    }
  }, [id, tecnicos]);

  const loadTecnicos = async () => {
    setLoading(true);
    try {
      const data = await tecnicosService.getAll();
      setTecnicos(data);
    } catch {
      addToast('error', 'Erro ao carregar técnicos');
    } finally {
      setLoading(false);
    }
  };

  const tecnicosFiltrados = tecnicos.filter(t => 
    t.nome.toLowerCase().includes(busca.toLowerCase()) ||
    t.telefone_whatsapp.includes(busca)
  );

  const toggleAtivo = async (id: string) => {
    try {
      await tecnicosService.toggleAtivo(id);
      loadTecnicos();
      addToast('success', 'Status atualizado');
    } catch {
      addToast('error', 'Erro ao atualizar status');
    }
  };

  const exportarTecnicosExcel = () => {
    const data = tecnicosFiltrados.map(t => ({
      Nome: t.nome,
      Telefone: t.telefone_whatsapp,
      'Tipo Vínculo': t.tipo_vinculo,
      Ativo: t.ativo ? 'Sim' : 'Não',
    }));
    exportToExcel(data, 'tecnicos', 'Técnicos');
    addToast('success', 'Exportado para Excel');
  };

  const exportarTecnicosPDF = () => {
    const headers = ['Nome', 'Telefone', 'Tipo Vínculo', 'Ativo'];
    const rows = tecnicosFiltrados.map(t => [
      t.nome,
      t.telefone_whatsapp,
      t.tipo_vinculo,
      t.ativo ? 'Sim' : 'Não',
    ]);
    exportToPDF('Relatório de Técnicos', headers, rows, 'tecnicos');
    addToast('success', 'Exportado para PDF');
  };

  const handleToggleAtivo = (tecnico: Tecnico) => {
    setConfirmDelete({ 
      open: true, 
      id: tecnico.id, 
      nome: tecnico.nome 
    });
  };

  const confirmToggleAtivo = async () => {
    if (confirmDelete.id) {
      await toggleAtivo(confirmDelete.id);
      setConfirmDelete({ open: false, id: null, nome: '' });
    }
  };

  const editarTecnico = (tecnico: Tecnico) => {
    setTecnicoEditando(tecnico);
    setMostrarForm(true);
  };

  const cancelarForm = () => {
    setMostrarForm(false);
    setTecnicoEditando(null);
    navigate('/tecnicos');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Users size={28} className="text-[var(--accent)]" />
          <h1 className="text-2xl font-medium text-[var(--text-h)]">
            Técnicos
          </h1>
        </div>
        <div className="flex gap-2">
          <div className="relative group">
            <button
              className="flex items-center gap-2 px-3 py-2 border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
              title="Exportar"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Exportar</span>
            </button>
            <div className="absolute right-0 top-full mt-1 w-40 bg-[var(--bg-card)] border border-[var(--border)] rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={exportarTecnicosExcel}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--social-bg)] rounded-t-lg"
              >
                <FileSpreadsheet size={14} />
                Exportar Excel
              </button>
              <button
                onClick={exportarTecnicosPDF}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--social-bg)] rounded-b-lg"
              >
                <FileText size={14} />
                Exportar PDF
              </button>
            </div>
          </div>
          <button
            onClick={() => {
              setTecnicoEditando(null);
              setMostrarForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200"
          >
            <Plus size={16} />
            Novo Técnico
          </button>
        </div>
      </div>

      {mostrarForm && (
        <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium">
              {tecnicoEditando ? 'Editar Técnico' : 'Novo Técnico'}
            </h2>
            <button
              onClick={cancelarForm}
              className="p-2 hover:bg-[var(--social-bg)] rounded transition-all duration-200"
            >
              <X size={20} />
            </button>
          </div>
          <TecnicoForm
            tecnico={tecnicoEditando || undefined}
            onSave={() => {
              setMostrarForm(false);
              setTecnicoEditando(null);
              navigate('/tecnicos');
              loadTecnicos();
            }}
            onCancel={cancelarForm}
          />
        </div>
      )}

      <div className="card p-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text)]" />
          <input
            type="text"
            placeholder="Buscar por nome ou telefone..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="input pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : tecnicosFiltrados.length === 0 ? (
        <EmptyView title="Nenhum técnico encontrado" message="Cadastre um novo técnico para começar" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tecnicosFiltrados.map((tecnico) => (
            <div
              key={tecnico.id}
              className={`
                p-4 border rounded-lg bg-[var(--bg)] transition-all duration-200
                ${tecnico.ativo 
                  ? 'border-[var(--border)] hover:border-[var(--accent)]' 
                  : 'border-red-200 opacity-60'
                }
              `}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-medium text-[var(--text-h)]">{tecnico.nome}</h3>
                  <span className={`
                    inline-block px-2 py-0.5 text-xs rounded mt-1
                    ${tecnico.tipo_vinculo === 'CLT' 
                      ? 'bg-blue-100 text-blue-800' 
                      : 'bg-orange-100 text-orange-800'
                    }
                  `}>
                    {tecnico.tipo_vinculo}
                  </span>
                </div>
                <span className={`
                  w-3 h-3 rounded-full
                  ${tecnico.ativo ? 'bg-green-500' : 'bg-red-500'}
                `} />
              </div>

              <div className="space-y-2 text-sm text-[var(--text)]">
                <div className="flex items-center gap-2">
                  <Phone size={14} />
                  <span>{tecnico.telefone_whatsapp}</span>
                </div>
                {tecnico.observacoes && (
                  <p className="text-xs">{tecnico.observacoes}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <span className={`px-2 py-0.5 text-[0.65rem] uppercase font-bold rounded ${tecnico.chave_pix ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-red-100 text-red-700 border border-red-200'}`}>
                    {tecnico.chave_pix ? `PIX: ${tecnico.chave_pix}` : 'SEM CHAVE PIX'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 mt-4 pt-3 border-t border-[var(--border)]">
                <button
                  onClick={() => editarTecnico(tecnico)}
                  className="flex-1 flex items-center justify-center gap-1 p-2 text-sm text-blue-600 hover:bg-blue-50 rounded transition-all duration-200"
                >
                  <Pencil size={14} />
                  Editar
                </button>
                <button
                  onClick={() => handleToggleAtivo(tecnico)}
                  className={`
                    flex-1 flex items-center justify-center gap-1 p-2 text-sm rounded transition-all duration-200
                    ${tecnico.ativo 
                      ? 'text-red-600 hover:bg-red-50' 
                      : 'text-green-600 hover:bg-green-50'
                    }
                  `}
                >
                  {tecnico.ativo ? 'Desativar' : 'Ativar'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, id: null, nome: '' })}
        onConfirm={confirmToggleAtivo}
        title="Confirmar ação"
        message={`Tem certeza que deseja ${tecnicos.find(t => t.id === confirmDelete.id)?.ativo ? 'desativar' : 'ativar'} o técnico "${confirmDelete.nome}"?`}
        confirmText={tecnicos.find(t => t.id === confirmDelete.id)?.ativo ? 'Desativar' : 'Ativar'}
        variant="warning"
      />
    </div>
  );
}
