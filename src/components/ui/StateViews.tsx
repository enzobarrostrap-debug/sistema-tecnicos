import { Loader2, AlertCircle, Inbox, RefreshCw } from 'lucide-react';

interface LoadingViewProps {
  message?: string;
}

export function LoadingView({ message = 'Carregando...' }: LoadingViewProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-[var(--text)] animate-fade-in">
      <div className="w-12 h-12 rounded-full bg-[var(--accent-bg)] flex items-center justify-center mb-4">
        <Loader2 size={24} className="animate-spin text-[var(--accent)]" />
      </div>
      <p className="text-[var(--text-h)] font-medium">{message}</p>
    </div>
  );
}

interface ErrorViewProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorView({ message, onRetry }: ErrorViewProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-[var(--text)] animate-fade-in">
      <div className="w-12 h-12 rounded-full bg-[var(--error-bg)] flex items-center justify-center mb-4">
        <AlertCircle size={24} className="text-[var(--error)]" />
      </div>
      <p className="text-[var(--text-h)] font-medium text-center mb-2">{message}</p>
      <p className="text-sm text-[var(--text)] mb-6 text-center max-w-md">
        Verifique sua conexão ou tente novamente mais tarde
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="btn btn-primary"
        >
          <RefreshCw size={16} />
          Tentar novamente
        </button>
      )}
    </div>
  );
}

interface EmptyViewProps {
  title?: string;
  message?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyView({ 
  title = 'Nenhum resultado', 
  message = 'Não há dados para exibir',
  icon,
  action
}: EmptyViewProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-[var(--text)] animate-fade-in">
      <div className="w-16 h-16 rounded-full bg-[var(--social-bg)] flex items-center justify-center mb-4">
        {icon || <Inbox size={28} className="text-[var(--text)] opacity-50" />}
      </div>
      <p className="text-[var(--text-h)] font-medium text-lg">{title}</p>
      <p className="text-sm text-[var(--text)] mt-1 mb-6">{message}</p>
      {action && <div>{action}</div>}
    </div>
  );
}
