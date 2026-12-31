import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Instagram,
  KeyRound,
  Layout,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Monitor,
  Palette,
  Plus,
  Quote,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { FaqItem, SiteData, StorageMode, TestimonialItem } from '../types/site';
import { DEFAULT_SITE_DATA } from '../data/defaultSite';
import { pushHistory, redoHistory, undoHistory, HistoryState, reorderItems } from '../utils/siteLogic';
import { ImageUploader } from './editor/ImageUploader';
import { ThemeCustomizer } from './editor/ThemeCustomizer';
import { CourseManager } from './editor/CourseManager';
import { ScheduleManager } from './editor/ScheduleManager';
import { GalleryManager } from './editor/GalleryManager';
import { EnquiriesManager } from './editor/EnquiriesManager';
import { AVAILABLE_ICON_NAMES } from './ui/Icon';

type EditorTab =
  | 'general'
  | 'homepage'
  | 'hero'
  | 'about'
  | 'courses'
  | 'schedule'
  | 'features'
  | 'gallery'
  | 'testimonials'
  | 'instagram'
  | 'enquiry'
  | 'leads'
  | 'contact'
  | 'faqs'
  | 'footer'
  | 'seo';

const TABS: Array<{ id: EditorTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'general', label: 'General Settings', Icon: Palette },
  { id: 'homepage', label: 'Homepage & Nav', Icon: Layout },
  { id: 'hero', label: 'Hero Section', Icon: Sparkles },
  { id: 'about', label: 'About Us', Icon: FileText },
  { id: 'courses', label: 'Courses', Icon: BookOpen },
  { id: 'schedule', label: 'Schedule', Icon: Calendar },
  { id: 'features', label: 'Features & Exp', Icon: Sparkles },
  { id: 'gallery', label: 'Gallery', Icon: ImageIcon },
  { id: 'testimonials', label: 'Testimonials', Icon: Quote },
  { id: 'instagram', label: 'Instagram', Icon: Instagram },
  { id: 'enquiry', label: 'Enquiry Form', Icon: MessageCircle },
  { id: 'leads', label: 'Student Leads', Icon: MessageCircle },
  { id: 'contact', label: 'Contact Info', Icon: MapPin },
  { id: 'faqs', label: 'FAQs', Icon: HelpCircle },
  { id: 'footer', label: 'Footer', Icon: Layout },
  { id: 'seo', label: 'SEO Settings', Icon: Search },
];

interface WebsiteEditorProps {
  initialData: SiteData;
  storageMode: StorageMode;
  authToken: string;
  onDraftChange: (draft: SiteData) => void;
  onSave: (data: SiteData) => Promise<void>;
  onClose: () => void;
  onCancel: () => void;
  onLogout: () => void;
}

export function WebsiteEditor({
  initialData,
  storageMode,
  authToken,
  onDraftChange,
  onSave,
  onClose,
  onCancel,
  onLogout,
}: WebsiteEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('hero');
  const [history, setHistory] = useState<HistoryState<SiteData>>({
    past: [],
    present: initialData,
    future: [],
  });
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile' | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const backupInputRef = React.useRef<HTMLInputElement | null>(null);

  const draft = history.present;

  const handleExportBackup = () => {
    try {
      const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `english-junction-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Backup JSON downloaded.');
    } catch {
      notify('Unable to export backup JSON.', true);
    }
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed?.settings || !parsed?.hero || !Array.isArray(parsed?.courses)) {
          notify('Invalid backup file format.', true);
          return;
        }
        commit(parsed as SiteData);
        notify('Backup loaded into draft. Review and click Save Changes to publish.');
      } catch {
        notify('Could not parse backup JSON file.', true);
      }
    };
    reader.readAsText(file);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      notify('Enter both current and new passwords.', true);
      return;
    }
    if (newPassword.length < 6) {
      notify('New password must be at least 6 characters.', true);
      return;
    }
    if (newPassword !== confirmPassword) {
      notify('New passwords do not match.', true);
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch('/api/editor/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not update password.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('Editor password updated securely on server.');
    } catch (err: any) {
      notify(err?.message || 'Password update failed.', true);
    } finally {
      setPwSaving(false);
    }
  };

  const notify = (text: string, isError = false) => {
    setToast({ text, isError });
    window.setTimeout(() => setToast(null), 4000);
  };

  const commit = (next: SiteData) => {
    setHistory((h) => pushHistory(h, next));
    onDraftChange(next);
  };

  const handleUndo = () => {
    setHistory((h) => {
      const next = undoHistory(h);
      onDraftChange(next.present);
      return next;
    });
  };

  const handleRedo = () => {
    setHistory((h) => {
      const next = redoHistory(h);
      onDraftChange(next.present);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      notify('Changes saved and published to the live website.');
    } catch (err: any) {
      notify(err?.message || 'Failed to save changes. Nothing was falsely marked saved.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleResetSection = () => {
    if (!window.confirm(`Reset the "${TABS.find((t) => t.id === activeTab)?.label}" section to defaults?`)) {
      return;
    }
    const next = structuredClone(draft);
    switch (activeTab) {
      case 'general':
        next.settings = structuredClone(DEFAULT_SITE_DATA.settings);
        break;
      case 'homepage':
        next.navigation = structuredClone(DEFAULT_SITE_DATA.navigation);
        next.finalCta = structuredClone(DEFAULT_SITE_DATA.finalCta);
        break;
      case 'hero':
        next.hero = structuredClone(DEFAULT_SITE_DATA.hero);
        break;
      case 'about':
        next.about = structuredClone(DEFAULT_SITE_DATA.about);
        break;
      case 'courses':
        next.coursesHeading = DEFAULT_SITE_DATA.coursesHeading;
        next.coursesSubheading = DEFAULT_SITE_DATA.coursesSubheading;
        next.courses = structuredClone(DEFAULT_SITE_DATA.courses);
        break;
      case 'schedule':
        next.scheduleHeading = DEFAULT_SITE_DATA.scheduleHeading;
        next.scheduleSubheading = DEFAULT_SITE_DATA.scheduleSubheading;
        next.scheduleNotice = DEFAULT_SITE_DATA.scheduleNotice;
        next.schedules = structuredClone(DEFAULT_SITE_DATA.schedules);
        break;
      case 'features':
        next.highlights = structuredClone(DEFAULT_SITE_DATA.highlights);
        next.features = structuredClone(DEFAULT_SITE_DATA.features);
        next.learningExperience = structuredClone(DEFAULT_SITE_DATA.learningExperience);
        break;
      case 'gallery':
        next.galleryHeading = DEFAULT_SITE_DATA.galleryHeading;
        next.gallerySubheading = DEFAULT_SITE_DATA.gallerySubheading;
        next.gallery = structuredClone(DEFAULT_SITE_DATA.gallery);
        break;
      case 'testimonials':
        next.testimonialsHeading = DEFAULT_SITE_DATA.testimonialsHeading;
        next.testimonialsSubheading = DEFAULT_SITE_DATA.testimonialsSubheading;
        next.testimonialsEmptyNote = DEFAULT_SITE_DATA.testimonialsEmptyNote;
        next.testimonials = DEFAULT_SITE_DATA.testimonials;
        break;
      case 'instagram':
        next.instagram = structuredClone(DEFAULT_SITE_DATA.instagram);
        break;
      case 'enquiry':
        next.enquiry = structuredClone(DEFAULT_SITE_DATA.enquiry);
        break;
      case 'contact':
        next.contact = structuredClone(DEFAULT_SITE_DATA.contact);
        break;
      case 'faqs':
        next.faqHeading = DEFAULT_SITE_DATA.faqHeading;
        next.faqSubheading = DEFAULT_SITE_DATA.faqSubheading;
        next.faqs = structuredClone(DEFAULT_SITE_DATA.faqs);
        break;
      case 'footer':
        next.footer = structuredClone(DEFAULT_SITE_DATA.footer);
        break;
      case 'seo':
        next.seo = structuredClone(DEFAULT_SITE_DATA.seo);
        break;
    }
    commit(next);
    notify('Section reset in draft. Click Save Changes to persist.');
  };

  const courseTitles = useMemo(() => draft.courses.map((c) => c.title), [draft.courses]);

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-[9px] border border-[#101B36]/14 text-[13.5px] bg-white text-[#101B36] focus:outline-none focus:border-[#315EF6] focus:ring-2 focus:ring-[#315EF6]/12';

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-[#F3F6FB] text-[#101B36]"
      role="dialog"
      aria-modal="true"
      aria-label="Visual Website Editor"
    >
      {/* Top Toolbar */}
      <header className="h-16 bg-white border-b border-[#101B36]/10 px-4 md:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#101B36] text-[#FFB454] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-heading text-[15px] md:text-[16px] font-bold text-[#101B36] truncate">
              Visual Website Editor
            </h1>
            <p className="text-[11.5px] text-[#17233D]/60 truncate">
              {storageMode === 'supabase' ? 'Supabase cloud storage' : 'Local dev storage (Supabase schema ready)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.past.length === 0}
            title="Undo"
            aria-label="Undo"
            className="p-2 rounded-[8px] border border-[#101B36]/12 hover:bg-[#F6F8FC] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={history.future.length === 0}
            title="Redo"
            aria-label="Redo"
            className="p-2 rounded-[8px] border border-[#101B36]/12 hover:bg-[#F6F8FC] disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="hidden md:flex items-center gap-1 p-1 bg-[#F3F6FB] rounded-[9px] border border-[#101B36]/8 mx-1">
            {(
              [
                ['desktop', Monitor, 'Desktop preview'],
                ['tablet', Tablet, 'Tablet preview'],
                ['mobile', Smartphone, 'Mobile preview'],
              ] as const
            ).map(([mode, Icon, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPreviewMode((prev) => (prev === mode ? null : mode))}
                title={label}
                aria-label={label}
                className={`p-1.5 rounded-[7px] transition-colors cursor-pointer ${
                  previewMode === mode ? 'bg-white text-[#315EF6] shadow-sm' : 'text-[#17233D]/60 hover:text-[#101B36]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetSection}
            title="Reset current section"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-[9px] border border-[#101B36]/12 text-[12.5px] font-medium hover:bg-[#F6F8FC] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Lock editor & sign out"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-[9px] border border-amber-300 bg-amber-50 text-amber-900 text-[12.5px] font-semibold hover:bg-amber-100 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-2 rounded-[9px] border border-[#101B36]/14 text-[13px] font-medium hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[9px] bg-[#315EF6] text-white text-[13px] font-semibold hover:bg-[#244CD1] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close website editor"
            className="p-2 rounded-[8px] hover:bg-[#F6F8FC] text-[#17233D]/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`px-5 py-2.5 text-[13px] font-medium flex items-center gap-2 border-b ${
            toast.isError
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-900 border-emerald-200'
          }`}
        >
          {toast.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Main Editor Body */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Left Navigation Sidebar */}
        <aside className="md:w-60 lg:w-64 bg-white border-b md:border-b-0 md:border-r border-[#101B36]/10 overflow-x-auto md:overflow-y-auto shrink-0">
          <nav className="flex md:flex-col p-2.5 gap-1 min-w-max md:min-w-0">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setPreviewMode(null);
                }}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[9px] text-[13px] font-medium transition-colors whitespace-nowrap text-left cursor-pointer ${
                  activeTab === id && !previewMode
                    ? 'bg-[#EAF2FF] text-[#315EF6]'
                    : 'text-[#17233D]/75 hover:bg-[#F6F8FC] hover:text-[#101B36]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Editing Workspace or Live Preview */}
        <main className="flex-1 overflow-y-auto p-4 md:p-7">
          {previewMode ? (
            <div className="flex flex-col items-center">
              <div className="mb-4 flex items-center gap-2 text-[13px] text-[#17233D]/70">
                <Eye className="w-4 h-4 text-[#315EF6]" />
                <span>
                  Live Preview ({previewMode}). Close preview or click any sidebar section to continue editing.
                </span>
              </div>
              <div
                className="bg-white rounded-[16px] border border-[#101B36]/12 shadow-lg overflow-hidden transition-all"
                style={{
                  width:
                    previewMode === 'mobile'
                      ? '390px'
                      : previewMode === 'tablet'
                        ? '768px'
                        : '100%',
                  maxWidth: '100%',
                  height: '72vh',
                }}
              >
                <div className="p-6 space-y-4 overflow-y-auto h-full">
                  <div className="border-b border-[#101B36]/8 pb-3 flex items-center justify-between">
                    <span className="font-heading font-bold text-[#101B36] text-[15px]">
                      {draft.settings.brandName}
                    </span>
                    <span
                      className="px-3 py-1 rounded-lg text-[12px] font-semibold text-white"
                      style={{ backgroundColor: draft.settings.secondaryColor }}
                    >
                      Enquire Now
                    </span>
                  </div>
                  <h2
                    className="font-heading font-bold leading-tight text-[#101B36]"
                    style={{
                      fontSize: previewMode === 'mobile' ? '28px' : '38px',
                      color: draft.settings.primaryColor,
                    }}
                  >
                    {draft.hero.headlineLine1}{' '}
                    <span style={{ color: draft.settings.secondaryColor }}>
                      {draft.hero.headlineLine2}
                    </span>{' '}
                    {draft.hero.headlineLine3}
                  </h2>
                  <p className="text-[14.5px] leading-relaxed text-[#17233D]/75">
                    {draft.hero.supportingText}
                  </p>
                  {draft.hero.heroImageUrl && (
                    <img
                      src={draft.hero.heroImageUrl}
                      alt={draft.hero.heroImageAlt}
                      className="w-full h-56 object-cover rounded-[14px]"
                    />
                  )}
                  <div className="pt-4 border-t border-[#101B36]/8">
                    <p className="font-heading font-bold text-[18px] text-[#101B36]">
                      {draft.coursesHeading}
                    </p>
                    <p className="text-[13px] text-[#17233D]/70 mt-1">
                      {draft.courses.filter((c) => c.published).length} published courses ·{' '}
                      {draft.schedules.length} schedule entries
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-[920px] mx-auto space-y-6">
              <div>
                <h2 className="font-heading text-[22px] font-bold text-[#101B36]">
                  {TABS.find((t) => t.id === activeTab)?.label}
                </h2>
                <p className="text-[13px] text-[#17233D]/65 mt-1">
                  Updates reflect immediately on the page once saved.
                </p>
              </div>

              {activeTab === 'general' && (
                <div className="space-y-6">
                  <div className="rounded-[12px] bg-emerald-50 border border-emerald-200 p-4 text-[13px] text-emerald-950 leading-relaxed">
                    <p className="font-semibold mb-1">Password-Protected Editor Active</p>
                    <p>
                      {storageMode === 'supabase'
                        ? 'Connected to your Supabase project.'
                        : 'Running on local development JSON persistence (data/site-data.json). Connect Supabase credentials for cloud multi-device persistence.'}{' '}
                      All saves, resets, and image uploads require your server-verified owner session.
                    </p>
                  </div>

                  <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5">
                    <ThemeCustomizer
                      settings={draft.settings}
                      onChange={(settings) => commit({ ...draft, settings })}
                      onNotify={notify}
                      authToken={authToken}
                    />
                  </div>

                  {/* Backup & Restore */}
                  <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-3">
                    <h3 className="font-heading text-[15px] font-semibold text-[#101B36]">
                      Backup &amp; Restore Content (JSON)
                    </h3>
                    <p className="text-[12.5px] text-[#17233D]/70">
                      Download a full snapshot of your website text, courses, schedule, and theme, or restore from a previous backup.
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleExportBackup}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-[9px] bg-[#101B36] text-white text-[13px] font-semibold hover:bg-[#1E2E59] cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Export JSON Backup</span>
                      </button>
                      <input
                        ref={backupInputRef}
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImportBackup(file);
                          if (backupInputRef.current) backupInputRef.current.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => backupInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-[9px] border border-[#101B36]/15 bg-white text-[#101B36] text-[13px] font-semibold hover:bg-[#F6F8FC] cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Import Backup JSON</span>
                      </button>
                    </div>
                  </div>

                  {/* Change Editor Password */}
                  <form
                    onSubmit={handleChangePassword}
                    className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-3"
                  >
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#315EF6]" />
                      <h3 className="font-heading text-[15px] font-semibold text-[#101B36]">
                        Change Editor Password
                      </h3>
                    </div>
                    <p className="text-[12.5px] text-[#17233D]/70">
                      Update the password required to unlock this editor. Passwords are stored securely as salted scrypt hashes on the server.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Current password"
                        autoComplete="current-password"
                        className={inputCls}
                      />
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (min 6 chars)"
                        autoComplete="new-password"
                        className={inputCls}
                      />
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        autoComplete="new-password"
                        className={inputCls}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={pwSaving}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-[9px] bg-[#315EF6] text-white text-[13px] font-semibold hover:bg-[#244CD1] disabled:opacity-60 cursor-pointer"
                    >
                      {pwSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                      <span>Update Password</span>
                    </button>
                  </form>
                </div>
              )}

              {activeTab === 'homepage' && (
                <div className="space-y-6">
                  <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-3">
                    <h3 className="font-heading text-[16px] font-semibold">Navigation Links</h3>
                    {draft.navigation.map((nav, idx) => (
                      <div key={nav.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                        <input
                          type="text"
                          value={nav.label}
                          onChange={(e) => {
                            const next = draft.navigation.map((n) =>
                              n.id === nav.id ? { ...n, label: e.target.value } : n
                            );
                            commit({ ...draft, navigation: next });
                          }}
                          className={`sm:col-span-4 ${inputCls}`}
                        />
                        <input
                          type="text"
                          value={nav.href}
                          onChange={(e) => {
                            const next = draft.navigation.map((n) =>
                              n.id === nav.id ? { ...n, href: e.target.value } : n
                            );
                            commit({ ...draft, navigation: next });
                          }}
                          className={`sm:col-span-4 ${inputCls}`}
                        />
                        <label className="sm:col-span-2 flex items-center gap-1.5 text-[12.5px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={nav.visible}
                            onChange={(e) => {
                              const next = draft.navigation.map((n) =>
                                n.id === nav.id ? { ...n, visible: e.target.checked } : n
                              );
                              commit({ ...draft, navigation: next });
                            }}
                          />
                          Visible
                        </label>
                        <div className="sm:col-span-2 flex justify-end gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => commit({ ...draft, navigation: reorderItems(draft.navigation, idx, idx - 1) })}
                            className="px-2 py-1 text-[11.5px] rounded border border-[#101B36]/12 disabled:opacity-30 cursor-pointer"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.navigation.length - 1}
                            onClick={() => commit({ ...draft, navigation: reorderItems(draft.navigation, idx, idx + 1) })}
                            className="px-2 py-1 text-[11.5px] rounded border border-[#101B36]/12 disabled:opacity-30 cursor-pointer"
                          >
                            ↓
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-4">
                    <h3 className="font-heading text-[16px] font-semibold">Final Call to Action</h3>
                    <input
                      type="text"
                      value={draft.finalCta.headline}
                      onChange={(e) => commit({ ...draft, finalCta: { ...draft.finalCta, headline: e.target.value } })}
                      className={inputCls}
                      placeholder="Headline"
                    />
                    <textarea
                      rows={2}
                      value={draft.finalCta.supportingText}
                      onChange={(e) => commit({ ...draft, finalCta: { ...draft.finalCta, supportingText: e.target.value } })}
                      className={inputCls}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={draft.finalCta.primaryLabel}
                        onChange={(e) => commit({ ...draft, finalCta: { ...draft.finalCta, primaryLabel: e.target.value } })}
                        className={inputCls}
                      />
                      <input
                        type="text"
                        value={draft.finalCta.secondaryLabel}
                        onChange={(e) => commit({ ...draft, finalCta: { ...draft.finalCta, secondaryLabel: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'hero' && (
                <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Headline Line 1</label>
                      <input
                        type="text"
                        value={draft.hero.headlineLine1}
                        onChange={(e) => commit({ ...draft, hero: { ...draft.hero, headlineLine1: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Headline Line 2 (Accent)</label>
                      <input
                        type="text"
                        value={draft.hero.headlineLine2}
                        onChange={(e) => commit({ ...draft, hero: { ...draft.hero, headlineLine2: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Headline Line 3</label>
                      <input
                        type="text"
                        value={draft.hero.headlineLine3}
                        onChange={(e) => commit({ ...draft, hero: { ...draft.hero, headlineLine3: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Supporting Text</label>
                    <textarea
                      rows={3}
                      value={draft.hero.supportingText}
                      onChange={(e) => commit({ ...draft, hero: { ...draft.hero, supportingText: e.target.value } })}
                      className={inputCls}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Primary Button Label</label>
                      <input
                        type="text"
                        value={draft.hero.primaryCtaLabel}
                        onChange={(e) => commit({ ...draft, hero: { ...draft.hero, primaryCtaLabel: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Secondary Button Label</label>
                      <input
                        type="text"
                        value={draft.hero.secondaryCtaLabel}
                        onChange={(e) => commit({ ...draft, hero: { ...draft.hero, secondaryCtaLabel: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <ImageUploader
                    label="Hero Photograph"
                    value={draft.hero.heroImageUrl}
                    onChange={(url) => commit({ ...draft, hero: { ...draft.hero, heroImageUrl: url } })}
                    onNotify={notify}
                    authToken={authToken}
                  />

                  <div className="pt-3 border-t border-[#101B36]/8 space-y-3">
                    <h3 className="font-heading text-[15px] font-semibold">Three Feature Cards</h3>
                    {draft.hero.floatingCards.map((card) => (
                      <div key={card.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              hero: {
                                ...draft.hero,
                                floatingCards: draft.hero.floatingCards.map((c) =>
                                  c.id === card.id ? { ...c, title: e.target.value } : c
                                ),
                              },
                            })
                          }
                          className={inputCls}
                        />
                        <input
                          type="text"
                          value={card.subtitle}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              hero: {
                                ...draft.hero,
                                floatingCards: draft.hero.floatingCards.map((c) =>
                                  c.id === card.id ? { ...c, subtitle: e.target.value } : c
                                ),
                              },
                            })
                          }
                          className={inputCls}
                        />
                        <select
                          value={card.icon}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              hero: {
                                ...draft.hero,
                                floatingCards: draft.hero.floatingCards.map((c) =>
                                  c.id === card.id ? { ...c, icon: e.target.value } : c
                                ),
                              },
                            })
                          }
                          className={inputCls}
                        >
                          {AVAILABLE_ICON_NAMES.map((ic) => (
                            <option key={ic} value={ic}>{ic}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'about' && (
                <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-4">
                  <input
                    type="text"
                    value={draft.about.heading}
                    onChange={(e) => commit({ ...draft, about: { ...draft.about, heading: e.target.value } })}
                    className={inputCls}
                  />
                  <textarea
                    rows={3}
                    value={draft.about.description}
                    onChange={(e) => commit({ ...draft, about: { ...draft.about, description: e.target.value } })}
                    className={inputCls}
                  />
                  <textarea
                    rows={2}
                    value={draft.about.secondaryText}
                    onChange={(e) => commit({ ...draft, about: { ...draft.about, secondaryText: e.target.value } })}
                    className={inputCls}
                  />
                  <ImageUploader
                    label="About Section Photograph"
                    value={draft.about.imageUrl}
                    onChange={(url) => commit({ ...draft, about: { ...draft.about, imageUrl: url } })}
                    onNotify={notify}
                    authToken={authToken}
                  />
                  <div className="pt-3 border-t border-[#101B36]/8 space-y-3">
                    <h3 className="font-heading text-[15px] font-semibold">Learning Philosophy Cards</h3>
                    {draft.about.philosophyCards.map((card) => (
                      <div key={card.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              about: {
                                ...draft.about,
                                philosophyCards: draft.about.philosophyCards.map((p) =>
                                  p.id === card.id ? { ...p, title: e.target.value } : p
                                ),
                              },
                            })
                          }
                          className={inputCls}
                        />
                        <input
                          type="text"
                          value={card.description}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              about: {
                                ...draft.about,
                                philosophyCards: draft.about.philosophyCards.map((p) =>
                                  p.id === card.id ? { ...p, description: e.target.value } : p
                                ),
                              },
                            })
                          }
                          className={`sm:col-span-2 ${inputCls}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'courses' && (
                <div className="space-y-4">
                  <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={draft.coursesHeading}
                      onChange={(e) => commit({ ...draft, coursesHeading: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={draft.coursesSubheading}
                      onChange={(e) => commit({ ...draft, coursesSubheading: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <CourseManager
                    courses={draft.courses}
                    onChange={(courses) => commit({ ...draft, courses })}
                    onNotify={notify}
                    authToken={authToken}
                  />
                </div>
              )}

              {activeTab === 'schedule' && (
                <div className="space-y-4">
                  <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-4 space-y-3">
                    <input
                      type="text"
                      value={draft.scheduleHeading}
                      onChange={(e) => commit({ ...draft, scheduleHeading: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={draft.scheduleNotice}
                      onChange={(e) => commit({ ...draft, scheduleNotice: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <ScheduleManager
                    schedules={draft.schedules}
                    courseTitles={courseTitles}
                    onChange={(schedules) => commit({ ...draft, schedules })}
                  />
                </div>
              )}

              {activeTab === 'features' && (
                <div className="space-y-5">
                  <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-3">
                    <h3 className="font-heading text-[16px] font-semibold">Trust Highlights</h3>
                    {draft.highlights.map((hl) => (
                      <div key={hl.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={hl.title}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              highlights: draft.highlights.map((x) =>
                                x.id === hl.id ? { ...x, title: e.target.value } : x
                              ),
                            })
                          }
                          className={inputCls}
                        />
                        <input
                          type="text"
                          value={hl.description}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              highlights: draft.highlights.map((x) =>
                                x.id === hl.id ? { ...x, description: e.target.value } : x
                              ),
                            })
                          }
                          className={`sm:col-span-2 ${inputCls}`}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-3">
                    <h3 className="font-heading text-[16px] font-semibold">Why Choose Us (6 Cards)</h3>
                    {draft.features.map((ft) => (
                      <div key={ft.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={ft.title}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              features: draft.features.map((x) =>
                                x.id === ft.id ? { ...x, title: e.target.value } : x
                              ),
                            })
                          }
                          className={inputCls}
                        />
                        <input
                          type="text"
                          value={ft.description}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              features: draft.features.map((x) =>
                                x.id === ft.id ? { ...x, description: e.target.value } : x
                              ),
                            })
                          }
                          className={`sm:col-span-2 ${inputCls}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'gallery' && (
                <GalleryManager
                  images={draft.gallery}
                  onChange={(gallery) => commit({ ...draft, gallery })}
                  onNotify={notify}
                  authToken={authToken}
                />
              )}

              {activeTab === 'testimonials' && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => {
                      const next: TestimonialItem = {
                        id: `test-${Date.now()}`,
                        studentName: 'Student Name',
                        reviewText: 'Enter genuine verified review text here.',
                        photoUrl: '',
                        courseName: 'Spoken English',
                        rating: 5,
                        published: true,
                      };
                      commit({ ...draft, testimonials: [next, ...draft.testimonials] });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#315EF6] text-white text-[13.5px] font-semibold hover:bg-[#244CD1] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Genuine Review</span>
                  </button>

                  {draft.testimonials.length === 0 ? (
                    <div className="bg-white border border-dashed border-[#101B36]/18 rounded-[12px] p-8 text-center text-[13.5px] text-[#17233D]/68">
                      No testimonials added yet. Only publish genuine student reviews.
                    </div>
                  ) : (
                    draft.testimonials.map((t) => (
                      <div key={t.id} className="bg-white border border-[#101B36]/10 rounded-[12px] p-4 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={t.studentName}
                            onChange={(e) =>
                              commit({
                                ...draft,
                                testimonials: draft.testimonials.map((x) =>
                                  x.id === t.id ? { ...x, studentName: e.target.value } : x
                                ),
                              })
                            }
                            placeholder="Student name"
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={t.courseName}
                            onChange={(e) =>
                              commit({
                                ...draft,
                                testimonials: draft.testimonials.map((x) =>
                                  x.id === t.id ? { ...x, courseName: e.target.value } : x
                                ),
                              })
                            }
                            placeholder="Course name"
                            className={inputCls}
                          />
                          <input
                            type="number"
                            min={1}
                            max={5}
                            value={t.rating || 5}
                            onChange={(e) =>
                              commit({
                                ...draft,
                                testimonials: draft.testimonials.map((x) =>
                                  x.id === t.id ? { ...x, rating: Number(e.target.value) } : x
                                ),
                              })
                            }
                            className={inputCls}
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={t.reviewText}
                          onChange={(e) =>
                            commit({
                              ...draft,
                              testimonials: draft.testimonials.map((x) =>
                                x.id === t.id ? { ...x, reviewText: e.target.value } : x
                              ),
                            })
                          }
                          className={inputCls}
                        />
                        <ImageUploader
                          label="Student Photo (optional)"
                          value={t.photoUrl}
                          onChange={(url) =>
                            commit({
                              ...draft,
                              testimonials: draft.testimonials.map((x) =>
                                x.id === t.id ? { ...x, photoUrl: url } : x
                              ),
                            })
                          }
                          onNotify={notify}
                          authToken={authToken}
                        />
                        <div className="flex items-center justify-between">
                          <label className="inline-flex items-center gap-1.5 text-[12.5px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={t.published}
                              onChange={(e) =>
                                commit({
                                  ...draft,
                                  testimonials: draft.testimonials.map((x) =>
                                    x.id === t.id ? { ...x, published: e.target.checked } : x
                                  ),
                                })
                              }
                            />
                            Published
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete review by "${t.studentName}"?`)) {
                                commit({
                                  ...draft,
                                  testimonials: draft.testimonials.filter((x) => x.id !== t.id),
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1 text-[12px] text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'instagram' && (
                <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={draft.instagram.handle}
                      onChange={(e) => commit({ ...draft, instagram: { ...draft.instagram, handle: e.target.value } })}
                      className={inputCls}
                      placeholder="@handle"
                    />
                    <input
                      type="text"
                      value={draft.instagram.profileUrl}
                      onChange={(e) => commit({ ...draft, instagram: { ...draft.instagram, profileUrl: e.target.value } })}
                      className={inputCls}
                      placeholder="Instagram URL"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={draft.instagram.subheading}
                    onChange={(e) => commit({ ...draft, instagram: { ...draft.instagram, subheading: e.target.value } })}
                    className={inputCls}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {draft.instagram.postImages.map((img, i) => (
                      <ImageUploader
                        key={img.id}
                        label={`Showcase Frame ${i + 1}`}
                        value={img.imageUrl}
                        onChange={(url) =>
                          commit({
                            ...draft,
                            instagram: {
                              ...draft.instagram,
                              postImages: draft.instagram.postImages.map((p) =>
                                p.id === img.id ? { ...p, imageUrl: url } : p
                              ),
                            },
                          })
                        }
                        onNotify={notify}
                        authToken={authToken}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'enquiry' && (
                <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-4">
                  <input
                    type="text"
                    value={draft.enquiry.heading}
                    onChange={(e) => commit({ ...draft, enquiry: { ...draft.enquiry, heading: e.target.value } })}
                    className={inputCls}
                  />
                  <textarea
                    rows={2}
                    value={draft.enquiry.subheading}
                    onChange={(e) => commit({ ...draft, enquiry: { ...draft.enquiry, subheading: e.target.value } })}
                    className={inputCls}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={draft.enquiry.submitLabel}
                      onChange={(e) => commit({ ...draft, enquiry: { ...draft.enquiry, submitLabel: e.target.value } })}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={draft.enquiry.callLabel}
                      onChange={(e) => commit({ ...draft, enquiry: { ...draft.enquiry, callLabel: e.target.value } })}
                      className={inputCls}
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={draft.enquiry.privacyNotice}
                    onChange={(e) => commit({ ...draft, enquiry: { ...draft.enquiry, privacyNotice: e.target.value } })}
                    className={inputCls}
                  />
                </div>
              )}

              {activeTab === 'contact' && (
                <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Phone Number</label>
                      <input
                        type="text"
                        value={draft.contact.phone}
                        onChange={(e) => commit({ ...draft, contact: { ...draft.contact, phone: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">WhatsApp Number</label>
                      <input
                        type="text"
                        value={draft.contact.whatsapp}
                        onChange={(e) => commit({ ...draft, contact: { ...draft.contact, whatsapp: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Address</label>
                    <textarea
                      rows={3}
                      value={draft.contact.address}
                      onChange={(e) => commit({ ...draft, contact: { ...draft.contact, address: e.target.value } })}
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Google Maps URL</label>
                      <input
                        type="text"
                        value={draft.contact.googleMapsUrl}
                        onChange={(e) => commit({ ...draft, contact: { ...draft.contact, googleMapsUrl: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Business Hours</label>
                      <input
                        type="text"
                        value={draft.contact.businessHours}
                        onChange={(e) => commit({ ...draft, contact: { ...draft.contact, businessHours: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Map Latitude</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={draft.contact.lat}
                        onChange={(e) => commit({ ...draft, contact: { ...draft.contact, lat: Number(e.target.value) } })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Map Longitude</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={draft.contact.lng}
                        onChange={(e) => commit({ ...draft, contact: { ...draft.contact, lng: Number(e.target.value) } })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'faqs' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      const nextFaq: FaqItem = {
                        id: `faq-${Date.now()}`,
                        question: 'New question?',
                        answer: 'Enter verified institute answer here.',
                        published: true,
                      };
                      commit({ ...draft, faqs: [...draft.faqs, nextFaq] });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#315EF6] text-white text-[13.5px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add FAQ</span>
                  </button>

                  {draft.faqs.map((faq) => (
                    <div key={faq.id} className="bg-white border border-[#101B36]/10 rounded-[12px] p-4 space-y-2.5">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) =>
                          commit({
                            ...draft,
                            faqs: draft.faqs.map((f) => (f.id === faq.id ? { ...f, question: e.target.value } : f)),
                          })
                        }
                        className={inputCls}
                      />
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) =>
                          commit({
                            ...draft,
                            faqs: draft.faqs.map((f) => (f.id === faq.id ? { ...f, answer: e.target.value } : f)),
                          })
                        }
                        className={inputCls}
                      />
                      <div className="flex items-center justify-between">
                        <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={faq.published}
                            onChange={(e) =>
                              commit({
                                ...draft,
                                faqs: draft.faqs.map((f) =>
                                  f.id === faq.id ? { ...f, published: e.target.checked } : f
                                ),
                              })
                            }
                          />
                          Published
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete FAQ "${faq.question}"?`)) {
                              commit({ ...draft, faqs: draft.faqs.filter((f) => f.id !== faq.id) });
                            }
                          }}
                          className="text-[12px] text-rose-600 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'footer' && (
                <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-4">
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Footer Description</label>
                    <textarea
                      rows={3}
                      value={draft.footer.description}
                      onChange={(e) => commit({ ...draft, footer: { ...draft.footer, description: e.target.value } })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Copyright Text</label>
                    <input
                      type="text"
                      value={draft.footer.copyrightText}
                      onChange={(e) => commit({ ...draft, footer: { ...draft.footer, copyrightText: e.target.value } })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Editor Trigger Label</label>
                    <input
                      type="text"
                      value={draft.footer.editTriggerLabel}
                      onChange={(e) => commit({ ...draft, footer: { ...draft.footer, editTriggerLabel: e.target.value } })}
                      className={inputCls}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'seo' && (
                <div className="bg-white border border-[#101B36]/10 rounded-[14px] p-5 space-y-4">
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Page Title</label>
                    <input
                      type="text"
                      value={draft.seo.pageTitle}
                      onChange={(e) => commit({ ...draft, seo: { ...draft.seo, pageTitle: e.target.value } })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">Meta Description</label>
                    <textarea
                      rows={3}
                      value={draft.seo.metaDescription}
                      onChange={(e) => commit({ ...draft, seo: { ...draft.seo, metaDescription: e.target.value } })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold mb-1">SEO Keywords</label>
                    <textarea
                      rows={2}
                      value={draft.seo.keywords}
                      onChange={(e) => commit({ ...draft, seo: { ...draft.seo, keywords: e.target.value } })}
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Open Graph Title</label>
                      <input
                        type="text"
                        value={draft.seo.ogTitle}
                        onChange={(e) => commit({ ...draft, seo: { ...draft.seo, ogTitle: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold mb-1">Open Graph Description</label>
                      <input
                        type="text"
                        value={draft.seo.ogDescription}
                        onChange={(e) => commit({ ...draft, seo: { ...draft.seo, ogDescription: e.target.value } })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <ImageUploader
                    label="Social Sharing Image (OG Image)"
                    value={draft.seo.ogImageUrl}
                    onChange={(url) => commit({ ...draft, seo: { ...draft.seo, ogImageUrl: url } })}
                    onNotify={notify}
                    authToken={authToken}
                  />
                </div>
              )}

              {activeTab === 'leads' && (
                <EnquiriesManager authToken={authToken} onNotify={notify} />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
