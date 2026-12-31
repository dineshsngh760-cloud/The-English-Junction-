import { EnquiryFormValues, GalleryCategory, GalleryImage, ScheduleBatch, DayOfWeek } from '../types/site';

export function sanitizeHref(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return trimmed;
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return '#';
}

export function cleanPhoneDigits(value: string): string {
  return (value || '').replace(/[^\d]/g, '');
}

export function buildWhatsAppMessage(values: Omit<EnquiryFormValues, 'consent'>): string {
  return [
    'Hello The English Junction!',
    '',
    'I would like to enquire about your English learning programs.',
    '',
    `Name: ${values.fullName.trim()}`,
    `Mobile: ${values.mobile.trim()}`,
    `Course: ${values.course.trim() || 'Not specified'}`,
    `Preferred Batch: ${values.preferredBatch.trim() || 'Flexible / To be confirmed'}`,
    `Contact Preference: ${values.contactPreference}`,
    `Message: ${values.message.trim() || 'Please share upcoming batch details.'}`,
    '',
    'Please share the course details and admission information.',
    'Thank you.',
  ].join('\n');
}

export function buildWhatsAppUrl(
  whatsappNumber: string,
  values: Omit<EnquiryFormValues, 'consent'>
): string {
  const digits = cleanPhoneDigits(whatsappNumber);
  const message = buildWhatsAppMessage(values);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export interface ValidationErrors {
  fullName?: string;
  mobile?: string;
  course?: string;
  consent?: string;
}

export function validateEnquiryForm(values: EnquiryFormValues): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!values.fullName.trim() || values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  const phoneDigits = cleanPhoneDigits(values.mobile);
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    errors.mobile = 'Please enter a valid 10-digit mobile number.';
  }
  if (!values.course.trim()) {
    errors.course = 'Please select a course or choose General Enquiry.';
  }
  if (!values.consent) {
    errors.consent = 'Please confirm you want to open this message in WhatsApp.';
  }
  return errors;
}

export function reorderItems<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }
  const next = items.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function filterSchedulesByDay(
  schedules: ScheduleBatch[],
  day: DayOfWeek | 'All'
): ScheduleBatch[] {
  if (day === 'All') return schedules;
  return schedules.filter((batch) => batch.day === day);
}

export function filterGalleryByCategory(
  images: GalleryImage[],
  category: GalleryCategory
): GalleryImage[] {
  const published = images.filter((img) => img.published);
  if (category === 'All') return published;
  return published.filter((img) => img.category === category);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function pushHistory<T>(state: HistoryState<T>, nextPresent: T, maxSize = 25): HistoryState<T> {
  const nextPast = [...state.past, state.present].slice(-maxSize);
  return {
    past: nextPast,
    present: nextPresent,
    future: [],
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  };
}
