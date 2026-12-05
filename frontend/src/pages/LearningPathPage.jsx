import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Compass,
  Loader2,
  MessageSquareText,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import DemoBanner from '../components/DemoBanner';
import StatusBadge from '../components/StatusBadge';

export default function LearningPathPage({
  student,
  learningPath,
  onPathUpdated,
  onStartQuizForTopic,
  onOpenTutorForTopic,
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');

  const handleToggle = async (item) => {
    setError('');
    setUpdatingId(item.id);
    try {
      await api.updateRecommendation(student.id, item.id, !item.completed);
      await onPathUpdated();
    } catch (err) {
      setError(err.message || 'Could not update recommendation status.');
    } finally {
      setUpdatingId('');
    }
  };

  const handleRefresh = async () => {
    setError('');
    setRefreshing(true);
    try {
      await api.refreshLearningPath(student.id);
      await onPathUpdated();
    } catch (err) {
      setError(err.message || 'Could not refresh learning path.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <DemoBanner message={learningPath.demo_notice} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-[#35C8E8]">
            <Compass className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Personalized Study Roadmap
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F4F7FF] sm:text-3xl">
            Your Study Plan &amp; Next Actions
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="lm-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 text-[#35C8E8] ${refreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{refreshing ? 'Updating Plan...' : 'Refresh Plan'}</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Roadmap Summary & Progress */}
      <section className="lm-hero mt-6 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#35C8E8]">
              Focused Revision Summary
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#D8E2FA]">
              {learningPath.revision_summary}
            </p>
          </div>
          <div className="lm-elevated shrink-0 px-5 py-3.5 text-center">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#96A6C8]">
              Completed Tasks
            </div>
            <div className="tabular-nums mt-0.5 text-2xl font-bold text-[#F4F7FF]">
              {learningPath.completed_count} / {learningPath.total_count}
            </div>
            <div className="tabular-nums text-xs font-semibold text-[#35C8E8]">
              {learningPath.completion_pct}% done
            </div>
          </div>
        </div>

        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#0E1528]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#397BFF] to-[#35C8E8] transition-all duration-300"
            style={{ width: `${learningPath.completion_pct}%` }}
          />
        </div>
      </section>

      {/* Recommendations Roadmap */}
      <section aria-label="Recommended learning actions" className="mt-6 space-y-4">
        {learningPath.recommendations.map((item, idx) => (
          <article
            key={item.id}
            className={`rounded-2xl border p-5 transition-all ${
              item.completed
                ? 'border-emerald-500/25 bg-[#101829] opacity-80'
                : 'border-[#23304F] bg-[#141C30] hover:border-[#344978]'
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  disabled={updatingId === item.id}
                  onClick={() => handleToggle(item)}
                  aria-label={
                    item.completed
                      ? `Mark "${item.title}" as incomplete`
                      : `Mark "${item.title}" as complete`
                  }
                  className="mt-0.5 shrink-0 text-[#7C8EB6] transition hover:text-emerald-400"
                >
                  {updatingId === item.id ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#397BFF]" />
                  ) : item.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#1B2740] px-2 py-0.5 text-[11px] font-semibold text-[#35C8E8]">
                      Step {idx + 1}
                    </span>
                    <StatusBadge variant={item.priority}>{item.priority} Priority</StatusBadge>
                    <span className="rounded-full border border-[#2C3E66] bg-[#1B2740] px-2.5 py-0.5 text-xs text-[#96A6C8]">
                      {item.subject} • {item.topic}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#7C8EB6]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {item.estimated_minutes} min
                    </span>
                  </div>

                  <h3
                    className={`mt-2.5 text-base font-semibold ${
                      item.completed ? 'line-through text-[#7C8EB6]' : 'text-[#F4F7FF]'
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#96A6C8]">{item.rationale}</p>

                  <div className="lm-elevated mt-3 px-3.5 py-2.5 text-xs text-[#D8E2FA]">
                    <span className="font-semibold text-[#35C8E8]">Targeted Practice: </span>
                    {item.practice_prompt}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                <button
                  type="button"
                  onClick={() =>
                    onOpenTutorForTopic(item.subject, item.topic, item.practice_prompt)
                  }
                  className="lm-btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs"
                >
                  <MessageSquareText className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                  <span>Study in Tutor</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartQuizForTopic(item.subject, item.topic)}
                  className="lm-btn-primary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Practice Quiz</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
