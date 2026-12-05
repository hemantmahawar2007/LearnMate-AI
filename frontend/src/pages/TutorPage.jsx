import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Send,
  Trash2,
} from 'lucide-react';
import { KNOWLEDGE_LEVELS, SUBJECT_SUGGESTIONS } from '../constants/subjects';
import { api } from '../services/api';
import DemoBanner from '../components/DemoBanner';
import FormattedText from '../components/FormattedText';

const QUICK_PROMPTS = [
  'Explain this topic simply.',
  'Give me a real-life example.',
  'Give me a hint.',
  'Explain step by step.',
  'Show full step-by-step solution.',
];

export default function TutorPage({ student, weaknessReport, presetTutor, aiMode }) {
  const [subject, setSubject] = useState(
    presetTutor?.subject || student.preferred_subject || 'Python Programming'
  );
  const [topic, setTopic] = useState(
    presetTutor?.topic ||
      (SUBJECT_SUGGESTIONS[student.preferred_subject]?.[0] ?? 'Core Fundamentals')
  );
  const [level, setLevel] = useState(student.knowledge_level || 'Beginner');
  const [hintFirst, setHintFirst] = useState(true);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(presetTutor?.prompt || '');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [pendingRetryMessage, setPendingRetryMessage] = useState('');
  const [canFallbackDemo, setCanFallbackDemo] = useState(false);
  const [demoNotice, setDemoNotice] = useState(
    aiMode === 'demo'
      ? 'Live Gemini AI is unavailable (GEMINI_API_KEY not configured). Tutor replies use clearly labeled offline Demo Mode study guides.'
      : ''
  );

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (presetTutor?.subject) setSubject(presetTutor.subject);
    if (presetTutor?.topic) setTopic(presetTutor.topic);
    if (presetTutor?.prompt) setInput(presetTutor.prompt);
  }, [presetTutor]);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      setLoadingHistory(true);
      try {
        const hist = await api.getTutorHistory(student.id);
        if (active) setMessages(hist || []);
      } catch (err) {
        if (active) setError(err.message || 'Could not load tutor history.');
      } finally {
        if (active) setLoadingHistory(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, [student.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend, allowDemoFallback = false, overrideHintFirst = null) => {
    setError('');
    setCanFallbackDemo(false);

    const cleaned = textToSend.trim();
    if (!cleaned) {
      setError('Please enter a question or concept you would like explained.');
      return;
    }
    if (subject.trim().length < 2 || topic.trim().length < 2) {
      setError('Please specify both a subject and a topic before asking.');
      return;
    }

    const effectiveHintFirst =
      overrideHintFirst !== null
        ? overrideHintFirst
        : cleaned.toLowerCase().includes('full')
          ? false
          : hintFirst;

    setSending(true);
    try {
      const res = await api.sendTutorMessage({
        student_id: student.id,
        subject: subject.trim(),
        topic: topic.trim(),
        level,
        message: cleaned,
        hint_first: effectiveHintFirst,
        allow_demo_fallback: allowDemoFallback,
      });
      setMessages((prev) => [...prev, res.user_message, res.assistant_message]);
      if (res.demo_notice) setDemoNotice(res.demo_notice);
      setInput('');
      setPendingRetryMessage('');
    } catch (err) {
      setError(err.message || 'Unable to get response from AI Tutor.');
      setCanFallbackDemo(Boolean(err.canFallbackDemo));
      setPendingRetryMessage(cleaned);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await sendMessage(input, false);
  };

  const handleClear = async () => {
    setError('');
    try {
      await api.clearTutorHistory(student.id);
      setMessages([]);
    } catch (err) {
      setError(err.message || 'Failed to clear chat history.');
    }
  };

  const suggestedTopics = SUBJECT_SUGGESTIONS[subject] || [];
  const weakTopics = weaknessReport?.weaknesses || [];
  const visibleMessages = messages.filter(
    (m) =>
      m.subject.trim().toLowerCase() === subject.trim().toLowerCase() &&
      m.topic.trim().toLowerCase() === topic.trim().toLowerCase()
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DemoBanner message={demoNotice} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Context Controls */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-5">
            <div className="flex items-center gap-2 text-blue-300">
              <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              <h1 className="text-lg font-bold text-white">Adaptive AI Tutor</h1>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Explanations automatically adapt to your selected level and recorded quiz gaps.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="tutor-subject" className="block text-xs font-medium text-slate-300">
                  Subject
                </label>
                <input
                  id="tutor-subject"
                  type="text"
                  maxLength={80}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white focus:border-blue-500"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {Object.keys(SUBJECT_SUGGESTIONS).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSubject(s);
                        setTopic(SUBJECT_SUGGESTIONS[s][0]);
                      }}
                      className={`rounded-md px-2 py-0.5 text-[11px] ${
                        subject === s
                          ? 'bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/40'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="tutor-topic" className="block text-xs font-medium text-slate-300">
                  Topic
                </label>
                <input
                  id="tutor-topic"
                  type="text"
                  maxLength={120}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white focus:border-blue-500"
                />
                {suggestedTopics.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {suggestedTopics.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className={`rounded-md px-2 py-0.5 text-[11px] ${
                          topic === t
                            ? 'bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/40'
                            : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-300">Explanation Level</span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {KNOWLEDGE_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      aria-pressed={level === lvl}
                      className={`rounded-lg border py-1.5 text-xs font-medium transition ${
                        level === lvl
                          ? 'border-blue-500 bg-blue-500/15 text-blue-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={hintFirst}
                    onChange={(e) => setHintFirst(e.target.checked)}
                    className="mt-0.5 accent-violet-500"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      <span>Hint-First Guidance</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Offer guiding hints before revealing full solutions to problems.
                    </p>
                  </div>
                </label>
              </div>

              <button
                type="button"
                disabled={sending || subject.trim().length < 2 || topic.trim().length < 2}
                onClick={() =>
                  sendMessage(
                    `Explain ${topic.trim()} at ${level} level simply with a clear example.`,
                    false
                  )
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                <span>Explain {topic || 'Topic'} Now</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800/90 bg-[#11141b] p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Evidence Context Shared with Tutor
            </h2>
            {weakTopics.length > 0 ? (
              <div className="mt-3 space-y-2">
                {weakTopics.map((w) => (
                  <button
                    key={`${w.subject}-${w.topic}`}
                    type="button"
                    onClick={() => {
                      setSubject(w.subject);
                      setTopic(w.topic);
                      setInput(`Help me understand ${w.topic} — I scored ${w.accuracy_pct}% in my quiz.`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-rose-500/20 bg-rose-500/5 px-3 py-2 text-left text-xs hover:bg-rose-500/10"
                  >
                    <span className="font-medium text-rose-200">{w.topic}</span>
                    <span className="text-rose-300">{w.accuracy_pct}%</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                No weak topics recorded yet. Quiz scores will automatically inform your tutor here.
              </p>
            )}
          </div>
        </aside>

        {/* Chat Area */}
        <section className="flex h-[680px] flex-col rounded-xl border border-zinc-800/90 bg-[#11141b] lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
            <div>
              <div className="text-sm font-semibold text-white">
                {subject} — {topic}
              </div>
              <div className="text-xs text-slate-400">
                {level} level • {hintFirst ? 'Hint-first enabled' : 'Direct step-by-step'}
              </div>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Chat</span>
              </button>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {loadingHistory ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading conversation...
              </div>
            ) : visibleMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <MessageSquareText className="h-9 w-9 text-zinc-600" aria-hidden="true" />
                <h2 className="mt-3 text-base font-semibold text-white">
                  Ask anything about {topic}
                </h2>
                <p className="mt-1 max-w-md text-xs text-zinc-400">
                  Pick a quick question below or type your own in plain words ({level} level).
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={sending}
                      onClick={() => sendMessage(prompt, false)}
                      className="rounded-xl border border-zinc-800 bg-[#0c0f15] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-900 hover:text-white disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              visibleMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-sm text-white'
                        : 'border border-zinc-800 bg-[#0c0f15] text-zinc-200'
                    }`}
                  >
                    <div className="mb-1 flex items-center gap-2 text-[11px] opacity-75">
                      <span>{msg.role === 'user' ? student.name : 'LearnMate Tutor'}</span>
                      <span>•</span>
                      <span>{msg.level}</span>
                      {msg.role === 'assistant' && msg.mode === 'demo' && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Demo Mode
                        </span>
                      )}
                    </div>
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                    ) : (
                      <FormattedText content={msg.content} />
                    )}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-xs text-slate-300">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                  <span>Thinking at {level} level...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div
              role="alert"
              className="mx-5 mb-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
                {canFallbackDemo && pendingRetryMessage && (
                  <button
                    type="button"
                    onClick={() => sendMessage(pendingRetryMessage, true)}
                    className="shrink-0 rounded-lg bg-amber-500/20 px-2.5 py-1 font-semibold text-amber-200 hover:bg-amber-500/30"
                  >
                    Use Demo Mode
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="border-t border-slate-800 p-4">
            <div className="mb-2.5 flex flex-wrap gap-1.5" aria-label="Quick tutor prompts">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt, false)}
                  className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-blue-500/40 hover:text-white disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <div className="flex gap-2.5">
              <label htmlFor="tutor-input" className="sr-only">
                Ask the Adaptive AI Tutor a question
              </label>
              <input
                id="tutor-input"
                type="text"
                maxLength={1500}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask a question about ${topic} (${level} level)...`}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={sending}
                aria-label="Send message"
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Ask</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
