import { ProfLayout } from '@/components/ProfLayout';

export function ProfHojePage() {
  const aulasHoje = [
    {
      horario: '07:00 - 08:00',
      titulo: 'Turma Beach Tennis Intermediário',
      local: 'Arena Q8 Praia · Quadra 1',
      tipo: 'Turma da Arena',
      cor: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    },
    {
      horario: '08:30 - 09:30',
      titulo: 'Aula Particular — Lucas Mendes',
      local: 'Arena Q8 Praia · Quadra 3',
      tipo: 'Particular na Arena',
      cor: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    },
    {
      horario: '18:00 - 19:00',
      titulo: 'Aula Particular — Marina Costa',
      local: 'Condomínio Jardins · Quadra Externa',
      tipo: 'Particular Fora',
      cor: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    },
  ];

  return (
    <ProfLayout>
      <h1 className="text-2xl font-bold text-white">Hoje</h1>
      <p className="text-sm text-slate-400 mt-1 mb-5">
        Suas aulas do dia em ordem cronológica
      </p>
      <div className="space-y-3">
        {aulasHoje.map((a, i) => (
          <div
            key={i}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-amber-400">{a.horario}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs border ${a.cor}`}>
                {a.tipo}
              </span>
            </div>
            <h2 className="text-base font-semibold text-white">{a.titulo}</h2>
            <p className="text-xs text-slate-400">{a.local}</p>
          </div>
        ))}
      </div>
    </ProfLayout>
  );
}

export function ProfAgendaPage() {
  return (
    <ProfLayout>
      <h1 className="text-2xl font-bold text-white">Agenda Única</h1>
      <p className="text-sm text-slate-400 mt-1 mb-5">
        Turmas da arena e aulas particulares dentro e fora, sem choque de horário
      </p>
      <div className="flex flex-wrap gap-2 mb-5 text-xs">
        <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          Turma da Arena
        </span>
        <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
          Particular na Arena
        </span>
        <span className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
          Particular Fora da Arena
        </span>
      </div>
      <div className="space-y-3">
        <div className="rounded-2xl bg-slate-900 border-l-4 border-emerald-400 p-4">
          <p className="text-xs text-slate-400">Segunda · 07:00 - 08:00</p>
          <p className="text-sm font-semibold text-white mt-0.5">
            Beach Tennis Iniciante · Arena Q8 Praia
          </p>
        </div>
        <div className="rounded-2xl bg-slate-900 border-l-4 border-amber-400 p-4">
          <p className="text-xs text-slate-400">Segunda · 09:00 - 10:00</p>
          <p className="text-sm font-semibold text-white mt-0.5">
            Particular — Rafael Souza · Arena Q8 Praia (Quadra 2)
          </p>
        </div>
        <div className="rounded-2xl bg-slate-900 border-l-4 border-sky-400 p-4">
          <p className="text-xs text-slate-400">Terça · 19:00 - 20:00</p>
          <p className="text-sm font-semibold text-white mt-0.5">
            Particular — Condomínio Alpha (Fora da Arena)
          </p>
        </div>
      </div>
    </ProfLayout>
  );
}

export function ProfTurmasPage() {
  const turmas = [
    { nome: 'Beach Tennis Iniciante', horario: 'Seg/Qua 07:00', alunos: '8/8' },
    { nome: 'Beach Tennis Intermediário', horario: 'Ter/Qui 18:00', alunos: '6/8' },
  ];
  return (
    <ProfLayout>
      <h1 className="text-2xl font-bold text-white">Turmas na Arena</h1>
      <p className="text-sm text-slate-400 mt-1 mb-5">
        Turmas sob sua responsabilidade na arena
      </p>
      <div className="space-y-3">
        {turmas.map((t, i) => (
          <div key={i} className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <h2 className="text-base font-semibold text-white">{t.nome}</h2>
            <p className="text-xs text-slate-400 mt-1">
              {t.horario} · Alunos: {t.alunos}
            </p>
          </div>
        ))}
      </div>
    </ProfLayout>
  );
}

export function ProfParticularesPage() {
  const particulares = [
    { nome: 'Lucas Mendes', pacote: 'Pacote 8 aulas', creditos: 5 },
    { nome: 'Marina Costa', pacote: 'Pacote 4 aulas', creditos: 2 },
  ];
  return (
    <ProfLayout>
      <h1 className="text-2xl font-bold text-white">Particulares</h1>
      <p className="text-sm text-slate-400 mt-1 mb-5">
        Seus alunos particulares, pacotes e créditos restantes
      </p>
      <div className="space-y-3">
        {particulares.map((p, i) => (
          <div
            key={i}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between"
          >
            <div>
              <h2 className="text-base font-semibold text-white">{p.nome}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{p.pacote}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 text-xs font-semibold">
              {p.creditos} créditos
            </span>
          </div>
        ))}
      </div>
    </ProfLayout>
  );
}

export function ProfAlunosPage() {
  return (
    <ProfLayout>
      <h1 className="text-2xl font-bold text-white">Meus Alunos</h1>
      <p className="text-sm text-slate-400 mt-1 mb-5">
        Separados por origem: alunos da arena e alunos particulares
      </p>
      <div className="space-y-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <h2 className="text-sm font-semibold text-emerald-400 mb-2">
            Alunos da Arena
          </h2>
          <p className="text-sm text-slate-300">Camila Rocha · Beach Tennis</p>
          <p className="text-sm text-slate-300 mt-1">Bruno Lima · Padel</p>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <h2 className="text-sm font-semibold text-sky-400 mb-2">
            Alunos Particulares
          </h2>
          <p className="text-sm text-slate-300">Lucas Mendes · Beach Tennis</p>
          <p className="text-sm text-slate-300 mt-1">Marina Costa · Tênis</p>
        </div>
      </div>
    </ProfLayout>
  );
}

export function ProfFinanceiroPage() {
  return (
    <ProfLayout>
      <h1 className="text-2xl font-bold text-white">Financeiro do Professor</h1>
      <p className="text-sm text-slate-400 mt-1 mb-5">
        Repasses da arena e ganhos particulares separados
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-5">
          <span className="text-xs text-slate-400">Repasse da Arena (Mês)</span>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            R$ 2.450,00
          </div>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-sky-500/30 p-5">
          <span className="text-xs text-slate-400">Aulas Particulares (Mês)</span>
          <div className="text-2xl font-bold text-sky-400 mt-1">
            R$ 1.800,00
          </div>
        </div>
      </div>
    </ProfLayout>
  );
}
