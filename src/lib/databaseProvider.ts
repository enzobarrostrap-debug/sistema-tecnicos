import { supabase, isSupabaseConfigured, getSupabaseConfig, getSupabaseClient } from './supabase';
import { checkDatabaseConnection } from './database';

export type DatabaseProvider = 'local' | 'supabase';

interface DatabaseConfig {
  provider: DatabaseProvider;
  connected: boolean;
}

const DB_PROVIDER_KEY = 'sistema_tecnicos_db_provider';

export const getDatabaseConfig = (): DatabaseConfig => {
  const stored = localStorage.getItem(DB_PROVIDER_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  return { provider: 'local', connected: true };
};

export const setDatabaseProvider = (provider: DatabaseProvider) => {
  localStorage.setItem(DB_PROVIDER_KEY, JSON.stringify({ provider, connected: true }));
};

export const isUsingSupabase = (): boolean => {
  const config = getDatabaseConfig();
  return config.provider === 'supabase' && isSupabaseConfigured();
};

export const testSupabaseConnection = async (): Promise<{ success: boolean; message: string }> => {
  if (!isSupabaseConfigured()) {
    return { success: false, message: 'Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY' };
  }

  const result = await checkDatabaseConnection(supabase);
  
  if (result.connected) {
    setDatabaseProvider('supabase');
    return { success: true, message: 'Conexão estabelecida!' };
  }
  
  return { success: false, message: result.error || 'Erro ao conectar' };
};

export { supabase, isSupabaseConfigured, getSupabaseConfig, getSupabaseClient };
