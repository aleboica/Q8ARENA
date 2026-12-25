import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { Layout } from '@/components/Layout';
import { EntradaPage } from '@/pages/EntradaPage';
import { EscolhaAreaPage } from '@/pages/EscolhaAreaPage';
import { HojeNaArenaPage } from '@/pages/arena/HojeNaArenaPage';
import { AlunosPage } from '@/pages/AlunosPage';
import { NovoAlunoPage } from '@/pages/NovoAlunoPage';
import { AlunoDetalhesPage } from '@/pages/AlunoDetalhesPage';
import { AgendaPage } from '@/pages/arena/AgendaPage';
import { CalendarioPage } from '@/pages/arena/CalendarioPage';
import { TurmasPage } from '@/pages/arena/TurmasPage';
import { IntegracoesPage } from '@/pages/arena/IntegracoesPage';
import { ConfiguracoesPage } from '@/pages/arena/ConfiguracoesPage';
import {
  ProfHojePage,
  ProfAgendaPage,
  ProfTurmasPage,
  ProfParticularesPage,
  ProfAlunosPage,
  ProfFinanceiroPage,
} from '@/pages/prof/ProfPages';

function ModulePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <Layout>
      <h1 className="text-2xl font-bold text-stone-900">{title}</h1>
      <p className="text-sm text-stone-500 mt-1">{description}</p>
      <div className="mt-6 rounded-2xl bg-white border border-stone-200 shadow-sm p-8 text-sm text-stone-600">
        Módulo estruturado na área Q8 Arena. Pronto para expansão nas próximas etapas.
      </div>
    </Layout>
  );
}

const REQUIRE_AUTH = false;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Entrada e Escolha de Área */}
          <Route
            path="/"
            element={
              REQUIRE_AUTH ? <EntradaPage /> : <Navigate to="/arena" replace />
            }
          />
          <Route path="/entrar" element={<EntradaPage />} />
          <Route path="/escolher" element={<EscolhaAreaPage />} />

          {/* Área Q8 Arena */}
          <Route path="/arena" element={<HojeNaArenaPage />} />
          <Route path="/arena/alunos" element={<AlunosPage />} />
          <Route path="/arena/alunos/novo" element={<NovoAlunoPage />} />
          <Route path="/arena/alunos/:id" element={<AlunoDetalhesPage />} />
          <Route path="/arena/agenda" element={<AgendaPage />} />
          <Route path="/arena/calendario" element={<CalendarioPage />} />
          <Route
            path="/arena/quadras"
            element={
              <ModulePlaceholder
                title="Quadras"
                description="Lista de quadras com modalidade, cobertura, iluminação e status."
              />
            }
          />
          <Route path="/arena/turmas" element={<TurmasPage />} />
          <Route
            path="/arena/professores"
            element={
              <ModulePlaceholder
                title="Professores"
                description="Professores ligados à arena, turmas, chamada e repasse do mês."
              />
            }
          />
          <Route
            path="/arena/planos"
            element={
              <ModulePlaceholder
                title="Planos e Pacotes"
                description="Planos mensais, pacotes de aulas, day use e valores em R$."
              />
            }
          />
          <Route
            path="/arena/financeiro"
            element={
              <ModulePlaceholder
                title="Financeiro"
                description="Entradas, saídas, contas a receber, inadimplência, repasses e fechamento do mês."
              />
            }
          />
          <Route
            path="/arena/torneios"
            element={
              <ModulePlaceholder
                title="Torneios"
                description="Inscrições, categorias, duplas, chave e placar da arena."
              />
            }
          />
          <Route path="/arena/integracoes" element={<IntegracoesPage />} />
          <Route path="/arena/configuracoes" element={<ConfiguracoesPage />} />

          {/* Área Q8 Prof */}
          <Route path="/prof" element={<ProfHojePage />} />
          <Route path="/prof/agenda" element={<ProfAgendaPage />} />
          <Route path="/prof/turmas" element={<ProfTurmasPage />} />
          <Route path="/prof/particulares" element={<ProfParticularesPage />} />
          <Route path="/prof/alunos" element={<ProfAlunosPage />} />
          <Route path="/prof/financeiro" element={<ProfFinanceiroPage />} />

          <Route
            path="*"
            element={<Navigate to={REQUIRE_AUTH ? '/' : '/arena'} replace />}
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
