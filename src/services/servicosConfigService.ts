import { Servico, ServicoCreateInput, ServicoUpdateInput, ExcecaoTecnico, ExcecaoTecnicoCreateInput, ExcecaoTecnicoUpdateInput } from '../types';
import { baseService } from './baseService';

const TABLE_SERVICOS = 'servicos';
const TABLE_EXCECOES = 'excecoes_tecnicos';

export const servicosConfigService = {
  async getAllServicos(): Promise<Servico[]> {
    console.log('[ServicosConfig:getAllServicos] Buscando todos os serviços');
    return await baseService.getAll(TABLE_SERVICOS) as Servico[];
  },

  async getServicoById(id: string): Promise<Servico | undefined> {
    console.log('[ServicosConfig:getServicoById]', { id });
    return await baseService.getById(TABLE_SERVICOS, id) as Servico | undefined;
  },

  async getServicosAtivos(): Promise<Servico[]> {
    console.log('[ServicosConfig:getServicosAtivos] Buscando serviços ativos');
    return await baseService.query(TABLE_SERVICOS, { ativo: true }) as Servico[];
  },

  async createServico(input: ServicoCreateInput): Promise<Servico> {
    console.log('[ServicosConfig:createServico]', input);
    const novoServico = {
      ...input,
      ativo: input.ativo ?? true,
    };
    return await baseService.create(TABLE_SERVICOS, novoServico) as Servico;
  },

  async updateServico(id: string, input: ServicoUpdateInput): Promise<Servico | null> {
    console.log('[ServicosConfig:updateServico]', { id, input });
    return await baseService.update(TABLE_SERVICOS, id, input) as Servico | null;
  },

  async deleteServico(id: string): Promise<boolean> {
    console.log('[ServicosConfig:deleteServico]', { id });
    return await baseService.delete(TABLE_SERVICOS, id);
  },

  async toggleServicoAtivo(id: string): Promise<Servico | null> {
    console.log('[ServicosConfig:toggleServicoAtivo]', { id });
    const servico = await this.getServicoById(id);
    if (!servico) return null;
    return this.updateServico(id, { ativo: !servico.ativo });
  },

  async batchUpsertServicos(servicos: Array<Partial<Servico>>): Promise<void> {
    console.log('[ServicosConfig:batchUpsertServicos]', { count: servicos.length });
    // Em base local, se houver id ele faz update, senao create
    for (const s of servicos) {
      if (s.id) {
        await this.updateServico(s.id, s as ServicoUpdateInput);
      } else {
        await this.createServico(s as ServicoCreateInput);
      }
    }
  },

  async getAllExcecoes(): Promise<ExcecaoTecnico[]> {
    console.log('[ServicosConfig:getAllExcecoes] Buscando todas as exceções');
    return await baseService.getAll(TABLE_EXCECOES) as ExcecaoTecnico[];
  },

  async getExcecoesByTecnico(tecnicoId: string): Promise<ExcecaoTecnico[]> {
    console.log('[ServicosConfig:getExcecoesByTecnico]', { tecnicoId });
    return await baseService.query(TABLE_EXCECOES, { tecnico_id: tecnicoId, ativo: true }) as ExcecaoTecnico[];
  },

  async getExcecaoByTecnicoServico(tecnicoId: string, servicoId: string): Promise<ExcecaoTecnico | undefined> {
    console.log('[ServicosConfig:getExcecaoByTecnicoServico]', { tecnicoId, servicoId });
    const excecoes = await baseService.query(TABLE_EXCECOES, { 
      tecnico_id: tecnicoId, 
      servico_id: servicoId,
      ativo: true 
    });
    return excecoes[0] as ExcecaoTecnico | undefined;
  },

  async createExcecao(input: ExcecaoTecnicoCreateInput): Promise<ExcecaoTecnico> {
    console.log('[ServicosConfig:createExcecao]', input);
    const novaExcecao = {
      ...input,
      ativo: input.ativo ?? true,
    };
    return await baseService.create(TABLE_EXCECOES, novaExcecao) as ExcecaoTecnico;
  },

  async updateExcecao(id: string, input: ExcecaoTecnicoUpdateInput): Promise<ExcecaoTecnico | null> {
    console.log('[ServicosConfig:updateExcecao]', { id, input });
    return await baseService.update(TABLE_EXCECOES, id, input) as ExcecaoTecnico | null;
  },

  async deleteExcecao(id: string): Promise<boolean> {
    console.log('[ServicosConfig:deleteExcecao]', { id });
    return await baseService.delete(TABLE_EXCECOES, id);
  },
};
