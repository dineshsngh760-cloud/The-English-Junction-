import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, MessageCircle, X } from 'lucide-react';
import { CourseItem } from '../types/site';
import { SafeImage } from './ui/SafeImage';

interface CourseDetailsProps {
  course: CourseItem | null;
  onClose: () => void;
  onEnquire: (courseTitle: string) => void;
}

export function CourseDetails({ course, onClose, onEnquire }: CourseDetailsProps) {
  useEffect(() => {
    if (!course) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [course, onClose]);

  return (
    <AnimatePresence>
      {course && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-[#03060C]/80 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-detail-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[780px] max-h-[90vh] overflow-y-auto bg-[#0F182B] rounded-[22px] shadow-[0_32px_90px_rgba(0,0,0,0.7)] border border-white/12"
          >
            <div className="relative aspect-[16/9] max-h-[280px] w-full overflow-hidden">
              <SafeImage
                src={course.imageUrl}
                alt={course.title}
                className="w-full h-full object-cover"
                fallbackTitle={course.title}
                fallbackCategory={course.category}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F182B] via-transparent to-transparent" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close course details"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#070B14]/85 border border-white/15 text-white flex items-center justify-center shadow-md hover:bg-[#070B14] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#9FB0CC] mb-2">
                <span className="text-[#F5B951] font-medium">{course.category}</span>
                <span aria-hidden="true">·</span>
                <span>{course.level}</span>
                <span aria-hidden="true">·</span>
                <span>Duration: {course.duration}</span>
              </div>

              <h2
                id="course-detail-title"
                className="font-heading text-[26px] md:text-[32px] font-bold text-white"
              >
                {course.title}
              </h2>

              <p className="mt-4 text-[15.5px] leading-[1.7] text-[#C9D6EC]">
                {course.fullDescription}
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-white/10 text-[13.5px]">
                <div>
                  <p className="text-[#7D91B5]">Batch availability</p>
                  <p className="mt-1 font-semibold text-white">{course.batchAvailability}</p>
                </div>
                <div>
                  <p className="text-[#7D91B5]">Level</p>
                  <p className="mt-1 font-semibold text-white">{course.level}</p>
                </div>
                <div>
                  <p className="text-[#7D91B5]">Fees</p>
                  <p className="mt-1 font-semibold text-white">
                    {course.fees ? course.fees : 'Enquire on WhatsApp'}
                  </p>
                </div>
              </div>

              {course.objectives.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-heading text-[16px] font-semibold text-white mb-3">
                    Learning Objectives
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {course.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-[14px] text-[#C9D6EC]">
                        <Check className="w-4 h-4 text-[#F5B951] shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {course.highlights.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-heading text-[16px] font-semibold text-white mb-2">
                    Session Highlights
                  </h3>
                  <p className="text-[14px] text-[#9FB0CC]">
                    {course.highlights.join(' · ')}
                  </p>
                </div>
              )}

              {course.isSuggestedPlaceholder && (
                <p className="mt-6 text-[12.5px] text-[#9FB0CC] bg-[#070B14] rounded-[10px] px-4 py-3 border border-white/10">
                  Suggested course category — confirm active enrollment and timings directly with The English Junction.
                </p>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onEnquire(course.title);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-[11px] bg-[#4B7BFF] text-white text-[14.5px] font-semibold hover:bg-[#5E8BFF] transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{course.ctaText || 'Enquire About Course'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-[11px] border border-white/15 text-[14px] font-medium text-[#C9D6EC] hover:bg-white/6 hover:text-white transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
