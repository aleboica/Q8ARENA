import { useCallback, useEffect, useState } from 'react';
import { Layout } from '@/components/Layout';
import { useArena } from '@/hooks/useArena';
import { neon } from '@/lib/neon';
import {
  Plus,
  Loader2,
  Pencil,
  Trash2,
  Pause,
  Play,
  AlertCircle,
  CheckCircle2,
  X,
  Dumbbell,
  Grid,
} from 'lucide-react';
import { QuadrasConfigSection } from '@/components/arena/QuadrasConfigSection';
import {
  DadosArenaSection,
  DadosArenaModal,
} from '@/components/arena/DadosArenaSection';
import {
  VinculosOrigensSection,
  VinculosModal,
} from '@/components/arena/VinculosOrigensSection';

interface TurmaConfig {
  id: string;
  nome: string;
  modalidade: string;
  nivel: string;
  quadra_id: string | null;
  professor_id: string;
  dia_semana: number;
  dias_semana: number[] | null;
  horario_inicio: string;
  horario_fim: string;
  duracao_min: number | null;
  repetir: boolean | null;
  frequencia: string | null;
  data_fim_repeticao: string | null;
  vagas_mensalista: number;
  vagas_totalpass: number;
  vagas_wellhub: number;
  vagas_avulso: number;
  aparecer_tp: boolean;
  aparecer_gp: boolean;
  ativa: boolean;
  quadras?: { nome: string } | null;
  professores?: { nome: string } | null;
}

interface QuadraOpt {
  id: string;
  nome: string;
}

interface ProfOpt {
  id: string;
  nome: string;
}

const DIAS_SEMANA = [
  { id: 1, label: 'Seg' },
  { id: 2, label: 'Ter' },
  { id: 3, label: 'Qua' },
  { id: 4, label: 'Qui' },
  { id: 5, label: 'Sex' },
  { id: 6, label: 'Sáb' },
  { id: 0, label: 'Dom' },
];

const FREQ_LABELS: Record<string, string> = {
  semanal: 'Toda semana',
  quinzenal: 'A cada duas semanas',
  mensal: 'Todo mês',
};

function calcularHorarioFim(inicio: string, duracaoMin: number) {
  const [h, m] = inicio.split(':').map(Number);
  const total = h * 60 + m + duracaoMin;
  const fh = Math.floor(total / 60) % 24;
  const fm = total % 60;
  return `${String(fh).padStart(2, '0')}:${String(fm).padStart(2, '0')}`;
}

export function ConfiguracoesPage() {
  const { arena, loading: arenaLoading } = useArena();
  const [secao, setSecao] = useState<'dados' | 'quadras' | 'aulas' | 'vinculos'>('dados');
  const [dadosModalOpen, setDadosModalOpen] = useState(false);
  const [vinculosModalOpen, setVinculosModalOpen] = useState(false);
  const [aulas, setAulas] = useState<TurmaConfig[]>([]);
  const [quadras, setQuadras] = useState<QuadraOpt[]>([]);
  const [professores, setProfessores] = useState<ProfOpt[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Nova / Editar Aula
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [nomeAula, setNomeAula] = useState('');
  const [diasSel, setDiasSel] = useState<number[]>([1]);
  const [horaInicio, setHoraInicio] = useState('07:00');
  const [duracaoMin, setDuracaoMin] = useState(60);
  const [profId, setProfId] = useState('');
  const [novoProfNome, setNovoProfNome] = useState('');
  const [criandoProf, setCriandoProf] = useState(false);
  const [modalidade, setModalidade] = useState('beach_tennis');
  const [nivel, setNivel] = useState('iniciante');
  const [repetir, setRepetir] = useState(true);
  const [frequencia, setFrequencia] = useState('semanal');
  const [dataFimRep, setDataFimRep] = useState('');
  const [quadraId, setQuadraId] = useState('');
  const [vagasMensalista, setVagasMensalista] = useState(4);
  const [vagasTP, setVagasTP] = useState(2);
  const [vagasGP, setVagasGP] = useState(2);
  const [vagasAvulso, setVagasAvulso] = useState(2);
  const [aparecerTP, setAparecerTP] = useState(true);
  const [aparecerGP, setAparecerGP] = useState(true);

  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const loadAll = useCallback(async () => {
    if (!arena) {
      if (!arenaLoading) setLoading(false);
      return;
    }
    try {
      const [aRes, qRes, pRes] = await Promise.all([
        neon
          .from('turmas')
          .select(
            'id, nome, modalidade, nivel, quadra_id, professor_id, dia_semana, dias_semana, horario_inicio, horario_fim, duracao_min, repetir, frequencia, data_fim_repeticao, vagas_mensalista, vagas_totalpass, vagas_wellhub, vagas_avulso, aparecer_tp, aparecer_gp, ativa, quadras(nome), professores(nome)'
          )
          .eq('arena_id', arena.id)
          .order('horario_inicio', { ascending: true }),
        neon
          .from('quadras')
          .select('id, nome')
          .eq('arena_id', arena.id)
          .eq('ativa', true)
          .order('ordem', { ascending: true }),
        neon
          .from('professores')
          .select('id, nome')
          .eq('arena_id', arena.id)
          .eq('ativo', true)
          .order('nome', { ascending: true }),
      ]);

      setAulas((aRes.data ?? []) as unknown as TurmaConfig[]);
      setQuadras((qRes.data ?? []) as QuadraOpt[]);
      const profs = (pRes.data ?? []) as ProfOpt[];
      setProfessores(profs);
      if (profs.length > 0 && !profId) {
        setProfId(profs[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [arena, arenaLoading, profId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function abrirNovaAula() {
    setEditId(null);
    setNomeAula('');
    setDiasSel([1, 3]);
    setHoraInicio('07:00');
    setDuracaoMin(60);
    setProfId(professores[0]?.id || '');
    setModalidade('beach_tennis');
    setNivel('iniciante');
    setRepetir(true);
    setFrequencia('semanal');
    setDataFimRep('');
    setQuadraId('');
    setVagasMensalista(4);
    setVagasTP(2);
    setVagasGP(2);
    setVagasAvulso(2);
    setAparecerTP(true);
    setAparecerGP(true);
    setErro(null);
    setModalOpen(true);
  }

  function abrirEditarAula(a: TurmaConfig) {
    setEditId(a.id);
    setNomeAula(a.nome);
    setDiasSel(a.dias_semana?.length ? a.dias_semana : [a.dia_semana]);
    setHoraInicio(a.horario_inicio);
    setDuracaoMin(a.duracao_min || 60);
    setProfId(a.professor_id);
    setModalidade(a.modalidade);
    setNivel(a.nivel);
    setRepetir(a.repetir ?? true);
    setFrequencia(a.frequencia || 'semanal');
    setDataFimRep(a.data_fim_repeticao || '');
    setQuadraId(a.quadra_id || '');
    setVagasMensalista(a.vagas_mensalista);
    setVagasTP(a.vagas_totalpass);
    setVagasGP(a.vagas_wellhub);
    setVagasAvulso(a.vagas_avulso);
    setAparecerTP(a.aparecer_tp);
    setAparecerGP(a.aparecer_gp);
    setErro(null);
    setModalOpen(true);
  }

  async function handleCriarProfessorRapido() {
    if (!arena || !novoProfNome.trim()) return;
    const { data, error } = await neon
      .from('professores')
      .insert({ arena_id: arena.id, nome: novoProfNome.trim(), ativo: true })
      .select('id, nome')
      .single();
    if (!error && data) {
      const novo = data as ProfOpt;
      setProfessores((prev) => [...prev, novo]);
      setProfId(novo.id);
      setNovoProfNome('');
      setCriandoProf(false);
    }
  }

  async function handleSalvarAula() {
    if (!arena) return;
    setErro(null);

    if (diasSel.length === 0) {
      setErro('Selecione pelo menos um dia da semana.');
      return;
    }
    if (!profId) {
      setErro('Selecione ou cadastre um professor.');
      return;
    }

    const horarioFim = calcularHorarioFim(horaInicio, duracaoMin);
    const nomeFinal =
      nomeAula.trim() ||
      `${modalidade.replace('_', ' ')} — ${nivel} (${horaInicio})`;

    // Verificar choque se quadra foi escolhida
    if (quadraId) {
      const hoje = new Date().toISOString().slice(0, 10);
      const { data: conflitos } = await neon
        .from('agendamentos_quadra')
        .select('id, data, numero')
        .eq('arena_id', arena.id)
        .eq('quadra_id', quadraId)
        .eq('horario_inicio', horaInicio)
        .gte('data', hoje)
        .neq('status', 'cancelado');

      const matching = (conflitos ?? []).filter((c: { data: string }) => {
        const d = new Date(`${c.data}T12:00:00`).getDay();
        return diasSel.includes(d);
      });

      if (matching.length > 0 && !editId) {
        setErro(
          `Choque de horário na quadra escolhida (ex: compromisso #${String(
            matching[0].numero
          ).padStart(3, '0')} em ${matching[0].data}). Escolha outra quadra ou deixe "Quadra a definir".`
        );
        return;
      }
    }

    setSalvando(true);
    try {
      const payload = {
        arena_id: arena.id,
        nome: nomeFinal,
        modalidade,
        nivel,
        quadra_id: quadraId || null,
        professor_id: profId,
        dia_semana: diasSel[0],
        dias_semana: diasSel,
        horario_inicio: horaInicio,
        horario_fim: horarioFim,
        duracao_min: duracaoMin,
        repetir,
        frequencia,
        data_fim_repeticao: dataFimRep || null,
        vagas_total: vagasMensalista + vagasTP + vagasGP + vagasAvulso,
        vagas_mensalista: vagasMensalista,
        vagas_totalpass: vagasTP,
        vagas_wellhub: vagasGP,
        vagas_avulso: vagasAvulso,
        aparecer_tp: aparecerTP,
        aparecer_gp: aparecerGP,
        ativa: true,
      };

      let turmaSalvaId = editId;
      if (editId) {
        const { error: upErr } = await neon
          .from('turmas')
          .update(payload)
          .eq('id', editId);
        if (upErr) throw new Error(upErr.message);
      } else {
        const { data: insData, error: insErr } = await neon
          .from('turmas')
          .insert(payload)
          .select('id')
          .single();
        if (insErr) throw new Error(insErr.message);
        turmaSalvaId = (insData as { id: string }).id;
      }

      // Sincronizar ocorrências na Grade / Calendário / Hoje na Arena se houver quadra
      if (quadraId && turmaSalvaId) {
        const hoje = new Date();
        const datasParaGerar: string[] = [];
        const limiteDias = repetir ? 56 : 7; // 8 semanas à frente
        const step = frequencia === 'quinzenal' ? 14 : frequencia === 'mensal' ? 28 : 7;

        for (let offset = 0; offset < limiteDias; offset++) {
          const d = new Date(hoje);
          d.setDate(hoje.getDate() + offset);
          const iso = d.toISOString().slice(0, 10);
          if (dataFimRep && iso > dataFimRep) break;
          if (diasSel.includes(d.getDay())) {
            if (frequencia === 'semanal' || offset % step < 7) {
              datasParaGerar.push(iso);
            }
          }
        }

        if (datasParaGerar.length > 0 && !editId) {
          await neon.from('agendamentos_quadra').insert(
            datasParaGerar.map((dt) => ({
              arena_id: arena.id,
              quadra_id: quadraId,
              turma_id: turmaSalvaId,
              professor_id: profId,
              tipo: 'aula',
              data: dt,
              horario_inicio: horaInicio,
              horario_fim: horarioFim,
              status: 'confirmado',
            }))
          );
        }
      }

      setModalOpen(false);
      setSucesso('Aula salva e sincronizada com o sistema!');
      await loadAll();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar aula.');
    } finally {
      setSalvando(false);
    }
  }

  async function handlePausar(a: TurmaConfig) {
    await neon.from('turmas').update({ ativa: !a.ativa }).eq('id', a.id);
    await loadAll();
  }

  async function handleExcluir(a: TurmaConfig) {
    if (!window.confirm(`Excluir a aula "${a.nome}"?`)) return;
    await neon.from('turmas').delete().eq('id', a.id);
    await loadAll();
  }

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Configurações</h1>
          <p className="text-sm text-stone-500 mt-1">
            Gerencie as aulas e as regras da sua arena
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSecao('dados');
              setDadosModalOpen(true);
            }}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              secao === 'dados'
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            Dados da Arena
          </button>
          <button
            type="button"
            onClick={() => {
              setSecao('vinculos');
              setVinculosModalOpen(true);
            }}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              secao === 'vinculos'
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            Vínculos
          </button>
          <button
            type="button"
            onClick={() => setSecao('quadras')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              secao === 'quadras'
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            <Grid className="w-4 h-4" />
            Quadras
          </button>
          <button
            type="button"
            onClick={() => setSecao('aulas')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              secao === 'aulas'
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            Aulas
          </button>
        </div>
      </div>

      {sucesso && (
        <div className="mb-5 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      {secao === 'dados' && arena ? (
        <DadosArenaSection
          arenaId={arena.id}
          onOpenModal={() => setDadosModalOpen(true)}
        />
      ) : secao === 'vinculos' && arena ? (
        <VinculosOrigensSection
          arenaId={arena.id}
          onOpenModal={() => setVinculosModalOpen(true)}
        />
      ) : secao === 'quadras' && arena ? (
        <QuadrasConfigSection arenaId={arena.id} />
      ) : secao === 'aulas' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-900">
              Aulas Cadastradas ({aulas.length})
            </h2>
            <button
              type="button"
              onClick={abrirNovaAula}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nova aula
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-7 h-7 text-amber-600 animate-spin" />
            </div>
          ) : aulas.length === 0 ? (
            <div className="rounded-2xl bg-white border border-stone-200 p-10 text-center text-stone-500 text-sm">
              Nenhuma aula cadastrada ainda. Clique em "Nova aula" para começar.
            </div>
          ) : (
            <div className="space-y-3">
              {aulas.map((a) => {
                const dias = (a.dias_semana?.length ? a.dias_semana : [a.dia_semana])
                  .map((d) => DIAS_SEMANA.find((x) => x.id === d)?.label || '')
                  .join(', ');
                const semQuadra = !a.quadra_id;

                return (
                  <div
                    key={a.id}
                    className={`rounded-2xl bg-white border p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                      semQuadra ? 'border-amber-300' : 'border-stone-200'
                    } ${!a.ativa ? 'opacity-60' : ''}`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-base text-stone-900">
                          {a.nome}
                        </span>
                        {semQuadra && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-800">
                            Quadra a definir
                          </span>
                        )}
                        {!a.ativa && (
                          <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-xs font-semibold text-stone-600">
                            Pausada
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-stone-600">
                        <strong>{dias}</strong> · {a.horario_inicio} - {a.horario_fim} ·{' '}
                        {a.quadras?.nome || 'Quadra a definir'} · Prof.{' '}
                        {a.professores?.nome || '—'} ·{' '}
                        {a.repetir
                          ? FREQ_LABELS[a.frequencia || 'semanal']
                          : 'Sem repetição'}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Mensalista: {a.vagas_mensalista}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                          TP: {a.vagas_totalpass}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                          GP: {a.vagas_wellhub}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                          Avulso: {a.vagas_avulso}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => abrirEditarAula(a)}
                        className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePausar(a)}
                        className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                        title={a.ativa ? 'Pausar' : 'Reativar'}
                      >
                        {a.ativa ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExcluir(a)}
                        className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-stone-200 shadow-sm p-6 text-sm text-stone-600">
          Dados gerais da arena ({arena?.nome || 'Q8 Arena'}).
        </div>
      )}

      {/* Modal Nova / Editar Aula */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white border border-stone-200 shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                {editId ? 'Editar Aula' : 'Nova Aula'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-stone-400 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {erro && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{erro}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Nome da aula (opcional)
              </label>
              <input
                type="text"
                value={nomeAula}
                onChange={(e) => setNomeAula(e.target.value)}
                placeholder="Ex: Beach Tennis Intermediário"
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
              />
            </div>

            {/* Dias da semana */}
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1.5">
                Dias da semana
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DIAS_SEMANA.map((d) => {
                  const ativo = diasSel.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        setDiasSel((prev) =>
                          ativo ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        ativo
                          ? 'bg-amber-400 border-amber-500 text-stone-950'
                          : 'bg-white border-stone-200 text-stone-600'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Horário de início
                </label>
                <input
                  type="time"
                  value={horaInicio}
                  onChange={(e) => setHoraInicio(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Duração
                </label>
                <select
                  value={duracaoMin}
                  onChange={(e) => setDuracaoMin(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                >
                  <option value={30}>30 minutos</option>
                  <option value={60}>1 hora</option>
                  <option value={90}>1h 30min</option>
                  <option value={120}>2 horas</option>
                </select>
              </div>
            </div>

            {/* Professor + cadastro rápido */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-stone-600">
                  Professor
                </label>
                <button
                  type="button"
                  onClick={() => setCriandoProf(!criandoProf)}
                  className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                >
                  + Novo professor
                </button>
              </div>
              {criandoProf ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={novoProfNome}
                    onChange={(e) => setNovoProfNome(e.target.value)}
                    placeholder="Nome do professor..."
                    className="flex-1 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                  />
                  <button
                    type="button"
                    onClick={handleCriarProfessorRapido}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    Salvar
                  </button>
                </div>
              ) : (
                <select
                  value={profId}
                  onChange={(e) => setProfId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                >
                  {professores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Modalidade
                </label>
                <select
                  value={modalidade}
                  onChange={(e) => setModalidade(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                >
                  <option value="beach_tennis">Beach Tennis</option>
                  <option value="tenis">Tênis</option>
                  <option value="padel">Padel</option>
                  <option value="pickleball">Pickleball</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Nível
                </label>
                <select
                  value={nivel}
                  onChange={(e) => setNivel(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                >
                  <option value="iniciante">Iniciante</option>
                  <option value="intermediario">Intermediário</option>
                  <option value="avancado">Avançado</option>
                </select>
              </div>
            </div>

            {/* Quadra (opcional) */}
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Quadra (opcional)
              </label>
              <select
                value={quadraId}
                onChange={(e) => setQuadraId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
              >
                <option value="">Quadra a definir (escolher depois)</option>
                {quadras.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.nome}
                  </option>
                ))}
              </select>
            </div>

            {/* Repetir */}
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5 space-y-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={repetir}
                  onChange={(e) => setRepetir(e.target.checked)}
                  className="accent-amber-500 w-4 h-4"
                />
                Repetir esta aula
              </label>

              {repetir && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-stone-500 mb-1">
                      Frequência
                    </label>
                    <select
                      value={frequencia}
                      onChange={(e) => setFrequencia(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
                    >
                      <option value="semanal">Toda semana</option>
                      <option value="quinzenal">A cada duas semanas</option>
                      <option value="mensal">Todo mês</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-stone-500 mb-1">
                      Termina em (opcional)
                    </label>
                    <input
                      type="date"
                      value={dataFimRep}
                      onChange={(e) => setDataFimRep(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Vagas por origem */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-stone-600">
                Vagas por origem
              </label>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    Mensalista
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={vagasMensalista}
                    onChange={(e) => setVagasMensalista(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-sky-700 font-semibold">TP</span>
                  <input
                    type="number"
                    min={0}
                    value={vagasTP}
                    onChange={(e) => setVagasTP(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-purple-700 font-semibold">GP</span>
                  <input
                    type="number"
                    min={0}
                    value={vagasGP}
                    onChange={(e) => setVagasGP(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-amber-800 font-semibold">
                    Avulso
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={vagasAvulso}
                    onChange={(e) => setVagasAvulso(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
                  />
                </div>
              </div>
              <div className="flex gap-4 pt-1 text-xs text-stone-700">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aparecerTP}
                    onChange={(e) => setAparecerTP(e.target.checked)}
                    className="accent-sky-600"
                  />
                  Aparecer no TP
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aparecerGP}
                    onChange={(e) => setAparecerGP(e.target.checked)}
                    className="accent-purple-600"
                  />
                  Aparecer no GP
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm text-stone-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSalvarAula}
                disabled={salvando}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
              >
                {salvando ? 'Salvando...' : 'Salvar aula'}
              </button>
            </div>
          </div>
        </div>
      )}
      {arena && (
        <>
          <DadosArenaModal
            arenaId={arena.id}
            open={dadosModalOpen}
            onClose={() => setDadosModalOpen(false)}
          />
          <VinculosModal
            arenaId={arena.id}
            open={vinculosModalOpen}
            onClose={() => setVinculosModalOpen(false)}
          />
        </>
      )}
    </Layout>
  );
}
