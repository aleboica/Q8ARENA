import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useArena } from '@/hooks/useArena';
import { neon } from '@/lib/neon';
import { Plus, Search, Users, Loader2 } from 'lucide-react';

interface Aluno {
  id: string;
  nome: string;
  modalidades: string[] | null;
  niveis: Record<string, string> | null;
  origem_principal: string | null;
  plano_nome: string | null;
  ativo: boolean;
}

const MODALIDADES_LABEL: Record<string, string> = {
  beach_tennis: 'Beach Tennis',
  tenis: 'Tênis',
  padel: 'Padel',
  pickleball: 'Pickleball',
};

const ORIGEM_LABEL: Record<string, string> = {
  mensalista: 'Mensalista',
  totalpass: 'TotalPass',
  wellhub: 'Wellhub',
  avulso: 'Avulso',
};

export function AlunosPage() {
  const { arena, loading: arenaLoading } = useArena();
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroModalidade, setFiltroModalidade] = useState('todas');
  const [filtroOrigem, setFiltroOrigem] = useState('todas');

  useEffect(() => {
    let active = true;
    async function loadAlunos() {
      if (!arena) {
        if (!arenaLoading && active) setLoading(false);
        return;
      }
      try {
        const { data, error } = await neon
          .from('alunos')
          .select('id, nome, modalidades, niveis, origem_principal, plano_nome, ativo')
          .eq('arena_id', arena.id)
          .order('nome', { ascending: true });
        if (!error && data && active) {
          setAlunos(data as Aluno[]);
        }
      } catch (err) {
        console.error('Erro ao carregar alunos:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAlunos();
    return () => {
      active = false;
    };
  }, [arena, arenaLoading]);

  const alunosFiltrados = useMemo(() => {
    return alunos.filter((a) => {
      const matchNome = a.nome.toLowerCase().includes(busca.toLowerCase());
      const matchMod =
        filtroModalidade === 'todas' ||
        (a.modalidades ?? []).includes(filtroModalidade);
      const matchOrigem =
        filtroOrigem === 'todas' || a.origem_principal === filtroOrigem;
      return matchNome && matchMod && matchOrigem;
    });
  }, [alunos, busca, filtroModalidade, filtroOrigem]);

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Alunos</h1>
          <p className="text-sm text-stone-500 mt-1">
            Gerencie os alunos, modalidades, níveis e planos da arena
          </p>
        </div>

        <Link
          to="/arena/alunos/novo"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-semibold text-sm transition"
        >
          <Plus className="w-4 h-4" />
          Novo Aluno
        </Link>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aluno por nome..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
        </div>

        <select
          value={filtroModalidade}
          onChange={(e) => setFiltroModalidade(e.target.value)}
          className="px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        >
          <option value="todas">Todas as modalidades</option>
          <option value="beach_tennis">Beach Tennis</option>
          <option value="tenis">Tênis</option>
          <option value="padel">Padel</option>
          <option value="pickleball">Pickleball</option>
        </select>

        <select
          value={filtroOrigem}
          onChange={(e) => setFiltroOrigem(e.target.value)}
          className="px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        >
          <option value="todas">Todas as origens</option>
          <option value="mensalista">Mensalista</option>
          <option value="totalpass">TotalPass</option>
          <option value="wellhub">Wellhub</option>
          <option value="avulso">Avulso</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
        </div>
      ) : alunosFiltrados.length === 0 ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-12 text-center">
          <Users className="w-10 h-10 text-stone-400 mx-auto mb-3" />
          <p className="text-stone-700 font-medium">Nenhum aluno cadastrado ainda</p>
          <p className="text-sm text-stone-500 mt-1">
            Clique em "Novo Aluno" para cadastrar o primeiro aluno da arena.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {alunosFiltrados.map((aluno) => (
            <Link
              key={aluno.id}
              to={`/arena/alunos/${aluno.id}`}
              className="block rounded-2xl bg-white border border-stone-200 hover:border-emerald-500/40 p-5 transition"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <h3 className="font-semibold text-stone-900 truncate">{aluno.nome}</h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    aluno.ativo
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {aluno.ativo ? 'Ativo' : 'Inativo'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {(aluno.modalidades ?? []).length > 0 ? (
                  (aluno.modalidades ?? []).map((mod) => (
                    <span
                      key={mod}
                      className="px-2 py-0.5 rounded-md bg-stone-100 text-xs text-stone-700"
                    >
                      {MODALIDADES_LABEL[mod] || mod}
                      {aluno.niveis?.[mod] ? ` · ${aluno.niveis[mod]}` : ''}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-stone-500">Sem modalidade</span>
                )}
              </div>

              <div className="text-xs text-stone-500">
                Origem:{' '}
                <span className="text-stone-800 font-medium">
                  {ORIGEM_LABEL[aluno.origem_principal || 'mensalista'] ||
                    aluno.origem_principal}
                </span>
                {aluno.plano_nome ? ` · ${aluno.plano_nome}` : ''}
              </div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
