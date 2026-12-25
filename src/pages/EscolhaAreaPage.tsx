import { Link } from 'react-router-dom';
import { Building2, UserCheck, Trophy, ArrowRight } from 'lucide-react';

export function EscolhaAreaPage() {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-3xl">
        <div className="flex flex-col items-center mb-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-center mb-3">
            <Trophy className="w-6 h-6 text-amber-600" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
            Escolha como deseja entrar no Q8
          </h1>
          <p className="text-sm text-stone-500 mt-1.5">
            Você pode trocar de área a qualquer momento
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            to="/arena"
            className="group rounded-2xl bg-white border border-stone-200 hover:border-amber-400 p-7 transition flex flex-col justify-between shadow-sm"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-5">
                <Building2 className="w-6 h-6 text-emerald-700" />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                Q8 Arena
              </span>
              <h2 className="text-2xl font-bold text-stone-900 mt-1">Sou Arena</h2>
              <p className="text-sm text-stone-500 mt-2 leading-relaxed">
                Gestão da arena, grade de quadras, turmas, alunos, professores, financeiro e torneios.
              </p>
            </div>
            <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-stone-900 group-hover:translate-x-1 transition">
              Entrar como Arena
              <ArrowRight className="w-4 h-4 text-amber-600" />
            </div>
          </Link>

          <Link
            to="/prof"
            className="group rounded-2xl bg-white border border-stone-200 hover:border-sky-400 p-7 transition flex flex-col justify-between shadow-sm"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center mb-5">
                <UserCheck className="w-6 h-6 text-sky-700" />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                Q8 Prof
              </span>
              <h2 className="text-2xl font-bold text-stone-900 mt-1">Sou Professor</h2>
              <p className="text-sm text-stone-500 mt-2 leading-relaxed">
                Minha agenda única, turmas na arena, alunos particulares, pacotes e financeiro.
              </p>
            </div>
            <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-stone-900 group-hover:translate-x-1 transition">
              Entrar como Professor
              <ArrowRight className="w-4 h-4 text-sky-600" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
