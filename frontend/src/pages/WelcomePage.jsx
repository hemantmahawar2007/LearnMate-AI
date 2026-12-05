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
  { num: '02', label: 'Identify Gaps', desc: 'Evidence-based weakness detection' },
  { num: '03', label: 'Explain', desc: 'Level-matched AI tutor guidance' },
  { num: '04', label: 'Practice', desc: 'Targeted revision plan & tasks' },
  { num: '05', label: 'Measure', desc: 'Track real improvement over time' },
];

const FEATURES = [
  {
    icon: MessageSquareText,
    title: 'Adaptive AI Tutor',
    desc: 'Explains concepts at Beginner, Intermediate, or Advanced depth with hint-first guidance.',
  },
  {
    icon: ClipboardCheck,
    title: 'Smart Diagnostic Quiz',
    desc: 'Generates 5 targeted questions with deterministic server-side grading and explanations.',
  },
  {
    icon: Target,
    title: 'Evidence-Based Weakness Detection',
    desc: 'Separates real conceptual gaps from insufficient data without inventing mastery.',
  },
  {
    icon: Compass,
    title: 'Personalized Learning Path',
    desc: 'Recommends what to study next based on actual quiz performance and daily study time.',
  },
];

export default function WelcomePage({ existingStudents, onStartOnboarding, onSelectStudent }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-3xl text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-300">
          <BrainCircuit className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
          <span>PromptWars x PWIOI — Adaptive Learning Companion</span>
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Learn what you actually need next,{' '}
          <span className="text-blue-400">backed by evidence.</span>
        </h1>

        <p className="mt-5 text-base leading-relaxed text-zinc-400 sm:text-lg">
          LearnMate goes beyond generic chatbot answers. It measures your understanding through
          short quizzes, isolates real knowledge gaps, adapts explanations to your level,
          and tracks measurable progress.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartOnboarding}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-white"
          >
            <span>Start Learning Setup</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section aria-label="Adaptive learning workflow" className="mt-14">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-4 transition hover:border-zinc-700"
            >
              <span className="text-xs font-semibold tracking-wider text-zinc-500">
                STEP {step.num}
              </span>
              <h2 className="mt-1 text-sm font-semibold text-zinc-100">{step.label}</h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Core capabilities" className="mt-12 grid gap-4 sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="flex items-start gap-4 rounded-xl border border-zinc-800/90 bg-[#11141b] p-5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-blue-400">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-zinc-400">{desc}</p>
            </div>
          </div>
        ))}
      </section>

      {existingStudents.length > 0 && (
        <section
          aria-label="Continue saved profile"
          className="mt-12 rounded-xl border border-zinc-800/90 bg-[#11141b] p-6"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <UserCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>Continue as a Saved Student</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {existingStudents.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectStudent(s)}
                className="flex flex-col items-start rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 text-left transition hover:border-zinc-600 hover:bg-zinc-900"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-semibold text-zinc-100">{s.name}</span>
                  <span className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                    {s.knowledge_level}
                  </span>
                </div>
                <span className="mt-1 text-xs text-zinc-400">{s.preferred_subject}</span>
                <span className="mt-2 line-clamp-1 text-xs text-zinc-500">{s.learning_goal}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
