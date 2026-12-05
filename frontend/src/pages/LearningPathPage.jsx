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
          <div className="flex items-center gap-2 text-blue-400">
            <Compass className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Personalized Study Roadmap
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Your Learning Path & Revision Plan
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{refreshing ? 'Updating Plan...' : 'Refresh Recommendations'}</span>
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

      {/* Revision Summary & Progress */}
      <section className="mt-6 rounded-xl border border-zinc-800/90 bg-[#11141b] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Focused Revision Summary
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              {learningPath.revision_summary}
            </p>
          </div>
          <div className="shrink-0 rounded-xl border border-zinc-800 bg-[#0c0f15] px-5 py-3 text-center">
            <div className="text-xs text-zinc-400">Completed Tasks</div>
            <div className="tabular-nums mt-0.5 text-2xl font-bold text-white">
              {learningPath.completed_count} / {learningPath.total_count}
            </div>
            <div className="text-xs font-medium text-blue-400">
              {learningPath.completion_pct}% done
            </div>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full bg-blue-500 transition-all duration-300"
            style={{ width: `${learningPath.completion_pct}%` }}
          />
        </div>
      </section>

      {/* Recommendations List */}
      <section aria-label="Recommended learning actions" className="mt-6 space-y-4">
        {learningPath.recommendations.map((item) => (
          <article
            key={item.id}
            className={`rounded-xl border p-5 transition ${
              item.completed
                ? 'border-emerald-500/25 bg-[#0d1216] opacity-75'
                : 'border-zinc-800/90 bg-[#11141b]'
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
                  className="mt-0.5 shrink-0 text-slate-400 transition hover:text-emerald-400"
                >
                  {updatingId === item.id ? (
                    <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
                  ) : item.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge variant={item.priority}>{item.priority} Priority</StatusBadge>
                    <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                      {item.subject} • {item.topic}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {item.estimated_minutes} min
                    </span>
                  </div>

                  <h3
                    className={`mt-2 text-base font-semibold ${
                      item.completed ? 'line-through text-slate-400' : 'text-white'
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-300">{item.rationale}</p>

                  <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs text-slate-300">
                    <span className="font-semibold text-violet-300">Targeted Practice: </span>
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
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <MessageSquareText className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                  <span>Study in Tutor</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartQuizForTopic(item.subject, item.topic)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600/20 px-3.5 py-2 text-xs font-medium text-blue-300 hover:bg-blue-600/30"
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
