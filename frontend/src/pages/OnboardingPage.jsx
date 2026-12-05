import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, UserPlus } from 'lucide-react';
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
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[#96A6C8] transition hover:text-[#F4F7FF]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{isEditing ? 'Back to Home' : 'Back to Welcome'}</span>
      </button>

      <div className="lm-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#397BFF]/40 bg-[#397BFF]/15 text-[#35C8E8]">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">
              {isEditing ? 'Update Learning Profile' : 'Student Setup'}
            </h1>
            <p className="mt-0.5 text-sm text-[#96A6C8]">
              Set your goal and daily study time so quizzes and explanations fit your level.
            </p>
          </div>
        </div>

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
            <label htmlFor="student-name" className="block text-sm font-medium text-[#F4F7FF]">
              Your Name
            </label>
            <input
              id="student-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Aarav Sharma"
              className="lm-input mt-1.5 w-full px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="learning-goal" className="block text-sm font-medium text-[#F4F7FF]">
              What do you want to achieve?
            </label>
            <textarea
              id="learning-goal"
              required
              rows={3}
              maxLength={300}
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
              placeholder="e.g., Master Python fundamentals and data structures"
              className="lm-input mt-1.5 w-full px-4 py-2.5 text-sm"
            />
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-[#F4F7FF]">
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
                        ? 'border-[#397BFF] bg-[#397BFF]/18 text-[#F4F7FF] shadow-[0_0_0_1px_rgba(57,123,255,0.25)]'
                        : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="preferred-subject" className="block text-sm font-medium text-[#F4F7FF]">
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
                      ? 'border-[#35C8E8]/60 bg-[#35C8E8]/15 text-[#7AE0F5]'
                      : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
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
              className="lm-input mt-2.5 w-full px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="study-minutes" className="block text-sm font-medium text-[#F4F7FF]">
              Available Daily Study Time (minutes)
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              {[15, 30, 45, 60, 90].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyStudyMinutes(mins)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    Number(dailyStudyMinutes) === mins
                      ? 'border-[#397BFF] bg-[#397BFF]/18 text-[#F4F7FF]'
                      : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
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
                className="lm-input w-24 px-3 py-1.5 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="lm-btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 px-5 py-3 text-sm disabled:opacity-60"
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
