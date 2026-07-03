import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Wrench, 
  ClipboardList, 
  Users, 
  Settings, 
  BarChart3,
  Menu,
  X,
  Home,
  FileSearch
} from 'lucide-react';
import { useState } from 'react';
import { ThemeToggle } from '../ui/ThemeToggle';

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: Home },
  { path: '/ordens', label: 'Ordens de Serviço', icon: ClipboardList },
  { path: '/auditoria', label: 'Auditoria Express', icon: FileSearch },
  { path: '/auditoria-operadora', label: 'Auditoria Operadora', icon: FileSearch },
  { path: '/tecnicos', label: 'Técnicos', icon: Users },
  { path: '/producao', label: 'Produção', icon: BarChart3 },
  { path: '/configuracoes', label: 'Configurações', icon: Settings },
];

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--bg-card)] sticky top-0 z-50 backdrop-blur-sm bg-opacity-95">
        <div className="max-w-[1126px] mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden p-2 hover:bg-[var(--accent-bg)] rounded-lg transition-all duration-200"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Menu"
            >
              {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <Link to="/" className="flex items-center gap-2.5 text-[var(--text-h)] font-semibold no-underline group">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--accent)] to-[var(--accent-hover)] flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow">
                <Wrench size={20} className="text-white" />
              </div>
              <span className="hidden sm:inline text-base">Sistema Técnicos</span>
            </Link>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex flex-1 max-w-[1126px] w-full mx-auto">
        <nav className={`
          fixed md:static inset-y-0 left-0 z-40
          w-64 bg-[var(--bg-card)] border-r border-[var(--border)]
          transform transition-transform duration-300 ease-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          pt-20 md:pt-4
        `}>
          <ul className="p-3 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || 
                (item.path !== '/' && location.pathname.startsWith(item.path));
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`
                      flex items-center gap-3 px-4 py-2.5 rounded-xl no-underline transition-all duration-200
                      ${isActive 
                        ? 'bg-[var(--accent-bg)] text-[var(--accent)] font-medium shadow-sm' 
                        : 'text-[var(--text)] hover:bg-[var(--social-bg)] hover:text-[var(--text-h)]'
                      }
                    `}
                  >
                    <Icon size={19} className={isActive ? 'text-[var(--accent)]' : ''} />
                    <span className="text-sm">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 md:hidden animate-fade-in"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <main className="flex-1 p-5 md:p-6 overflow-auto">
          <div className="animate-fade-up">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
