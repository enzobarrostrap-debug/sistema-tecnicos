import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportToExcel<T extends Record<string, any>>(
  data: T[],
  filename: string,
  sheetName: string = 'Dados'
) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  
  const colWidths = Object.keys(data[0] || {}).map(key => ({
    wch: Math.max(key.length, 15)
  }));
  worksheet['!cols'] = colWidths;
  
  XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportToPDF(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  filename: string = 'relatorio'
) {
  const doc = new jsPDF();
  
  doc.setFontSize(16);
  doc.text(title, 14, 22);
  
  doc.setFontSize(10);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 30);
  
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 35,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [170, 59, 255] },
    alternateRowStyles: { fillColor: [245, 245, 245] },
  });
  
  doc.save(`${filename}_${new Date().toISOString().split('T')[0]}.pdf`);
}

export function formatOrdensForExport(ordens: any[]) {
  return ordens.map(o => ({
    'Número OS': o.numero_os,
    'Técnico': o.tecnico?.nome || '-',
    'Status': o.status,
    'Data': o.data_execucao,
    'Valor': o.valor_total_calculado?.toFixed(2) || '0.00',
    'Itens': o.itens?.length || 0,
  }));
}

export function formatTecnicosForExport(tecnicos: any[]) {
  return tecnicos.map(t => ({
    'Nome': t.nome,
    'Telefone': t.telefone_whatsapp,
    'Tipo': t.tipo_vinculo,
    'Ativo': t.ativo ? 'Sim' : 'Não',
    'Observações': t.observacoes || '-',
  }));
}

export function formatProducaoForExport(producao: any[]) {
  return producao.map(p => ({
    'Técnico': p.tecnico_nome,
    'Tipo': p.tipo_vinculo,
    'Total': p.total.toFixed(2),
    'Ordens': p.ordens_count,
  }));
}

export function formatServicosForExport(servicos: any[]) {
  return servicos.map(s => ({
    'ID Sistema (Não Alterar)': s.id,
    'Código': s.codigo_servico || '',
    'Nome Serviço': s.nome_servico,
    'Categoria': s.categoria || 'Geral',
    'Valor CLT': s.valor_clt,
    'Valor Terceiro': s.valor_terceiro,
    'Status': s.ativo ? 'Ativo' : 'Inativo'
  }));
}
