import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FileText,
  Globe,
  Loader2,
  MapPin,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';

type AssistantTab = 'chat' | 'match' | 'analyze' | 'explore';

interface SmartAssistantDrawerProps {
  open: boolean;
  initialTab?: AssistantTab;
  onClose: () => void;
  onSelectCourseTitle: (title: string) => void;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

interface CourseMatch {
  courseId: string;
  title: string;
  category: string;
  shortDescription: string;
  level: string;
  score: number;
}

export function SmartAssistantDrawer({
  open,
  initialTab = 'chat',
  onClose,
  onSelectCourseTitle,
}: SmartAssistantDrawerProps) {
  const [tab, setTab] = useState<AssistantTab>(initialTab);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Hello! I am the course guide for The English Junction, M.P. Nagar, Bhopal. Ask me which course fits your goal, interview preparation tips, or how to enquire on WhatsApp.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [prevId, setPrevId] = useState<string | undefined>(undefined);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [goalQuery, setGoalQuery] = useState('');
  const [matchLoading, setMatchLoading] = useState(false);
  const [matches, setMatches] = useState<CourseMatch[]>([]);
  const [goalClassification, setGoalClassification] = useState<Record<string, any> | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analyzePrompt, setAnalyzePrompt] = useState('');
  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [analysisText, setAnalysisText] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [groundQuery, setGroundQuery] = useState('');
  const [groundMode, setGroundMode] = useState<'search' | 'maps'>('search');
  const [groundLoading, setGroundLoading] = useState(false);
  const [groundResult, setGroundResult] = useState<{
    answer: string;
    citations: Array<{ url: string; title?: string }>;
  } | null>(null);
  const [groundError, setGroundError] = useState<string | null>(null);

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    setChatError(null);
    setChatInput('');
    const nextHistory = [...messages, { role: 'user' as const, text }];
    setMessages(nextHistory);
    setChatLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          previousInteractionId: prevId,
          history: messages.slice(-8),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Chat request failed.');
      setPrevId(json.interactionId);
      setMessages([...nextHistory, { role: 'assistant', text: json.reply }]);
    } catch (err: any) {
      setChatError(err?.message || 'Unable to reach assistant.');
    } finally {
      setChatLoading(false);
    }
  };

  const runCourseMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalQuery.trim() || matchLoading) return;
    setMatchError(null);
    setMatchLoading(true);
    try {
      const [matchRes, classifyRes] = await Promise.all([
        fetch('/api/ai/match-courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: goalQuery }),
        }),
        fetch('/api/ai/classify-goal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goal: goalQuery }),
        }).catch(() => null),
      ]);
      const matchJson = await matchRes.json();
      if (!matchRes.ok) throw new Error(matchJson.error || 'Could not match courses.');
      setMatches(matchJson.matches || []);
      if (classifyRes && classifyRes.ok) {
        const clsJson = await classifyRes.json();
        setGoalClassification(clsJson.answers || null);
      } else {
        setGoalClassification(null);
      }
    } catch (err: any) {
      setMatchError(err?.message || 'Matching failed.');
    } finally {
      setMatchLoading(false);
    }
  };

  const runFileAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || analyzeLoading) return;
    setAnalyzeError(null);
    setAnalysisText(null);
    setAnalyzeLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      if (analyzePrompt.trim()) fd.append('prompt', analyzePrompt.trim());
      const res = await fetch('/api/ai/analyze', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Analysis failed.');
      setAnalysisText(json.analysis);
    } catch (err: any) {
      setAnalyzeError(err?.message || 'Unable to analyze file.');
    } finally {
      setAnalyzeLoading(false);
    }
  };

  const runGround = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groundQuery.trim() || groundLoading) return;
    setGroundError(null);
    setGroundResult(null);
    setGroundLoading(true);
    try {
      const res = await fetch('/api/ai/ground', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: groundQuery, mode: groundMode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Search failed.');
      setGroundResult({ answer: json.answer, citations: json.citations || [] });
    } catch (err: any) {
      setGroundError(err?.message || 'Unable to search.');
    } finally {
      setGroundLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-[#03060C]/75 backdrop-blur-md flex justify-end"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Course Guide and Learning Tools"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] h-full bg-[#0B1222] border-l border-white/10 shadow-2xl flex flex-col"
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#4B7BFF]/20 border border-[#4B7BFF]/35 text-[#F5B951] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-heading text-[16px] font-bold text-white">
                    Academy Course Guide
                  </h2>
                  <p className="text-[11.5px] text-[#9FB0CC]">
                    Chat, course matching &amp; study file review
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close course guide"
                className="p-2 rounded-lg hover:bg-white/8 cursor-pointer text-[#9FB0CC] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-2.5 border-b border-white/10 flex gap-1 bg-[#070B14]">
              {(
                [
                  ['chat', 'Guide Chat', MessageCircle],
                  ['match', 'Match', Search],
                  ['analyze', 'File Review', FileText],
                  ['explore', 'Search', Globe],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-[8px] text-[12px] font-semibold transition-colors cursor-pointer ${
                    tab === id
                      ? 'bg-[#4B7BFF] text-white shadow-sm'
                      : 'text-[#9FB0CC] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {tab === 'chat' && (
                <div className="flex flex-col h-full">
                  <div className="flex-1 space-y-3 mb-4">
                    {messages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`rounded-[12px] px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-line ${
                          m.role === 'user'
                            ? 'bg-[#4B7BFF] text-white ml-8'
                            : 'bg-[#111B30] text-[#E3EBF8] mr-6 border border-white/10'
                        }`}
                      >
                        {m.text}
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="inline-flex items-center gap-2 text-[13px] text-[#9FB0CC]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#6E96FF]" />
                        <span>Thinking...</span>
                      </div>
                    )}
                    {chatError && (
                      <p className="text-[12.5px] text-rose-200 bg-rose-500/12 border border-rose-400/25 rounded-lg p-3">
                        {chatError}
                      </p>
                    )}
                  </div>
                  <form onSubmit={sendChat} className="flex gap-2 pt-2 border-t border-white/10">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask about courses or speaking practice..."
                      className="flex-1 px-3.5 py-2.5 rounded-[10px] bg-[#070B14] border border-white/12 text-white placeholder-[#5B6E91] text-[13.5px] focus:outline-none focus:border-[#4B7BFF]"
                    />
                    <button
                      type="submit"
                      disabled={chatLoading}
                      aria-label="Send message"
                      className="px-3.5 py-2.5 rounded-[10px] bg-[#4B7BFF] text-white hover:bg-[#5E8BFF] disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}

              {tab === 'match' && (
                <div className="space-y-4">
                  <p className="text-[13.5px] text-[#9FB0CC] leading-relaxed">
                    Tell us your speaking goal (for example, preparing for campus placement interviews or speaking fluently at work). We match published courses by meaning.
                  </p>
                  <form onSubmit={runCourseMatch} className="space-y-3">
                    <textarea
                      rows={3}
                      value={goalQuery}
                      onChange={(e) => setGoalQuery(e.target.value)}
                      placeholder="e.g., I understand English but freeze in job interviews..."
                      className="w-full px-3.5 py-2.5 rounded-[10px] bg-[#070B14] border border-white/12 text-white placeholder-[#5B6E91] text-[13.5px] focus:outline-none focus:border-[#4B7BFF]"
                    />
                    <button
                      type="submit"
                      disabled={matchLoading}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-[10px] bg-[#4B7BFF] text-white text-[13.5px] font-semibold hover:bg-[#5E8BFF] disabled:opacity-50 cursor-pointer"
                    >
                      {matchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                      <span>Match Courses</span>
                    </button>
                  </form>

                  {matchError && (
                    <p className="text-[12.5px] text-rose-200 bg-rose-500/12 border border-rose-400/25 rounded-lg p-3">
                      {matchError}
                    </p>
                  )}

                  {goalClassification?.recommended_track?.choice && (
                    <div className="rounded-[12px] bg-[#4B7BFF]/15 border border-[#4B7BFF]/30 p-3.5 text-[13px]">
                      <p className="font-semibold text-white">
                        Suggested Track: {String(goalClassification.recommended_track.choice).replace('_', ' ')}
                      </p>
                      {goalClassification.readiness_level?.score !== undefined && (
                        <p className="text-[#C9D6EC] mt-1">
                          Goal clarity score: {Number(goalClassification.readiness_level.score).toFixed(1)} / 3.0
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {matches.map((m) => (
                      <div key={m.courseId} className="rounded-[12px] border border-white/10 p-4 bg-[#111B30]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-heading text-[15px] font-bold text-white">{m.title}</p>
                          <span className="font-mono-tabular text-[11.5px] text-[#F5B951] font-medium">
                            {Math.round(m.score * 100)}% fit
                          </span>
                        </div>
                        <p className="mt-1 text-[12.5px] text-[#9FB0CC]">{m.shortDescription}</p>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCourseTitle(m.title);
                            onClose();
                          }}
                          className="mt-2.5 text-[12.5px] font-semibold text-[#6E96FF] hover:text-[#F5B951] hover:underline cursor-pointer"
                        >
                          Enquire about {m.title}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'analyze' && (
                <div className="space-y-4">
                  <p className="text-[13.5px] text-[#9FB0CC] leading-relaxed">
                    Upload a resume, essay, PDF, Word/Excel/PPT file, image, or short clip for grammar clarity, key takeaways, and communication feedback.
                  </p>
                  <form onSubmit={runFileAnalysis} className="space-y-3">
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.docx,.xlsx,.pptx,.txt,image/jpeg,image/png,image/webp,video/mp4,video/webm"
                      className="hidden"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="w-full py-5 px-4 rounded-[12px] border border-dashed border-[#4B7BFF]/45 bg-[#111B30] flex flex-col items-center gap-1.5 text-[13px] text-[#E3EBF8] hover:bg-[#172440] cursor-pointer"
                    >
                      <Upload className="w-5 h-5 text-[#F5B951]" />
                      <span className="font-medium">
                        {selectedFile ? selectedFile.name : 'Choose file (PDF, DOCX, XLSX, PPTX, Image, Video)'}
                      </span>
                    </button>
                    <input
                      type="text"
                      value={analyzePrompt}
                      onChange={(e) => setAnalyzePrompt(e.target.value)}
                      placeholder="Optional focus (e.g., check interview clarity)"
                      className="w-full px-3.5 py-2.5 rounded-[10px] bg-[#070B14] border border-white/12 text-white placeholder-[#5B6E91] text-[13.5px]"
                    />
                    <button
                      type="submit"
                      disabled={!selectedFile || analyzeLoading}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-[10px] bg-[#4B7BFF] text-white text-[13.5px] font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {analyzeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                      <span>Analyze File</span>
                    </button>
                  </form>

                  {analyzeError && (
                    <p className="text-[12.5px] text-rose-200 bg-rose-500/12 border border-rose-400/25 rounded-lg p-3">
                      {analyzeError}
                    </p>
                  )}
                  {analysisText && (
                    <div className="rounded-[12px] bg-[#111B30] border border-white/10 p-4 text-[13.5px] leading-relaxed whitespace-pre-line text-[#E3EBF8]">
                      {analysisText}
                    </div>
                  )}
                </div>
              )}

              {tab === 'explore' && (
                <div className="space-y-4">
                  <p className="text-[13.5px] text-[#9FB0CC] leading-relaxed">
                    Look up current English exam updates or nearby landmarks around M.P. Nagar, Bhopal with cited sources.
                  </p>
                  <div className="flex gap-1.5 p-1 bg-[#070B14] rounded-[9px] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setGroundMode('search')}
                      className={`flex-1 py-1.5 text-[12.5px] font-semibold rounded-[7px] cursor-pointer ${
                        groundMode === 'search' ? 'bg-[#4B7BFF] text-white' : 'text-[#9FB0CC]'
                      }`}
                    >
                      Web Search
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroundMode('maps')}
                      className={`flex-1 py-1.5 text-[12.5px] font-semibold rounded-[7px] cursor-pointer ${
                        groundMode === 'maps' ? 'bg-[#4B7BFF] text-white' : 'text-[#9FB0CC]'
                      }`}
                    >
                      Nearby Places
                    </button>
                  </div>

                  <form onSubmit={runGround} className="flex gap-2">
                    <input
                      type="text"
                      value={groundQuery}
                      onChange={(e) => setGroundQuery(e.target.value)}
                      placeholder={
                        groundMode === 'maps'
                          ? 'e.g., Landmarks near Sharma Vishnu MP Nagar Bhopal'
                          : 'e.g., Latest IELTS speaking test format'
                      }
                      className="flex-1 px-3.5 py-2.5 rounded-[10px] bg-[#070B14] border border-white/12 text-white placeholder-[#5B6E91] text-[13.5px]"
                    />
                    <button
                      type="submit"
                      disabled={groundLoading}
                      className="px-4 py-2.5 rounded-[10px] bg-[#F5B951] text-[#070B14] text-[13px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      {groundLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Go'}
                    </button>
                  </form>

                  {groundError && (
                    <p className="text-[12.5px] text-rose-200 bg-rose-500/12 border border-rose-400/25 rounded-lg p-3">
                      {groundError}
                    </p>
                  )}

                  {groundResult && (
                    <div className="space-y-3">
                      <div className="rounded-[12px] bg-[#111B30] border border-white/10 p-4 text-[13.5px] leading-relaxed whitespace-pre-line text-[#E3EBF8]">
                        {groundResult.answer}
                      </div>
                      {groundResult.citations.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[12px] font-semibold text-[#9FB0CC]">Sources</p>
                          {groundResult.citations.map((c, idx) => (
                            <a
                              key={idx}
                              href={c.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-[12.5px] text-[#6E96FF] hover:text-[#F5B951] hover:underline truncate"
                            >
                              {groundMode === 'maps' ? (
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <Globe className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span className="truncate">{c.title || c.url}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
