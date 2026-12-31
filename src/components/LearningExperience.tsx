import React, { useState } from 'react';
import { LearningExperienceContent } from '../types/site';
import { SafeImage } from './ui/SafeImage';
import { Reveal } from './ui/MotionPrimitives';

export function LearningExperience({ content }: { content: LearningExperienceContent }) {
  const [activeId, setActiveId] = useState<string>(content.activities[0]?.id || '');
  const activeActivity =
    content.activities.find((a) => a.id === activeId) || content.activities[0];

  return (
    <section id="experience" className="py-20 md:py-24 bg-[#0B1222] border-y border-white/[0.06]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <Reveal>
          <div className="max-w-[60ch] mb-12">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
              Learning Experience
            </p>
            <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
              {content.heading}
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.65] text-[#9FB0CC]">
              {content.subheading}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Interactive Activity List */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {content.activities.map((act, idx) => {
              const isSelected = activeActivity?.id === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setActiveId(act.id)}
                  className={`text-left p-5 rounded-[16px] border transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-[#131F36] border-[#4B7BFF]/55 shadow-[0_14px_34px_rgba(0,0,0,0.35)]'
                      : 'bg-[#0F182B]/45 border-white/8 hover:bg-[#111B30] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span className={`font-mono-tabular text-[12.5px] font-semibold mt-0.5 ${isSelected ? 'text-[#F5B951]' : 'text-[#6E96FF]'}`}>
                      0{idx + 1}.
                    </span>
                    <div>
                      <h3 className="font-heading text-[17px] font-semibold text-white">
                        {act.title}
                      </h3>
                      <p className="mt-1 text-[14px] leading-relaxed text-[#9FB0CC]">
                        {act.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Featured Photography Panel */}
          <div className="lg:col-span-7 flex">
            <div className="relative w-full min-h-[340px] lg:min-h-[480px] rounded-[22px] overflow-hidden border border-white/12 bg-[#0F182B] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.75)]">
              <SafeImage
                key={activeActivity?.id}
                src={activeActivity?.imageUrl || content.featuredImageUrl}
                alt={activeActivity?.altText || content.featuredImageAlt}
                className="w-full h-full object-cover transition-opacity duration-300"
                fallbackTitle={activeActivity?.title || content.heading}
                fallbackCategory="Speaking"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070B14]/88 via-[#070B14]/25 to-transparent"
              />
              {activeActivity && (
                <div className="absolute bottom-6 left-6 right-6 text-white">
                  <h3 className="font-heading text-[22px] font-bold">
                    {activeActivity.title}
                  </h3>
                  <p className="mt-1.5 text-[14.5px] text-[#C9D6EC] max-w-[52ch]">
                    {activeActivity.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
