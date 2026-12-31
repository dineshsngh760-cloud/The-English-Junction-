import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, MessageCircle, Sparkles } from 'lucide-react';
import { HeroContent, SiteSettings } from '../types/site';
import { DynamicIcon } from './ui/Icon';
import { SafeImage } from './ui/SafeImage';
import { EASE_PREMIUM } from './ui/MotionPrimitives';
import { sanitizeHref } from '../utils/siteLogic';

interface HeroProps {
  hero: HeroContent;
  settings: SiteSettings;
  onOpenAssistant: () => void;
}

export function Hero({ hero, settings, onOpenAssistant }: HeroProps) {
  const buttonRadius =
    settings.buttonStyle === 'pill'
      ? '9999px'
      : settings.buttonStyle === 'sharp'
        ? '6px'
        : '12px';

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-hero-mesh pt-10 pb-14 md:pt-16 md:pb-20 border-b border-white/[0.06]"
    >
      <div className="absolute inset-0 bg-grid-subtle opacity-25 pointer-events-none" />
      <div className="relative max-w-[1280px] mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_PREMIUM }}
              className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-4"
            >
              {settings.tagline}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: EASE_PREMIUM }}
              className="font-heading font-bold text-white tracking-[-0.025em] leading-[1.05]"
              style={{ fontSize: 'clamp(2.5rem, 4.7vw, 4.2rem)' }}
            >
              <span className="block">{hero.headlineLine1}</span>
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#6E96FF] via-[#4B7BFF] to-[#F5B951]">
                {hero.headlineLine2}
              </span>
              <span className="block">{hero.headlineLine3}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: EASE_PREMIUM }}
              className="mt-6 text-[16px] md:text-[17px] leading-[1.68] text-[#B8C7E0] max-w-[54ch]"
            >
              {hero.supportingText}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18, ease: EASE_PREMIUM }}
              className="mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-3.5"
            >
              <a
                href={sanitizeHref(hero.primaryCtaHref)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-[14.5px] font-semibold text-white transition-all duration-150 hover:translate-y-[-1px] hover:brightness-110 shadow-[0_14px_32px_rgba(75,123,255,0.3)] active:translate-y-0 whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: 'var(--brand-secondary, #4B7BFF)',
                  borderRadius: buttonRadius,
                }}
              >
                <span>{hero.primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href={sanitizeHref(hero.secondaryCtaHref)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-[14.5px] font-semibold text-white bg-[#111B30]/90 border border-white/15 hover:border-[#F5B951]/60 hover:text-[#FFE3A6] transition-all duration-150 whitespace-nowrap shrink-0"
                style={{ borderRadius: buttonRadius }}
              >
                <MessageCircle className="w-4 h-4 text-[#F5B951]" />
                <span>{hero.secondaryCtaLabel}</span>
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.28 }}
              className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[#9FB0CC]"
            >
              <span>Zone-2, M.P. Nagar, Bhopal</span>
              <span aria-hidden="true" className="hidden sm:inline text-white/25">·</span>
              <a
                href="#coaching-ai"
                className="inline-flex items-center gap-1.5 font-semibold text-[#F5B951] hover:text-[#FFE3A6] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Try Coaching A.I.
              </a>
              <span aria-hidden="true" className="hidden sm:inline text-white/25">·</span>
              <button
                type="button"
                onClick={onOpenAssistant}
                className="font-medium text-[#6E96FF] hover:text-white hover:underline cursor-pointer transition-colors"
              >
                Course Guide
              </button>
            </motion.div>
          </div>

          {/* Right Editorial Photography Column */}
          <div className="lg:col-span-6 flex">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1, ease: EASE_PREMIUM }}
              className="relative w-full min-h-[340px] lg:min-h-[465px] rounded-[22px] overflow-hidden border border-white/12 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.75)] ring-1 ring-white/5"
            >
              <SafeImage
                src={hero.heroImageUrl}
                alt={hero.heroImageAlt}
                loading="eager"
                className="w-full h-full object-cover"
                fallbackTitle="The English Junction"
                fallbackCategory="Speaking"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070B14]/80 via-[#070B14]/15 to-transparent pointer-events-none"
              />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <p className="text-[13px] font-medium text-white/95 max-w-[36ch] leading-snug">
                  Real classroom conversations, interactive feedback, and confident speaking practice.
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Three Feature Cards cleanly placed below the hero split */}
        <div className="mt-10 md:mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-5">
          {hero.floatingCards.map((card, idx) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.22 + idx * 0.06, ease: EASE_PREMIUM }}
              className="bg-[#0F182B]/85 backdrop-blur-md border border-white/10 rounded-[16px] p-5 flex items-start gap-4 hover:border-[#4B7BFF]/45 hover:bg-[#131F36]/90 hover:-translate-y-0.5 transition-all duration-150"
            >
              <div className="w-10 h-10 rounded-xl bg-[#4B7BFF]/18 border border-[#4B7BFF]/30 text-[#F5B951] flex items-center justify-center shrink-0">
                <DynamicIcon name={card.icon} className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-heading text-[15px] font-semibold text-white leading-snug">
                  {card.title}
                </h2>
                <p className="mt-1 text-[13px] text-[#9FB0CC] leading-relaxed">
                  {card.subtitle}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Subtle animated scroll indicator */}
        <div className="mt-8 flex justify-center">
          <a
            href="#highlights"
            aria-label="Scroll to academy highlights"
            className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#7D91B5] hover:text-[#F5B951] transition-colors"
          >
            <span>Scroll to explore</span>
            <motion.span
              animate={{ y: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </motion.span>
          </a>
        </div>
      </div>
    </section>
  );
}
