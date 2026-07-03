import { SessaoFluxoWhatsApp, SessaoFluxoCreateInput, StatusSessaoFluxo, EvolutionWebhookPayload } from '../types';
import { tecnicosService } from './tecnicosService';
import { servicosConfigService } from './servicosConfigService';
import { infraConfigService } from './infraConfigService';
import { ordensServicoService } from './ordensServicoService';
import { evolutionApi } from '../integrations/whatsapp/evolutionApi';
import { evolutionMediaService } from '../integrations/whatsapp/evolutionMediaService';
import { evolutionMessageParser } from '../integrations/whatsapp/evolutionMessageParser';
import { aiService } from '../integrations/ai/aiService';

const STORAGE_KEY_Sessoes = 'sistema_tecnicos_sessoes_whatsapp';

const getStoredSessoes = (): SessaoFluxoWhatsApp[] => {
  const stored = localStorage.getItem(STORAGE_KEY_Sessoes);
  return stored ? JSON.parse(stored) : [];
};

const saveSessoes = (sessoes: SessaoFluxoWhatsApp[]): void => {
  localStorage.setItem(STORAGE_KEY_Sessoes, JSON.stringify(sessoes));
};

const generateId = (): string => {
  return `ses_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const whatsappFlowService = {
  async getAllSessoes(): Promise<SessaoFluxoWhatsApp[]> {
    console.log('[WhatsAppFlow:getAllSessoes]');
    return getStoredSessoes();
  },

  async getSessaoByTelefone(telefone: string): Promise<SessaoFluxoWhatsApp | undefined> {
    console.log('[WhatsAppFlow:getSessaoByTelefone]', { telefone });
    const sessoes = getStoredSessoes();
    return sessoes.find(s => s.telefone === telefone && s.status === 'ABERTA');
  },

  async getSessaoById(id: string): Promise<SessaoFluxoWhatsApp | undefined> {
    console.log('[WhatsAppFlow:getSessaoById]', { id });
    return getStoredSessoes().find(s => s.id === id);
  },

  async criarSessao(input: SessaoFluxoCreateInput): Promise<SessaoFluxoWhatsApp> {
    console.log('[WhatsAppFlow:criarSessao]', input);
    const sessoes = getStoredSessoes();
    const now = new Date().toISOString();
    
    const novaSessao: SessaoFluxoWhatsApp = {
      id: generateId(),
      ...input,
      etapa_atual: input.etapa_atual || 'AGUARDANDO_IMAGEM',
      status: input.status || 'ABERTA',
      criada_em: now,
      atualizada_em: now,
    };
    
    sessoes.push(novaSessao);
    saveSessoes(sessoes);
    
    return novaSessao;
  },

  async atualizarSessao(id: string, updates: Partial<SessaoFluxoWhatsApp>): Promise<SessaoFluxoWhatsApp | null> {
    console.log('[WhatsAppFlow:atualizarSessao]', { id, updates });
    const sessoes = getStoredSessoes();
    const index = sessoes.findIndex(s => s.id === id);
    
    if (index === -1) {
      return null;
    }
    
    const atualizada: SessaoFluxoWhatsApp = {
      ...sessoes[index],
      ...updates,
      atualizada_em: new Date().toISOString(),
    };
    
    sessoes[index] = atualizada;
    saveSessoes(sessoes);
    
    return atualizada;
  },

  async encerrarSessao(id: string, status: StatusSessaoFluxo): Promise<SessaoFluxoWhatsApp | null> {
    console.log('[WhatsAppFlow:encerrarSessao]', { id, status });
    return this.atualizarSessao(id, { status });
  },

  async processarMensagem(payload: EvolutionWebhookPayload): Promise<void> {
    console.log('[WhatsAppFlow:processarMensagem]', payload);
    
    const telefone = payload.data.key.remoteJid.replace('@s.whatsapp.net', '');
    const mensagem = payload.data.message?.conversation || payload.data.message?.extendedTextMessage?.text;
    const temImagem = !!payload.data.message?.imageMessage;
    
    const tecnico = await tecnicosService.getByTelefone(telefone);
    
    if (!tecnico) {
      console.log('[WhatsAppFlow:tecnico-nao-encontrado]', { telefone });
      await evolutionApi.sendMessage(telefone, 'Técnico não cadastrado. Por favor, entre em contato com o administrador.');
      return;
    }
    
    if (!tecnico.ativo) {
      await evolutionApi.sendMessage(telefone, 'Técnico inativo. Por favor, entre em contato com o administrador.');
      return;
    }
    
    let sessao = await this.getSessaoByTelefone(telefone);
    
    if (temImagem) {
      if (sessao && sessao.status === 'ABERTA') {
        await this.encerrarSessao(sessao.id, 'CANCELADA');
      }
      
      const novaOrdem = await ordensServicoService.create({
        tecnico_id: tecnico.id,
        numero_os: '',
        data_execucao: new Date().toISOString().split('T')[0],
        origem: 'WHATSAPP',
        mensagem_origem_id: payload.data.key.id,
        status: 'RECEBIDA',
      });
      
      sessao = await this.criarSessao({
        tecnico_id: tecnico.id,
        telefone,
        ordem_servico_id: novaOrdem.id,
        etapa_atual: 'AGUARDANDO_TIPO_FLUXO',
        ultimo_payload_recebido: JSON.stringify(payload),
      });
      
      await ordensServicoService.adicionarHistorico(
        novaOrdem.id,
        'IMAGEM_RECEBIDA',
        'Print da OS recebido via WhatsApp',
        payload
      );

      // OCR: baixa a imagem e tenta extrair dados automaticamente
      await evolutionApi.sendMessage(telefone, '📷 Recebi sua imagem! Estou analisando...');
      
      try {
        const imageInfo = evolutionMessageParser.parseImageMessage(payload);
        const mediaUrl = imageInfo?.url;
        
        if (mediaUrl) {
          const fileName = await evolutionMediaService.downloadAndSaveMedia(mediaUrl, novaOrdem.id);
          const base64 = evolutionMediaService.getBase64FromLocalStorage(novaOrdem.id);
          
          if (base64 && aiService.isConfigured()) {
            const result = await aiService.analyzeOSImage(base64.replace('data:image/jpeg;base64,', '').replace('data:image/png;base64,', ''));
            
            if (result.success) {
              const updateData: Record<string, any> = {};
              if (result.numero_os) updateData.numero_os = result.numero_os;
              if (result.cliente) updateData.nome_cliente = result.cliente;
              if (result.endereco) updateData.endereco_cliente = result.endereco;
              if (result.observacoes) updateData.observacoes = result.observacoes;
              
              await ordensServicoService.update(novaOrdem.id, updateData);
              
              // Tenta casar serviços identificados com serviços cadastrados
              if (result.servicos_identificados && result.servicos_identificados.length > 0) {
                await this.tentarAssociarServicos(novaOrdem.id, telefone, result.servicos_identificados);
                return;
              }
            } else {
              console.warn('[WhatsAppFlow:ocr] OCR falhou:', result.error);
            }
          }
        }
      } catch (err) {
        console.warn('[WhatsAppFlow:ocr] Erro no OCR:', err);
      }
      
      await evolutionApi.sendMessage(telefone, 'Como deseja classificar esta OS?\n\n1. Normal (Serviços padrão)\n2. Infraestrutura');
      return;
    }
    
    if (mensagem && sessao && sessao.status === 'ABERTA') {
      await this.atualizarSessao(sessao.id, {
        ultimo_payload_recebido: JSON.stringify(payload),
      });
      
      if (sessao.etapa_atual === 'AGUARDANDO_CONFIRMACAO_OCR') {
        await this.processarConfirmacaoOCR(sessao, mensagem);
        return;
      }

      if (sessao.etapa_atual === 'AGUARDANDO_TIPO_FLUXO') {
        await this.processarSelecaoTipoFluxo(sessao, mensagem);
        return;
      }

      if (sessao.etapa_atual === 'AGUARDANDO_TIPO_EQUIPE') {
        await this.processarSelecaoEquipe(sessao, mensagem);
        return;
      }

      if (sessao.etapa_atual === 'AGUARDANDO_SELECAO_PARCEIROS') {
        await this.processarSelecaoParceiros(sessao, mensagem);
        return;
      }
      
      if (sessao.etapa_atual === 'AGUARDANDO_SELECAO_SERVICOS') {
        await this.processarSelecaoServicos(sessao, mensagem);
        return;
      }
      
      if (sessao.etapa_atual === 'AGUARDANDO_CONFIRMACAO') {
        await this.processarConfirmacao(sessao, mensagem);
        return;
      }
    }
  },

  gerarMensagemListaServicos(servicos: { id: string; nome_servico: string; codigo_servico?: string }[]): string {
    let mensagem = 'Selecione os serviços realizados (informe os números separados por vírgula):\n\n';
    
    servicos.forEach((servico, index) => {
      const codigo = servico.codigo_servico ? `[${servico.codigo_servico}] ` : '';
      mensagem += `${index + 1}. ${codigo}${servico.nome_servico}\n`;
    });
    
    mensagem += '\nExemplo: 1, 3, 5';
    
    return mensagem;
  },

  gerarMensagemListaTecnicos(tecnicos: import('../types').Tecnico[]): string {
    let mensagem = 'Com quem você trabalhou? Selecione os parceiros (informe os números separados por vírgula):\n\n';
    
    tecnicos.forEach((t, index) => {
      mensagem += `${index + 1}. ${t.nome}\n`;
    });
    
    mensagem += '\nExemplo: 1, 3';
    return mensagem;
  },

  gerarMensagemListaInfra(tiposInfra: import('../types').TipoOsInfra[]): string {
    let mensagem = 'Selecione os itens de infraestrutura realizados (informe os números separados por vírgula):\n\n';
    
    let globalIndex = 1;
    tiposInfra.forEach((tipo) => {
      mensagem += `*${tipo.nome}*\n`;
      tipo.itens?.forEach(item => {
        mensagem += `${globalIndex++}. ${item.nome}\n`;
      });
      mensagem += '\n';
    });
    
    mensagem += 'Exemplo: 1, 4';
    return mensagem;
  },

  async processarSelecaoTipoFluxo(sessao: SessaoFluxoWhatsApp, mensagem: string): Promise<void> {
    const opcao = mensagem.trim();
    const categoria = opcao === '2' ? 'INFRA' : 'GERAL';
    
    await ordensServicoService.update(sessao.ordem_servico_id!, { categoria });
    
    await this.atualizarSessao(sessao.id, {
      etapa_atual: 'AGUARDANDO_TIPO_EQUIPE'
    });
    
    await evolutionApi.sendMessage(sessao.telefone, 'Trabalhou sozinho ou com parceiros?\n\n1. Sozinho\n2. Com equipe');
  },

  async processarSelecaoEquipe(sessao: SessaoFluxoWhatsApp, mensagem: string): Promise<void> {
    const opcao = mensagem.trim();
    
    if (opcao === '2') {
      const tecnicosAtivos = await tecnicosService.getAtivos();
      const outrosTecnicos = tecnicosAtivos.filter(t => t.id !== sessao.tecnico_id);
      
      if (outrosTecnicos.length === 0) {
        await evolutionApi.sendMessage(sessao.telefone, 'Não há outros técnicos ativos para selecionar. Prosseguindo como Solo.');
        await this.prosseguirParaSelecaoServicos(sessao);
        return;
      }

      await ordensServicoService.update(sessao.ordem_servico_id!, { eh_colaborativo: true });
      
      await this.atualizarSessao(sessao.id, {
        etapa_atual: 'AGUARDANDO_SELECAO_PARCEIROS'
      });
      
      const msg = this.gerarMensagemListaTecnicos(outrosTecnicos);
      await evolutionApi.sendMessage(sessao.telefone, msg);
    } else {
      await this.prosseguirParaSelecaoServicos(sessao);
    }
  },

  async processarSelecaoParceiros(sessao: SessaoFluxoWhatsApp, mensagem: string): Promise<void> {
    const tecnicosAtivos = await tecnicosService.getAtivos();
    const outrosTecnicos = tecnicosAtivos.filter(t => t.id !== sessao.tecnico_id);
    
    const numeros = mensagem.split(/[,;\n]+/).map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
    const parceirosSelecionados = numeros
      .map(n => outrosTecnicos[n - 1])
      .filter(t => !!t);

    if (parceirosSelecionados.length === 0) {
      await evolutionApi.sendMessage(sessao.telefone, 'Nenhum técnico válido selecionado. Tente novamente.');
      return;
    }

    const todosTecnicosIds = [sessao.tecnico_id, ...parceirosSelecionados.map(p => p.id)];
    await ordensServicoService.atualizarTecnicosOrdem(sessao.ordem_servico_id!, todosTecnicosIds);
    
    await this.prosseguirParaSelecaoServicos(sessao);
  },

  async prosseguirParaSelecaoServicos(sessao: SessaoFluxoWhatsApp): Promise<void> {
    const ordem = await ordensServicoService.getById(sessao.ordem_servico_id!);
    
    await this.atualizarSessao(sessao.id, {
      etapa_atual: 'AGUARDANDO_SELECAO_SERVICOS'
    });

    if (ordem?.categoria === 'INFRA') {
      const tiposInfra = await infraConfigService.getTiposInfraAtivos();
      const msg = this.gerarMensagemListaInfra(tiposInfra);
      await evolutionApi.sendMessage(sessao.telefone, msg);
    } else {
      const servicosAtivos = await servicosConfigService.getServicosAtivos();
      const msg = this.gerarMensagemListaServicos(servicosAtivos);
      await evolutionApi.sendMessage(sessao.telefone, msg);
    }
  },

  async processarSelecaoServicos(sessao: SessaoFluxoWhatsApp, mensagem: string): Promise<void> {
    console.log('[WhatsAppFlow:processarSelecaoServicos]', { sessaoId: sessao.id, mensagem });
    
    const ordem = await ordensServicoService.getById(sessao.ordem_servico_id!);
    const numerosSelecionados = mensagem
      .split(/[,;\n]+/)
      .map(s => s.trim())
      .filter(s => /^\d+$/.test(s))
      .map(s => parseInt(s, 10));
    
    if (numerosSelecionados.length === 0) {
      await evolutionApi.sendMessage(sessao.telefone, 'Nenhum número válido selecionado. Por favor, tente novamente.');
      return;
    }
    
    let resultado;

    if (ordem?.categoria === 'INFRA') {
      const tiposInfra = await infraConfigService.getTiposInfraAtivos();
      const todosItens = tiposInfra.flatMap(t => t.itens || []);
      const itensSelecionados: { item_id: string; quantidade: number }[] = [];

      for (const numero of numerosSelecionados) {
        const index = numero - 1;
        if (index >= 0 && index < todosItens.length) {
          itensSelecionados.push({
            item_id: todosItens[index].id,
            quantidade: 1,
          });
        }
      }

      if (itensSelecionados.length === 0) {
        await evolutionApi.sendMessage(sessao.telefone, 'Nenhum item válido selecionado. Tente novamente.');
        return;
      }

      resultado = await ordensServicoService.calcularOrdemInfra(sessao.ordem_servico_id!, itensSelecionados);
    } else {
      const servicosAtivos = await servicosConfigService.getServicosAtivos();
      const itensSelecionados: { servico_id: string; quantidade: number }[] = [];
      
      for (const numero of numerosSelecionados) {
        const index = numero - 1;
        if (index >= 0 && index < servicosAtivos.length) {
          itensSelecionados.push({
            servico_id: servicosAtivos[index].id,
            quantidade: 1,
          });
        }
      }
      
      if (itensSelecionados.length === 0) {
        await evolutionApi.sendMessage(sessao.telefone, 'Nenhum serviço válido selecionado. Tente novamente.');
        return;
      }
      
      resultado = await ordensServicoService.calcularOrdem(sessao.ordem_servico_id!, itensSelecionados);
    }
    
    let resumo = `Resumo dos serviços:\n\n`;
    resultado.itens.forEach((item: import('./calculoProducaoService').ResultadoCalculoItem) => {
      resumo += `- ${item.servico_nome}: R$ ${item.valor_unitario.toFixed(2)} x ${item.quantidade} = R$ ${item.valor_total.toFixed(2)}\n`;
    });
    resumo += `\nTotal: R$ ${resultado.valor_total.toFixed(2)}\n\n`;
    resumo += `Confirma? (responda SIM para confirmar ou NÃO para revisar)`;
    
    await evolutionApi.sendMessage(sessao.telefone, resumo);
    
    await this.atualizarSessao(sessao.id, {
      etapa_atual: 'AGUARDANDO_CONFIRMACAO',
    });
    
    await ordensServicoService.adicionarHistorico(
      sessao.ordem_servico_id!,
      'SERVICOS_SELECIONADOS',
      `Itens selecionados via WhatsApp`,
      { resultado }
    );
  },

  async processarConfirmacaoOCR(sessao: SessaoFluxoWhatsApp, mensagem: string): Promise<void> {
    console.log('[WhatsAppFlow:processarConfirmacaoOCR]', { sessaoId: sessao.id, mensagem });
    const resposta = mensagem.toUpperCase().trim();

    if (resposta === 'SIM' || resposta === 'S' || resposta === 'CONFIRMAR') {
      // Usa os serviços identificados pelo OCR
      const payload = JSON.parse(sessao.ultimo_payload_recebido || '{}');
      const indices = payload?.ocr?.servicosEncontrados || [];
      const servicosAtivos = await servicosConfigService.getServicosAtivos();
      const itensSelecionados: { servico_id: string; quantidade: number }[] = [];
      const servicosSelecionados: { nome_servico: string; codigo_servico?: string }[] = [];

      for (const idx of indices as number[]) {
        const servico = servicosAtivos[idx];
        if (servico) {
          itensSelecionados.push({ servico_id: servico.id, quantidade: 1 });
          servicosSelecionados.push({ nome_servico: servico.nome_servico, codigo_servico: servico.codigo_servico });
        }
      }

      if (itensSelecionados.length > 0) {
        const resultado = await ordensServicoService.calcularOrdem(sessao.ordem_servico_id!, itensSelecionados);
        
        let resumo = '✅ *Serviços confirmados!*\n\n';
        resultado.itens.forEach((item: any) => {
          resumo += `- ${item.servico_nome}: R$ ${item.valor_unitario.toFixed(2)} x ${item.quantidade} = R$ ${item.valor_total.toFixed(2)}\n`;
        });
        resumo += `\n*Total: R$ ${resultado.valor_total.toFixed(2)}*\n\n`;
        resumo += `Confirma? (SIM / NÃO)`;

        await this.atualizarSessao(sessao.id, { etapa_atual: 'AGUARDANDO_CONFIRMACAO' });
        await evolutionApi.sendMessage(sessao.telefone, resumo);
      } else {
        await evolutionApi.sendMessage(sessao.telefone, 'Não consegui identificar serviços válidos. Vamos fazer manualmente.\n\nComo deseja classificar esta OS?\n\n1. Normal (Serviços padrão)\n2. Infraestrutura');
        await this.atualizarSessao(sessao.id, { etapa_atual: 'AGUARDANDO_TIPO_FLUXO' });
      }
      return;
    }

    // Técnico disse não - fluxo manual
    await evolutionApi.sendMessage(sessao.telefone, 'OK, vamos fazer manualmente.\n\nComo deseja classificar esta OS?\n\n1. Normal (Serviços padrão)\n2. Infraestrutura');
    await this.atualizarSessao(sessao.id, { etapa_atual: 'AGUARDANDO_TIPO_FLUXO' });
  },

  async processarConfirmacao(sessao: SessaoFluxoWhatsApp, mensagem: string): Promise<void> {
    console.log('[WhatsAppFlow:processarConfirmacao]', { sessaoId: sessao.id, mensagem });
    
    const resposta = mensagem.toUpperCase().trim();
    
    if (resposta === 'SIM' || resposta === 'S' || resposta === 'CONFIRMAR') {
      await ordensServicoService.update(sessao.ordem_servico_id!, {
        status: 'FECHADA',
      });
      
      await ordensServicoService.adicionarHistorico(
        sessao.ordem_servico_id!,
        'CONFIRMADA',
        'Ordem de serviço confirmada pelo técnico'
      );
      
      await evolutionApi.sendMessage(
        sessao.telefone,
        'Ordem de serviço registrada com sucesso! Obrigado.'
      );
      
      await this.encerrarSessao(sessao.id, 'CONCLUIDA');
      return;
    }
    
    if (resposta === 'NÃO' || resposta === 'NAO' || resposta === 'N' || resposta === 'CANCELAR') {
      await ordensServicoService.update(sessao.ordem_servico_id!, {
        status: 'AGUARDANDO_CLASSIFICACAO',
      });
      
      await ordensServicoService.adicionarHistorico(
        sessao.ordem_servico_id!,
        'REVISAO_SOLICITADA',
        'Técnico solicitou revisão manual'
      );
      
      await evolutionApi.sendMessage(
        sessao.telefone,
        'Ordem marcada para revisão. Um administrador irá avaliar e entrar em contato.'
      );
      
      await this.encerrarSessao(sessao.id, 'CANCELADA');
      return;
    }
    
    await evolutionApi.sendMessage(
      sessao.telefone,
      'Resposta inválida. Por favor, responda SIM para confirmar ou NÃO para revisar.'
    );
  },

  async tentarAssociarServicos(ordemId: string, telefone: string, servicosIdentificados: string[]): Promise<void> {
    const servicosAtivos = await servicosConfigService.getServicosAtivos();
    const servicosEncontrados: { nome: string; codigo?: string; index: number }[] = [];

    for (const nomeOCR of servicosIdentificados) {
      const nomeLower = nomeOCR.toLowerCase().trim();
      const match = servicosAtivos.find(s =>
        s.nome_servico.toLowerCase().includes(nomeLower) ||
        nomeLower.includes(s.nome_servico.toLowerCase()) ||
        (s.codigo_servico && nomeLower.includes(s.codigo_servico.toLowerCase()))
      );
      if (match) {
        servicosEncontrados.push({
          nome: match.nome_servico,
          codigo: match.codigo_servico,
          index: servicosAtivos.indexOf(match),
        });
      }
    }

    const sessionData = { ordemId, servicosEncontrados: servicosEncontrados.map(s => s.index) };
    const sessoes = getStoredSessoes();
    const sessao = sessoes.find(s => s.ordem_servico_id === ordemId);
    if (sessao) {
      await this.atualizarSessao(sessao.id, {
        ultimo_payload_recebido: JSON.stringify({ ...JSON.parse(sessao.ultimo_payload_recebido || '{}'), ocr: sessionData }),
        etapa_atual: 'AGUARDANDO_CONFIRMACAO_OCR',
      });
    }

    if (servicosEncontrados.length > 0) {
      let msg = '📋 *Identifiquei estes serviços na imagem:*\n\n';
      servicosEncontrados.forEach((s, i) => {
        const cod = s.codigo ? ` [${s.codigo}]` : '';
        msg += `${i + 1}. ${s.nome}${cod}\n`;
      });
      msg += '\nDeseja prosseguir com estes serviços?\n';
      msg += 'Responda *SIM* para continuar ou *NÃO* para escolher manualmente.';
      await evolutionApi.sendMessage(telefone, msg);
    } else {
      await evolutionApi.sendMessage(telefone, 'Não consegui identificar serviços na imagem. Vamos fazer manualmente.\n\nComo deseja classificar esta OS?\n\n1. Normal (Serviços padrão)\n2. Infraestrutura');
    }
  },
};
