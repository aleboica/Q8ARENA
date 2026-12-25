import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useArena } from '@/hooks/useArena';
import { neon } from '@/lib/neon';
import {
  CalendarCheck,
  Users,
  DollarSign,
  AlertTriangle,
  Loader2,
  ArrowRight,
} from 'lucide-react';

interface PendenciaItem {
  id: string;
  titulo: string;
  subtitulo: string;
  to: string;
}

export function DashboardPage() {
  const { arena, loading: arenaLoading } = useArena();
  const [loading, setLoading] = useState(true);
  const [quadrasOcupadasHoje, setQuadrasOcupadasHoje] = useState(0);
  const [totalAlunosAtivos, setTotalAlunosAtivos] = useState(0);
  const [reservasSemana, setReservasSemana] = useState({
    total: 0,
    mensalista: 0,
    totalpass: 0,
    wellhub: 0,
    avulso: 0,
  });
  const [financeiro, setFinanceiro] = useState({
    recebidoMes: 0,
    emAtraso: 0,
  });
  const [pendencias, setPendencias] = useState<PendenciaItem[]>([]);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      if (!arena) {
        if (!arenaLoading && active) setLoading(false);
        return;
      }
      try {
        const hoje = new Date().toISOString().slice(0, 10);
        const inicioMes = `${hoje.slice(0, 7)}-01`;
        const seteDiasAtras = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

        const [agendRes, alunosRes, reservasRes, pagRes] = await Promise.all([
          neon
            .from('agendamentos_quadra')
            .select('id, tipo, status')
            .eq('arena_id', arena.id)
            .eq('data', hoje),
          neon
            .from('alunos')
            .select('id, nome, ativo')
            .eq('arena_id', arena.id)
            .eq('ativo', true),
          neon
            .from('reservas_turma')
            .select('id, origem')
            .eq('arena_id', arena.id)
            .gte('data', seteDiasAtras),
          neon
            .from('pagamentos')
            .select('id, aluno_id, descricao, valor, status, data_pagamento, data_vencimento')
            .eq('arena_id', arena.id),
        ]);

        if (!active) return;

        const agendamentos = (agendRes.data ?? []) as Array<{ id: string; tipo: string; status: string }>;
        setQuadrasOcupadasHoje(agendamentos.filter((a) => a.status !== 'cancelado').length);

        const alunos = (alunosRes.data ?? []) as Array<{ id: string; nome: string; ativo: boolean }>;
        setTotalAlunosAtivos(alunos.length);

        const reservas = (reservasRes.data ?? []) as Array<{ id: string; origem: string }>;
        setReservasSemana({
          total: reservas.length,
          mensalista: reservas.filter((r) => r.origem === 'mensalista').length,
          totalpass: reservas.filter((r) => r.origem === 'totalpass').length,
          wellhub: reservas.filter((r) => r.origem === 'wellhub').length,
          avulso: reservas.filter((r) => r.origem === 'avulso').length,
        });

        const pagamentos = (pagRes.data ?? []) as Array<{
          id: string;
          aluno_id: string | null;
          descricao: string;
          valor: number;
          status: string;
          data_pagamento: string | null;
        }>;
        const recebido = pagamentos
          .filter((p) => p.status === 'pago' && (p.data_pagamento ?? '') >= inicioMes)
          .reduce((acc, p) => acc + Number(p.valor || 0), 0);
        const atrasado = pagamentos
          .filter((p) => p.status === 'atrasado')
          .reduce((acc, p) => acc + Number(p.valor || 0), 0);
        setFinanceiro({ recebidoMes: recebido, emAtraso: atrasado });

        const listaPendencias: PendenciaItem[] = pagamentos
          .filter((p) => p.status === 'atrasado')
          .slice(0, 5)
          .map((p) => ({
            id: p.id,
            titulo: p.descricao || 'Pagamento em atraso',
            subtitulo: `R$ ${Number(p.valor || 0).toFixed(2).replace('.', ',')}`,
            to: p.aluno_id ? `/arena/alunos/${p.aluno_id}` : '/arena/financeiro',
          }));

        if (agendamentos.some((a) => a.tipo === 'bloqueio_chuva')) {
          listaPendencias.unshift({
            id: 'chuva-hoje',
            titulo: 'Bloqueio por chuva registrado hoje',
            subtitulo: 'Ver grade de quadras',
            to: '/arena/agenda',
          });
        }

        setPendencias(listaPendencias);
      } catch (err) {
        console.error('Erro ao carregar dashboard:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [arena, arenaLoading]);

  const formatBRL = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-slate-400 mt-1">
          Visão geral da operação da {arena?.nome || 'sua arena'} em tempo real
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1 */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-400">
                Ocupação de Quadras Hoje
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                <CalendarCheck className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-white">{quadrasOcupadasHoje}</div>
            <p className="text-xs text-slate-400 mt-2">
              horários agendados para hoje · {totalAlunosAtivos} alunos ativos
            </p>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-400">
                Reservas e Check-ins da Semana
              </span>
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 flex items-center justify-center">
                <Users className="w-5 h-5 text-sky-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-white">{reservasSemana.total}</div>
            <div className="flex flex-wrap gap-2 mt-3 text-xs">
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                Mensalistas: {reservasSemana.mensalista}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                TotalPass: {reservasSemana.totalpass}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                Wellhub: {reservasSemana.wellhub}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                Avulsos: {reservasSemana.avulso}
              </span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-400">
                Receita e Inadimplência
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-emerald-400">
              {formatBRL(financeiro.recebidoMes)}
            </div>
            <p className="text-xs text-slate-400 mt-2">
              Recebido no mês · Em atraso:{' '}
              <span className="text-red-400 font-medium">
                {formatBRL(financeiro.emAtraso)}
              </span>
            </p>
          </div>

          {/* Card 4 */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-400">
                Alertas e Pendências do Dia
              </span>
              <div className="w-9 h-9 rounded-xl bg-red-500/15 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
            </div>

            {pendencias.length === 0 ? (
              <p className="text-sm text-slate-400">Nenhuma pendência no momento</p>
            ) : (
              <ul className="space-y-2.5">
                {pendencias.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.to}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 transition"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{item.titulo}</p>
                        <p className="text-xs text-slate-400">{item.subtitulo}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
