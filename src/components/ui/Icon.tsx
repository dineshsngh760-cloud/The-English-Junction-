import React from 'react';
import {
  BookOpen,
  Compass,
  HeartHandshake,
  Layers,
  MessageCircle,
  MessageSquare,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Award,
  Globe,
  Lightbulb,
  PenTool,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen,
  Compass,
  HeartHandshake,
  Layers,
  MessageCircle,
  MessageSquare,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Award,
  Globe,
  Lightbulb,
  PenTool,
};

export const AVAILABLE_ICON_NAMES = Object.keys(ICON_MAP);

export function DynamicIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  const IconComp = ICON_MAP[name] || BookOpen;
  return <IconComp className={className} />;
}
