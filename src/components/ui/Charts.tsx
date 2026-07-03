import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { OrdemServico, Tecnico } from '../../types';

interface ProductionChartProps {
  ordens: OrdemServico[];
}

const COLORS = ['#aa3bff', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6'];

export function ProductionChart({ ordens }: ProductionChartProps) {
  const getLast6Months = () => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: date.toLocaleDateString('pt-BR', { month: 'short' }),
        month: date.toISOString().slice(0, 7),
      });
    }
    return months;
  };

  const data = getLast6Months().map(m => {
    const monthOrdens = ordens.filter(o => 
      (o.status === 'FECHADA' || o.status === 'CALCULADA') && 
      o.data_execucao?.startsWith(m.month)
    );
    const custo = monthOrdens.reduce((sum, o) => sum + (o.valor_total_calculado || 0), 0);
    const receita = monthOrdens.reduce((sum, o) => sum + (o.valor_receita_operadora || 0), 0);
    return {
      name: m.label,
      Receita: receita,
      Custo: custo,
      Lucro: receita - custo,
    };
  });

  return (
    <div className="card p-5">
      <h2 className="font-semibold mb-4">Receita vs Custo (Mensal)</h2>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="name" stroke="var(--text)" fontSize={12} />
          <YAxis 
            stroke="var(--text)" 
            fontSize={12}
            tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'var(--bg-card)', 
              border: '1px solid var(--border)',
              borderRadius: '8px'
            }}
            formatter={(value, name) => [`R$ ${Number(value || 0).toFixed(2)}`, name]}
          />
          <Legend />
          <Bar dataKey="Receita" fill="#6366f1" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Custo" fill="#ef4444" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface StatusPieChartProps {
  ordens: OrdemServico[];
}

export function StatusPieChart({ ordens }: StatusPieChartProps) {
  const statusCounts = ordens.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusLabels: Record<string, string> = {
    RECEBIDA: 'Recebida',
    AGUARDANDO_CLASSIFICACAO: 'Aguardando',
    VALIDADA: 'Validada',
    CALCULADA: 'Calculada',
    FECHADA: 'Fechada',
    CANCELADA: 'Cancelada',
  };

  const data = Object.entries(statusCounts).map(([status, count]) => ({
    name: statusLabels[status] || status,
    value: count,
  }));

  return (
    <div className="card p-5">
      <h2 className="font-semibold mb-4">Status das Ordens</h2>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            paddingAngle={2}
            dataKey="value"
            label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
            labelLine={false}
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'var(--bg-card)', 
              border: '1px solid var(--border)',
              borderRadius: '8px'
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

interface TecnicoProducaoChartProps {
  ordens: OrdemServico[];
  tecnicos: Tecnico[];
}

export function TecnicoProducaoChart({ ordens, tecnicos }: TecnicoProducaoChartProps) {
  const closedOrdens = ordens.filter(o => o.status === 'FECHADA' || o.status === 'CALCULADA');

  const producaoPorTecnico = tecnicos.map(t => {
    const tecOrdens = closedOrdens.filter(o => o.tecnico_id === t.id);
    const receita = tecOrdens.reduce((sum, o) => sum + (o.valor_receita_operadora || 0), 0);
    const custo = tecOrdens.reduce((sum, o) => sum + (o.valor_total_calculado || 0), 0);
    return {
      nome: t.nome.length > 15 ? t.nome.substring(0, 15) + '...' : t.nome,
      Receita: receita,
      Lucro: receita - custo,
      ordens: tecOrdens.length,
    };
  }).filter(t => t.Receita > 0).sort((a, b) => b.Receita - a.Receita).slice(0, 6);

  return (
    <div className="card p-5">
      <h2 className="font-semibold mb-4">Top Técnicos (Receita Gerada)</h2>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={producaoPorTecnico} layout="vertical" margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis 
            type="number" 
            stroke="var(--text)" 
            fontSize={12}
            tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
          />
          <YAxis 
            type="category" 
            dataKey="nome" 
            stroke="var(--text)" 
            fontSize={11} 
            width={100}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'var(--bg-card)', 
              border: '1px solid var(--border)',
              borderRadius: '8px'
            }}
            formatter={(value, name) => [`R$ ${Number(value || 0).toFixed(2)}`, name]}
          />
          <Legend />
          <Bar dataKey="Receita" fill="#6366f1" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface MetricasCardsProps {
  ordens: OrdemServico[];
}

export function MetricasCards({ ordens }: MetricasCardsProps) {
  const ordensFinanceiras = ordens.filter(o => 
    (o.status === 'FECHADA' || o.status === 'CALCULADA') && o.valor_receita_operadora
  );
  
  const receitaMedia = ordensFinanceiras.length > 0
    ? ordensFinanceiras.reduce((sum, o) => sum + (o.valor_receita_operadora || 0), 0) / ordensFinanceiras.length
    : 0;

  const custoTotal = ordensFinanceiras.reduce((sum, o) => sum + (o.valor_total_calculado || 0), 0);
  const receitaTotal = ordensFinanceiras.reduce((sum, o) => sum + (o.valor_receita_operadora || 0), 0);
  const margemMedia = receitaTotal > 0 ? ((receitaTotal - custoTotal) / receitaTotal * 100) : 0;

  const servicosMaisUtilizados = ordensFinanceiras.flatMap(o => o.itens || [])
    .reduce((acc, item) => {
      const nome = item.servico?.nome_servico || 'Serviço';
      acc[nome] = (acc[nome] || 0) + item.quantidade;
      return acc;
    }, {} as Record<string, number>);

  const servicoTop = Object.entries(servicosMaisUtilizados)
    .sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="card p-4">
        <p className="text-sm text-[var(--text)] mb-1">Receita Média por OS</p>
        <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
          R$ {receitaMedia.toFixed(2)}
        </p>
      </div>
      <div className="card p-4">
        <p className="text-sm text-[var(--text)] mb-1">Custo Total (Período)</p>
        <p className="text-2xl font-bold text-red-600 dark:text-red-400">
          R$ {custoTotal.toFixed(2)}
        </p>
      </div>
      <div className="card p-4">
        <p className="text-sm text-[var(--text)] mb-1">Margem Média</p>
        <p className={`text-2xl font-bold ${margemMedia >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
          {margemMedia.toFixed(1)}%
        </p>
      </div>
      <div className="card p-4">
        <p className="text-sm text-[var(--text)] mb-1">Serviço Mais Executado</p>
        <p className="text-lg font-bold text-[var(--text-h)] truncate">
          {servicoTop ? servicoTop[0] : '-'}
        </p>
        <p className="text-sm text-[var(--text)]">
          {servicoTop ? `${servicoTop[1]}x` : '0x'}
        </p>
      </div>
    </div>
  );
}
