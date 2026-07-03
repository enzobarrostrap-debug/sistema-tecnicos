import { EvolutionWebhookPayload } from '../../types';
import { whatsappFlowService } from '../../services/whatsappFlowService';

export const evolutionWebhookHandler = {
  async handleWebhook(payload: EvolutionWebhookPayload): Promise<void> {
    console.log('[EvolutionAPI:webhook]', payload);

    if (!payload.data?.key?.remoteJid) {
      console.log('[EvolutionAPI:webhook-ignored] Payload inválido');
      return;
    }

    if (payload.data.key.fromMe) {
      console.log('[EvolutionAPI:webhook-ignored] Mensagem própria ignorada');
      return;
    }

    const messageType = this.getMessageType(payload);

    if (messageType === 'image') {
      console.log('[EvolutionAPI:webhook] Tipo: imagem');
      await whatsappFlowService.processarMensagem(payload);
      return;
    }

    if (messageType === 'text') {
      console.log('[EvolutionAPI:webhook] Tipo: texto');
      await whatsappFlowService.processarMensagem(payload);
      return;
    }

    console.log('[EvolutionAPI:webhook-ignored] Tipo de mensagem não suportado', messageType);
  },

  getMessageType(payload: EvolutionWebhookPayload): string | null {
    if (payload.data.message?.imageMessage) {
      return 'image';
    }
    if (payload.data.message?.conversation) {
      return 'text';
    }
    if (payload.data.message?.extendedTextMessage) {
      return 'text';
    }
    if (payload.data.message?.videoMessage) {
      return 'video';
    }
    if (payload.data.message?.documentMessage) {
      return 'document';
    }
    return null;
  },

  extractPhoneNumber(remoteJid: string): string {
    return remoteJid.replace('@s.whatsapp.net', '').replace('@g.us', '');
  },

  extractMessageId(payload: EvolutionWebhookPayload): string {
    return payload.data.key.id || '';
  },
};
