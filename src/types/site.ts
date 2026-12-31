export interface NavItem {
  id: string;
  label: string;
  href: string;
  visible: boolean;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  electricColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  headingFont: 'Outfit' | 'Plus Jakarta Sans' | 'DM Sans';
  bodyFont: 'Plus Jakarta Sans' | 'DM Sans' | 'Manrope';
  buttonStyle: 'rounded' | 'sharp' | 'pill';
  borderRadius: number;
}

export interface HeroFeatureCard {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
}

export interface HeroContent {
  headlineLine1: string;
  headlineLine2: string;
  headlineLine3: string;
  supportingText: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  heroImageUrl: string;
  heroImageAlt: string;
  floatingCards: HeroFeatureCard[];
}

export interface TrustHighlight {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface PhilosophyCard {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface AboutContent {
  heading: string;
  description: string;
  secondaryText: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  imageAlt: string;
  frameBadgeTitle: string;
  frameBadgeText: string;
  philosophyHeading: string;
  philosophyCards: PhilosophyCard[];
}

export interface CourseItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  shortDescription: string;
  fullDescription: string;
  objectives: string[];
  duration: string;
  level: string;
  batchAvailability: string;
  fees: string;
  highlights: string[];
  ctaText: string;
  published: boolean;
  isSuggestedPlaceholder?: boolean;
}

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface LearningActivity {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  altText: string;
}

export interface LearningExperienceContent {
  heading: string;
  subheading: string;
  featuredImageUrl: string;
  featuredImageAlt: string;
  activities: LearningActivity[];
}

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export type BatchAvailability = 'Open' | 'Upcoming' | 'Limited' | 'Full';

export interface ScheduleBatch {
  id: string;
  day: DayOfWeek;
  courseTitle: string;
  batchName: string;
  startTime: string;
  endTime: string;
  level: string;
  availability: BatchAvailability;
  isPlaceholder?: boolean;
}

export type GalleryCategory =
  | 'All'
  | 'Institute'
  | 'Classroom'
  | 'Sessions'
  | 'Events'
  | 'Activities';

export interface GalleryImage {
  id: string;
  imageUrl: string;
  altText: string;
  caption: string;
  category: Exclude<GalleryCategory, 'All'>;
  focalPoint: 'center' | 'top' | 'bottom' | 'left' | 'right';
  published: boolean;
}

export interface TestimonialItem {
  id: string;
  studentName: string;
  reviewText: string;
  photoUrl: string;
  courseName: string;
  rating?: number;
  published: boolean;
}

export interface InstagramContent {
  heading: string;
  subheading: string;
  handle: string;
  profileUrl: string;
  followButtonLabel: string;
  showcaseNote: string;
  postImages: GalleryImage[];
}

export interface EnquiryContent {
  heading: string;
  subheading: string;
  submitLabel: string;
  callLabel: string;
  privacyNotice: string;
  confirmationNote: string;
}

export interface ContactSettings {
  heading: string;
  instituteName: string;
  address: string;
  phone: string;
  whatsapp: string;
  instagramUrl: string;
  instagramHandle: string;
  googleMapsUrl: string;
  googleBusinessUrl: string;
  businessHours: string;
  email: string;
  verificationNotice: string;
  lat: number;
  lng: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  published: boolean;
}

export interface FinalCtaContent {
  headline: string;
  supportingText: string;
  primaryLabel: string;
  secondaryLabel: string;
}

export interface FooterContent {
  description: string;
  copyrightText: string;
  editTriggerLabel: string;
}

export interface SeoSettings {
  pageTitle: string;
  metaDescription: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
}

export interface SiteData {
  settings: SiteSettings;
  navigation: NavItem[];
  hero: HeroContent;
  highlights: TrustHighlight[];
  about: AboutContent;
  coursesHeading: string;
  coursesSubheading: string;
  courses: CourseItem[];
  whyChooseHeading: string;
  whyChooseSubheading: string;
  features: FeatureItem[];
  learningExperience: LearningExperienceContent;
  scheduleHeading: string;
  scheduleSubheading: string;
  scheduleNotice: string;
  schedules: ScheduleBatch[];
  galleryHeading: string;
  gallerySubheading: string;
  gallery: GalleryImage[];
  testimonialsHeading: string;
  testimonialsSubheading: string;
  testimonialsEmptyNote: string;
  testimonials: TestimonialItem[];
  instagram: InstagramContent;
  enquiry: EnquiryContent;
  contact: ContactSettings;
  faqHeading: string;
  faqSubheading: string;
  faqs: FaqItem[];
  finalCta: FinalCtaContent;
  footer: FooterContent;
  seo: SeoSettings;
  updatedAt: string;
}

export interface EnquiryFormValues {
  fullName: string;
  mobile: string;
  course: string;
  preferredBatch: string;
  contactPreference: 'WhatsApp' | 'Phone Call' | 'Visit Institute';
  message: string;
  consent: boolean;
}

export type StorageMode = 'supabase' | 'local_dev_json';

export type EnquiryStatus = 'new' | 'contacted' | 'enrolled';

export interface EnquiryRecord {
  id: string;
  fullName: string;
  mobile: string;
  course: string;
  preferredBatch: string;
  contactPreference: 'WhatsApp' | 'Phone Call' | 'Visit Institute';
  message: string;
  status: EnquiryStatus;
  createdAt: string;
}

export interface SiteApiResponse {
  data: SiteData;
  storageMode: StorageMode;
  notice?: string;
}
