import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  HelpCircle,
  MessageSquareText,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

const ACCENT_BORDERS = {
  weakness: 'border-t-2 border-t-rose-400',
  developing: 'border-t-2 border-t-amber-400',
  promising: 'border-t-2 border-t-[#35C8E8]',
  strength: 'border-t-2 border-t-emerald-400',
  insufficient_data: 'border-t-2 border-t-[#397BFF]',
};

function TopicEvidenceCard({
  item,
  latestQuizId,
  onStartQuizForTopic,
  onOpenTutorForTopic,
  onViewQuizSolutions,
}) {
  const isTutorPrimary = item.recommended_action_type === 'tutor';

  return (
    <div className={`lm-card p-5 ${ACCENT_BORDERS[item.status] || ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-xs font-semibold text-[#35C8E8]">{item.subject}</span>
          <h3 className="text-base font-bold text-[#F4F7FF]">{item.topic}</h3>
        </div>
        <StatusBadge variant={item.status}>{item.status_label}</StatusBadge>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#96A6C8]">
        <span>
          Score across {item.attempts_count} quiz(zes):{' '}
          <strong className="tabular-nums text-[#F4F7FF]">
            {item.correct_count}/{item.questions_answered}
          </strong>{' '}
          <span className="tabular-nums">({item.accuracy_pct}%)</span>
        </span>
        <span className="inline-flex items-center gap-1 capitalize text-[#96A6C8]">
          {item.trend === 'improving' && (
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          )}
          {item.trend === 'declining' && (
            <TrendingDown className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
          )}
          Trend: {item.trend.replace('_', ' ')}
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#1B2740]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            item.status === 'weakness'
              ? 'bg-rose-400'
              : item.status === 'developing'
                ? 'bg-amber-400'
                : item.status === 'strength'
                  ? 'bg-emerald-400'
                  : 'bg-[#35C8E8]'
          }`}
          style={{ width: `${Math.min(100, item.accuracy_pct)}%` }}
        />
      </div>

      <div className="lm-elevated mt-4 space-y-2.5 p-4 text-xs leading-relaxed">
        <div>
          <span className="font-semibold text-[#F4F7FF]">What you&apos;re struggling with: </span>
          <span className="text-[#96A6C8]">{item.struggle_summary || item.evidence_note}</span>
        </div>
        <div>
          <span className="font-semibold text-[#35C8E8]">What to revise: </span>
          <span className="text-[#96A6C8]">{item.revision_focus || item.evidence_note}</span>
        </div>
        <div>
          <span className="font-semibold text-[#8BB4FF]">Recommended next step: </span>
          <span className="text-[#D8E2FA]">{item.recommended_action}</span>
        </div>
      </div>

      {item.weak_subtopics.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.weak_subtopics.map((sub) => (
            <span
              key={sub}
              className="rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300"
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
              className="lm-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
            >
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ask AI Tutor</span>
            </button>
            <button
              type="button"
              onClick={() => onStartQuizForTopic(item.subject, item.topic)}
              className="lm-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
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
              className="lm-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Take Practice Quiz</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenTutorForTopic(item.subject, item.topic)}
              className="lm-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
            >
              <MessageSquareText className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span>Ask AI Tutor</span>
            </button>
          </>
        )}

        {latestQuizId && onViewQuizSolutions && (
          <button
            type="button"
            onClick={() => onViewQuizSolutions(latestQuizId)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#35C8E8]/40 bg-[#35C8E8]/12 px-3.5 py-2 text-xs font-semibold text-[#7AE0F5] transition hover:bg-[#35C8E8]/22 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF] sm:text-3xl">
            Your Strengths &amp; Areas to Improve
          </h1>
          <p className="mt-1.5 text-sm text-[#96A6C8]">{report.data_sufficiency_note}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('quiz')}
          className="lm-btn-primary inline-flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm"
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          <span>Take a Quick Quiz</span>
        </button>
      </div>

      {/* Summary Bar */}
      <div className="lm-card mt-5 flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-xs text-[#96A6C8]">
        <span>
          Your topics are grouped from real quiz scores. Finish at least 2 quizzes on a topic
          before it is marked as a Strong Topic.
        </span>
        {report.total_attempts > 0 && (
          <div className="flex items-center gap-3 font-semibold text-[#F4F7FF]">
            <span className="tabular-nums rounded-lg bg-[#1B2740] px-2.5 py-1">
              {report.total_attempts} Quizzes
            </span>
            <span className="tabular-nums rounded-lg bg-[#1B2740] px-2.5 py-1 text-[#35C8E8]">
              {report.average_score_pct}% Avg
            </span>
          </div>
        )}
      </div>

      {report.total_attempts === 0 ? (
        <div className="lm-card mt-8 border-dashed p-10 text-center">
          <HelpCircle className="mx-auto h-10 w-10 text-[#35C8E8]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-[#F4F7FF]">No Quiz Data Yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#96A6C8]">
            LearnMate AI only uses your real quiz answers—nothing is guessed or made up. Take your
            first 5-question quiz to see what you know and what to practice next.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="lm-btn-primary mt-5 px-5 py-2.5 text-sm"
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
              <h2 className="mb-3 text-base font-semibold text-[#35C8E8]">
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

          {/* Quiz History */}
          <section aria-label="Quiz attempt history" className="lm-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#F4F7FF]">Your Quiz History</h2>
                <p className="mt-0.5 text-xs text-[#96A6C8]">
                  Every completed 5-question attempt with instant solution review
                </p>
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#23304F] text-xs uppercase text-[#7C8EB6]">
                    <th className="pb-3 pr-4">Subject</th>
                    <th className="pb-3 pr-4">Topic</th>
                    <th className="pb-3 pr-4">Difficulty</th>
                    <th className="pb-3 pr-4">Score</th>
                    <th className="pb-3 pr-4">Accuracy</th>
                    <th className="pb-3 pr-4">Source</th>
                    <th className="pb-3 text-right">Solutions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2A45] text-[#D8E2FA]">
                  {report.recent_attempts.map((a) => (
                    <tr key={a.attempt_id} className="transition hover:bg-[#1B2740]/50">
                      <td className="py-3.5 pr-4 font-medium text-[#F4F7FF]">{a.subject}</td>
                      <td className="py-3.5 pr-4">{a.topic}</td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge variant={a.difficulty}>{a.difficulty}</StatusBadge>
                      </td>
                      <td className="tabular-nums py-3.5 pr-4">
                        {a.score}/{a.total_questions}
                      </td>
                      <td className="tabular-nums py-3.5 pr-4 font-semibold text-[#F4F7FF]">
                        {a.percentage}%
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#96A6C8]">
                        {a.mode === 'demo' ? 'Demo Quiz' : 'Live AI'}
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onViewQuizSolutions && onViewQuizSolutions(a.quiz_id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#35C8E8]/40 bg-[#35C8E8]/12 px-3 py-1.5 text-xs font-semibold text-[#7AE0F5] transition hover:bg-[#35C8E8]/22 hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View Solutions</span>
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
