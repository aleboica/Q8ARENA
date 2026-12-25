import { useCallback, useEffect, useState } from 'react';
import { neon } from '@/lib/neon';
import {
  Plus,
  Pencil,
  Trash2,
  Lock,
  Unlock,
  X,
  AlertCircle,
  Copy,
  Loader2,
} from 'lucide-react';

export interface HorarioDia {
  abre: string;
  fecha: string;
}

export interface QuadraFull {
  id: string;
  nome: string;
  modalidades: string[] | null;
  tipo_cobertura: string | null;
  frequencia_minutos: number | null;
  horarios_funcionamento: Record<string, HorarioDia> | null;
  ativa: boolean;
}

export interface BloqueioItem {
  id: string;
  quadra_id: string;
  data_inicio: string;
  hora_inicio: string;
  data_fim: string;
  hora_fim: string;
  motivo: string;
  repetir: boolean;
  frequencia: string | null;
  ativo: boolean;
}

const DIAS_SEMANA = [
  { key: '1', label: 'Seg' },
  { key: '2', label: 'Ter' },
  { key: '3', label: 'Qua' },
  { key: '4', label: 'Qui' },
  { key: '5', label: 'Sex' },
  { key: '6', label: 'Sáb' },
  { key: '0', label: 'Dom' },
];

const MOTIVOS_PRONTOS = ['Manutenção', 'Chuva', 'Evento', 'Torneio', 'Limpeza'];

const DEFAULT_HORARIOS: Record<string, HorarioDia> = {
  '1': { abre: '06:00', fecha: '23:00' },
  '2': { abre: '06:00', fecha: '23:00' },
  '3': { abre: '06:00', fecha: '23:00' },
  '4': { abre: '06:00', fecha: '23:00' },
  '5': { abre: '06:00', fecha: '23:00' },
  '6': { abre: '07:00', fecha: '20:00' },
  '0': { abre: '07:00', fecha: '20:00' },
};

export function QuadrasConfigSection({ arenaId }: { arenaId: string }) {
  const [quadras, setQuadras] = useState<QuadraFull[]>([]);
  const [bloqueios, setBloqueios] = useState<BloqueioItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Quadra
  const [qModal, setQModal] = useState(false);
  const [qEditId, setQEditId] = useState<string | null>(null);
  const [qNome, setQNome] = useState('');
  const [qModalidade, setQModalidade] = useState('beach_tennis');
  const [qCobertura, setQCobertura] = useState('Areia');
  const [qFreq, setQFreq] = useState<30 | 60>(60);
  const [qHorarios, setQHorarios] = useState<Record<string, HorarioDia>>(DEFAULT_HORARIOS);
  const [qErro, setQErro] = useState<string | null>(null);
  const [salvandoQ, setSalvandoQ] = useState(false);

  // Form Bloqueio
  const [bModal, setBModal] = useState(false);
  const [bQuadra, setBQuadra] = useState<QuadraFull | null>(null);
  const [bDataIni, setBDataIni] = useState(() => new Date().toISOString().slice(0, 10));
  const [bHoraIni, setBHoraIni] = useState('08:00');
  const [bDataFim, setBDataFim] = useState(() => new Date().toISOString().slice(0, 10));
  const [bHoraFim, setBHoraFim] = useState('12:00');
  const [bMotivo, setBMotivo] = useState('Manutenção');
  const [bRepetir, setBRepetir] = useState(false);
  const [bFreq, setBFreq] = useState('semanal');
  const [bDataFimRep, setBDataFimRep] = useState('');
  const [bConflitos, setBConflitos] = useState<Array<{ numero: number; horario_inicio: string; data: string }>>([]);
  const [salvandoB, setSalvandoB] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [qRes, bRes] = await Promise.all([
        neon
          .from('quadras')
          .select('id, nome, modalidades, tipo_cobertura, frequencia_minutos, horarios_funcionamento, ativa')
          .eq('arena_id', arenaId)
          .order('ordem', { ascending: true }),
        neon
          .from('bloqueios_quadra')
          .select('*')
          .eq('arena_id', arenaId)
          .eq('ativo', true)
          .order('data_inicio', { ascending: true }),
      ]);
      setQuadras((qRes.data ?? []) as QuadraFull[]);
      setBloqueios((bRes.data ?? []) as BloqueioItem[]);
    } finally {
      setLoading(false);
    }
  }, [arenaId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function abrirNovaQuadra() {
    setQEditId(null);
    setQNome('');
    setQModalidade('beach_tennis');
    setQCobertura('Areia');
    setQFreq(60);
    setQHorarios(DEFAULT_HORARIOS);
    setQErro(null);
    setQModal(true);
  }

  function abrirEditarQuadra(q: QuadraFull) {
    setQEditId(q.id);
    setQNome(q.nome);
    setQModalidade(q.modalidades?.[0] || 'beach_tennis');
    setQCobertura(q.tipo_cobertura || 'Areia');
    setQFreq(q.frequencia_minutos === 30 ? 30 : 60);
    setQHorarios(q.horarios_funcionamento || DEFAULT_HORARIOS);
    setQErro(null);
    setQModal(true);
  }

  function copiarParaTodos() {
    const base = qHorarios['1'] || { abre: '06:00', fecha: '23:00' };
    const next: Record<string, HorarioDia> = {};
    DIAS_SEMANA.forEach((d) => {
      next[d.key] = { ...base };
    });
    setQHorarios(next);
  }

  async function salvarQuadra() {
    if (!qNome.trim()) {
      setQErro('O nome da quadra é obrigatório.');
      return;
    }
    setSalvandoQ(true);
    try {
      const payload = {
        nome: qNome.trim(),
        modalidades: [qModalidade],
        tipo_cobertura: qCobertura,
        frequencia_minutos: qFreq,
        horarios_funcionamento: qHorarios,
      };
      if (qEditId) {
        await neon.from('quadras').update(payload).eq('id', qEditId);
      } else {
        await neon.from('quadras').insert({
          ...payload,
          arena_id: arenaId,
          ordem: quadras.length,
          ativa: true,
        });
      }
      setQModal(false);
      await loadAll();
    } finally {
      setSalvandoQ(false);
    }
  }

  async function removerQuadra(q: QuadraFull) {
    if (!window.confirm(`Remover "${q.nome}"?`)) return;
    await neon.from('quadras').delete().eq('id', q.id);
    await loadAll();
  }

  function abrirBloqueio(q: QuadraFull) {
    setBQuadra(q);
    setBConflitos([]);
    setBModal(true);
  }

  async function confirmarBloqueio(ignorarConflito = false) {
    if (!bQuadra) return;
    if (!ignorarConflito) {
      const { data: ags } = await neon
        .from('agendamentos_quadra')
        .select('numero, horario_inicio, data')
        .eq('quadra_id', bQuadra.id)
        .gte('data', bDataIni)
        .lte('data', bDataFim)
        .gte('horario_inicio', bHoraIni)
        .lt('horario_inicio', bHoraFim)
        .neq('status', 'cancelado');

      if (ags && ags.length > 0) {
        setBConflitos(ags as Array<{ numero: number; horario_inicio: string; data: string }>);
        return;
      }
    }

    setSalvandoB(true);
    try {
      await neon.from('bloqueios_quadra').insert({
        arena_id: arenaId,
        quadra_id: bQuadra.id,
        data_inicio: bDataIni,
        hora_inicio: bHoraIni,
        data_fim: bDataFim,
        hora_fim: bHoraFim,
        motivo: bMotivo.trim() || 'Bloqueio',
        repetir: bRepetir,
        frequencia: bFreq,
        data_fim_repeticao: bDataFimRep || null,
        ativo: true,
      });
      setBModal(false);
      await loadAll();
    } finally {
      setSalvandoB(false);
    }
  }

  async function desbloquear(id: string) {
    if (!window.confirm('Desbloquear este período?')) return;
    await neon.from('bloqueios_quadra').update({ ativo: false }).eq('id', id);
    await loadAll();
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-6 h-6 text-amber-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-stone-900">
          Quadras, Horários e Bloqueios ({quadras.length})
        </h2>
        <button
          type="button"
          onClick={abrirNovaQuadra}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nova quadra
        </button>
      </div>

      <div className="space-y-3">
        {quadras.map((q) => {
          const bloqs = bloqueios.filter((b) => b.quadra_id === q.id);
          return (
            <div
              key={q.id}
              className="rounded-2xl bg-white border border-stone-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-base text-stone-900">{q.nome}</h3>
                  <p className="text-xs text-stone-500">
                    Frequência: de {q.frequencia_minutos || 60} em{' '}
                    {q.frequencia_minutos || 60} min · {q.tipo_cobertura || 'Areia'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => abrirBloqueio(q)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    Bloquear período
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirEditarQuadra(q)}
                    className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removerQuadra(q)}
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                    title="Remover"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {bloqs.length > 0 && (
                <div className="pt-2 border-t border-stone-100 space-y-1.5">
                  {bloqs.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs"
                    >
                      <span className="text-stone-700">
                        <strong>{b.motivo}</strong> ·{' '}
                        {new Date(`${b.data_inicio}T12:00:00`).toLocaleDateString('pt-BR')}{' '}
                        {b.hora_inicio}-{b.hora_fim}
                        {b.repetir ? ` (${b.frequencia})` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => desbloquear(b.id)}
                        className="inline-flex items-center gap-1 text-amber-700 font-semibold hover:underline cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        Desbloquear
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal Quadra */}
      {qModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white border border-stone-200 shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                {qEditId ? 'Editar Quadra' : 'Nova Quadra'}
              </h3>
              <button
                type="button"
                onClick={() => setQModal(false)}
                className="text-stone-400 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {qErro && <p className="text-xs text-red-600">{qErro}</p>}

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Nome da quadra *
              </label>
              <input
                type="text"
                value={qNome}
                onChange={(e) => setQNome(e.target.value)}
                placeholder="Ex: Quadra Central"
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Modalidade
                </label>
                <select
                  value={qModalidade}
                  onChange={(e) => setQModalidade(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                >
                  <option value="beach_tennis">Beach Tennis</option>
                  <option value="tenis_saibro">Tênis Saibro</option>
                  <option value="padel">Padel</option>
                  <option value="poliesportiva">Poliesportiva</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Cobertura
                </label>
                <select
                  value={qCobertura}
                  onChange={(e) => setQCobertura(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                >
                  <option value="Areia">Areia</option>
                  <option value="Descoberta">Descoberta</option>
                  <option value="Coberta">Coberta</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1.5">
                Frequência dos horários
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQFreq(30)}
                  className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    qFreq === 30
                      ? 'bg-amber-400 border-amber-500 text-stone-950'
                      : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  De 30 em 30 minutos
                </button>
                <button
                  type="button"
                  onClick={() => setQFreq(60)}
                  className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    qFreq === 60
                      ? 'bg-amber-400 border-amber-500 text-stone-950'
                      : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  De 1 em 1 hora
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-600">
                  Horário de funcionamento por dia
                </label>
                <button
                  type="button"
                  onClick={copiarParaTodos}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copiar Seg para todos
                </button>
              </div>
              <div className="space-y-1.5">
                {DIAS_SEMANA.map((d) => (
                  <div key={d.key} className="flex items-center gap-2 text-xs">
                    <span className="w-10 font-bold text-stone-700">{d.label}</span>
                    <input
                      type="time"
                      value={qHorarios[d.key]?.abre || '06:00'}
                      onChange={(e) =>
                        setQHorarios((prev) => ({
                          ...prev,
                          [d.key]: { ...prev[d.key], abre: e.target.value },
                        }))
                      }
                      className="px-2 py-1 bg-white border border-stone-300 rounded-lg text-stone-900"
                    />
                    <span className="text-stone-400">às</span>
                    <input
                      type="time"
                      value={qHorarios[d.key]?.fecha || '23:00'}
                      onChange={(e) =>
                        setQHorarios((prev) => ({
                          ...prev,
                          [d.key]: { ...prev[d.key], fecha: e.target.value },
                        }))
                      }
                      className="px-2 py-1 bg-white border border-stone-300 rounded-lg text-stone-900"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQModal(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm text-stone-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={salvarQuadra}
                disabled={salvandoQ}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
              >
                {salvandoQ ? 'Salvando...' : 'Salvar quadra'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Bloquear Período */}
      {bModal && bQuadra && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                Bloquear — {bQuadra.nome}
              </h3>
              <button
                type="button"
                onClick={() => setBModal(false)}
                className="text-stone-400 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bConflitos.length > 0 && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800 space-y-2">
                <div className="flex items-start gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Existem {bConflitos.length} compromisso(s) neste período (ex: #
                    {String(bConflitos[0].numero).padStart(3, '0')} às{' '}
                    {bConflitos[0].horario_inicio}).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => confirmarBloqueio(true)}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                >
                  Bloquear mesmo assim
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-stone-600 mb-1">
                  Data início
                </label>
                <input
                  type="date"
                  value={bDataIni}
                  onChange={(e) => setBDataIni(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-600 mb-1">
                  Hora início
                </label>
                <input
                  type="time"
                  value={bHoraIni}
                  onChange={(e) => setBHoraIni(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-600 mb-1">Data fim</label>
                <input
                  type="date"
                  value={bDataFim}
                  onChange={(e) => setBDataFim(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-600 mb-1">Hora fim</label>
                <input
                  type="time"
                  value={bHoraFim}
                  onChange={(e) => setBHoraFim(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-stone-600 mb-1.5">Motivo</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {MOTIVOS_PRONTOS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBMotivo(m)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                      bMotivo === m
                        ? 'bg-amber-400 text-stone-950 font-bold'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={bMotivo}
                onChange={(e) => setBMotivo(e.target.value)}
                placeholder="Outro motivo..."
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={bRepetir}
                onChange={(e) => setBRepetir(e.target.checked)}
                className="accent-amber-500"
              />
              Repetir bloqueio
            </label>

            {bRepetir && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={bFreq}
                  onChange={(e) => setBFreq(e.target.value)}
                  className="px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
                >
                  <option value="semanal">Toda semana</option>
                  <option value="quinzenal">A cada duas semanas</option>
                  <option value="mensal">Todo mês</option>
                </select>
                <input
                  type="date"
                  value={bDataFimRep}
                  onChange={(e) => setBDataFimRep(e.target.value)}
                  className="px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBModal(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm text-stone-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => confirmarBloqueio(false)}
                disabled={salvandoB}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
              >
                {salvandoB ? 'Bloqueando...' : 'Confirmar bloqueio'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
