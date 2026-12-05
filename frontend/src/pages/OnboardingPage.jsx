import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { KNOWLEDGE_LEVELS, SUBJECT_SUGGESTIONS } from '../constants/subjects';

export default function OnboardingPage({ initialProfile, onSave, onCancel }) {
  const isEditing = Boolean(initialProfile);

  const [name, setName] = useState(initialProfile?.name || '');
  const [learningGoal, setLearningGoal] = useState(initialProfile?.learning_goal || '');
  const [knowledgeLevel, setKnowledgeLevel] = useState(
    initialProfile?.knowledge_level || 'Beginner'
  );
  const [preferredSubject, setPreferredSubject] = useState(
    initialProfile?.preferred_subject || 'Python Programming'
  );
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState(
    initialProfile?.daily_study_minutes || 30
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const subjects = Object.keys(SUBJECT_SUGGESTIONS);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (learningGoal.trim().length < 5) {
      setError('Please describe your learning goal (at least 5 characters).');
      return;
    }
    if (preferredSubject.trim().length < 2) {
      setError('Please select or enter a preferred subject.');
      return;
    }
    const mins = Number(dailyStudyMinutes);
    if (!Number.isFinite(mins) || mins < 10 || mins > 480) {
      setError('Daily study time must be between 10 and 480 minutes.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        learning_goal: learningGoal.trim(),
        knowledge_level: knowledgeLevel,
        preferred_subject: preferredSubject.trim(),
        daily_study_minutes: mins,
      });
    } catch (err) {
      setError(err.message || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={onCancel}
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{isEditing ? 'Back to Dashboard' : 'Back to Welcome'}</span>
      </button>

      <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {isEditing ? 'Update Profile' : 'Get Started'}
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Set your goal and daily study time so quizzes and explanations fit your level.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="student-name" className="block text-sm font-medium text-slate-200">
              Student Name
            </label>
            <input
              id="student-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Aarav Sharma"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="learning-goal" className="block text-sm font-medium text-slate-200">
              Learning Goal
            </label>
            <textarea
              id="learning-goal"
              required
              rows={3}
              maxLength={300}
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
              placeholder="e.g., Master Python data structures and algorithms for technical interviews"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500"
            />
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-slate-200">
              Current Knowledge Level
            </legend>
            <div className="mt-2 grid grid-cols-3 gap-3">
              {KNOWLEDGE_LEVELS.map((lvl) => {
                const selected = knowledgeLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setKnowledgeLevel(lvl)}
                    aria-pressed={selected}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                      selected
                        ? 'border-blue-500 bg-blue-500/15 text-blue-200'
                        : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="preferred-subject" className="block text-sm font-medium text-slate-200">
              Preferred Subject
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {subjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setPreferredSubject(subj)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    preferredSubject === subj
                      ? 'border-violet-500 bg-violet-500/15 text-violet-200'
                      : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
            <input
              id="preferred-subject"
              type="text"
              required
              maxLength={80}
              value={preferredSubject}
              onChange={(e) => setPreferredSubject(e.target.value)}
              placeholder="Or type any subject (e.g., Operating Systems)"
              className="mt-2.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="study-minutes" className="block text-sm font-medium text-slate-200">
              Available Daily Study Time (minutes)
            </label>
            <div className="mt-2 flex items-center gap-3">
              {[15, 30, 45, 60, 90].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyStudyMinutes(mins)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    Number(dailyStudyMinutes) === mins
                      ? 'border-blue-500 bg-blue-500/15 text-blue-200'
                      : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {mins}m
                </button>
              ))}
              <input
                id="study-minutes"
                type="number"
                min={10}
                max={480}
                required
                value={dailyStudyMinutes}
                onChange={(e) => setDailyStudyMinutes(e.target.value)}
                className="w-24 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-sm text-white focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Saving Profile...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{isEditing ? 'Save Changes' : 'Create Profile & Continue'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
