import { ResumoProducao } from '../../services/calculoProducaoService';
import { DollarSign, Users, Briefcase } from 'lucide-react';

interface ResumoProducaoCardsProps {
  resumo: ResumoProducao;
}

export function ResumoProducaoCards({ resumo }: ResumoProducaoCardsProps) {
  const margem = resumo.total_receita_bruta > 0 
    ? ((resumo.total_lucro_liquido / resumo.total_receita_bruta) * 100).toFixed(1) 
    : '0.0';

  return (
    <div className="space-y-4">
      {/* Cards Principais Executivos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* RECEITA BRUTA */}
        <div className="p-5 bg-gradient-to-br from-indigo-500/10 to-indigo-600/5 border border-indigo-200 dark:border-indigo-800/50 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 opacity-10">
            <DollarSign size={100} />
          </div>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg">
              <DollarSign size={20} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <span className="text-sm font-semibold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">Receita Bruta (Operadora)</span>
          </div>
          <p className="text-3xl font-black text-indigo-700 dark:text-indigo-400">
            R$ {(resumo.total_receita_bruta || 0).toFixed(2)}
          </p>
        </div>

        {/* CUSTO TÉCNICOS */}
        <div className="p-5 bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-200 dark:border-red-800/50 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 opacity-10">
            <Users size={100} />
          </div>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/50 rounded-lg">
              <Users size={20} className="text-red-600 dark:text-red-400" />
            </div>
            <span className="text-sm font-semibold uppercase tracking-wider text-red-800 dark:text-red-300">Custo Total (Folha/PIX)</span>
          </div>
          <p className="text-3xl font-black text-red-600 dark:text-red-400">
            - R$ {(resumo.total_geral || 0).toFixed(2)}
          </p>
        </div>

        {/* LUCRO LÍQUIDO */}
        <div className="p-5 bg-gradient-to-br from-emerald-500/20 to-green-600/10 border border-emerald-300 dark:border-emerald-800/50 rounded-2xl shadow-md relative overflow-hidden">
          <div className="absolute -right-4 -top-4 opacity-10">
            <Briefcase size={100} />
          </div>
          <div className="flex justify-between items-start mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg shadow-sm">
                <Briefcase size={20} className="text-emerald-700 dark:text-emerald-400" />
              </div>
              <span className="text-sm font-extrabold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">Lucro Líquido</span>
            </div>
            <span className="px-3 py-1 bg-emerald-500 text-white text-xs font-bold rounded-full shadow-sm">
              Margem: {margem}%
            </span>
          </div>
          <p className="text-4xl font-black text-emerald-700 dark:text-emerald-400 tracking-tight">
            R$ {(resumo.total_lucro_liquido || 0).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Sub-cards de Divisão do Custo Funcionario */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 opacity-80 mt-2">
        <div className="p-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl flex justify-between items-center" title="Apenas métrica de produção. Não deduzido do Lucro.">
          <span className="text-xs font-medium text-[var(--text)] uppercase">Prod. CLT (Fixo)</span>
          <span className="text-sm font-bold text-blue-600 dark:text-blue-400">R$ {(resumo.total_clt || 0).toFixed(2)}</span>
        </div>
        <div className="p-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl flex justify-between items-center" title="Valor a ser somado no Custo Variável">
          <span className="text-xs font-medium text-[var(--text)] uppercase">Custo Comiss.</span>
          <span className="text-sm font-bold text-amber-600 dark:text-amber-400">R$ {(resumo.total_comissionado || 0).toFixed(2)}</span>
        </div>
        <div className="p-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl flex justify-between items-center">
          <span className="text-xs font-medium text-[var(--text)] uppercase">Custo Terceiros</span>
          <span className="text-sm font-bold text-orange-600 dark:text-orange-400">R$ {(resumo.total_terceiros || 0).toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
