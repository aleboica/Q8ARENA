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
} from 'lucide-react';

interface CompromissoDia {
  id: string;
  quadra_id: string;
  tipo: 'aula' | 'day_use' | 'locacao' | 'outros';
  outros_label: string | null;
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

const TIPO_CORES: Record<
  CompromissoDia['tipo'],
  { label: string; badge: string; border: string }
> = {
  aula: {
    label: 'Aula',
    badge: 'bg-emerald-500/20 text-emerald-800 border-emerald-400/50',
    border: 'border-l-emerald-400',
  },
  day_use: {
    label: 'Day Use',
    badge: 'bg-sky-500/20 text-sky-800 border-sky-400/50',
    border: 'border-l-sky-400',
  },
  locacao: {
    label: 'Locação',
    badge: 'bg-amber-500/20 text-amber-700 border-amber-400/50',
    border: 'border-l-amber-400',
  },
  outros: {
    label: 'Outros',
    badge: 'bg-purple-500/20 text-purple-800 border-purple-400/50',
    border: 'border-l-purple-400',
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

export function HojeNaArenaPage() {
  const { arena, loading: arenaLoading } = useArena();
  const navigate = useNavigate();
  const hoje = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [dataSel, setDataSel] = useState(hoje);
  const [lista, setLista] = useState<CompromissoDia[]>([]);
  const [totalQuadras, setTotalQuadras] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState<'todos' | CompromissoDia['tipo']>('todos');
  const [busca, setBusca] = useState('');

  const loadDia = useCallback(async () => {
    if (!arena) {
      if (!arenaLoading) setLoading(false);
      return;
    }
    try {
      const [agRes, qRes] = await Promise.all([
        neon
          .from('agendamentos_quadra')
          .select(
            'id, quadra_id, tipo, outros_label, data, horario_inicio, horario_fim, numero, presenca_status, quadras(nome), alunos(nome), professores(nome), turmas(nome)'
          )
          .eq('arena_id', arena.id)
          .eq('data', dataSel)
          .neq('status', 'cancelado')
          .order('horario_inicio', { ascending: true }),
        neon
          .from('quadras')
          .select('id')
          .eq('arena_id', arena.id)
          .eq('ativa', true),
      ]);

      setLista((agRes.data ?? []) as unknown as CompromissoDia[]);
      setTotalQuadras((qRes.data ?? []).length);
    } finally {
      setLoading(false);
    }
  }, [arena, arenaLoading, dataSel]);

  useEffect(() => {
    loadDia();
  }, [loadDia]);

  async function marcarPresenca(
    e: React.MouseEvent,
    id: string,
    status: 'presente' | 'aguardando' | 'falta'
  ) {
    e.stopPropagation();
    setLista((prev) =>
      prev.map((item) => (item.id === id ? { ...item, presenca_status: status } : item))
    );
    await neon
      .from('agendamentos_quadra')
      .update({ presenca_status: status })
      .eq('id', id);
  }

  const horaAtual = `${String(new Date().getHours()).padStart(2, '0')}:00`;
  const aulasHoje = lista.filter((l) => l.tipo === 'aula').length;
  const quadrasOcupadasAgora = new Set(
    lista.filter((l) => l.horario_inicio === horaAtual).map((l) => l.quadra_id)
  ).size;
  const quadrasLivresAgora = Math.max(0, totalQuadras - quadrasOcupadasAgora);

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
      {/* Topo: Data + Contadores */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-amber-500/25 p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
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
                className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-amber-400/50 text-stone-800 cursor-pointer"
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
                className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-amber-400/50 text-stone-800 cursor-pointer"
                aria-label="Próximo dia"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
              <span className="text-xs text-stone-500">Aulas hoje</span>
              <div className="text-2xl font-bold text-emerald-400 mt-0.5">
                {aulasHoje}
              </div>
            </div>
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
              <span className="text-xs text-stone-500">Compromissos</span>
              <div className="text-2xl font-bold text-stone-900 mt-0.5">{lista.length}</div>
            </div>
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
              <span className="text-xs text-stone-500">Ocupadas agora</span>
              <div className="text-2xl font-bold text-amber-400 mt-0.5">
                {quadrasOcupadasAgora}
              </div>
            </div>
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
              <span className="text-xs text-stone-500">Livres agora</span>
              <div className="text-2xl font-bold text-sky-400 mt-0.5">
                {quadrasLivresAgora}
              </div>
            </div>
          </div>
        </div>

        {/* Cartão visual de quadra */}
        <div className="rounded-2xl bg-gradient-to-br from-emerald-950/80 via-slate-900 to-slate-950 border border-emerald-500/30 p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Status das Quadras
            </span>
            <Grid className="w-5 h-5 text-amber-400" />
          </div>
          <div className="my-4 border-2 border-dashed border-emerald-500/40 rounded-xl p-4 text-center">
            <p className="text-sm font-semibold text-stone-900">
              {totalQuadras} quadras ativas
            </p>
            <p className="text-xs text-stone-500 mt-1">
              {quadrasOcupadasAgora} em jogo agora · {quadrasLivresAgora} disponíveis
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/arena/agenda')}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-sm transition cursor-pointer"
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
                  : 'bg-white border border-stone-200 text-stone-700 hover:text-stone-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aluno ou #001..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-900 placeholder-stone-400"
          />
        </div>
      </div>

      {/* Lista do dia */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
        </div>
      ) : listaFiltrada.length === 0 ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-10 text-center text-stone-500">
          Nenhum compromisso encontrado para este filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {listaFiltrada.map((item) => {
            const cfg = TIPO_CORES[item.tipo];
            const nomePrincipal =
              item.alunos?.nome ||
              item.turmas?.nome ||
              (item.tipo === 'outros' && item.outros_label
                ? item.outros_label
                : cfg.label);
            const presenca = item.presenca_status || 'aguardando';

            return (
              <div
                key={item.id}
                onClick={() => navigate('/arena/agenda')}
                className={`rounded-2xl bg-white border border-stone-200 border-l-4 ${cfg.border} hover:border-amber-400/50 p-4 sm:p-5 transition cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                  <div className="text-lg sm:text-xl font-bold text-amber-400 shrink-0">
                    {item.horario_inicio}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base sm:text-lg font-bold text-stone-900">
                        {nomePrincipal}
                      </span>
                      <span className="text-xs font-bold text-amber-700 bg-amber-500/10 px-2 py-0.5 rounded-md">
                        {formatNumero(item.numero)}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.badge}`}
                      >
                        {item.tipo === 'outros' && item.outros_label
                          ? item.outros_label
                          : cfg.label}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-500 mt-1">
                      {item.quadras?.nome || 'Quadra'}
                      {item.professores?.nome ? ` · Prof. ${item.professores.nome}` : ''}
                    </p>
                  </div>
                </div>

                {/* Botões de presença 1-clique */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => marcarPresenca(e, item.id, 'presente')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      presenca === 'presente'
                        ? 'bg-emerald-500 text-stone-950'
                        : 'bg-stone-50 border border-stone-200 text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Presente
                  </button>
                  <button
                    type="button"
                    onClick={(e) => marcarPresenca(e, item.id, 'aguardando')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      presenca === 'aguardando'
                        ? 'bg-amber-400 text-stone-950'
                        : 'bg-stone-50 border border-stone-200 text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Aguardando
                  </button>
                  <button
                    type="button"
                    onClick={(e) => marcarPresenca(e, item.id, 'falta')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      presenca === 'falta'
                        ? 'bg-red-500 text-stone-900'
                        : 'bg-stone-50 border border-stone-200 text-stone-500 hover:text-stone-900'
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
      )}
    </Layout>
  );
}
