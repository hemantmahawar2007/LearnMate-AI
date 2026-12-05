import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Eye,
  MessageSquareText,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import DemoBanner from '../components/DemoBanner';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage({
  dashboard,
  onNavigate,
  onStartQuizForTopic,
  onOpenTutorForTopic,
  onViewQuizSolutions,
}) {
  const { student, weakness_report: report, learning_path: path, demo_notice: demoNotice } =
    dashboard;

  const nextAction = path?.next_recommended_action;
  const hasDemoAttempts = report.recent_attempts.some((a) => a.mode === 'demo');
  const scorePct = report.average_score_pct ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <DemoBanner message={demoNotice} />

      {/* Hero Section with Subtle Blue Gradient */}
      <section className="lm-hero p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#397BFF]/40 bg-[#397BFF]/15 px-3 py-1 font-medium text-[#8BB4FF]">
                <Award className="h-3.5 w-3.5 text-[#35C8E8]" aria-hidden="true" />
                {student.knowledge_level} Level
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2C3E66] bg-[#1B2740] px-3 py-1 text-[#96A6C8]">
                <Clock className="h-3.5 w-3.5 text-[#35C8E8]" aria-hidden="true" />
                {student.daily_study_minutes} min/day
              </span>
              <span className="rounded-full border border-[#2C3E66] bg-[#1B2740] px-3 py-1 text-[#96A6C8]">
                {student.preferred_subject}
              </span>
            </div>

            <h1 className="mt-3.5 text-2xl font-bold tracking-tight text-[#F4F7FF] sm:text-3xl">
              Welcome back, {student.name}
            </h1>
            <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-sm text-[#B7C5E3]">
              <span className="font-semibold text-[#35C8E8]">Learning Goal:</span>
              <span>{student.learning_goal}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="lm-btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Take a 5-Question Quiz</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="lm-btn-secondary inline-flex items-center gap-2 px-4 py-3 text-sm"
            >
              <MessageSquareText className="h-4 w-4 text-violet-300" aria-hidden="true" />
              <span>Ask AI Tutor</span>
            </button>
          </div>
        </div>

        {/* Clean 3-Step Workflow Bar */}
        <div className="mt-6 grid gap-2 border-t border-[#263861] pt-4 text-xs text-[#96A6C8] sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#397BFF]/20 font-semibold text-[#6DA2FF]">
              1
            </span>
            <span>Take a short 5-question quiz</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#35C8E8]/20 font-semibold text-[#35C8E8]">
              2
            </span>
            <span>Review missed topics &amp; solutions</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 font-semibold text-violet-300">
              3
            </span>
            <span>Learn step by step with AI Tutor</span>
          </div>
        </div>
      </section>

      {/* Engaging Metric Cards with Icons & Visual Progress */}
      <section aria-label="Your progress summary" className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#7C8EB6]">
            Your Progress (All Saved Quizzes)
          </h2>
          {hasDemoAttempts && (
            <span className="text-xs text-amber-300/90">
              Includes your saved Demo Quiz scores
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Average Score */}
          <div className="lm-card-interactive p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#96A6C8]">Average Score</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#397BFF]/15 text-[#397BFF]">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-[#F4F7FF]">
              {report.average_score_pct !== null ? `${report.average_score_pct}%` : '—'}
            </p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1B2740]">
              <div
                className="h-full rounded-full bg-[#397BFF] transition-all duration-300"
                style={{ width: `${Math.min(100, scorePct)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#7C8EB6]">
              {report.total_attempts > 0
                ? `${report.total_questions_answered} questions graded`
                : 'No quizzes taken yet'}
            </p>
          </div>

          {/* Card 2: Quizzes Done */}
          <div className="lm-card-interactive p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#96A6C8]">Quizzes Completed</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#35C8E8]/15 text-[#35C8E8]">
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-[#F4F7FF]">
              {report.total_attempts}
            </p>
            <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`h-1.5 flex-1 rounded-full ${
                    report.total_attempts >= n ? 'bg-[#35C8E8]' : 'bg-[#1B2740]'
                  }`}
                />
              ))}
            </div>
            <p className="mt-2 text-xs text-[#7C8EB6]">5 questions per quiz</p>
          </div>

          {/* Card 3: Topics to Practice */}
          <div className="lm-card-interactive p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#96A6C8]">Topics to Practice</span>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  report.weaknesses.length > 0
                    ? 'bg-rose-500/15 text-rose-300'
                    : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {report.weaknesses.length > 0 ? (
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-[#F4F7FF]">
              {report.weaknesses.length}
            </p>
            <p className="mt-3 text-xs text-[#96A6C8]">
              {report.weaknesses.length > 0
                ? 'Topics below 60% accuracy'
                : report.total_attempts > 0
                  ? 'No weak topics detected'
                  : 'Complete a quiz to detect gaps'}
            </p>
          </div>

          {/* Card 4: Study Plan Progress */}
          <div className="lm-card-interactive p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#96A6C8]">Study Plan Tasks</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-[#F4F7FF]">
              {path.completed_count} / {path.total_count}
            </p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1B2740]">
              <div
                className="h-full rounded-full bg-[#35C8E8] transition-all duration-300"
                style={{ width: `${path.completion_pct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#7C8EB6]">{path.completion_pct}% completed</p>
          </div>
        </div>
      </section>

      {/* Recommended Next Step with Stronger Hierarchy */}
      <section className="lm-card mt-6 border-l-4 border-l-[#397BFF] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#397BFF]/35 bg-[#397BFF]/12 px-3 py-1 text-xs font-semibold text-[#8BB4FF]">
            <Sparkles className="h-3.5 w-3.5 text-[#35C8E8]" aria-hidden="true" />
            <span>Recommended Next Step</span>
          </div>
          {nextAction && (
            <StatusBadge variant={nextAction.priority}>{nextAction.priority} Priority</StatusBadge>
          )}
        </div>

        {nextAction ? (
          <div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#F4F7FF]">
                {nextAction.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#96A6C8]">
                {nextAction.rationale}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-[#1B2740] px-2.5 py-1 font-medium text-[#35C8E8]">
                  {nextAction.subject}
                </span>
                <span className="rounded-md bg-[#1B2740] px-2.5 py-1 text-[#96A6C8]">
                  {nextAction.topic}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#1B2740] px-2.5 py-1 text-[#96A6C8]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  ~{nextAction.estimated_minutes} min
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2.5">
              {nextAction.action_type === 'tutor' ? (
                <button
                  type="button"
                  onClick={() =>
                    onOpenTutorForTopic(
                      nextAction.subject,
                      nextAction.topic,
                      nextAction.practice_prompt
                    )
                  }
                  className="lm-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
                >
                  <span>Start with AI Tutor</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartQuizForTopic(nextAction.subject, nextAction.topic)}
                  className="lm-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
                >
                  <span>Start Recommended Quiz</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('learning-path')}
                className="lm-btn-secondary px-4 py-2.5 text-sm"
              >
                View Study Plan
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#96A6C8]">
              All study plan tasks are complete! Take a new quiz anytime to discover what to tackle
              next.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="lm-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
            >
              <span>Take a Quiz</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Bottom 2-Column Premium Product Cards */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Topics to Practice */}
        <section className="lm-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FF]">Topics to Practice</h2>
              <p className="text-xs text-[#7C8EB6]">Areas that scored under 60%</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('weakness')}
              className="text-xs font-semibold text-[#35C8E8] transition hover:text-[#7AE0F5]"
            >
              View Progress →
            </button>
          </div>

          {report.weaknesses.length === 0 ? (
            <div className="lm-elevated mt-4 border-dashed p-6 text-center text-sm text-[#96A6C8]">
              {report.total_attempts === 0
                ? 'Take your first 5-question quiz and we will highlight any tricky topics here.'
                : 'No weak topics right now. Keep taking quizzes to test new topics.'}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {report.weaknesses.map((w) => {
                const latestQuizId = report.recent_attempts.find(
                  (a) => a.subject === w.subject && a.topic === w.topic
                )?.quiz_id;
                return (
                  <div key={`${w.subject}-${w.topic}`} className="lm-elevated p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-medium text-[#35C8E8]">{w.subject}</span>
                        <h3 className="text-sm font-semibold text-[#F4F7FF]">{w.topic}</h3>
                      </div>
                      <StatusBadge variant="weakness">{w.accuracy_pct}%</StatusBadge>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#96A6C8]">
                      {w.struggle_summary || `${w.correct_count}/${w.questions_answered} correct`}
                    </p>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenTutorForTopic(w.subject, w.topic)}
                        className="lm-btn-primary px-3 py-1.5 text-xs"
                      >
                        Learn with AI Tutor
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartQuizForTopic(w.subject, w.topic)}
                        className="lm-btn-secondary px-3 py-1.5 text-xs"
                      >
                        Retry Quiz
                      </button>
                      {latestQuizId && onViewQuizSolutions && (
                        <button
                          type="button"
                          onClick={() => onViewQuizSolutions(latestQuizId)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#35C8E8]/35 bg-[#35C8E8]/10 px-3 py-1.5 text-xs font-medium text-[#7AE0F5] transition hover:bg-[#35C8E8]/20"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View Solutions</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Your Recent Quizzes */}
        <section className="lm-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FF]">Your Recent Quizzes</h2>
              <p className="text-xs text-[#7C8EB6]">Click Solutions to review answers</p>
            </div>
            <span className="rounded-full border border-[#2C3E66] bg-[#1B2740] px-2.5 py-0.5 text-xs font-medium text-[#96A6C8]">
              {report.total_attempts} saved
            </span>
          </div>

          {report.recent_attempts.length === 0 ? (
            <div className="lm-elevated mt-4 flex flex-col items-center justify-center border-dashed p-6 text-center">
              <BookOpen className="h-7 w-7 text-[#35C8E8]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[#F4F7FF]">No quizzes taken yet.</p>
              <p className="mt-1 text-xs text-[#96A6C8]">
                Start with an Easy 5-question quiz to build your baseline.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="lm-btn-primary mt-4 px-4 py-2 text-xs"
              >
                Start First Quiz
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {report.recent_attempts.slice(0, 5).map((attempt) => (
                <div
                  key={attempt.attempt_id}
                  className="lm-elevated flex items-center justify-between gap-3 px-4 py-3 transition hover:border-[#397BFF]/45"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#F4F7FF]">{attempt.topic}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#96A6C8]">
                      <span>{attempt.subject}</span>
                      <span>•</span>
                      <span>{attempt.difficulty}</span>
                      <span>•</span>
                      <span className="text-[#7C8EB6]">
                        {attempt.mode === 'demo' ? 'Demo Quiz' : 'Live AI'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="tabular-nums text-right">
                      <div className="text-sm font-bold text-[#F4F7FF]">
                        {attempt.score}/{attempt.total_questions}
                      </div>
                      <div
                        className={`text-xs font-semibold ${
                          attempt.percentage >= 80
                            ? 'text-emerald-400'
                            : attempt.percentage >= 60
                              ? 'text-amber-300'
                              : 'text-rose-400'
                        }`}
                      >
                        {attempt.percentage}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onViewQuizSolutions && onViewQuizSolutions(attempt.quiz_id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/12 px-3 py-1.5 text-xs font-semibold text-[#8BB4FF] transition hover:bg-[#397BFF]/25 hover:text-white"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Solutions</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
