import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AboutContent, TrustHighlight } from '../types/site';
import { DynamicIcon } from './ui/Icon';
import { SafeImage } from './ui/SafeImage';
import { Reveal } from './ui/MotionPrimitives';
import { sanitizeHref } from '../utils/siteLogic';

export function TrustHighlightsStrip({ highlights }: { highlights: TrustHighlight[] }) {
  return (
    <section id="highlights" className="bg-[#0B1222] border-b border-white/[0.07]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 md:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {highlights.map((item, idx) => (
            <Reveal key={item.id} delay={idx * 0.05}>
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#4B7BFF]/15 border border-[#4B7BFF]/30 text-[#F5B951] flex items-center justify-center shrink-0 mt-0.5">
                  <DynamicIcon name={item.icon} className="w-[18px] h-[18px]" />
                </div>
                <div>
                  <h3 className="font-heading text-[15px] font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#9FB0CC]">
                    {item.description}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSection({ about }: { about: AboutContent }) {
  return (
    <section id="about" className="py-20 md:py-24 bg-[#070B14] relative overflow-hidden">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left Photography Frame */}
          <Reveal className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[340px] lg:min-h-[450px]">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-4 -right-4 w-full h-full rounded-[22px] border border-[#F5B951]/25 bg-[#111B30]/40"
              />
              <div className="relative w-full h-full rounded-[22px] overflow-hidden border border-white/12 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.75)]">
                <SafeImage
                  src={about.imageUrl}
                  alt={about.imageAlt}
                  className="w-full h-full object-cover"
                  fallbackTitle="The English Junction Studio"
                  fallbackCategory="Institute"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#070B14]/82 via-transparent to-transparent"
                />
                <div className="absolute bottom-5 left-5 right-5 bg-[#0D1526]/90 backdrop-blur-md rounded-[14px] p-4 border border-white/12">
                  <p className="font-heading text-[14px] font-semibold text-white">
                    {about.frameBadgeTitle}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#9FB0CC]">
                    {about.frameBadgeText}
                  </p>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right Narrative Column */}
          <Reveal delay={0.08} className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
              About the Institute
            </p>
            <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
              {about.heading}
            </h2>
            <p className="mt-5 text-[16px] leading-[1.7] text-[#C9D6EC] max-w-[58ch]">
              {about.description}
            </p>
            <p className="mt-4 text-[15px] leading-[1.7] text-[#9FB0CC] max-w-[58ch]">
              {about.secondaryText}
            </p>
            <div className="mt-8">
              <a
                href={sanitizeHref(about.ctaHref)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-[11px] bg-[#4B7BFF] text-white text-[14px] font-semibold hover:bg-[#5E8BFF] shadow-[0_12px_28px_rgba(75,123,255,0.28)] transition-all"
              >
                <span>{about.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </Reveal>
        </div>

        {/* Learning Philosophy */}
        <div className="mt-20 pt-14 border-t border-white/[0.08]">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <h3 className="font-heading text-[26px] md:text-[32px] font-bold tracking-[-0.015em] text-white">
                {about.philosophyHeading}
              </h3>
              <p className="text-[14.5px] text-[#9FB0CC] max-w-[44ch]">
                Three clear stages that turn passive grammar knowledge into natural everyday speech.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {about.philosophyCards.map((card, idx) => (
              <Reveal key={card.id} delay={idx * 0.06}>
                <div className="h-full bg-[#0F182B] border border-white/10 rounded-[18px] p-7 hover:border-[#4B7BFF]/45 hover:bg-[#131F36] transition-all">
                  <span className="font-mono-tabular text-[13px] font-semibold text-[#F5B951]">
                    {card.number}.
                  </span>
                  <h4 className="mt-2 font-heading text-[22px] font-bold text-white">
                    {card.title}
                  </h4>
                  <p className="mt-3 text-[15px] leading-[1.65] text-[#9FB0CC]">
                    {card.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
