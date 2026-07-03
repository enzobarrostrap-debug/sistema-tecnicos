import { EvolutionWebhookPayload } from '../../types';

export const evolutionMessageParser = {
  parseTextMessage(payload: EvolutionWebhookPayload): string | null {
    if (payload.data.message?.conversation) {
      return payload.data.message.conversation;
    }
    if (payload.data.message?.extendedTextMessage?.text) {
      return payload.data.message.extendedTextMessage.text;
    }
    return null;
  },

  parseImageMessage(payload: EvolutionWebhookPayload): { url?: string; caption?: string; mimetype?: string } | null {
    const imageMessage = payload.data.message?.imageMessage;
    if (!imageMessage) {
      return null;
    }
    return {
      url: imageMessage.url,
      caption: imageMessage.caption,
      mimetype: imageMessage.mimetype,
    };
  },

  parseSenderInfo(payload: EvolutionWebhookPayload): { phoneNumber: string; pushName?: string } {
    return {
      phoneNumber: payload.data.key.remoteJid.replace('@s.whatsapp.net', ''),
      pushName: payload.data.pushName,
    };
  },

  parseMessageTimestamp(payload: EvolutionWebhookPayload): number | null {
    if (payload.data.messageTimestamp) {
      return parseInt(payload.data.messageTimestamp, 10);
    }
    return null;
  },

  parseSelectionResponse(text: string): number[] {
    return text
      .split(/[,;\n]+/)
      .map(s => s.trim())
      .filter(s => /^\d+$/.test(s))
      .map(s => parseInt(s, 10));
  },

  isConfirmation(text: string): boolean {
    const upper = text.toUpperCase().trim();
    return upper === 'SIM' || upper === 'S' || upper === 'CONFIRMAR' || upper === 'CONFIRMA';
  },

  isCancellation(text: string): boolean {
    const upper = text.toUpperCase().trim();
    return upper === 'NÃO' || upper === 'NAO' || upper === 'N' || upper === 'CANCELAR' || upper === 'CANCEL';
  },

  parseServiceSelection(text: string): { valid: boolean; numbers: number[]; hasInvalid: boolean } {
    const numbers = this.parseSelectionResponse(text);
    const hasInvalid = numbers.some(n => n <= 0);
    return {
      valid: numbers.length > 0 && !hasInvalid,
      numbers,
      hasInvalid,
    };
  },
};
