import React, { useState } from 'react';
import { BookOpen, Mic, Briefcase, Award, MessageSquare, Users } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  focalPoint?: string;
  loading?: 'lazy' | 'eager';
  fallbackTitle?: string;
  fallbackCategory?: string;
}

const CATEGORY_STYLES: Record<string, { bg: string; accent: string; Icon: React.ComponentType<{ className?: string }> }> = {
  Speaking: {
    bg: 'from-[#0B1222] via-[#152445] to-[#264694]',
    accent: '#F5B951',
    Icon: Mic,
  },
  Foundation: {
    bg: 'from-[#0D162B] via-[#172C57] to-[#244999]',
    accent: '#6E96FF',
    Icon: BookOpen,
  },
  Confidence: {
    bg: 'from-[#0B1222] via-[#1B2E58] to-[#315AD0]',
    accent: '#F5B951',
    Icon: Users,
  },
  Career: {
    bg: 'from-[#070B14] via-[#152548] to-[#284EA8]',
    accent: '#F5B951',
    Icon: Briefcase,
  },
  'Exam Prep': {
    bg: 'from-[#0B1222] via-[#182B54] to-[#2950B8]',
    accent: '#6E96FF',
    Icon: Award,
  },
  'Young Learners': {
    bg: 'from-[#101C3A] via-[#224292] to-[#3C6DF0]',
    accent: '#F5B951',
    Icon: MessageSquare,
  },
};

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  focalPoint = 'center',
  loading = 'lazy',
  fallbackTitle,
  fallbackCategory = 'Speaking',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  const objectPosition =
    focalPoint === 'top'
      ? 'object-top'
      : focalPoint === 'bottom'
        ? 'object-bottom'
        : focalPoint === 'left'
          ? 'object-left'
          : focalPoint === 'right'
            ? 'object-right'
            : 'object-center';

  if (!src || failed) {
    const theme = CATEGORY_STYLES[fallbackCategory] || CATEGORY_STYLES.Speaking;
    const FallbackIcon = theme.Icon;
    return (
      <div
        className={`relative flex flex-col justify-between p-6 bg-gradient-to-br ${theme.bg} text-white overflow-hidden select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          aria-hidden="true"
          className="absolute -right-8 -top-8 w-36 h-36 rounded-full opacity-20"
          style={{ background: `radial-gradient(circle, ${theme.accent}, transparent 70%)` }}
        />
        <div className="relative z-10 w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/15">
          <FallbackIcon className="w-5 h-5 text-[#F5B951]" />
        </div>
        <div className="relative z-10">
          <p className="text-[11px] font-medium tracking-wider uppercase text-white/65 mb-1">
            {fallbackCategory}
          </p>
          <p className="font-heading text-lg font-semibold leading-snug text-white">
            {fallbackTitle || alt}
          </p>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${objectPosition}`}
    />
  );
}
