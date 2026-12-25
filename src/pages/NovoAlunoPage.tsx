import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useArena } from '@/hooks/useArena';
import { neon } from '@/lib/neon';
import { ArrowLeft, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

type TabKey = 'pessoal' | 'esportivo' | 'saude';

const MODALIDADES = [
  { id: 'beach_tennis', label: 'Beach Tennis' },
  { id: 'tenis', label: 'Tênis' },
  { id: 'padel', label: 'Padel' },
  { id: 'pickleball', label: 'Pickleball' },
];

const NIVEIS = ['iniciante', 'intermediario', 'avancado'];

export function NovoAlunoPage() {
  const { arena } = useArena();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>('pessoal');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Aba 1 — Pessoal
  const [nome, setNome] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [sexo, setSexo] = useState('');
  const [telefone, setTelefone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');

  // Aba 2 — Esportivo & Plano
  const [modalidades, setModalidades] = useState<string[]>([]);
  const [niveis, setNiveis] = useState<Record<string, string>>({});
  const [origemPrincipal, setOrigemPrincipal] = useState('mensalista');
  const [planoNome, setPlanoNome] = useState('');
  const [creditosIniciais, setCreditosIniciais] = useState('0');

  // Aba 3 — Saúde & Observações
  const [restricoesFisicas, setRestricoesFisicas] = useState('');
  const [contatoEmergencia, setContatoEmergencia] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const idadeCalculada = useMemo(() => {
    if (!dataNascimento) return null;
    const hoje = new Date();
    const nasc = new Date(`${dataNascimento}T00:00:00`);
    let idade = hoje.getFullYear() - nasc.getFullYear();
    const m = hoje.getMonth() - nasc.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) {
      idade--;
    }
    return idade >= 0 ? idade : null;
  }, [dataNascimento]);

  function toggleModalidade(id: string) {
    setModalidades((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((m) => m !== id);
        return next;
      }
      if (!niveis[id]) {
        setNiveis((n) => ({ ...n, [id]: 'iniciante' }));
      }
      return [...prev, id];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!nome.trim()) {
      setError('O nome completo é obrigatório.');
      setActiveTab('pessoal');
      return;
    }
    if (!arena) {
      setError('Arena não encontrada. Tente recarregar a página.');
      return;
    }

    setSaving(true);
    try {
      const { data, error: insertError } = await neon
        .from('alunos')
        .insert({
          arena_id: arena.id,
          nome: nome.trim(),
          data_nascimento: dataNascimento || null,
          sexo: sexo || null,
          telefone: telefone || null,
          whatsapp: whatsapp || null,
          email: email || null,
          modalidades,
          niveis,
          origem_principal: origemPrincipal,
          plano_nome: planoNome || null,
          creditos_disponiveis: Number(creditosIniciais) || 0,
          restricoes_fisicas: restricoesFisicas || null,
          contato_emergencia: contatoEmergencia || null,
          observacoes: observacoes || null,
          ativo: true,
        })
        .select('id')
        .single();

      if (insertError) {
        throw new Error(insertError.message);
      }

      setSuccess('Aluno cadastrado com sucesso!');
      const novoId = (data as { id: string }).id;
      setTimeout(() => {
        navigate(`/arena/alunos/${novoId}`, { replace: true });
      }, 600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar aluno.');
    } finally {
      setSaving(false);
    }
  }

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
        <h1 className="text-2xl font-bold text-stone-900">Novo Aluno</h1>
        <p className="text-sm text-stone-500 mt-1">
          Preencha os dados do aluno nas 3 abas abaixo
        </p>
      </div>

      {error && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-stone-200 overflow-hidden"
      >
        {/* Tabs */}
        <div className="flex border-b border-stone-200 overflow-x-auto">
          {(
            [
              { key: 'pessoal', label: '1. Pessoal' },
              { key: 'esportivo', label: '2. Esportivo & Plano' },
              { key: 'saude', label: '3. Saúde & Observações' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition cursor-pointer ${
                activeTab === tab.key
                  ? 'border-emerald-400 text-emerald-400 bg-emerald-500/5'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-5">
          {activeTab === 'pessoal' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Nome completo *
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Maria Clara Silva"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Data de nascimento{' '}
                  {idadeCalculada !== null && (
                    <span className="text-emerald-400 text-xs ml-1">
                      ({idadeCalculada} anos)
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Sexo
                </label>
                <select
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                >
                  <option value="">Selecione...</option>
                  <option value="Feminino">Feminino</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Outro">Outro</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Telefone
                </label>
                <input
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  WhatsApp
                </label>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aluno@email.com"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>
          )}

          {activeTab === 'esportivo' && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Modalidades praticadas e nível
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {MODALIDADES.map((mod) => {
                    const checked = modalidades.includes(mod.id);
                    return (
                      <div
                        key={mod.id}
                        className={`p-3.5 rounded-xl border transition ${
                          checked
                            ? 'bg-emerald-500/10 border-emerald-500/40'
                            : 'bg-stone-50 border-stone-200'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleModalidade(mod.id)}
                            className="accent-emerald-500 w-4 h-4"
                          />
                          <span className="text-sm font-medium text-stone-900">
                            {mod.label}
                          </span>
                        </label>
                        {checked && (
                          <select
                            value={niveis[mod.id] || 'iniciante'}
                            onChange={(e) =>
                              setNiveis((n) => ({ ...n, [mod.id]: e.target.value }))
                            }
                            className="mt-2.5 w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-stone-800"
                          >
                            {NIVEIS.map((nv) => (
                              <option key={nv} value={nv}>
                                Nível: {nv.charAt(0).toUpperCase() + nv.slice(1)}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">
                    Origem principal
                  </label>
                  <select
                    value={origemPrincipal}
                    onChange={(e) => setOrigemPrincipal(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  >
                    <option value="mensalista">Mensalista</option>
                    <option value="totalpass">TotalPass</option>
                    <option value="wellhub">Wellhub</option>
                    <option value="avulso">Avulso</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">
                    Nome do plano / pacote
                  </label>
                  <input
                    type="text"
                    value={planoNome}
                    onChange={(e) => setPlanoNome(e.target.value)}
                    placeholder="Ex: Mensal 2x/semana"
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">
                    Créditos iniciais
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={creditosIniciais}
                    onChange={(e) => setCreditosIniciais(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'saude' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Restrições físicas ou lesões
                </label>
                <textarea
                  rows={3}
                  value={restricoesFisicas}
                  onChange={(e) => setRestricoesFisicas(e.target.value)}
                  placeholder="Ex: Dor no ombro direito, evitar sobrecarga..."
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Contato de emergência
                </label>
                <input
                  type="text"
                  value={contatoEmergencia}
                  onChange={(e) => setContatoEmergencia(e.target.value)}
                  placeholder="Nome e telefone"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Observações gerais
                </label>
                <textarea
                  rows={3}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Preferências de horário, parceiro de dupla, etc."
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-3">
          <Link
            to="/arena/alunos"
            className="px-4 py-2 rounded-xl border border-stone-200 text-sm text-stone-700 hover:bg-stone-100 transition"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-stone-950 font-semibold text-sm transition inline-flex items-center gap-2 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Salvar Aluno
          </button>
        </div>
      </form>
    </Layout>
  );
}
