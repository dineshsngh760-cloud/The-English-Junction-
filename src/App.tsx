import React, { useEffect, useState } from 'react';
import { MotionConfig, motion, useScroll, useSpring } from 'framer-motion';
import { PhoneCall, MessageCircle, Sparkles } from 'lucide-react';
import { CourseItem, ScheduleBatch, SiteData, StorageMode } from './types/site';
import { DEFAULT_SITE_DATA } from './data/defaultSite';
import { cleanPhoneDigits } from './utils/siteLogic';
import { fetchSiteSnapshotFromSupabase } from './lib/supabase';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection, TrustHighlightsStrip } from './components/TrustAndAbout';
import { CoursesSection } from './components/Courses';
import { CourseDetails } from './components/CourseDetails';
import { AIStudioHub, AIStudioTab } from './components/AIStudioHub';
import { WhyChooseUs } from './components/WhyChooseUs';
import { LearningExperience } from './components/LearningExperience';
import { ScheduleSection } from './components/Schedule';
import { GallerySection } from './components/Gallery';
import { InstagramSection, TestimonialsSection } from './components/TestimonialsAndInstagram';
import { EnquiryFormSection } from './components/EnquiryForm';
import { ContactSection } from './components/Contact';
import { FaqSection, FinalCtaSection, Footer } from './components/FAQAndFooter';
import { WebsiteEditor } from './components/WebsiteEditor';
import { EditorPasswordModal } from './components/EditorPasswordModal';
import { SmartAssistantDrawer } from './components/SmartAssistantDrawer';

export default function App() {
  const [siteData, setSiteData] = useState<SiteData>(DEFAULT_SITE_DATA);
  const [savedSnapshot, setSavedSnapshot] = useState<SiteData>(DEFAULT_SITE_DATA);
  const [storageMode, setStorageMode] = useState<StorageMode>('local_dev_json');
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [prefillCourse, setPrefillCourse] = useState<string>('Spoken English');
  const [prefillBatch, setPrefillBatch] = useState<string>('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [editorToken, setEditorToken] = useState<string>('');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantTab, setAssistantTab] = useState<'chat' | 'match' | 'analyze' | 'explore'>('chat');
  const [aiTab, setAiTab] = useState<AIStudioTab>('live');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 32, restDelta: 0.001 });

  // Listen for Case A Google Maps demo key quota exhaustion events
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Load persisted site data from backend (or public Supabase SQL on static hosts like GitHub Pages)
  useEffect(() => {
    let active = true;
    fetch('/api/site')
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return null;
        return res.json();
      })
      .then(async (json) => {
        if (!active) return;
        if (json?.data?.settings) {
          setSiteData(json.data);
          setSavedSnapshot(json.data);
          if (json?.storageMode) setStorageMode(json.storageMode);
          return;
        }
        const remote = await fetchSiteSnapshotFromSupabase();
        if (active && remote) {
          setSiteData(remote);
          setSavedSnapshot(remote);
          setStorageMode('supabase');
        }
      })
      .catch(async () => {
        const remote = await fetchSiteSnapshotFromSupabase();
        if (active && remote) {
          setSiteData(remote);
          setSavedSnapshot(remote);
          setStorageMode('supabase');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Apply dynamic theme CSS variables & SEO tags
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', siteData.settings.primaryColor);
    root.style.setProperty('--brand-secondary', siteData.settings.secondaryColor);
    root.style.setProperty('--brand-royal', siteData.settings.secondaryColor);
    root.style.setProperty('--brand-accent', siteData.settings.accentColor);
    root.style.setProperty('--brand-bg', siteData.settings.backgroundColor);
    root.style.setProperty('--brand-text', siteData.settings.textColor);
    root.style.setProperty('--brand-radius', `${siteData.settings.borderRadius}px`);
    root.style.setProperty('--font-heading', `'${siteData.settings.headingFont}', sans-serif`);
    root.style.setProperty('--font-body', `'${siteData.settings.bodyFont}', sans-serif`);

    if (siteData.seo.pageTitle) document.title = siteData.seo.pageTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && siteData.seo.metaDescription) {
      descMeta.setAttribute('content', siteData.seo.metaDescription);
    }
  }, [siteData.settings, siteData.seo]);

  const scrollToEnquiry = () => {
    document.getElementById('enquiry')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToAIStudio = (tab: AIStudioTab = 'live') => {
    setAiTab(tab);
    document.getElementById('coaching-ai')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleEnquireCourse = (courseTitle: string) => {
    setPrefillCourse(courseTitle);
    scrollToEnquiry();
  };

  const handleEnquireBatch = (batch: ScheduleBatch) => {
    setPrefillCourse(batch.courseTitle);
    setPrefillBatch(`${batch.day} – ${batch.courseTitle} (${batch.batchName})`);
    scrollToEnquiry();
  };

  const handleOpenEditorClick = () => {
    if (editorToken) {
      setEditorOpen(true);
    } else {
      setPasswordModalOpen(true);
    }
  };

  const handleEditorUnlocked = (token: string) => {
    setEditorToken(token);
    setPasswordModalOpen(false);
    setEditorOpen(true);
  };

  const handleLogoutEditor = async () => {
    const tok = editorToken;
    setEditorToken('');
    setEditorOpen(false);
    setSiteData(savedSnapshot);
    if (tok) {
      fetch('/api/editor/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok}` },
      }).catch(() => {});
    }
  };

  const handleSaveEditor = async (nextData: SiteData) => {
    const res = await fetch('/api/site', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${editorToken}`,
      },
      body: JSON.stringify(nextData),
    });
    const json = await res.json();
    if (res.status === 401) {
      setEditorToken('');
      setEditorOpen(false);
      setPasswordModalOpen(true);
      throw new Error(json.error || 'Session expired. Please re-enter the editor password.');
    }
    if (!res.ok) {
      throw new Error(json.error || 'Database write failed.');
    }
    setSiteData(json.data);
    setSavedSnapshot(json.data);
    if (json.storageMode) setStorageMode(json.storageMode);
  };

  const handleCancelEditor = () => {
    setSiteData(savedSnapshot);
    setEditorOpen(false);
  };

  const waDigits = cleanPhoneDigits(siteData.contact.whatsapp);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#070B14] text-[#F4F7FC] overflow-x-clip">
        {/* Scroll Progress Bar */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#4B7BFF] via-[#6E96FF] to-[#F5B951] origin-left z-50 pointer-events-none"
        />

        {mapsQuotaExceeded && (
          <div className="bg-amber-950/90 border-b border-amber-500/35 text-amber-100 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-[#F5B951] hover:text-amber-200"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Navbar
          settings={siteData.settings}
          navigation={siteData.navigation}
          onEnquireClick={scrollToEnquiry}
        />

        <main className="flex-1">
          <Hero
            hero={siteData.hero}
            settings={siteData.settings}
            onOpenAssistant={() => {
              setAssistantTab('chat');
              setAssistantOpen(true);
            }}
          />

          <TrustHighlightsStrip highlights={siteData.highlights} />

          <AboutSection about={siteData.about} />

          <CoursesSection
            heading={siteData.coursesHeading}
            subheading={siteData.coursesSubheading}
            courses={siteData.courses}
            onSelectCourse={setSelectedCourse}
            onEnquireCourse={handleEnquireCourse}
            onOpenMatcher={() => {
              setAssistantTab('match');
              setAssistantOpen(true);
            }}
          />

          <AIStudioHub
            activeTab={aiTab}
            onTabChange={setAiTab}
            onEnquireCourse={handleEnquireCourse}
          />

          <WhyChooseUs
            heading={siteData.whyChooseHeading}
            subheading={siteData.whyChooseSubheading}
            features={siteData.features}
          />

          <LearningExperience content={siteData.learningExperience} />

          <ScheduleSection
            heading={siteData.scheduleHeading}
            subheading={siteData.scheduleSubheading}
            notice={siteData.scheduleNotice}
            schedules={siteData.schedules}
            onEnquireBatch={handleEnquireBatch}
          />

          <GallerySection
            heading={siteData.galleryHeading}
            subheading={siteData.gallerySubheading}
            images={siteData.gallery}
          />

          <TestimonialsSection
            heading={siteData.testimonialsHeading}
            subheading={siteData.testimonialsSubheading}
            emptyNote={siteData.testimonialsEmptyNote}
            testimonials={siteData.testimonials}
          />

          <InstagramSection instagram={siteData.instagram} />

          <EnquiryFormSection
            content={siteData.enquiry}
            contact={siteData.contact}
            courses={siteData.courses}
            schedules={siteData.schedules}
            prefillCourse={prefillCourse}
            prefillBatch={prefillBatch}
          />

          <ContactSection contact={siteData.contact} />

          <FaqSection
            heading={siteData.faqHeading}
            subheading={siteData.faqSubheading}
            faqs={siteData.faqs}
          />

          <FinalCtaSection cta={siteData.finalCta} onEnquire={scrollToEnquiry} />
        </main>

        <Footer
          settings={siteData.settings}
          navigation={siteData.navigation}
          courses={siteData.courses}
          contact={siteData.contact}
          footer={siteData.footer}
          onOpenEditor={handleOpenEditorClick}
          onSelectCourse={setSelectedCourse}
        />

        {/* Floating Quick Action Dock (compact, non-intrusive) */}
        <div className="fixed bottom-5 right-5 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToAIStudio('live')}
            aria-label="Open Live Voice A.I."
            className="inline-flex items-center gap-2 rounded-full bg-[#0F182B]/95 hover:bg-[#172440] text-[#F5B951] border border-[#F5B951]/45 px-3.5 py-2.5 text-xs font-bold shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <PhoneCall className="w-4 h-4" />
            <span className="hidden sm:inline">Live Voice A.I.</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToAIStudio('answer')}
            aria-label="Open Perfect Answer A.I."
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F182B]/95 hover:bg-[#172440] text-[#90B4FF] border border-[#4B7BFF]/45 px-3.5 py-2.5 text-xs font-bold shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">Ask A.I.</span>
          </button>
          <a
            href={`https://wa.me/${waDigits}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Message on WhatsApp"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#4B7BFF] hover:bg-[#5E8BFF] text-white shadow-[0_10px_28px_rgba(75,123,255,0.45)] transition-transform hover:-translate-y-0.5"
          >
            <MessageCircle className="w-5 h-5" />
          </a>
        </div>

        <CourseDetails
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
          onEnquire={handleEnquireCourse}
        />

        <SmartAssistantDrawer
          open={assistantOpen}
          initialTab={assistantTab}
          onClose={() => setAssistantOpen(false)}
          onSelectCourseTitle={handleEnquireCourse}
        />

        <EditorPasswordModal
          open={passwordModalOpen}
          onClose={() => setPasswordModalOpen(false)}
          onUnlocked={handleEditorUnlocked}
        />

        {editorOpen && editorToken && (
          <WebsiteEditor
            initialData={siteData}
            storageMode={storageMode}
            authToken={editorToken}
            onDraftChange={setSiteData}
            onSave={handleSaveEditor}
            onClose={handleCancelEditor}
            onCancel={handleCancelEditor}
            onLogout={handleLogoutEditor}
          />
        )}
      </div>
    </MotionConfig>
  );
}
