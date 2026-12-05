import React from 'react';
import {
  ArrowRight,
  BrainCircuit,
  ClipboardCheck,
  Compass,
  MessageSquareText,
  Target,
  UserCheck,
} from 'lucide-react';

const STEPS = [
  { num: '01', label: 'Assess', desc: 'Take a 5-question diagnostic quiz' },
  { num: '02', label: 'Spot Gaps', desc: 'Evidence-based weakness detection' },
  { num: '03', label: 'Explain', desc: 'Level-matched AI tutor guidance' },
  { num: '04', label: 'Practice', desc: 'Targeted revision plan & tasks' },
  { num: '05', label: 'Measure', desc: 'Track real improvement over time' },
];

const FEATURES = [
  {
    icon: MessageSquareText,
    title: 'Adaptive AI Tutor',
    desc: 'Explains concepts at Beginner, Intermediate, or Advanced depth with hint-first guidance.',
    accent: 'text-violet-300 bg-violet-500/15 border-violet-500/30',
  },
  {
    icon: ClipboardCheck,
    title: 'Smart Diagnostic Quiz',
    desc: 'Generates 5 targeted questions with deterministic server-side grading and explanations.',
    accent: 'text-[#397BFF] bg-[#397BFF]/15 border-[#397BFF]/30',
  },
  {
    icon: Target,
    title: 'Evidence-Based Progress',
    desc: 'Separates real conceptual gaps from insufficient data without inventing mastery.',
    accent: 'text-[#35C8E8] bg-[#35C8E8]/15 border-[#35C8E8]/30',
  },
  {
    icon: Compass,
    title: 'Personalized Study Plan',
    desc: 'Recommends what to study next based on actual quiz performance and daily study time.',
    accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
  },
];

export default function WelcomePage({ existingStudents, onStartOnboarding, onSelectStudent }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <section className="lm-hero mx-auto max-w-4xl px-6 py-10 text-center sm:px-10 sm:py-12">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#397BFF]/35 bg-[#397BFF]/12 px-3.5 py-1.5 text-xs font-medium text-[#8BB4FF]">
          <BrainCircuit className="h-3.5 w-3.5 text-[#35C8E8]" aria-hidden="true" />
          <span>PromptWars x PWIOI — Adaptive Learning Companion</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-[#F4F7FF] sm:text-5xl">
          Learn what you actually need next,{' '}
          <span className="text-[#35C8E8]">backed by evidence.</span>
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#96A6C8] sm:text-lg">
          LearnMate AI goes beyond generic chatbot answers. It measures your understanding through
          short quizzes, isolates real knowledge gaps, adapts explanations to your level, and
          tracks measurable progress.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartOnboarding}
            className="lm-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm"
          >
            <span>Start Learning Setup</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section aria-label="Adaptive learning workflow" className="mt-10">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step) => (
            <div key={step.num} className="lm-card-interactive p-4">
              <span className="text-xs font-semibold tracking-wider text-[#35C8E8]">
                STEP {step.num}
              </span>
              <h2 className="mt-1 text-sm font-semibold text-[#F4F7FF]">{step.label}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#96A6C8]">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Core capabilities" className="mt-10 grid gap-4 sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, title, desc, accent }) => (
          <div key={title} className="lm-card flex items-start gap-4 p-5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accent}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F4F7FF]">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#96A6C8]">{desc}</p>
            </div>
          </div>
        ))}
      </section>

      {existingStudents.length > 0 && (
        <section aria-label="Continue saved profile" className="lm-card mt-10 p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F7FF]">
            <UserCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>Continue as a Saved Student</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {existingStudents.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectStudent(s)}
                className="lm-elevated flex flex-col items-start p-4 text-left transition hover:border-[#397BFF]/60 hover:bg-[#223150]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="font-semibold text-[#F4F7FF]">{s.name}</span>
                  <span className="rounded-full border border-[#397BFF]/35 bg-[#397BFF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8BB4FF]">
                    {s.knowledge_level}
                  </span>
                </div>
                <span className="mt-1 text-xs text-[#35C8E8]">{s.preferred_subject}</span>
                <span className="mt-2 line-clamp-1 text-xs text-[#96A6C8]">{s.learning_goal}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
