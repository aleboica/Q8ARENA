import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { neon } from '@/lib/neon';
import {
  PlanosTreinoSection,
  type PlanoTreinoSalvo,
} from '@/components/aluno/PlanosTreinoSection';
import {
  ArrowLeft,
  Loader2,
  Save,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

interface AlunoCompleto {
  id: string;
  arena_id: string;
  nome: string;
  data_nascimento: string | null;
  sexo: string | null;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  modalidades: string[] | null;
  niveis: Record<string, string> | null;
  origem_principal: string | null;
  plano_nome: string | null;
  creditos_disponiveis: number | null;
  restricoes_fisicas: string | null;
  contato_emergencia: string | null;
  observacoes: string | null;
}

interface ReservaItem {
  id: string;
  data: string;
  origem: string;
  status: string;
  turmas?: { nome: string; modalidade: string } | null;
}

interface PagamentoItem {
  id: string;
  descricao: string;
  valor: number;
  status: string;
  forma_pagamento: string | null;
  data_vencimento: string | null;
}

interface TurmaOption {
  id: string;
  nome: string;
  modalidade: string;
}

export function AlunoDetalhesPage() {
  const { id } = useParams<{ id: string }>();
  const [aluno, setAluno] = useState<AlunoCompleto | null>(null);
  const [reservas, setReservas] = useState<ReservaItem[]>([]);
  const [pagamentos, setPagamentos] = useState<PagamentoItem[]>([]);
  const [planos, setPlanos] = useState<PlanoTreinoSalvo[]>([]);
  const [turmas, setTurmas] = useState<TurmaOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'erro'; msg: string } | null>(
    null
  );
  const [tabDados, setTabDados] = useState<'pessoal' | 'esportivo' | 'saude'>('pessoal');

  // Modal Nova Reserva
  const [modalOpen, setModalOpen] = useState(false);
  const [resTurmaId, setResTurmaId] = useState('');
  const [resData, setResData] = useState(() => new Date().toISOString().slice(0, 10));
  const [resOrigem, setResOrigem] = useState('mensalista');
  const [resStatus, setResStatus] = useState('confirmada');
  const [savingRes, setSavingRes] = useState(false);

  const loadAll = useCallback(async () => {
    if (!id) return;
    try {
      const { data: alunoData } = await neon
        .from('alunos')
        .select('*')
        .eq('id', id)
        .single();

      if (!alunoData) {
        setAluno(null);
        return;
      }
      const a = alunoData as AlunoCompleto;
      setAluno(a);

      const [resRes, pagRes, planRes, turmasRes] = await Promise.all([
        neon
          .from('reservas_turma')
          .select('id, data, origem, status, turmas(nome, modalidade)')
          .eq('aluno_id', id)
          .order('data', { ascending: false }),
        neon
          .from('pagamentos')
          .select('id, descricao, valor, status, forma_pagamento, data_vencimento')
          .eq('aluno_id', id)
          .order('data_vencimento', { ascending: false }),
        neon
          .from('planos_treino')
          .select('id, created_at, conteudo')
          .eq('aluno_id', id)
          .order('created_at', { ascending: false }),
        neon
          .from('turmas')
          .select('id, nome, modalidade')
          .eq('arena_id', a.arena_id)
          .eq('ativa', true),
      ]);

      setReservas((resRes.data ?? []) as unknown as ReservaItem[]);
      setPagamentos((pagRes.data ?? []) as PagamentoItem[]);
      setPlanos((planRes.data ?? []) as PlanoTreinoSalvo[]);
      setTurmas((turmasRes.data ?? []) as TurmaOption[]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSalvarDados(e: React.FormEvent) {
    e.preventDefault();
    if (!aluno) return;
    setSaving(true);
    setFeedback(null);
    try {
      const { error } = await neon
        .from('alunos')
        .update({
          nome: aluno.nome,
          data_nascimento: aluno.data_nascimento || null,
          sexo: aluno.sexo || null,
          telefone: aluno.telefone || null,
          whatsapp: aluno.whatsapp || null,
          email: aluno.email || null,
          origem_principal: aluno.origem_principal || 'mensalista',
          plano_nome: aluno.plano_nome || null,
          creditos_disponiveis: aluno.creditos_disponiveis ?? 0,
          restricoes_fisicas: aluno.restricoes_fisicas || null,
          contato_emergencia: aluno.contato_emergencia || null,
          observacoes: aluno.observacoes || null,
        })
        .eq('id', aluno.id);
      if (error) throw new Error(error.message);
      setFeedback({ tipo: 'ok', msg: 'Alterações salvas com sucesso!' });
    } catch (err) {
      setFeedback({
        tipo: 'erro',
        msg: err instanceof Error ? err.message : 'Erro ao salvar alterações.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSalvarReserva(e: React.FormEvent) {
    e.preventDefault();
    if (!aluno || !resTurmaId) return;
    setSavingRes(true);
    try {
      const { error } = await neon.from('reservas_turma').insert({
        arena_id: aluno.arena_id,
        turma_id: resTurmaId,
        aluno_id: aluno.id,
        data: resData,
        origem: resOrigem,
        status: resStatus,
      });
      if (error) throw new Error(error.message);
      setModalOpen(false);
      await loadAll();
    } finally {
      setSavingRes(false);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
        </div>
      </Layout>
    );
  }

  if (!aluno) {
    return (
      <Layout>
        <Link
          to="/arena/alunos"
          className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Alunos
        </Link>
        <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center text-stone-500">
          Aluno não encontrado.
        </div>
      </Layout>
    );
  }

  const totalPresencas = reservas.filter((r) => r.status === 'presente').length;
  const totalFaltas = reservas.filter((r) => r.status === 'falta').length;

  return (
    <Layout>
      <div className="mb-6">
        <Link
          to="/arena/alunos"
          className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Alunos
        </Link>
        <h1 className="text-2xl font-bold text-stone-900">{aluno.nome}</h1>
      </div>

      {feedback && (
        <div
          className={`mb-5 flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
            feedback.tipo === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800'
              : 'bg-red-500/10 border-red-500/30 text-red-700'
          }`}
        >
          {feedback.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      <div className="space-y-6">
        {/* Seção 1 — Dados do Aluno */}
        <form
          onSubmit={handleSalvarDados}
          className="rounded-2xl bg-white border border-stone-200 overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900">Dados do Aluno</h2>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-stone-950 font-semibold text-xs transition cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Salvar alterações
            </button>
          </div>

          <div className="flex border-b border-stone-200">
            {(
              [
                { key: 'pessoal', label: 'Pessoal' },
                { key: 'esportivo', label: 'Esportivo & Plano' },
                { key: 'saude', label: 'Saúde & Observações' },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTabDados(t.key)}
                className={`px-5 py-3 text-sm font-medium border-b-2 transition cursor-pointer ${
                  tabDados === t.key
                    ? 'border-emerald-400 text-emerald-400'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {tabDados === 'pessoal' && (
              <>
                <div className="md:col-span-2">
                  <label className="block text-xs text-stone-500 mb-1">Nome</label>
                  <input
                    type="text"
                    value={aluno.nome}
                    onChange={(e) => setAluno({ ...aluno, nome: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={aluno.whatsapp || ''}
                    onChange={(e) => setAluno({ ...aluno, whatsapp: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">Email</label>
                  <input
                    type="email"
                    value={aluno.email || ''}
                    onChange={(e) => setAluno({ ...aluno, email: e.target.value })}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  />
                </div>
              </>
            )}

            {tabDados === 'esportivo' && (
              <>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Origem principal
                  </label>
                  <select
                    value={aluno.origem_principal || 'mensalista'}
                    onChange={(e) =>
                      setAluno({ ...aluno, origem_principal: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  >
                    <option value="mensalista">Mensalista</option>
                    <option value="totalpass">TotalPass</option>
                    <option value="wellhub">Wellhub</option>
                    <option value="avulso">Avulso</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Créditos disponíveis
                  </label>
                  <input
                    type="number"
                    value={aluno.creditos_disponiveis ?? 0}
                    onChange={(e) =>
                      setAluno({
                        ...aluno,
                        creditos_disponiveis: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  />
                </div>
              </>
            )}

            {tabDados === 'saude' && (
              <>
                <div className="md:col-span-2">
                  <label className="block text-xs text-stone-500 mb-1">
                    Restrições físicas
                  </label>
                  <textarea
                    rows={2}
                    value={aluno.restricoes_fisicas || ''}
                    onChange={(e) =>
                      setAluno({ ...aluno, restricoes_fisicas: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-stone-500 mb-1">
                    Observações
                  </label>
                  <textarea
                    rows={2}
                    value={aluno.observacoes || ''}
                    onChange={(e) =>
                      setAluno({ ...aluno, observacoes: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  />
                </div>
              </>
            )}
          </div>
        </form>

        {/* Seção 2 — Reservas & Presença */}
        <div className="rounded-2xl bg-white border border-stone-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-stone-900">Reservas & Presença</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Presenças: {totalPresencas} · Faltas: {totalFaltas} · Créditos:{' '}
                {aluno.creditos_disponiveis ?? 0}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-slate-700 text-sm text-stone-900 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nova Reserva / Check-in
            </button>
          </div>

          {reservas.length === 0 ? (
            <p className="text-sm text-stone-500">Nenhuma reserva registrada ainda.</p>
          ) : (
            <div className="space-y-2">
              {reservas.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                >
                  <div>
                    <p className="font-medium text-stone-900">
                      {r.turmas?.nome || 'Turma'}
                    </p>
                    <p className="text-xs text-stone-500">
                      {new Date(`${r.data}T00:00:00`).toLocaleDateString('pt-BR')} ·{' '}
                      {r.origem}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs bg-stone-100 text-stone-800">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Seção 3 — Financeiro & Planejamento */}
        <div className="rounded-2xl bg-white border border-stone-200 p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-stone-900 mb-3">Financeiro</h2>
            {pagamentos.length === 0 ? (
              <p className="text-sm text-stone-500">
                Nenhum lançamento financeiro registrado ainda.
              </p>
            ) : (
              <div className="space-y-2">
                {pagamentos.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                  >
                    <div>
                      <p className="font-medium text-stone-900">{p.descricao}</p>
                      <p className="text-xs text-stone-500">
                        {p.forma_pagamento || '—'} ·{' '}
                        {p.data_vencimento
                          ? new Date(`${p.data_vencimento}T00:00:00`).toLocaleDateString(
                              'pt-BR'
                            )
                          : 'Sem vencimento'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-stone-900">
                        R$ {Number(p.valor).toFixed(2).replace('.', ',')}
                      </p>
                      <span className="text-xs text-stone-500">{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-stone-200 pt-6">
            <PlanosTreinoSection
              arenaId={aluno.arena_id}
              aluno={aluno}
              planos={planos}
              onPlanoSaved={loadAll}
            />
          </div>
        </div>
      </div>

      {/* Modal Nova Reserva */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSalvarReserva}
            className="w-full max-w-md rounded-2xl bg-white border border-stone-200 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-900">
                Nova Reserva / Check-in
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-stone-500 hover:text-stone-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-stone-500 mb-1">Turma</label>
              <select
                required
                value={resTurmaId}
                onChange={(e) => setResTurmaId(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
              >
                <option value="">Selecione uma turma...</option>
                {turmas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-stone-500 mb-1">Data</label>
              <input
                type="date"
                required
                value={resData}
                onChange={(e) => setResData(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-stone-500 mb-1">Origem</label>
                <select
                  value={resOrigem}
                  onChange={(e) => setResOrigem(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                >
                  <option value="mensalista">Mensalista</option>
                  <option value="totalpass">TotalPass</option>
                  <option value="wellhub">Wellhub</option>
                  <option value="avulso">Avulso</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-stone-500 mb-1">Status</label>
                <select
                  value={resStatus}
                  onChange={(e) => setResStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                >
                  <option value="confirmada">Confirmada</option>
                  <option value="presente">Presente</option>
                  <option value="falta">Falta</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-sm text-stone-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingRes}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-semibold text-sm cursor-pointer"
              >
                {savingRes ? 'Salvando...' : 'Salvar reserva'}
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
