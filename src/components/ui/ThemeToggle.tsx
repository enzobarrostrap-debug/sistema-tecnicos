import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const themes = [
    { value: 'light', icon: Sun, label: 'Claro' },
    { value: 'dark', icon: Moon, label: 'Escuro' },
    { value: 'system', icon: Monitor, label: 'Sistema' },
  ] as const;

  return (
    <div className="flex items-center gap-1 p-1 bg-[var(--bg-card)] rounded-lg border border-[var(--border)]">
      {themes.map(({ value, icon: Icon }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          className={`
            p-2 rounded-md transition-all duration-200
            ${theme === value 
              ? 'bg-[var(--accent-bg)] text-[var(--accent)]' 
              : 'text-[var(--text)] hover:bg-[var(--social-bg)]'
            }
          `}
          aria-label={`Tema ${value}`}
          title={value === 'system' ? 'Seguir sistema' : value === 'light' ? 'Modo claro' : 'Modo escuro'}
        >
          <Icon size={18} />
        </button>
      ))}
    </div>
  );
}
