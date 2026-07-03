import { Tecnico, TecnicoCreateInput, TecnicoUpdateInput } from '../types';
import { baseService } from './baseService';

const TABLE = 'tecnicos';

export const tecnicosService = {
  async getAll(): Promise<Tecnico[]> {
    console.log('[Tecnicos:getAll] Buscando todos os técnicos');
    return await baseService.getAll(TABLE) as Tecnico[];
  },

  async getById(id: string): Promise<Tecnico | undefined> {
    console.log('[Tecnicos:getById]', { id });
    return await baseService.getById(TABLE, id) as Tecnico | undefined;
  },

  async getByTelefone(telefone: string): Promise<Tecnico | undefined> {
    console.log('[Tecnicos:getByTelefone]', { telefone });
    const tecnicos = await baseService.query(TABLE, { telefone_whatsapp: telefone });
    return tecnicos[0] as Tecnico | undefined;
  },

  async getAtivos(): Promise<Tecnico[]> {
    console.log('[Tecnicos:getAtivos] Buscando técnicos ativos');
    const tecnicos = await baseService.query(TABLE, { ativo: true });
    return tecnicos as Tecnico[];
  },

  async create(input: TecnicoCreateInput): Promise<Tecnico> {
    console.log('[Tecnicos:create]', input);
    const novoTecnico = {
      ...input,
      ativo: input.ativo ?? true,
    };
    return await baseService.create(TABLE, novoTecnico) as Tecnico;
  },

  async update(id: string, input: TecnicoUpdateInput): Promise<Tecnico | null> {
    console.log('[Tecnicos:update]', { id, input });
    return await baseService.update(TABLE, id, input) as Tecnico | null;
  },

  async delete(id: string): Promise<boolean> {
    console.log('[Tecnicos:delete]', { id });
    return await baseService.delete(TABLE, id);
  },

  async toggleAtivo(id: string): Promise<Tecnico | null> {
    console.log('[Tecnicos:toggleAtivo]', { id });
    const tecnico = await this.getById(id);
    if (!tecnico) return null;
    return this.update(id, { ativo: !tecnico.ativo });
  },
};
