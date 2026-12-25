import { useCallback, useEffect, useMemo, useState } from 'react';
import { Layout } from '@/components/Layout';
import { useArena } from '@/hooks/useArena';
import { neon } from '@/lib/neon';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Search,
  Loader2,
  X,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  Pencil,
} from 'lucide-react';

interface Quadra {
  id: string;
  nome: string;
  modalidades: string[] | null;
  tipo_cobertura: string | null;
  observacao: string | null;
  ordem: number | null;
  ativa: boolean;
}

interface Agendamento {
  id: string;
  quadra_id: string;
  tipo: 'aula' | 'day_use' | 'locacao' | 'outros';
  outros_label: string | null;
  data: string;
  horario_inicio: string;
  horario_fim: string;
  numero: number;
  status: string;
}

interface TipoOutro {
  id: string;
  nome: string;
}

const HORARIOS = Array.from({ length: 18 }, (_, i) => {
  const h = i + 6;
  return `${String(h).padStart(2, '0')}:00`;
});

const MODALIDADES_OPTS = [
  { id: 'beach_tennis', label: 'Beach Tennis' },
  { id: 'tenis_saibro', label: 'Tênis Saibro' },
  { id: 'padel', label: 'Padel' },
  { id: 'poliesportiva', label: 'Poliesportiva' },
  { id: 'outros', label: 'Outros' },
];

const COBERTURAS_OPTS = ['Areia', 'Descoberta', 'Coberta'];

const TIPO_CONFIG: Record<
  Agendamento['tipo'],
  { label: string; bg: string; border: string; text: string; badge: string }
> = {
  aula: {
    label: 'Aula',
    bg: 'bg-emerald-500/20 hover:bg-emerald-500/30',
    border: 'border-emerald-400/60',
    text: 'text-emerald-900',
    badge: 'bg-emerald-500',
  },
  day_use: {
    label: 'Day Use',
    bg: 'bg-sky-500/20 hover:bg-sky-500/30',
    border: 'border-sky-400/60',
    text: 'text-sky-900',
    badge: 'bg-sky-500',
  },
  locacao: {
    label: 'Locação',
    bg: 'bg-amber-500/20 hover:bg-amber-500/30',
    border: 'border-amber-400/60',
    text: 'text-amber-900',
    badge: 'bg-amber-400',
  },
  outros: {
    label: 'Outros',
    bg: 'bg-purple-500/20 hover:bg-purple-500/30',
    border: 'border-purple-400/60',
    text: 'text-purple-900',
    badge: 'bg-purple-500',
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

export function AgendaPage() {
  const { arena, loading: arenaLoading } = useArena();
  const hoje = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [dataSelecionada, setDataSelecionada] = useState(hoje);

  const [quadras, setQuadras] = useState<Quadra[]>([]);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [tiposOutros, setTiposOutros] = useState<TipoOutro[]>([]);
  const [loading, setLoading] = useState(true);

  // Quadra selecionada para abrir os horários do dia
  const [quadraAbertaId, setQuadraAbertaId] = useState<string | null>(null);
  const [buscaNumero, setBuscaNumero] = useState('');

  // Painel lateral & busca por número
  const [destaqueId, setDestaqueId] = useState<string | null>(null);

  // Modal Configurar Quadras
  const [configOpen, setConfigOpen] = useState(false);
  const [quadraFormOpen, setQuadraFormOpen] = useState(false);
  const [editQuadraId, setEditQuadraId] = useState<string | null>(null);
  const [qNome, setQNome] = useState('');
  const [qModalidade, setQModalidade] = useState('beach_tennis');
  const [qCobertura, setQCobertura] = useState('Areia');
  const [qObservacao, setQObservacao] = useState('');
  const [qAtiva, setQAtiva] = useState(true);
  const [qErro, setQErro] = useState<string | null>(null);
  const [qSucesso, setQSucesso] = useState<string | null>(null);
  const [salvandoQuadra, setSalvandoQuadra] = useState(false);

  // Modal de criação / edição de compromisso
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Agendamento | null>(null);
  const [formQuadraId, setFormQuadraId] = useState('');
  const [formHorario, setFormHorario] = useState('07:00');
  const [formTipo, setFormTipo] = useState<Agendamento['tipo']>('aula');
  const [formOrigem, setFormOrigem] = useState('mensalista');
  const [formOutrosLabel, setFormOutrosLabel] = useState('');
  const [formOverride, setFormOverride] = useState(false);
  const [origensAtivas, setOrigensAtivas] = useState<Array<{ codigo: string; nome: string; sigla: string | null }>>([]);
  const [limitesMes, setLimitesMes] = useState<Array<{ origem_codigo: string; categoria: string; limite_mensal: number; permitir_override: boolean }>>([]);
  const [usoMesAtual, setUsoMesAtual] = useState<Record<string, number>>({});
  const [formErro, setFormErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const loadData = useCallback(async () => {
    if (!arena) {
      if (!arenaLoading) setLoading(false);
      return;
    }
    try {
      const { data: qData } = await neon
        .from('quadras')
        .select('id, nome, modalidades, tipo_cobertura, observacao, ordem, ativa')
        .eq('arena_id', arena.id)
        .order('ordem', { ascending: true })
        .order('created_at', { ascending: true });

      let listaQuadras = (qData ?? []) as Quadra[];
      if (listaQuadras.length === 0) {
        const iniciais = [
          { nome: 'Quadra 1', tipo_cobertura: 'Areia' },
          { nome: 'Quadra 2', tipo_cobertura: 'Areia' },
          { nome: 'Quadra Central', tipo_cobertura: 'Descoberta' },
          { nome: 'Quadra Coberta', tipo_cobertura: 'Coberta' },
        ];
        const { data: seeded } = await neon
          .from('quadras')
          .insert(
            iniciais.map((item, idx) => ({
              arena_id: arena.id,
              nome: item.nome,
              modalidades: ['beach_tennis'],
              tipo_cobertura: item.tipo_cobertura,
              ordem: idx,
              ativa: true,
            }))
          )
          .select('id, nome, modalidades, tipo_cobertura, observacao, ordem, ativa');
        listaQuadras = (seeded ?? []) as Quadra[];
      }
      setQuadras(listaQuadras);

      const inicioMes = `${dataSelecionada.slice(0, 7)}-01`;
      const [agRes, outRes, origRes, limRes, mesRes] = await Promise.all([
        neon
          .from('agendamentos_quadra')
          .select(
            'id, quadra_id, tipo, outros_label, data, horario_inicio, horario_fim, numero, status'
          )
          .eq('arena_id', arena.id)
          .eq('data', dataSelecionada)
          .neq('status', 'cancelado')
          .order('numero', { ascending: true }),
        neon
          .from('tipos_outros')
          .select('id, nome')
          .eq('arena_id', arena.id)
          .order('nome', { ascending: true }),
        neon
          .from('booking_origins')
          .select('codigo, nome, sigla')
          .eq('arena_id', arena.id)
          .eq('ativo', true),
        neon
          .from('monthly_origin_limits')
          .select('origem_codigo, categoria, limite_mensal, permitir_override')
          .eq('arena_id', arena.id),
        neon
          .from('agendamentos_quadra')
          .select('origem, tipo')
          .eq('arena_id', arena.id)
          .gte('data', inicioMes)
          .neq('status', 'cancelado'),
      ]);

      setAgendamentos((agRes.data ?? []) as Agendamento[]);
      setTiposOutros((outRes.data ?? []) as TipoOutro[]);
      setOrigensAtivas((origRes.data ?? []) as Array<{ codigo: string; nome: string; sigla: string | null }>);
      setLimitesMes((limRes.data ?? []) as Array<{ origem_codigo: string; categoria: string; limite_mensal: number; permitir_override: boolean }>);
      const contagem: Record<string, number> = {};
      for (const row of (mesRes.data ?? []) as Array<{ origem: string | null; tipo: string }>) {
        const k = `${row.origem || 'mensalista'}:${row.tipo}`;
        contagem[k] = (contagem[k] || 0) + 1;
      }
      setUsoMesAtual(contagem);
    } finally {
      setLoading(false);
    }
  }, [arena, arenaLoading, dataSelecionada]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function abrirNovaQuadraForm() {
    setEditQuadraId(null);
    setQNome('');
    setQModalidade('beach_tennis');
    setQCobertura('Areia');
    setQObservacao('');
    setQAtiva(true);
    setQErro(null);
    setQuadraFormOpen(true);
  }

  function abrirEditarQuadraForm(q: Quadra) {
    setEditQuadraId(q.id);
    setQNome(q.nome);
    setQModalidade(q.modalidades?.[0] || 'beach_tennis');
    setQCobertura(q.tipo_cobertura || 'Areia');
    setQObservacao(q.observacao || '');
    setQAtiva(q.ativa);
    setQErro(null);
    setQuadraFormOpen(true);
  }

  async function handleSalvarQuadra() {
    if (!arena) return;
    if (!qNome.trim()) {
      setQErro('O nome da quadra é obrigatório.');
      return;
    }
    setSalvandoQuadra(true);
    setQErro(null);
    try {
      const payload = {
        nome: qNome.trim(),
        modalidades: [qModalidade],
        tipo_cobertura: qCobertura,
        observacao: qObservacao.trim() || null,
        ativa: qAtiva,
      };
      if (editQuadraId) {
        const { error } = await neon
          .from('quadras')
          .update(payload)
          .eq('id', editQuadraId);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await neon.from('quadras').insert({
          ...payload,
          arena_id: arena.id,
          ordem: quadras.length,
        });
        if (error) throw new Error(error.message);
      }
      setQuadraFormOpen(false);
      setQNome('');
      setQObservacao('');
      setQSucesso('Quadra salva no Neon com sucesso!');
      await loadData();
      if (!editQuadraId) {
        abrirNovaQuadraForm();
      }
    } catch (err) {
      setQErro(err instanceof Error ? err.message : 'Erro ao salvar quadra.');
    } finally {
      setSalvandoQuadra(false);
    }
  }

  async function handleRemoverQuadra(q: Quadra) {
    if (!window.confirm(`Tem certeza que deseja remover "${q.nome}"?`)) return;
    await neon.from('quadras').delete().eq('id', q.id);
    await loadData();
  }

  async function handleMoverQuadra(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= quadras.length) return;
    const copy = [...quadras];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setQuadras(copy);
    await Promise.all(
      copy.map((q, i) => neon.from('quadras').update({ ordem: i }).eq('id', q.id))
    );
  }

  function abrirNovo(quadraId: string, horario: string) {
    setEditando(null);
    setFormQuadraId(quadraId);
    setFormHorario(horario);
    setFormTipo('aula');
    setFormOrigem('mensalista');
    setFormOverride(false);
    setFormOutrosLabel('');
    setFormErro(null);
    setModalOpen(true);
  }

  function abrirEdicao(ag: Agendamento) {
    setEditando(ag);
    setFormQuadraId(ag.quadra_id);
    setFormHorario(ag.horario_inicio);
    setFormTipo(ag.tipo);
    setFormOutrosLabel(ag.outros_label || '');
    setFormErro(null);
    setModalOpen(true);
  }

  async function handleSalvarCompromisso() {
    if (!arena) return;
    setFormErro(null);

    if (formTipo === 'outros' && !formOutrosLabel.trim()) {
      setFormErro('Digite o nome para o compromisso do tipo Outros.');
      return;
    }

    const conflito = agendamentos.find(
      (a) =>
        a.id !== editando?.id &&
        a.data === dataSelecionada &&
        a.quadra_id === formQuadraId &&
        a.horario_inicio === formHorario
    );
    if (conflito) {
      setFormErro(
        `Já existe o compromisso ${formatNumero(conflito.numero)} nesta quadra e horário!`
      );
      return;
    }

    const regraLimite = limitesMes.find(
      (l) => l.origem_codigo === formOrigem && l.categoria === formTipo
    );
    const usoAtual = usoMesAtual[`${formOrigem}:${formTipo}`] || 0;
    if (
      !editando &&
      regraLimite &&
      regraLimite.limite_mensal > 0 &&
      usoAtual >= regraLimite.limite_mensal &&
      !formOverride
    ) {
      setFormErro(
        regraLimite.permitir_override
          ? `Limite mensal atingido (${usoAtual}/${regraLimite.limite_mensal}). Marque "Autorizar exceção" para confirmar.`
          : `Limite mensal atingido (${usoAtual}/${regraLimite.limite_mensal}) e exceção não permitida para este vínculo.`
      );
      return;
    }

    setSalvando(true);
    try {
      const horaNum = parseInt(formHorario.slice(0, 2), 10);
      const horarioFim = `${String(horaNum + 1).padStart(2, '0')}:00`;

      if (formTipo === 'outros' && formOutrosLabel.trim()) {
        const existe = tiposOutros.some(
          (t) => t.nome.toLowerCase() === formOutrosLabel.trim().toLowerCase()
        );
        if (!existe) {
          await neon.from('tipos_outros').insert({
            arena_id: arena.id,
            nome: formOutrosLabel.trim(),
          });
        }
      }

      if (editando) {
        const { error } = await neon
          .from('agendamentos_quadra')
          .update({
            quadra_id: formQuadraId,
            horario_inicio: formHorario,
            horario_fim: horarioFim,
            tipo: formTipo,
            origem: formOrigem,
            outros_label: formTipo === 'outros' ? formOutrosLabel.trim() : null,
          })
          .eq('id', editando.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await neon.from('agendamentos_quadra').insert({
          arena_id: arena.id,
          quadra_id: formQuadraId,
          data: dataSelecionada,
          horario_inicio: formHorario,
          horario_fim: horarioFim,
          tipo: formTipo,
          origem: formOrigem,
          outros_label: formTipo === 'outros' ? formOutrosLabel.trim() : null,
          status: 'confirmado',
        });
        if (error) throw new Error(error.message);
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormErro(err instanceof Error ? err.message : 'Erro ao salvar compromisso.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluirCompromisso() {
    if (!editando) return;
    if (
      !window.confirm(
        `Excluir o compromisso ${formatNumero(editando.numero)}? O número não será reutilizado.`
      )
    ) {
      return;
    }
    await neon.from('agendamentos_quadra').delete().eq('id', editando.id);
    setModalOpen(false);
    await loadData();
  }

  const quadrasAtivas = useMemo(() => quadras.filter((q) => q.ativa), [quadras]);
  const horaAtual = `${String(new Date().getHours()).padStart(2, '0')}:00`;
  const dataPorExtenso = new Date(`${dataSelecionada}T12:00:00`).toLocaleDateString(
    'pt-BR',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );

  const agendamentosFiltrados = useMemo(() => {
    return agendamentos.filter((a) => {
      if (!buscaNumero.trim()) return true;
      return formatNumero(a.numero)
        .toLowerCase()
        .includes(buscaNumero.trim().toLowerCase());
    });
  }, [agendamentos, buscaNumero]);

  return (
    <Layout>
      {/* Topo: Data por extenso com alto contraste + Calendário + Configurar quadras */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Mapa da Arena
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 capitalize mt-0.5 drop-shadow-sm">
            {dataPorExtenso}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-stone-200 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setDataSelecionada(addDays(dataSelecionada, -1))}
              className="p-2 rounded-lg hover:bg-stone-100 text-stone-800 cursor-pointer"
              aria-label="Dia anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDataSelecionada(hoje)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                dataSelecionada === hoje
                  ? 'bg-amber-400 text-stone-950'
                  : 'text-stone-800 hover:bg-stone-100'
              }`}
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setDataSelecionada(addDays(dataSelecionada, 1))}
              className="p-2 rounded-lg hover:bg-stone-100 text-stone-800 cursor-pointer"
              aria-label="Próximo dia"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <input
            type="date"
            value={dataSelecionada}
            onChange={(e) => e.target.value && setDataSelecionada(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm text-stone-900"
          />
        </div>
      </div>

      {/* Legenda */}
      <div className="flex flex-wrap items-center gap-2.5 mb-5 text-xs">
        {(Object.keys(TIPO_CONFIG) as Agendamento['tipo'][]).map((k) => (
          <div
            key={k}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-stone-200"
          >
            <span className={`w-2.5 h-2.5 rounded-full ${TIPO_CONFIG[k].badge}`} />
            <span className="text-stone-800 font-medium">{TIPO_CONFIG[k].label}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
        </div>
      ) : (
        (() => {
          const totalHorasDia = Math.max(1, quadrasAtivas.length * HORARIOS.length);
          const horasOcupadasDia = agendamentos.length;
          const horasLivresDia = Math.max(0, totalHorasDia - horasOcupadasDia);
          const pctOcupacaoDia = Math.round((horasOcupadasDia / totalHorasDia) * 100);
          const pctLivreDia = 100 - pctOcupacaoDia;
          const quadraAberta = quadrasAtivas.find((q) => q.id === quadraAbertaId) || null;

          return (
            <div className="space-y-6">
              <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
                {/* Painel de Resumo do Dia (no topo no celular, à direita no desktop) */}
                <div className="order-first xl:order-last space-y-4">
                  <div className="rounded-2xl bg-white border border-amber-400/30 p-5 space-y-4">
                    <h2 className="text-base font-bold text-stone-900">Resumo do Dia</h2>

                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-semibold text-amber-700">
                          Ocupação
                        </span>
                        <span className="text-xs text-stone-700">
                          {horasOcupadasDia} horas ocupadas
                        </span>
                      </div>
                      <div className="text-3xl font-extrabold text-stone-900 mt-0.5">
                        {pctOcupacaoDia}%
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-stone-50 mt-2 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full transition-all"
                          style={{ width: `${pctOcupacaoDia}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-semibold text-emerald-400">
                          Livre
                        </span>
                        <span className="text-xs text-stone-700">
                          {horasLivresDia} horas livres
                        </span>
                      </div>
                      <div className="text-3xl font-extrabold text-emerald-400 mt-0.5">
                        {pctLivreDia}%
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-stone-50 mt-2 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${pctLivreDia}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Compromissos do dia */}
                  <div className="rounded-2xl bg-white border border-stone-200 p-4 flex flex-col">
                    <h3 className="text-sm font-bold text-stone-900 mb-3">
                      Compromissos do Dia
                    </h3>
                    <div className="relative mb-3">
                      <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={buscaNumero}
                        onChange={(e) => setBuscaNumero(e.target.value)}
                        placeholder="Buscar por #001..."
                        className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 placeholder-stone-400"
                      />
                    </div>

                    {agendamentosFiltrados.length === 0 ? (
                      <p className="text-xs text-stone-500 py-3 text-center">
                        Nenhum compromisso neste dia.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[320px] overflow-y-auto">
                        {agendamentosFiltrados.map((ag) => {
                          const qNome =
                            quadras.find((q) => q.id === ag.quadra_id)?.nome || 'Quadra';
                          const cfg = TIPO_CONFIG[ag.tipo];
                          const label =
                            ag.tipo === 'outros' && ag.outros_label
                              ? ag.outros_label
                              : cfg.label;
                          return (
                            <button
                              key={ag.id}
                              type="button"
                              onClick={() => {
                                setDestaqueId(ag.id);
                                setQuadraAbertaId(ag.quadra_id);
                              }}
                              className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                                destaqueId === ag.id
                                  ? 'bg-amber-500/10 border-amber-400'
                                  : 'bg-stone-50 border-stone-200 hover:border-stone-300'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-amber-400">
                                  {formatNumero(ag.numero)}
                                </span>
                                <span className="text-xs text-stone-500">
                                  {ag.horario_inicio}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-stone-900 mt-0.5">
                                {label} · {qNome}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Quadras lado a lado no formato de quadra */}
                <div className="xl:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {quadrasAtivas.map((q, idx) => {
                    const agsQuadra = agendamentos.filter((a) => a.quadra_id === q.id);
                    const ocupadasQ = agsQuadra.length;
                    const livresQ = Math.max(0, HORARIOS.length - ocupadasQ);
                    const pctOcupQ = Math.round((ocupadasQ / HORARIOS.length) * 100);
                    const pctLivreQ = 100 - pctOcupQ;
                    const ocupadaAgora =
                      dataSelecionada === hoje &&
                      agsQuadra.some((a) => a.horario_inicio === horaAtual);
                    const selecionada = quadraAbertaId === q.id;

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() =>
                          setQuadraAbertaId(selecionada ? null : q.id)
                        }
                        className={`text-left rounded-2xl p-4 border-2 transition cursor-pointer flex flex-col justify-between min-h-[220px] relative overflow-hidden ${
                          ocupadaAgora
                            ? 'bg-amber-50/50 border-amber-400 shadow-lg shadow-amber-500/10'
                            : 'bg-emerald-50/50 border-emerald-400/80 hover:border-emerald-300'
                        } ${selecionada ? 'ring-2 ring-white' : ''}`}
                      >
                        {/* Linhas internas da quadra e rede */}
                        <div className="absolute inset-3 border border-white/10 rounded-lg pointer-events-none" />
                        <div className="absolute inset-y-3 left-1/2 -translate-x-1/2 w-0.5 bg-amber-400/35 pointer-events-none" />

                        <div className="relative z-10 flex items-start justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-stone-50 px-2.5 py-0.5 rounded-full">
                            Quadra {idx + 1}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              ocupadaAgora
                                ? 'bg-amber-400 text-stone-950'
                                : 'bg-emerald-500 text-stone-950'
                            }`}
                          >
                            {ocupadaAgora ? 'Ocupada agora' : 'Livre agora'}
                          </span>
                        </div>

                        <div className="relative z-10 my-4 flex items-center gap-2.5">
                          <LayoutGrid className="w-6 h-6 text-amber-400 shrink-0" />
                          <h2 className="text-2xl font-extrabold text-stone-900 leading-tight">
                            {q.nome}
                          </h2>
                        </div>

                        <div className="relative z-10 bg-stone-50 rounded-xl p-3 border border-white/10 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-amber-700 font-semibold">
                              Ocupação {pctOcupQ}% · {ocupadasQ}h
                            </span>
                            <span className="text-emerald-800 font-semibold">
                              Livre {pctLivreQ}% · {livresQ}h
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                            <div
                              className="h-full bg-amber-400 rounded-full transition-all"
                              style={{ width: `${pctOcupQ}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-stone-500 text-center">
                            {selecionada
                              ? 'Horários abertos abaixo'
                              : 'Clique para abrir os horários do dia'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Horários da quadra selecionada */}
              {quadraAberta && (
                <div className="rounded-2xl bg-white border border-amber-400/40 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-stone-900">
                        Horários — {quadraAberta.nome}
                      </h3>
                      <p className="text-xs text-stone-500">
                        Clique em um horário livre para agendar ou em um bloco para editar
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuadraAbertaId(null)}
                      className="p-2 rounded-lg bg-stone-100 text-stone-700 hover:text-stone-900 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                    {HORARIOS.map((hora) => {
                      const ag = agendamentos.find(
                        (a) =>
                          a.quadra_id === quadraAberta.id &&
                          a.horario_inicio === hora
                      );
                      if (!ag) {
                        return (
                          <button
                            key={hora}
                            type="button"
                            onClick={() => abrirNovo(quadraAberta.id, hora)}
                            className="py-2.5 px-3 rounded-xl border border-dashed border-stone-300 hover:border-amber-400/60 hover:bg-stone-100 text-left transition cursor-pointer"
                          >
                            <div className="text-xs font-bold text-stone-800">
                              {hora}
                            </div>
                            <div className="text-[11px] text-stone-500">+ Livre</div>
                          </button>
                        );
                      }

                      const cfg = TIPO_CONFIG[ag.tipo];
                      const label =
                        ag.tipo === 'outros' && ag.outros_label
                          ? ag.outros_label
                          : cfg.label;
                      const destacado = destaqueId === ag.id;

                      return (
                        <button
                          key={hora}
                          type="button"
                          onClick={() => abrirEdicao(ag)}
                          className={`py-2.5 px-3 rounded-xl border text-left transition cursor-pointer ${
                            cfg.bg
                          } ${cfg.border} ${cfg.text} ${
                            destacado ? 'ring-2 ring-amber-400' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold">{hora}</span>
                            <span className="text-[10px] font-bold text-amber-700">
                              {formatNumero(ag.numero)}
                            </span>
                          </div>
                          <div className="text-xs font-semibold truncate">
                            {label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()
      )}

      {/* Modal Configurar Quadras */}
      {configOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white border border-stone-200 p-6 space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">Configurar Quadras</h3>
              <button
                type="button"
                onClick={() => {
                  setConfigOpen(false);
                  setQuadraFormOpen(false);
                }}
                className="text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Formulário inline para Adicionar / Editar Quadra */}
            {quadraFormOpen && (
              <div className="rounded-xl bg-stone-50 border border-amber-400/40 p-4 space-y-3">
                <h4 className="text-sm font-bold text-amber-700">
                  {editQuadraId ? 'Editar Quadra' : 'Nova Quadra'}
                </h4>

                {qErro && <p className="text-xs text-red-600 font-medium">{qErro}</p>}
                {qSucesso && (
                  <p className="text-xs text-emerald-700 font-medium">{qSucesso}</p>
                )}

                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Nome da quadra *
                  </label>
                  <input
                    type="text"
                    value={qNome}
                    onChange={(e) => setQNome(e.target.value)}
                    placeholder="Ex: Quadra Central"
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm text-stone-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-stone-500 mb-1">
                      Modalidade
                    </label>
                    <select
                      value={qModalidade}
                      onChange={(e) => setQModalidade(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm text-stone-900"
                    >
                      {MODALIDADES_OPTS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-stone-500 mb-1">
                      Tipo / Cobertura
                    </label>
                    <select
                      value={qCobertura}
                      onChange={(e) => setQCobertura(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm text-stone-900"
                    >
                      {COBERTURAS_OPTS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Observação (opcional)
                  </label>
                  <input
                    type="text"
                    value={qObservacao}
                    onChange={(e) => setQObservacao(e.target.value)}
                    placeholder="Ex: Iluminação LED, areia nova..."
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm text-stone-900"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qAtiva}
                    onChange={(e) => setQAtiva(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Quadra ativa no mapa
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setQuadraFormOpen(false)}
                    className="px-3.5 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSalvarQuadra}
                    disabled={salvandoQuadra}
                    className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    {salvandoQuadra ? 'Salvando...' : 'Salvar quadra'}
                  </button>
                </div>
              </div>
            )}

            {/* Lista de quadras */}
            <div className="space-y-2.5">
              {quadras.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-stone-900 truncate">
                        {q.nome}
                      </span>
                      {!q.ativa && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-100 text-stone-500">
                          Inativa
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 truncate">
                      {MODALIDADES_OPTS.find((m) => m.id === q.modalidades?.[0])
                        ?.label || 'Beach Tennis'}{' '}
                      · {q.tipo_cobertura || 'Areia'}
                      {q.observacao ? ` · ${q.observacao}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => abrirEditarQuadraForm(q)}
                      className="p-1.5 rounded-lg bg-white text-amber-700 hover:bg-stone-100 cursor-pointer"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoverQuadra(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg bg-white text-stone-700 disabled:opacity-30 cursor-pointer"
                      title="Subir"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoverQuadra(idx, 1)}
                      disabled={idx === quadras.length - 1}
                      className="p-1.5 rounded-lg bg-white text-stone-700 disabled:opacity-30 cursor-pointer"
                      title="Descer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {quadras.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoverQuadra(q)}
                        className="p-1.5 rounded-lg bg-red-500/15 text-red-700 cursor-pointer"
                        title="Remover"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={abrirNovaQuadraForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Adicionar Quadra
              </button>
              <button
                type="button"
                onClick={() => setConfigOpen(false)}
                className="px-4 py-2 rounded-xl bg-amber-400 text-stone-950 font-bold text-sm cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Seletor de Tipo / Edição */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                {editando
                  ? `Editar ${formatNumero(editando.numero)}`
                  : 'Novo Compromisso'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formErro && (
              <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formErro}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-stone-500 mb-1">Quadra</label>
                <select
                  value={formQuadraId}
                  onChange={(e) => setFormQuadraId(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                >
                  {quadrasAtivas.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-stone-500 mb-1">Horário</label>
                <select
                  value={formHorario}
                  onChange={(e) => setFormHorario(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                >
                  {HORARIOS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-stone-500 mb-2">
                Tipo do compromisso
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.keys(TIPO_CONFIG) as Agendamento['tipo'][]).map((k) => {
                  const cfg = TIPO_CONFIG[k];
                  const selected = formTipo === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFormTipo(k)}
                      className={`py-3 px-4 rounded-xl border text-sm font-bold transition cursor-pointer ${
                        selected
                          ? `${cfg.bg} ${cfg.border} ${cfg.text} ring-2 ring-amber-400`
                          : 'bg-stone-50 border-stone-200 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs text-stone-500 mb-1">
                Vínculo / Origem
              </label>
              <select
                value={formOrigem}
                onChange={(e) => {
                  setFormOrigem(e.target.value);
                  setFormOverride(false);
                }}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
              >
                {origensAtivas.length > 0 ? (
                  origensAtivas.map((o) => (
                    <option key={o.codigo} value={o.codigo}>
                      {o.sigla ? `${o.sigla} · ` : ''}
                      {o.nome}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="mensalista">MEN · Mensalista</option>
                    <option value="totalpass">TP · TotalPass</option>
                    <option value="wellhub">GP · Wellhub</option>
                    <option value="avulso">AV · Avulso</option>
                    <option value="cortesia">CORT · Cortesia</option>
                  </>
                )}
              </select>
              {(() => {
                const lim = limitesMes.find(
                  (l) => l.origem_codigo === formOrigem && l.categoria === formTipo
                );
                if (!lim || lim.limite_mensal <= 0) return null;
                const usado = usoMesAtual[`${formOrigem}:${formTipo}`] || 0;
                const atingiu = usado >= lim.limite_mensal;
                return (
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span
                      className={
                        atingiu
                          ? 'text-red-600 font-semibold'
                          : 'text-stone-500'
                      }
                    >
                      Uso no mês: {usado} / {lim.limite_mensal}
                    </span>
                    {atingiu && lim.permitir_override && (
                      <label className="flex items-center gap-1 text-amber-700 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formOverride}
                          onChange={(e) => setFormOverride(e.target.checked)}
                          className="accent-amber-500"
                        />
                        Autorizar exceção
                      </label>
                    )}
                  </div>
                );
              })()}
            </div>

            {formTipo === 'outros' && (
              <div className="space-y-2">
                <label className="block text-xs text-stone-500">
                  Nome do compromisso (ex: Torneio, Manutenção, Chuva)
                </label>
                <input
                  type="text"
                  value={formOutrosLabel}
                  onChange={(e) => setFormOutrosLabel(e.target.value)}
                  placeholder="Digite o nome..."
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                />
                {tiposOutros.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tiposOutros.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setFormOutrosLabel(t.nome)}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-slate-700 text-xs text-stone-800 cursor-pointer"
                      >
                        {t.nome}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              {editando ? (
                <button
                  type="button"
                  onClick={handleExcluirCompromisso}
                  className="px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-700 text-xs font-semibold cursor-pointer"
                >
                  Excluir
                </button>
              ) : (
                <div />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-sm text-stone-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSalvarCompromisso}
                  disabled={salvando}
                  className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm cursor-pointer"
                >
                  {salvando ? 'Salvando...' : 'Confirmar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
