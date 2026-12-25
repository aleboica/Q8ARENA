import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Sun,
  CalendarDays,
  Dumbbell,
  UserCheck,
  Users,
  DollarSign,
  ArrowLeftRight,
  Trophy,
} from 'lucide-react';

const profNav = [
  { to: '/prof', label: 'Hoje', icon: Sun, end: true },
  { to: '/prof/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/prof/turmas', label: 'Turmas', icon: Dumbbell },
  { to: '/prof/particulares', label: 'Particulares', icon: UserCheck },
  { to: '/prof/alunos', label: 'Alunos', icon: Users },
  { to: '/prof/financeiro', label: 'Financeiro', icon: DollarSign },
];

export function ProfLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-20">
      {/* Topo Q8 Prof */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-sky-500/25 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-amber-400/40 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <span className="text-base font-bold text-white block leading-none">
                Q8 Prof
              </span>
              <span className="text-[11px] text-sky-400 font-medium">
                Área do Professor
              </span>
            </div>
          </div>

          <Link
            to="/escolher"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/30 text-xs font-semibold text-amber-300 transition"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Trocar de área
          </Link>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6">
        {children}
      </main>

      {/* Navegação inferior (mobile-first) */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur border-t border-slate-800">
        <div className="max-w-3xl mx-auto grid grid-cols-6">
          {profNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-2.5 px-1 text-[11px] font-medium transition ${
                    isActive
                      ? 'text-sky-400 bg-sky-500/10'
                      : 'text-slate-400 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 mb-1" />
                <span className="truncate max-w-full">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
