import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  CheckCheck,
  Mic,
  MicOff,
  Briefcase,
  BookOpenText,
  Mail,
  Gauge,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Send,
  RotateCcw,
  ArrowRight,
  Clock,
  Trash2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useReadAloud } from '../hooks/useReadAloud';

type CoachMode = 'grammar' | 'speaking' | 'interview' | 'vocabulary' | 'polish' | 'level_check';
type PolishTone = 'polite' | 'formal' | 'friendly' | 'executive';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  feedback?: string;
  betterWayToSayIt?: string;
}

interface HistoryEntry {
  id: string;
  mode: CoachMode;
  prompt: string;
  summary: string;
  createdAt: string;
}

interface CoachingAIProps {
  onEnquireCourse: (courseTitle: string) => void;
  embedded?: boolean;
}

const HISTORY_KEY = 'tej_coaching_ai_history_v1';

const MODES: Array<{
  id: CoachMode;
  label: string;
  shortDesc: string;
  icon: React.FC<{ className?: string }>;
  placeholder: string;
  sample: string;
}> = [
  {
    id: 'grammar',
    label: 'Grammar Fixer',
    shortDesc: 'Fix mistakes & flow',
    icon: CheckCheck,
    placeholder: 'Paste or speak an English sentence or paragraph to check grammar and natural phrasing...',
    sample: 'Yesterday I go to MP Nagar for attending a interview and I feel very nervous because my english is not fluent.',
  },
  {
    id: 'speaking',
    label: 'Speaking Partner',
    shortDesc: 'Live conversation',
    icon: Mic,
    placeholder: 'Reply naturally in English (type or tap the mic button to speak)...',
    sample: 'Hi! I want to practice talking about my daily routine and my future goals.',
  },
  {
    id: 'interview',
    label: 'Mock Interview',
    shortDesc: 'HR & placement Q&A',
    icon: Briefcase,
    placeholder: 'Type or speak your interview answer here...',
    sample: 'Hello, I am a final-year student from Bhopal. I enjoy solving problems and working in teams.',
  },
  {
    id: 'vocabulary',
    label: 'Vocabulary',
    shortDesc: 'Upgrade everyday words',
    icon: BookOpenText,
    placeholder: 'Enter a topic or basic phrase (e.g., "very good", "job meetings", "giving opinions")...',
    sample: 'Words to sound confident in office meetings and group discussions',
  },
  {
    id: 'polish',
    label: 'Email Polisher',
    shortDesc: 'Rewrite with right tone',
    icon: Mail,
    placeholder: 'Paste a rough email, WhatsApp update, or message to polish...',
    sample: 'Sir please give me leave tomorrow I am having fever and cannot come to office I will finish work on monday.',
  },
  {
    id: 'level_check',
    label: 'Level Check',
    shortDesc: 'Find your best course',
    icon: Gauge,
    placeholder: 'Write 3–5 sentences introducing yourself, your goals, and what challenges you in English...',
    sample: 'My name is Rahul and I live in Bhopal. I can understand English movies well, but when someone asks me a question fast in class or interviews, I stop and translate from Hindi in my mind.',
  },
];

const SPEAKING_TOPICS = ['Everyday Fluency', 'College Life', 'Travel & Stories', 'Workplace Small Talk'];
const INTERVIEW_TOPICS = ['HR & Placement', 'Software / Tech Role', 'MBA / Admission', 'Customer Communication'];
const TONE_OPTIONS: Array<{ id: PolishTone; label: string }> = [
  { id: 'polite', label: 'Polite' },
  { id: 'formal', label: 'Formal' },
  { id: 'friendly', label: 'Friendly' },
  { id: 'executive', label: 'Executive' },
];

export const CoachingAI: React.FC<CoachingAIProps> = ({ onEnquireCourse, embedded = false }) => {
  const [activeMode, setActiveMode] = useState<CoachMode>('grammar');
  const [input, setInput] = useState('');
  const [topic, setTopic] = useState(SPEAKING_TOPICS[0]);
  const [tone, setTone] = useState<PolishTone>('formal');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const recognitionRef = useRef<any>(null);
  const readAloud = useReadAloud('Kore');

  const currentModeConfig = MODES.find((m) => m.id === activeMode) || MODES[0];

  useEffect(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      if (saved) setHistory(JSON.parse(saved));
    } catch {
      // ignore invalid local cache
    }
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const pushHistory = (mode: CoachMode, prompt: string, summary: string) => {
    const entry: HistoryEntry = {
      id: `${Date.now()}`,
      mode,
      prompt: prompt.slice(0, 140),
      summary: summary.slice(0, 140),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 8);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleModeSwitch = (mode: CoachMode) => {
    setActiveMode(mode);
    setError(null);
    setResult(null);
    if (mode === 'speaking') {
      setTopic(SPEAKING_TOPICS[0]);
      setTurns([]);
    } else if (mode === 'interview') {
      setTopic(INTERVIEW_TOPICS[0]);
      setTurns([]);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // fallback ignore
    }
  };

  const handleSpeak = (id: string, text: string) => {
    readAloud.toggleSpeak(id, text);
  };

  const toggleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice input is not supported in this browser. You can type your response instead.');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    setError(null);
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onerror = () => {
      setListening(false);
      setError('Could not capture voice clearly. Please check microphone permissions or type instead.');
    };
    rec.onend = () => setListening(false);
    rec.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognitionRef.current = rec;
    rec.start();
  };

  const runCoach = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text) {
      setError('Enter or speak a message first so Coaching A.I. can help.');
      return;
    }

    setLoading(true);
    setError(null);
    const isConversational = activeMode === 'speaking' || activeMode === 'interview';

    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: activeMode,
          input: text,
          topic: isConversational ? topic : undefined,
          tone: activeMode === 'polish' ? tone : undefined,
          history: isConversational
            ? turns.slice(-8).map((t) => ({ role: t.role, text: t.text }))
            : undefined,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('Live A.I. coaching needs the backend server and is unavailable on static hosting (like GitHub Pages).');
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Coaching A.I. is temporarily unavailable.');
      }

      const data = json.result || {};
      if (isConversational) {
        setTurns((prev) => [
          ...prev,
          { role: 'user', text },
          {
            role: 'assistant',
            text: data.reply || 'Could you share a bit more?',
            feedback: data.feedback,
            betterWayToSayIt: data.betterWayToSayIt,
          },
        ]);
        setInput('');
        pushHistory(activeMode, text, data.reply || '');
      } else {
        setResult(data);
        const summary =
          data.naturalRewrite ||
          data.polishedText ||
          data.estimatedLevel ||
          data.topicTitle ||
          'Practice completed';
        pushHistory(activeMode, text, summary);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to reach Coaching A.I. right now.');
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  };

  const isChatMode = activeMode === 'speaking' || activeMode === 'interview';

  const studioContent = (
    <>
      {!embedded && (
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B951] mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Interactive Practice Studio
            </div>
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-[2.9rem] font-extrabold text-white leading-[1.08] tracking-tight">
              Meet <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6E96FF] via-[#4B7BFF] to-[#F5B951]">Coaching A.I.</span>
            </h2>
            <p className="mt-4 text-base text-[#9FB0CC] leading-relaxed">
              Practice English speaking, grammar, interviews, vocabulary, and workplace emails anytime with instant, supportive feedback—complete with voice input and read-aloud.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#C9D6EC] bg-[#111B30] hover:bg-[#16233D] border border-white/10 transition-colors"
            >
              <Clock className="w-3.5 h-3.5 text-[#F5B951]" />
              Recent Practice ({history.length})
            </button>
          </div>
        </div>
      )}

      {embedded && (
        <div className="flex justify-end mb-3">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#C9D6EC] bg-[#111B30] hover:bg-[#16233D] border border-white/10 transition-colors cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5 text-[#F5B951]" />
            Recent Practice ({history.length})
          </button>
        </div>
      )}

      {/* Main Studio Shell */}
      <div className="rounded-3xl bg-[#0D1526]/90 border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.55)] overflow-hidden backdrop-blur-xl">
          {/* Mode Selector Bar */}
          <div className="p-3 sm:p-4 bg-[#09101E] border-b border-white/[0.08] overflow-x-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 min-w-[320px]">
              {MODES.map((m) => {
                const Icon = m.icon;
                const active = activeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeSwitch(m.id)}
                    className={`relative text-left rounded-2xl px-3.5 py-3 transition-all border ${
                      active
                        ? 'bg-gradient-to-br from-[#4B7BFF]/22 to-[#15223B] border-[#4B7BFF]/55 text-white shadow-[0_8px_24px_rgba(75,123,255,0.2)]'
                        : 'bg-transparent border-transparent hover:bg-white/[0.04] text-[#9FB0CC] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F5B951]' : 'text-[#6E96FF]'}`} />
                      <span className="text-xs font-bold tracking-tight whitespace-nowrap">{m.label}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#7D91B5] truncate">{m.shortDesc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid lg:grid-cols-12">
            {/* Left Workspace: Input & Controls */}
            <div className="lg:col-span-5 p-6 sm:p-7 border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col">
              {/* Contextual Selector */}
              {activeMode === 'speaking' && (
                <div className="mb-5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D91B5] mb-2.5">
                    Conversation Topic
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SPEAKING_TOPICS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors ${
                          topic === t
                            ? 'bg-[#4B7BFF]/20 border-[#4B7BFF]/55 text-white'
                            : 'bg-[#070B14] border-white/10 text-[#9FB0CC] hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeMode === 'interview' && (
                <div className="mb-5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D91B5] mb-2.5">
                    Interview Focus
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {INTERVIEW_TOPICS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors ${
                          topic === t
                            ? 'bg-[#F5B951]/18 border-[#F5B951]/55 text-[#FFE3A6]'
                            : 'bg-[#070B14] border-white/10 text-[#9FB0CC] hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeMode === 'polish' && (
                <div className="mb-5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D91B5] mb-2.5">
                    Preferred Tone
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {TONE_OPTIONS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTone(t.id)}
                        className={`rounded-xl py-2 text-xs font-semibold border transition-colors ${
                          tone === t.id
                            ? 'bg-[#4B7BFF]/22 border-[#4B7BFF]/55 text-white'
                            : 'bg-[#070B14] border-white/10 text-[#9FB0CC] hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="coaching-ai-input"
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9FB0CC]"
                >
                  {isChatMode ? 'Your Reply' : 'Your Text'}
                </label>
                <button
                  type="button"
                  onClick={() => setInput(currentModeConfig.sample)}
                  className="text-[11px] font-medium text-[#6E96FF] hover:text-[#F5B951] transition-colors"
                >
                  Load sample
                </button>
              </div>

              <textarea
                id="coaching-ai-input"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    runCoach();
                  }
                }}
                rows={6}
                placeholder={currentModeConfig.placeholder}
                className="w-full flex-1 min-h-[160px] rounded-2xl bg-[#070B14] border border-white/12 focus:border-[#4B7BFF] focus:ring-2 focus:ring-[#4B7BFF]/25 text-white placeholder-[#5B6E91] p-4 text-sm leading-relaxed outline-none resize-none transition-all"
              />

              {(error || readAloud.error) && (
                <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-rose-500/12 border border-rose-400/25 px-3.5 py-2.5 text-xs text-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                  <span>{error || readAloud.error}</span>
                </div>
              )}

              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  title="Speak using microphone"
                  className={`rounded-xl px-3.5 py-3 text-xs font-semibold border flex items-center gap-2 transition-all ${
                    listening
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-200 animate-pulse'
                      : 'bg-[#111B30] hover:bg-[#172440] border-white/12 text-[#C9D6EC] hover:text-white'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#F5B951]" />}
                  <span className="hidden sm:inline">{listening ? 'Stop' : 'Speak'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => runCoach()}
                  disabled={loading}
                  className="flex-1 rounded-xl bg-gradient-to-r from-[#4B7BFF] to-[#3B66EB] hover:from-[#5C89FF] hover:to-[#4B7BFF] disabled:opacity-60 text-white font-semibold py-3 px-5 text-sm flex items-center justify-center gap-2 shadow-[0_12px_28px_rgba(75,123,255,0.28)] transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      {isChatMode ? <Send className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                      {isChatMode ? 'Send Reply' : 'Get Coaching Feedback'}
                    </>
                  )}
                </button>
              </div>
              <p className="mt-3 text-[11px] text-[#6B7E9F]">
                Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-white/8 text-[#C9D6EC] font-mono">Ctrl + Enter</kbd> to submit quickly. Voice works in Chrome & Edge.
              </p>
            </div>

            {/* Right Workspace: Results & Conversation */}
            <div className="lg:col-span-7 p-6 sm:p-7 bg-[#0A1120] min-h-[380px] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9FB0CC]">
                  {isChatMode ? `${currentModeConfig.label} · ${topic}` : 'Coaching Feedback'}
                </span>
                {isChatMode && turns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTurns([])}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9FB0CC] hover:text-white transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset session
                  </button>
                )}
              </div>

              <AnimatePresence mode="wait">
                {loading && !isChatMode ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col items-center justify-center py-12 text-center"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#4B7BFF]/15 border border-[#4B7BFF]/35 flex items-center justify-center mb-4">
                      <Loader2 className="w-5 h-5 text-[#6E96FF] animate-spin" />
                    </div>
                    <p className="text-sm font-semibold text-white">Coaching A.I. is reviewing your English...</p>
                    <p className="text-xs text-[#7D91B5] mt-1">Preparing clear suggestions and upgrades.</p>
                  </motion.div>
                ) : isChatMode ? (
                  <motion.div
                    key="chat"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex-1 flex flex-col gap-4 max-h-[430px] overflow-y-auto pr-1"
                  >
                    {turns.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4B7BFF]/20 to-[#F5B951]/20 border border-white/10 flex items-center justify-center text-[#F5B951] mb-4">
                          {activeMode === 'interview' ? <Briefcase className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                        </div>
                        <h4 className="font-heading text-lg font-bold text-white">
                          {activeMode === 'interview' ? 'Ready for a Mock Interview?' : 'Start Your Speaking Session'}
                        </h4>
                        <p className="mt-1.5 text-sm text-[#9FB0CC] max-w-md">
                          Type or tap Speak to introduce yourself. Coaching A.I. replies naturally and shares gentle phrasing tips after every turn.
                        </p>
                        <button
                          type="button"
                          onClick={() => runCoach(currentModeConfig.sample)}
                          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#111B30] hover:bg-[#172440] border border-white/12 px-4 py-2 text-xs font-semibold text-white transition-colors"
                        >
                          Try sample starter
                          <ArrowRight className="w-3.5 h-3.5 text-[#F5B951]" />
                        </button>
                      </div>
                    ) : (
                      turns.map((turn, idx) => (
                        <div
                          key={idx}
                          className={`rounded-2xl p-4 ${
                            turn.role === 'user'
                              ? 'ml-auto max-w-[85%] bg-[#4B7BFF]/20 border border-[#4B7BFF]/35 text-white'
                              : 'mr-auto max-w-[92%] bg-[#111B30] border border-white/10 text-[#F4F7FC]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 mb-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9FB0CC]">
                              {turn.role === 'user' ? 'You' : 'Coaching A.I.'}
                            </span>
                            {turn.role === 'assistant' && (
                              <button
                                type="button"
                                onClick={() => handleSpeak(`turn-${idx}`, turn.text)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#6E96FF] hover:text-[#F5B951] transition-colors cursor-pointer"
                              >
                                {readAloud.loadingId === `turn-${idx}` ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B951]" />
                                ) : readAloud.activeId === `turn-${idx}` ? (
                                  <VolumeX className="w-3.5 h-3.5 text-[#F5B951]" />
                                ) : (
                                  <Volume2 className="w-3.5 h-3.5" />
                                )}
                                {readAloud.loadingId === `turn-${idx}`
                                  ? 'Loading...'
                                  : readAloud.activeId === `turn-${idx}`
                                    ? 'Stop'
                                    : 'Listen'}
                              </button>
                            )}
                          </div>
                          <p className="text-sm leading-relaxed">{turn.text}</p>
                          {turn.feedback && (
                            <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5 text-xs">
                              <p className="text-[#9FB0CC]">
                                <span className="font-semibold text-[#F5B951]">Coach note:</span> {turn.feedback}
                              </p>
                              {turn.betterWayToSayIt && (
                                <p className="text-[#C9D6EC]">
                                  <span className="font-semibold text-[#6E96FF]">Natural upgrade:</span> “{turn.betterWayToSayIt}”
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                    {loading && (
                      <div className="mr-auto rounded-2xl px-4 py-3 bg-[#111B30] border border-white/10 text-xs text-[#9FB0CC] flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6E96FF]" />
                        Preparing reply...
                      </div>
                    )}
                  </motion.div>
                ) : !result ? (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#111B30] border border-white/10 flex items-center justify-center text-[#6E96FF] mb-4">
                      <currentModeConfig.icon className="w-5 h-5" />
                    </div>
                    <h4 className="font-heading text-lg font-bold text-white">{currentModeConfig.label}</h4>
                    <p className="mt-1.5 text-sm text-[#9FB0CC] max-w-md">
                      Enter your text on the left or click <strong className="text-white">Load sample</strong> to see instant structured feedback from Coaching A.I.
                    </p>
                  </motion.div>
                ) : activeMode === 'grammar' ? (
                  <motion.div key="res-grammar" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                    <div className="rounded-2xl bg-[#111B30] border border-emerald-400/25 p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-300">Corrected Version</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSpeak('grammar-corr', result.corrected || '')}
                            className="text-xs text-[#9FB0CC] hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            {readAloud.loadingId === 'grammar-corr' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B951]" />
                            ) : readAloud.activeId === 'grammar-corr' ? (
                              <VolumeX className="w-3.5 h-3.5 text-[#F5B951]" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                            {readAloud.loadingId === 'grammar-corr'
                              ? 'Loading...'
                              : readAloud.activeId === 'grammar-corr'
                                ? 'Stop'
                                : 'Read'}
                          </button>
                          <button type="button" onClick={() => handleCopy('corr', result.corrected || '')} className="text-xs text-[#9FB0CC] hover:text-white flex items-center gap-1 cursor-pointer">
                            {copiedId === 'corr' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />} Copy
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-white leading-relaxed">{result.corrected}</p>
                    </div>

                    <div className="rounded-2xl bg-[#111B30] border border-[#4B7BFF]/30 p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E96FF]">More Natural Way</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSpeak('grammar-nat', result.naturalRewrite || '')}
                            className="text-xs text-[#9FB0CC] hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            {readAloud.loadingId === 'grammar-nat' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B951]" />
                            ) : readAloud.activeId === 'grammar-nat' ? (
                              <VolumeX className="w-3.5 h-3.5 text-[#F5B951]" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                            {readAloud.loadingId === 'grammar-nat'
                              ? 'Loading...'
                              : readAloud.activeId === 'grammar-nat'
                                ? 'Stop'
                                : 'Read'}
                          </button>
                          <button type="button" onClick={() => handleCopy('nat', result.naturalRewrite || '')} className="text-xs text-[#9FB0CC] hover:text-white flex items-center gap-1 cursor-pointer">
                            {copiedId === 'nat' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />} Copy
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-white leading-relaxed">{result.naturalRewrite}</p>
                    </div>

                    {Array.isArray(result.fixes) && result.fixes.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9FB0CC]">Key Fixes</span>
                        {result.fixes.map((fix: any, idx: number) => (
                          <div key={idx} className="rounded-xl bg-[#0F172A] border border-white/8 p-3 text-xs leading-relaxed">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="line-through text-rose-300/90">{fix.original}</span>
                              <ArrowRight className="w-3 h-3 text-[#7D91B5]" />
                              <span className="font-semibold text-emerald-300">{fix.better}</span>
                            </div>
                            <p className="mt-1 text-[#9FB0CC]">{fix.reason}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {result.tip && (
                      <p className="text-xs text-[#FFE3A6] bg-[#F5B951]/10 border border-[#F5B951]/25 rounded-xl px-3.5 py-2.5">
                        <strong>Tip:</strong> {result.tip}
                      </p>
                    )}
                  </motion.div>
                ) : activeMode === 'vocabulary' ? (
                  <motion.div key="res-vocab" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3.5">
                    <h4 className="font-heading text-lg font-bold text-white">{result.topicTitle}</h4>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {(result.upgrades || []).map((u: any, idx: number) => (
                        <div key={idx} className="rounded-2xl bg-[#111B30] border border-white/10 p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#7D91B5] line-through">{u.basic}</span>
                            <button
                              type="button"
                              onClick={() => handleSpeak(`vocab-${idx}`, `${u.upgraded}. ${u.example || ''}`)}
                              className="text-[#6E96FF] hover:text-[#F5B951] cursor-pointer"
                              aria-label={`Read ${u.upgraded}`}
                            >
                              {readAloud.loadingId === `vocab-${idx}` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B951]" />
                              ) : readAloud.activeId === `vocab-${idx}` ? (
                                <VolumeX className="w-3.5 h-3.5 text-[#F5B951]" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <p className="text-sm font-bold text-[#F5B951]">{u.upgraded}</p>
                          <p className="text-[11px] font-mono text-[#7D91B5]">{u.pronunciation}</p>
                          <p className="text-xs text-[#C9D6EC]">{u.meaning}</p>
                          <p className="text-xs text-[#9FB0CC] italic">“{u.example}”</p>
                        </div>
                      ))}
                    </div>
                    {result.practicePrompt && (
                      <p className="text-xs text-[#C9D6EC] bg-[#4B7BFF]/12 border border-[#4B7BFF]/25 rounded-xl px-3.5 py-2.5">
                        <strong className="text-white">Try it now:</strong> {result.practicePrompt}
                      </p>
                    )}
                  </motion.div>
                ) : activeMode === 'polish' ? (
                  <motion.div key="res-polish" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                    {result.subjectLine && (
                      <div className="rounded-xl bg-[#111B30] border border-white/10 px-4 py-2.5 text-xs">
                        <span className="font-semibold text-[#F5B951] mr-2">Subject:</span>
                        <span className="text-white">{result.subjectLine}</span>
                      </div>
                    )}
                    <div className="rounded-2xl bg-[#111B30] border border-[#4B7BFF]/30 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E96FF]">Polished Draft</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSpeak('polish-draft', result.polishedText || '')}
                            className="text-xs text-[#9FB0CC] hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            {readAloud.loadingId === 'polish-draft' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B951]" />
                            ) : readAloud.activeId === 'polish-draft' ? (
                              <VolumeX className="w-3.5 h-3.5 text-[#F5B951]" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                            {readAloud.loadingId === 'polish-draft'
                              ? 'Loading...'
                              : readAloud.activeId === 'polish-draft'
                                ? 'Stop'
                                : 'Read'}
                          </button>
                          <button type="button" onClick={() => handleCopy('polish', result.polishedText || '')} className="text-xs text-[#9FB0CC] hover:text-white flex items-center gap-1 cursor-pointer">
                            {copiedId === 'polish' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />} Copy
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-white whitespace-pre-line leading-relaxed">{result.polishedText}</p>
                    </div>
                    {result.conciseVersion && (
                      <div className="rounded-2xl bg-[#0F172A] border border-white/10 p-4">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9FB0CC]">Short WhatsApp / Quick Version</span>
                        <p className="mt-1.5 text-xs text-[#C9D6EC] leading-relaxed">{result.conciseVersion}</p>
                      </div>
                    )}
                    {Array.isArray(result.improvements) && result.improvements.length > 0 && (
                      <ul className="space-y-1 text-xs text-[#9FB0CC] list-disc list-inside">
                        {result.improvements.map((imp: string, i: number) => (
                          <li key={i}>{imp}</li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                ) : (
                  <motion.div key="res-level" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                    <div className="rounded-2xl bg-gradient-to-br from-[#4B7BFF]/20 to-[#111B30] border border-[#4B7BFF]/40 p-5 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5B951]">Estimated Level</span>
                        <h4 className="font-heading text-2xl font-extrabold text-white mt-0.5">{result.estimatedLevel}</h4>
                      </div>
                      {result.recommendedCourse && (
                        <button
                          type="button"
                          onClick={() => onEnquireCourse(result.recommendedCourse)}
                          className="rounded-xl bg-[#F5B951] hover:bg-[#F9C86E] text-[#070B14] font-bold px-4 py-2.5 text-xs inline-flex items-center gap-1.5 transition-colors"
                        >
                          Enquire: {result.recommendedCourse}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-[#C9D6EC] leading-relaxed">{result.summary}</p>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="rounded-xl bg-[#111B30] border border-emerald-400/20 p-3.5">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-300">Strengths</span>
                        <ul className="mt-2 space-y-1 text-xs text-[#C9D6EC] list-disc list-inside">
                          {(result.strengths || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                      <div className="rounded-xl bg-[#111B30] border border-[#F5B951]/25 p-3.5">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#F5B951]">Focus Areas</span>
                        <ul className="mt-2 space-y-1 text-xs text-[#C9D6EC] list-disc list-inside">
                          {(result.focusAreas || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    </div>
                    {result.dailyPracticeTip && (
                      <p className="text-xs text-[#C9D6EC] bg-[#0F172A] border border-white/10 rounded-xl px-3.5 py-2.5">
                        <strong className="text-[#6E96FF]">Daily habit:</strong> {result.dailyPracticeTip}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Collapsible Practice History Drawer */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-4 rounded-2xl bg-[#0D1526] border border-white/10 p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#9FB0CC]">
                    Recent Coaching A.I. Sessions (Saved on this device)
                  </span>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear
                    </button>
                  )}
                </div>
                {history.length === 0 ? (
                  <p className="text-xs text-[#7D91B5]">No recent practice sessions yet. Try any mode above to save progress locally.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {history.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveMode(item.mode);
                          setInput(item.prompt);
                          setShowHistory(false);
                        }}
                        className="text-left rounded-xl bg-[#070B14] hover:bg-[#111B30] border border-white/8 p-3 transition-colors"
                      >
                        <div className="flex items-center justify-between text-[10px] text-[#7D91B5] uppercase font-semibold mb-1">
                          <span className="text-[#F5B951]">{item.mode.replace('_', ' ')}</span>
                          <span>{item.createdAt}</span>
                        </div>
                        <p className="text-xs text-white line-clamp-2">{item.prompt}</p>
                        <p className="text-[11px] text-[#7D91B5] mt-1 line-clamp-1">{item.summary}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
    </>
  );

  if (embedded) return studioContent;

  return (
    <section
      id="coaching-ai"
      className="relative py-20 lg:py-28 bg-[#070B14] overflow-hidden border-y border-white/[0.06]"
    >
      <div className="absolute inset-0 bg-section-glow pointer-events-none" />
      <div className="absolute inset-0 bg-grid-subtle opacity-25 pointer-events-none" />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">{studioContent}</div>
    </section>
  );
};
