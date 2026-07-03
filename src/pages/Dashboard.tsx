import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { tecnicosService } from '../services/tecnicosService';
import { ordensServicoService } from '../services/ordensServicoService';
import { servicosConfigService } from '../services/servicosConfigService';
import { calculoProducaoService } from '../services/calculoProducaoService';
import { useToast } from '../components/ui/Toast';
import { useAutoRefresh, StorageEventType } from '../hooks/useAutoRefresh';
import { ProductionChart, StatusPieChart, TecnicoProducaoChart, MetricasCards } from '../components/ui/Charts';
import { 
  ClipboardList, 
  Users, 
  Settings, 
  BarChart3, 
  ArrowRight,
  TrendingUp,
  Clock,
  Wrench,
  DollarSign,
  Calendar,
  CheckCircle2,
  Calculator,
  AlertCircle,
  FileSpreadsheet,
  FileText,
  Download
} from 'lucide-react';

interface DashboardStats {
  totalOrdens: number;
  ordensPendentes: number;
  ordensCalculadas: number;
  ordensFechadas: number;
  totalTecnicos: number;
  tecnicosAtivos: number;
  totalServicos: number;
  servicosAtivos: number;
  producaoMes: number;
  producaoMesAnterior: number;
  receitaMes: number;
  lucroMes: number;
  custoCLT: number;
  custoTotal: number;
  ordensHoje: number;
}

interface DashboardCardStat {
  label: string;
  value: string;
  alert?: boolean;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

const formatNumber = (value: number) => {
  return new Intl.NumberFormat('pt-BR').format(value);
};

export function Dashboard() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [ordens, setOrdens] = useState<any[]>([]);
  const [tecnicos, setTecnicos] = useState<any[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalOrdens: 0,
    ordensPendentes: 0,
    ordensCalculadas: 0,
    ordensFechadas: 0,
    totalTecnicos: 0,
    tecnicosAtivos: 0,
    totalServicos: 0,
    servicosAtivos: 0,
    producaoMes: 0,
    producaoMesAnterior: 0,
    receitaMes: 0,
    lucroMes: 0,
    custoCLT: 0,
    custoTotal: 0,
    ordensHoje: 0,
  });

  const loadStats = useCallback(async () => {
    try {
      const [allTecnicos, allServicos, allOrdens] = await Promise.all([
        tecnicosService.getAll(),
        servicosConfigService.getAllServicos(),
        ordensServicoService.getAll(),
      ]);

      const hoje = new Date().toISOString().split('T')[0];
      const primeiroDiaMes = new Date();
      primeiroDiaMes.setDate(1);
      const primeiroDiaMesStr = primeiroDiaMes.toISOString().split('T')[0];

      const ordensFechadas = allOrdens.filter(o => o.status?.toUpperCase() === 'FECHADA');
      const ordensCalculadas = allOrdens.filter(o => o.status?.toUpperCase() === 'CALCULADA');
      const ordensPendentes = allOrdens.filter(o => {
        const status = o.status?.toUpperCase();
        return status && ['RECEBIDA', 'AGUARDANDO_CLASSIFICACAO', 'VALIDADA'].includes(status);
      });
      const ordensHoje = allOrdens.filter(o => o.data_execucao === hoje);

      // Calculo financeiro considera tanto ordens CALCULADAS quanto FECHADAS
      const ordensFinanceiras = allOrdens.filter(o => {
        const status = o.status?.toUpperCase();
        return status === 'FECHADA' || status === 'CALCULADA';
      });
      const ordensMes = ordensFinanceiras.filter(o => o.data_execucao >= primeiroDiaMesStr);
      const resumoMes = await calculoProducaoService.calcularProducao(undefined, primeiroDiaMesStr, undefined, ordensMes);

      const producaoMes = resumoMes.total_geral;
      const receitaMes = resumoMes.total_receita_bruta;
      const lucroMes = resumoMes.total_lucro_liquido;
      const custoCLT = resumoMes.total_clt;
      const custoTotal = resumoMes.total_geral + resumoMes.total_clt;

      const mesAnterior = new Date();
      mesAnterior.setMonth(mesAnterior.getMonth() - 1);
      const primeiroDiaMesAnterior = mesAnterior.toISOString().split('T')[0];
      mesAnterior.setMonth(mesAnterior.getMonth() + 1);
      const ultimoDiaMesAnterior = new Date(mesAnterior);
      ultimoDiaMesAnterior.setDate(0);
      const ultimoDiaMesAnteriorStr = ultimoDiaMesAnterior.toISOString().split('T')[0];

      const ordensMesAnterior = ordensFinanceiras.filter(o => o.data_execucao >= primeiroDiaMesAnterior && o.data_execucao <= ultimoDiaMesAnteriorStr);
      const resumoMesAnterior = await calculoProducaoService.calcularProducao(undefined, primeiroDiaMesAnterior, ultimoDiaMesAnteriorStr, ordensMesAnterior);
      const producaoMesAnterior = resumoMesAnterior.total_geral;

      setStats({
        totalOrdens: allOrdens.length,
        ordensPendentes: ordensPendentes.length,
        ordensCalculadas: ordensCalculadas.length,
        ordensFechadas: ordensFechadas.length,
        totalTecnicos: allTecnicos.length,
        tecnicosAtivos: allTecnicos.filter(t => t.ativo).length,
        totalServicos: allServicos.length,
        servicosAtivos: allServicos.filter(s => s.ativo).length,
        producaoMes,
        producaoMesAnterior,
        receitaMes,
        lucroMes,
        custoCLT,
        custoTotal,
        ordensHoje: ordensHoje.length,
      });
      setOrdens(allOrdens);
      setTecnicos(allTecnicos);
    } catch (error) {
      console.error('[Dashboard:loadStats] Erro:', error);
      addToast('error', 'Erro ao carregar estatísticas');
    }
  }, [addToast]);

  useAutoRefresh({
    onUpdate: (key: StorageEventType) => {
      if (['ORDENS', 'TECNICOS', 'SERVICOS'].includes(key)) {
        loadStats();
      }
    },
    enabled: true,
  });

  useEffect(() => {
    Promise.resolve().then(() => loadStats());
  }, [loadStats]);

  const cards = [
    {
      title: 'Ordens de Serviço',
      description: 'Gerencie as ordens de serviço recebidas e calculadas',
      icon: ClipboardList,
      path: '/ordens',
      color: 'from-blue-500 to-blue-600',
      stats: [
        { label: 'Total', value: formatNumber(stats.totalOrdens) },
        { label: 'Hoje', value: formatNumber(stats.ordensHoje) },
        { label: 'Pendentes', value: formatNumber(stats.ordensPendentes), alert: stats.ordensPendentes > 0 },
      ],
    },
    {
      title: 'Técnicos',
      description: 'Cadastre e gerencie os técnicos',
      icon: Users,
      path: '/tecnicos',
      color: 'from-green-500 to-green-600',
      stats: [
        { label: 'Total', value: formatNumber(stats.totalTecnicos) },
        { label: 'Ativos', value: formatNumber(stats.tecnicosAtivos) },
      ],
    },
    {
      title: 'Configurações',
      description: 'Configure serviços e exceções',
      icon: Settings,
      path: '/configuracoes',
      color: 'from-purple-500 to-purple-600',
      stats: [
        { label: 'Serviços', value: formatNumber(stats.totalServicos) },
        { label: 'Ativos', value: formatNumber(stats.servicosAtivos) },
      ],
    },
    {
      title: 'Financeiro',
      description: 'Resumo de Receita, Lucro e Pagamentos',
      icon: DollarSign,
      path: '/producao',
      color: 'from-emerald-500 to-emerald-600',
      stats: [
        { label: 'Lucro Líquido', value: formatCurrency(stats.lucroMes) },
        { label: 'Receita Oper.', value: formatCurrency(stats.receitaMes) },
        { label: 'Custo Terc+Com', value: formatCurrency(stats.producaoMes) },
        { label: 'Ref. CLT', value: formatCurrency(stats.custoCLT) },
      ],
    },
  ];

  const getVariation = () => {
    if (stats.producaoMesAnterior === 0) return 0;
    return ((stats.producaoMes - stats.producaoMesAnterior) / stats.producaoMesAnterior) * 100;
  };

  const variation = getVariation();

  return (
    <div className="space-y-6" role="region" aria-label="Visão Geral do Dashboard">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 id="dashboard-title">Dashboard</h1>
          <p className="text-[var(--text)] mt-1">
            Visão geral do sistema de controle de ordens de serviço
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-[var(--text)]" aria-live="polite">
          <Calendar size={16} aria-hidden="true" />
          <span>{new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <button
              key={card.path}
              id={`dashboard-card-${index}`}
              aria-label={`Acessar página de ${card.title}`}
              onClick={() => navigate(card.path)}
              className="card card-interactive p-5 text-left group focus-ring block w-full"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div aria-hidden="true" className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center mb-4 shadow-md group-hover:shadow-lg transition-transform duration-300 group-hover:scale-110`}>
                <Icon size={22} className="text-white" />
              </div>
              <h3 className="font-semibold text-[var(--text-h)] mb-1">{card.title}</h3>
              <p className="text-sm text-[var(--text)] mb-4 line-clamp-2">{card.description}</p>
              
              <div className="space-y-2">
                {card.stats?.map((stat: DashboardCardStat, idx: number) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span className="text-[var(--text)]">{stat.label}</span>
                    <span className={`font-semibold ${stat.alert ? 'text-[var(--warning)]' : 'text-[var(--text-h)]'}`}>
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
              
              <div className="flex items-center gap-1.5 text-[var(--accent)] text-sm font-medium mt-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-[-8px] group-hover:translate-x-0">
                Acessar <ArrowRight size={14} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
              <TrendingUp size={18} className="text-emerald-600" />
            </div>
            <h2>Lucratividade do Mês</h2>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                {formatCurrency(stats.lucroMes)}
              </p>
              <div className={`flex items-center gap-1.5 text-sm mt-2 ${variation >= 0 ? 'text-[var(--success)]' : 'text-[var(--error)]'}`}>
                {variation >= 0 ? <TrendingUp size={14} /> : <TrendingUp size={14} className="rotate-180" />}
                <span className="font-medium">{variation >= 0 ? '+' : ''}{variation.toFixed(1)}%</span>
                <span className="text-[var(--text)]">vs mês anterior</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[var(--border)]">
              <div className="text-center p-3 rounded-lg bg-[var(--success-bg)]">
                <CheckCircle2 size={18} className="text-[var(--success)] mx-auto mb-1.5" />
                <p className="text-xs text-[var(--text)]">Fechadas</p>
                <p className="text-lg font-bold text-[var(--success)]">{stats.ordensFechadas}</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-[var(--warning-bg)]">
                <Calculator size={18} className="text-[var(--warning)] mx-auto mb-1.5" />
                <p className="text-xs text-[var(--text)]">Calculadas</p>
                <p className="text-lg font-bold text-[var(--warning)]">{stats.ordensCalculadas}</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-[var(--info-bg)]">
                <AlertCircle size={18} className="text-[var(--info)] mx-auto mb-1.5" />
                <p className="text-xs text-[var(--text)]">Pendentes</p>
                <p className="text-lg font-bold text-[var(--info)]">{stats.ordensPendentes}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-lg bg-[var(--accent-bg)] flex items-center justify-center">
              <Clock size={18} className="text-[var(--accent)]" />
            </div>
            <h2>Status das Ordens</h2>
          </div>
          <div className="space-y-3.5">
            <StatusBar 
              label="Recebidas" 
              count={stats.totalOrdens - stats.ordensFechadas - stats.ordensCalculadas - stats.ordensPendentes} 
              total={stats.totalOrdens} 
              color="bg-gray-400"
            />
            <StatusBar 
              label="Pendentes" 
              count={stats.ordensPendentes} 
              total={stats.totalOrdens} 
              color="bg-[var(--warning)]"
            />
            <StatusBar 
              label="Calculadas" 
              count={stats.ordensCalculadas} 
              total={stats.totalOrdens} 
              color="bg-[var(--info)]"
            />
            <StatusBar 
              label="Fechadas" 
              count={stats.ordensFechadas} 
              total={stats.totalOrdens} 
              color="bg-[var(--success)]"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MiniStatCard 
          icon={ClipboardList}
          label="Ordens Hoje"
          value={stats.ordensHoje}
          color="text-blue-500"
          bgColor="bg-blue-50 dark:bg-blue-900/20"
        />
        <MiniStatCard 
          icon={Users}
          label="Técnicos Ativos"
          value={stats.tecnicosAtivos}
          color="text-green-500"
          bgColor="bg-green-50 dark:bg-green-900/20"
        />
        <MiniStatCard 
          icon={Wrench}
          label="Serviços Ativos"
          value={stats.servicosAtivos}
          color="text-purple-500"
          bgColor="bg-purple-50 dark:bg-purple-900/20"
        />
        <MiniStatCard 
          icon={DollarSign}
          label="Valor Médio/OS"
          value={stats.ordensFechadas > 0 ? (stats.producaoMes / stats.ordensFechadas) : 0}
          format="currency"
          color="text-orange-500"
          bgColor="bg-orange-50 dark:bg-orange-900/20"
        />
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--text-h)]">Análises e Métricas</h2>
        <MetricasCards ordens={ordens} />
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ProductionChart ordens={ordens} />
          <StatusPieChart ordens={ordens} />
        </div>

        <TecnicoProducaoChart ordens={ordens} tecnicos={tecnicos} />
      </div>
    </div>
  );
}

function StatusBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="text-[var(--text)]">{label}</span>
        <span className="font-semibold text-[var(--text-h)]">{count}</span>
      </div>
      <div className="h-2.5 bg-[var(--code-bg)] rounded-full overflow-hidden">
        <div 
          className={`h-full ${color} transition-all duration-700 ease-out rounded-full`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function MiniStatCard({ icon: Icon, label, value, format, color, bgColor }: { icon: React.ComponentType<{ size?: number; className?: string }>; label: string; value: number; format?: string; color: string; bgColor: string }) {
  const displayValue = format === 'currency' 
    ? formatCurrency(value)
    : formatNumber(value);
    
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg ${bgColor} flex items-center justify-center flex-shrink-0`}>
        <Icon size={18} className={color} />
      </div>
      <div>
        <p className="text-xs text-[var(--text)]">{label}</p>
        <p className="text-xl font-bold text-[var(--text-h)]">{displayValue}</p>
      </div>
    </div>
  );
}
