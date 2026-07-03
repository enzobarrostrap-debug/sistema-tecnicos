import { SelectHTMLAttributes, forwardRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  label: string;
  options: SelectOption[];
  error?: string;
  hint?: string;
  onChange?: (value: string) => void;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, options, error, hint, className = '', id, value, onChange, ...props }, ref) => {
    const [focused, setFocused] = useState(false);
    const hasValue = value !== undefined && value !== '';
    const inputId = id || label.toLowerCase().replace(/\s+/g, '-');
    const selectValue = value as string;

    return (
      <div className={`relative ${className}`}>
        <div className="relative">
          <select
            ref={ref}
            id={inputId}
            value={selectValue}
            onChange={(e) => onChange?.(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className={`
              peer w-full px-4 py-3 pt-5 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl
              text-[var(--text-h)] appearance-none cursor-pointer
              transition-all duration-200
              hover:border-[var(--text)]
              focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-bg)]
              ${error ? 'border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error-bg)]' : ''}
            `}
            {...props}
          >
            <option value="">Selecione...</option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <label
            htmlFor={inputId}
            className={`
              absolute left-4 transition-all duration-200 pointer-events-none
              ${focused || hasValue 
                ? 'top-1.5 text-xs text-[var(--accent)]' 
                : 'top-1/2 -translate-y-1/2 text-[var(--text)]'
              }
              ${error ? 'text-[var(--error)]' : ''}
              peer-focus:text-xs peer-focus:top-1.5 peer-focus:text-[var(--accent)]
              peer-not-placeholder-shown:text-xs peer-not-placeholder-shown:top-1.5
            `}
          >
            {label}
          </label>
          <ChevronDown 
            size={18} 
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text)] pointer-events-none opacity-60" 
          />
        </div>
        {(error || hint) && (
          <p className={`mt-1.5 text-sm ${error ? 'text-[var(--error)]' : 'text-[var(--text)] opacity-70'}`}>
            {error || hint}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
