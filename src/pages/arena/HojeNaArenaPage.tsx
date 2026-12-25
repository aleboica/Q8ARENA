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
  CheckCircle2,
  Clock,
  XCircle,
  Grid,
  X,
} from 'lucide-react';

interface CompromissoDia {
  id: string;
  quadra_id: string;
  tipo: 'aula' | 'day_use' | 'locacao' | 'outros';
  outros_label: string | null;
  origem: string | null;
  data: string;
  horario_inicio: string;
  horario_fim: string;
  numero: number;
  presenca_status: 'aguardando' | 'presente' | 'falta' | null;
  quadras?: { nome: string } | null;
  alunos?: { nome: string } | null;
  professores?: { nome: string } | null;
  turmas?: { nome: string } | null;
}

interface QuadraItem {
  id: string;
  nome: string;
}

const TIPO_CORES: Record<
  CompromissoDia['tipo'],
  { label: string; badge: string; box: string }
> = {
  aula: {
    label: 'Aula',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    box: 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-400',
  },
  day_use: {
    label: 'Day Use',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    box: 'bg-sky-50/70 border-sky-200 hover:border-sky-400',
  },
  locacao: {
    label: 'Locação',
    badge: 'bg-amber-50 text-amber-900 border-amber-200',
    box: 'bg-amber-50/70 border-amber-200 hover:border-amber-400',
  },
  outros: {
    label: 'Outros',
    badge: 'bg-purple-50 text-purple-800 border-purple-200',
    box: 'bg-purple-50/70 border-purple-200 hover:border-purple-400',
  },
};

function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatNumero(n: number) {
  return `#${String(n).padStart(3, '0')}`;
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function HojeNaArenaPage() {
  const { arena, loading: arenaLoading } = useArena();
  const navigate = useNavigate();
  const hoje = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [dataSel, setDataSel] = useState(hoje);
  const [lista, setLista] = useState<CompromissoDia[]>([]);
  const [quadras, setQuadras] = useState<QuadraItem[]>([]);
  const [intervaloMin, setIntervaloMin] = useState(60);
  const [abreHora, setAbreHora] = useState('06:00');
  const [fechaHora, setFechaHora] = useState('23:00');
  const [loading, setLoading] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState<'todos' | CompromissoDia['tipo']>('todos');
  const [busca, setBusca] = useState('');

  const [detalheSlot, setDetalheSlot] = useState<{
    hora: string;
    quadraNome: string;
    itens: CompromissoDia[];
  } | null>(null);

  const loadDia = useCallback(async () => {
    if (!arena) {
      if (!arenaLoading) setLoading(false);
      return;
    }
    try {
      const [agRes, qRes, setRes] = await Promise.all([
        neon
          .from('agendamentos_quadra')
          .select(
            'id, quadra_id, tipo, outros_label, origem, data, horario_inicio, horario_fim, numero, presenca_status, quadras(nome), alunos(nome), professores(nome), turmas(nome)'
          )
          .eq('arena_id', arena.id)
          .eq('data', dataSel)
          .neq('status', 'cancelado')
          .order('horario_inicio', { ascending: true }),
        neon
          .from('quadras')
          .select('id, nome')
          .eq('arena_id', arena.id)
          .eq('ativa', true)
          .order('ordem', { ascending: true }),
        neon
          .from('arena_settings')
          .select('slot_interval_minutes, horarios_funcionamento')
          .eq('arena_id', arena.id)
          .limit(1)
          .single(),
      ]);

      setLista((agRes.data ?? []) as unknown as CompromissoDia[]);
      setQuadras((qRes.data ?? []) as QuadraItem[]);

      if (setRes.data) {
        if (setRes.data.slot_interval_minutes) {
          setIntervaloMin(setRes.data.slot_interval_minutes);
        }
        const dow = String(new Date(`${dataSel}T12:00:00`).getDay());
        const hDia = setRes.data.horarios_funcionamento?.[dow];
        if (hDia?.abre && hDia?.fecha) {
          setAbreHora(hDia.abre);
          setFechaHora(hDia.fecha);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [arena, arenaLoading, dataSel]);

  useEffect(() => {
    loadDia();
  }, [loadDia]);

  async function marcarPresenca(
    id: string,
    status: 'presente' | 'aguardando' | 'falta'
  ) {
    setLista((prev) =>
      prev.map((item) => (item.id === id ? { ...item, presenca_status: status } : item))
    );
    setDetalheSlot((prev) =>
      prev
        ? {
            ...prev,
            itens: prev.itens.map((i) =>
              i.id === id ? { ...i, presenca_status: status } : i
            ),
          }
        : null
    );
    await neon
      .from('agendamentos_quadra')
      .update({ presenca_status: status })
      .eq('id', id);
  }

  const timeSlots = useMemo(() => {
    const start = toMinutes(abreHora);
    const end = toMinutes(fechaHora);
    const step = Math.max(10, intervaloMin);
    const list: string[] = [];
    for (let t = start; t < end; t += step) {
      const h = Math.floor(t / 60);
      const m = t % 60;
      list.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
    return list;
  }, [abreHora, fechaHora, intervaloMin]);

  const horaAtual = `${String(new Date().getHours()).padStart(2, '0')}:00`;
  const aulasHoje = lista.filter((l) => l.tipo === 'aula').length;
  const quadrasOcupadasAgora = new Set(
    lista.filter((l) => l.horario_inicio === horaAtual).map((l) => l.quadra_id)
  ).size;
  const quadrasLivresAgora = Math.max(0, quadras.length - quadrasOcupadasAgora);

  const listaFiltrada = useMemo(() => {
    return lista.filter((item) => {
      const matchTipo = filtroTipo === 'todos' || item.tipo === filtroTipo;
      if (!matchTipo) return false;
      if (!busca.trim()) return true;
      const q = busca.trim().toLowerCase();
      const nome =
        item.alunos?.nome ||
        item.turmas?.nome ||
        item.outros_label ||
        TIPO_CORES[item.tipo].label;
      return (
        nome.toLowerCase().includes(q) ||
        formatNumero(item.numero).toLowerCase().includes(q)
      );
    });
  }, [lista, filtroTipo, busca]);

  const dataFormatada = new Date(`${dataSel}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <Layout>
      {/* Topo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-stone-200 shadow-sm p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                Hoje na Arena
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 capitalize mt-1">
                {dataSel === hoje ? `Hoje, ${dataFormatada}` : dataFormatada}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDataSel(addDays(dataSel, -1))}
                className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-amber-400 text-stone-700 cursor-pointer"
                aria-label="Dia anterior"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              {dataSel !== hoje && (
                <button
                  type="button"
                  onClick={() => setDataSel(hoje)}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                >
                  Voltar para Hoje
                </button>
              )}
              <button
                type="button"
                onClick={() => setDataSel(addDays(dataSel, 1))}
                className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-amber-400 text-stone-700 cursor-pointer"
                aria-label="Próximo dia"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
              <span className="text-xs text-stone-500">Aulas hoje</span>
              <div className="text-2xl font-bold text-emerald-700 mt-0.5">
                {aulasHoje}
              </div>
            </div>
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
              <span className="text-xs text-stone-500">Compromissos</span>
              <div className="text-2xl font-bold text-stone-900 mt-0.5">
                {lista.length}
              </div>
            </div>
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
              <span className="text-xs text-stone-500">Ocupadas agora</span>
              <div className="text-2xl font-bold text-amber-600 mt-0.5">
                {quadrasOcupadasAgora}
              </div>
            </div>
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
              <span className="text-xs text-stone-500">Livres agora</span>
              <div className="text-2xl font-bold text-sky-700 mt-0.5">
                {quadrasLivresAgora}
              </div>
            </div>
          </div>
        </div>

        {/* Status das Quadras (alto contraste no tema claro) */}
        <div className="rounded-2xl bg-white border border-stone-200 shadow-sm p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Status das Quadras
            </span>
            <Grid className="w-5 h-5 text-amber-600" />
          </div>
          <div className="my-4 border-2 border-dashed border-emerald-300 bg-emerald-50/50 rounded-xl p-4 text-center">
            <p className="text-base font-bold text-stone-900">
              {quadras.length} quadras ativas
            </p>
            <p className="text-xs text-stone-600 mt-1">
              {quadrasOcupadasAgora} em jogo agora · {quadrasLivresAgora} disponíveis
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/arena/agenda')}
            className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm transition cursor-pointer"
          >
            Abrir Grade de Quadras
          </button>
        </div>
      </div>

      {/* Filtros e Busca */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'todos', label: 'Todos' },
              { key: 'aula', label: 'Aulas' },
              { key: 'day_use', label: 'Day Use' },
              { key: 'locacao', label: 'Locações' },
              { key: 'outros', label: 'Outros' },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFiltroTipo(f.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                filtroTipo === f.key
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aluno ou #001..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-900 placeholder-stone-400"
          />
        </div>
      </div>

      {/* Time Table Detalhado do Dia */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-amber-600 animate-spin" />
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-stone-200 shadow-sm overflow-x-auto">
          <table className="w-full border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50">
                <th className="sticky left-0 z-10 bg-stone-50 px-4 py-3 text-left text-xs font-bold text-stone-600 w-24">
                  Horário
                </th>
                {quadras.map((q) => (
                  <th
                    key={q.id}
                    className="px-3 py-3 text-left text-xs font-bold text-stone-800 min-w-[210px]"
                  >
                    {q.nome}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((hora) => (
                <tr key={hora} className="border-b border-stone-100">
                  <td className="sticky left-0 z-10 bg-white px-4 py-3 text-sm font-bold text-amber-700 border-r border-stone-200">
                    {hora}
                  </td>
                  {quadras.map((q) => {
                    const itens = listaFiltrada.filter(
                      (i) => i.quadra_id === q.id && i.horario_inicio === hora
                    );

                    if (itens.length === 0) {
                      return (
                        <td key={q.id} className="p-2">
                          <button
                            type="button"
                            onClick={() => navigate('/arena/agenda')}
                            className="w-full py-2.5 px-3 rounded-xl border border-dashed border-stone-200 hover:border-amber-400 text-xs text-stone-400 hover:text-amber-700 text-left cursor-pointer transition"
                          >
                            Livre
                          </button>
                        </td>
                      );
                    }

                    const primeiro = itens[0];
                    const cfg = TIPO_CORES[primeiro.tipo];
                    const tp = itens.filter((x) => x.origem === 'totalpass').length;
                    const gp = itens.filter((x) => x.origem === 'wellhub').length;
                    const av = itens.filter((x) => x.origem === 'avulso').length;
                    const men = itens.filter(
                      (x) => !x.origem || x.origem === 'mensalista'
                    ).length;
                    const cort = itens.filter((x) => x.origem === 'cortesia').length;

                    return (
                      <td key={q.id} className="p-2">
                        <button
                          type="button"
                          onClick={() =>
                            setDetalheSlot({ hora, quadraNome: q.nome, itens })
                          }
                          className={`w-full p-2.5 rounded-xl border text-left transition cursor-pointer space-y-1 ${cfg.box}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.badge}`}
                            >
                              {primeiro.tipo === 'outros' && primeiro.outros_label
                                ? primeiro.outros_label
                                : cfg.label}
                            </span>
                            <span className="text-[11px] font-bold text-amber-700">
                              {formatNumero(primeiro.numero)}
                            </span>
                          </div>

                          <p className="text-xs font-bold text-stone-900 truncate">
                            {primeiro.professores?.nome
                              ? `Prof. ${primeiro.professores.nome}`
                              : primeiro.alunos?.nome ||
                                primeiro.turmas?.nome ||
                                `${itens.length} pessoa(s)`}
                          </p>

                          <div className="text-[10px] font-semibold text-stone-600">
                            {tp} TP · {gp} GP · {av} AV · {men} MEN · {cort} CORT
                          </div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Detalhe do Bloco */}
      {detalheSlot && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-stone-200 shadow-xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  {detalheSlot.quadraNome} · {detalheSlot.hora}
                </h3>
                <p className="text-xs text-stone-500">
                  {detalheSlot.itens.length} compromisso(s) neste horário
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetalheSlot(null)}
                className="text-stone-400 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {detalheSlot.itens.map((item) => {
                const presenca = item.presenca_status || 'aguardando';
                const nome =
                  item.alunos?.nome ||
                  item.turmas?.nome ||
                  item.outros_label ||
                  TIPO_CORES[item.tipo].label;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-sm text-stone-900">
                          {nome}
                        </span>
                        <span className="ml-2 text-xs font-bold text-amber-700">
                          {formatNumero(item.numero)}
                        </span>
                        <p className="text-xs text-stone-500">
                          {TIPO_CORES[item.tipo].label} · Origem:{' '}
                          {(item.origem || 'mensalista').toUpperCase()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => marcarPresenca(item.id, 'presente')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          presenca === 'presente'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white border border-stone-200 text-stone-600'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Presente
                      </button>
                      <button
                        type="button"
                        onClick={() => marcarPresenca(item.id, 'aguardando')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          presenca === 'aguardando'
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-white border border-stone-200 text-stone-600'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        Aguardando
                      </button>
                      <button
                        type="button"
                        onClick={() => marcarPresenca(item.id, 'falta')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          presenca === 'falta'
                            ? 'bg-red-600 text-white'
                            : 'bg-white border border-stone-200 text-stone-600'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Falta
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
