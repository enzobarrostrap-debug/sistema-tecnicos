import { getSupabaseClient } from '../lib/databaseProvider';

export interface MigrationProgress {
  etapa: string;
  atual: number;
  total: number;
}

interface MigrationResult {
  success: boolean;
  message: string;
  detalhes: Record<string, number>;
}

type ProgressCallback = (progress: MigrationProgress) => void;

const STORAGE_MAP: Record<string, string> = {
  tecnicos: 'sistema_tecnicos_tecnicos',
  servicos: 'sistema_tecnicos_servicos',
  excecoes_tecnicos: 'sistema_tecnicos_excecoes',
  ordens_servico: 'sistema_tecnicos_ordens',
  itens_ordem: 'sistema_tecnicos_itens_ordens',
  historico_ordem: 'sistema_tecnicos_historico_ordens',
  sessoes_fluxo_whatsapp: 'sistema_tecnicos_sessoes_whatsapp',
  ordens_tecnicos: 'sistema_tecnicos_ordens_tecnicos',
};

function readLocalData(table: string): any[] {
  const storageKey = STORAGE_MAP[table];
  const stored = localStorage.getItem(storageKey);
  return stored ? JSON.parse(stored) : [];
}

function generateId(): string {
  return crypto.randomUUID();
}

export async function migrateToSupabase(
  onProgress: ProgressCallback
): Promise<MigrationResult> {
  const supabase = getSupabaseClient();
  const detalhes: Record<string, number> = {};
  const idMap: Record<string, string> = {};

  const report = (etapa: string, atual: number, total: number) => {
    onProgress({ etapa, atual, total });
  };

  try {
    // 1. Técnicos
    const tecnicos = readLocalData('tecnicos');
    report('Migrando técnicos...', 0, tecnicos.length);
    for (let i = 0; i < tecnicos.length; i++) {
      const t = tecnicos[i];
      const { data, error } = await supabase
        .from('tecnicos')
        .insert({
          id: generateId(),
          nome: t.nome,
          telefone_whatsapp: t.telefone_whatsapp,
          tipo_vinculo: t.tipo_vinculo,
          ativo: t.ativo ?? true,
          chave_pix: t.chave_pix || null,
          observacoes: t.observacoes || null,
          criado_em: t.criado_em || new Date().toISOString(),
          atualizado_em: t.atualizado_em || new Date().toISOString(),
        })
        .select('id')
        .single();
      if (error) throw new Error(`Erro ao migrar técnico ${t.nome}: ${error.message}`);
      idMap[t.id] = data.id;
      report('Migrando técnicos...', i + 1, tecnicos.length);
    }
    detalhes.tecnicos = tecnicos.length;

    // 2. Serviços
    const servicos = readLocalData('servicos');
    report('Migrando serviços...', 0, servicos.length);
    for (let i = 0; i < servicos.length; i++) {
      const s = servicos[i];
      const { data, error } = await supabase
        .from('servicos')
        .insert({
          id: generateId(),
          nome_servico: s.nome_servico,
          codigo_servico: s.codigo_servico || null,
          valor_clt: s.valor_clt,
          valor_terceiro: s.valor_terceiro,
          valor_comissionado: s.valor_comissionado || null,
          valor_base_operadora: s.valor_base_operadora || 0,
          ativo: s.ativo ?? true,
          categoria: s.categoria || null,
          observacoes: s.observacoes || null,
          criado_em: s.criado_em || new Date().toISOString(),
          atualizado_em: s.atualizado_em || new Date().toISOString(),
        })
        .select('id')
        .single();
      if (error) throw new Error(`Erro ao migrar serviço ${s.nome_servico}: ${error.message}`);
      idMap[s.id] = data.id;
      report('Migrando serviços...', i + 1, servicos.length);
    }
    detalhes.servicos = servicos.length;

    // 3. Exceções
    const excecoes = readLocalData('excecoes_tecnicos');
    report('Migrando exceções...', 0, excecoes.length);
    for (let i = 0; i < excecoes.length; i++) {
      const e = excecoes[i];
      const novoTecId = idMap[e.tecnico_id];
      const novoServId = idMap[e.servico_id];
      if (!novoTecId || !novoServId) continue;
      const { error } = await supabase.from('excecoes_tecnicos').insert({
        id: generateId(),
        tecnico_id: novoTecId,
        servico_id: novoServId,
        valor_excecao_clt: e.valor_excecao_clt || null,
        valor_excecao_terceiro: e.valor_excecao_terceiro || null,
        motivo: e.motivo || 'Migração',
        ativo: e.ativo ?? true,
        criado_em: e.criado_em || new Date().toISOString(),
        atualizado_em: e.atualizado_em || new Date().toISOString(),
      });
      if (error) throw new Error(`Erro ao migrar exceção: ${error.message}`);
      report('Migrando exceções...', i + 1, excecoes.length);
    }
    detalhes.excecoes = excecoes.length;

    // 4. Ordens de Serviço
    const ordens = readLocalData('ordens_servico');
    report('Migrando ordens de serviço...', 0, ordens.length);
    for (let i = 0; i < ordens.length; i++) {
      const o = ordens[i];
      const novoTecId = o.tecnico_id ? (idMap[o.tecnico_id] || null) : null;
      const { data, error } = await supabase
        .from('ordens_servico')
        .insert({
          id: generateId(),
          tecnico_id: novoTecId,
          numero_os: o.numero_os,
          data_execucao: o.data_execucao,
          origem: o.origem || 'MANUAL',
          status: o.status || 'RECEBIDA',
          categoria: o.categoria || null,
          eh_colaborativo: o.eh_colaborativo || false,
          valor_total_calculado: o.valor_total_calculado || 0,
          valor_receita_operadora: o.valor_receita_operadora || 0,
          observacoes: o.observacoes || null,
          print_os_url: o.print_os_url || null,
          codigo_cliente: o.codigo_cliente || null,
          nome_cliente: o.nome_cliente || null,
          endereco_cliente: o.endereco_cliente || null,
          telefone_cliente: o.telefone_cliente || null,
          criado_em: o.criado_em || new Date().toISOString(),
          atualizado_em: o.atualizado_em || new Date().toISOString(),
        })
        .select('id')
        .single();
      if (error) throw new Error(`Erro ao migrar OS ${o.numero_os}: ${error.message}`);
      idMap[o.id] = data.id;
      report('Migrando ordens de serviço...', i + 1, ordens.length);
    }
    detalhes.ordens_servico = ordens.length;

    // 5. Itens da Ordem
    const itens = readLocalData('itens_ordem');
    report('Migrando itens...', 0, itens.length);
    for (let i = 0; i < itens.length; i++) {
      const item = itens[i];
      const novaOrdemId = idMap[item.ordem_servico_id];
      const novoServId = idMap[item.servico_id];
      if (!novaOrdemId || !novoServId) continue;
      const { error } = await supabase.from('itens_ordem').insert({
        id: generateId(),
        ordem_servico_id: novaOrdemId,
        servico_id: novoServId,
        quantidade: item.quantidade || 1,
        valor_unitario_aplicado: item.valor_unitario_aplicado || 0,
        origem_valor: item.origem_valor || 'TABELA_PADRAO',
        observacoes: item.observacoes || null,
      });
      if (error) throw new Error(`Erro ao migrar item: ${error.message}`);
      report('Migrando itens...', i + 1, itens.length);
    }
    detalhes.itens_ordem = itens.length;

    // 6. Histórico
    const historicos = readLocalData('historico_ordem');
    report('Migrando histórico...', 0, historicos.length);
    for (let i = 0; i < historicos.length; i++) {
      const h = historicos[i];
      const novaOrdemId = idMap[h.ordem_servico_id];
      if (!novaOrdemId) continue;
      const { error } = await supabase.from('historico_ordem').insert({
        id: generateId(),
        ordem_servico_id: novaOrdemId,
        evento: h.evento,
        descricao: h.descricao,
        payload_json: h.payload_json || null,
        criado_em: h.criado_em || new Date().toISOString(),
      });
      if (error) throw new Error(`Erro ao migrar histórico: ${error.message}`);
      report('Migrando histórico...', i + 1, historicos.length);
    }
    detalhes.historico_ordem = historicos.length;

    // 7. Ordens Técnicos (colaborativo)
    const ordensTecnicos = readLocalData('ordens_tecnicos');
    report('Migrando vínculos técnicos...', 0, ordensTecnicos.length);
    for (let i = 0; i < ordensTecnicos.length; i++) {
      const ot = ordensTecnicos[i];
      const novaOrdemId = idMap[ot.ordem_servico_id];
      const novoTecId = idMap[ot.tecnico_id];
      if (!novaOrdemId || !novoTecId) continue;
      const { error } = await supabase.from('ordens_tecnicos').insert({
        id: generateId(),
        ordem_servico_id: novaOrdemId,
        tecnico_id: novoTecId,
        percentual_divisao: ot.percentual_divisao || 50,
        valor_final: ot.valor_final || 0,
      });
      if (error) throw new Error(`Erro ao migrar vínculo técnico: ${error.message}`);
      report('Migrando vínculos técnicos...', i + 1, ordensTecnicos.length);
    }
    detalhes.ordens_tecnicos = ordensTecnicos.length;

    // 8. Sessões WhatsApp (opcional)
    const sessoes = readLocalData('sessoes_fluxo_whatsapp');
    if (sessoes.length > 0) {
      report('Migrando sessões WhatsApp...', 0, sessoes.length);
      for (let i = 0; i < sessoes.length; i++) {
        const sess = sessoes[i];
        const novoTecId = idMap[sess.tecnico_id];
        const novaOrdemId = sess.ordem_servico_id ? (idMap[sess.ordem_servico_id] || null) : null;
        if (!novoTecId) continue;
        const { error } = await supabase.from('sessoes_fluxo_whatsapp').insert({
          id: generateId(),
          tecnico_id: novoTecId,
          telefone: sess.telefone,
          ordem_servico_id: novaOrdemId,
          etapa_atual: sess.etapa_atual || 'AGUARDANDO_IMAGEM',
          status: sess.status || 'ABERTA',
          ultimo_payload_recebido: sess.ultimo_payload_recebido || null,
          criada_em: sess.criada_em || new Date().toISOString(),
          atualizada_em: sess.atualizada_em || new Date().toISOString(),
        });
        if (error) throw new Error(`Erro ao migrar sessão WhatsApp: ${error.message}`);
        report('Migrando sessões WhatsApp...', i + 1, sessoes.length);
      }
      detalhes.sessoes_fluxo_whatsapp = sessoes.length;
    }

    return {
      success: true,
      message: 'Migração concluída com sucesso!',
      detalhes,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    return { success: false, message, detalhes };
  }
}
