import { Servico } from '../../types';
import { Check } from 'lucide-react';

interface ServicoSelecionavelListProps {
  servicos: Servico[];
  selecionados: string[];
  onToggle: (servicoId: string) => void;
}

export function ServicoSelecionavelList({ servicos, selecionados, onToggle }: ServicoSelecionavelListProps) {
  if (servicos.length === 0) {
    return (
      <div className="p-4 text-center text-[var(--text)] bg-[var(--code-bg)] rounded">
        Nenhum serviço ativo disponível
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {servicos.map((servico, index) => {
        const isSelected = selecionados.includes(servico.id);
        return (
          <button
            key={servico.id}
            type="button"
            onClick={() => onToggle(servico.id)}
            className={`
              w-full flex items-center justify-between p-3 rounded-lg border transition-all duration-200
              ${isSelected 
                ? 'border-[var(--accent)] bg-[var(--accent-bg)]' 
                : 'border-[var(--border)] hover:border-[var(--accent)]'
              }
            `}
          >
            <div className="flex items-center gap-3 text-left">
              <span className="text-sm font-medium text-[var(--text)] w-6">
                {index + 1}.
              </span>
              <div>
                <p className="font-medium text-[var(--text-h)]">{servico.nome_servico}</p>
                {servico.codigo_servico && (
                  <p className="text-xs text-[var(--text)]">{servico.codigo_servico}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="text-right">
                <p className="text-[var(--text)]">CLT: R$ {servico.valor_clt.toFixed(2)}</p>
                <p className="text-[var(--text)]">TERC: R$ {servico.valor_terceiro.toFixed(2)}</p>
              </div>
              {isSelected && (
                <div className="w-6 h-6 flex items-center justify-center bg-[var(--accent)] text-white rounded">
                  <Check size={14} />
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
