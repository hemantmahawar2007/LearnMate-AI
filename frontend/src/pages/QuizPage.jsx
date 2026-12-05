import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import { QUIZ_DIFFICULTIES, SUBJECT_SUGGESTIONS } from '../constants/subjects';
import { api } from '../services/api';
import DemoBanner from '../components/DemoBanner';
import StatusBadge from '../components/StatusBadge';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const DIFFICULTY_HINTS = {
  Easy: 'Basic definitions & simple examples',
  Medium: 'Applying ideas & reasoning',
  Hard: 'Complex scenarios & edge cases',
};

export default function QuizPage({
  student,
  presetTopic,
  initialResult,
  onQuizCompleted,
  onNavigate,
  onOpenTutorForTopic,
}) {
  const defaultDifficulty = student.knowledge_level === 'Beginner' ? 'Easy' : 'Medium';

  const [subject, setSubject] = useState(
    presetTopic?.subject || student.preferred_subject || 'Python Programming'
  );
  const [topic, setTopic] = useState(
    presetTopic?.topic ||
      (SUBJECT_SUGGESTIONS[student.preferred_subject]?.[0] ?? 'Core Fundamentals')
  );
  const [difficulty, setDifficulty] = useState(defaultDifficulty);

  const [quiz, setQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(initialResult || null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [canFallbackDemo, setCanFallbackDemo] = useState(false);

  useEffect(() => {
    if (presetTopic?.subject) setSubject(presetTopic.subject);
    if (presetTopic?.topic) setTopic(presetTopic.topic);
  }, [presetTopic]);

  useEffect(() => {
    if (initialResult) {
      setResult(initialResult);
      setQuiz(null);
    }
  }, [initialResult]);

  useEffect(() => {
    if (!quiz && !result) {
      setDifficulty(student.knowledge_level === 'Beginner' ? 'Easy' : 'Medium');
    }
  }, [student.knowledge_level, quiz, result]);

  const suggestedTopics = SUBJECT_SUGGESTIONS[subject] || [];
  const allSubjects = Object.keys(SUBJECT_SUGGESTIONS);

  const startQuiz = async (allowDemoFallback = false) => {
    setError('');
    setCanFallbackDemo(false);

    if (subject.trim().length < 2 || topic.trim().length < 2) {
      setError('Please enter both a subject and a topic (at least 2 characters each).');
      return;
    }

    setLoading(true);
    try {
      const data = await api.generateQuiz({
        student_id: student.id,
        subject: subject.trim(),
        topic: topic.trim(),
        difficulty,
        allow_demo_fallback: allowDemoFallback,
      });
      setQuiz(data);
      setCurrentIndex(0);
      setAnswers({});
      setResult(null);
    } catch (err) {
      setError(err.message || 'Could not create your quiz. Please try again.');
      setCanFallbackDemo(Boolean(err.canFallbackDemo));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId, optionIdx) => {
    setError('');
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitQuiz = async () => {
    if (!quiz) return;
    setError('');

    const firstMissingIndex = quiz.questions.findIndex((q) => answers[q.id] === undefined);
    if (firstMissingIndex !== -1) {
      const missingCount = quiz.questions.filter((q) => answers[q.id] === undefined).length;
      setCurrentIndex(firstMissingIndex);
      setError(
        `Please answer all 5 questions before submitting (${missingCount} left). Jumped to Question ${
          firstMissingIndex + 1
        }.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        student_id: student.id,
        answers: quiz.questions.map((q) => ({
          question_id: q.id,
          selected_index: answers[q.id],
        })),
      };
      const evaluation = await api.submitQuiz(quiz.quiz_id, payload);
      setResult(evaluation);
      if (onQuizCompleted) {
        await onQuizCompleted();
      }
    } catch (err) {
      setError(err.message || 'Could not grade your quiz answers.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetToSetup = () => {
    setQuiz(null);
    setCurrentIndex(0);
    setResult(null);
    setAnswers({});
    setError('');
  };

  // Screen 5: Quiz Result & Explanations
  if (result) {
    const needsHelp = result.percentage < 60;
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {result.mode === 'demo' && (
          <DemoBanner message="This quiz used Demo Mode sample questions. Your score below is a real result graded on the server." />
        )}

        <section className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant={result.difficulty}>{result.difficulty}</StatusBadge>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                  {result.mode === 'demo' ? 'Demo Sample Quiz' : 'Live AI Quiz'}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-bold text-white">
                Quiz Complete: {result.topic}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                {needsHelp
                  ? 'Good effort! Review the simple explanations below, then ask the AI Tutor to walk through what you missed.'
                  : 'Nice work! Check any missed explanations below and see how this updates your Weakness Analysis.'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 px-6 py-4 text-center">
              <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                This Quiz Score
              </div>
              <div className="mt-1 text-3xl font-bold text-white">
                {result.score} / {result.total_questions}
              </div>
              <div
                className={`text-sm font-semibold ${
                  result.percentage >= 80
                    ? 'text-emerald-400'
                    : result.percentage >= 60
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }`}
              >
                {result.percentage}%
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {needsHelp ? (
              <button
                type="button"
                onClick={() =>
                  onOpenTutorForTopic(
                    result.subject,
                    result.topic,
                    `I scored ${result.score}/5 on ${result.topic} (${result.difficulty}). Please explain the basics simply and give me a hint.`
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white"
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                <span>Next Step: Ask AI Tutor for Help</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('weakness')}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white"
              >
                <Target className="h-4 w-4" aria-hidden="true" />
                <span>Next Step: See Weakness Analysis</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('learning-path')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              <span>View Learning Path</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={resetToSetup}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-800 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Take Another Quiz</span>
            </button>
          </div>
        </section>

        <section aria-label="Question explanations" className="mt-6 space-y-4">
          {result.results.map((item) => (
            <article
              key={item.question_id}
              className={`rounded-2xl border p-5 ${
                item.is_correct
                  ? 'border-emerald-500/30 bg-[#0d1628]/90'
                  : 'border-rose-500/30 bg-[#141126]/90'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-medium text-slate-400">
                    Question {item.question_index + 1} of 5 • {item.subtopic}
                  </span>
                  <h2 className="mt-1 text-base font-semibold text-white">{item.question_text}</h2>
                </div>
                {item.is_correct ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Correct
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300">
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Incorrect
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {item.options.map((opt, idx) => {
                  const isCorrectOpt = idx === item.correct_index;
                  const isSelectedOpt = idx === item.selected_index;
                  let optStyle = 'border-slate-800 bg-slate-900/50 text-slate-300';
                  if (isCorrectOpt) {
                    optStyle = 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200';
                  } else if (isSelectedOpt && !isCorrectOpt) {
                    optStyle = 'border-rose-500/50 bg-rose-500/10 text-rose-200';
                  }
                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${optStyle}`}
                    >
                      <span>
                        <strong className="mr-2">{OPTION_LETTERS[idx]}.</strong>
                        {opt}
                      </span>
                      {isCorrectOpt && (
                        <span className="shrink-0 text-[11px] font-semibold text-emerald-300">
                          Correct Answer
                        </span>
                      )}
                      {isSelectedOpt && !isCorrectOpt && (
                        <span className="shrink-0 text-[11px] font-semibold text-rose-300">
                          Your Pick
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 rounded-xl bg-slate-900/80 px-4 py-3 text-sm leading-relaxed text-slate-200">
                <span className="font-semibold text-blue-300">Why this is right: </span>
                {item.explanation}
              </div>
            </article>
          ))}
        </section>
      </div>
    );
  }

  // Screen 4: One-Question-at-a-Time Quiz Flow
  if (quiz) {
    const activeQuestion = quiz.questions[currentIndex];
    const totalQuestions = quiz.questions.length;
    const answeredCount = Object.keys(answers).length;
    const allAnswered = answeredCount === totalQuestions;
    const progressPct = ((currentIndex + 1) / totalQuestions) * 100;

    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <DemoBanner message={quiz.demo_notice} />

        {/* Quiz Progress Header */}
        <div className="mb-5 rounded-xl border border-zinc-800/90 bg-[#11141b] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <StatusBadge variant={quiz.difficulty}>{quiz.difficulty}</StatusBadge>
                <span className="text-xs font-medium text-zinc-400">
                  {quiz.subject} — {quiz.topic}
                </span>
              </div>
              <h1 className="mt-1.5 text-lg font-bold text-white">
                Question {currentIndex + 1} of {totalQuestions}
              </h1>
            </div>

            <div className="text-right">
              <div className="text-xs font-medium text-zinc-300">
                {answeredCount} of {totalQuestions} answered
              </div>
              <div className="mt-1.5 h-2 w-36 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Clickable 1..5 question navigation */}
          <div className="mt-4 flex flex-wrap items-center gap-2" role="navigation" aria-label="Quiz question steps">
            {quiz.questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isDone = answers[q.id] !== undefined;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to Question ${idx + 1}${isDone ? ' (answered)' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`h-8 min-w-[2.25rem] rounded-lg border px-2.5 text-xs font-semibold transition ${
                    isCurrent
                      ? 'border-blue-400 bg-blue-500/20 text-white'
                      : isDone
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Single Active Question Card */}
        <fieldset className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-6 sm:p-7">
          <legend className="sr-only">
            Question {currentIndex + 1} of {totalQuestions}
          </legend>

          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Subtopic: {activeQuestion.subtopic}</span>
            <span>Choose 1 answer</span>
          </div>

          <p className="mt-3 text-lg font-semibold leading-snug text-white">
            {activeQuestion.question_text}
          </p>

          <div className="mt-5 space-y-3">
            {activeQuestion.options.map((opt, idx) => {
              const selected = answers[activeQuestion.id] === idx;
              return (
                <label
                  key={idx}
                  className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-sm transition ${
                    selected
                      ? 'border-blue-500 bg-blue-500/15 text-white shadow-sm'
                      : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-600 hover:bg-slate-900'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${activeQuestion.id}`}
                    value={idx}
                    checked={selected}
                    onChange={() => handleSelectOption(activeQuestion.id, idx)}
                    className="mt-0.5 accent-blue-500"
                  />
                  <span className="leading-relaxed">
                    <strong className="mr-2 text-blue-300">{OPTION_LETTERS[idx]}.</strong>
                    {opt}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Step Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetToSetup}
              className="rounded-xl border border-slate-800 px-3.5 py-2.5 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              Exit Quiz
            </button>
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {currentIndex < totalQuestions - 1 && (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                <span>Next Question</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {(currentIndex === totalQuestions - 1 || allAnswered) && (
              <button
                type="button"
                disabled={submitting || !allAnswered}
                onClick={handleSubmitQuiz}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Checking Answers...</span>
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Submit Quiz</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Quiz Setup View
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-blue-400">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Start a Quick Quiz</h1>
            <p className="text-sm text-slate-400">
              Answer 5 short questions one at a time. Your score helps find topics to review next.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <div className="flex-1">
                <p>{error}</p>
                {canFallbackDemo && (
                  <button
                    type="button"
                    onClick={() => startQuiz(true)}
                    className="mt-3 rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-500/40 hover:bg-amber-500/30"
                  >
                    Use Sample Demo Quiz Instead
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 space-y-5">
          <div>
            <label htmlFor="quiz-subject" className="block text-sm font-medium text-slate-200">
              1. Pick a Subject
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {allSubjects.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSubject(s);
                    const firstTopic = SUBJECT_SUGGESTIONS[s]?.[0];
                    if (firstTopic) setTopic(firstTopic);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    subject === s
                      ? 'border-blue-500 bg-blue-500/15 text-blue-200'
                      : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <input
              id="quiz-subject"
              type="text"
              maxLength={80}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-2.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-white focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="quiz-topic" className="block text-sm font-medium text-slate-200">
              2. Pick a Topic
            </label>
            {suggestedTopics.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {suggestedTopics.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      topic === t
                        ? 'border-violet-500 bg-violet-500/15 text-violet-200'
                        : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            <input
              id="quiz-topic"
              type="text"
              maxLength={120}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Or type any topic"
              className="mt-2.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-white focus:border-blue-500"
            />
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-slate-200">
              3. Choose Difficulty
              {student.knowledge_level === 'Beginner' && (
                <span className="ml-2 text-xs font-normal text-slate-400">
                  (Easy recommended for Beginners)
                </span>
              )}
            </legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {QUIZ_DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  aria-pressed={difficulty === diff}
                  className={`rounded-xl border p-3 text-left transition ${
                    difficulty === diff
                      ? 'border-blue-500 bg-blue-500/15 text-blue-100'
                      : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-semibold">{diff}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {DIFFICULTY_HINTS[diff]}
                  </div>
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            disabled={loading}
            onClick={() => startQuiz(false)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Preparing 5 {difficulty} Questions...</span>
              </>
            ) : (
              <>
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Start 5-Question Quiz</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
