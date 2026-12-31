import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { NavItem, SiteSettings } from '../types/site';
import { sanitizeHref } from '../utils/siteLogic';

interface NavbarProps {
  settings: SiteSettings;
  navigation: NavItem[];
  onEnquireClick: () => void;
}

export function BrandLogoMark({ logoUrl, brandName }: { logoUrl?: string; brandName: string }) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${brandName} logo`}
        referrerPolicy="no-referrer"
        className="w-8 h-8 rounded-lg object-cover shrink-0 ring-1 ring-white/15"
      />
    );
  }
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="9" fill="#111B30" stroke="rgba(255,255,255,0.16)" />
      <path d="M10 11H26V14.5H19.7V25.5H16.3V14.5H10V11Z" fill="#FFFFFF" />
      <circle cx="25.5" cy="23.5" r="3" fill="var(--brand-accent, #F5B951)" />
    </svg>
  );
}

export function Navbar({ settings, navigation, onEnquireClick }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const visibleLinks = navigation.filter((n) => n.visible).slice(0, 7);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-200 ${
        scrolled
          ? 'bg-[#070B14]/92 backdrop-blur-xl border-b border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
          : 'bg-[#070B14]/75 backdrop-blur-md border-b border-white/[0.06]'
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 md:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Brand lockup */}
        <a
          href="#home"
          className="flex items-center gap-2.5 text-white font-heading font-bold text-[15px] md:text-[16px] tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#4B7BFF] rounded-md"
        >
          <BrandLogoMark logoUrl={settings.logoUrl} brandName={settings.brandName} />
          <span>{settings.brandName}</span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {visibleLinks.map((item) => (
            <a
              key={item.id}
              href={sanitizeHref(item.href)}
              className={`nav-link-underline text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                item.href === '#coaching-ai'
                  ? 'text-[#F5B951] hover:text-[#FFE3A6]'
                  : 'text-[#C9D6EC]/85 hover:text-white'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary action + Mobile hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onEnquireClick}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-[13px] font-semibold text-white whitespace-nowrap shrink-0 transition-all duration-150 hover:brightness-110 active:scale-[0.98] shadow-[0_8px_22px_rgba(75,123,255,0.28)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4B7BFF]"
            style={{
              backgroundColor: 'var(--brand-secondary, #4B7BFF)',
              borderRadius:
                settings.buttonStyle === 'pill'
                  ? '9999px'
                  : settings.buttonStyle === 'sharp'
                    ? '6px'
                    : '10px',
            }}
          >
            Enquire Now
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/12 bg-[#111B30]/70 text-white hover:bg-[#172440] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            aria-label="Mobile navigation"
            className="lg:hidden bg-[#0B1222]/98 backdrop-blur-xl border-b border-white/10 px-5 py-4 shadow-2xl"
          >
            <div className="flex flex-col gap-1">
              {visibleLinks.map((item) => (
                <a
                  key={item.id}
                  href={sanitizeHref(item.href)}
                  onClick={() => setMenuOpen(false)}
                  className={`py-3 px-3 rounded-lg text-[15px] font-medium transition-colors ${
                    item.href === '#coaching-ai'
                      ? 'text-[#F5B951] hover:bg-[#F5B951]/10'
                      : 'text-[#E3EBF8] hover:bg-white/6 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEnquireClick();
                }}
                className="mt-3 w-full py-3 px-4 rounded-xl text-[15px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--brand-secondary, #4B7BFF)' }}
              >
                Enquire Now
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
