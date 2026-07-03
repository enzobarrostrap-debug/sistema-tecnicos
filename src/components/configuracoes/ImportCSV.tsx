import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload, Download, Loader2 } from 'lucide-react';
import { servicosConfigService } from '../../services/servicosConfigService';
import { useToast } from '../ui/Toast';
import { exportToExcel, formatServicosForExport } from '../../utils/exportUtils';
import { Servico } from '../../types';

interface ImportCSVProps {
  servicosAtuais: Servico[];
  onUpdate: () => void;
}

export function ImportCSV({ servicosAtuais, onUpdate }: ImportCSVProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { addToast } = useToast();

  const handleExport = () => {
    // Se a base estiver vazia, ele exporta 1 linha de modelo
    const base = servicosAtuais.length > 0 ? servicosAtuais : [{
      id: '',
      codigo_servico: 'EX-01',
      nome_servico: 'Instalação Padrão (Exemplo)',
      categoria: 'Infraestrutura',
      valor_clt: 60,
      valor_terceiro: 80,
      ativo: true
    }];
    exportToExcel(formatServicosForExport(base as any[]), 'Tabela_Servicos');
    addToast('success', 'Planilha exportada com sucesso!');
  };

  const processUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]) as any[];

        const uploadData: Partial<Servico>[] = [];

        for (const row of rows) {
          if (!row['Nome Serviço'] && !row['nome_servico']) continue;

          uploadData.push({
            id: row['ID Sistema (Não Alterar)'] || undefined, // Se vazio, novo
            codigo_servico: row['Código'] || '',
            nome_servico: row['Nome Serviço'] || row['nome_servico'],
            categoria: row['Categoria'] || 'Geral',
            valor_clt: parseFloat(row['Valor CLT']) || 0,
            valor_terceiro: parseFloat(row['Valor Terceiro']) || 0,
            ativo: row['Status'] === 'Inativo' ? false : true
          });
        }

        if (uploadData.length === 0) {
          addToast('error', 'Nenhuma linha válida encontrada na planilha.');
          return;
        }

        await servicosConfigService.batchUpsertServicos(uploadData);
        addToast('success', `${uploadData.length} serviços sincronizados com sucesso!`);
        onUpdate();
        
      } catch (error) {
        console.error(error);
        addToast('error', 'Falha ao processar o arquivo. Verifique se o modelo está correto.');
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="flex gap-2">
      <button
        onClick={handleExport}
        className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--text)] border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
      >
        <Download size={16} />
        <span className="hidden sm:inline">Exportar / Modelo</span>
      </button>

      <input
        type="file"
        ref={fileInputRef}
        onChange={processUpload}
        accept=".xlsx, .xls, .csv"
        className="hidden"
      />
      
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className="flex items-center gap-2 px-3 py-2 text-sm bg-[var(--accent)] text-white font-medium rounded hover:opacity-90 disabled:opacity-50 transition-all duration-200"
      >
        {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
        <span className="hidden sm:inline">{isUploading ? 'Processando...' : 'Importar Planilha'}</span>
      </button>
    </div>
  );
}
