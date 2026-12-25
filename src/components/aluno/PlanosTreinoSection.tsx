import { useState } from 'react';
import { neon } from '@/lib/neon';
import { Sparkles, Loader2, AlertCircle, CheckCircle2, Save, FileEdit } from 'lucide-react';

export interface DiaTreino {
  dia: string;
  blocos: {
    aquecimento: string[];
    tecnica: string[];
    tatica_jogo: string[];
    observacoes: string;
  };
}

export interface PlanoTreinoSalvo {
  id: string;
  created_at: string;
  conteudo: {
    plano_semanal?: DiaTreino[];
  };
}

interface Props {
  arenaId: string;
  aluno: {
    id: string;
    nome: string;
    modalidades: string[] | null;
    niveis: Record<string, string> | null;
    restricoes_fisicas: string | null;
    observacoes: string | null;
  };
  planos: PlanoTreinoSalvo[];
  onPlanoSaved: () => void;
}

const DIAS_SEMANA = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

function criarPlanoManualVazio(): DiaTreino[] {
  return DIAS_SEMANA.map((dia) => ({
    dia,
    blocos: {
      aquecimento: ['', ''],
      tecnica: ['', '', ''],
      tatica_jogo: ['', ''],
      observacoes: '',
    },
  }));
}

export function PlanosTreinoSection({ arenaId, aluno, planos, onPlanoSaved }: Props) {
  const [gerando, setGerando] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('Analisando nível e modalidade...');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [planoEmEdicao, setPlanoEmEdicao] = useState<DiaTreino[] | null>(null);
  const [diaAtivo, setDiaAtivo] = useState(0);
  const [planoExpandidoId, setPlanoExpandidoId] = useState<string | null>(null);

  async function handleGerarIA() {
    setErro(null);
    setSucesso(null);
    setGerando(true);
    setLoadingMsg('Analisando nível e modalidade...');

    const timer = setTimeout(() => {
      setLoadingMsg('IA montando plano de treino semanal...');
    }, 1500);

    try {
      const res = await fetch('/api/gerar-plano-treino', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          aluno: {
            nome: aluno.nome,
            modalidades: aluno.modalidades,
            niveis: aluno.niveis,
            restricoes_fisicas: aluno.restricoes_fisicas,
            observacoes: aluno.observacoes,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || !Array.isArray(data?.plano_semanal)) {
        throw new Error(data?.error || 'Resposta inválida da IA.');
      }

      setPlanoEmEdicao(data.plano_semanal);
      setDiaAtivo(0);
    } catch {
      setErro(
        'Não foi possível gerar o plano com IA no momento. Deseja tentar novamente ou criar um Plano Manual?'
      );
    } finally {
      clearTimeout(timer);
      setGerando(false);
    }
  }

  function handleCriarManual() {
    setErro(null);
    setSucesso(null);
    setPlanoEmEdicao(criarPlanoManualVazio());
    setDiaAtivo(0);
  }

  function updateBlocoItem(
    diaIdx: number,
    campo: 'aquecimento' | 'tecnica' | 'tatica_jogo',
    itemIdx: number,
    valor: string
  ) {
    setPlanoEmEdicao((prev) => {
      if (!prev) return prev;
      const copy = [...prev];
      const dia = { ...copy[diaIdx], blocos: { ...copy[diaIdx].blocos } };
      const arr = [...dia.blocos[campo]];
      arr[itemIdx] = valor;
      dia.blocos[campo] = arr;
      copy[diaIdx] = dia;
      return copy;
    });
  }

  function updateObservacao(diaIdx: number, valor: string) {
    setPlanoEmEdicao((prev) => {
      if (!prev) return prev;
      const copy = [...prev];
      copy[diaIdx] = {
        ...copy[diaIdx],
        blocos: { ...copy[diaIdx].blocos, observacoes: valor },
      };
      return copy;
    });
  }

  async function handleSalvarPlano() {
    if (!planoEmEdicao) return;
    setSalvando(true);
    setErro(null);
    setSucesso(null);
    try {
      const { error } = await neon.from('planos_treino').insert({
        arena_id: arenaId,
        aluno_id: aluno.id,
        conteudo: { plano_semanal: planoEmEdicao },
      });
      if (error) throw new Error(error.message);
      setSucesso('Plano de treino salvo com sucesso!');
      setPlanoEmEdicao(null);
      onPlanoSaved();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar plano.');
    } finally {
      setSalvando(false);
    }
  }

  const diaAtual = planoEmEdicao?.[diaAtivo];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-stone-900">Planos de Treino</h3>
          <p className="text-xs text-stone-500">
            Gere um plano semanal personalizado com IA ou monte manualmente
          </p>
        </div>

        <button
          type="button"
          onClick={handleGerarIA}
          disabled={gerando}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-stone-950 font-semibold text-sm transition cursor-pointer"
        >
          {gerando ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {loadingMsg}
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Gerar Plano de Treino com IA
            </>
          )}
        </button>
      </div>

      {erro && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-700 space-y-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{erro}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleGerarIA}
              className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-800 text-xs font-medium cursor-pointer"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={handleCriarManual}
              className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-slate-700 text-stone-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileEdit className="w-3.5 h-3.5" />
              Criar Plano Manual
            </button>
          </div>
        </div>
      )}

      {sucesso && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      {/* Editor de Plano */}
      {planoEmEdicao && diaAtual && (
        <div className="rounded-2xl bg-stone-50 border border-stone-200 overflow-hidden">
          <div className="flex overflow-x-auto border-b border-stone-200">
            {planoEmEdicao.map((d, idx) => (
              <button
                key={d.dia}
                type="button"
                onClick={() => setDiaAtivo(idx)}
                className={`px-4 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition cursor-pointer ${
                  idx === diaAtivo
                    ? 'border-emerald-400 text-emerald-400 bg-emerald-500/5'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                {d.dia}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-4">
            {(
              [
                { key: 'aquecimento', label: 'Aquecimento' },
                { key: 'tecnica', label: 'Fundamentos Técnicos' },
                { key: 'tatica_jogo', label: 'Tática & Jogo' },
              ] as const
            ).map((bloco) => (
              <div key={bloco.key}>
                <label className="block text-xs font-semibold text-stone-700 mb-2">
                  {bloco.label}
                </label>
                <div className="space-y-2">
                  {diaAtual.blocos[bloco.key].map((item, i) => (
                    <input
                      key={i}
                      type="text"
                      value={item}
                      onChange={(e) =>
                        updateBlocoItem(diaAtivo, bloco.key, i, e.target.value)
                      }
                      placeholder={`Exercício ${i + 1}`}
                      className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm text-stone-900"
                    />
                  ))}
                </div>
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Observações do dia
              </label>
              <input
                type="text"
                value={diaAtual.blocos.observacoes}
                onChange={(e) => updateObservacao(diaAtivo, e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm text-stone-900"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSalvarPlano}
                disabled={salvando}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-stone-950 font-semibold text-sm cursor-pointer"
              >
                {salvando ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Salvar Plano de Treino
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Histórico */}
      {planos.length === 0 ? (
        <p className="text-sm text-stone-500">Nenhum plano de treino gerado ainda.</p>
      ) : (
        <div className="space-y-2">
          {planos.map((p) => {
            const aberto = planoExpandidoId === p.id;
            return (
              <div
                key={p.id}
                className="rounded-xl bg-stone-50 border border-stone-200 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setPlanoExpandidoId(aberto ? null : p.id)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left text-sm hover:bg-white transition cursor-pointer"
                >
                  <span className="font-medium text-stone-900">
                    Plano Semanal —{' '}
                    {new Date(p.created_at).toLocaleDateString('pt-BR')}
                  </span>
                  <span className="text-xs text-emerald-400">
                    {aberto ? 'Ocultar' : 'Ver detalhes'}
                  </span>
                </button>
                {aberto && (
                  <div className="px-4 pb-4 space-y-3 border-t border-stone-200 pt-3">
                    {(p.conteudo?.plano_semanal ?? []).map((d) => (
                      <div key={d.dia} className="text-xs text-stone-700">
                        <p className="font-semibold text-emerald-400 mb-1">{d.dia}</p>
                        <p className="text-stone-500">
                          Aquecimento: {d.blocos.aquecimento.filter(Boolean).join(' · ')}
                        </p>
                        <p className="text-stone-500">
                          Técnica: {d.blocos.tecnica.filter(Boolean).join(' · ')}
                        </p>
                        <p className="text-stone-500">
                          Tática: {d.blocos.tatica_jogo.filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
