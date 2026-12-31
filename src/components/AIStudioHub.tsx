import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PhoneCall, Zap, Sparkles, Award } from 'lucide-react';
import { LiveVoiceAI } from './LiveVoiceAI';
import { AnswerAI } from './AnswerAI';
import { CoachingAI } from './CoachingAI';
import { QuizStudio } from './QuizStudio';

export type AIStudioTab = 'live' | 'answer' | 'coach' | 'quiz';

interface AIStudioHubProps {
  activeTab: AIStudioTab;
  onTabChange: (tab: AIStudioTab) => void;
  onEnquireCourse: (courseTitle: string) => void;
}

const TABS: Array<{
  id: AIStudioTab;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}> = [
  {
    id: 'live',
    label: 'Live Voice A.I.',
    subtitle: 'Talks aloud & runs Q&A',
    icon: PhoneCall,
    accent: 'text-[#F5B951]',
  },
  {
    id: 'answer',
    label: 'Perfect Answer A.I.',
    subtitle: 'Instant answers & Hinglish',
    icon: Zap,
    accent: 'text-[#6E96FF]',
  },
  {
    id: 'coach',
    label: 'Coaching A.I.',
    subtitle: 'Grammar, email & interview',
    icon: Sparkles,
    accent: 'text-emerald-300',
  },
  {
    id: 'quiz',
    label: 'Quiz & Flashcards',
    subtitle: 'Interactive Q&A decks',
    icon: Award,
    accent: 'text-[#FFE3A6]',
  },
];

export const AIStudioHub: React.FC<AIStudioHubProps> = ({
  activeTab,
  onTabChange,
  onEnquireCourse,
}) => {
  const [quizTopic, setQuizTopic] = useState<string>('');

  const handleOpenQuizForTopic = (topic: string) => {
    setQuizTopic(topic);
    onTabChange('quiz');
  };

  return (
    <section
      id="coaching-ai"
      className="relative py-16 lg:py-20 bg-[#070B14] overflow-hidden border-y border-white/[0.06]"
    >
      <div className="absolute inset-0 bg-section-glow pointer-events-none" />
      <div className="absolute inset-0 bg-grid-subtle opacity-25 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        {/* Section Header */}
        <div className="max-w-3xl mb-7">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B951] mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Next-Gen Learning Suite
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-white leading-[1.08] tracking-tight">
            Talk Live. Ask Anything.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6E96FF] via-[#4B7BFF] to-[#F5B951]">
              Master English.
            </span>
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-[#9FB0CC] leading-relaxed">
            Switch effortlessly between our <strong className="text-white">real-time talking Live Voice A.I.</strong> (Gemini Live), <strong className="text-white">Perfect Answer A.I.</strong> with Hinglish hints &amp; web verification, 6-mode <strong className="text-white">Coaching A.I.</strong>, and interactive <strong className="text-white">Quiz &amp; Flashcards</strong>.
          </p>
        </div>

        {/* Clean 4-Tab Hub Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-[#4B7BFF]/22 via-[#111D35] to-[#0D1526] border-[#4B7BFF]/65 shadow-[0_14px_34px_rgba(75,123,255,0.2)]'
                    : 'bg-[#0B1222]/85 border-white/10 hover:border-white/22 hover:bg-[#0F182B]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                      active
                        ? 'bg-[#4B7BFF]/20 border-[#4B7BFF]/45'
                        : 'bg-[#070B14] border-white/10'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${tab.accent}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{tab.label}</div>
                    <div className="text-[11px] text-[#9FB0CC] truncate">{tab.subtitle}</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Studio Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'live' && (
              <LiveVoiceAI
                onEnquireCourse={onEnquireCourse}
                onStartQuiz={handleOpenQuizForTopic}
              />
            )}
            {activeTab === 'answer' && (
              <AnswerAI onStartQuiz={handleOpenQuizForTopic} />
            )}
            {activeTab === 'coach' && (
              <CoachingAI onEnquireCourse={onEnquireCourse} embedded />
            )}
            {activeTab === 'quiz' && (
              <QuizStudio initialTopic={quizTopic} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
