import { useState, useEffect } from 'react';
import { X, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';

interface FilterOption {
  value: string;
  label: string;
}

interface FilterPanelProps {
  filters: Record<string, string>;
  onFilterChange: (filters: Record<string, string>) => void;
  fields: {
    key: string;
    label: string;
    type: 'text' | 'select' | 'date' | 'daterange';
    options?: FilterOption[];
    placeholder?: string;
  }[];
  onClear?: () => void;
}

export function FilterPanel({ filters, onFilterChange, fields, onClear }: FilterPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [localFilters, setLocalFilters] = useState(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleChange = (key: string, value: string) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
  };

  const applyFilters = () => {
    onFilterChange(localFilters);
  };

  const clearFilters = () => {
    const cleared: Record<string, string> = {};
    fields.forEach(f => cleared[f.key] = '');
    setLocalFilters(cleared);
    onFilterChange(cleared);
    onClear?.();
  };

  const hasActiveFilters = Object.values(localFilters).some(v => v !== '');

  return (
    <div className="card">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 border-b border-[var(--border)]"
      >
        <div className="flex items-center gap-2">
          <span className="font-medium">Filtros</span>
          {hasActiveFilters && (
            <span className="px-2 py-0.5 text-xs bg-[var(--accent-bg)] text-[var(--accent)] rounded-full">
              Ativos
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                clearFilters();
              }}
              className="p-1.5 text-sm text-[var(--text)] hover:bg-[var(--social-bg)] rounded flex items-center gap-1"
            >
              <RotateCcw size={14} />
              Limpar
            </button>
          )}
          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {isExpanded && (
        <div className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {fields.map((field) => (
              <div key={field.key}>
                {field.type === 'text' && (
                  <input
                    type="text"
                    placeholder={field.placeholder || `Buscar...`}
                    value={localFilters[field.key] || ''}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="input"
                  />
                )}
                {field.type === 'select' && (
                  <select
                    value={localFilters[field.key] || ''}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="input"
                  >
                    <option value="">{field.placeholder || 'Todos'}</option>
                    {field.options?.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                )}
                {field.type === 'date' && (
                  <input
                    type="date"
                    value={localFilters[field.key] || ''}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="input"
                  />
                )}
                {field.type === 'daterange' && (
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={localFilters[`${field.key}_start`] || ''}
                      onChange={(e) => handleChange(`${field.key}_start`, e.target.value)}
                      className="input"
                      placeholder="De"
                    />
                    <input
                      type="date"
                      value={localFilters[`${field.key}_end`] || ''}
                      onChange={(e) => handleChange(`${field.key}_end`, e.target.value)}
                      className="input"
                      placeholder="Até"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
          {hasActiveFilters && (
            <div className="mt-4 flex justify-end">
              <button
                onClick={applyFilters}
                className="btn btn-primary"
              >
                Aplicar Filtros
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
