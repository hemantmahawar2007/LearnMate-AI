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
    <header className="sticky top-0 z-40 border-b border-[#23304F] bg-[#0B1020]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate(student ? 'dashboard' : 'welcome')}
          className="group flex items-center gap-3 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#397BFF]/40 bg-[#1B2740] text-[#35C8E8] transition group-hover:border-[#397BFF]">
            <BrainCircuit className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-sm font-semibold tracking-tight text-[#F4F7FF]">
              LearnMate AI
            </span>
            <span className="block text-[11px] font-medium text-[#7C8EB6]">
              Adaptive Learning Companion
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
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                    active
                      ? 'border border-[#397BFF]/45 bg-[#397BFF]/15 text-[#F4F7FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'border border-transparent text-[#96A6C8] hover:bg-[#141C30] hover:text-[#F4F7FF]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-[#35C8E8]' : 'text-[#7C8EB6]'}`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          <span
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
              aiMode === 'live'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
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
            {aiMode === 'live' ? 'Live Gemini' : 'Demo Mode'}
          </span>

          {student && (
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-2 rounded-xl border border-[#2C3E66] bg-[#141C30] px-3 py-1.5 text-xs font-medium text-[#F4F7FF] transition hover:border-[#397BFF]/50 hover:bg-[#1B2740]"
              aria-label="Edit student profile"
            >
              <UserCog className="h-3.5 w-3.5 text-[#35C8E8]" aria-hidden="true" />
              <span className="max-w-[110px] truncate">{student.name}</span>
              <span className="hidden rounded-md bg-[#1B2740] px-1.5 py-0.5 text-[10px] font-semibold text-[#96A6C8] sm:inline">
                {student.knowledge_level}
              </span>
            </button>
          )}

          {student && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-xl border border-[#23304F] bg-[#141C30] p-2 text-[#96A6C8] hover:text-white md:hidden"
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
          className="border-t border-[#23304F] bg-[#0B1020] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1.5">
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
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium ${
                    active
                      ? 'border border-[#397BFF]/40 bg-[#397BFF]/15 text-[#F4F7FF]'
                      : 'text-[#96A6C8] hover:bg-[#141C30] hover:text-[#F4F7FF]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-[#35C8E8]' : 'text-[#7C8EB6]'}`}
                    aria-hidden="true"
                  />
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
