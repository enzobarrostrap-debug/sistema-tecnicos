import { useEffect, useCallback, useRef } from 'react';

const STORAGE_KEYS = {
  TECNICOS: 'sistema_tecnicos_tecnicos',
  SERVICOS: 'sistema_tecnicos_servicos',
  EXCECOES: 'sistema_tecnicos_excecoes',
  ORDENS: 'sistema_tecnicos_ordens',
  ITENS: 'sistema_tecnicos_itens_ordens',
  HISTORICO: 'sistema_tecnicos_historico_ordens',
  SESSOES: 'sistema_tecnicos_sessoes_whatsapp',
};

export type StorageEventType = keyof typeof STORAGE_KEYS;

interface UseAutoRefreshOptions {
  onUpdate?: (key: StorageEventType) => void;
  enabled?: boolean;
}

export function useAutoRefresh(options: UseAutoRefreshOptions = {}) {
  const { onUpdate, enabled = true } = options;
  const lastDataRef = useRef<Record<string, string>>({});

  const checkForUpdates = useCallback(() => {
    if (!enabled || !onUpdate) return;

    const keys = Object.values(STORAGE_KEYS);
    
    for (const key of keys) {
      try {
        const currentData = localStorage.getItem(key);
        const lastData = lastDataRef.current[key];

        if (currentData !== lastData && currentData !== null) {
          lastDataRef.current[key] = currentData;
          
          const eventKey = Object.entries(STORAGE_KEYS).find(
            ([, value]) => value === key
          )?.[0] as StorageEventType;

          if (eventKey) {
            console.log('[AutoRefresh] Dados atualizados:', eventKey);
            onUpdate(eventKey);
          }
        }
      } catch (e) {
        console.error('[AutoRefresh] Erro ao verificar:', e);
      }
    }
  }, [enabled, onUpdate]);

  useEffect(() => {
    if (!enabled) return;

    const interval = setInterval(checkForUpdates, 2000);

    window.addEventListener('storage', checkForUpdates);

    Object.values(STORAGE_KEYS).forEach(key => {
      const data = localStorage.getItem(key);
      if (data) {
        lastDataRef.current[key] = data;
      }
    });

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', checkForUpdates);
    };
  }, [enabled, checkForUpdates]);
}

export function useRefreshTrigger() {
  const triggerUpdate = (key: StorageEventType) => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS[key]);
      if (data) {
        localStorage.setItem(STORAGE_KEYS[key], data);
      }
    } catch (e) {
      console.error('[RefreshTrigger] Erro:', e);
    }
  };

  return { triggerUpdate };
}
