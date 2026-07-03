import { InputHTMLAttributes, forwardRef, useState } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, icon, className = '', id, value, onChange, ...props }, ref) => {
    const [focused, setFocused] = useState(false);
    const hasValue = value !== undefined && value !== '';
    const inputId = id || label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className={`relative ${className}`}>
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text)] opacity-60">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            value={value}
            onChange={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className={`
              peer w-full px-4 py-3 pt-5 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl
              text-[var(--text-h)] placeholder-transparent
              transition-all duration-200
              hover:border-[var(--text)]
              focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-bg)]
              ${icon ? 'pl-10' : ''}
              ${error ? 'border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error-bg)]' : ''}
              overflow-hidden text-ellipsis
            `}
            placeholder={label}
            {...props}
          />
          <label
            htmlFor={inputId}
            className={`
              absolute left-4 transition-all duration-200 pointer-events-none
              ${icon ? 'left-10' : 'left-4'}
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

Input.displayName = 'Input';
