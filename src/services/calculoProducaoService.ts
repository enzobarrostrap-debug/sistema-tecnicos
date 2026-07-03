import { Tecnico, Servico, ExcecaoTecnico, OrigemValor, TipoOsInfra, ItemTipoOsInfra } from '../types';
import { tecnicosService } from './tecnicosService';
import { servicosConfigService } from './servicosConfigService';
import { infraConfigService } from './infraConfigService';

const ANTI_FRAUD_KEY = 'ANTI_FRAUD_CONFIG';

export interface AntiFraudConfig {
  enabled: boolean;
  maxValorTotal: number;
  maxQuantidadeItens: number;
}

const ANTI_FRAUD_DEFAULT: AntiFraudConfig = {
  enabled: true,
  maxValorTotal: 600,
  maxQuantidadeItens: 15,
};

export function getAntiFraudConfig(): AntiFraudConfig {
  const stored = localStorage.getItem(ANTI_FRAUD_KEY);
  if (!stored) return { ...ANTI_FRAUD_DEFAULT };
  try {
    return { ...ANTI_FRAUD_DEFAULT, ...JSON.parse(stored) };
  } catch {
    return { ...ANTI_FRAUD_DEFAULT };
  }
}

export function saveAntiFraudConfig(config: AntiFraudConfig): void {
  localStorage.setItem(ANTI_FRAUD_KEY, JSON.stringify(config));
}

export interface ResultadoCalculoItem {
  servico_id: string;
  servico_nome: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
  origem_valor: OrigemValor;
}

export interface ResultadoCalculo {
  ordem_id: string;
  tecnico_id: string;
  tecnico_nome: string;
  tipo_vinculo: string;
  itens: ResultadoCalculoItem[];
  valor_total: number;
  valor_receita_bruta: number;
}

export interface ResumoProducao {
  total_geral: number;
  total_clt: number;
  total_terceiros: number;
  total_comissionado: number;
  total_receita_bruta: number;
  total_lucro_liquido: number;
  por_tecnico: {
    tecnico_id: string;
    tecnico_nome: string;
    tipo_vinculo: string;
    total: number;
    total_receita: number;
    total_lucro: number;
    quantidade_os: number;
    bonus_aplicado: number;
  }[];
}

export const calculoProducaoService = {
  async calcularValorItem(
    tecnico: Tecnico,
    servico: Servico,
    excecao?: ExcecaoTecnico
  ): Promise<{ valor: number; origem: OrigemValor }> {
    const temExcecao = excecao && excecao.ativo;
    
    if (temExcecao) {
      if (tecnico.tipo_vinculo === 'CLT' && excecao.valor_excecao_clt !== undefined) {
        return { valor: excecao.valor_excecao_clt, origem: 'EXCECAO_TECNICO' };
      }
      if (tecnico.tipo_vinculo === 'TERCEIRO' && excecao.valor_excecao_terceiro !== undefined) {
        return { valor: excecao.valor_excecao_terceiro, origem: 'EXCECAO_TECNICO' };
      }
      if (tecnico.tipo_vinculo === 'COMISSIONADO' && excecao.valor_excecao_clt !== undefined) {
        // Se a comissão tiver exceção explícita, ótimo. Senão, mantemos retrocompatibilidade com 0.7
        return { valor: excecao.valor_excecao_clt * 0.7, origem: 'EXCECAO_TECNICO' };
      }
    }
    
    if (tecnico.tipo_vinculo === 'CLT') {
      return { valor: servico.valor_clt, origem: 'TABELA_PADRAO' };
    }
    
    if (tecnico.tipo_vinculo === 'COMISSIONADO') {
      // Usa o campo nativo valor_comissionado! Se for nulo ou vazio retroage pra 70% fixo
      const v = typeof servico.valor_comissionado === 'number' 
        ? servico.valor_comissionado 
        : servico.valor_clt * 0.7;
      return { valor: v, origem: 'TABELA_PADRAO' };
    }
    
    return { valor: servico.valor_terceiro, origem: 'TABELA_PADRAO' };
  },

  async calcularValorItemInfra(
    tecnico: Tecnico,
    item: ItemTipoOsInfra
  ): Promise<{ valor: number; origem: OrigemValor }> {
    if (tecnico.tipo_vinculo === 'CLT') {
      return { valor: item.valor_padrao_clt, origem: 'TABELA_PADRAO' };
    }
    
    if (tecnico.tipo_vinculo === 'COMISSIONADO') {
      const v = typeof item.valor_padrao_comissionado === 'number' 
        ? item.valor_padrao_comissionado 
        : item.valor_padrao_clt * 0.7;
      return { valor: v, origem: 'TABELA_PADRAO' };
    }
    
    return { valor: item.valor_padrao_terceiro, origem: 'TABELA_PADRAO' };
  },

  async calcularOrdem(
    ordemId: string,
    tecnicoId: string,
    itens: { servico_id: string; quantidade: number }[]
  ): Promise<ResultadoCalculo> {
    console.log('[CalculoProducao:calcularOrdem]', { ordemId, tecnicoId, itens });
    
    const tecnico = await tecnicosService.getById(tecnicoId);
    if (!tecnico) {
      throw new Error('Técnico não encontrado');
    }
    
    if (!tecnico.tipo_vinculo) {
      throw new Error('Técnico sem vínculo definido');
    }
    
    const servicosAtivos = await servicosConfigService.getServicosAtivos();
    const itensCalculados: ResultadoCalculoItem[] = [];
    let valorTotal = 0;
    let valorReceitaBruta = 0;
    
    for (const item of itens) {
      const servico = servicosAtivos.find(s => s.id === item.servico_id);
      if (!servico) {
        throw new Error(`Serviço ${item.servico_id} não encontrado ou inativo`);
      }
      
      const excecao = await servicosConfigService.getExcecaoByTecnicoServico(tecnicoId, item.servico_id);
      const { valor, origem } = await this.calcularValorItem(tecnico, servico, excecao);
      
      const valorItem = valor * item.quantidade;
      const receitaItem = (servico.valor_base_operadora || 0) * item.quantidade;
      
      valorTotal += valorItem;
      valorReceitaBruta += receitaItem;
      
      itensCalculados.push({
        servico_id: servico.id,
        servico_nome: servico.nome_servico,
        quantidade: item.quantidade,
        valor_unitario: valor,
        valor_total: valorItem,
        origem_valor: origem,
      });
    }

    const antiFraud = getAntiFraudConfig();
    if (antiFraud.enabled) {
      const qtdTotal = itens.reduce((acc, curr) => acc + curr.quantidade, 0);
      if (valorTotal > antiFraud.maxValorTotal || qtdTotal > antiFraud.maxQuantidadeItens) {
        throw new Error(
          `ALERTA_ANTIFRAUDE: Volume excede o normal (R$ ${antiFraud.maxValorTotal.toFixed(2)} / ${antiFraud.maxQuantidadeItens} itens). Ordem bloqueada para dupla checagem.`
        );
      }
    }
    
    const resultado: ResultadoCalculo = {
      ordem_id: ordemId,
      tecnico_id: tecnicoId,
      tecnico_nome: tecnico.nome,
      tipo_vinculo: tecnico.tipo_vinculo,
      itens: itensCalculados,
      valor_total: valorTotal,
      valor_receita_bruta: valorReceitaBruta,
    };
    
    console.log('[CalculoProducao:resultado]', resultado);
    
    return resultado;
  },

  async calcularOrdemInfra(
    ordemId: string,
    tecnicoId: string,
    itens: { item_id: string; quantidade: number }[]
  ): Promise<ResultadoCalculo> {
    console.log('[CalculoProducao:calcularOrdemInfra]', { ordemId, tecnicoId, itens });
    
    const tecnico = await tecnicosService.getById(tecnicoId);
    if (!tecnico) throw new Error('Técnico não encontrado');
    
    const tiposInfra = await infraConfigService.getTiposInfraAtivos();
    const todosItens = tiposInfra.flatMap(t => t.itens || []);
    
    const itensCalculados: ResultadoCalculoItem[] = [];
    let valorTotal = 0;
    let valorReceitaBruta = 0;
    
    for (const selection of itens) {
      const itemConfig = todosItens.find(i => i.id === selection.item_id);
      if (!itemConfig) throw new Error(`Item de infra ${selection.item_id} não encontrado`);
      
      const { valor, origem } = await this.calcularValorItemInfra(tecnico, itemConfig);
      
      const valorItem = valor * selection.quantidade;
      const receitaItem = (itemConfig.valor_base_operadora || 0) * selection.quantidade;
      
      valorTotal += valorItem;
      valorReceitaBruta += receitaItem;
      
      itensCalculados.push({
        servico_id: itemConfig.id,
        servico_nome: itemConfig.nome,
        quantidade: selection.quantidade,
        valor_unitario: valor,
        valor_total: valorItem,
        origem_valor: origem,
      });
    }

    const antiFraud = getAntiFraudConfig();
    if (antiFraud.enabled) {
      const qtdTotal = itens.reduce((acc, curr) => acc + curr.quantidade, 0);
      if (valorTotal > antiFraud.maxValorTotal || qtdTotal > antiFraud.maxQuantidadeItens) {
        throw new Error(
          `ALERTA_ANTIFRAUDE: Volume excede o normal (R$ ${antiFraud.maxValorTotal.toFixed(2)} / ${antiFraud.maxQuantidadeItens} itens). Ordem bloqueada para dupla checagem.`
        );
      }
    }

    return {
      ordem_id: ordemId,
      tecnico_id: tecnicoId,
      tecnico_nome: tecnico.nome,
      tipo_vinculo: tecnico.tipo_vinculo!,
      itens: itensCalculados,
      valor_total: valorTotal,
      valor_receita_bruta: valorReceitaBruta,
    };
  },

  async calcularProducao(
    tecnicoId?: string,
    dataInicio?: string,
    dataFim?: string,
    ordensPreviamenteCarregadas?: (any)[]
  ): Promise<ResumoProducao> {
    console.log('[CalculoProducao:calcularProducao]', { tecnicoId, dataInicio, dataFim });
    
    const tecnicos = await tecnicosService.getAll();
    const tecnicosFiltrados = tecnicoId 
      ? tecnicos.filter(t => t.id === tecnicoId)
      : tecnicos;
    
    const porTecnico: ResumoProducao['por_tecnico'] = [];
    let totalClt = 0;
    let totalTerceiros = 0;
    let totalComissionado = 0;
    let totalGeral = 0;
    let somaReceitaGlobal = 0;
    
    for (const tecnico of tecnicosFiltrados) {
      let total = 0;  // Custos p/ Empresa
      let total_receita = 0; // Receita Bruta p/ Empresa
      
      let quantidade_os = 0;
      let bonus_aplicado = 0;

      if (ordensPreviamenteCarregadas) {
        const ordensTecnico = ordensPreviamenteCarregadas.filter(o => {
          if (!o) return false;
          
          const tId = 'tecnico_id' in o ? o.tecnico_id : undefined;
          if (tId && tId !== tecnico.id) return false;
          
          const statusRaw = 'status' in o ? o.status : undefined;
          const status = typeof statusRaw === 'string' ? statusRaw.toUpperCase() : undefined;
          
          if (status && status !== 'FECHADA' && status !== 'CALCULADA') return false;
          
          const dataExecucao = 'data_execucao' in o ? o.data_execucao : undefined;
          if (dataInicio && dataExecucao && dataExecucao < dataInicio) return false;
          if (dataFim && dataExecucao && dataExecucao > dataFim) return false;
          return true;
        });
        
        total = ordensTecnico.reduce((sum, o) => sum + (('valor_total_calculado' in o ? o.valor_total_calculado : o.valor_total) || 0), 0);
        total_receita = ordensTecnico.reduce((sum, o) => sum + (('valor_receita_operadora' in o ? o.valor_receita_operadora : o.valor_receita_bruta) || 0), 0);
        quantidade_os = ordensTecnico.length;
      }

      const custo_variavel = (tecnico.tipo_vinculo === 'CLT') ? 0 : total;
      const total_lucro = total_receita - custo_variavel;

      porTecnico.push({
        tecnico_id: tecnico.id,
        tecnico_nome: tecnico.nome,
        tipo_vinculo: tecnico.tipo_vinculo,
        total, // Mantemos o "total" fictício como indicador de produção do técnico
        total_receita,
        total_lucro,
        quantidade_os,
        bonus_aplicado,
      });

      if (tecnico.tipo_vinculo === 'CLT') {
        totalClt += total;
      } else if (tecnico.tipo_vinculo === 'TERCEIRO') {
        totalTerceiros += total;
      } else if (tecnico.tipo_vinculo === 'COMISSIONADO') {
        totalComissionado += total;
      }
      
      // A soma do custo geral só leva em conta quem realmente tem custo variável (Terceiro/Comissionado)
      totalGeral += custo_variavel;
      somaReceitaGlobal += total_receita;
    }
    
    return {
      total_geral: totalGeral,
      total_clt: totalClt,
      total_terceiros: totalTerceiros,
      total_comissionado: totalComissionado,
      total_receita_bruta: somaReceitaGlobal,
      total_lucro_liquido: somaReceitaGlobal - totalGeral,
      por_tecnico: porTecnico,
    };
  },
};
