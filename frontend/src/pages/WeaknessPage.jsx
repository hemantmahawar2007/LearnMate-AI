import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  HelpCircle,
  MessageSquareText,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

function TopicEvidenceCard({
  item,
  latestQuizId,
  onStartQuizForTopic,
  onOpenTutorForTopic,
  onViewQuizSolutions,
}) {
  const isTutorPrimary = item.recommended_action_type === 'tutor';

  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-xs font-medium text-slate-400">{item.subject}</span>
          <h3 className="text-base font-semibold text-white">{item.topic}</h3>
        </div>
        <StatusBadge variant={item.status}>{item.status_label}</StatusBadge>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-300">
        <span>
          Score across {item.attempts_count} quiz(zes):{' '}
          <strong className="text-white">
            {item.correct_count}/{item.questions_answered}
          </strong>{' '}
          ({item.accuracy_pct}%)
        </span>
        <span className="inline-flex items-center gap-1 capitalize text-slate-400">
          {item.trend === 'improving' && (
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          )}
          {item.trend === 'declining' && (
            <TrendingDown className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
          )}
          Trend: {item.trend.replace('_', ' ')}
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full transition-all ${
            item.status === 'weakness'
              ? 'bg-rose-500'
              : item.status === 'developing'
                ? 'bg-amber-500'
                : item.status === 'strength'
                  ? 'bg-emerald-500'
                  : 'bg-sky-500'
          }`}
          style={{ width: `${Math.min(100, item.accuracy_pct)}%` }}
        />
      </div>

      {/* Clear 3-part plain-English summary */}
      <div className="mt-4 space-y-2.5 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5 text-xs leading-relaxed">
        <div>
          <span className="font-semibold text-slate-200">What you&apos;re struggling with: </span>
          <span className="text-slate-300">{item.struggle_summary || item.evidence_note}</span>
        </div>
        <div>
          <span className="font-semibold text-blue-300">What to revise: </span>
          <span className="text-slate-300">{item.revision_focus || item.evidence_note}</span>
        </div>
        <div>
          <span className="font-semibold text-violet-300">Recommended next step: </span>
          <span className="text-slate-200">{item.recommended_action}</span>
        </div>
      </div>

      {item.weak_subtopics.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.weak_subtopics.map((sub) => (
            <span
              key={sub}
              className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300 ring-1 ring-rose-500/20"
            >
              Missed: {sub}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {isTutorPrimary ? (
          <>
            <button
              type="button"
              onClick={() =>
                onOpenTutorForTopic(
                  item.subject,
                  item.topic,
                  `Explain ${item.weak_subtopics[0] || item.topic} simply with a real-life example.`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ask AI Tutor</span>
            </button>
            <button
              type="button"
              onClick={() => onStartQuizForTopic(item.subject, item.topic)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Practice Quiz</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onStartQuizForTopic(item.subject, item.topic)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Take Practice Quiz</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenTutorForTopic(item.subject, item.topic)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <MessageSquareText className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
              <span>Ask AI Tutor</span>
            </button>
          </>
        )}
        {latestQuizId && onViewQuizSolutions && (
          <button
            type="button"
            onClick={() => onViewQuizSolutions(latestQuizId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            <span>View Solutions</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default function WeaknessPage({
  report,
  onNavigate,
  onStartQuizForTopic,
  onOpenTutorForTopic,
  onViewQuizSolutions,
}) {
  const findLatestQuizId = (subject, topic) =>
    report.recent_attempts.find((a) => a.subject === subject && a.topic === topic)?.quiz_id;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Your Strengths &amp; Areas to Improve
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">{report.data_sufficiency_note}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('quiz')}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white"
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          <span>Take a Quick Quiz</span>
        </button>
      </div>

      {/* Simple one-line helper note instead of dense rules */}
      <p className="mt-4 rounded-xl border border-zinc-800/90 bg-[#11141b] px-4 py-2.5 text-xs text-zinc-400">
        Your topics are grouped from real quiz scores. Finish at least 2 quizzes on a topic before
        it is marked as a Strong Topic.
      </p>

      {report.total_attempts === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-zinc-800 bg-[#11141b] p-10 text-center">
          <HelpCircle className="mx-auto h-10 w-10 text-slate-500" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-white">No Quiz Data Yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
            LearnMate AI only uses your real quiz answers—nothing is guessed or made up. Take your
            first 5-question quiz to see what you know and what to practice next.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Start Your First Quiz
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {report.weaknesses.length > 0 && (
            <section aria-label="Topics that need practice">
              <div className="mb-3 flex items-center gap-2 text-base font-semibold text-rose-300">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                <h2>Topics That Need Practice ({report.weaknesses.length})</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {report.weaknesses.map((item) => (
                  <TopicEvidenceCard
                    key={`${item.subject}-${item.topic}`}
                    item={item}
                    latestQuizId={findLatestQuizId(item.subject, item.topic)}
                    onStartQuizForTopic={onStartQuizForTopic}
                    onOpenTutorForTopic={onOpenTutorForTopic}
                    onViewQuizSolutions={onViewQuizSolutions}
                  />
                ))}
              </div>
            </section>
          )}

          {report.developing.length > 0 && (
            <section aria-label="Topics getting there">
              <h2 className="mb-3 text-base font-semibold text-amber-300">
                Getting There ({report.developing.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {report.developing.map((item) => (
                  <TopicEvidenceCard
                    key={`${item.subject}-${item.topic}`}
                    item={item}
                    latestQuizId={findLatestQuizId(item.subject, item.topic)}
                    onStartQuizForTopic={onStartQuizForTopic}
                    onOpenTutorForTopic={onOpenTutorForTopic}
                    onViewQuizSolutions={onViewQuizSolutions}
                  />
                ))}
              </div>
            </section>
          )}

          {report.insufficient_data.length > 0 && (
            <section aria-label="Topics needing more quizzes">
              <h2 className="mb-3 text-base font-semibold text-sky-300">
                Needs More Quizzes to Confirm ({report.insufficient_data.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {report.insufficient_data.map((item) => (
                  <TopicEvidenceCard
                    key={`${item.subject}-${item.topic}`}
                    item={item}
                    latestQuizId={findLatestQuizId(item.subject, item.topic)}
                    onStartQuizForTopic={onStartQuizForTopic}
                    onOpenTutorForTopic={onOpenTutorForTopic}
                    onViewQuizSolutions={onViewQuizSolutions}
                  />
                ))}
              </div>
            </section>
          )}

          {report.strengths.length > 0 && (
            <section aria-label="Strong topics">
              <div className="mb-3 flex items-center gap-2 text-base font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <h2>Strong Topics ({report.strengths.length})</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {report.strengths.map((item) => (
                  <TopicEvidenceCard
                    key={`${item.subject}-${item.topic}`}
                    item={item}
                    latestQuizId={findLatestQuizId(item.subject, item.topic)}
                    onStartQuizForTopic={onStartQuizForTopic}
                    onOpenTutorForTopic={onOpenTutorForTopic}
                    onViewQuizSolutions={onViewQuizSolutions}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Complete Attempt History */}
          <section
            aria-label="Quiz attempt history"
            className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-6"
          >
            <h2 className="text-base font-semibold text-white">Your Quiz History</h2>
            <p className="mt-1 text-xs text-slate-400">
              Individual quiz attempts (each quiz is 5 questions).
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="pb-3 pr-4">Subject</th>
                    <th className="pb-3 pr-4">Topic</th>
                    <th className="pb-3 pr-4">Difficulty</th>
                    <th className="pb-3 pr-4">Score</th>
                    <th className="pb-3 pr-4">Accuracy</th>
                    <th className="pb-3 pr-4">Source</th>
                    <th className="pb-3 text-right">Solutions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {report.recent_attempts.map((a) => (
                    <tr key={a.attempt_id}>
                      <td className="py-3 pr-4 font-medium text-white">{a.subject}</td>
                      <td className="py-3 pr-4">{a.topic}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge variant={a.difficulty}>{a.difficulty}</StatusBadge>
                      </td>
                      <td className="py-3 pr-4">
                        {a.score}/{a.total_questions}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-white">{a.percentage}%</td>
                      <td className="py-3 pr-4 text-xs text-slate-400">
                        {a.mode === 'demo' ? 'Demo Sample Quiz' : 'Live AI Quiz'}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onViewQuizSolutions && onViewQuizSolutions(a.quiz_id)}
                          className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-blue-300 transition hover:bg-slate-700 hover:text-white"
                        >
                          View Solutions
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
