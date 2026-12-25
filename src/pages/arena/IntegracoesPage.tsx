import { useCallback, useEffect, useState } from 'react';
import { Layout } from '@/components/Layout';
import { useArena } from '@/hooks/useArena';
import { neon } from '@/lib/neon';
import {
  Plug,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Loader2,
} from 'lucide-react';

export function IntegracoesPage() {
  const { arena, loading: arenaLoading } = useArena();
  const [loading, setLoading] = useState(true);
  const [turmasTP, setTurmasTP] = useState(0);
  const [turmasGP, setTurmasGP] = useState(0);
  const [vagasTP, setVagasTP] = useState(0);
  const [vagasGP, setVagasGP] = useState(0);
  const [reservasHoje, setReservasHoje] = useState({ tp: 0, gp: 0 });
  const [ultimaSync, setUltimaSync] = useState(() =>
    new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  );
  const [chaveTP, setChaveTP] = useState('');
  const [chaveGP, setChaveGP] = useState('');

  const loadIntegracoes = useCallback(async () => {
    if (!arena) {
      if (!arenaLoading) setLoading(false);
      return;
    }
    try {
      const hoje = new Date().toISOString().slice(0, 10);
      const [tRes, rRes] = await Promise.all([
        neon
          .from('turmas')
          .select('aparecer_tp, aparecer_gp, vagas_totalpass, vagas_wellhub')
          .eq('arena_id', arena.id)
          .eq('ativa', true),
        neon
          .from('reservas_turma')
          .select('origem')
          .eq('arena_id', arena.id)
          .eq('data', hoje),
      ]);

      const turmas = (tRes.data ?? []) as Array<{
        aparecer_tp: boolean;
        aparecer_gp: boolean;
        vagas_totalpass: number;
        vagas_wellhub: number;
      }>;
      setTurmasTP(turmas.filter((t) => t.aparecer_tp).length);
      setTurmasGP(turmas.filter((t) => t.aparecer_gp).length);
      setVagasTP(
        turmas
          .filter((t) => t.aparecer_tp)
          .reduce((acc, t) => acc + (t.vagas_totalpass || 0), 0)
      );
      setVagasGP(
        turmas
          .filter((t) => t.aparecer_gp)
          .reduce((acc, t) => acc + (t.vagas_wellhub || 0), 0)
      );

      const res = (rRes.data ?? []) as Array<{ origem: string }>;
      setReservasHoje({
        tp: res.filter((r) => r.origem === 'totalpass').length,
        gp: res.filter((r) => r.origem === 'wellhub').length,
      });
    } finally {
      setLoading(false);
    }
  }, [arena, arenaLoading]);

  useEffect(() => {
    loadIntegracoes();
  }, [loadIntegracoes]);

  function handleTentarDeNovo() {
    setUltimaSync(
      new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    );
    loadIntegracoes();
  }

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Integrações (TP e GP)</h1>
        <p className="text-sm text-stone-500 mt-1">
          Conectores isolados e simulados para TotalPass (TP) e Wellhub (GP)
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Cartões TP e GP lado a lado */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* TP */}
            <div className="rounded-2xl bg-white border border-sky-500/30 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Plug className="w-5 h-5 text-sky-400" />
                  <h2 className="text-lg font-bold text-stone-900">TP (TotalPass)</h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-xs font-semibold text-amber-700">
                  Aguardando homologação
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
                  <div className="text-xl font-bold text-sky-400">{turmasTP}</div>
                  <div className="text-[11px] text-stone-500">Turmas liberadas</div>
                </div>
                <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
                  <div className="text-xl font-bold text-stone-900">{vagasTP}</div>
                  <div className="text-[11px] text-stone-500">Vagas abertas</div>
                </div>
                <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
                  <div className="text-xl font-bold text-emerald-400">
                    {reservasHoje.tp}
                  </div>
                  <div className="text-[11px] text-stone-500">Reservas hoje</div>
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 space-y-2 text-xs text-stone-700">
                <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  Passo a passo para conectar quando homologar:
                </p>
                <p>1. Copie a chave da sua unidade no painel do TotalPass.</p>
                <p>2. Cole abaixo e clique em Salvar chave.</p>
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={chaveTP}
                    onChange={(e) => setChaveTP(e.target.value)}
                    placeholder="Chave da unidade TP..."
                    className="flex-1 px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs text-stone-900"
                  />
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg bg-sky-500/20 text-sky-800 font-semibold cursor-pointer"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </div>

            {/* GP */}
            <div className="rounded-2xl bg-white border border-purple-500/30 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Plug className="w-5 h-5 text-purple-400" />
                  <h2 className="text-lg font-bold text-stone-900">GP (Wellhub)</h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-xs font-semibold text-amber-700">
                  Aguardando homologação
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
                  <div className="text-xl font-bold text-purple-400">{turmasGP}</div>
                  <div className="text-[11px] text-stone-500">Turmas liberadas</div>
                </div>
                <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
                  <div className="text-xl font-bold text-stone-900">{vagasGP}</div>
                  <div className="text-[11px] text-stone-500">Vagas abertas</div>
                </div>
                <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
                  <div className="text-xl font-bold text-emerald-400">
                    {reservasHoje.gp}
                  </div>
                  <div className="text-[11px] text-stone-500">Reservas hoje</div>
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 space-y-2 text-xs text-stone-700">
                <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  Passo a passo para conectar quando homologar:
                </p>
                <p>1. Copie o token da unidade no portal Wellhub Partner.</p>
                <p>2. Cole abaixo e clique em Salvar chave.</p>
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={chaveGP}
                    onChange={(e) => setChaveGP(e.target.value)}
                    placeholder="Chave da unidade GP..."
                    className="flex-1 px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs text-stone-900"
                  />
                  <button
                    type="button"
                    className="px-3 py-2 rounded-lg bg-purple-500/20 text-purple-800 font-semibold cursor-pointer"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Saúde da sincronização */}
          <div className="rounded-2xl bg-white border border-stone-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-stone-900">
                  Saúde da Sincronização
                </h2>
                <p className="text-xs text-stone-500">
                  Última verificação: {ultimaSync} · Modo simulado ativo
                </p>
              </div>
              <button
                type="button"
                onClick={handleTentarDeNovo}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Tentar de novo
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-stone-50 border border-stone-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-stone-900">
                    Conectores isolados prontos
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Reservas simuladas de TP ({reservasHoje.tp}) e GP ({reservasHoje.gp}) estão sendo registradas com origem preservada.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-xl bg-stone-50 border border-stone-200">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-stone-900">
                    Caminho manual guiado
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Se alguma plataforma falhar, a recepção pode registrar a reserva manualmente na aba Turmas ou no Hoje na Arena sem perder o repasse.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
