import { useCallback, useEffect, useState } from 'react';
import { Layout } from '@/components/Layout';
import { useArena } from '@/hooks/useArena';
import { neon } from '@/lib/neon';
import {
  Plus,
  Minus,
  Loader2,
  Users,
  Sparkles,
  Clock,
  CheckCircle2,
} from 'lucide-react';

interface Turma {
  id: string;
  nome: string;
  modalidade: string;
  nivel: string;
  horario_inicio: string;
  horario_fim: string;
  vagas_mensalista: number;
  vagas_totalpass: number;
  vagas_wellhub: number;
  vagas_avulso: number;
  aparecer_tp: boolean;
  aparecer_gp: boolean;
  quadras?: { nome: string } | null;
  professores?: { nome: string } | null;
}

interface ReservaTurma {
  id: string;
  turma_id: string;
  origem: 'mensalista' | 'totalpass' | 'wellhub' | 'avulso';
  status: string;
  alunos?: { nome: string } | null;
}

const ORIGENS = [
  {
    key: 'mensalista' as const,
    campo: 'vagas_mensalista' as const,
    sigla: 'Mensalista',
    cor: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800',
    badge: 'bg-emerald-500',
  },
  {
    key: 'totalpass' as const,
    campo: 'vagas_totalpass' as const,
    sigla: 'TP',
    cor: 'border-sky-500/40 bg-sky-500/10 text-sky-800',
    badge: 'bg-sky-500',
  },
  {
    key: 'wellhub' as const,
    campo: 'vagas_wellhub' as const,
    sigla: 'GP',
    cor: 'border-purple-500/40 bg-purple-500/10 text-purple-800',
    badge: 'bg-purple-500',
  },
  {
    key: 'avulso' as const,
    campo: 'vagas_avulso' as const,
    sigla: 'Avulso',
    cor: 'border-amber-500/40 bg-amber-500/10 text-amber-700',
    badge: 'bg-amber-400',
  },
];

export function TurmasPage() {
  const { arena, loading: arenaLoading } = useArena();
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [reservas, setReservas] = useState<ReservaTurma[]>([]);
  const [loading, setLoading] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!arena) {
      if (!arenaLoading) setLoading(false);
      return;
    }
    try {
      const hoje = new Date().toISOString().slice(0, 10);
      const { data: tData } = await neon
        .from('turmas')
        .select(
          'id, nome, modalidade, nivel, horario_inicio, horario_fim, vagas_mensalista, vagas_totalpass, vagas_wellhub, vagas_avulso, aparecer_tp, aparecer_gp, quadras(nome), professores(nome)'
        )
        .eq('arena_id', arena.id)
        .eq('ativa', true)
        .order('horario_inicio', { ascending: true });

      let lista = (tData ?? []) as unknown as Turma[];

      // Seed automático de 2 turmas de exemplo se estiver vazio
      if (lista.length === 0) {
        const [{ data: qList }, { data: pList }] = await Promise.all([
          neon.from('quadras').select('id').eq('arena_id', arena.id).limit(1),
          neon.from('professores').select('id').eq('arena_id', arena.id).limit(1),
        ]);
        let quadraId = qList?.[0]?.id;
        let profId = pList?.[0]?.id;

        if (!quadraId) {
          const { data: qNew } = await neon
            .from('quadras')
            .insert({ arena_id: arena.id, nome: 'Quadra 1', ativa: true })
            .select('id')
            .single();
          quadraId = qNew?.id;
        }
        if (!profId) {
          const { data: pNew } = await neon
            .from('professores')
            .insert({ arena_id: arena.id, nome: 'Prof. Gabriel', ativo: true })
            .select('id')
            .single();
          profId = pNew?.id;
        }

        if (quadraId && profId) {
          await neon.from('turmas').insert([
            {
              arena_id: arena.id,
              quadra_id: quadraId,
              professor_id: profId,
              nome: 'Beach Tennis Iniciante — Manhã',
              modalidade: 'beach_tennis',
              nivel: 'iniciante',
              dia_semana: 1,
              horario_inicio: '07:00',
              horario_fim: '08:00',
              vagas_total: 10,
              vagas_mensalista: 4,
              vagas_totalpass: 3,
              vagas_wellhub: 2,
              vagas_avulso: 1,
              aparecer_tp: true,
              aparecer_gp: true,
              ativa: true,
            },
            {
              arena_id: arena.id,
              quadra_id: quadraId,
              professor_id: profId,
              nome: 'Beach Tennis Intermediário — Noite',
              modalidade: 'beach_tennis',
              nivel: 'intermediario',
              dia_semana: 2,
              horario_inicio: '19:00',
              horario_fim: '20:00',
              vagas_total: 8,
              vagas_mensalista: 4,
              vagas_totalpass: 2,
              vagas_wellhub: 1,
              vagas_avulso: 1,
              aparecer_tp: true,
              aparecer_gp: false,
              ativa: true,
            },
          ]);
          const { data: tReload } = await neon
            .from('turmas')
            .select(
              'id, nome, modalidade, nivel, horario_inicio, horario_fim, vagas_mensalista, vagas_totalpass, vagas_wellhub, vagas_avulso, aparecer_tp, aparecer_gp, quadras(nome), professores(nome)'
            )
            .eq('arena_id', arena.id)
            .eq('ativa', true);
          lista = (tReload ?? []) as unknown as Turma[];
        }
      }

      setTurmas(lista);

      const { data: rData } = await neon
        .from('reservas_turma')
        .select('id, turma_id, origem, status, alunos(nome)')
        .eq('arena_id', arena.id)
        .eq('data', hoje)
        .neq('status', 'cancelada');

      setReservas((rData ?? []) as unknown as ReservaTurma[]);
    } finally {
      setLoading(false);
    }
  }, [arena, arenaLoading]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function ajustarCota(
    turma: Turma,
    campo: 'vagas_mensalista' | 'vagas_totalpass' | 'vagas_wellhub' | 'vagas_avulso',
    delta: number
  ) {
    const novoValor = Math.max(0, (turma[campo] || 0) + delta);
    setTurmas((prev) =>
      prev.map((t) => (t.id === turma.id ? { ...t, [campo]: novoValor } : t))
    );
    await neon.from('turmas').update({ [campo]: novoValor }).eq('id', turma.id);
  }

  async function togglePlataforma(
    turma: Turma,
    campo: 'aparecer_tp' | 'aparecer_gp'
  ) {
    const novoValor = !turma[campo];
    setTurmas((prev) =>
      prev.map((t) => (t.id === turma.id ? { ...t, [campo]: novoValor } : t))
    );
    await neon.from('turmas').update({ [campo]: novoValor }).eq('id', turma.id);
  }

  async function simularReserva(
    turma: Turma,
    origem: 'totalpass' | 'wellhub' | 'avulso'
  ) {
    if (!arena) return;
    setAviso(null);
    const hoje = new Date().toISOString().slice(0, 10);

    // Garante um aluno de exemplo para vincular
    let { data: aluno } = await neon
      .from('alunos')
      .select('id, nome')
      .eq('arena_id', arena.id)
      .limit(1)
      .single();

    if (!aluno) {
      const { data: novoAluno } = await neon
        .from('alunos')
        .insert({
          arena_id: arena.id,
          nome:
            origem === 'totalpass'
              ? 'Aluno Simulado TP'
              : origem === 'wellhub'
              ? 'Aluno Simulado GP'
              : 'Aluno Avulso',
          origem_principal: origem,
        })
        .select('id, nome')
        .single();
      aluno = novoAluno;
    }

    if (!aluno) return;

    const ocupadas = reservas.filter(
      (r) =>
        r.turma_id === turma.id &&
        r.origem === origem &&
        r.status !== 'lista_espera'
    ).length;

    const cotaMap = {
      totalpass: turma.vagas_totalpass,
      wellhub: turma.vagas_wellhub,
      avulso: turma.vagas_avulso,
    };

    const lotada = ocupadas >= (cotaMap[origem] || 0);
    const status = lotada ? 'lista_espera' : 'confirmada';

    await neon.from('reservas_turma').insert({
      arena_id: arena.id,
      turma_id: turma.id,
      aluno_id: aluno.id,
      data: hoje,
      origem,
      status,
    });

    setAviso(
      lotada
        ? `Cota ${origem.toUpperCase()} lotada! Reserva adicionada na lista de espera.`
        : `Reserva ${origem.toUpperCase()} registrada na turma "${turma.nome}"!`
    );
    await loadData();
  }

  return (
    <Layout>
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">Turmas e Vagas por Origem</h1>
            <p className="text-sm text-stone-500 mt-1">
              Controle de cotas (Mensalista, TP, GP, Avulso) e liberação para aplicativos
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-xs font-semibold text-amber-700">
            Modo Simulado · Aguardando homologação TP/GP
          </span>
        </div>

        {/* Legenda fixa de cores */}
        <div className="flex flex-wrap gap-2 mt-4 text-xs">
          {ORIGENS.map((o) => (
            <span
              key={o.key}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-stone-200 text-stone-800"
            >
              <span className={`w-2.5 h-2.5 rounded-full ${o.badge}`} />
              {o.sigla}
            </span>
          ))}
        </div>
      </div>

      {aviso && (
        <div className="mb-5 flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{aviso}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {turmas.map((t) => {
            const reservasTurma = reservas.filter((r) => r.turma_id === t.id);
            const todasLotadas = ORIGENS.every((o) => {
              const ocup = reservasTurma.filter(
                (r) => r.origem === o.key && r.status !== 'lista_espera'
              ).length;
              return ocup >= (t[o.campo] || 0);
            });

            return (
              <div
                key={t.id}
                className="rounded-2xl bg-white border border-stone-200 p-5 sm:p-6 space-y-5"
              >
                {/* Cabeçalho da turma */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg sm:text-xl font-bold text-stone-900">
                        {t.nome}
                      </h2>
                      {todasLotadas && (
                        <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 border border-red-500/40 text-xs font-bold text-red-700">
                          Turma Lotada
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-stone-500 mt-1">
                      {t.horario_inicio} - {t.horario_fim} ·{' '}
                      {t.quadras?.nome || 'Quadra'} ·{' '}
                      {t.professores?.nome || 'Professor'}
                    </p>
                  </div>

                  {/* Interruptores TP e GP */}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => togglePlataforma(t, 'aparecer_tp')}
                      className={`px-4 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        t.aparecer_tp
                          ? 'bg-sky-500/20 border-sky-400 text-sky-900'
                          : 'bg-stone-50 border-stone-200 text-stone-500'
                      }`}
                    >
                      Aparecer no TP: {t.aparecer_tp ? 'LIGADO' : 'DESLIGADO'}
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePlataforma(t, 'aparecer_gp')}
                      className={`px-4 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        t.aparecer_gp
                          ? 'bg-purple-500/20 border-purple-400 text-purple-900'
                          : 'bg-stone-50 border-stone-200 text-stone-500'
                      }`}
                    >
                      Aparecer no GP: {t.aparecer_gp ? 'LIGADO' : 'DESLIGADO'}
                    </button>
                  </div>
                </div>

                {/* 4 Cartões de cota por origem */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {ORIGENS.map((o) => {
                    const cota = t[o.campo] || 0;
                    const ocupadas = reservasTurma.filter(
                      (r) => r.origem === o.key && r.status !== 'lista_espera'
                    ).length;
                    const restam = Math.max(0, cota - ocupadas);
                    const espera = reservasTurma.filter(
                      (r) => r.origem === o.key && r.status === 'lista_espera'
                    ).length;

                    return (
                      <div
                        key={o.key}
                        className={`rounded-xl border p-4 flex flex-col justify-between ${o.cor}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold">{o.sigla}</span>
                          {restam === 0 && (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/30 text-red-800">
                              Lotada
                            </span>
                          )}
                        </div>

                        <div className="my-3">
                          <div className="text-2xl font-extrabold text-stone-900">
                            {ocupadas} de {cota}
                          </div>
                          <div className="text-xs opacity-90">
                            restam {restam} {espera > 0 ? `· ${espera} na espera` : ''}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-white/10">
                          <span className="text-[11px] opacity-80">Editar cota:</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => ajustarCota(t, o.campo, -1)}
                              className="w-7 h-7 rounded-lg bg-stone-50 hover:bg-stone-50 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => ajustarCota(t, o.campo, 1)}
                              className="w-7 h-7 rounded-lg bg-stone-50 hover:bg-stone-50 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Botões de simulação e avulso */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-stone-200">
                  <button
                    type="button"
                    onClick={() => simularReserva(t, 'totalpass')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-bold text-sky-900 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Simular reserva TP
                  </button>
                  <button
                    type="button"
                    onClick={() => simularReserva(t, 'wellhub')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-xs font-bold text-purple-900 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Simular reserva GP
                  </button>
                  <button
                    type="button"
                    onClick={() => simularReserva(t, 'avulso')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-bold text-stone-950 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    + Reserva Avulso
                  </button>
                  {reservasTurma.some((r) => r.status === 'lista_espera') && (
                    <span className="inline-flex items-center gap-1 text-xs text-stone-500 ml-auto">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      Há alunos na lista de espera
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
