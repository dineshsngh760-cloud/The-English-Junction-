import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Instagram, MessageCircle, Phone } from 'lucide-react';
import {
  ContactSettings,
  CourseItem,
  FaqItem,
  FinalCtaContent,
  FooterContent,
  NavItem,
  SiteSettings,
} from '../types/site';
import { BrandLogoMark } from './Navbar';
import { cleanPhoneDigits, sanitizeHref } from '../utils/siteLogic';
import { Reveal } from './ui/MotionPrimitives';

export function FaqSection({
  heading,
  subheading,
  faqs,
}: {
  heading: string;
  subheading: string;
  faqs: FaqItem[];
}) {
  const published = faqs.filter((f) => f.published);
  const [openId, setOpenId] = useState<string | null>(published[0]?.id || null);

  return (
    <section id="faq" className="py-20 md:py-24 bg-[#070B14]">
      <div className="max-w-[920px] mx-auto px-5 md:px-8">
        <Reveal>
          <div className="text-center mb-12">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
              FAQ
            </p>
            <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
              {heading}
            </h2>
            <p className="mt-3 text-[15.5px] text-[#9FB0CC] max-w-[56ch] mx-auto">
              {subheading}
            </p>
          </div>
        </Reveal>

        <div className="divide-y divide-white/10 border-y border-white/10">
          {published.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <span className="font-heading text-[17px] md:text-[18px] font-semibold text-white group-hover:text-[#F5B951] transition-colors">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#7D91B5] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#F5B951]' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 text-[15px] leading-[1.7] text-[#C9D6EC] max-w-[72ch]">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FinalCtaSection({
  cta,
  onEnquire,
}: {
  cta: FinalCtaContent;
  onEnquire: () => void;
}) {
  return (
    <section className="py-20 md:py-24 bg-gradient-to-br from-[#0B1222] via-[#172B5A] to-[#274CB0] text-white relative overflow-hidden border-t border-white/10">
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full opacity-25 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #F5B951, transparent 70%)' }}
      />
      <div className="max-w-[920px] mx-auto px-5 md:px-8 text-center relative z-10">
        <Reveal>
          <h2 className="font-heading text-[34px] md:text-[48px] font-bold tracking-[-0.025em] leading-[1.1] text-white">
            {cta.headline}
          </h2>
          <p className="mt-5 text-[16px] md:text-[18px] leading-[1.65] text-[#D7E2F5] max-w-[54ch] mx-auto">
            {cta.supportingText}
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onEnquire}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[12px] bg-[#F5B951] text-[#070B14] text-[15px] font-bold hover:bg-[#FAD07B] transition-colors cursor-pointer"
            >
              <span>{cta.primaryLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[12px] border border-white/25 bg-white/10 text-white text-[15px] font-semibold hover:bg-white/20 transition-colors"
            >
              <span>{cta.secondaryLabel}</span>
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer({
  settings,
  navigation,
  courses,
  contact,
  footer,
  onOpenEditor,
  onSelectCourse,
}: {
  settings: SiteSettings;
  navigation: NavItem[];
  courses: CourseItem[];
  contact: ContactSettings;
  footer: FooterContent;
  onOpenEditor: () => void;
  onSelectCourse: (course: CourseItem) => void;
}) {
  const publishedCourses = courses.filter((c) => c.published).slice(0, 6);
  const telDigits = cleanPhoneDigits(contact.phone);
  const waDigits = cleanPhoneDigits(contact.whatsapp);

  return (
    <footer className="bg-[#05080F] text-white/80 pt-16 pb-10 border-t border-white/[0.06]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="lg:col-span-4">
            <a href="#home" className="inline-flex items-center gap-2.5 text-white font-heading font-bold text-[17px]">
              <BrandLogoMark logoUrl={settings.logoUrl} brandName={settings.brandName} />
              <span>{settings.brandName}</span>
            </a>
            <p className="mt-4 text-[14px] leading-[1.7] text-[#9FB0CC] max-w-[36ch]">
              {footer.description}
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href={sanitizeHref(contact.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-lg bg-white/8 hover:bg-[#4B7BFF] text-white flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-9 h-9 rounded-lg bg-white/8 hover:bg-[#4B7BFF] text-white flex items-center justify-center transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href={`tel:+91${telDigits.slice(-10)}`}
                aria-label="Call institute"
                className="w-9 h-9 rounded-lg bg-white/8 hover:bg-[#4B7BFF] text-white flex items-center justify-center transition-colors"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-[14px] font-semibold text-white mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-[14px]">
              {navigation
                .filter((n) => n.visible)
                .map((item) => (
                  <li key={item.id}>
                    <a
                      href={sanitizeHref(item.href)}
                      className="text-[#9FB0CC] hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="font-heading text-[14px] font-semibold text-white mb-4">
              Courses
            </h3>
            <ul className="space-y-2.5 text-[14px]">
              {publishedCourses.map((course) => (
                <li key={course.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="text-left text-[#9FB0CC] hover:text-white transition-colors cursor-pointer"
                  >
                    {course.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="font-heading text-[14px] font-semibold text-white mb-4">
              Contact
            </h3>
            <p className="text-[13.5px] leading-relaxed text-[#9FB0CC] whitespace-pre-line">
              {contact.address}
            </p>
            <p className="mt-3 text-[13.5px] font-mono-tabular text-[#E3EBF8]">
              {contact.phone}
            </p>
          </div>
        </div>

        {/* Bottom bar with the ONLY Website Editor entry point on the left */}
        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12.5px] text-[#7D91B5]">
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0F182B] hover:bg-[#172440] hover:border-[#F5B951]/55 text-[#E3EBF8] hover:text-[#F5B951] transition-colors cursor-pointer font-semibold px-3.5 py-2 focus-visible:outline-2 focus-visible:outline-[#F5B951]"
          >
            {footer.editTriggerLabel || '✦ Edit Website'}
          </button>
          <p className="text-center sm:text-right">© {new Date().getFullYear()} {footer.copyrightText}</p>
        </div>
      </div>
    </footer>
  );
}
