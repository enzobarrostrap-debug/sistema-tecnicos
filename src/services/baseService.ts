/* eslint-disable @typescript-eslint/no-explicit-any */
import { isUsingSupabase, getSupabaseClient } from '../lib/databaseProvider';

const STORAGE_KEYS: Record<string, string> = {
  tecnicos: 'sistema_tecnicos_tecnicos',
  servicos: 'sistema_tecnicos_servicos',
  excecoes: 'sistema_tecnicos_excecoes',
  ordens_servico: 'sistema_tecnicos_ordens',
  itens_ordem: 'sistema_tecnicos_itens_ordens',
  historico_ordem: 'sistema_tecnicos_historico_ordens',
  sessoes_fluxo_whatsapp: 'sistema_tecnicos_sessoes_whatsapp',
  ordens_tecnicos: 'sistema_tecnicos_ordens_tecnicos',
};

const getStorage = (key: string): any[] => {
  const stored = localStorage.getItem(STORAGE_KEYS[key]);
  return stored ? JSON.parse(stored) : [];
};

const setStorage = (key: string, data: any[]): void => {
  localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(data));
};

export const baseService = {
  async getAll(table: string): Promise<any[]> {
    if (isUsingSupabase()) {
      const supabase = getSupabaseClient();
      let { data, error } = await supabase.from(table).select('*').order('criado_em', { ascending: false });
      if (error?.code === 'PGRST204') {
        // Coluna criado_em não existe nessa tabela (ex: ordens_tecnicos)
        const result = await supabase.from(table).select('*');
        data = result.data;
        error = result.error;
      }
      if (error) throw error;
      return data || [];
    }
    return getStorage(table);
  },

  async getById(table: string, id: string): Promise<any | undefined> {
    if (isUsingSupabase()) {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.from(table).select('*').eq('id', id).single();
      if (error) return undefined;
      return data;
    }
    const items = getStorage(table);
    return items.find((item: any) => item.id === id);
  },

  async create(table: string, data: any): Promise<any> {
    const localId = `${table}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamps = {
      criado_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
    };

    if (isUsingSupabase()) {
      const supabase = getSupabaseClient();
      // Não envia o ID local — Supabase gera UUID automaticamente via DEFAULT
      const { data: created, error } = await supabase
        .from(table)
        .insert([{ ...data, ...timestamps }])
        .select()
        .single();
      if (error) throw error;
      return created;
    }

    // localStorage: usa o ID local gerado
    const newItem = { ...data, id: localId, ...timestamps };
    const items = getStorage(table);
    items.push(newItem);
    setStorage(table, items);
    return newItem;
  },

  async update(table: string, id: string, data: any): Promise<any | null> {
    const updateData = { ...data, atualizado_em: new Date().toISOString() };
    
    if (isUsingSupabase()) {
      const supabase = getSupabaseClient();
      const { data: updated, error } = await supabase
        .from(table)
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      if (error) return null;
      return updated;
    }
    
    const items = getStorage(table);
    const index = items.findIndex((item: any) => item.id === id);
    if (index === -1) return null;
    
    items[index] = { ...items[index], ...updateData };
    setStorage(table, items);
    return items[index];
  },

  async delete(table: string, id: string): Promise<boolean> {
    if (isUsingSupabase()) {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw error;
      return true;
    }
    
    const items = getStorage(table);
    const filtered = items.filter((item: any) => item.id !== id);
    if (filtered.length === items.length) return false;
    
    setStorage(table, filtered);
    return true;
  },

  async query(table: string, filters: Record<string, any>): Promise<any[]> {
    if (isUsingSupabase()) {
      const supabase = getSupabaseClient();
      let query = supabase.from(table).select('*');
      
      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== null && value !== '') {
          query = query.eq(key, value);
        }
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
    
    let items = getStorage(table);
    
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== '') {
        items = items.filter((item: any) => item[key] === value);
      }
    }
    
    return items;
  },

  getStorageKey(table: string): string {
    return STORAGE_KEYS[table] || table;
  },
};
