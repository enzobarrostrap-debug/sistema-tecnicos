import { OrdemServico, OrdemServicoCreateInput, OrdemServicoUpdateInput, ItemOrdem, ItemOrdemCreateInput, HistoricoOrdem, StatusOrdem, OrdemTecnico } from '../types';
import { tecnicosService } from './tecnicosService';
import { servicosConfigService } from './servicosConfigService';
import { infraConfigService } from './infraConfigService';
import { calculoProducaoService, ResultadoCalculo } from './calculoProducaoService';
import { baseService } from './baseService';

const TABLE_ORDENS = 'ordens_servico';
const TABLE_ITENS = 'itens_ordem';
const TABLE_HISTORICO = 'historico_ordem';
const TABLE_ORDENS_TECNICOS = 'ordens_tecnicos';

const generateNumeroOS = (): string => {
  const now = new Date();
  const prefix = 'OS';
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const randomPart = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `${prefix}-${datePart}-${randomPart}`;
};

export const ordensServicoService = {
  async getAll(filtros?: {
    tecnico_id?: string;
    status?: StatusOrdem;
    data_inicio?: string;
    data_fim?: string;
    busca?: string;
    tipo_vinculo?: string;
  }): Promise<OrdemServico[]> {
    console.log('[OrdemServico:getAll]', filtros);
    let ordens = await baseService.getAll(TABLE_ORDENS) as OrdemServico[];
    const tecnicos = await tecnicosService.getAll();
    
    if (filtros?.tecnico_id) {
      ordens = ordens.filter(o => o.tecnico_id === filtros.tecnico_id);
    }
    
    if (filtros?.status) {
      ordens = ordens.filter(o => o.status === filtros.status);
    }
    
    if (filtros?.data_inicio) {
      ordens = ordens.filter(o => o.data_execucao >= filtros.data_inicio!);
    }
    
    if (filtros?.data_fim) {
      ordens = ordens.filter(o => o.data_execucao <= filtros.data_fim!);
    }
    
    if (filtros?.busca) {
      const buscaLower = filtros.busca.toLowerCase();
      ordens = ordens.filter(o => o.numero_os.toLowerCase().includes(buscaLower));
    }
    
    if (filtros?.tipo_vinculo) {
      const tecnicosFiltrados = tecnicos.filter(t => t.tipo_vinculo === filtros.tipo_vinculo);
      const tecnicoIds = tecnicosFiltrados.map(t => t.id);
      ordens = ordens.filter(o => o.tecnico_id && tecnicoIds.includes(o.tecnico_id));
    }
    
    return ordens.map(o => ({
      ...o,
      tecnico: o.tecnico_id ? tecnicos.find(t => t.id === o.tecnico_id) : undefined,
    }));
  },

  async getById(id: string): Promise<OrdemServico | undefined> {
    console.log('[OrdemServico:getById]', { id });
    const ordem = await baseService.getById(TABLE_ORDENS, id) as OrdemServico | undefined;
    
    if (!ordem) return undefined;
    
    const tecnico = ordem.tecnico_id ? await tecnicosService.getById(ordem.tecnico_id) : undefined;
    const itens = await this.getItensByOrdem(id);
    const historico = await this.getHistoricoByOrdem(id);
    const tecnicos = await this.getTecnicosByOrdem(id);
    
    return {
      ...ordem,
      tecnico,
      tecnicos,
      itens,
      historico,
    };
  },

  async getTecnicosByOrdem(ordemId: string): Promise<OrdemTecnico[]> {
    const tecnicosOrdem = await baseService.query(TABLE_ORDENS_TECNICOS, { ordem_servico_id: ordemId });
    const tecnicos = await tecnicosService.getAll();
    
    return tecnicosOrdem.map((ot: Record<string, unknown>) => ({
      ...ot,
      tecnico: tecnicos.find(t => t.id === ot.tecnico_id),
    })) as OrdemTecnico[];
  },

  async adicionarTecnico(ordemId: string, tecnicoId: string, percentualDivisao: number = 50): Promise<OrdemTecnico> {
    const existente = await baseService.query(TABLE_ORDENS_TECNICOS, { 
      ordem_servico_id: ordemId, 
      tecnico_id: tecnicoId 
    });
    
    if (existente && existente.length > 0) {
      throw new Error('Técnico já adicionado a esta ordem');
    }
    
    const novaRelacao: OrdemTecnico = {
      id: '',
      ordem_servico_id: ordemId,
      tecnico_id: tecnicoId,
      percentual_divisao: percentualDivisao,
      valor_final: 0,
    };
    
    return await baseService.create(TABLE_ORDENS_TECNICOS, novaRelacao) as OrdemTecnico;
  },

  async removerTecnico(ordemId: string, tecnicoId: string): Promise<boolean> {
    const existente = await baseService.query(TABLE_ORDENS_TECNICOS, { 
      ordem_servico_id: ordemId, 
      tecnico_id: tecnicoId 
    });
    
    if (!existente || existente.length === 0) {
      return false;
    }
    
    const relacao = existente[0] as { id: string };
    return await baseService.delete(TABLE_ORDENS_TECNICOS, relacao.id);
  },

  async atualizarTecnicosOrdem(ordemId: string, tecnicosIds: string[]): Promise<void> {
    const tecnicosAtuais = await baseService.query(TABLE_ORDENS_TECNICOS, { ordem_servico_id: ordemId });
    const tecnicosIdsAtuais = (tecnicosAtuais as Record<string, unknown>[]).map(t => t.tecnico_id as string);
    
    const tecnicosRemover = tecnicosIdsAtuais.filter(id => !tecnicosIds.includes(id));
    for (const tecId of tecnicosRemover) {
      await this.removerTecnico(ordemId, tecId);
    }
    
    const tecnicosAdicionar = tecnicosIds.filter(id => !tecnicosIdsAtuais.includes(id));
    const percentual = 100 / tecnicosIds.length;
    for (const tecId of tecnicosAdicionar) {
      await this.adicionarTecnico(ordemId, tecId, percentual);
    }
  },

  async create(input: OrdemServicoCreateInput): Promise<OrdemServico> {
    console.log('[OrdemServico:criar]', input);
    
    const novaOrdem: OrdemServico = {
      id: '',
      ...input,
      tecnico_id: input.tecnico_id || undefined,
      numero_os: input.numero_os || generateNumeroOS(),
      status: input.status || 'RECEBIDA',
      valor_total_calculado: 0,
      eh_colaborativo: input.eh_colaborativo || false,
      criado_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
    };
    
    const created = await baseService.create(TABLE_ORDENS, novaOrdem);
    await this.adicionarHistorico(created.id, 'CRIADA', 'Ordem de serviço criada');
    
    return created as OrdemServico;
  },

  async update(id: string, input: OrdemServicoUpdateInput): Promise<OrdemServico | null> {
    console.log('[OrdemServico:update]', { id, input });
    const updated = await baseService.update(TABLE_ORDENS, id, input);
    if (updated) {
      await this.adicionarHistorico(id, 'ATUALIZADA', 'Ordem de serviço atualizada');
    }
    return updated as OrdemServico | null;
  },

  async delete(id: string): Promise<boolean> {
    console.log('[OrdemServico:delete]', { id });
    return await baseService.delete(TABLE_ORDENS, id);
  },

  async updateStatus(id: string, status: StatusOrdem): Promise<OrdemServico | null> {
    return this.update(id, { status });
  },

  async getItensByOrdem(ordemId: string, servicosCache?: any[]): Promise<ItemOrdem[]> {
    console.log('[OrdemServico:getItensByOrdem]', { ordemId });
    const itens = await baseService.query(TABLE_ITENS, { ordem_servico_id: ordemId });
    const servicos = servicosCache || await servicosConfigService.getAllServicos();
    
    return itens.map((item: Record<string, unknown>) => ({
      ...item,
      servico: servicos.find(s => s.id === item.servico_id),
    })) as ItemOrdem[];
  },

  async adicionarItem(input: ItemOrdemCreateInput): Promise<ItemOrdem> {
    console.log('[OrdemServico:adicionarItem]', input);
    const servico = await servicosConfigService.getServicoById(input.servico_id);
    
    if (!servico) {
      throw new Error('Serviço não encontrado');
    }
    
    if (!servico.ativo) {
      throw new Error('Serviço inativo');
    }
    
    const novoItem = await baseService.create(TABLE_ITENS, input);
    await this.adicionarHistorico(input.ordem_servico_id, 'ITEM_ADICIONADO', `Item adicionado: ${servico.nome_servico}`);
    
    return novoItem as ItemOrdem;
  },

  async removerItem(id: string, ordemId: string): Promise<boolean> {
    console.log('[OrdemServico:removerItem]', { id });
    const deleted = await baseService.delete(TABLE_ITENS, id);
    if (deleted) {
      await this.adicionarHistorico(ordemId, 'ITEM_REMOVIDO', 'Item removido da ordem');
    }
    return deleted;
  },

  async getHistoricoByOrdem(ordemId: string): Promise<HistoricoOrdem[]> {
    console.log('[OrdemServico:getHistoricoByOrdem]', { ordemId });
    const historico = await baseService.query(TABLE_HISTORICO, { ordem_servico_id: ordemId });
    return historico as HistoricoOrdem[];
  },

  async adicionarHistorico(ordemId: string, evento: string, descricao: string, payload?: object): Promise<HistoricoOrdem> {
    console.log('[OrdemServico:adicionarHistorico]', { ordemId, evento, descricao });
    const novoHistorico = {
      ordem_servico_id: ordemId,
      evento,
      descricao,
      payload_json: payload ? JSON.stringify(payload) : null,
      criado_em: new Date().toISOString(),
    };
    
    return await baseService.create(TABLE_HISTORICO, novoHistorico) as HistoricoOrdem;
  },

  async calcularOrdem(ordemId: string, itensCalculo: { servico_id: string; quantidade: number }[]): Promise<ResultadoCalculo> {
    console.log('[OrdemServico:calcularOrdem]', { ordemId, itensCalculo });
    const ordem = await this.getById(ordemId);
    
    if (!ordem) {
      throw new Error('Ordem não encontrada');
    }
    
    if (!ordem.tecnico_id) {
      throw new Error('Ordem sem técnico identificado');
    }
    
    if (itensCalculo.length === 0) {
      throw new Error('Itens vazios');
    }
    
    const resultado = await calculoProducaoService.calcularOrdem(ordemId, ordem.tecnico_id, itensCalculo);
    
    const itensAtuais = await baseService.query(TABLE_ITENS, { ordem_servico_id: ordemId });
    const itensIds = itensAtuais.map((i: Record<string, unknown>) => i.id as string);
    
    for (const itemId of itensIds) {
      await baseService.delete(TABLE_ITENS, itemId);
    }
    
    for (const itemCalc of itensCalculo) {
      const valorUnitario = resultado.itens.find(i => i.servico_id === itemCalc.servico_id);
      if (valorUnitario) {
        await baseService.create(TABLE_ITENS, {
          ordem_servico_id: ordemId,
          servico_id: itemCalc.servico_id,
          quantidade: itemCalc.quantidade,
          valor_unitario_aplicado: valorUnitario.valor_unitario,
          origem_valor: valorUnitario.origem_valor,
        });
      }
    }
    
    await this.update(ordemId, {
      valor_total_calculado: resultado.valor_total,
      valor_receita_operadora: resultado.valor_receita_bruta,
      status: 'CALCULADA',
    });

    // Atualizar valor_final na tabela ordens_tecnicos para ordens colaborativas
    const tecnicosOrdem = await baseService.query(TABLE_ORDENS_TECNICOS, { ordem_servico_id: ordemId });
    for (const ot of tecnicosOrdem as Record<string, unknown>[]) {
      const percentual = ((ot.percentual_divisao as number) || 0) / 100;
      await baseService.update(TABLE_ORDENS_TECNICOS, ot.id as string, {
        valor_final: resultado.valor_total * percentual,
      });
    }
    
    await this.adicionarHistorico(ordemId, 'CALCULADA', `Ordem calculada: R$ ${resultado.valor_total.toFixed(2)}`, resultado);
    
    return resultado;
  },

  async calcularOrdemInfra(ordemId: string, itensCalculo: { item_id: string; quantidade: number }[]): Promise<ResultadoCalculo> {
    console.log('[OrdemServico:calcularOrdemInfra]', { ordemId, itensCalculo });
    const ordem = await this.getById(ordemId);
    if (!ordem || !ordem.tecnico_id) throw new Error('Ordem ou técnico não encontrado');

    const resultado = await calculoProducaoService.calcularOrdemInfra(ordemId, ordem.tecnico_id, itensCalculo);

    // Na infra, o "item_id" da seleção mapeia para o "item_id" da tabela itens_ordem
    // Como a infra usa itens diferentes, vamos marcar na observação ou categoria
    await this.update(ordemId, {
      valor_total_calculado: resultado.valor_total,
      valor_receita_operadora: resultado.valor_receita_bruta,
      status: 'CALCULADA',
      categoria: 'INFRA'
    });

    const tecnicosOrdem = await baseService.query(TABLE_ORDENS_TECNICOS, { ordem_servico_id: ordemId });
    for (const ot of tecnicosOrdem as Record<string, unknown>[]) {
      const percentual = ((ot.percentual_divisao as number) || 0) / 100;
      await baseService.update(TABLE_ORDENS_TECNICOS, ot.id as string, {
        valor_final: resultado.valor_total * percentual,
      });
    }

    await this.adicionarHistorico(ordemId, 'CALCULADA', `Ordem de Infra calculada: R$ ${resultado.valor_total.toFixed(2)}`, resultado);

    return resultado;
  },

  async getOrdensParaProducao(): Promise<{ id: string; tecnico_id: string; valor_total_calculado: number; valor_receita_operadora: number; status: string; data_execucao: string }[]> {
    const ordens = await baseService.getAll(TABLE_ORDENS);
    const todosTecnicosOrdem = await baseService.getAll(TABLE_ORDENS_TECNICOS);
    const tecnicosOrdemPorOrdem: Record<string, Record<string, unknown>[]> = {};
    for (const ot of todosTecnicosOrdem as Record<string, unknown>[]) {
      const oid = ot.ordem_servico_id as string;
      if (!tecnicosOrdemPorOrdem[oid]) tecnicosOrdemPorOrdem[oid] = [];
      tecnicosOrdemPorOrdem[oid].push(ot);
    }

    const resultados: { id: string; tecnico_id: string; valor_total_calculado: number; valor_receita_operadora: number; status: string; data_execucao: string }[] = [];

    for (const o of ordens as Record<string, unknown>[]) {
      const ehColaborativo = (o.eh_colaborativo as boolean) || false;
      const totalValor = (o.valor_total_calculado as number) || 0;
      const totalReceita = (o.valor_receita_operadora as number) || 0;
      const status = (o.status as string) || 'RECEBIDA';
      const dataExec = (o.data_execucao as string) || new Date().toISOString();
      const oid = o.id as string;

      if (ehColaborativo && tecnicosOrdemPorOrdem[oid]) {
        for (const ot of tecnicosOrdemPorOrdem[oid]) {
          const percentual = ((ot.percentual_divisao as number) || 0) / 100;
          resultados.push({
            id: oid,
            tecnico_id: ot.tecnico_id as string,
            valor_total_calculado: totalValor * percentual,
            valor_receita_operadora: totalReceita * percentual,
            status,
            data_execucao: dataExec,
          });
        }
      } else {
        const tecnicoId = (o.tecnico_id as string) || '';
        if (tecnicoId) {
          resultados.push({
            id: oid,
            tecnico_id: tecnicoId,
            valor_total_calculado: totalValor,
            valor_receita_operadora: totalReceita,
            status,
            data_execucao: dataExec,
          });
        }
      }
    }

    return resultados;
  },

  async recalcularReceitaDeOrdem(
    ordemId: string,
    cachedConfig?: { tiposInfra?: any[], servicos?: any[] },
    ordemData?: { categoria?: string },
    itens?: ItemOrdem[]
  ): Promise<number> {
    console.log('[OrdemServico:recalcularReceitaDeOrdem]', { ordemId });
    const categoria = ordemData?.categoria || (await this.getById(ordemId))?.categoria;
    if (!categoria) return 0;
    
    if (!itens) {
      itens = await this.getItensByOrdem(ordemId);
    }
    
    let novaReceita = 0;
    
    if (categoria === 'INFRA') {
      const tiposInfra = cachedConfig?.tiposInfra || await infraConfigService.getTiposInfra();
      const todosItensInfra = tiposInfra.flatMap((t: any) => t.itens || []);
      
      for (const item of itens) {
        const config = todosItensInfra.find((i: any) => i.id === item.servico_id);
        if (config) {
          novaReceita += (config.valor_base_operadora || 0) * (item.quantidade || 0);
        }
      }
    } else {
      const servicos = cachedConfig?.servicos || await servicosConfigService.getAllServicos();
      
      for (const item of itens) {
        const config = servicos.find((s: any) => s.id === item.servico_id);
        if (config) {
          novaReceita += (config.valor_base_operadora || 0) * (item.quantidade || 0);
        }
      }
    }
    
    await baseService.update(TABLE_ORDENS, ordemId, { valor_receita_operadora: novaReceita });
    return novaReceita;
  },

  async sincronizarTodaALucratividade(): Promise<{ processadas: number; total: number }> {
    console.log('[OrdemServico:sincronizarTodaALucratividade] Iniciando sincronização em massa...');
    const ordens = await baseService.getAll(TABLE_ORDENS) as OrdemServico[];
    const ordensParaProcessar = ordens.filter(o => {
      const status = o.status?.toUpperCase();
      return status === 'FECHADA' || status === 'CALCULADA';
    });
    const todasOrdensIds = ordensParaProcessar.map(o => o.id);

    // Carrega tudo em paralelo
    const [tiposInfra, allServicos, todosItens] = await Promise.all([
      infraConfigService.getTiposInfra(),
      servicosConfigService.getAllServicos(),
      baseService.query(TABLE_ITENS, {}),
    ]);

    // Agrupa itens por ordem
    const itensPorOrdem: Record<string, ItemOrdem[]> = {};
    for (const item of todosItens as ItemOrdem[]) {
      const oid = (item as any).ordem_servico_id as string;
      if (todasOrdensIds.includes(oid)) {
        if (!itensPorOrdem[oid]) itensPorOrdem[oid] = [];
        itensPorOrdem[oid].push(item);
      }
    }

    let count = 0;
    for (const ordem of ordensParaProcessar) {
      await this.recalcularReceitaDeOrdem(ordem.id, { tiposInfra, servicos: allServicos }, ordem, itensPorOrdem[ordem.id]);
      count++;
    }
    
    return { processadas: count, total: ordensParaProcessar.length };
  }
};
