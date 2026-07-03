import { useState, useRef, useEffect } from 'react';
import { Upload, FileText, AlertTriangle, CheckCircle, Search, Info, Loader2, DollarSign } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { useToast } from '../components/ui/Toast';
import { aiService } from '../integrations/ai/aiService';
import { ordensServicoService } from '../services/ordensServicoService';

// Configurando o Worker do PDF.js para rodar de forma client-side no Vite (nativo sem servidor)
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).toString();

interface PagamentoOperadora {
  numero_os: string;
  valor_pago: number;
}

interface Divergencia {
  tipo: 'MATCH' | 'GLOSA' | 'DIVERGENCIA' | 'DESCONHECIDA';
  numero_os: string;
  valor_operadora: number;
  valor_sistema: number;
  diferenca: number;
  tecnico_nome?: string;
  data_execucao?: string;
}

export function AuditoriaOperadora() {
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [dataInicio, setDataInicio] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [dataFim, setDataFim] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0]
  );

  const [isProcessing, setIsProcessing] = useState(false);
  const [etapa, setEtapa] = useState<string>('');
  const [divergencias, setDivergencias] = useState<Divergencia[]>([]);
  const [estatisticas, setEstatisticas] = useState({
    totalGlosas: 0,
    totalPerdas: 0, // OS Feitas -> Faltaram Operadora + Diferença pra Menor
    totalMatch: 0,
    totalRecuperado: 0 // Valor bruto das glosas que deveriam ter sido pagas
  });

  const [filtroTab, setFiltroTab] = useState<'TODOS' | 'GLOSA' | 'DIVERGENCIA' | 'MATCH' | 'DESCONHECIDA'>('TODOS');

  // ---------- MOTOR DE OCR PDF LOCAL ----------
  const readPdfText = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const typedarray = new Uint8Array(e.target?.result as ArrayBuffer);
          const pdf = await pdfjsLib.getDocument({ data: typedarray }).promise;
          let fullText = '';
          
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map((item: any) => item.str).join(' ');
            fullText += pageText + '\n';
          }
          resolve(fullText);
        } catch (error) {
          reject('Falha ao desfragmentar as páginas do arquivo. O PDF pode estar corrompido ou protegido.');
        }
      };
      reader.onerror = () => reject('Erro ao ler bits do arquivo.');
      reader.readAsArrayBuffer(file);
    });
  };

  // ---------- MOTOR DE INTELIGÊNCIA ARTIFICIAL ----------
  const extrairJSONComOpenAI = async (textoPdf: string): Promise<PagamentoOperadora[]> => {
    const configIA = aiService.getConfig();
    if (!configIA || !configIA.apiKey) {
      throw new Error('Chave da OpenAI não configurada. Vá na aba Configurações de IA e insira uma Api Key válida.');
    }

    const maxChars = 20000;
    const cleanText = textoPdf.substring(0, maxChars); 

    const prompt = `Analise o seguinte texto bruto extraído de um relatório financeiro PDF de uma Operadora Telecom.
Seu ÚNICO OBJETIVO é mapear Ordens de Serviço (OS) e seus reais valores líquidos que constam como PAGOS ou DEVIDOS.
Ignore cabeçalhos, descontos de ferramentas e lixos textuais. Se não houver clareza no valor, use 0.

RETORNE ESTRITAMENTE UM ARRAY JSON NO SEGUINTE FORMATO:
[
  { "numero_os": "string (exato como na OS)", "valor_pago": number (float padrão americano ex: 15.50) }
]
Se não encontrar nenhuma, retorne []. NÃO VAZEM TEXTO ADICIONAL FORA DO JSON.

Texto Bruto:
${cleanText}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${configIA.apiKey}`
      },
      body: JSON.stringify({
        model: configIA.model || 'gpt-4o-mini',
        messages: [{ role: 'system', content: 'Você é um bot financeiro que extrai JSON array.' }, { role: 'user', content: prompt }],
        temperature: 0.1,
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Erro na comunicação criptografada com a OpenAI.');
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    const pureJSON = content.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(pureJSON) as PagamentoOperadora[];
  };

  // ---------- O CRUZADOR GENÉTICO (RECONCILIADOR) ----------
  const auditarArquivo = async (file: File) => {
    try {
      setIsProcessing(true);
      setDivergencias([]);
      
      setEtapa('1/3 📂 Extraindo Texto do PDF localmente (Zero Custos)...');
      const docText = await readPdfText(file);
      
      if (!docText || docText.length < 10) {
        throw new Error('O Arquivo não contém texto ou é feito inteiramente de imagens (PDF escaneado).');
      }

      setEtapa('2/3 🧠 Enviando ao cérebro IA para limpar e estruturar os numerais...');
      const operadorasItems = await extrairJSONComOpenAI(docText);

      if (operadorasItems.length === 0) {
        addToast('warning', 'A IA não conseguiu rastrear padrões de [Número de OS] e [Valor] nítidos no documento.');
        return;
      }

      setEtapa('3/3 ⚙️ Cruzando com seu banco de dados de produção...');
      const ordensSistema = await ordensServicoService.getAll({
        data_inicio: `${dataInicio}T00:00:00.000Z`,
        data_fim: `${dataFim}T23:59:59.999Z`
      });

      const ordensFechadas = ordensSistema.filter(o => o.status === 'FECHADA' || o.status === 'CALCULADA');

      const novasDivergencias: Divergencia[] = [];

      // 1. Procurando por Glosas (Falta na operadora) e Divergências (Pagou errado)
      for (const os of ordensFechadas) {
        if (!os.numero_os) continue;
        
        const valorCalcSist = os.valor_total_calculado || 0;
        const encontradaOperadora = operadorasItems.find(op => 
          op.numero_os.trim() === os.numero_os?.trim() || 
          os.numero_os.includes(op.numero_os) // Soft match
        );

        if (!encontradaOperadora) {
          // GLOSA CATASTRÓFICA (Técnico fez e operadora não vai te pagar)
          novasDivergencias.push({
            tipo: 'GLOSA',
            numero_os: os.numero_os,
            valor_sistema: valorCalcSist,
            valor_operadora: 0,
            diferenca: valorCalcSist,
            tecnico_nome: os.tecnicos?.[0]?.tecnico?.nome || 'Desconhecido',
            data_execucao: os.data_execucao
          });
        } else {
          // A OP PAGOU. VAMOS VER SE PAGOU CERTO.
          const dif = valorCalcSist - encontradaOperadora.valor_pago;
          if (Math.abs(dif) > 1.0) { // Tolerância de 1 real por arredondamento
            novasDivergencias.push({
              tipo: 'DIVERGENCIA',
              numero_os: os.numero_os,
              valor_sistema: valorCalcSist,
              valor_operadora: encontradaOperadora.valor_pago,
              diferenca: dif,
              tecnico_nome: os.tecnicos?.[0]?.tecnico?.nome,
              data_execucao: os.data_execucao
            });
          } else {
            // MATCH PERFEITO
            novasDivergencias.push({
              tipo: 'MATCH',
              numero_os: os.numero_os,
              valor_sistema: valorCalcSist,
              valor_operadora: encontradaOperadora.valor_pago,
              diferenca: 0,
              tecnico_nome: os.tecnicos?.[0]?.tecnico?.nome,
              data_execucao: os.data_execucao
            });
          }
        }
      }

      // 2. Procurando as DESCONHECIDAS (Operadora pagou, mas está sumida do seu BD)
      for (const op of operadorasItems) {
        const existe = novasDivergencias.find(d => d.numero_os.trim() === op.numero_os.trim());
        if (!existe) {
          novasDivergencias.push({
            tipo: 'DESCONHECIDA',
            numero_os: op.numero_os,
            valor_sistema: 0,
            valor_operadora: op.valor_pago,
            diferenca: -op.valor_pago
          });
        }
      }

      setDivergencias(novasDivergencias.sort((a,b) => b.diferenca - a.diferenca));
      
      const st = {
        totalGlosas: novasDivergencias.filter(d => d.tipo === 'GLOSA').length,
        totalRecuperado: novasDivergencias.filter(d => d.tipo === 'GLOSA').reduce((a,b) => a + b.valor_sistema, 0),
        totalMatch: novasDivergencias.filter(d => d.tipo === 'MATCH').length,
        totalPerdas: novasDivergencias.filter(d => d.tipo === 'DIVERGENCIA' || d.tipo === 'GLOSA').reduce((acc, curr) => acc + (curr.diferenca > 0 ? curr.diferenca : 0), 0)
      };
      setEstatisticas(st);

      addToast('success', 'Relatório Cruzado com Sucesso!');

    } catch (err: any) {
      console.error(err);
      addToast('error', err.message || 'Falha ao processar espelhamento do relatório.');
    } finally {
      setIsProcessing(false);
      setEtapa('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      auditarArquivo(file);
    } else {
      addToast('warning', 'Envie estritamente um arquivo de fechamento em PDF.');
    }
  };

  const divsFiltradas = filtroTab === 'TODOS' ? divergencias : divergencias.filter(d => d.tipo === filtroTab);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      
      {/* HEADER DA TELA */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-h)] flex items-center gap-2">
            <Search className="text-[var(--accent)]" />
            Conciliação de Glosas <span className="text-xs bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full mt-1 ml-2">OpenAI Powered</span>
          </h1>
          <p className="text-[var(--text)] mt-1 ml-8">Cruze relatórios PDF da Operadora para encontrar calotes, perdas e pagamentos divirgentes instantaneamente.</p>
        </div>
      </div>

      {/* INPUT ZONA */}
      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-6 shadow-sm">
        <label className="text-sm font-medium text-[var(--text)] mb-2 block">1. Defina a data da safra sendo validada (Mês Referência):</label>
        <div className="flex gap-4 mb-6">
          <input 
            type="date"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            className="p-2 border border-[var(--border)] rounded-lg bg-[var(--bg)] text-[var(--text)]"
          />
          <input 
            type="date"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            className="p-2 border border-[var(--border)] rounded-lg bg-[var(--bg)] text-[var(--text)]"
          />
        </div>
        
        <label className="text-sm font-medium text-[var(--text)] mb-2 block">2. Envie o PDF do Fechamento (Sua Operadora):</label>
        <div 
          onClick={() => !isProcessing && fileInputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200
            ${isProcessing ? 'border-indigo-400 bg-indigo-500/5' : 'border-[var(--border)] hover:border-[var(--accent)] hover:bg-[var(--social-bg)]'}
          `}
        >
          {isProcessing ? (
            <>
               <Loader2 size={40} className="text-indigo-500 mb-3 animate-spin mx-auto" />
               <h3 className="text-indigo-600 font-semibold mb-1">Processando Auditoria AI...</h3>
               <p className="text-sm text-indigo-500/70">{etapa}</p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-[var(--social-bg)] flex items-center justify-center mb-3">
                <FileText size={30} className="text-[var(--text-h)]" />
              </div>
              <h3 className="text-[var(--text-h)] font-semibold mb-1">Clique ou Solte o PDF da Operadora Aqui</h3>
              <p className="text-sm text-[var(--text)] max-w-sm">
                O arquivo é lido localmente na segurança do seu navegador e só envia os dados puros pra Inteligência Artificial cruzar com o banco.
              </p>
            </>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="application/pdf"
            className="hidden" 
          />
        </div>
      </div>

      {/* CARDS DE PLACAR DE PREJUIZOS */}
      {divergencias.length > 0 && !isProcessing && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in-up">
          <div className="bg-red-500/10 border border-red-500/20 p-5 rounded-2xl shadow-sm">
            <div className="flex items-center gap-2 text-red-600 mb-1">
              <AlertTriangle size={18} />
              <h3 className="font-semibold text-sm uppercase">Total de Glosas</h3>
            </div>
            <p className="text-3xl font-bold text-red-600 my-1">{estatisticas.totalGlosas}</p>
            <p className="text-xs text-red-600/70 mt-2 font-medium">OSs prontas sem pagamento</p>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 p-5 rounded-2xl shadow-sm">
            <div className="flex items-center gap-2 text-amber-600 mb-1">
              <DollarSign size={18} />
              <h3 className="font-semibold text-sm uppercase">Diferenças ($)</h3>
            </div>
            <p className="text-3xl font-bold text-amber-600 my-1">
              R$ {estatisticas.totalPerdas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-amber-600/70 mt-2 font-medium">Prejuízo total estimado na fatura</p>
          </div>

          <div className="bg-green-500/10 border border-green-500/20 p-5 rounded-2xl shadow-sm">
             <div className="flex items-center gap-2 text-green-600 mb-1">
              <CheckCircle size={18} />
              <h3 className="font-semibold text-sm uppercase">Match Perfeito</h3>
            </div>
            <p className="text-3xl font-bold text-green-600 my-1">{estatisticas.totalMatch}</p>
            <p className="text-xs text-green-600/70 mt-2 font-medium">Pagos 100% de acordo com sistema</p>
          </div>

          <div className="bg-indigo-500/10 border border-indigo-500/20 p-5 rounded-2xl shadow-sm">
             <div className="flex items-center gap-2 text-indigo-400 mb-1">
              <Info size={18} />
              <h3 className="font-semibold text-sm uppercase">Recuperáveis</h3>
            </div>
            <p className="text-3xl font-bold text-indigo-400 my-1">
               R$ {estatisticas.totalRecuperado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-indigo-400/80 mt-2 font-medium">Valor perdido 100% retificável</p>
          </div>
        </div>
      )}

      {/* DASHBOARD DA CONCILIAÇÃO */}
      {divergencias.length > 0 && !isProcessing && (
        <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm animate-fade-in-up delay-100">
           
           <div className="border-b border-[var(--border)] p-4 flex gap-2 overflow-x-auto">
             <button onClick={() => setFiltroTab('TODOS')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filtroTab === 'TODOS' ? 'bg-[var(--text-h)] text-[var(--bg)]' : 'bg-[var(--social-bg)] text-[var(--text)] hover:bg-[var(--border)]'}`}>Listagem Total</button>
             <button onClick={() => setFiltroTab('GLOSA')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filtroTab === 'GLOSA' ? 'bg-red-100 text-red-700' : 'bg-[var(--social-bg)] text-[var(--text)] hover:bg-[var(--border)]'}`}>Glosas Críticas</button>
             <button onClick={() => setFiltroTab('DIVERGENCIA')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filtroTab === 'DIVERGENCIA' ? 'bg-amber-100 text-amber-700' : 'bg-[var(--social-bg)] text-[var(--text)] hover:bg-[var(--border)]'}`}>Conflito de Valores</button>
             <button onClick={() => setFiltroTab('MATCH')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filtroTab === 'MATCH' ? 'bg-green-100 text-green-700' : 'bg-[var(--social-bg)] text-[var(--text)] hover:bg-[var(--border)]'}`}>Tudo Certo (Match)</button>
             <button onClick={() => setFiltroTab('DESCONHECIDA')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filtroTab === 'DESCONHECIDA' ? 'bg-slate-100 text-slate-700' : 'bg-[var(--social-bg)] text-[var(--text)] hover:bg-[var(--border)]'}`}>Não Identificadas</button>
           </div>

           <div className="overflow-x-auto">
             <table className="w-full text-left border-collapse">
               <thead>
                 <tr className="border-b border-[var(--border)] bg-[var(--social-bg)]/30">
                   <th className="p-4 text-xs font-semibold text-[var(--text)] uppercase tracking-wider">Status</th>
                   <th className="p-4 text-xs font-semibold text-[var(--text)] uppercase tracking-wider">OS</th>
                   <th className="p-4 text-xs font-semibold text-[var(--text)] uppercase tracking-wider hidden md:table-cell">Responsável (Téc)</th>
                   <th className="p-4 text-xs font-semibold text-[var(--text)] uppercase tracking-wider text-right">Devido (Sistema)</th>
                   <th className="p-4 text-xs font-semibold text-[var(--text)] uppercase tracking-wider text-right">Repassado (Operadora)</th>
                   <th className="p-4 text-xs font-semibold text-[var(--text)] uppercase tracking-wider text-right">Dif ($)</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-[var(--border)]">
                 {divsFiltradas.map((d, i) => (
                   <tr key={i} className="hover:bg-[var(--social-bg)] transition-colors">
                     <td className="p-4">
                        {d.tipo === 'GLOSA' && <span className="inline-flex items-center uppercase px-2 py-1 rounded text-xs font-bold bg-red-100 text-red-700 border border-red-200"><AlertTriangle size={12} className="mr-1"/> Glosa / Ausente</span>}
                        {d.tipo === 'MATCH' && <span className="inline-flex items-center uppercase px-2 py-1 rounded text-xs font-bold bg-green-100 text-green-700 border border-green-200"><CheckCircle size={12} className="mr-1"/> Perfeito</span>}
                        {d.tipo === 'DIVERGENCIA' && <span className="inline-flex items-center uppercase px-2 py-1 rounded text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200"><DollarSign size={12} className="mr-1"/> Diferença de Fatura</span>}
                        {d.tipo === 'DESCONHECIDA' && <span className="inline-flex items-center uppercase px-2 py-1 rounded text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200"><Info size={12} className="mr-1"/> Fantasma / Extra</span>}
                     </td>
                     <td className="p-4 font-mono font-medium text-[var(--text-h)]">{d.numero_os}</td>
                     <td className="p-4 text-[var(--text)] text-sm hidden md:table-cell">{d.tecnico_nome || '-'}</td>
                     <td className="p-4 text-right font-mono font-medium text-[var(--text)]">R$ {d.valor_sistema.toFixed(2)}</td>
                     <td className="p-4 text-right font-mono font-medium text-[var(--text)]">R$ {d.valor_operadora.toFixed(2)}</td>
                     <td className={`p-4 text-right font-bold font-mono ${d.diferenca > 0 ? 'text-red-500' : d.diferenca < 0 ? 'text-blue-500' : 'text-green-500'}`}>
                        {d.diferenca !== 0 ? `R$ ${d.diferenca.toFixed(2)}` : '--'}
                     </td>
                   </tr>
                 ))}
                 {divsFiltradas.length === 0 && (
                   <tr><td colSpan={6} className="p-8 text-center text-[var(--text)]">Nenhum evento desta categoria foi encontrado.</td></tr>
                 )}
               </tbody>
             </table>
           </div>
        </div>
      )}
    </div>
  );
}
