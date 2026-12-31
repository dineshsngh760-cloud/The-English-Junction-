import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { CourseItem } from '../types/site';
import { SafeImage } from './ui/SafeImage';
import { Reveal } from './ui/MotionPrimitives';

interface CoursesProps {
  heading: string;
  subheading: string;
  courses: CourseItem[];
  onSelectCourse: (course: CourseItem) => void;
  onEnquireCourse: (courseTitle: string) => void;
  onOpenMatcher: () => void;
}

export function CoursesSection({
  heading,
  subheading,
  courses,
  onSelectCourse,
  onEnquireCourse,
  onOpenMatcher,
}: CoursesProps) {
  const published = useMemo(() => courses.filter((c) => c.published), [courses]);
  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    published.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [published]);

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const filtered =
    activeCategory === 'All'
      ? published
      : published.filter((c) => c.category === activeCategory);

  return (
    <section id="courses" className="py-20 md:py-24 bg-[#0B1222] border-y border-white/[0.06]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-[62ch]">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
                Courses &amp; Programs
              </p>
              <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
                {heading}
              </h2>
              <p className="mt-4 text-[15.5px] leading-[1.65] text-[#9FB0CC]">
                {subheading}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenMatcher}
              className="inline-flex items-center gap-2 self-start lg:self-end px-4 py-2.5 rounded-[11px] bg-[#4B7BFF]/15 border border-[#4B7BFF]/35 text-[#8EAEFF] text-[13.5px] font-semibold hover:bg-[#4B7BFF]/25 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#F5B951]" />
              <span>Find My Best Course</span>
            </button>
          </div>
        </Reveal>

        {/* Interactive category filter controls */}
        <div className="mb-8 flex flex-wrap items-center gap-1.5 p-1 bg-[#070B14] rounded-[13px] w-fit border border-white/10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-2 text-[13px] font-medium rounded-[9px] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#4B7BFF] text-white shadow-sm'
                  : 'text-[#9FB0CC] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-white/15 bg-[#0F182B] p-12 text-center">
            <p className="text-[15px] text-[#9FB0CC]">
              No published courses found in this category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((course, idx) => (
              <Reveal key={course.id} delay={Math.min(idx * 0.04, 0.24)}>
                <article className="group h-full flex flex-col bg-[#0F182B] border border-white/10 rounded-[18px] overflow-hidden hover:bg-[#131F36] hover:border-[#4B7BFF]/45 hover:shadow-[0_24px_54px_-24px_rgba(0,0,0,0.75)] transition-all duration-200">
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="block w-full aspect-[4/3] overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4B7BFF]"
                    aria-label={`View details for ${course.title}`}
                  >
                    <SafeImage
                      src={course.imageUrl}
                      alt={course.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      fallbackTitle={course.title}
                      fallbackCategory={course.category}
                    />
                  </button>

                  <div className="flex-1 flex flex-col p-6">
                    <div className="flex items-center gap-2 text-[12px] text-[#7D91B5] mb-2">
                      <span className="text-[#F5B951] font-medium">{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.level}</span>
                    </div>

                    <h3 className="font-heading text-[20px] font-bold text-white leading-snug">
                      {course.title}
                    </h3>

                    <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#9FB0CC] line-clamp-3">
                      {course.shortDescription}
                    </p>

                    <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="text-[13.5px] font-semibold text-[#E3EBF8] hover:text-white transition-colors cursor-pointer"
                      >
                        View details
                      </button>

                      <button
                        type="button"
                        onClick={() => onEnquireCourse(course.title)}
                        className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#6E96FF] hover:text-[#F5B951] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Enquire</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
