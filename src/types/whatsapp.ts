export type StatusSessaoFluxo = 'ABERTA' | 'CONCLUIDA' | 'EXPIRADA' | 'CANCELADA';
export type EtapaFluxo = 
  | 'AGUARDANDO_IMAGEM' 
  | 'AGUARDANDO_TIPO_FLUXO' 
  | 'AGUARDANDO_CONFIRMACAO_OCR'
  | 'AGUARDANDO_TIPO_EQUIPE' 
  | 'AGUARDANDO_SELECAO_PARCEIROS' 
  | 'AGUARDANDO_SELECAO_SERVICOS' 
  | 'AGUARDANDO_CONFIRMACAO' 
  | 'CONCLUIDO';

export interface SessaoFluxoWhatsApp {
  id: string;
  tecnico_id: string;
  telefone: string;
  ordem_servico_id?: string;
  etapa_atual: EtapaFluxo;
  status: StatusSessaoFluxo;
  ultimo_payload_recebido?: string;
  criada_em: string;
  atualizada_em: string;
  tecnico?: import('./tecnicos').Tecnico;
  ordem_servico?: import('./ordens').OrdemServico;
}

export interface SessaoFluxoCreateInput {
  tecnico_id: string;
  telefone: string;
  ordem_servico_id?: string;
  etapa_atual?: EtapaFluxo;
  status?: StatusSessaoFluxo;
  ultimo_payload_recebido?: string;
}

export interface EvolutionWebhookPayload {
  event: string;
  instance: string;
  data: EvolutionMessageData;
}

export interface EvolutionMessageData {
  key: {
    id: string;
    remoteJid: string;
    fromMe: boolean;
    participant?: string;
  };
  message: {
    imageMessage?: {
      url: string;
      mimetype: string;
      caption?: string;
      fileSha256?: string;
      fileLength?: string;
      mediaKey?: string;
      pngThumbnail?: string;
    };
    videoMessage?: {
      url: string;
      mimetype: string;
      caption?: string;
    };
    documentMessage?: {
      url: string;
      mimetype: string;
      fileName?: string;
    };
    conversation?: string;
    extendedTextMessage?: {
      text: string;
    };
  };
  pushName?: string;
  messageTimestamp?: string;
}

export interface EvolutionSendMessageRequest {
  number: string;
  text?: string;
  mediaUrl?: string;
}

export interface EvolutionSendMessageResponse {
  key: {
    id: string;
    remoteJid: string;
  };
  message: object;
}
