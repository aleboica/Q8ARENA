import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useArena } from '@/hooks/useArena';
import { neon } from '@/lib/neon';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Loader2,
  X,
  AlertCircle,
  Clock,
  ExternalLink,
} from 'lucide-react';

interface Quadra {
  id: string;
  nome: string;
}

interface CompromissoCal {
  id: string;
  quadra_id: string;
  tipo: 'aula' | 'day_use' | 'locacao' | 'outros';
  outros_label: string | null;
  data: string;
  horario_inicio: string;
  horario_fim: string;
  numero: number;
  quadras?: { nome: string } | null;
  alunos?: { nome: string; origem_principal?: string | null } | null;
  professores?: { nome: string } | null;
  turmas?: { nome: string } | null;
}

const TIPO_CONFIG: Record<
  CompromissoCal['tipo'],
  { label: string; bg: string; border: string; text: string }
> = {
  aula: {
    label: 'Aula',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
  },
  day_use: {
    label: 'Day Use',
    bg: 'bg-sky-50',
    border: 'border-sky-200',
    text: 'text-sky-800',
  },
  locacao: {
    label: 'Locação',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-900',
  },
  outros: {
    label: 'Outros',
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    text: 'text-purple-800',
  },
};

const ORIGEM_BADGE: Record<string, { label: string; cls: string }> = {
  mensalista: {
    label: 'Mensalista',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  totalpass: {
    label: 'TP',
    cls: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  wellhub: {
    label: 'GP',
    cls: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  avulso: {
    label: 'Avulso',
    cls: 'bg-amber-50 text-amber-900 border-amber-200',
  },
};

function formatNumero(n: number) {
  return `#${String(n).padStart(3, '0')}`;
}

function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function getMonday(dateStr: string) {
  const d = new Date(`${dateStr}T12:00:00`);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

function getHeatmapClass(count: number) {
  if (count >= 10) return 'bg-amber-300/80 border-amber-400 text-stone-950';
  if (count >= 5) return 'bg-amber-200/75 border-amber-300 text-stone-900';
  if (count >= 2) return 'bg-amber-100/80 border-amber-200 text-stone-900';
  return 'bg-amber-50 border-amber-200 text-stone-800';
}

export function CalendarioPage() {
  const { arena, loading: arenaLoading } = useArena();
  const navigate = useNavigate();
  const hoje = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [visao, setVisao] = useState<'semanal' | 'mensal'>(() => {
    const saved = localStorage.getItem('q8_calendario_visao');
    return saved === 'mensal' ? 'mensal' : 'semanal';
  });

  const [horaAbertura, setHoraAbertura] = useState(() => {
    return Number(localStorage.getItem('q8_calendario_abertura') || '6');
  });
  const [horaFechamento, setHoraFechamento] = useState(() => {
    return Number(localStorage.getItem('q8_calendario_fechamento') || '23');
  });
  const [intervaloMin, setIntervaloMin] = useState(30);

  const [dataRef, setDataRef] = useState(hoje);
  const [quadras, setQuadras] = useState<Quadra[]>([]);
  const [compromissos, setCompromissos] = useState<CompromissoCal[]>([]);
  const [loading, setLoading] = useState(true);

  const [filtroTipo, setFiltroTipo] = useState<'todos' | CompromissoCal['tipo']>('todos');
  const [busca, setBusca] = useState('');

  // Modal detalhe do horário (lista de pessoas)
  const [slotDetalhe, setSlotDetalhe] = useState<{
    data: string;
    hora: string;
    itens: CompromissoCal[];
  } | null>(null);

  // Modal criar
  const [criarOpen, setCriarOpen] = useState(false);
  const [novoData, setNovoData] = useState(hoje);
  const [novoHora, setNovoHora] = useState('07:00');
  const [novoQuadraId, setNovoQuadraId] = useState('');
  const [novoTipo, setNovoTipo] = useState<CompromissoCal['tipo']>('aula');
  const [novoOutros, setNovoOutros] = useState('');
  const [novoErro, setNovoErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  function mudarVisao(v: 'semanal' | 'mensal') {
    setVisao(v);
    localStorage.setItem('q8_calendario_visao', v);
  }

  function atualizarHorarioFuncionamento(ab: number, fe: number) {
    setHoraAbertura(ab);
    setHoraFechamento(fe);
    localStorage.setItem('q8_calendario_abertura', String(ab));
    localStorage.setItem('q8_calendario_fechamento', String(fe));
  }

  const slots30min = useMemo(() => {
    const list: string[] = [];
    const startTotal = horaAbertura * 60;
    const endTotal = horaFechamento * 60;
    const step = Math.max(10, intervaloMin);
    for (let t = startTotal; t < endTotal; t += step) {
      const h = Math.floor(t / 60);
      const m = t % 60;
      list.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
    return list;
  }, [horaAbertura, horaFechamento, intervaloMin]);

  const diasSemana = useMemo(() => {
    const seg = getMonday(dataRef);
    return Array.from({ length: 7 }, (_, i) => addDays(seg, i));
  }, [dataRef]);

  const diasMes = useMemo(() => {
    const d = new Date(`${dataRef}T12:00:00`);
    const year = d.getFullYear();
    const month = d.getMonth();
    const first = new Date(year, month, 1, 12, 0, 0);
    const startOffset = first.getDay() === 0 ? 6 : first.getDay() - 1;
    const gridStart = new Date(year, month, 1 - startOffset, 12, 0, 0);
    return Array.from({ length: 42 }, (_, i) => {
      const cur = new Date(gridStart);
      cur.setDate(gridStart.getDate() + i);
      return {
        iso: cur.toISOString().slice(0, 10),
        dia: cur.getDate(),
        mesAtual: cur.getMonth() === month,
      };
    });
  }, [dataRef]);

  const loadData = useCallback(async () => {
    if (!arena) {
      if (!arenaLoading) setLoading(false);
      return;
    }
    try {
      const start = visao === 'semanal' ? diasSemana[0] : diasMes[0].iso;
      const end = visao === 'semanal' ? diasSemana[6] : diasMes[41].iso;

      const [qRes, agRes, setRes] = await Promise.all([
        neon
          .from('quadras')
          .select('id, nome')
          .eq('arena_id', arena.id)
          .eq('ativa', true)
          .order('ordem', { ascending: true }),
        neon
          .from('agendamentos_quadra')
          .select(
            'id, quadra_id, tipo, outros_label, data, horario_inicio, horario_fim, numero, quadras(nome), alunos(nome, origem_principal), professores(nome), turmas(nome)'
          )
          .eq('arena_id', arena.id)
          .gte('data', start)
          .lte('data', end)
          .neq('status', 'cancelado')
          .order('horario_inicio', { ascending: true }),
        neon
          .from('arena_settings')
          .select('slot_interval_minutes')
          .eq('arena_id', arena.id)
          .limit(1)
          .single(),
      ]);

      if (setRes.data?.slot_interval_minutes) {
        setIntervaloMin(setRes.data.slot_interval_minutes);
      }

      const qs = (qRes.data ?? []) as Quadra[];
      setQuadras(qs);
      if (qs.length > 0 && !novoQuadraId) {
        setNovoQuadraId(qs[0].id);
      }
      setCompromissos((agRes.data ?? []) as unknown as CompromissoCal[]);
    } finally {
      setLoading(false);
    }
  }, [arena, arenaLoading, visao, diasSemana, diasMes, novoQuadraId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const compromissosFiltrados = useMemo(() => {
    return compromissos.filter((c) => {
      if (filtroTipo !== 'todos' && c.tipo !== filtroTipo) return false;
      if (!busca.trim()) return true;
      const q = busca.trim().toLowerCase();
      const nome =
        c.alunos?.nome ||
        c.turmas?.nome ||
        c.outros_label ||
        TIPO_CONFIG[c.tipo].label;
      const quadra = c.quadras?.nome || '';
      return (
        nome.toLowerCase().includes(q) ||
        quadra.toLowerCase().includes(q) ||
        formatNumero(c.numero).toLowerCase().includes(q)
      );
    });
  }, [compromissos, filtroTipo, busca]);

  function abrirCriar(data: string, hora: string) {
    setNovoData(data);
    setNovoHora(hora);
    setNovoTipo('aula');
    setNovoOutros('');
    setNovoErro(null);
    setCriarOpen(true);
  }

  async function handleSalvarNovo() {
    if (!arena || !novoQuadraId) return;
    setNovoErro(null);
    if (novoTipo === 'outros' && !novoOutros.trim()) {
      setNovoErro('Digite o nome para o compromisso do tipo Outros.');
      return;
    }

    const conflito = compromissos.find(
      (c) =>
        c.data === novoData &&
        c.quadra_id === novoQuadraId &&
        c.horario_inicio === novoHora
    );
    if (conflito) {
      setNovoErro(
        `Já existe o compromisso ${formatNumero(conflito.numero)} nesta quadra e horário!`
      );
      return;
    }

    setSalvando(true);
    try {
      const [hh, mm] = novoHora.split(':').map(Number);
      const horarioFim = `${String(hh + 1).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

      const { error } = await neon.from('agendamentos_quadra').insert({
        arena_id: arena.id,
        quadra_id: novoQuadraId,
        data: novoData,
        horario_inicio: novoHora,
        horario_fim: horarioFim,
        tipo: novoTipo,
        outros_label: novoTipo === 'outros' ? novoOutros.trim() : null,
        status: 'confirmado',
      });
      if (error) throw new Error(error.message);
      setCriarOpen(false);
      await loadData();
    } catch (err) {
      setNovoErro(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSalvando(false);
    }
  }

  const tituloMes = new Date(`${dataRef}T12:00:00`).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <Layout>
      {/* Topo */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Calendário</h1>
          <p className="text-sm text-stone-500 mt-0.5 capitalize">{tituloMes}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-white border border-stone-200 rounded-xl p-1 shadow-sm">
            <button
              type="button"
              onClick={() => mudarVisao('semanal')}
              className={`px-5 py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                visao === 'semanal'
                  ? 'bg-amber-400 text-stone-950'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Semanal
            </button>
            <button
              type="button"
              onClick={() => mudarVisao('mensal')}
              className={`px-5 py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                visao === 'mensal'
                  ? 'bg-amber-400 text-stone-950'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Mensal
            </button>
          </div>

          <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-3 py-1.5 text-xs text-stone-600 shadow-sm">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Abre:</span>
            <select
              value={horaAbertura}
              onChange={(e) =>
                atualizarHorarioFuncionamento(Number(e.target.value), horaFechamento)
              }
              className="bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 text-stone-900"
            >
              {Array.from({ length: 12 }, (_, i) => i + 5).map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
            <span>Fecha:</span>
            <select
              value={horaFechamento}
              onChange={(e) =>
                atualizarHorarioFuncionamento(horaAbertura, Number(e.target.value))
              }
              className="bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 text-stone-900"
            >
              {Array.from({ length: 12 }, (_, i) => i + 13).map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Navegação + Filtros */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-stone-200 rounded-xl p-1 shadow-sm">
            <button
              type="button"
              onClick={() =>
                setDataRef(addDays(dataRef, visao === 'semanal' ? -7 : -30))
              }
              className="p-2 rounded-lg hover:bg-stone-100 text-stone-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDataRef(hoje)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-amber-700 hover:bg-amber-50 cursor-pointer"
            >
              {visao === 'semanal' ? 'Esta semana' : 'Este mês'}
            </button>
            <button
              type="button"
              onClick={() =>
                setDataRef(addDays(dataRef, visao === 'semanal' ? 7 : 30))
              }
              className="p-2 rounded-lg hover:bg-stone-100 text-stone-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <input
            type="date"
            value={dataRef}
            onChange={(e) => e.target.value && setDataRef(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 shadow-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'todos', label: 'Todas' },
              { key: 'aula', label: 'Aula' },
              { key: 'day_use', label: 'Day Use' },
              { key: 'locacao', label: 'Locação' },
              { key: 'outros', label: 'Outros' },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFiltroTipo(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                filtroTipo === f.key
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900'
              }`}
            >
              {f.label}
            </button>
          ))}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Aluno, quadra ou #001..."
              className="pl-8 pr-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs text-stone-900 placeholder-stone-400"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-amber-600 animate-spin" />
        </div>
      ) : visao === 'semanal' ? (
        /* VISÃO SEMANAL — SÓ NÚMERO DE PESSOAS */
        <div className="rounded-2xl bg-white border border-stone-200 shadow-sm overflow-x-auto">
          <table className="w-full border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50">
                <th className="sticky left-0 z-10 bg-stone-50 px-3 py-3 text-left text-xs font-bold text-stone-600 w-20">
                  Hora
                </th>
                {diasSemana.map((dia) => {
                  const isHoje = dia === hoje;
                  const dObj = new Date(`${dia}T12:00:00`);
                  return (
                    <th
                      key={dia}
                      className={`px-2 py-3 text-center min-w-[100px] ${
                        isHoje ? 'bg-amber-50 border-b-2 border-amber-400' : ''
                      }`}
                    >
                      <div className="text-[11px] uppercase text-stone-500">
                        {dObj.toLocaleDateString('pt-BR', { weekday: 'short' })}
                      </div>
                      <div
                        className={`text-sm font-bold ${
                          isHoje ? 'text-amber-700' : 'text-stone-900'
                        }`}
                      >
                        {dObj.toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {slots30min.map((hora) => (
                <tr key={hora} className="border-b border-stone-100">
                  <td className="sticky left-0 z-10 bg-white px-3 py-2 text-xs font-semibold text-stone-500 border-r border-stone-200">
                    {hora}
                  </td>
                  {diasSemana.map((dia) => {
                    const itens = compromissosFiltrados.filter(
                      (c) => c.data === dia && c.horario_inicio === hora
                    );
                    const total = itens.length;
                    return (
                      <td key={dia} className="p-1">
                        {total === 0 ? (
                          <button
                            type="button"
                            onClick={() => abrirCriar(dia, hora)}
                            className="w-full h-11 rounded-xl border border-dashed border-stone-200 hover:border-amber-400 hover:bg-amber-50/40 text-xs text-stone-400 hover:text-amber-700 cursor-pointer"
                          >
                            +
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setSlotDetalhe({ data: dia, hora, itens })
                            }
                            className={`w-full h-11 rounded-xl border font-extrabold text-lg transition cursor-pointer flex items-center justify-center ${getHeatmapClass(
                              total
                            )}`}
                          >
                            {total}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* VISÃO MENSAL — SÓ NÚMERO DE PESSOAS */
        <div className="rounded-2xl bg-white border border-stone-200 shadow-sm p-4">
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-bold text-stone-500">
            {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {diasMes.map((cell) => {
              const isHoje = cell.iso === hoje;
              const doDia = compromissosFiltrados.filter(
                (c) => c.data === cell.iso
              );
              const totalDia = doDia.length;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    setDataRef(cell.iso);
                    mudarVisao('semanal');
                  }}
                  className={`min-h-[88px] p-2.5 rounded-xl border text-left flex flex-col justify-between transition cursor-pointer ${
                    isHoje
                      ? 'bg-amber-50 border-amber-400'
                      : totalDia > 0
                      ? getHeatmapClass(totalDia)
                      : cell.mesAtual
                      ? 'bg-white border-stone-200 hover:border-stone-400'
                      : 'bg-stone-50 border-stone-100 opacity-50'
                  }`}
                >
                  <span
                    className={`text-xs font-bold ${
                      isHoje ? 'text-amber-700' : 'text-stone-700'
                    }`}
                  >
                    {cell.dia}
                  </span>

                  {totalDia > 0 && (
                    <div className="text-2xl font-extrabold text-stone-900 self-center">
                      {totalDia}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Detalhe do Horário (Lista de Pessoas) */}
      {slotDetalhe && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-stone-200 shadow-xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  {new Date(`${slotDetalhe.data}T12:00:00`).toLocaleDateString(
                    'pt-BR'
                  )}{' '}
                  · {slotDetalhe.hora}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Total: <strong>{slotDetalhe.itens.length}</strong> pessoas (Aulas:{' '}
                  {slotDetalhe.itens.filter((i) => i.tipo === 'aula').length} · Day
                  Use: {slotDetalhe.itens.filter((i) => i.tipo === 'day_use').length}{' '}
                  · Outros:{' '}
                  {
                    slotDetalhe.itens.filter(
                      (i) => i.tipo === 'locacao' || i.tipo === 'outros'
                    ).length
                  }
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSlotDetalhe(null)}
                className="text-stone-400 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {slotDetalhe.itens.map((c) => {
                const cfg = TIPO_CONFIG[c.tipo];
                const origem = c.alunos?.origem_principal || 'avulso';
                const origCfg = ORIGEM_BADGE[origem] || ORIGEM_BADGE.avulso;
                const nome =
                  c.alunos?.nome ||
                  c.turmas?.nome ||
                  c.outros_label ||
                  cfg.label;

                return (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-stone-900">
                          {nome}
                        </span>
                        <span className="text-xs font-bold text-amber-700">
                          {formatNumero(c.numero)}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {cfg.label} · {c.quadras?.nome || 'Quadra'}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${origCfg.cls}`}
                    >
                      {origCfg.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => navigate('/arena/agenda')}
                className="py-2.5 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-stone-800 font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Grade de Quadras
              </button>
              <button
                type="button"
                onClick={() => navigate('/arena')}
                className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Hoje na Arena
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Criar */}
      {criarOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                Novo Compromisso ({novoHora})
              </h3>
              <button
                type="button"
                onClick={() => setCriarOpen(false)}
                className="text-stone-400 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {novoErro && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{novoErro}</span>
              </div>
            )}

            <div>
              <label className="block text-xs text-stone-600 mb-1">Quadra</label>
              <select
                value={novoQuadraId}
                onChange={(e) => setNovoQuadraId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
              >
                {quadras.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(TIPO_CONFIG) as CompromissoCal['tipo'][]).map((k) => {
                const cfg = TIPO_CONFIG[k];
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setNovoTipo(k)}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-bold cursor-pointer ${
                      novoTipo === k
                        ? `${cfg.bg} ${cfg.border} ${cfg.text} ring-2 ring-amber-400`
                        : 'bg-white border-stone-200 text-stone-700'
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>

            {novoTipo === 'outros' && (
              <input
                type="text"
                value={novoOutros}
                onChange={(e) => setNovoOutros(e.target.value)}
                placeholder="Nome do compromisso (ex: Torneio, Chuva)..."
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
              />
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCriarOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm text-stone-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSalvarNovo}
                disabled={salvando}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
              >
                {salvando ? 'Salvando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
