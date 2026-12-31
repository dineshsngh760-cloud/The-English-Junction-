import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, Phone } from 'lucide-react';
import { ContactSettings, CourseItem, EnquiryContent, EnquiryFormValues, ScheduleBatch } from '../types/site';
import { buildWhatsAppUrl, cleanPhoneDigits, validateEnquiryForm, ValidationErrors } from '../utils/siteLogic';
import { insertEnquiryDirectToSupabase } from '../lib/supabase';
import { Reveal } from './ui/MotionPrimitives';

interface EnquiryFormProps {
  content: EnquiryContent;
  contact: ContactSettings;
  courses: CourseItem[];
  schedules: ScheduleBatch[];
  prefillCourse: string;
  prefillBatch: string;
}

export function EnquiryFormSection({
  content,
  contact,
  courses,
  schedules,
  prefillCourse,
  prefillBatch,
}: EnquiryFormProps) {
  const [values, setValues] = useState<EnquiryFormValues>({
    fullName: '',
    mobile: '',
    course: prefillCourse || 'Spoken English',
    preferredBatch: prefillBatch || '',
    contactPreference: 'WhatsApp',
    message: '',
    consent: true,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [preparedUrl, setPreparedUrl] = useState<string | null>(null);
  const [savedToDb, setSavedToDb] = useState<'idle' | 'supabase' | 'local'>('idle');

  useEffect(() => {
    if (prefillCourse) {
      setValues((v) => ({ ...v, course: prefillCourse }));
    }
  }, [prefillCourse]);

  useEffect(() => {
    if (prefillBatch) {
      setValues((v) => ({ ...v, preferredBatch: prefillBatch }));
    }
  }, [prefillBatch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateEnquiryForm(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const url = buildWhatsAppUrl(contact.whatsapp, {
      fullName: values.fullName,
      mobile: values.mobile,
      course: values.course,
      preferredBatch: values.preferredBatch,
      contactPreference: values.contactPreference,
      message: values.message,
    });
    setPreparedUrl(url);
    setSavedToDb('idle');

    // Save enquiry record to Supabase SQL (via server route or direct client on static hosts)
    fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: values.fullName,
        mobile: values.mobile,
        course: values.course,
        preferredBatch: values.preferredBatch,
        contactPreference: values.contactPreference,
        message: values.message,
      }),
    })
      .then(async (res) => {
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const json = await res.json();
          setSavedToDb(json.storageMode === 'supabase' ? 'supabase' : 'local');
          return;
        }
        const ok = await insertEnquiryDirectToSupabase(values);
        if (ok) setSavedToDb('supabase');
      })
      .catch(async () => {
        const ok = await insertEnquiryDirectToSupabase(values);
        if (ok) setSavedToDb('supabase');
      });

    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      // Popup blocked: the explicit clickable anchor in confirmation banner handles it cleanly
    }
  };

  const courseOptions = courses.filter((c) => c.published).map((c) => c.title);
  const telDigits = cleanPhoneDigits(contact.phone);

  return (
    <section id="enquiry" className="py-20 md:py-24 bg-[#070B14]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left intro */}
          <Reveal className="lg:col-span-5">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
              Enquiry
            </p>
            <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
              {content.heading}
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.7] text-[#9FB0CC]">
              {content.subheading}
            </p>

            <div className="mt-8 space-y-4 pt-6 border-t border-white/10 text-[14.5px]">
              <div>
                <p className="text-[#7D91B5] text-[12.5px]">Direct Phone</p>
                <a
                  href={`tel:+91${telDigits.slice(-10)}`}
                  className="font-heading text-[18px] font-bold text-white hover:text-[#F5B951] transition-colors font-mono-tabular"
                >
                  {contact.phone}
                </a>
              </div>
              <div>
                <p className="text-[#7D91B5] text-[12.5px]">WhatsApp Number</p>
                <p className="font-heading text-[18px] font-bold text-white font-mono-tabular">
                  +{cleanPhoneDigits(contact.whatsapp)}
                </p>
              </div>
            </div>

            <div className="mt-7">
              <a
                href={`tel:+91${telDigits.slice(-10)}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[11px] border border-white/15 bg-[#0F182B] text-[14px] font-semibold text-white hover:border-[#F5B951]/60 hover:text-[#FFE3A6] transition-colors"
              >
                <Phone className="w-4 h-4 text-[#F5B951]" />
                <span>{content.callLabel}</span>
              </a>
            </div>
          </Reveal>

          {/* Right Form */}
          <Reveal delay={0.08} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="bg-[#0F182B] border border-white/10 rounded-[22px] p-6 md:p-8 space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-name" className="block text-[13px] font-semibold text-[#E3EBF8] mb-1.5">
                    Full Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    value={values.fullName}
                    onChange={(e) => setValues({ ...values, fullName: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-3 rounded-[10px] bg-[#070B14] border border-white/12 text-[14.5px] text-white placeholder:text-[#5B6E91] focus:outline-none focus:border-[#4B7BFF] focus:ring-2 focus:ring-[#4B7BFF]/25"
                  />
                  {errors.fullName && (
                    <p className="mt-1.5 text-[12.5px] text-rose-300">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="enq-mobile" className="block text-[13px] font-semibold text-[#E3EBF8] mb-1.5">
                    Mobile Number <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="enq-mobile"
                    type="tel"
                    value={values.mobile}
                    onChange={(e) => setValues({ ...values, mobile: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full px-4 py-3 rounded-[10px] bg-[#070B14] border border-white/12 text-[14.5px] text-white placeholder:text-[#5B6E91] font-mono-tabular focus:outline-none focus:border-[#4B7BFF] focus:ring-2 focus:ring-[#4B7BFF]/25"
                  />
                  {errors.mobile && (
                    <p className="mt-1.5 text-[12.5px] text-rose-300">{errors.mobile}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-course" className="block text-[13px] font-semibold text-[#E3EBF8] mb-1.5">
                    Course Interested In <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="enq-course"
                    value={values.course}
                    onChange={(e) => setValues({ ...values, course: e.target.value })}
                    className="w-full px-4 py-3 rounded-[10px] bg-[#070B14] border border-white/12 text-[14.5px] text-white focus:outline-none focus:border-[#4B7BFF] focus:ring-2 focus:ring-[#4B7BFF]/25"
                  >
                    <option value="General Enquiry">General Enquiry</option>
                    {courseOptions.map((title) => (
                      <option key={title} value={title}>
                        {title}
                      </option>
                    ))}
                  </select>
                  {errors.course && (
                    <p className="mt-1.5 text-[12.5px] text-rose-300">{errors.course}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="enq-batch" className="block text-[13px] font-semibold text-[#E3EBF8] mb-1.5">
                    Preferred Batch
                  </label>
                  <select
                    id="enq-batch"
                    value={values.preferredBatch}
                    onChange={(e) => setValues({ ...values, preferredBatch: e.target.value })}
                    className="w-full px-4 py-3 rounded-[10px] bg-[#070B14] border border-white/12 text-[14.5px] text-white focus:outline-none focus:border-[#4B7BFF] focus:ring-2 focus:ring-[#4B7BFF]/25"
                  >
                    <option value="">Flexible / Confirm timing</option>
                    <option value="Morning Batch">Morning Batch</option>
                    <option value="Afternoon Batch">Afternoon Batch</option>
                    <option value="Evening Batch">Evening Batch</option>
                    <option value="Weekend Batch">Weekend Batch</option>
                    {schedules.map((s) => {
                      const label = `${s.day} – ${s.courseTitle} (${s.batchName})`;
                      return (
                        <option key={s.id} value={label}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-[13px] font-semibold text-[#E3EBF8] mb-2">
                  Preferred Contact Method
                </span>
                <div className="flex flex-wrap gap-2">
                  {(['WhatsApp', 'Phone Call', 'Visit Institute'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setValues({ ...values, contactPreference: method })}
                      className={`px-4 py-2 rounded-[9px] text-[13px] font-medium border transition-colors cursor-pointer ${
                        values.contactPreference === method
                          ? 'bg-[#4B7BFF] text-white border-[#4B7BFF]'
                          : 'bg-[#070B14] text-[#9FB0CC] border-white/12 hover:border-[#4B7BFF] hover:text-white'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="enq-message" className="block text-[13px] font-semibold text-[#E3EBF8] mb-1.5">
                  Message
                </label>
                <textarea
                  id="enq-message"
                  rows={3}
                  value={values.message}
                  onChange={(e) => setValues({ ...values, message: e.target.value })}
                  placeholder="Share your learning goal or any question about classes..."
                  className="w-full px-4 py-3 rounded-[10px] bg-[#070B14] border border-white/12 text-[14.5px] text-white placeholder:text-[#5B6E91] focus:outline-none focus:border-[#4B7BFF] focus:ring-2 focus:ring-[#4B7BFF]/25 resize-none"
                />
              </div>

              <label className="flex items-start gap-2.5 text-[12.5px] text-[#9FB0CC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={values.consent}
                  onChange={(e) => setValues({ ...values, consent: e.target.checked })}
                  className="mt-0.5 accent-[#4B7BFF]"
                />
                <span>{content.privacyNotice}</span>
              </label>
              {errors.consent && <p className="text-[12.5px] text-rose-300">{errors.consent}</p>}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[12px] bg-[#4B7BFF] text-white text-[15px] font-semibold hover:bg-[#5E8BFF] shadow-[0_12px_28px_rgba(75,123,255,0.28)] transition-all cursor-pointer"
              >
                <MessageCircle className="w-5 h-5" />
                <span>{content.submitLabel}</span>
              </button>

              {preparedUrl && (
                <div className="rounded-[12px] bg-emerald-500/12 border border-emerald-400/30 p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  <div className="text-[13.5px] text-emerald-100">
                    <p className="font-medium">{content.confirmationNote}</p>
                    {savedToDb !== 'idle' && (
                      <p className="mt-1 text-[12px] text-emerald-300/90">
                        {savedToDb === 'supabase'
                          ? 'Your enquiry was also saved securely in our academy database.'
                          : 'Your enquiry was also logged in the academy inbox.'}
                      </p>
                    )}
                    <a
                      href={preparedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-2 font-semibold text-emerald-300 underline hover:text-white"
                    >
                      Open WhatsApp message again
                    </a>
                  </div>
                </div>
              )}
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
