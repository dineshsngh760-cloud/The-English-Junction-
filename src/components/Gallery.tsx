import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GalleryCategory, GalleryImage } from '../types/site';
import { filterGalleryByCategory } from '../utils/siteLogic';
import { SafeImage } from './ui/SafeImage';
import { Reveal } from './ui/MotionPrimitives';

const CATEGORIES: GalleryCategory[] = [
  'All',
  'Institute',
  'Classroom',
  'Sessions',
  'Events',
  'Activities',
];

export function GallerySection({
  heading,
  subheading,
  images,
}: {
  heading: string;
  subheading: string;
  images: GalleryImage[];
}) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const filtered = useMemo(
    () => filterGalleryByCategory(images, activeCategory),
    [images, activeCategory]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [lightboxIndex, filtered.length]);

  const currentImage = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <section id="gallery" className="py-20 md:py-24 bg-[#0B1222] border-y border-white/[0.06]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-9">
            <div className="max-w-[60ch]">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
                Gallery
              </p>
              <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
                {heading}
              </h2>
              <p className="mt-4 text-[15.5px] leading-[1.65] text-[#9FB0CC]">
                {subheading}
              </p>
            </div>
          </div>
        </Reveal>

        <div className="mb-8 flex flex-wrap gap-1.5 p-1 bg-[#070B14] rounded-[13px] border border-white/10 w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
                setLightboxIndex(null);
              }}
              className={`px-3.5 py-2 rounded-[9px] text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#4B7BFF] text-white'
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
              No photographs in this category yet. Upload images in the footer Website Editor.
            </p>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
            {filtered.map((img, idx) => (
              <Reveal key={img.id} delay={Math.min(idx * 0.04, 0.2)} className="break-inside-avoid">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group block w-full overflow-hidden rounded-[18px] bg-[#0F182B] border border-white/10 text-left cursor-pointer hover:border-[#4B7BFF]/45 transition-all"
                  aria-label={`Open gallery image: ${img.caption || img.altText}`}
                >
                  <div className={`overflow-hidden ${idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-[16/11]'}`}>
                    <SafeImage
                      src={img.imageUrl}
                      alt={img.altText}
                      focalPoint={img.focalPoint}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      fallbackTitle={img.caption || img.category}
                      fallbackCategory="Speaking"
                    />
                  </div>
                  {(img.caption || img.category) && (
                    <div className="px-4 py-3 flex items-center justify-between gap-3">
                      <p className="text-[13.5px] font-medium text-[#F4F7FC] truncate">
                        {img.caption || img.altText}
                      </p>
                      <span className="text-[12px] text-[#F5B951] shrink-0">
                        {img.category}
                      </span>
                    </div>
                  )}
                </button>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {currentImage && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const delta = e.changedTouches[0].clientX - touchStartX.current;
              if (delta > 50) {
                setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length);
              } else if (delta < -50) {
                setLightboxIndex((lightboxIndex + 1) % filtered.length);
              }
              touchStartX.current = null;
            }}
            className="fixed inset-0 z-50 bg-[#03060C]/94 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
            role="dialog"
            aria-modal="true"
            aria-label="Gallery lightbox"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
              className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/12 border border-white/15 text-white hover:bg-white/22 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {filtered.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length);
                  }}
                  aria-label="Previous image"
                  className="absolute left-4 md:left-7 w-11 h-11 rounded-full bg-white/12 border border-white/15 text-white hover:bg-white/22 flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex + 1) % filtered.length);
                  }}
                  aria-label="Next image"
                  className="absolute right-4 md:right-7 w-11 h-11 rounded-full bg-white/12 border border-white/15 text-white hover:bg-white/22 flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-[960px] w-full flex flex-col items-center"
            >
              <img
                src={currentImage.imageUrl}
                alt={currentImage.altText}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto rounded-[16px] object-contain shadow-2xl border border-white/10"
              />
              <div className="mt-4 text-center text-white">
                <p className="text-[15px] font-medium">{currentImage.caption || currentImage.altText}</p>
                <p className="mt-1 text-[12.5px] text-[#9FB0CC] font-mono-tabular">
                  {lightboxIndex + 1} / {filtered.length} · {currentImage.category}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
