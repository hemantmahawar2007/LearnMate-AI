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

        <section className="lm-hero p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant={result.difficulty}>{result.difficulty}</StatusBadge>
                <span className="rounded-full border border-[#2C3E66] bg-[#1B2740] px-2.5 py-0.5 text-xs font-medium text-[#96A6C8]">
                  {result.mode === 'demo' ? 'Demo Sample Quiz' : 'Live AI Quiz'}
                </span>
                <span className="text-xs text-[#7C8EB6]">{result.subject}</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#F4F7FF]">
                Solutions: {result.topic}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-[#96A6C8]">
                {needsHelp
                  ? 'Review the clear explanations below, then ask the AI Tutor to walk through what you missed.'
                  : 'Great effort! Check any missed explanations below and see how this updates your Progress.'}
              </p>
            </div>

            <div className="lm-elevated shrink-0 px-6 py-4 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#96A6C8]">
                Quiz Score
              </div>
              <div className="tabular-nums mt-1 text-3xl font-bold text-[#F4F7FF]">
                {result.score} / {result.total_questions}
              </div>
              <div
                className={`tabular-nums text-sm font-semibold ${
                  result.percentage >= 80
                    ? 'text-emerald-400'
                    : result.percentage >= 60
                      ? 'text-amber-300'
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
                className="lm-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                <span>Next Step: Ask AI Tutor for Help</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('weakness')}
                className="lm-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
              >
                <Target className="h-4 w-4" aria-hidden="true" />
                <span>Next Step: View Progress</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('learning-path')}
              className="lm-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
            >
              <span>Study Plan</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={resetToSetup}
              className="inline-flex items-center gap-2 rounded-xl border border-[#23304F] bg-[#141C30] px-4 py-2.5 text-sm font-medium text-[#96A6C8] transition hover:border-[#344978] hover:text-[#F4F7FF]"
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
              className={`rounded-2xl border bg-[#141C30] p-5 sm:p-6 ${
                item.is_correct ? 'border-emerald-500/35' : 'border-rose-500/35'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-medium text-[#35C8E8]">
                    Question {item.question_index + 1} of 5 • {item.subtopic}
                  </span>
                  <h2 className="mt-1.5 text-base font-semibold leading-snug text-[#F4F7FF]">
                    {item.question_text}
                  </h2>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {item.is_correct ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Incorrect
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const picked = item.options[item.selected_index];
                      const correct = item.options[item.correct_index];
                      const questionPrompt = item.is_correct
                        ? `Explain Question ${item.question_index + 1} (${item.subtopic}) simply and give one extra example: "${item.question_text}" (Correct answer: "${correct}").`
                        : `Explain Question ${item.question_index + 1} (${item.subtopic}) step by step: "${item.question_text}" I picked "${picked}", but the correct answer is "${correct}". Why is "${correct}" right?`;
                      onOpenTutorForTopic(
                        result.subject,
                        result.topic,
                        questionPrompt.slice(0, 1450),
                        false
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#397BFF]/45 bg-[#397BFF]/15 px-3 py-1 text-xs font-semibold text-[#8BB4FF] transition hover:bg-[#397BFF] hover:text-white"
                  >
                    <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ask AI</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {item.options.map((opt, idx) => {
                  const isCorrectOpt = idx === item.correct_index;
                  const isSelectedOpt = idx === item.selected_index;
                  let optStyle = 'border-[#23304F] bg-[#0E1528] text-[#96A6C8]';
                  if (isCorrectOpt) {
                    optStyle = 'border-emerald-500/50 bg-emerald-500/12 text-emerald-100';
                  } else if (isSelectedOpt && !isCorrectOpt) {
                    optStyle = 'border-rose-500/50 bg-rose-500/12 text-rose-100';
                  }
                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${optStyle}`}
                    >
                      <span>
                        <strong className="mr-2 font-semibold">{OPTION_LETTERS[idx]}.</strong>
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

              <div className="lm-elevated mt-4 px-4 py-3 text-sm leading-relaxed text-[#D8E2FA]">
                <span className="font-semibold text-[#35C8E8]">Explanation: </span>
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

        {/* Engaging Progress Header */}
        <div className="lm-card mb-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <StatusBadge variant={quiz.difficulty}>{quiz.difficulty}</StatusBadge>
                <span className="text-xs font-medium text-[#96A6C8]">
                  {quiz.subject} — {quiz.topic}
                </span>
              </div>
              <h1 className="mt-2 text-xl font-bold tracking-tight text-[#F4F7FF]">
                Question {currentIndex + 1} of {totalQuestions}
              </h1>
            </div>

            <div className="text-right">
              <div className="tabular-nums text-xs font-semibold text-[#35C8E8]">
                {answeredCount} / {totalQuestions} answered
              </div>
              <div className="mt-2 h-2 w-40 overflow-hidden rounded-full bg-[#1B2740]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#397BFF] to-[#35C8E8] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div
            className="mt-4 flex flex-wrap items-center gap-2"
            role="navigation"
            aria-label="Quiz question steps"
          >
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
                  className={`h-8 min-w-[2.4rem] rounded-lg border px-2.5 text-xs font-semibold transition ${
                    isCurrent
                      ? 'border-[#397BFF] bg-[#397BFF]/25 text-white shadow-[0_0_0_1px_rgba(57,123,255,0.3)]'
                      : isDone
                        ? 'border-[#35C8E8]/45 bg-[#35C8E8]/15 text-[#7AE0F5]'
                        : 'border-[#23304F] bg-[#0E1528] text-[#7C8EB6] hover:border-[#344978] hover:text-[#F4F7FF]'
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

        {/* Active Question Card */}
        <fieldset className="lm-card p-6 sm:p-8">
          <legend className="sr-only">
            Question {currentIndex + 1} of {totalQuestions}
          </legend>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="rounded-md border border-[#2C3E66] bg-[#1B2740] px-2.5 py-1 font-medium text-[#35C8E8]">
              {activeQuestion.subtopic}
            </span>
            <span className="text-[#7C8EB6]">Select the best answer</span>
          </div>

          <p className="mt-4 text-lg font-semibold leading-relaxed text-[#F4F7FF] sm:text-xl">
            {activeQuestion.question_text}
          </p>

          <div className="mt-6 space-y-3">
            {activeQuestion.options.map((opt, idx) => {
              const selected = answers[activeQuestion.id] === idx;
              return (
                <label
                  key={idx}
                  className={`flex cursor-pointer items-center gap-3.5 rounded-xl border p-4 text-sm transition-all ${
                    selected
                      ? 'border-[#397BFF] bg-[#397BFF]/18 text-white shadow-[0_0_0_1px_rgba(57,123,255,0.3)]'
                      : 'border-[#23304F] bg-[#0E1528] text-[#D8E2FA] hover:border-[#364B7A] hover:bg-[#172139]'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${activeQuestion.id}`}
                    value={idx}
                    checked={selected}
                    onChange={() => handleSelectOption(activeQuestion.id, idx)}
                    className="sr-only"
                  />
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition ${
                      selected
                        ? 'bg-[#397BFF] text-white'
                        : 'border border-[#2C3E66] bg-[#1B2740] text-[#96A6C8]'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="flex-1 leading-relaxed">{opt}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Navigation Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={resetToSetup}
              className="rounded-xl border border-[#23304F] bg-[#141C30] px-3.5 py-2.5 text-xs font-medium text-[#96A6C8] transition hover:border-[#344978] hover:text-[#F4F7FF]"
            >
              Exit Quiz
            </button>
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="lm-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-40"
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
                className="lm-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-sm"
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
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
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
      <div className="lm-card p-6 sm:p-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#397BFF]/40 bg-[#397BFF]/15 text-[#35C8E8]">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">
              Start a Quick Quiz
            </h1>
            <p className="mt-0.5 text-sm text-[#96A6C8]">
              Answer 5 focused questions one at a time. Graded accurately on the server.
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
                    className="mt-3 rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/30"
                  >
                    Use Sample Demo Quiz Instead
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 space-y-6">
          <div>
            <label htmlFor="quiz-subject" className="block text-sm font-medium text-[#F4F7FF]">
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
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    subject === s
                      ? 'border-[#397BFF] bg-[#397BFF]/18 text-[#F4F7FF]'
                      : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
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
              className="lm-input mt-2.5 w-full px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="quiz-topic" className="block text-sm font-medium text-[#F4F7FF]">
              2. Pick a Topic
            </label>
            {suggestedTopics.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {suggestedTopics.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      topic === t
                        ? 'border-[#35C8E8]/70 bg-[#35C8E8]/15 text-[#7AE0F5]'
                        : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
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
              className="lm-input mt-2.5 w-full px-4 py-2.5 text-sm"
            />
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-[#F4F7FF]">
              3. Choose Difficulty
              {student.knowledge_level === 'Beginner' && (
                <span className="ml-2 text-xs font-normal text-[#35C8E8]">
                  (Easy recommended for Beginners)
                </span>
              )}
            </legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {QUIZ_DIFFICULTIES.map((diff) => {
                const selected = difficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    aria-pressed={selected}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-[#397BFF] bg-[#397BFF]/18 text-[#F4F7FF] shadow-[0_0_0_1px_rgba(57,123,255,0.25)]'
                        : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{diff}</div>
                    <div className="mt-0.5 text-[11px] text-[#7C8EB6]">
                      {DIFFICULTY_HINTS[diff]}
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button
            type="button"
            disabled={loading}
            onClick={() => startQuiz(false)}
            className="lm-btn-primary inline-flex w-full items-center justify-center gap-2 px-5 py-3.5 text-sm disabled:opacity-60"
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
