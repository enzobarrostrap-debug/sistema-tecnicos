import { useState, useEffect, useCallback } from 'react';
import { Tecnico } from '../types';
import { tecnicosService } from '../services/tecnicosService';
import { ordensServicoService } from '../services/ordensServicoService';
import { calculoProducaoService, ResumoProducao } from '../services/calculoProducaoService';
import { ResumoProducaoCards } from '../components/producao/ResumoProducaoCards';
import { useToast } from '../components/ui/Toast';
import { LoadingView, EmptyView } from '../components/ui/StateViews';
import { Table } from '../components/ui/Table';
import { TableSkeleton } from '../components/ui/Skeleton';
import { useAutoRefresh, StorageEventType } from '../hooks/useAutoRefresh';
import { BarChart3, Filter, Download, FileSpreadsheet, FileText, Banknote, Copy, X, RefreshCw, Loader2 } from 'lucide-react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';

export function Producao() {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [resumo, setResumo] = useState<ResumoProducao>({
    total_geral: 0,
    total_clt: 0,
    total_terceiros: 0,
    total_comissionado: 0,
    total_receita_bruta: 0,
    total_lucro_liquido: 0,
    por_tecnico: [],
  });
  const [filtros, setFiltros] = useState({
    tecnico_id: '',
    data_inicio: '',
    data_fim: '',
  });
  
  const [modalPixOpen, setModalPixOpen] = useState(false);
  const [pixText, setPixText] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  const gerarTextoPix = () => {
    let folha = `💰 FOLHA DE PAGAMENTO PIX 💰\n\n`;
    
    // Filtramos quem realmente produziu dinheiro
    const devedores = resumo.por_tecnico.filter(t => t.total > 0);
    
    if(devedores.length === 0){
      addToast('warning', 'A folha não possui saldos a repassar.');
      return;
    }

    let total = 0;
    devedores.forEach((t, i) => {
      const tecReal = tecnicos.find(tec => tec.id === t.tecnico_id);
      const chave = tecReal?.chave_pix || 'CHAVE NÃO CADASTRADA NO RH';
      folha += `${i + 1}. ${t.tecnico_nome} (${t.tipo_vinculo})\n`;
      folha += `CHAVE: ${chave}\n`;
      folha += `VALOR: R$ ${t.total.toFixed(2)}\n\n`;
      total += t.total;
    });

    folha += `--------------------------\n`;
    folha += `TOTAL DA FOLHA: R$ ${total.toFixed(2)}`;
    
    setPixText(folha);
    setModalPixOpen(true);
  };

  const copiarPixText = () => {
    navigator.clipboard.writeText(pixText);
    addToast('success', 'Folha copiada para a Área de Transferência!');
  };

  const baixarTxtPix = () => {
    const blob = new Blob([pixText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Folha_PIX_${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleExternalUpdate = useCallback((key: StorageEventType) => {
    if (['ORDENS', 'TECNICOS'].includes(key)) {
      console.log('[Producao] Atualizando dados...');
      calcularProducao();
    }
  }, []);

  useAutoRefresh({ onUpdate: handleExternalUpdate, enabled: true });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    calcularProducao();
  }, [filtros]);

  const loadData = async () => {
    setLoading(true);
    try {
      const t = await tecnicosService.getAll();
      setTecnicos(t);
    } catch {
      addToast('error', 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const calcularProducao = async () => {
    try {
      const ordens = await ordensServicoService.getOrdensParaProducao();
      const result = await calculoProducaoService.calcularProducao(
        filtros.tecnico_id || undefined,
        filtros.data_inicio || undefined,
        filtros.data_fim || undefined,
        ordens
      );
      setResumo(result);
    } catch {
      addToast('error', 'Erro ao calcular produção');
    }
  };

  const handleSincronizar = async () => {
    if (!confirm('Deseja sincronizar as receitas de todo o histórico? Isso atualizará o lucro de ordens passadas com base nos preços atuais.')) {
      return;
    }
    
    setIsSyncing(true);
    try {
      const result = await ordensServicoService.sincronizarTodaALucratividade();
      addToast('success', `${result.processadas} ordens sincronizadas com sucesso!`);
      await calcularProducao();
    } catch (error) {
      console.error(error);
      addToast('error', 'Erro durante a sincronização em massa');
    } finally {
      setIsSyncing(false);
    }
  };

  const exportarProducaoExcel = () => {
    const data = resumo.por_tecnico.map(t => ({
      Técnico: t.tecnico_nome,
      'Tipo Vínculo': t.tipo_vinculo,
      'Valor Total': t.total,
    }));
    exportToExcel(data, 'producao', 'Produção');
    addToast('success', 'Exportado para Excel');
  };

  const exportarProducaoPDF = () => {
    const headers = ['Técnico', 'Tipo Vínculo', 'Valor Total'];
    const rows = resumo.por_tecnico.map(t => [
      t.tecnico_nome,
      t.tipo_vinculo,
      `R$ ${t.total.toFixed(2)}`,
    ]);
    exportToPDF('Relatório de Produção', headers, rows, 'producao');
    addToast('success', 'Exportado para PDF');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BarChart3 size={28} className="text-[var(--accent)]" />
          <h1 className="text-2xl font-medium text-[var(--text-h)]">
            Produção
          </h1>
        </div>
        <div className="flex items-center gap-2">
          
          <button
            onClick={gerarTextoPix}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white font-medium rounded hover:opacity-90 transition-all duration-200 shadow-sm"
            title="Gerar Folha Mensal para o Financeiro"
          >
            <Banknote size={16} />
            <span className="hidden sm:inline">Folha PIX</span>
          </button>

          <button
            onClick={handleSincronizar}
            disabled={isSyncing}
            className={`flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-medium rounded hover:opacity-90 transition-all duration-200 shadow-sm ${isSyncing ? 'opacity-50 cursor-not-allowed' : ''}`}
            title="Sincronizar histórico de Receitas/Lucro"
          >
            {isSyncing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            <span className="hidden sm:inline">{isSyncing ? 'Sincronizando...' : 'Sincronizar'}</span>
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
              onClick={exportarProducaoExcel}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--social-bg)] rounded-t-lg"
            >
              <FileSpreadsheet size={14} />
              Exportar Excel
            </button>
            <button
              onClick={exportarProducaoPDF}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--social-bg)] rounded-b-lg"
            >
              <FileText size={14} />
              Exportar PDF
            </button>
           </div>
        </div>
      </div>
      </div>

      {/* MODAL DO GERADOR PIX */}
      {modalPixOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-[var(--bg-card)] border border-[var(--border)] w-full max-w-lg rounded-2xl shadow-xl overflow-hidden flex flex-col">
            <div className="p-4 border-b border-[var(--border)] flex justify-between items-center bg-[var(--bg)]">
              <h2 className="text-lg font-bold text-[var(--text-h)] flex items-center gap-2">
                <Banknote className="text-green-500"/>
                Emissão da Folha PIX
              </h2>
              <button 
                onClick={() => setModalPixOpen(false)}
                className="p-2 rounded-lg hover:bg-[var(--social-bg)] transition-colors"
                title="Fechar"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-4 bg-[var(--bg)]">
               <textarea 
                 value={pixText}
                 readOnly
                 className="w-full h-64 p-3 font-mono text-sm bg-[var(--code-bg)] text-[var(--text-h)] border border-[var(--border)] rounded-xl outline-none resize-none shadow-inner"
               />
               <div className="flex flex-col sm:flex-row gap-3 mt-4">
                  <button 
                    onClick={copiarPixText}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-[var(--accent)] text-white font-medium rounded-xl hover:opacity-90 transition-all shadow-sm"
                  >
                    <Copy size={18} />
                    Copiar
                  </button>
                  <button 
                    onClick={baixarTxtPix}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-[var(--social-bg)] text-[var(--text-h)] border border-[var(--border)] font-medium rounded-xl hover:bg-[var(--border)] transition-all shadow-sm"
                  >
                    <FileText size={18} />
                    Baixar TXT
                  </button>
               </div>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 border border-[var(--border)] rounded-lg bg-[var(--bg)]">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={18} />
          <span className="font-medium">Filtros</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select
            value={filtros.tecnico_id}
            onChange={(e) => setFiltros({ ...filtros, tecnico_id: e.target.value })}
            className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
          >
            <option value="">Todos os técnicos</option>
            {tecnicos.map((t) => (
              <option key={t.id} value={t.id}>{t.nome}</option>
            ))}
          </select>
          <input
            type="date"
            value={filtros.data_inicio}
            onChange={(e) => setFiltros({ ...filtros, data_inicio: e.target.value })}
            className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            placeholder="Data início"
          />
          <input
            type="date"
            value={filtros.data_fim}
            onChange={(e) => setFiltros({ ...filtros, data_fim: e.target.value })}
            className="p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            placeholder="Data fim"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <TableSkeleton rows={1} columns={3} />
          </div>
          <TableSkeleton rows={5} columns={3} />
        </div>
      ) : (
        <>
          <ResumoProducaoCards resumo={resumo} />

      <div className="card p-4">
        <h2 className="font-medium mb-4">Por Técnico</h2>
        {resumo.por_tecnico.length === 0 ? (
          <EmptyView title="Nenhum dado de produção" message="Ordens fechadas aparecerão aqui" />
        ) : (
          <Table
            data={resumo.por_tecnico.sort((a, b) => b.total - a.total)}
            columns={[
              { key: 'tecnico_nome', header: 'Técnico', sortable: true },
              { 
                key: 'tipo_vinculo', 
                header: 'Vínculo',
                render: (item) => (
                  <span className={`badge ${item.tipo_vinculo === 'CLT' ? 'badge-info' : item.tipo_vinculo === 'COMISSIONADO' ? 'badge-success' : 'badge-warning'}`}>
                    {item.tipo_vinculo === 'COMISSIONADO' ? 'Comissionado' : item.tipo_vinculo}
                  </span>
                )
              },
              { 
                key: 'quantidade_os', 
                header: 'Qtd OS', 
                render: (item) => <span className="text-[var(--text)]">{item.quantidade_os || 0}</span>
              },
              { 
                key: 'total_receita', 
                header: 'Receita Bruta', 
                render: (item) => (
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    R$ {(item.total_receita || 0).toFixed(2)}
                  </span>
                )
              },
              { 
                key: 'total', 
                header: 'Custo Empresa', 
                sortable: true,
                render: (item) => (
                  <span className="font-medium text-red-600 dark:text-red-400">
                    R$ {item.total.toFixed(2)}
                  </span>
                )
              },
              { 
                key: 'total_lucro', 
                header: 'Lucro', 
                sortable: true,
                render: (item) => {
                  const lucro = item.total_lucro || 0;
                  return (
                  <span className={`font-bold ${lucro >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    R$ {lucro.toFixed(2)}
                  </span>
                  );
                }
              },
            ]}
            keyExtractor={(item) => item.tecnico_id}
          />
        )}
      </div>
    </>
    )}
    </div>
  );
}
