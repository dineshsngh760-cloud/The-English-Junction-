import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Search,
  Languages,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Bookmark,
  Trash2,
  ExternalLink,
  AlertCircle,
  Loader2,
  ArrowRight,
  HelpCircle,
  Zap,
} from 'lucide-react';
import { useReadAloud } from '../hooks/useReadAloud';

type AnswerMode = 'concise' | 'detailed' | 'step_by_step' | 'exam';

interface AnswerPayload {
  directAnswer: string;
  explanation?: string;
  examples?: string[];
  keyTakeaways?: string[];
  hindiHint?: string;
  followUpQuestions?: string[];
}

interface QAEntry {
  id: string;
  question: string;
  mode: AnswerMode;
  bilingual: boolean;
  useWebSearch: boolean;
  answer: AnswerPayload;
  citations: Array<{ url: string; title?: string }>;
  createdAt: string;
}

interface AnswerAIProps {
  onStartQuiz?: (topic: string) => void;
}

const BOOKMARKS_KEY = 'tej_answer_ai_bookmarks_v1';

const ANSWER_MODES: Array<{ id: AnswerMode; label: string }> = [
  { id: 'concise', label: 'Quick Answer' },
  { id: 'detailed', label: 'Detailed' },
  { id: 'step_by_step', label: 'Step-by-Step' },
  { id: 'exam', label: 'Exam / Interview' },
];

const STARTER_QUESTIONS = [
  'Difference between "since" and "for" with easy examples',
  'How do I answer "Tell me about yourself" in an interview?',
  'When should I use "has been" vs "had been"?',
  'Give me 5 smart alternatives to saying "very good"',
];

export const AnswerAI: React.FC<AnswerAIProps> = ({ onStartQuiz }) => {
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<AnswerMode>('detailed');
  const [bilingual, setBilingual] = useState(true);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<QAEntry[]>([]);
  const [bookmarks, setBookmarks] = useState<QAEntry[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [bookmarkSearch, setBookmarkSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const readAloud = useReadAloud('Kore');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(BOOKMARKS_KEY);
      if (saved) setBookmarks(JSON.parse(saved));
    } catch {
      // ignore corrupted cache
    }
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const persistBookmarks = (next: QAEntry[]) => {
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next.slice(0, 20)));
    } catch {
      // ignore quota error
    }
  };

  const toggleBookmark = (entry: QAEntry) => {
    const exists = bookmarks.some((b) => b.id === entry.id);
    if (exists) {
      persistBookmarks(bookmarks.filter((b) => b.id !== entry.id));
    } else {
      persistBookmarks([entry, ...bookmarks]);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleSpeak = (id: string, text: string) => {
    readAloud.toggleSpeak(id, text);
  };

  const toggleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice input is not supported in this browser. You can type your question instead.');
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
    rec.onstart = () => setListening(true);
    rec.onerror = () => {
      setListening(false);
      setError('Could not hear clearly. Please check mic permission or type your question.');
    };
    rec.onend = () => setListening(false);
    rec.onresult = (event: any) => {
      const spoken = event?.results?.[0]?.[0]?.transcript;
      if (spoken) setQuestion((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    recognitionRef.current = rec;
    rec.start();
  };

  const askQuestion = async (override?: string) => {
    const q = (override ?? question).trim();
    if (q.length < 2) {
      setError('Please enter a question to get an answer.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const history = entries.slice(0, 3).reverse().flatMap((e) => [
        { role: 'user' as const, text: e.question },
        { role: 'assistant' as const, text: e.answer.directAnswer },
      ]);
      const res = await fetch('/api/ai/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          mode,
          bilingual,
          useWebSearch,
          history,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('Live A.I. features need the backend server and are unavailable on static hosting (like GitHub Pages).');
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not get an answer right now.');
      }

      const newEntry: QAEntry = {
        id: `${Date.now()}`,
        question: q,
        mode,
        bilingual,
        useWebSearch: Boolean(json.useWebSearch),
        answer: json.result || { directAnswer: '' },
        citations: Array.isArray(json.citations) ? json.citations : [],
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setEntries((prev) => [newEntry, ...prev]);
      setQuestion('');
    } catch (err: any) {
      setError(err?.message || 'Unable to reach Answer A.I. right now.');
    } finally {
      setLoading(false);
    }
  };

  const filteredBookmarks = bookmarks.filter((b) =>
    bookmarkSearch.trim()
      ? b.question.toLowerCase().includes(bookmarkSearch.trim().toLowerCase()) ||
        (b.answer.directAnswer || '').toLowerCase().includes(bookmarkSearch.trim().toLowerCase())
      : true
  );

  return (
    <div className="rounded-3xl bg-[#0D1526]/92 border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.55)] overflow-hidden backdrop-blur-xl">
      {/* Top Bar: Style & Smart Toggles */}
      <div className="p-4 sm:p-5 bg-[#09101E] border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {ANSWER_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                mode === m.id
                  ? 'bg-[#4B7BFF]/22 border-[#4B7BFF]/55 text-white'
                  : 'bg-transparent border-white/10 text-[#9FB0CC] hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setBilingual((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              bilingual
                ? 'bg-[#F5B951]/18 border-[#F5B951]/50 text-[#FFE3A6]'
                : 'bg-[#070B14] border-white/10 text-[#9FB0CC] hover:text-white'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            English + Hinglish
          </button>

          <button
            type="button"
            onClick={() => setUseWebSearch((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              useWebSearch
                ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-200'
                : 'bg-[#070B14] border-white/10 text-[#9FB0CC] hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            Live Web Search
          </button>

          <button
            type="button"
            onClick={() => setShowBookmarks((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold bg-[#111B30] hover:bg-[#172440] border border-white/10 text-[#C9D6EC] cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#F5B951]" />
            Saved ({bookmarks.length})
          </button>
        </div>
      </div>

      {/* Input Zone */}
      <div className="p-5 sm:p-6 border-b border-white/[0.08] bg-[#0B1222]">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  askQuestion();
                }
              }}
              placeholder="Ask any English, grammar, exam, interview, or study question..."
              className="w-full rounded-2xl bg-[#070B14] border border-white/12 focus:border-[#4B7BFF] focus:ring-2 focus:ring-[#4B7BFF]/25 pl-4 pr-12 py-3.5 text-sm text-white placeholder-[#5B6E91] outline-none"
            />
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label="Speak question"
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                listening ? 'bg-rose-500/25 text-rose-200 animate-pulse' : 'text-[#9FB0CC] hover:text-[#F5B951]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => askQuestion()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#4B7BFF] to-[#3B66EB] hover:from-[#5C89FF] hover:to-[#4B7BFF] disabled:opacity-60 text-white font-bold px-6 py-3.5 text-sm shadow-[0_12px_28px_rgba(75,123,255,0.28)] cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {loading ? 'Thinking...' : 'Get Answer'}
          </button>
        </div>

        {/* Starter chips */}
        <div className="mt-3 flex flex-wrap gap-2">
          {STARTER_QUESTIONS.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => askQuestion(sq)}
              className="text-left rounded-xl bg-[#070B14]/80 hover:bg-[#15223B] border border-white/8 hover:border-[#4B7BFF]/40 px-3 py-1.5 text-[11px] text-[#9FB0CC] hover:text-white transition-colors cursor-pointer"
            >
              {sq}
            </button>
          ))}
        </div>

        {(error || readAloud.error) && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-500/12 border border-rose-400/25 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
            <span>{error || readAloud.error}</span>
          </div>
        )}
      </div>

      {/* Saved Bookmarks Panel */}
      <AnimatePresence>
        {showBookmarks && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-white/[0.08] bg-[#080E1B]"
          >
            <div className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#F5B951]">
                  Saved Q&amp;A Bookmarks
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={bookmarkSearch}
                    onChange={(e) => setBookmarkSearch(e.target.value)}
                    placeholder="Filter saved..."
                    className="rounded-lg bg-[#070B14] border border-white/10 px-2.5 py-1 text-xs text-white placeholder-[#5B6E91] outline-none"
                  />
                  {bookmarks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => persistBookmarks([])}
                      className="text-xs text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear
                    </button>
                  )}
                </div>
              </div>

              {filteredBookmarks.length === 0 ? (
                <p className="text-xs text-[#7D91B5]">No saved answers yet. Click the bookmark icon on any answer to save it on this device.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {filteredBookmarks.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setEntries((prev) => (prev.some((e) => e.id === b.id) ? prev : [b, ...prev]));
                        setShowBookmarks(false);
                      }}
                      className="text-left rounded-xl bg-[#0D1526] hover:bg-[#142038] border border-white/8 p-3 transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-white line-clamp-1">{b.question}</p>
                      <p className="text-[11px] text-[#9FB0CC] mt-1 line-clamp-2">{b.answer.directAnswer}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Answer Feed */}
      <div className="p-5 sm:p-6 bg-[#0A1120] min-h-[340px] max-h-[620px] overflow-y-auto space-y-5">
        {loading && entries.length === 0 && (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#4B7BFF]/15 border border-[#4B7BFF]/35 flex items-center justify-center mb-3">
              <Loader2 className="w-5 h-5 text-[#6E96FF] animate-spin" />
            </div>
            <p className="text-sm font-semibold text-white">Crafting a crystal-clear answer...</p>
          </div>
        )}

        {!loading && entries.length === 0 && (
          <div className="py-14 flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4B7BFF]/20 to-[#F5B951]/20 border border-white/10 flex items-center justify-center text-[#F5B951] mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h4 className="font-heading text-xl font-bold text-white">Ask Anything, Get the Perfect Answer</h4>
            <p className="mt-2 text-sm text-[#9FB0CC] max-w-md leading-relaxed">
              Instant structured explanations, real-life examples, optional <strong className="text-[#FFE3A6]">Hinglish hints</strong>, live web verification, and clickable follow-up questions.
            </p>
          </div>
        )}

        {entries.map((entry) => {
          const isSaved = bookmarks.some((b) => b.id === entry.id);
          const fullSpeakText = [entry.answer.directAnswer, entry.answer.explanation]
            .filter(Boolean)
            .join(' ');
          return (
            <motion.article
              key={entry.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-[#0F182B] border border-white/10 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E96FF]">
                    {entry.useWebSearch ? 'Web-Verified Answer' : entry.mode.replace('_', ' ')} · {entry.createdAt}
                  </span>
                  <h4 className="font-heading text-lg font-bold text-white mt-0.5">{entry.question}</h4>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSpeak(entry.id, fullSpeakText)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      readAloud.activeId === entry.id
                        ? 'bg-[#4B7BFF]/22 border-[#4B7BFF]/55 text-white'
                        : readAloud.loadingId === entry.id
                          ? 'bg-[#172440] border-[#F5B951]/45 text-[#FFE3A6]'
                          : 'bg-[#070B14] hover:bg-[#172440] border-white/10 text-[#C9D6EC]'
                    }`}
                  >
                    {readAloud.loadingId === entry.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B951]" />
                    ) : readAloud.activeId === entry.id ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#F5B951]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#6E96FF]" />
                    )}
                    {readAloud.loadingId === entry.id
                      ? 'Loading...'
                      : readAloud.activeId === entry.id
                        ? 'Stop'
                        : 'Read'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(entry.id, fullSpeakText)}
                    className="rounded-lg bg-[#070B14] hover:bg-[#172440] border border-white/10 px-2.5 py-1.5 text-[11px] text-[#C9D6EC] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === entry.id ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(entry)}
                    aria-label="Bookmark answer"
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                      isSaved
                        ? 'bg-[#F5B951]/20 border-[#F5B951]/50 text-[#FFE3A6]'
                        : 'bg-[#070B14] border-white/10 text-[#9FB0CC] hover:text-white'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Direct Answer Highlight */}
              <div className="rounded-xl bg-[#4B7BFF]/14 border border-[#4B7BFF]/35 p-4">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#90B4FF] block mb-1">
                  Direct Answer
                </span>
                <p className="text-sm sm:text-[15px] text-white leading-relaxed whitespace-pre-line font-medium">
                  {entry.answer.directAnswer}
                </p>
              </div>

              {entry.answer.explanation && (
                <p className="text-sm text-[#C9D6EC] leading-relaxed whitespace-pre-line">
                  {entry.answer.explanation}
                </p>
              )}

              {Array.isArray(entry.answer.examples) && entry.answer.examples.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-300">
                    Clear Examples
                  </span>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {entry.answer.examples.map((ex, i) => (
                      <div key={i} className="rounded-xl bg-[#070B14] border border-white/8 px-3.5 py-2.5 text-xs text-[#E3EBF8]">
                        {ex}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(entry.answer.keyTakeaways) && entry.answer.keyTakeaways.length > 0 && (
                <ul className="space-y-1 text-xs text-[#C9D6EC] list-disc list-inside">
                  {entry.answer.keyTakeaways.map((kt, i) => (
                    <li key={i}>{kt}</li>
                  ))}
                </ul>
              )}

              {entry.answer.hindiHint && (
                <div className="rounded-xl bg-[#F5B951]/10 border border-[#F5B951]/30 px-4 py-3 text-xs text-[#FFE3A6] leading-relaxed">
                  <strong className="mr-1.5">Hinglish Hint:</strong>
                  {entry.answer.hindiHint}
                </div>
              )}

              {entry.citations.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {entry.citations.map((c, i) => (
                    <a
                      key={i}
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#070B14] border border-white/10 hover:border-[#4B7BFF]/50 px-2.5 py-1 text-[11px] text-[#90B4FF] hover:text-white"
                    >
                      {c.title || 'Source'} <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}

              {/* Follow-up & Quiz Actions */}
              <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {(entry.answer.followUpQuestions || []).map((fq, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => askQuestion(fq)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#111B30] hover:bg-[#182644] border border-white/10 px-2.5 py-1.5 text-[11px] text-[#C9D6EC] hover:text-white transition-colors cursor-pointer"
                    >
                      <HelpCircle className="w-3 h-3 text-[#6E96FF]" />
                      {fq}
                    </button>
                  ))}
                </div>

                {onStartQuiz && (
                  <button
                    type="button"
                    onClick={() => onStartQuiz(entry.question.slice(0, 60))}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F5B951] hover:text-[#FFE3A6] cursor-pointer shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Practice Quiz <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
};
