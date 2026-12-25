import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { Layout } from '@/components/Layout';
import { LoginPage } from '@/pages/LoginPage';
import { CadastroPage } from '@/pages/CadastroPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { AlunosPage } from '@/pages/AlunosPage';
import { NovoAlunoPage } from '@/pages/NovoAlunoPage';
import { AlunoDetalhesPage } from '@/pages/AlunoDetalhesPage';

function ModulePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <Layout>
      <h1 className="text-2xl font-bold text-white">{title}</h1>
      <p className="text-sm text-slate-400 mt-1">{description}</p>
      <div className="mt-6 rounded-2xl bg-slate-900 border border-slate-800 p-8 text-sm text-slate-400">
        Módulo estruturado na navegação do Q8 Arena. Pronto para implementação nas próximas etapas.
      </div>
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<CadastroPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/alunos" element={<AlunosPage />} />
          <Route path="/alunos/novo" element={<NovoAlunoPage />} />
          <Route path="/alunos/:id" element={<AlunoDetalhesPage />} />
          <Route
            path="/agenda"
            element={
              <ModulePlaceholder
                title="Grade de Quadras"
                description="Controle de horários por quadra: turmas, locações, aulas particulares, day use, torneios e bloqueios."
              />
            }
          />
          <Route
            path="/turmas"
            element={
              <ModulePlaceholder
                title="Turmas"
                description="Turmas por modalidade e nível com divisão de vagas (Mensalista, TotalPass, Wellhub e Avulso)."
              />
            }
          />
          <Route
            path="/professores"
            element={
              <ModulePlaceholder
                title="Professores"
                description="Professores da arena, turmas vinculadas, chamada e repasses do mês."
              />
            }
          />
          <Route
            path="/financeiro"
            element={
              <ModulePlaceholder
                title="Financeiro"
                description="Mensalidades, pacotes, locações, day use, contas a receber e inadimplência."
              />
            }
          />
          <Route
            path="/torneios"
            element={
              <ModulePlaceholder
                title="Torneios"
                description="Inscrições, categorias, duplas, chaves e placares da arena."
              />
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
