import { useState } from 'react';
import { Tecnico, TecnicoCreateInput, TipoVinculo } from '../../types';
import { X, Save } from 'lucide-react';

interface TecnicoFormProps {
  tecnico?: Tecnico;
  onSave: () => void;
  onCancel: () => void;
}

export function TecnicoForm({ tecnico, onSave, onCancel }: TecnicoFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: tecnico?.nome || '',
    telefone_whatsapp: tecnico?.telefone_whatsapp || '',
    chave_pix: tecnico?.chave_pix || '',
    tipo_vinculo: tecnico?.tipo_vinculo || 'CLT' as TipoVinculo,
    observacoes: tecnico?.observacoes || '',
    ativo: tecnico?.ativo ?? true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!formData.nome.trim()) {
        throw new Error('Nome é obrigatório');
      }
      if (!formData.telefone_whatsapp.trim()) {
        throw new Error('Telefone WhatsApp é obrigatório');
      }

      const { tecnicosService } = await import('../../services/tecnicosService');
      
      if (tecnico) {
        await tecnicosService.update(tecnico.id, formData);
      } else {
        await tecnicosService.create(formData as TecnicoCreateInput);
      }

      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setLoading(false);
    }
  };

  const formatTelefone = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-100 border border-red-400 text-red-800 rounded">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Nome *</label>
          <input
            type="text"
            value={formData.nome}
            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Telefone WhatsApp *</label>
          <input
            type="tel"
            value={formData.telefone_whatsapp}
            onChange={(e) => setFormData({ ...formData, telefone_whatsapp: formatTelefone(e.target.value) })}
            placeholder="(00) 00000-0000"
            className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Chave PIX (Telefone, CPF/CNPJ ou Email)</label>
          <input
            type="text"
            value={formData.chave_pix}
            onChange={(e) => setFormData({ ...formData, chave_pix: e.target.value })}
            placeholder="Ex: 11999999999"
            className="w-full p-2 border border-[var(--border)] rounded bg-[var(--social-bg)] text-[var(--text-h)] focus:bg-[var(--bg)] focus:border-green-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Tipo de Vínculo *</label>
          <select
            value={formData.tipo_vinculo}
            onChange={(e) => setFormData({ ...formData, tipo_vinculo: e.target.value as TipoVinculo })}
            className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
            required
          >
            <option value="CLT">CLT</option>
            <option value="COMISSIONADO">Comissionado (70%)</option>
            <option value="TERCEIRO">Terceiro</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={formData.ativo ? 'true' : 'false'}
            onChange={(e) => setFormData({ ...formData, ativo: e.target.value === 'true' })}
            className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
          >
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Observações</label>
        <textarea
          value={formData.observacoes}
          onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
          rows={3}
          className="w-full p-2 border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text-h)]"
        />
      </div>

      <div className="flex gap-3 pt-4 border-t border-[var(--border)]">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded hover:opacity-90 transition-all duration-200 disabled:opacity-50"
        >
          <Save size={16} />
          {loading ? 'Salvando...' : 'Salvar'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-[var(--border)] rounded hover:bg-[var(--social-bg)] transition-all duration-200"
        >
          <X size={16} />
          Cancelar
        </button>
      </div>
    </form>
  );
}
