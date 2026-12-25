import React, { useCallback, useEffect, useState } from 'react';
import { neon } from '@/lib/neon';
import {
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Plus,
  Trash2,
  X,
  Upload,
  Building2,
  Clock,
  Sliders,
  Plug,
  Pencil,
} from 'lucide-react';

interface HorarioDia {
  aberto: boolean;
  abre: string;
  fecha: string;
}

interface FeriadoItem {
  data: string;
  descricao: string;
  fechado: boolean;
  abre?: string;
  fecha?: string;
}

const DIAS_SEMANA = [
  { key: '1', label: 'Segunda' },
  { key: '2', label: 'Terça' },
  { key: '3', label: 'Quarta' },
  { key: '4', label: 'Quinta' },
  { key: '5', label: 'Sexta' },
  { key: '6', label: 'Sábado' },
  { key: '0', label: 'Domingo' },
];

const DEFAULT_HORARIOS: Record<string, HorarioDia> = {
  '1': { aberto: true, abre: '06:00', fecha: '23:00' },
  '2': { aberto: true, abre: '06:00', fecha: '23:00' },
  '3': { aberto: true, abre: '06:00', fecha: '23:00' },
  '4': { aberto: true, abre: '06:00', fecha: '23:00' },
  '5': { aberto: true, abre: '06:00', fecha: '23:00' },
  '6': { aberto: true, abre: '07:00', fecha: '20:00' },
  '0': { aberto: true, abre: '07:00', fecha: '20:00' },
};

interface DadosArenaModalProps {
  arenaId: string;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export function DadosArenaModal({
  arenaId,
  open,
  onClose,
  onSaved,
}: DadosArenaModalProps) {
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'erro'; msg: string } | null>(
    null
  );

  // a) Identidade e Contato
  const [nomeArena, setNomeArena] = useState('Q8 Arena');
  const [logoUrl, setLogoUrl] = useState('');
  const [cep, setCep] = useState('');
  const [rua, setRua] = useState('');
  const [numero, setNumero] = useState('');
  const [complemento, setComplemento] = useState('');
  const [bairro, setBairro] = useState('');
  const [cidade, setCidade] = useState('');
  const [uf, setUf] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');

  // b) Horário de Funcionamento
  const [horarios, setHorarios] = useState<Record<string, HorarioDia>>(DEFAULT_HORARIOS);
  const [feriados, setFeriados] = useState<FeriadoItem[]>([]);
  const [novoFerData, setNovoFerData] = useState('');
  const [novoFerDesc, setNovoFerDesc] = useState('');
  const [novoFerFechado, setNovoFerFechado] = useState(true);
  const [novoFerAbre, setNovoFerAbre] = useState('08:00');
  const [novoFerFecha, setNovoFerFecha] = useState('14:00');

  // c) Regras Padrão
  const [slotIntervalMode, setSlotIntervalMode] = useState<'30m' | '60m' | 'custom'>(
    '60m'
  );
  const [slotIntervalMinutes, setSlotIntervalMinutes] = useState(60);
  const [duracaoPadrao, setDuracaoPadrao] = useState({
    aula: 60,
    day_use: 60,
    locacao: 60,
    outros: 60,
  });
  const [antecedenciaMinima, setAntecedenciaMinima] = useState(2);
  const [fusoHorario, setFusoHorario] = useState('America/Sao_Paulo');

  // d) Integrações
  const [tpCodigo, setTpCodigo] = useState('');
  const [gpCodigo, setGpCodigo] = useState('');

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const { data } = await neon
        .from('arena_settings')
        .select('*')
        .eq('arena_id', arenaId)
        .limit(1)
        .single();

      if (data) {
        setNomeArena(data.nome_arena || 'Q8 Arena');
        setLogoUrl(data.logo_url || '');
        setCep(data.endereco_cep || '');
        setRua(data.endereco_rua || '');
        setNumero(data.endereco_numero || '');
        setComplemento(data.endereco_complemento || '');
        setBairro(data.endereco_bairro || '');
        if (data.endereco_cidade || data.endereco_uf) {
          setCidade(data.endereco_cidade || '');
          setUf(data.endereco_uf || '');
        } else if (data.endereco_cidade_uf) {
          const parts = String(data.endereco_cidade_uf).split('/');
          setCidade(parts[0]?.trim() || '');
          setUf(parts[1]?.trim() || '');
        }
        setWhatsapp(data.whatsapp || data.telefone || '');
        setEmail(data.email || '');
        setCnpj(data.cnpj || '');
        setRazaoSocial(data.razao_social || '');
        if (data.horarios_funcionamento) setHorarios(data.horarios_funcionamento);
        if (Array.isArray(data.feriados)) setFeriados(data.feriados);
        const mode =
          (data.slot_interval_mode as '30m' | '60m' | 'custom') ||
          (data.intervalo_padrao_min === 30 ? '30m' : '60m');
        setSlotIntervalMode(mode);
        setSlotIntervalMinutes(
          data.slot_interval_minutes || data.intervalo_padrao_min || 60
        );
        if (data.duracao_padrao) {
          setDuracaoPadrao({
            aula: data.duracao_padrao.aula ?? 60,
            day_use: data.duracao_padrao.day_use ?? 60,
            locacao: data.duracao_padrao.locacao ?? 60,
            outros: data.duracao_padrao.outros ?? 60,
          });
        }
        setAntecedenciaMinima(data.antecedencia_minima_horas ?? 2);
        setFusoHorario(data.fuso_horario || 'America/Sao_Paulo');
        setTpCodigo(data.tp_codigo_unidade || '');
        setGpCodigo(data.gp_codigo_unidade || '');
      }
    } catch (err) {
      console.error('Erro ao carregar arena_settings:', err);
    } finally {
      setLoading(false);
    }
  }, [arenaId]);

  useEffect(() => {
    if (open) {
      loadSettings();
    }
  }, [open, loadSettings]);

  if (!open) return null;

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      setFeedback({ tipo: 'erro', msg: 'A imagem da logo deve ter no máximo 500 KB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function replicarDiasUteis() {
    const base = horarios['1'] || { aberto: true, abre: '06:00', fecha: '23:00' };
    setHorarios((prev) => ({
      ...prev,
      '1': { ...base },
      '2': { ...base },
      '3': { ...base },
      '4': { ...base },
      '5': { ...base },
    }));
  }

  function adicionarFeriado() {
    if (!novoFerData || !novoFerDesc.trim()) return;
    if (!novoFerFechado && novoFerAbre >= novoFerFecha) {
      setFeedback({
        tipo: 'erro',
        msg: 'No feriado com horário reduzido, a abertura deve ser anterior ao fechamento.',
      });
      return;
    }
    setFeriados((prev) => [
      ...prev,
      {
        data: novoFerData,
        descricao: novoFerDesc.trim(),
        fechado: novoFerFechado,
        abre: novoFerFechado ? undefined : novoFerAbre,
        fecha: novoFerFechado ? undefined : novoFerFecha,
      },
    ]);
    setNovoFerData('');
    setNovoFerDesc('');
    setNovoFerFechado(true);
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!nomeArena.trim()) {
      setFeedback({ tipo: 'erro', msg: 'O Nome da Arena é obrigatório.' });
      return;
    }

    for (const d of DIAS_SEMANA) {
      const h = horarios[d.key];
      if (h?.aberto && h.abre >= h.fecha) {
        setFeedback({
          tipo: 'erro',
          msg: `Horário inválido em ${d.label}: a abertura (${h.abre}) deve ser menor que o fechamento (${h.fecha}).`,
        });
        return;
      }
    }

    if (
      slotIntervalMode === 'custom' &&
      (!Number.isInteger(slotIntervalMinutes) ||
        slotIntervalMinutes < 10 ||
        slotIntervalMinutes > 180)
    ) {
      setFeedback({
        tipo: 'erro',
        msg: 'O intervalo personalizado deve ser um número inteiro entre 10 e 180 minutos.',
      });
      return;
    }

    const minutosFinais =
      slotIntervalMode === '30m'
        ? 30
        : slotIntervalMode === '60m'
        ? 60
        : slotIntervalMinutes;

    setSalvando(true);
    try {
      const cidadeUfStr =
        cidade.trim() && uf.trim()
          ? `${cidade.trim()} / ${uf.trim().toUpperCase()}`
          : cidade.trim() || uf.trim().toUpperCase() || null;

      const payload = {
        arena_id: arenaId,
        nome_arena: nomeArena.trim(),
        logo_url: logoUrl.trim() || null,
        endereco_cep: cep.trim() || null,
        endereco_rua: rua.trim() || null,
        endereco_numero: numero.trim() || null,
        endereco_complemento: complemento.trim() || null,
        endereco_bairro: bairro.trim() || null,
        endereco_cidade: cidade.trim() || null,
        endereco_uf: uf.trim().toUpperCase() || null,
        endereco_cidade_uf: cidadeUfStr,
        telefone: whatsapp.trim() || null,
        whatsapp: whatsapp.trim() || null,
        email: email.trim() || null,
        cnpj: cnpj.trim() || null,
        razao_social: razaoSocial.trim() || null,
        horarios_funcionamento: horarios,
        feriados,
        intervalo_padrao_min: minutosFinais,
        slot_interval_mode: slotIntervalMode,
        slot_interval_minutes: minutosFinais,
        duracao_padrao: duracaoPadrao,
        antecedencia_minima_horas: antecedenciaMinima,
        fuso_horario: fusoHorario.trim() || 'America/Sao_Paulo',
        tp_status: 'Aguardando homologação',
        tp_codigo_unidade: tpCodigo.trim() || null,
        gp_status: 'Aguardando homologação',
        gp_codigo_unidade: gpCodigo.trim() || null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await neon
        .from('arena_settings')
        .upsert(payload, { onConflict: 'arena_id' });

      if (error) throw new Error(error.message);

      const { error: arenaErr } = await neon
        .from('arenas')
        .update({ nome: payload.nome_arena })
        .eq('id', arenaId);
      if (arenaErr) console.warn('Aviso ao sincronizar nome em arenas:', arenaErr.message);

      // Notifica Layout, Calendário e demais telas sobre atualização
      window.dispatchEvent(new CustomEvent('q8-arena-updated'));
      setFeedback({ tipo: 'ok', msg: 'Dados da Arena salvos no Neon com sucesso!' });
      onSaved?.();
    } catch (err) {
      setFeedback({
        tipo: 'erro',
        msg: err instanceof Error ? err.message : 'Erro ao salvar Dados da Arena.',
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
        className="w-full max-w-3xl max-h-[92vh] bg-white border border-stone-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Cabeçalho fixo */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between shrink-0 bg-white">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Dados da Arena</h2>
            <p className="text-xs text-stone-500">
              Identidade, horários de funcionamento, regras de agendamento e integrações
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
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-7 h-7 text-amber-600 animate-spin" />
            </div>
          ) : (
            <>
              {/* a) Identidade e Contato */}
              <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                  <Building2 className="w-4 h-4 text-amber-600" />
                  <span>Identidade e Contato</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Nome da Arena *
                    </label>
                    <input
                      type="text"
                      required
                      value={nomeArena}
                      onChange={(e) => setNomeArena(e.target.value)}
                      placeholder="Ex: Q8 Arena"
                      className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Logo da Arena (URL ou Upload)
                    </label>
                    <div className="flex items-center gap-2">
                      {logoUrl && (
                        <img
                          src={logoUrl}
                          alt="Logo preview"
                          className="w-9 h-9 rounded-lg object-cover border border-stone-200 shrink-0"
                        />
                      )}
                      <input
                        type="text"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="https://... ou envie imagem"
                        className="flex-1 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900 min-w-0"
                      />
                      <label className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer shrink-0" title="Enviar imagem">
                        <Upload className="w-4 h-4" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Telefone / WhatsApp principal
                    </label>
                    <input
                      type="text"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      E-mail da Arena
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="contato@q8arena.com.br"
                      className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      CNPJ (opcional)
                    </label>
                    <input
                      type="text"
                      value={cnpj}
                      onChange={(e) => setCnpj(e.target.value)}
                      placeholder="00.000.000/0001-00"
                      className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Razão Social (opcional)
                    </label>
                    <input
                      type="text"
                      value={razaoSocial}
                      onChange={(e) => setRazaoSocial(e.target.value)}
                      placeholder="Q8 Esportes Ltda"
                      className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-stone-100">
                  <span className="block text-xs font-semibold text-stone-700 mb-2">
                    Endereço completo
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                    <input
                      type="text"
                      value={cep}
                      onChange={(e) => setCep(e.target.value)}
                      placeholder="CEP"
                      className="col-span-2 sm:col-span-2 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                    <input
                      type="text"
                      value={rua}
                      onChange={(e) => setRua(e.target.value)}
                      placeholder="Rua / Logradouro"
                      className="col-span-2 sm:col-span-4 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                    <input
                      type="text"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value)}
                      placeholder="Número"
                      className="col-span-1 sm:col-span-1 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                    <input
                      type="text"
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                      placeholder="Complemento (opc.)"
                      className="col-span-1 sm:col-span-2 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                    <input
                      type="text"
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      placeholder="Bairro"
                      className="col-span-2 sm:col-span-3 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                    <input
                      type="text"
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                      placeholder="Cidade"
                      className="col-span-1 sm:col-span-4 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                    <input
                      type="text"
                      maxLength={2}
                      value={uf}
                      onChange={(e) => setUf(e.target.value.toUpperCase())}
                      placeholder="UF"
                      className="col-span-1 sm:col-span-2 px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900 uppercase"
                    />
                  </div>
                </div>
              </section>

              {/* b) Horário de Funcionamento */}
              <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <span>Horário de Funcionamento da Arena (Regra-mãe)</span>
                  </div>
                  <button
                    type="button"
                    onClick={replicarDiasUteis}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Replicar para dias úteis
                  </button>
                </div>

                <div className="space-y-2">
                  {DIAS_SEMANA.map((d) => {
                    const h = horarios[d.key] || {
                      aberto: true,
                      abre: '06:00',
                      fecha: '23:00',
                    };
                    return (
                      <div
                        key={d.key}
                        className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setHorarios((prev) => ({
                                ...prev,
                                [d.key]: { ...h, aberto: !h.aberto },
                              }))
                            }
                            className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                              h.aberto
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-stone-200 text-stone-600 border border-stone-300'
                            }`}
                          >
                            {h.aberto ? 'Aberto' : 'Fechado'}
                          </button>
                          <span className="font-semibold text-stone-800 w-16">
                            {d.label}
                          </span>
                        </div>

                        {h.aberto ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={h.abre}
                              onChange={(e) =>
                                setHorarios((prev) => ({
                                  ...prev,
                                  [d.key]: { ...h, abre: e.target.value },
                                }))
                              }
                              className="px-2.5 py-1 bg-white border border-stone-300 rounded-lg text-stone-900"
                            />
                            <span className="text-stone-400">às</span>
                            <input
                              type="time"
                              value={h.fecha}
                              onChange={(e) =>
                                setHorarios((prev) => ({
                                  ...prev,
                                  [d.key]: { ...h, fecha: e.target.value },
                                }))
                              }
                              className="px-2.5 py-1 bg-white border border-stone-300 rounded-lg text-stone-900"
                            />
                          </div>
                        ) : (
                          <span className="text-stone-400 italic">Sem atendimento</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Feriados / Datas especiais */}
                <div className="pt-3 border-t border-stone-100 space-y-2.5">
                  <span className="block text-xs font-semibold text-stone-700">
                    Feriados / Datas especiais
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="date"
                      value={novoFerData}
                      onChange={(e) => setNovoFerData(e.target.value)}
                      className="sm:col-span-3 px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
                    />
                    <input
                      type="text"
                      value={novoFerDesc}
                      onChange={(e) => setNovoFerDesc(e.target.value)}
                      placeholder="Rótulo (ex: Feriado)"
                      className="sm:col-span-3 px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
                    />
                    <select
                      value={novoFerFechado ? 'fechado' : 'reduzido'}
                      onChange={(e) => setNovoFerFechado(e.target.value === 'fechado')}
                      className="sm:col-span-3 px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
                    >
                      <option value="fechado">Fechado</option>
                      <option value="reduzido">Horário reduzido</option>
                    </select>
                    <button
                      type="button"
                      onClick={adicionarFeriado}
                      className="sm:col-span-3 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-stone-800 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar
                    </button>
                  </div>

                  {!novoFerFechado && (
                    <div className="flex items-center gap-2 text-xs text-stone-600">
                      <span>Horário reduzido:</span>
                      <input
                        type="time"
                        value={novoFerAbre}
                        onChange={(e) => setNovoFerAbre(e.target.value)}
                        className="px-2 py-1 bg-white border border-stone-300 rounded-lg text-stone-900"
                      />
                      <span>às</span>
                      <input
                        type="time"
                        value={novoFerFecha}
                        onChange={(e) => setNovoFerFecha(e.target.value)}
                        className="px-2 py-1 bg-white border border-stone-300 rounded-lg text-stone-900"
                      />
                    </div>
                  )}

                  {feriados.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {feriados.map((f, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-xs"
                        >
                          <span className="text-stone-700">
                            <strong>
                              {new Date(`${f.data}T12:00:00`).toLocaleDateString('pt-BR')}
                            </strong>{' '}
                            — {f.descricao} (
                            {f.fechado
                              ? 'Fechado'
                              : `Reduzido: ${f.abre || '08:00'} às ${f.fecha || '14:00'}`}
                            )
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setFeriados((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* c) Regras Padrão de Agendamento */}
              <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                  <Sliders className="w-4 h-4 text-amber-600" />
                  <span>Regras Padrão de Agendamento</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Intervalo padrão da grade
                    </label>
                    <select
                      value={slotIntervalMode}
                      onChange={(e) => {
                        const m = e.target.value as '30m' | '60m' | 'custom';
                        setSlotIntervalMode(m);
                        if (m === '30m') setSlotIntervalMinutes(30);
                        if (m === '60m') setSlotIntervalMinutes(60);
                      }}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    >
                      <option value="30m">De 30 em 30 minutos</option>
                      <option value="60m">De 1 em 1 hora</option>
                      <option value="custom">Personalizado</option>
                    </select>
                    {slotIntervalMode === 'custom' && (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="number"
                          min={10}
                          max={180}
                          step={1}
                          value={slotIntervalMinutes}
                          onChange={(e) =>
                            setSlotIntervalMinutes(parseInt(e.target.value, 10) || 10)
                          }
                          className="w-20 px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
                        />
                        <span className="text-xs text-stone-500">min (10–180)</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Antecedência mínima (h)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={antecedenciaMinima}
                      onChange={(e) =>
                        setAntecedenciaMinima(Number(e.target.value) || 0)
                      }
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Fuso horário
                    </label>
                    <input
                      type="text"
                      value={fusoHorario}
                      onChange={(e) => setFusoHorario(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-stone-700 mb-2">
                    Duração padrão por tipo de compromisso (minutos)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        { key: 'aula', label: 'Aula' },
                        { key: 'day_use', label: 'Day Use' },
                        { key: 'locacao', label: 'Locação' },
                        { key: 'outros', label: 'Outros' },
                      ] as const
                    ).map((item) => (
                      <div key={item.key}>
                        <label className="block text-[11px] text-stone-500 mb-1">
                          {item.label}
                        </label>
                        <input
                          type="number"
                          min={15}
                          step={15}
                          value={duracaoPadrao[item.key]}
                          onChange={(e) =>
                            setDuracaoPadrao((prev) => ({
                              ...prev,
                              [item.key]: Number(e.target.value) || 60,
                            }))
                          }
                          className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* d) Integrações (status) */}
              <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                  <Plug className="w-4 h-4 text-amber-600" />
                  <span>Integrações (TP e GP)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-800">TotalPass (TP)</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                        Aguardando homologação
                      </span>
                    </div>
                    <input
                      type="text"
                      value={tpCodigo}
                      onChange={(e) => setTpCodigo(e.target.value)}
                      placeholder="ID / Código da unidade TP"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-800">
                        Wellhub / Gympass (GP)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                        Aguardando homologação
                      </span>
                    </div>
                    <input
                      type="text"
                      value={gpCodigo}
                      onChange={(e) => setGpCodigo(e.target.value)}
                      placeholder="ID / Código da unidade GP"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                    />
                  </div>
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

export function DadosArenaSection({
  arenaId,
  onOpenModal,
}: {
  arenaId: string;
  onOpenModal: () => void;
}) {
  const [resumo, setResumo] = useState<{
    nome_arena: string;
    whatsapp: string | null;
    email: string | null;
    slot_interval_minutes: number | null;
    fuso_horario: string | null;
  } | null>(null);

  const loadResumo = useCallback(async () => {
    const { data } = await neon
      .from('arena_settings')
      .select('nome_arena, whatsapp, email, slot_interval_minutes, fuso_horario')
      .eq('arena_id', arenaId)
      .limit(1)
      .single();
    if (data) setResumo(data);
  }, [arenaId]);

  useEffect(() => {
    loadResumo();
    window.addEventListener('q8-arena-updated', loadResumo);
    return () => window.removeEventListener('q8-arena-updated', loadResumo);
  }, [loadResumo]);

  return (
    <div className="rounded-2xl bg-white border border-stone-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-stone-900">
          {resumo?.nome_arena || 'Q8 Arena'}
        </h2>
        <p className="text-xs text-stone-500">
          WhatsApp: {resumo?.whatsapp || 'Não informado'} · E-mail:{' '}
          {resumo?.email || 'Não informado'}
        </p>
        <p className="text-xs text-stone-500">
          Intervalo da grade: {resumo?.slot_interval_minutes || 60} min · Fuso:{' '}
          {resumo?.fuso_horario || 'America/Sao_Paulo'}
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenModal}
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-950 font-bold text-sm transition cursor-pointer shrink-0"
      >
        <Pencil className="w-4 h-4" />
        Editar Dados da Arena
      </button>
    </div>
  );
}
