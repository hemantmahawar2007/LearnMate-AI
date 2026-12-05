import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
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
  const inputRef = useRef(null);
  const lastAutoSentRef = useRef(null);

  useEffect(() => {
    if (presetTutor?.subject) setSubject(presetTutor.subject);
    if (presetTutor?.topic) setTopic(presetTutor.topic);
    if (presetTutor?.autoSend && presetTutor?.prompt && presetTutor?.ts !== lastAutoSentRef.current) {
      lastAutoSentRef.current = presetTutor.ts;
      setInput('');
      sendMessage(
        presetTutor.prompt,
        false,
        false,
        presetTutor.subject || subject,
        presetTutor.topic || topic
      );
    } else if (presetTutor?.prompt) {
      setInput(presetTutor.prompt);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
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

  const sendMessage = async (
    textToSend,
    allowDemoFallback = false,
    overrideHintFirst = null,
    overrideSubject = null,
    overrideTopic = null
  ) => {
    setError('');
    setCanFallbackDemo(false);

    const activeSubject = (overrideSubject ?? subject).trim();
    const activeTopic = (overrideTopic ?? topic).trim();
    const cleaned = textToSend.trim();
    if (!cleaned) {
      setError('Please enter a question or concept you would like explained.');
      return;
    }
    if (activeSubject.length < 2 || activeTopic.length < 2) {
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
        subject: activeSubject,
        topic: activeTopic,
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <DemoBanner message={demoNotice} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Context Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="lm-card p-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-500/35 bg-violet-500/15 text-violet-300">
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-base font-bold text-[#F4F7FF]">Adaptive AI Tutor</h1>
                <p className="text-[11px] text-[#96A6C8]">
                  Calibrated to your level &amp; quiz history
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="tutor-subject" className="block text-xs font-medium text-[#96A6C8]">
                  Subject
                </label>
                <input
                  id="tutor-subject"
                  type="text"
                  maxLength={80}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="lm-input mt-1.5 w-full px-3 py-2 text-sm"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.keys(SUBJECT_SUGGESTIONS).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSubject(s);
                        setTopic(SUBJECT_SUGGESTIONS[s][0]);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        subject === s
                          ? 'border-[#397BFF] bg-[#397BFF]/18 text-[#F4F7FF]'
                          : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="tutor-topic" className="block text-xs font-medium text-[#96A6C8]">
                  Topic
                </label>
                <input
                  id="tutor-topic"
                  type="text"
                  maxLength={120}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="lm-input mt-1.5 w-full px-3 py-2 text-sm"
                />
                {suggestedTopics.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {suggestedTopics.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          topic === t
                            ? 'border-[#35C8E8]/60 bg-[#35C8E8]/15 text-[#7AE0F5]'
                            : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-[#96A6C8]">
                  Explanation Depth
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {KNOWLEDGE_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      aria-pressed={level === lvl}
                      className={`rounded-lg border py-2 text-xs font-semibold transition ${
                        level === lvl
                          ? 'border-[#397BFF] bg-[#397BFF]/18 text-[#F4F7FF]'
                          : 'border-[#23304F] bg-[#0E1528] text-[#96A6C8] hover:border-[#344978] hover:text-[#F4F7FF]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lm-elevated p-3.5">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={hintFirst}
                    onChange={(e) => setHintFirst(e.target.checked)}
                    className="mt-0.5 accent-[#397BFF]"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F7FF]">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      <span>Hint-First Guidance</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#96A6C8]">
                      Offer guiding hints before revealing full solutions.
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
                className="lm-btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm disabled:opacity-50"
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                <span>Explain {topic || 'Topic'} Now</span>
              </button>
            </div>
          </div>

          <div className="lm-card p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#7C8EB6]">
              Weak Topics Shared with Tutor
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
                    className="flex w-full items-center justify-between rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-left text-xs transition hover:bg-rose-500/15"
                  >
                    <span className="font-medium text-rose-200">{w.topic}</span>
                    <span className="tabular-nums font-semibold text-rose-300">
                      {w.accuracy_pct}%
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-[#96A6C8]">
                No weak topics recorded yet. Quiz scores will automatically inform your tutor here.
              </p>
            )}
          </div>
        </aside>

        {/* Chat Workspace */}
        <section className="lm-card flex h-[700px] flex-col overflow-hidden lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#23304F] bg-[#18223A] px-5 py-3.5">
            <div>
              <div className="text-sm font-semibold text-[#F4F7FF]">
                {subject} — {topic}
              </div>
              <div className="text-xs text-[#96A6C8]">
                <span className="font-medium text-[#35C8E8]">{level} level</span> •{' '}
                {hintFirst ? 'Hint-first enabled' : 'Direct step-by-step'}
              </div>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C3E66] bg-[#141C30] px-3 py-1.5 text-xs font-medium text-[#96A6C8] transition hover:border-[#3D5487] hover:text-[#F4F7FF]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Chat</span>
              </button>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {loadingHistory ? (
              <div className="flex h-full items-center justify-center text-sm text-[#96A6C8]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#397BFF]" />
                Loading conversation...
              </div>
            ) : visibleMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2C3E66] bg-[#1B2740] text-[#35C8E8]">
                  <Bot className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-[#F4F7FF]">
                  Ask anything about {topic}
                </h2>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-[#96A6C8]">
                  Choose a quick question below or type your own in plain words ({level} level).
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={sending}
                      onClick={() => sendMessage(prompt, false)}
                      className="rounded-xl border border-[#2C3E66] bg-[#1B2740] px-3.5 py-2 text-xs font-medium text-[#D8E2FA] transition hover:border-[#397BFF] hover:bg-[#223150] hover:text-white disabled:opacity-50"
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
                    className={`max-w-[85%] rounded-2xl px-4 py-3.5 ${
                      msg.role === 'user'
                        ? 'bg-[#397BFF] text-sm text-white shadow-[0_8px_20px_-8px_rgba(57,123,255,0.55)]'
                        : 'border border-[#2A3B63] bg-[#1B2740] text-[#F4F7FF]'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center gap-2 text-[11px] font-medium">
                      {msg.role === 'assistant' && (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-violet-500/20 text-violet-300">
                          <Bot className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                      <span className={msg.role === 'user' ? 'text-blue-100' : 'text-[#35C8E8]'}>
                        {msg.role === 'user' ? student.name : 'LearnMate Tutor'}
                      </span>
                      <span className="opacity-60">•</span>
                      <span className={msg.role === 'user' ? 'text-blue-100' : 'text-[#96A6C8]'}>
                        {msg.level}
                      </span>
                      {msg.role === 'assistant' && msg.mode === 'demo' && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">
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
                <div className="lm-elevated inline-flex items-center gap-2.5 px-4 py-3 text-xs text-[#D8E2FA]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#35C8E8]" />
                  <span>Preparing {level}-level explanation...</span>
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

          <form
            onSubmit={handleSubmit}
            className="border-t border-[#23304F] bg-[#10172A] p-4"
          >
            <div className="mb-2.5 flex flex-wrap gap-1.5" aria-label="Quick tutor prompts">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt, false)}
                  className="rounded-lg border border-[#28385C] bg-[#141C30] px-2.5 py-1 text-[11px] font-medium text-[#96A6C8] transition hover:border-[#397BFF] hover:text-[#F4F7FF] disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <div className="flex items-end gap-2.5">
              <label htmlFor="tutor-input" className="sr-only">
                Ask the Adaptive AI Tutor a question
              </label>
              <textarea
                ref={inputRef}
                id="tutor-input"
                rows={2}
                maxLength={1500}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder={`Ask a question about ${topic} (${level} level)...`}
                className="lm-input flex-1 resize-none px-4 py-2.5 text-sm leading-relaxed"
              />
              <button
                type="submit"
                disabled={sending}
                aria-label="Send message"
                className="lm-btn-primary inline-flex h-[46px] items-center gap-2 px-5 text-sm disabled:opacity-60"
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
