import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { OrdemServico, StatusOrdem, Tecnico } from '../types';
import { ordensServicoService } from '../services/ordensServicoService';
import { tecnicosService } from '../services/tecnicosService';
import { OrdemServicoCard } from '../components/ordens/OrdemServicoCard';
import { OrdemServicoForm } from '../components/ordens/OrdemServicoForm';
import { OrdemTimeline } from '../components/ordens/OrdemTimeline';
import { evolutionMediaService } from '../integrations/whatsapp/evolutionMediaService';
import { useToast } from '../components/ui/Toast';
import { EmptyView } from '../components/ui/StateViews';
import { CardSkeleton } from '../components/ui/Skeleton';
import { FilterPanel } from '../components/ui/FilterPanel';
import { usePagination } from '../hooks/usePagination';
import { Pagination } from '../components/ui/Pagination';
import { exportToExcel, exportToPDF, formatOrdensForExport } from '../utils/exportUtils';
import { Plus, Search, X, Filter, Download, RefreshCw, FileSpreadsheet, FileText } from 'lucide-react';

export function OrdensServico() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [ordemSelecionada, setOrdemSelecionada] = useState<OrdemServico | null>(null);
  const [filtros, setFiltros] = useState({
    busca: '',
    tecnico_id: '',
    status: '' as StatusOrdem | '',
    data_inicio: '',
    data_fim: '',
    tipo_vinculo: '' as 'CLT' | 'TERCEIRO' | 'COMISSIONADO' | '',
  });

  const ordensFiltradas = useMemo(() => {
    let result = [...ordens];
    
    if (filtros.busca) {
      const busca = filtros.busca.toLowerCase();
      result = result.filter(o => o.numero_os.toLowerCase().includes(busca));
    }
    if (filtros.tecnico_id) {
      result = result.filter(o => o.tecnico_id === filtros.tecnico_id);
    }
    if (filtros.status) {
      result = result.filter(o => o.status === filtros.status);
    }
    if (filtros.data_inicio) {
      result = result.filter(o => o.data_execucao >= filtros.data_inicio);
    }
    if (filtros.data_fim) {
      result = result.filter(o => o.data_execucao <= filtros.data_fim);
    }
    if (filtros.tipo_vinculo) {
      result = result.filter(o => o.tecnico?.tipo_vinculo === filtros.tipo_vinculo);
    }
    
    return result;
  }, [ordens, filtros]);

  const pagination = usePagination({ items: ordensFiltradas, itemsPerPage: 12 });

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (id) {
      loadOrdemDetalhe(id);
    } else {
      setOrdemSelecionada(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [o, t] = await Promise.all([
        ordensServicoService.getAll(),
        tecnicosService.getAll(),
      ]);
      setOrdens(o);
      setTecnicos(t);
    } catch {
      addToast('error', 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const loadOrdemDetalhe = async (ordemId: string) => {
    try {
      const ordem = await ordensServicoService.getById(ordemId);
      setOrdemSelecionada(ordem || null);
    } catch {
      addToast('error', 'Erro ao carregar ordem');
    }
  };

  const getPrintUrl = (ordemId: string): string | null => {
    return evolutionMediaService.getBase64FromLocalStorage(ordemId);
  };

  const exportarOrdensExcel = () => {
    const data = formatOrdensForExport(ordensFiltradas);
    exportToExcel(data, 'ordens_servico', 'Ordens');
    addToast('success', 'Exportado para Excel');
  };

  const exportarOrdensPDF = () => {
    const headers = ['Número OS', 'Técnico', 'Status', 'Data', 'Valor', 'Itens'];
    const rows = ordensFiltradas.map(o => [
      o.numero_os,
      o.tecnico?.nome || '-',
      o.status,
      o.data_execucao || '-',
      o.valor_total_calculado?.toFixed(2) || '0.00',
      o.itens?.length || 0,
    ]);
    exportToPDF('Relatório de Ordens de Serviço', headers, rows, 'ordens_servico');
    addToast('success', 'Exportado para PDF');
  };

  if (id && ordemSelecionada) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-medium text-[var(--text-h)]">
            Ordem de Serviço
          </h1>
          <button
            onClick={() => navigate('/ordens')}
            className="p-2 hover:bg-[var(--social-bg)] rounded transition-all duration-200"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
              <h2 className="font-medium mb-4">Detalhes</h2>
              <OrdemServicoForm
                ordem={ordemSelecionada}
                onSave={() => {
                  loadOrdemDetalhe(ordemSelecionada.id);
                  loadData();
                  addToast('success', 'Ordem atualizada com sucesso');
                }}
                onCancel={() => navigate('/ordens')}
              />
            </div>

            {ordemSelecionada.print_os_url && (
              <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
                <h2 className="font-medium mb-4">Print da OS</h2>
                <img
                  src={getPrintUrl(ordemSelecionada.id) || ordemSelecionada.print_os_url}
                  alt="Print da OS"
                  className="w-full rounded"
                />
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
              <h2 className="font-medium mb-4">Itens</h2>
              {ordemSelecionada.itens && ordemSelecionada.itens.length > 0 ? (
                <div className="space-y-2">
                  {ordemSelecionada.itens.map((item) => (
                    <div key={item.id} className="p-3 bg-[var(--code-bg)] rounded flex justify-between items-center">
                      <div>
                        <p className="font-medium text-[var(--text-h)]">{item.servico?.nome_servico}</p>
                        <p className="text-sm text-[var(--text)]">
                          Qtd: {item.quantidade} × R$ {item.valor_unitario_aplicado.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-[var(--text-h)]">
                          R$ {(item.quantidade * item.valor_unitario_aplicado).toFixed(2)}
                        </p>
                        <span className="text-xs px-2 py-0.5 bg-[var(--social-bg)] rounded">
                          {item.origem_valor === 'EXCECAO_TECNICO' ? 'Exceção' : 'Tabela'}
                        </span>
                      </div>
                    </div>
                  ))}
                  <div className="p-3 border-t border-[var(--border)]">
                    <div className="flex justify-between items-center font-bold">
                      <span>Total</span>
                      <span className="text-[var(--accent)]">
                        R$ {ordemSelecionada.valor_total_calculado?.toFixed(2) || '0.00'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[var(--text)]">Nenhum item adicionado</p>
              )}
            </div>

            <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
              <h2 className="font-medium mb-4">Histórico</h2>
              <OrdemTimeline historico={ordemSelecionada.historico || []} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-medium text-[var(--text-h)]">
          Ordens de Serviço
        </h1>
        <div className="flex gap-2">
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-3 py-2 border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
            title="Atualizar"
          >
            <RefreshCw size={16} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>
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
                onClick={exportarOrdensExcel}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--social-bg)] rounded-t-lg"
              >
                <FileSpreadsheet size={14} />
                Exportar Excel
              </button>
              <button
                onClick={exportarOrdensPDF}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--social-bg)] rounded-b-lg"
              >
                <FileText size={14} />
                Exportar PDF
              </button>
            </div>
          </div>
          <button
            onClick={() => setMostrarForm(!mostrarForm)}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200"
          >
            <Plus size={16} />
            Nova OS
          </button>
        </div>
      </div>

      {mostrarForm && (
        <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
          <h2 className="font-medium mb-4">Nova Ordem de Serviço</h2>
          <OrdemServicoForm
            onSave={() => {
              setMostrarForm(false);
              loadData();
              addToast('success', 'Ordem criada com sucesso');
            }}
            onCancel={() => setMostrarForm(false)}
          />
        </div>
      )}

      <div className="card p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={18} />
          <span className="font-medium">Filtros</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text)]" />
            <input
              type="text"
              placeholder="Buscar OS..."
              value={filtros.busca}
              onChange={(e) => setFiltros({ ...filtros, busca: e.target.value })}
              className="input pl-9"
            />
          </div>
          <select
            value={filtros.tecnico_id}
            onChange={(e) => setFiltros({ ...filtros, tecnico_id: e.target.value })}
            className="input"
          >
            <option value="">Todos os técnicos</option>
            {tecnicos.map((t) => (
              <option key={t.id} value={t.id}>{t.nome}</option>
            ))}
          </select>
          <select
            value={filtros.status}
            onChange={(e) => setFiltros({ ...filtros, status: e.target.value as StatusOrdem })}
            className="input"
          >
            <option value="">Todos os status</option>
            <option value="RECEBIDA">Recebida</option>
            <option value="AGUARDANDO_CLASSIFICACAO">Aguardando Classificação</option>
            <option value="VALIDADA">Validada</option>
            <option value="CALCULADA">Calculada</option>
            <option value="FECHADA">Fechada</option>
            <option value="CANCELADA">Cancelada</option>
          </select>
          <select
            value={filtros.tipo_vinculo}
            onChange={(e) => setFiltros({ ...filtros, tipo_vinculo: e.target.value as 'CLT' | 'TERCEIRO'})}
            className="input"
          >
            <option value="">Todos os vínculos</option>
            <option value="CLT">CLT</option>
            <option value="COMISSIONADO">Comissionado</option>
            <option value="TERCEIRO">Terceiro</option>
          </select>
          <input
            type="date"
            value={filtros.data_inicio}
            onChange={(e) => setFiltros({ ...filtros, data_inicio: e.target.value })}
            className="input"
          />
          <input
            type="date"
            value={filtros.data_fim}
            onChange={(e) => setFiltros({ ...filtros, data_fim: e.target.value })}
            className="input"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : pagination.paginatedItems.length === 0 ? (
        <EmptyView 
          title="Nenhuma ordem encontrada"
          message="Tente ajustar os filtros ou crie uma nova ordem"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pagination.paginatedItems.map((ordem) => (
              <OrdemServicoCard
                key={ordem.id}
                ordem={ordem}
                onClick={() => navigate(`/ordens/${ordem.id}`)}
              />
            ))}
          </div>
          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            onPageChange={pagination.goToPage}
          />
        </>
      )}
    </div>
  );
}
