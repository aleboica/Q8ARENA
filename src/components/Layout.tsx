import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useArena } from '@/hooks/useArena';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  GraduationCap,
  Package,
  DollarSign,
  Trophy,
  Plug,
  Settings,
  ArrowLeftRight,
  Menu,
  X,
} from 'lucide-react';

const navItems = [
  { to: '/arena', label: 'Hoje na Arena', icon: LayoutDashboard, end: true },
  { to: '/arena/agenda', label: 'Grade de Quadras', icon: CalendarDays },
  { to: '/arena/calendario', label: 'Calendário', icon: CalendarDays },
  { to: '/arena/alunos', label: 'Alunos', icon: Users },
  { to: '/arena/professores', label: 'Professores', icon: GraduationCap },
  { to: '/arena/planos', label: 'Planos e Pacotes', icon: Package },
  { to: '/arena/financeiro', label: 'Financeiro', icon: DollarSign },
  { to: '/arena/torneios', label: 'Torneios', icon: Trophy },
  { to: '/arena/integracoes', label: 'Integrações', icon: Plug },
  { to: '/arena/configuracoes', label: 'Configurações', icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { arena } = useArena();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-5 py-5 border-b border-stone-200">
        <div className="flex items-center gap-3">
          {arena?.logo_url ? (
            <img
              src={arena.logo_url}
              alt={arena.nome}
              className="w-9 h-9 rounded-xl object-cover border border-amber-300"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-amber-600" />
            </div>
          )}
          <div>
            <span className="text-lg font-bold text-stone-900 tracking-tight block leading-none">
              {arena?.nome || 'Q8 Arena'}
            </span>
            <span className="text-[11px] text-stone-500 font-medium">
              Gestão da Arena
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-stone-500 hover:text-stone-900"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-amber-50 text-stone-900 border border-amber-300 font-semibold'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-stone-200">
        <Link
          to="/escolher"
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-200 text-sm font-semibold text-stone-700 transition"
        >
          <ArrowLeftRight className="w-4 h-4 text-amber-600" />
          Trocar de área
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-stone-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 bg-white border-r border-stone-200 h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-stone-200 sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-600" />
            <span className="font-bold text-stone-900">Q8 Arena</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/escolher"
              className="px-2.5 py-1.5 rounded-lg bg-stone-100 border border-stone-200 text-xs font-medium text-stone-700"
            >
              Trocar de área
            </Link>
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-lg bg-stone-100 text-stone-700"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
