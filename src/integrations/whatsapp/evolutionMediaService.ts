import { evolutionApi } from './evolutionApi';

export const evolutionMediaService = {
  async downloadAndSaveMedia(mediaUrl: string, ordemId: string): Promise<string | null> {
    console.log('[EvolutionAPI:media-download]', { mediaUrl, ordemId });

    try {
      const blob = await evolutionApi.downloadMedia(mediaUrl);
      
      if (!blob) {
        console.error('[EvolutionAPI:media-download-failed] Não foi possível baixar a mídia');
        return null;
      }

      const reader = new FileReader();
      
      return new Promise((resolve) => {
        reader.onloadend = () => {
          const base64data = reader.result as string;
          
          const extension = this.getExtensionFromMime(blob.type);
          const fileName = `os_${ordemId}_${Date.now()}.${extension}`;
          
          const storageKey = `sistema_tecnicos_print_${ordemId}`;
          localStorage.setItem(storageKey, base64data);
          
          console.log('[EvolutionAPI:media-saved]', { fileName, size: blob.size });
          resolve(fileName);
        };
        
        reader.onerror = () => {
          console.error('[EvolutionAPI:media-read-error]');
          resolve(null);
        };
        
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('[EvolutionAPI:media-download-exception]', error);
      return null;
    }
  },

  getExtensionFromMime(mimeType: string): string {
    const mimeToExtension: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'video/mp4': 'mp4',
      'video/3gpp': '3gp',
      'application/pdf': 'pdf',
    };
    
    return mimeToExtension[mimeType] || 'bin';
  },

  getMediaUrlFromMessage(message: { url?: string; mediaKey?: string }): string | null {
    return message.url || null;
  },

  getBase64FromLocalStorage(ordemId: string): string | null {
    const storageKey = `sistema_tecnicos_print_${ordemId}`;
    return localStorage.getItem(storageKey);
  },

  async deleteMediaFromLocalStorage(ordemId: string): Promise<void> {
    const storageKey = `sistema_tecnicos_print_${ordemId}`;
    localStorage.removeItem(storageKey);
  },
};
