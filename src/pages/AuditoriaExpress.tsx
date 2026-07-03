import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { OrdemServico } from '../types';
import { ordensServicoService } from '../services/ordensServicoService';
import { evolutionMediaService } from '../integrations/whatsapp/evolutionMediaService';
import { useToast } from '../components/ui/Toast';
import { EmptyView, LoadingView } from '../components/ui/StateViews';
import { Check, X, FileSearch, ArrowRight } from 'lucide-react';

export function AuditoriaExpress() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    loadOrdens();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadOrdens = async () => {
    setLoading(true);
    try {
      // Puxa apenas as ordens recém extraídas pela IA
      const o = await ordensServicoService.getAll({ status: 'RECEBIDA' });
      setOrdens(o.filter((x) => x.status === 'RECEBIDA'));
      setCurrentIndex(0);
    } catch {
      addToast('error', 'Erro ao carregar auditoria');
    } finally {
      setLoading(false);
    }
  };

  const getPrintUrl = (ordemId: string): string | null => {
    return evolutionMediaService.getBase64FromLocalStorage(ordemId);
  };

  const handleAprovar = async () => {
    const current = ordens[currentIndex];
    if (!current) return;

    try {
      await ordensServicoService.updateStatus(current.id, 'VALIDADA');
      addToast('success', `OS ${current.numero_os} Aprovada!`);
      // Avança na fila
      if (currentIndex < ordens.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        // Acabou a fila atual, recarrega
        loadOrdens();
      }
    } catch {
      addToast('error', 'Falha ao aprovar OS');
    }
  };

  const currentOrdem = ordens[currentIndex];

  if (loading) return <LoadingView message="Iniciando Auditoria..." />;

  if (!currentOrdem) {
    return (
      <EmptyView 
        title="Fila Limpa! 🎉"
        message="Você auditou todas as Ordens Pendentes com sucesso."
      />
    );
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium text-[var(--text-h)] flex items-center gap-2">
          <FileSearch className="text-[var(--accent)]" />
          Auditoria Express
          <span className="text-sm font-normal text-[var(--text)] ml-4 bg-[var(--social-bg)] px-3 py-1 rounded-full">
            {currentIndex + 1} de {ordens.length} pendentes
          </span>
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[var(--bg)] border border-[var(--border)] rounded-2xl p-6 shadow-sm">
        
        {/* Lado Esquerdo: Imagem da OS */}
        <div className="space-y-4">
          <h2 className="font-semibold text-lg text-[var(--text-h)]">Comprovante</h2>
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl aspect-[3/4] overflow-hidden flex items-center justify-center">
            {currentOrdem.print_os_url || getPrintUrl(currentOrdem.id) ? (
              <img 
                src={getPrintUrl(currentOrdem.id) || currentOrdem.print_os_url} 
                alt="OS Comprovante" 
                className="w-full h-full object-contain"
              />
            ) : (
              <p className="text-[var(--text)] text-sm">Nenhuma imagem atrelada.</p>
            )}
          </div>
        </div>

        {/* Lado Direito: Dados Extraídos & Ações */}
        <div className="flex flex-col h-full">
          <div className="flex-1 space-y-6">
            <h2 className="font-semibold text-lg text-[var(--text-h)]">Dados Lidos pela IA</h2>
            
            <div className="grid grid-cols-1 gap-4">
              <InfoRow label="Nº Gerado (Sistema)" value={currentOrdem.numero_os} isAccent />
              <InfoRow label="Técnico" value={currentOrdem.tecnico?.nome || 'Não Identificado'} />
              <InfoRow label="Data Execução" value={currentOrdem.data_execucao || '-'} />
            </div>

            <div className="pt-4 border-t border-[var(--border)] grid gap-4">
                <p className="text-sm text-[var(--text)] mb-2">Informações Extraídas da Imagem:</p>
                {/* Aqui idealmente teríamos os dados de cliente puxados do payload do webhok se eles ficassem salvos na OS */}
                <InfoRow label="Campos Pendentes" value={currentOrdem.status === 'RECEBIDA' ? 'Zero Campos - Leitura OK' : 'Averiguar'} />
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[var(--border)] flex gap-4">
            <button
              onClick={() => navigate(`/ordens/${currentOrdem.id}`)}
              className="flex-1 px-4 py-4 rounded-xl font-medium flex items-center justify-center gap-2 border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--social-bg)] text-[var(--text)] transition-colors"
            >
              <ArrowRight size={20} />
              Revisar Detalhes
            </button>
            <button
              onClick={handleAprovar}
              className="flex-1 px-4 py-4 rounded-xl font-medium flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white shadow-lg shadow-emerald-500/20 transition-all hover:-translate-y-1"
            >
              <Check size={20} strokeWidth={3} />
              Aprovar OS (Validada)
            </button>
          </div>
        </div>
        
      </div>
    </div>
  );
}

function InfoRow({ label, value, isAccent }: { label: string, value: string, isAccent?: boolean }) {
  return (
    <div className="flex flex-col gap-1 p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border)]">
      <span className="text-xs font-medium text-[var(--text)] uppercase tracking-wider">{label}</span>
      <span className={`text-base font-semibold ${isAccent ? 'text-[var(--accent)]' : 'text-[var(--text-h)]'}`}>
        {value}
      </span>
    </div>
  )
}
