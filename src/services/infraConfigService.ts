import { supabase } from '../lib/supabase';
import { TipoOsInfra, ItemTipoOsInfra } from '../types';

export const infraConfigService = {
  getTiposInfra: async (): Promise<TipoOsInfra[]> => {
    const { data, error } = await supabase
      .from('tipos_os_infra')
      .select('*, itens:itens_tipos_os_infra(*)')
      .order('ordem', { ascending: true });

    if (error) throw error;
    // Sort itens inside each tipo
    if (data) {
      data.forEach(tipo => {
        if (tipo.itens) {
          tipo.itens.sort((a: ItemTipoOsInfra, b: ItemTipoOsInfra) => a.ordem - b.ordem);
        }
      });
    }
    return data || [];
  },

  getTiposInfraAtivos: async (): Promise<TipoOsInfra[]> => {
    const { data, error } = await supabase
      .from('tipos_os_infra')
      .select('*, itens:itens_tipos_os_infra(*)')
      .eq('ativo', true)
      .order('ordem', { ascending: true });

    if (error) throw error;
    if (data) {
      data.forEach(tipo => {
        if (tipo.itens) {
          tipo.itens.sort((a: ItemTipoOsInfra, b: ItemTipoOsInfra) => a.ordem - b.ordem);
        }
      });
    }
    return data || [];
  },

  updateTipoInfra: async (id: string, updates: Partial<TipoOsInfra>): Promise<TipoOsInfra> => {
    const { data, error } = await supabase
      .from('tipos_os_infra')
      .update({ ...updates, atualizado_em: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  updateItemTipoInfra: async (id: string, updates: Partial<ItemTipoOsInfra>): Promise<ItemTipoOsInfra> => {
    const { data, error } = await supabase
      .from('itens_tipos_os_infra')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
