import { HistoricoOrdem } from '../../types';
import { Circle, Clock, CheckCircle, XCircle, AlertCircle, Image, Send, Calculator, Edit } from 'lucide-react';

interface OrdemTimelineProps {
  historico: HistoricoOrdem[];
}

const eventoConfig: Record<string, { icon: React.ElementType; label: string; className: string }> = {
  CRIADA: { icon: Circle, label: 'Ordem Criada', className: 'text-blue-500' },
  IMAGEM_RECEBIDA: { icon: Image, label: 'Imagem Recebida', className: 'text-purple-500' },
  LISTA_ENVIADA: { icon: Send, label: 'Lista Enviada', className: 'text-orange-500' },
  SERVICOS_SELECIONADOS: { icon: CheckCircle, label: 'Serviços Selecionados', className: 'text-green-500' },
  CALCULADA: { icon: Calculator, label: 'Ordem Calculada', className: 'text-emerald-500' },
  VALIDADA: { icon: CheckCircle, label: 'Ordem Validada', className: 'text-teal-500' },
  FECHADA: { icon: CheckCircle, label: 'Ordem Fechada', className: 'text-green-600' },
  CANCELADA: { icon: XCircle, label: 'Ordem Cancelada', className: 'text-red-500' },
  ATUALIZADA: { icon: Edit, label: 'Ordem Atualizada', className: 'text-yellow-500' },
  ITEM_ADICIONADO: { icon: Circle, label: 'Item Adicionado', className: 'text-blue-400' },
  ITEM_REMOVIDO: { icon: Circle, label: 'Item Removido', className: 'text-red-400' },
  REVISAO_SOLICITADA: { icon: AlertCircle, label: 'Revisão Solicitada', className: 'text-yellow-600' },
  CONFIRMADA: { icon: CheckCircle, label: 'Confirmada', className: 'text-green-500' },
};

export function OrdemTimeline({ historico }: OrdemTimelineProps) {
  if (historico.length === 0) {
    return (
      <div className="p-4 text-center text-[var(--text)] bg-[var(--code-bg)] rounded">
        Nenhum evento registrado
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-[var(--border)]" />
      
      <div className="space-y-4">
        {historico.map((item) => {
          const config = eventoConfig[item.evento] || eventoConfig.CRIADA;
          const Icon = config.icon;
          
          return (
            <div key={item.id} className="relative flex gap-4 pl-8">
              <div className={`
                absolute left-2 w-4 h-4 rounded-full border-2 border-[var(--bg)] 
                ${config.className} bg-current z-10
              `}>
                <Icon size={16} className="text-white" />
              </div>
              
              <div className="flex-1 p-3 bg-[var(--code-bg)] rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-[var(--text-h)] text-sm">
                    {config.label}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-[var(--text)]">
                    <Clock size={12} />
                    {new Date(item.criado_em).toLocaleString('pt-BR')}
                  </div>
                </div>
                <p className="text-sm text-[var(--text)]">{item.descricao}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
