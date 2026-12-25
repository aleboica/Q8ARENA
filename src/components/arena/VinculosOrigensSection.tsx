import React, { useCallback, useEffect, useState } from 'react';
import { neon } from '@/lib/neon';
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  Plug,
  Sparkles,
  Pencil,
  ShieldCheck,
} from 'lucide-react';

export interface OrigemItem {
  id: string;
  codigo: string;
  nome: string;
  sigla: string | null;
  cor: string;
  ativo: boolean;
  exibir_tp: boolean;
  exibir_gp: boolean;
  customizada: boolean;
}

export interface LimiteMensal {
  origem_codigo: string;
  categoria: string;
  limite_mensal: number;
  permitir_override: boolean;
}

const CATEGORIAS = [
  { id: 'aula', label: 'Aula' },
  { id: 'day_use', label: 'Day Use' },
  { id: 'locacao', label: 'Locação' },
  { id: 'outros', label: 'Outros' },
];

const CORES_OPTS = [
  { id: 'emerald', label: 'Esmeralda', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { id: 'sky', label: 'Azul (TP)', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
  { id: 'purple', label: 'Roxo (GP)', badge: 'bg-purple-50 text-purple-800 border-purple-200' },
  { id: 'amber', label: 'Âmbar', badge: 'bg-amber-50 text-amber-900 border-amber-200' },
  { id: 'rose', label: 'Rosa', badge: 'bg-rose-50 text-rose-800 border-rose-200' },
  { id: 'stone', label: 'Cinza', badge: 'bg-stone-100 text-stone-700 border-stone-300' },
];

const SIGLA_DEFAULT: Record<string, string> = {
  mensalista: 'MEN',
  totalpass: 'TP',
  wellhub: 'GP',
  avulso: 'AV',
  cortesia: 'CORT',
};

interface VinculosModalProps {
  arenaId: string;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export function VinculosModal({
  arenaId,
  open,
  onClose,
  onSaved,
}: VinculosModalProps) {
  const [origens, setOrigens] = useState<OrigemItem[]>([]);
  const [limites, setLimites] = useState<LimiteMensal[]>([]);
  const [tpCodigo, setTpCodigo] = useState('');
  const [gpCodigo, setGpCodigo] = useState('');
  const [novaOrigemNome, setNovaOrigemNome] = useState('');
  const [novaOrigemSigla, setNovaOrigemSigla] = useState('');
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'erro'; msg: string } | null>(
    null
  );
  const [simMsg, setSimMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [{ data: oData }, { data: lData }, { data: sData }] = await Promise.all([
        neon
          .from('booking_origins')
          .select('*')
          .eq('arena_id', arenaId)
          .order('created_at', { ascending: true }),
        neon.from('monthly_origin_limits').select('*').eq('arena_id', arenaId),
        neon
          .from('arena_settings')
          .select('tp_codigo_unidade, gp_codigo_unidade')
          .eq('arena_id', arenaId)
          .limit(1)
          .single(),
      ]);

      let lista = (oData ?? []) as OrigemItem[];
      if (lista.length === 0) {
        const iniciais = [
          {
            codigo: 'totalpass',
            nome: 'TotalPass',
            sigla: 'TP',
            cor: 'sky',
            exibir_tp: true,
            exibir_gp: false,
            customizada: false,
          },
          {
            codigo: 'wellhub',
            nome: 'Gympass / Wellhub',
            sigla: 'GP',
            cor: 'purple',
            exibir_tp: false,
            exibir_gp: true,
            customizada: false,
          },
          {
            codigo: 'avulso',
            nome: 'Avulso',
            sigla: 'AV',
            cor: 'amber',
            exibir_tp: false,
            exibir_gp: false,
            customizada: false,
          },
          {
            codigo: 'mensalista',
            nome: 'Mensalista',
            sigla: 'MEN',
            cor: 'emerald',
            exibir_tp: false,
            exibir_gp: false,
            customizada: false,
          },
          {
            codigo: 'cortesia',
            nome: 'Cortesia',
            sigla: 'CORT',
            cor: 'stone',
            exibir_tp: false,
            exibir_gp: false,
            customizada: false,
          },
        ];
        const { data: seeded } = await neon
          .from('booking_origins')
          .insert(iniciais.map((i) => ({ ...i, arena_id: arenaId, ativo: true })))
          .select('*');
        lista = (seeded ?? []) as OrigemItem[];
      }

      setOrigens(
        lista.map((o) => ({
          ...o,
          sigla: o.sigla || SIGLA_DEFAULT[o.codigo] || o.codigo.slice(0, 4).toUpperCase(),
          exibir_tp: o.exibir_tp ?? o.codigo === 'totalpass',
          exibir_gp: o.exibir_gp ?? o.codigo === 'wellhub',
        }))
      );
      setLimites((lData ?? []) as LimiteMensal[]);
      if (sData) {
        setTpCodigo(sData.tp_codigo_unidade || '');
        setGpCodigo(sData.gp_codigo_unidade || '');
      }
    } catch (err) {
      setFeedback({
        tipo: 'erro',
        msg: err instanceof Error ? err.message : 'Erro ao carregar vínculos.',
      });
    } finally {
      setLoading(false);
    }
  }, [arenaId]);

  useEffect(() => {
    if (open) {
      loadAll();
    }
  }, [open, loadAll]);

  if (!open) return null;

  function getLimite(origemCod: string, cat: string) {
    return (
      limites.find((l) => l.origem_codigo === origemCod && l.categoria === cat)
        ?.limite_mensal ?? 0
    );
  }

  function getOverride(origemCod: string) {
    const found = limites.find((l) => l.origem_codigo === origemCod);
    return found ? found.permitir_override : true;
  }

  function setLimiteVal(origemCod: string, cat: string, val: number) {
    setLimites((prev) => {
      const idx = prev.findIndex(
        (l) => l.origem_codigo === origemCod && l.categoria === cat
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], limite_mensal: Math.max(0, val) };
        return copy;
      }
      return [
        ...prev,
        {
          origem_codigo: origemCod,
          categoria: cat,
          limite_mensal: Math.max(0, val),
          permitir_override: getOverride(origemCod),
        },
      ];
    });
  }

  function setOverrideVal(origemCod: string, allow: boolean) {
    setLimites((prev) => {
      const existing = prev.filter((l) => l.origem_codigo === origemCod);
      if (existing.length === 0) {
        return [
          ...prev,
          ...CATEGORIAS.map((c) => ({
            origem_codigo: origemCod,
            categoria: c.id,
            limite_mensal: 0,
            permitir_override: allow,
          })),
        ];
      }
      return prev.map((l) =>
        l.origem_codigo === origemCod ? { ...l, permitir_override: allow } : l
      );
    });
  }

  async function adicionarOrigemCustom() {
    if (!novaOrigemNome.trim()) return;
    setFeedback(null);
    const codigo = novaOrigemNome
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_');
    const sigla =
      novaOrigemSigla.trim().toUpperCase() ||
      novaOrigemNome.trim().slice(0, 4).toUpperCase();

    const { error } = await neon.from('booking_origins').insert({
      arena_id: arenaId,
      codigo,
      nome: novaOrigemNome.trim(),
      sigla,
      cor: 'stone',
      ativo: true,
      exibir_tp: false,
      exibir_gp: false,
      customizada: true,
    });
    if (error) {
      setFeedback({ tipo: 'erro', msg: error.message });
      return;
    }
    setNovaOrigemNome('');
    setNovaOrigemSigla('');
    await loadAll();
  }

  async function removerOrigemCustom(o: OrigemItem) {
    if (!window.confirm(`Remover o vínculo customizado "${o.nome}"?`)) return;
    const { error } = await neon.from('booking_origins').delete().eq('id', o.id);
    if (error) {
      setFeedback({ tipo: 'erro', msg: error.message });
      return;
    }
    await loadAll();
  }

  function simularCheckin(plataforma: 'TP' | 'GP') {
    setSimMsg(
      `Reserva/check-in simulado via ${plataforma} validado localmente (modo teste — aguardando homologação oficial).`
    );
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setFeedback(null);
    try {
      for (const o of origens) {
        const { error } = await neon
          .from('booking_origins')
          .update({
            nome: o.nome.trim() || o.codigo,
            sigla: (o.sigla || o.codigo.slice(0, 4)).toUpperCase(),
            cor: o.cor,
            ativo: o.ativo,
            exibir_tp: o.exibir_tp,
            exibir_gp: o.exibir_gp,
            exibir_tp_gp: o.exibir_tp || o.exibir_gp,
          })
          .eq('id', o.id);
        if (error) throw new Error(error.message);
      }

      if (limites.length > 0) {
        const { error: limErr } = await neon
          .from('monthly_origin_limits')
          .upsert(
            limites.map((l) => ({
              arena_id: arenaId,
              origem_codigo: l.origem_codigo,
              categoria: l.categoria,
              limite_mensal: l.limite_mensal,
              permitir_override: l.permitir_override,
            })),
            { onConflict: 'arena_id,origem_codigo,categoria' }
          );
        if (limErr) throw new Error(limErr.message);
      }

      const { error: setErr } = await neon
        .from('arena_settings')
        .upsert(
          {
            arena_id: arenaId,
            tp_status: 'Aguardando homologação',
            tp_codigo_unidade: tpCodigo.trim() || null,
            gp_status: 'Aguardando homologação',
            gp_codigo_unidade: gpCodigo.trim() || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'arena_id' }
        );
      if (setErr) throw new Error(setErr.message);

      window.dispatchEvent(new CustomEvent('q8-vinculos-updated'));
      setFeedback({
        tipo: 'ok',
        msg: 'Vínculos, toggles TP/GP e limites mensais salvos no Neon com sucesso!',
      });
      onSaved?.();
    } catch (err) {
      setFeedback({
        tipo: 'erro',
        msg: err instanceof Error ? err.message : 'Erro ao salvar vínculos.',
      });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <form
        onSubmit={handleSalvar}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-white border border-stone-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Cabeçalho fixo */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between shrink-0 bg-white">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              Vínculos, Origens e Limites Mensais
            </h2>
            <p className="text-xs text-stone-500">
              Gerencie TP, GP, Avulso, Mensalista, Cortesia, origens customizadas e limites por categoria
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo rolável */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-stone-50/50">
          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
                feedback.tipo === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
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

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-7 h-7 text-amber-600 animate-spin" />
            </div>
          ) : (
            <>
              {/* Controles TP e GP */}
              <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                    <Plug className="w-4 h-4 text-amber-600" />
                    <span>Integração TP (TotalPass) e GP (Gympass / Wellhub)</span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Aguardando homologação (modo simulado)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-sky-50/50 border border-sky-200 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-sky-900">TotalPass (TP)</span>
                      <span className="text-sky-700 font-medium">Saúde: Simulado OK</span>
                    </div>
                    <input
                      type="text"
                      value={tpCodigo}
                      onChange={(e) => setTpCodigo(e.target.value)}
                      placeholder="ID / Código da unidade TP"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                    <button
                      type="button"
                      onClick={() => simularCheckin('TP')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 text-xs font-semibold cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Testar check-in simulado TP
                    </button>
                  </div>

                  <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-200 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-purple-900">Wellhub / Gympass (GP)</span>
                      <span className="text-purple-700 font-medium">Saúde: Simulado OK</span>
                    </div>
                    <input
                      type="text"
                      value={gpCodigo}
                      onChange={(e) => setGpCodigo(e.target.value)}
                      placeholder="ID / Código da unidade GP"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                    <button
                      type="button"
                      onClick={() => simularCheckin('GP')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-900 text-xs font-semibold cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Testar check-in simulado GP
                    </button>
                  </div>
                </div>

                {simMsg && (
                  <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    {simMsg}
                  </p>
                )}
              </section>

              {/* Lista de Vínculos + Limites Mensais */}
              <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900">
                      Vínculos cadastrados e Limites Mensais (0 = Sem limite)
                    </h3>
                    <p className="text-xs text-stone-500">
                      Ex.: TP = 5 Aulas e 4 Day Use por mês
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {origens.map((o) => {
                    const corBadge =
                      CORES_OPTS.find((c) => c.id === o.cor)?.badge ||
                      CORES_OPTS[5].badge;
                    return (
                      <div
                        key={o.id}
                        className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold border ${corBadge}`}
                            >
                              {o.sigla || '—'}
                            </span>
                            <input
                              type="text"
                              value={o.nome}
                              onChange={(e) =>
                                setOrigens((prev) =>
                                  prev.map((x) =>
                                    x.id === o.id ? { ...x, nome: e.target.value } : x
                                  )
                                )
                              }
                              className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-sm font-bold text-stone-900 w-44"
                              placeholder="Nome"
                            />
                            <input
                              type="text"
                              maxLength={6}
                              value={o.sigla || ''}
                              onChange={(e) =>
                                setOrigens((prev) =>
                                  prev.map((x) =>
                                    x.id === o.id
                                      ? { ...x, sigla: e.target.value.toUpperCase() }
                                      : x
                                  )
                                )
                              }
                              className="px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-bold text-stone-900 w-20 uppercase"
                              placeholder="Sigla"
                            />
                            <select
                              value={o.cor}
                              onChange={(e) =>
                                setOrigens((prev) =>
                                  prev.map((x) =>
                                    x.id === o.id ? { ...x, cor: e.target.value } : x
                                  )
                                )
                              }
                              className="px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-stone-800"
                            >
                              {CORES_OPTS.map((c) => (
                                <option key={c.id} value={c.id}>
                                  Cor: {c.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-700">
                            <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                              <input
                                type="checkbox"
                                checked={o.ativo}
                                onChange={(e) =>
                                  setOrigens((prev) =>
                                    prev.map((x) =>
                                      x.id === o.id
                                        ? { ...x, ativo: e.target.checked }
                                        : x
                                    )
                                  )
                                }
                                className="accent-emerald-600"
                              />
                              Ativo
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={o.exibir_tp}
                                onChange={(e) =>
                                  setOrigens((prev) =>
                                    prev.map((x) =>
                                      x.id === o.id
                                        ? { ...x, exibir_tp: e.target.checked }
                                        : x
                                    )
                                  )
                                }
                                className="accent-sky-600"
                              />
                              Exibir no TP
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={o.exibir_gp}
                                onChange={(e) =>
                                  setOrigens((prev) =>
                                    prev.map((x) =>
                                      x.id === o.id
                                        ? { ...x, exibir_gp: e.target.checked }
                                        : x
                                    )
                                  )
                                }
                                className="accent-purple-600"
                              />
                              Exibir no GP
                            </label>
                            {o.customizada && (
                              <button
                                type="button"
                                onClick={() => removerOrigemCustom(o)}
                                className="text-red-600 hover:text-red-800 cursor-pointer"
                                title="Remover vínculo customizado"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Limites mensais por categoria */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-stone-200/80 items-end">
                          {CATEGORIAS.map((c) => (
                            <div key={c.id}>
                              <label className="block text-[11px] text-stone-500 mb-0.5">
                                Máx/mês · {c.label}
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={getLimite(o.codigo, c.id)}
                                onChange={(e) =>
                                  setLimiteVal(
                                    o.codigo,
                                    c.id,
                                    parseInt(e.target.value, 10) || 0
                                  )
                                }
                                className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
                              />
                            </div>
                          ))}
                          <label className="flex items-center gap-1.5 text-[11px] text-stone-700 pb-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={getOverride(o.codigo)}
                              onChange={(e) =>
                                setOverrideVal(o.codigo, e.target.checked)
                              }
                              className="accent-amber-500"
                            />
                            Permitir exceção
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Adicionar vínculo customizado em Outros */}
                <div className="pt-3 border-t border-stone-100 flex flex-wrap gap-2 items-center">
                  <input
                    type="text"
                    value={novaOrigemNome}
                    onChange={(e) => setNovaOrigemNome(e.target.value)}
                    placeholder="Novo vínculo em Outros (ex: Convênio Clube)"
                    className="flex-1 min-w-[200px] px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs text-stone-900"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={novaOrigemSigla}
                    onChange={(e) => setNovaOrigemSigla(e.target.value.toUpperCase())}
                    placeholder="Sigla (ex: CONV)"
                    className="w-28 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs text-stone-900 uppercase"
                  />
                  <button
                    type="button"
                    onClick={adicionarOrigemCustom}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar vínculo
                  </button>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Rodapé fixo */}
        <div className="px-6 py-4 border-t border-stone-200 bg-white flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-sm font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={salvando || loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 disabled:opacity-60 text-stone-950 font-bold text-sm transition cursor-pointer"
          >
            {salvando ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}

export function VinculosOrigensSection({
  arenaId,
  onOpenModal,
}: {
  arenaId: string;
  onOpenModal: () => void;
}) {
  const [origens, setOrigens] = useState<OrigemItem[]>([]);

  const loadResumo = useCallback(async () => {
    const { data } = await neon
      .from('booking_origins')
      .select('id, codigo, nome, sigla, cor, ativo')
      .eq('arena_id', arenaId)
      .order('created_at', { ascending: true });
    if (data) setOrigens(data as OrigemItem[]);
  }, [arenaId]);

  useEffect(() => {
    loadResumo();
    window.addEventListener('q8-vinculos-updated', loadResumo);
    return () => window.removeEventListener('q8-vinculos-updated', loadResumo);
  }, [loadResumo]);

  return (
    <div className="rounded-2xl bg-white border border-stone-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <h2 className="text-lg font-bold text-stone-900">Vínculos e Origens</h2>
        <div className="flex flex-wrap gap-1.5">
          {origens.length === 0 ? (
            <span className="text-xs text-stone-500">
              TP, GP, Avulso, Mensalista, Cortesia e Outros
            </span>
          ) : (
            origens.map((o) => {
              const badge =
                CORES_OPTS.find((c) => c.id === o.cor)?.badge || CORES_OPTS[5].badge;
              return (
                <span
                  key={o.id}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge} ${
                    !o.ativo ? 'opacity-40 line-through' : ''
                  }`}
                >
                  {o.sigla || o.codigo.toUpperCase()} · {o.nome}
                </span>
              );
            })
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenModal}
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm transition cursor-pointer shrink-0"
      >
        <Pencil className="w-4 h-4" />
        Configurar Vínculos
      </button>
    </div>
  );
}
