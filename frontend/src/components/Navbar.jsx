import React, { useState } from 'react';
import {
  BrainCircuit,
  LayoutDashboard,
  ClipboardCheck,
  Target,
  Compass,
  MessageSquareText,
  UserCog,
  Menu,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'quiz', label: 'Quiz', icon: ClipboardCheck },
  { id: 'weakness', label: 'Progress', icon: Target },
  { id: 'learning-path', label: 'Study Plan', icon: Compass },
  { id: 'tutor', label: 'AI Tutor', icon: MessageSquareText },
];

export default function Navbar({
  currentView,
  onNavigate,
  student,
  aiMode,
  onEditProfile,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#0b0d13]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate(student ? 'dashboard' : 'welcome')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-100">
            <BrainCircuit className="h-4 w-4 text-blue-400" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-sm font-semibold tracking-tight text-zinc-100">
              LearnMate
            </span>
            <span className="block text-[11px] text-zinc-500">
              Adaptive Study Companion
            </span>
          </div>
        </button>

        {student && (
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = currentView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-zinc-800/90 text-white'
                      : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          <span
            className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${
              aiMode === 'live'
                ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/30'
            }`}
            title={
              aiMode === 'live'
                ? 'Connected to Google Gemini API'
                : 'Demo Mode active (GEMINI_API_KEY unavailable)'
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                aiMode === 'live' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {aiMode === 'live' ? 'Live Gemini AI' : 'Demo Mode'}
          </span>

          {student && (
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
              aria-label="Edit student profile"
            >
              <UserCog className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span className="max-w-[110px] truncate">{student.name}</span>
              <span className="hidden rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400 sm:inline">
                {student.knowledge_level}
              </span>
            </button>
          )}

          {student && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-lg border border-zinc-800 p-2 text-zinc-300 hover:bg-zinc-800 md:hidden"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {student && mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-zinc-800/80 bg-[#0b0d13] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = currentView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onNavigate(id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
