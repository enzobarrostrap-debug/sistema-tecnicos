import { EvolutionSendMessageResponse } from '../../types/whatsapp';

const getConfig = () => ({
  url: localStorage.getItem('EVOLUTION_API_URL') || 'http://localhost:8080',
  apiKey: localStorage.getItem('EVOLUTION_API_KEY') || '',
  instance: localStorage.getItem('EVOLUTION_INSTANCE_NAME') || 'default',
});

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'apikey': getConfig().apiKey,
});

export const evolutionApi = {
  setConfig(url: string, apiKey: string, instance: string): void {
    localStorage.setItem('EVOLUTION_API_URL', url);
    localStorage.setItem('EVOLUTION_API_KEY', apiKey);
    localStorage.setItem('EVOLUTION_INSTANCE_NAME', instance);
  },

  getConfig(): { url: string; apiKey: string; instance: string } {
    return getConfig();
  },

  async sendMessage(number: string, text: string): Promise<EvolutionSendMessageResponse | null> {
    const config = getConfig();
    console.log('[EvolutionAPI:message-send]', { number, textLength: text.length, url: config.url, instance: config.instance });

    try {
      const response = await fetch(`${config.url}/message/sendText/${config.instance}`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          number: number,
          text: text,
        }),
      });

      if (!response.ok) {
        console.error('[EvolutionAPI:message-send-error]', {
          status: response.status,
          statusText: response.statusText,
        });
        return null;
      }

      const data = await response.json();
      console.log('[EvolutionAPI:message-send-success]', data);
      return data;
    } catch (error) {
      console.error('[EvolutionAPI:message-send-exception]', error);
      return null;
    }
  },

  async sendMediaUrl(number: string, mediaUrl: string, caption?: string): Promise<EvolutionSendMessageResponse | null> {
    const config = getConfig();
    console.log('[EvolutionAPI:media-send]', { number, mediaUrl, url: config.url, instance: config.instance });

    try {
      const response = await fetch(`${config.url}/message/sendMedia/${config.instance}`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          number: number,
          mediaUrl: mediaUrl,
          caption: caption,
        }),
      });

      if (!response.ok) {
        console.error('[EvolutionAPI:media-send-error]', {
          status: response.status,
          statusText: response.statusText,
        });
        return null;
      }

      const data = await response.json();
      console.log('[EvolutionAPI:media-send-success]', data);
      return data;
    } catch (error) {
      console.error('[EvolutionAPI:media-send-exception]', error);
      return null;
    }
  },

  async downloadMedia(mediaUrl: string): Promise<Blob | null> {
    const config = getConfig();
    console.log('[EvolutionAPI:media-download]', { mediaUrl, url: config.url });

    try {
      const response = await fetch(`${config.url}/chat/getMedia/${mediaUrl}`, {
        method: 'GET',
        headers: getHeaders(),
      });

      if (!response.ok) {
        console.error('[EvolutionAPI:media-download-error]', {
          status: response.status,
          statusText: response.statusText,
        });
        return null;
      }

      const blob = await response.blob();
      console.log('[EvolutionAPI:media-download-success]', { size: blob.size });
      return blob;
    } catch (error) {
      console.error('[EvolutionAPI:media-download-exception]', error);
      return null;
    }
  },

  async getInstanceStatus(): Promise<{ status: string } | null> {
    const config = getConfig();
    console.log('[EvolutionAPI:instance-status]', { url: config.url, instance: config.instance });

    try {
      const response = await fetch(`${config.url}/instance/connectionState/${config.instance}`, {
        method: 'GET',
        headers: getHeaders(),
      });

      if (!response.ok) {
        console.error('[EvolutionAPI:instance-status-error]', {
          status: response.status,
          statusText: response.statusText,
        });
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('[EvolutionAPI:instance-status-success]', data);
      return { status: data.instance?.state || 'unknown' };
    } catch (error) {
      console.error('[EvolutionAPI:instance-status-exception]', error);
      throw error;
    }
  },
};
