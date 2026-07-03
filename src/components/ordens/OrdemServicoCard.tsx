import { OrdemServico, StatusOrdem } from '../../types';
import { Calendar, User, DollarSign, Image } from 'lucide-react';

interface OrdemServicoCardProps {
  ordem: OrdemServico;
  onClick?: () => void;
}

const statusConfig: Record<StatusOrdem, { label: string; className: string }> = {
  RECEBIDA: { label: 'Recebida', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  AGUARDANDO_CLASSIFICACAO: { label: 'Aguardando Classificação', className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
  VALIDADA: { label: 'Validada', className: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' },
  CALCULADA: { label: 'Calculada', className: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' },
  FECHADA: { label: 'Fechada', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  CANCELADA: { label: 'Cancelada', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
};

export function OrdemServicoCard({ ordem, onClick }: OrdemServicoCardProps) {
  const status = statusConfig[ordem.status] || statusConfig.RECEBIDA;

  return (
    <div 
      onClick={onClick}
      className={`
        bg-[var(--bg)] border border-[var(--border)] rounded-lg p-4 
        hover:border-[var(--accent)] hover:shadow-[var(--shadow)] 
        transition-all duration-200 cursor-pointer
        ${onClick ? '' : ''}
      `}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="font-medium text-[var(--text-h)] text-lg">{ordem.numero_os}</h3>
          <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${status.className}`}>
            {status.label}
          </span>
        </div>
        {ordem.valor_total_calculado !== undefined && ordem.valor_total_calculado > 0 && (
          <div className="flex items-center gap-1 text-[var(--accent)] font-semibold">
            <DollarSign size={16} />
            <span>{ordem.valor_total_calculado.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div className="space-y-2 text-sm text-[var(--text)]">
        {ordem.tecnico && (
          <div className="flex items-center gap-2">
            <User size={14} />
            <span>{ordem.tecnico.nome}</span>
            <span className="text-xs px-2 py-0.5 bg-[var(--code-bg)] rounded">
              {ordem.tecnico.tipo_vinculo}
            </span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Calendar size={14} />
          <span>{new Date(ordem.data_execucao).toLocaleDateString('pt-BR')}</span>
        </div>
        {ordem.print_os_url && (
          <div className="flex items-center gap-2">
            <Image size={14} />
            <span className="text-xs">Possui print</span>
          </div>
        )}
      </div>
    </div>
  );
}
