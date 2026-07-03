import { createClient, SupabaseClient } from '@supabase/supabase-js';

const getEnvVar = (key: string, fallback = ''): string => {
  return localStorage.getItem(key) || import.meta.env[key] || fallback;
};

let supabaseClient: SupabaseClient | null = null;
let cachedUrl = '';
let cachedKey = '';

export const getSupabaseClient = (): SupabaseClient => {
  const url = getEnvVar('VITE_SUPABASE_URL', '');
  const key = getEnvVar('VITE_SUPABASE_ANON_KEY', '');

  // Se as credenciais mudaram, recria o cliente
  if (supabaseClient && (url !== cachedUrl || key !== cachedKey)) {
    supabaseClient = null;
  }

  if (!supabaseClient && url && key) {
    supabaseClient = createClient(url, key);
    cachedUrl = url;
    cachedKey = key;
  } else if (!supabaseClient) {
    supabaseClient = createClient('https://placeholder.supabase.co', 'placeholder');
  }
  return supabaseClient;
};

export const supabase = {
  from: (table: string) => getSupabaseClient().from(table),
  auth: getSupabaseClient().auth,
};

export const isSupabaseConfigured = (): boolean => {
  const url = getEnvVar('VITE_SUPABASE_URL', '');
  const key = getEnvVar('VITE_SUPABASE_ANON_KEY', '');
  return !!(url && key);
};

export const getSupabaseConfig = () => {
  const url = getEnvVar('VITE_SUPABASE_URL', '');
  const key = getEnvVar('VITE_SUPABASE_ANON_KEY', '');
  return {
    url,
    key,
  };
};
