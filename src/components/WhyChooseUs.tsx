import React from 'react';
import { FeatureItem } from '../types/site';
import { DynamicIcon } from './ui/Icon';
import { Reveal } from './ui/MotionPrimitives';

export function WhyChooseUs({
  heading,
  subheading,
  features,
}: {
  heading: string;
  subheading: string;
  features: FeatureItem[];
}) {
  return (
    <section id="why-us" className="py-20 md:py-24 bg-[#070B14] text-white relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute -top-32 -right-32 w-[460px] h-[460px] rounded-full opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #4B7BFF, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 -left-32 w-[400px] h-[400px] rounded-full opacity-12 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #F5B951, transparent 70%)' }}
      />
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 relative z-10">
        <Reveal>
          <div className="max-w-[58ch] mb-12">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
              Why Choose The English Junction
            </p>
            <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
              {heading}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.65] text-[#9FB0CC]">
              {subheading}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feat, idx) => (
            <Reveal key={feat.id} delay={idx * 0.05}>
              <div className="h-full rounded-[18px] border border-white/10 bg-[#0F182B]/80 p-7 hover:bg-[#131F36] hover:border-[#4B7BFF]/45 transition-all duration-200">
                <div className="w-11 h-11 rounded-[12px] bg-[#4B7BFF]/18 border border-[#4B7BFF]/35 text-[#F5B951] flex items-center justify-center">
                  <DynamicIcon name={feat.icon} className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-heading text-[19px] font-semibold text-white">
                  {feat.title}
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-[1.65] text-[#9FB0CC]">
                  {feat.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
