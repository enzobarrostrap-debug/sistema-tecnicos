import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/ui/Toast';
import { ThemeProvider } from './hooks/ThemeContext';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { OrdensServico } from './pages/OrdensServico';
import { Tecnicos } from './pages/Tecnicos';
import { ConfiguracoesServicos } from './pages/ConfiguracoesServicos';
import { Producao } from './pages/Producao';
import { AuditoriaExpress } from './pages/AuditoriaExpress';
import { ConfiguracoesBanco } from './pages/ConfiguracoesBanco';
import { ConfiguracoesIA } from './pages/ConfiguracoesIA';
import { ConfiguracoesWhatsApp } from './pages/ConfiguracoesWhatsApp';
import { ConfiguracaoInfraPage } from './pages/ConfiguracaoInfraPage';
import { AuditoriaOperadora } from './pages/AuditoriaOperadora';

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/ordens" element={<OrdensServico />} />
              <Route path="/ordens/:id" element={<OrdensServico />} />
              <Route path="/auditoria" element={<AuditoriaExpress />} />
              <Route path="/auditoria-operadora" element={<AuditoriaOperadora />} />
              <Route path="/tecnicos" element={<Tecnicos />} />
              <Route path="/tecnicos/:id" element={<Tecnicos />} />
              <Route path="/configuracoes" element={<ConfiguracoesServicos />} />
              <Route path="/configuracoes/banco" element={<ConfiguracoesBanco />} />
              <Route path="/configuracoes/ia" element={<ConfiguracoesIA />} />
              <Route path="/configuracoes/whatsapp" element={<ConfiguracoesWhatsApp />} />
              <Route path="/configuracoes/infra" element={<ConfiguracaoInfraPage />} />
              <Route path="/producao" element={<Producao />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
