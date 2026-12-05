import React from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Clock,
  MessageSquareText,
  Sparkles,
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <DemoBanner message={demoNotice} />

      {/* Welcome Header */}
      <section className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md border border-zinc-700 bg-zinc-800/80 px-2.5 py-0.5 font-medium text-zinc-200">
                {student.knowledge_level}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-zinc-400">
                <Clock className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                {student.daily_study_minutes} min/day
              </span>
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-zinc-400">
                {student.preferred_subject}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Hi, {student.name}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">Goal: {student.learning_goal}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Take a 5-Question Quiz</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-800"
            >
              <MessageSquareText className="h-4 w-4 text-blue-400" aria-hidden="true" />
              <span>Ask AI Tutor</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-zinc-800/80 pt-4 text-xs text-zinc-500">
          <span>
            <strong className="text-zinc-300">1.</strong> Take a quick quiz
          </span>
          <span>→</span>
          <span>
            <strong className="text-zinc-300">2.</strong> Check what you missed
          </span>
          <span>→</span>
          <span>
            <strong className="text-zinc-300">3.</strong> Practice with AI Tutor
          </span>
        </div>
      </section>

      {/* Progress Summary */}
      <section aria-label="Your progress summary" className="mt-6">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Your Progress (All Quizzes)
          </h2>
          {hasDemoAttempts && (
            <span className="text-xs text-amber-400/90">
              Includes your saved Demo Quiz scores
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-4 sm:p-5">
            <p className="text-xs text-zinc-400">Average Score</p>
            <p className="tabular-nums mt-1.5 text-2xl font-bold text-white">
              {report.average_score_pct !== null ? `${report.average_score_pct}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {report.total_attempts > 0
                ? `${report.total_questions_answered} questions`
                : 'No quizzes yet'}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-4 sm:p-5">
            <p className="text-xs text-zinc-400">Quizzes Done</p>
            <p className="tabular-nums mt-1.5 text-2xl font-bold text-white">
              {report.total_attempts}
            </p>
            <p className="mt-1 text-xs text-zinc-500">5 questions each</p>
          </div>

          <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-4 sm:p-5">
            <p className="text-xs text-zinc-400">Topics to Practice</p>
            <p className="tabular-nums mt-1.5 text-2xl font-bold text-white">
              {report.weaknesses.length}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {report.weaknesses.length > 0 ? 'Needs review' : 'Looking good'}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-4 sm:p-5">
            <p className="text-xs text-zinc-400">Study Plan</p>
            <p className="tabular-nums mt-1.5 text-2xl font-bold text-white">
              {path.completed_count}/{path.total_count}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{path.completion_pct}% done</p>
          </div>
        </div>
      </section>

      {/* Recommended Next Step */}
      <section className="mt-6 rounded-xl border border-zinc-800/90 bg-[#11141b] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Recommended Next Step</span>
          </div>
          {nextAction && (
            <StatusBadge variant={nextAction.priority}>{nextAction.priority} Priority</StatusBadge>
          )}
        </div>

        {nextAction ? (
          <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-semibold text-white">{nextAction.title}</h2>
              <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">{nextAction.rationale}</p>
              <p className="mt-2 text-xs text-zinc-500">
                {nextAction.subject} • {nextAction.topic} • About {nextAction.estimated_minutes} min
              </p>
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
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  <span>Start with AI Tutor</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartQuizForTopic(nextAction.subject, nextAction.topic)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  <span>Start This Quiz</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('learning-path')}
                className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
              >
                All Plan Tasks
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-zinc-300">
              All study plan tasks are done! Take another quiz whenever you are ready.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <span>Take a Quiz</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Bottom 2-Column View */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Topics to Practice</h2>
            <button
              type="button"
              onClick={() => onNavigate('weakness')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              View Progress →
            </button>
          </div>

          {report.weaknesses.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-800 p-5 text-sm text-zinc-400">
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
                  <div
                    key={`${w.subject}-${w.topic}`}
                    className="rounded-xl border border-zinc-800 bg-[#0c0f15] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs text-zinc-500">{w.subject}</span>
                        <h3 className="text-sm font-semibold text-white">{w.topic}</h3>
                      </div>
                      <StatusBadge variant="weakness">{w.accuracy_pct}%</StatusBadge>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-400">
                      {w.struggle_summary || `${w.correct_count}/${w.questions_answered} correct`}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenTutorForTopic(w.subject, w.topic)}
                        className="rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white"
                      >
                        Learn with AI Tutor
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartQuizForTopic(w.subject, w.topic)}
                        className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        Retry Quiz
                      </button>
                      {latestQuizId && onViewQuizSolutions && (
                        <button
                          type="button"
                          onClick={() => onViewQuizSolutions(latestQuizId)}
                          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                        >
                          View Solutions
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Your Recent Quizzes</h2>
            <span className="text-xs text-zinc-500">{report.total_attempts} saved</span>
          </div>

          {report.recent_attempts.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 p-6 text-center">
              <BookOpen className="h-7 w-7 text-zinc-500" aria-hidden="true" />
              <p className="mt-2 text-sm text-zinc-300">No quizzes taken yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="mt-3 rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
              >
                Start First Quiz
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {report.recent_attempts.slice(0, 5).map((attempt) => (
                <div
                  key={attempt.attempt_id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#0c0f15] px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-white">{attempt.topic}</div>
                    <div className="mt-0.5 text-xs text-zinc-500">
                      {attempt.subject} • {attempt.difficulty}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="tabular-nums text-right">
                      <div className="text-sm font-semibold text-white">
                        {attempt.score}/{attempt.total_questions}
                      </div>
                      <div
                        className={`text-xs font-medium ${
                          attempt.percentage >= 80
                            ? 'text-emerald-400'
                            : attempt.percentage >= 60
                              ? 'text-amber-400'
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
                      className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-800"
                    >
                      Solutions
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
