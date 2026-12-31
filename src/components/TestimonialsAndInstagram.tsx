import React, { useMemo, useState } from 'react';
import { ExternalLink, Instagram, MessageSquareQuote, Quote, Star } from 'lucide-react';
import { InstagramContent, TestimonialItem } from '../types/site';
import { SafeImage } from './ui/SafeImage';
import { Reveal } from './ui/MotionPrimitives';
import { sanitizeHref } from '../utils/siteLogic';

export function TestimonialsSection({
  heading,
  subheading,
  emptyNote,
  testimonials,
}: {
  heading: string;
  subheading: string;
  emptyNote: string;
  testimonials: TestimonialItem[];
}) {
  const [selectedCourse, setSelectedCourse] = useState<string>('All');
  const published = useMemo(() => testimonials.filter((t) => t.published), [testimonials]);

  const courses = useMemo(() => {
    const unique = Array.from(
      new Set(published.map((t) => t.courseName).filter((c): c is string => Boolean(c)))
    );
    return unique.length > 1 ? ['All', ...unique] : [];
  }, [published]);

  const visible = useMemo(() => {
    if (selectedCourse === 'All') return published;
    return published.filter((t) => t.courseName === selectedCourse);
  }, [published, selectedCourse]);

  return (
    <section id="testimonials" className="relative py-20 md:py-24 bg-[#070B14] overflow-hidden">
      <div className="absolute inset-0 bg-section-glow pointer-events-none opacity-60" />
      <div className="relative max-w-[1280px] mx-auto px-5 md:px-8">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-[60ch]">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
                Student Testimonials
              </p>
              <h2 className="font-heading text-[32px] md:text-[42px] font-bold tracking-[-0.02em] leading-[1.1] text-white">
                {heading}
              </h2>
              <p className="mt-4 text-[15.5px] leading-[1.65] text-[#9FB0CC]">
                {subheading}
              </p>
            </div>

            {courses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {courses.map((course) => (
                  <button
                    key={course}
                    type="button"
                    onClick={() => setSelectedCourse(course)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      selectedCourse === course
                        ? 'bg-[#4B7BFF]/22 border-[#4B7BFF]/60 text-white'
                        : 'bg-[#0F182B] border-white/10 text-[#9FB0CC] hover:text-white hover:border-white/22'
                    }`}
                  >
                    {course}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Reveal>

        {published.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-white/15 bg-[#0F182B] p-10 md:p-14 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-[#4B7BFF]/15 border border-[#4B7BFF]/30 text-[#F5B951] flex items-center justify-center mb-4">
              <MessageSquareQuote className="w-6 h-6" />
            </div>
            <h3 className="font-heading text-[19px] font-semibold text-white">
              Genuine Reviews Coming Soon
            </h3>
            <p className="mt-2 text-[14.5px] text-[#9FB0CC] max-w-[54ch] leading-relaxed">
              {emptyNote}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.map((item, idx) => (
                <Reveal key={item.id} delay={idx * 0.04}>
                  <article className="group h-full flex flex-col bg-[#0F182B]/90 hover:bg-[#131F38] border border-white/10 hover:border-[#4B7BFF]/45 rounded-[20px] p-7 transition-all duration-200 shadow-[0_12px_32px_rgba(0,0,0,0.28)]">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      {typeof item.rating === 'number' && item.rating > 0 ? (
                        <div className="flex items-center gap-1" aria-label={`Rated ${item.rating} out of 5`}>
                          {Array.from({ length: 5 }).map((_, s) => (
                            <Star
                              key={s}
                              className={`w-4 h-4 ${
                                s < item.rating! ? 'fill-[#F5B951] text-[#F5B951]' : 'text-white/15'
                              }`}
                            />
                          ))}
                        </div>
                      ) : (
                        <span />
                      )}
                      <Quote className="w-5 h-5 text-[#4B7BFF]/60 group-hover:text-[#F5B951] transition-colors shrink-0" />
                    </div>

                    <p className="text-[15px] leading-[1.7] text-[#D7E2F4] flex-1">
                      “{item.reviewText}”
                    </p>

                    <div className="mt-6 pt-5 border-t border-white/10 flex items-center gap-3.5">
                      {item.photoUrl ? (
                        <img
                          src={item.photoUrl}
                          alt={item.studentName}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover shrink-0 ring-1 ring-white/15"
                        />
                      ) : (
                        <div
                          className={`w-11 h-11 rounded-full font-heading font-bold text-sm flex items-center justify-center shrink-0 border ${
                            idx % 2 === 0
                              ? 'bg-[#4B7BFF]/20 border-[#4B7BFF]/45 text-[#CFE0FF]'
                              : 'bg-[#F5B951]/15 border-[#F5B951]/40 text-[#FFE3A6]'
                          }`}
                        >
                          {item.studentName
                            .split(' ')
                            .filter((w) => !w.startsWith('('))
                            .slice(0, 2)
                            .map((w) => w[0]?.toUpperCase() || '')
                            .join('')}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-heading text-[15px] font-semibold text-white truncate">
                          {item.studentName}
                        </p>
                        {item.courseName && (
                          <p className="text-[12.5px] text-[#9FB0CC] truncate">{item.courseName}</p>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            <p className="mt-6 text-[12.5px] text-[#7D91B5]">
              Note: Entries marked <strong className="text-[#9FB0CC]">(Sample)</strong> are editable placeholder stories. Replace them with verified student reviews and photos anytime inside the footer <strong className="text-[#9FB0CC]">Website Editor</strong>.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export function InstagramSection({ instagram }: { instagram: InstagramContent }) {
  return (
    <section id="instagram" className="py-20 md:py-24 bg-[#0B1222] border-y border-white/[0.06]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-[58ch]">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
                Instagram Community
              </p>
              <h2 className="font-heading text-[30px] md:text-[38px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
                {instagram.heading}
              </h2>
              <p className="mt-3 text-[15.5px] leading-[1.65] text-[#9FB0CC]">
                {instagram.subheading}
              </p>
            </div>
            <a
              href={sanitizeHref(instagram.profileUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 self-start md:self-end px-5 py-3 rounded-[11px] bg-[#111B30] border border-white/15 text-white text-[14px] font-semibold hover:bg-[#4B7BFF] hover:border-[#4B7BFF] transition-colors whitespace-nowrap shrink-0"
            >
              <Instagram className="w-4 h-4 text-[#F5B951]" />
              <span>{instagram.followButtonLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {instagram.postImages.map((img, idx) => (
            <Reveal key={img.id} delay={idx * 0.05}>
              <a
                href={sanitizeHref(instagram.profileUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-square rounded-[16px] overflow-hidden border border-white/10 bg-[#0F182B]"
              >
                <SafeImage
                  src={img.imageUrl}
                  alt={img.altText}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  fallbackTitle={instagram.handle}
                  fallbackCategory="Speaking"
                />
                <div className="absolute inset-0 bg-[#070B14]/0 group-hover:bg-[#070B14]/55 transition-colors flex items-center justify-center">
                  <Instagram className="w-7 h-7 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </a>
            </Reveal>
          ))}
        </div>

        <p className="mt-5 text-[12.5px] text-[#7D91B5]">
          {instagram.showcaseNote}
        </p>
      </div>
    </section>
  );
}
