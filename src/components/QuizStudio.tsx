import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Layers,
  ListChecks,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Award,
} from 'lucide-react';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  memoryTip: string;
}

interface QuizDeck {
  title: string;
  topic: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  questions: QuizQuestion[];
}

interface QuizStudioProps {
  initialTopic?: string;
}

const SAVED_DECK_KEY = 'tej_quiz_studio_deck_v1';

const PRESET_TOPICS = [
  'Tenses & Verbs',
  'Prepositions (in, on, at)',
  'Job Interview English',
  'Common Grammar Mistakes',
  'Business Vocabulary',
  'Idioms & Daily Phrases',
];

export const QuizStudio: React.FC<QuizStudioProps> = ({ initialTopic }) => {
  const [topic, setTopic] = useState(initialTopic || 'Tenses & Verbs');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [viewMode, setViewMode] = useState<'quiz' | 'flashcards'>('quiz');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deck, setDeck] = useState<QuizDeck | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVED_DECK_KEY);
      if (saved) setDeck(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const generateDeck = async (customTopic?: string) => {
    const target = (customTopic ?? topic).trim();
    if (target.length < 2) {
      setError('Enter a topic to build your quiz.');
      return;
    }
    setLoading(true);
    setError(null);
    setAnswers({});
    setCardIndex(0);
    setFlipped(false);

    try {
      const res = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: target, difficulty, count: 5 }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('A.I. quiz generation needs the backend server and is unavailable on static hosting (like GitHub Pages).');
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not generate quiz questions.');
      }
      const nextDeck: QuizDeck = {
        title: json.title || `${target} Practice`,
        topic: target,
        difficulty,
        questions: Array.isArray(json.questions) ? json.questions : [],
      };
      setDeck(nextDeck);
      try {
        localStorage.setItem(SAVED_DECK_KEY, JSON.stringify(nextDeck));
      } catch {
        // ignore quota
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to generate quiz right now.');
    } finally {
      setLoading(false);
    }
  };

  const totalQuestions = deck?.questions.length || 0;
  const answeredCount = Object.keys(answers).length;
  const correctCount = (deck?.questions || []).filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  const activeCard = deck?.questions[cardIndex];

  return (
    <div className="rounded-3xl bg-[#0D1526]/92 border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.55)] overflow-hidden backdrop-blur-xl">
      {/* Generator Controls */}
      <div className="p-5 bg-[#09101E] border-b border-white/[0.08] space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') generateDeck();
            }}
            placeholder="Any topic (e.g., Prepositions, IELTS Speaking, Active/Passive Voice)..."
            className="flex-1 rounded-xl bg-[#070B14] border border-white/12 focus:border-[#4B7BFF] px-4 py-3 text-sm text-white placeholder-[#5B6E91] outline-none"
          />

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as any)}
            className="rounded-xl bg-[#070B14] border border-white/12 px-3.5 py-3 text-xs font-semibold text-white outline-none focus:border-[#4B7BFF]"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <button
            type="button"
            onClick={() => generateDeck()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B951] to-[#E5A23A] hover:brightness-105 disabled:opacity-60 text-[#070B14] font-bold px-5 py-3 text-xs sm:text-sm cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Building...' : 'Generate 5 Q&A'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {PRESET_TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTopic(t);
                  generateDeck(t);
                }}
                className="rounded-lg bg-[#070B14] hover:bg-[#15223B] border border-white/8 px-2.5 py-1 text-[11px] text-[#9FB0CC] hover:text-white transition-colors cursor-pointer"
              >
                {t}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl bg-[#070B14] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('quiz')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                viewMode === 'quiz' ? 'bg-[#4B7BFF] text-white' : 'text-[#9FB0CC] hover:text-white'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" /> Quiz
            </button>
            <button
              type="button"
              onClick={() => setViewMode('flashcards')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                viewMode === 'flashcards' ? 'bg-[#4B7BFF] text-white' : 'text-[#9FB0CC] hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Flashcards
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-500/12 border border-rose-400/25 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="p-6 bg-[#0A1120] min-h-[340px]">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-7 h-7 text-[#F5B951] animate-spin mb-3" />
            <p className="text-sm font-semibold text-white">Creating interactive questions &amp; flashcards...</p>
          </div>
        ) : !deck || deck.questions.length === 0 ? (
          <div className="py-14 flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-[#111B30] border border-white/10 flex items-center justify-center text-[#F5B951] mb-4">
              <Award className="w-5 h-5" />
            </div>
            <h4 className="font-heading text-xl font-bold text-white">Rapid Q&amp;A Quiz &amp; Flashcards</h4>
            <p className="mt-2 text-sm text-[#9FB0CC] max-w-md">
              Pick a preset topic above or enter any subject to generate 5 interactive questions with explanations and flip-card memory tips.
            </p>
          </div>
        ) : viewMode === 'quiz' ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/8">
              <div>
                <h4 className="font-heading text-lg font-bold text-white">{deck.title}</h4>
                <span className="text-[11px] text-[#9FB0CC] uppercase tracking-[0.12em]">
                  {deck.difficulty} · {answeredCount}/{totalQuestions} answered
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-[#4B7BFF]/15 border border-[#4B7BFF]/35 px-3 py-1.5 text-xs font-bold text-white">
                  Score: {correctCount}/{totalQuestions}
                </span>
                <button
                  type="button"
                  onClick={() => setAnswers({})}
                  className="inline-flex items-center gap-1 text-xs text-[#9FB0CC] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {deck.questions.map((q, idx) => {
                const picked = answers[q.id];
                const isAnswered = picked !== undefined;
                return (
                  <div key={q.id} className="rounded-2xl bg-[#0F182B] border border-white/10 p-4 sm:p-5 space-y-3">
                    <p className="text-sm font-semibold text-white">
                      <span className="text-[#F5B951] mr-2">Q{idx + 1}.</span>
                      {q.question}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const chosen = picked === optIdx;
                        const isRight = optIdx === q.correctIndex;
                        let cls = 'bg-[#070B14] border-white/10 text-[#C9D6EC] hover:border-[#4B7BFF]/50';
                        if (isAnswered) {
                          if (isRight) cls = 'bg-emerald-500/18 border-emerald-400/55 text-emerald-100';
                          else if (chosen) cls = 'bg-rose-500/18 border-rose-400/55 text-rose-100';
                          else cls = 'bg-[#070B14]/60 border-white/6 text-[#7D91B5]';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`text-left rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                          >
                            <span>{opt}</span>
                            {isAnswered && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />}
                            {isAnswered && chosen && !isRight && <XCircle className="w-4 h-4 text-rose-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    {isAnswered && (
                      <div className="rounded-xl bg-[#070B14] border border-white/8 px-3.5 py-2.5 text-xs text-[#C9D6EC] space-y-1">
                        <p>{q.explanation}</p>
                        {q.memoryTip && (
                          <p className="text-[#FFE3A6]">
                            <strong>Memory tip:</strong> {q.memoryTip}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          activeCard && (
            <div className="flex flex-col items-center justify-center py-6 space-y-5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9FB0CC]">
                Flashcard {cardIndex + 1} of {totalQuestions} · Click card to flip
              </span>
              <motion.button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                whileTap={{ scale: 0.99 }}
                className="w-full max-w-xl min-h-[220px] rounded-3xl bg-gradient-to-br from-[#13203A] to-[#0B1222] border border-[#4B7BFF]/40 p-7 text-center shadow-[0_20px_50px_rgba(0,0,0,0.45)] flex flex-col items-center justify-center gap-3 cursor-pointer"
              >
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5B951]">
                  {flipped ? 'Correct Answer & Tip' : 'Question'}
                </span>
                {!flipped ? (
                  <p className="font-heading text-xl font-bold text-white leading-snug">
                    {activeCard.question}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    <p className="font-heading text-xl font-bold text-emerald-300">
                      {activeCard.options[activeCard.correctIndex]}
                    </p>
                    <p className="text-xs sm:text-sm text-[#C9D6EC]">{activeCard.explanation}</p>
                    {activeCard.memoryTip && (
                      <p className="text-xs text-[#FFE3A6]">
                        <strong>Tip:</strong> {activeCard.memoryTip}
                      </p>
                    )}
                  </div>
                )}
              </motion.button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex((i) => (i - 1 + totalQuestions) % totalQuestions);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#111B30] hover:bg-[#172440] border border-white/10 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex((i) => (i + 1) % totalQuestions);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#111B30] hover:bg-[#172440] border border-white/10 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};
