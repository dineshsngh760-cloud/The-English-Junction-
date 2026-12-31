import React from 'react';
import { SiteSettings } from '../../types/site';
import { ImageUploader } from './ImageUploader';

const THEME_PRESETS = [
  {
    name: 'Midnight Gold',
    primaryColor: '#0B1222',
    secondaryColor: '#4B7BFF',
    accentColor: '#F5B951',
    backgroundColor: '#070B14',
    textColor: '#F4F7FC',
  },
  {
    name: 'Royal Obsidian',
    primaryColor: '#090D18',
    secondaryColor: '#6366F1',
    accentColor: '#38BDF8',
    backgroundColor: '#060811',
    textColor: '#F1F5F9',
  },
  {
    name: 'Emerald Slate',
    primaryColor: '#0B1519',
    secondaryColor: '#10B981',
    accentColor: '#F5B951',
    backgroundColor: '#060C0F',
    textColor: '#F2F7F6',
  },
];

interface ThemeCustomizerProps {
  settings: SiteSettings;
  onChange: (next: SiteSettings) => void;
  onNotify: (msg: string, isError?: boolean) => void;
  authToken?: string;
}

export function ThemeCustomizer({ settings, onChange, onNotify, authToken }: ThemeCustomizerProps) {
  const update = <K extends keyof SiteSettings>(key: K, val: SiteSettings[K]) =>
    onChange({ ...settings, [key]: val });

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-[15px] font-semibold text-[#101B36] mb-2.5">
          Quick Colour Presets
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => {
                onChange({
                  ...settings,
                  primaryColor: preset.primaryColor,
                  secondaryColor: preset.secondaryColor,
                  accentColor: preset.accentColor,
                  backgroundColor: preset.backgroundColor,
                  textColor: preset.textColor,
                });
                onNotify(`Applied "${preset.name}" colour preset. Click Save Changes to persist.`);
              }}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] border border-[#101B36]/12 bg-white hover:border-[#315EF6] transition-colors cursor-pointer text-left"
            >
              <span className="text-[12.5px] font-semibold text-[#101B36]">{preset.name}</span>
              <span className="flex items-center gap-1">
                <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: preset.backgroundColor }} />
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: preset.secondaryColor }} />
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: preset.accentColor }} />
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
            Brand Name
          </label>
          <input
            type="text"
            value={settings.brandName}
            onChange={(e) => update('brandName', e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-[9px] border border-[#101B36]/14 text-[13.5px] bg-white focus:outline-none focus:border-[#315EF6]"
          />
        </div>
        <div>
          <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
            Tagline
          </label>
          <input
            type="text"
            value={settings.tagline}
            onChange={(e) => update('tagline', e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-[9px] border border-[#101B36]/14 text-[13.5px] bg-white focus:outline-none focus:border-[#315EF6]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <ImageUploader
          label="Website Logo"
          value={settings.logoUrl}
          onChange={(url) => update('logoUrl', url)}
          onNotify={onNotify}
          authToken={authToken}
        />
        <ImageUploader
          label="Favicon"
          value={settings.faviconUrl}
          onChange={(url) => update('faviconUrl', url)}
          onNotify={onNotify}
          authToken={authToken}
        />
      </div>

      <div className="pt-4 border-t border-[#101B36]/10">
        <h3 className="font-heading text-[15px] font-semibold text-[#101B36] mb-3">
          Brand Colours
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {(
            [
              ['primaryColor', 'Primary Navy'],
              ['secondaryColor', 'Royal Accent'],
              ['accentColor', 'Gold Accent'],
              ['backgroundColor', 'Background'],
              ['textColor', 'Body Text'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block space-y-1.5">
              <span className="text-[12px] font-medium text-[#17233D]/75">{label}</span>
              <div className="flex items-center gap-2 p-2 rounded-[9px] border border-[#101B36]/12 bg-white">
                <input
                  type="color"
                  value={settings[key]}
                  onChange={(e) => update(key, e.target.value)}
                  className="w-8 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="font-mono-tabular text-[12px] text-[#17233D]">
                  {settings[key]}
                </span>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-[#101B36]/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
            Heading Font
          </label>
          <select
            value={settings.headingFont}
            onChange={(e) => update('headingFont', e.target.value as SiteSettings['headingFont'])}
            className="w-full px-3.5 py-2.5 rounded-[9px] border border-[#101B36]/14 text-[13.5px] bg-white"
          >
            <option value="Outfit">Outfit</option>
            <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
            <option value="DM Sans">DM Sans</option>
          </select>
        </div>

        <div>
          <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
            Body Font
          </label>
          <select
            value={settings.bodyFont}
            onChange={(e) => update('bodyFont', e.target.value as SiteSettings['bodyFont'])}
            className="w-full px-3.5 py-2.5 rounded-[9px] border border-[#101B36]/14 text-[13.5px] bg-white"
          >
            <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
            <option value="DM Sans">DM Sans</option>
            <option value="Manrope">Manrope</option>
          </select>
        </div>

        <div>
          <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
            Button Style
          </label>
          <select
            value={settings.buttonStyle}
            onChange={(e) => update('buttonStyle', e.target.value as SiteSettings['buttonStyle'])}
            className="w-full px-3.5 py-2.5 rounded-[9px] border border-[#101B36]/14 text-[13.5px] bg-white"
          >
            <option value="rounded">Rounded</option>
            <option value="sharp">Architectural</option>
            <option value="pill">Pill</option>
          </select>
        </div>

        <div>
          <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
            Card Radius: <span className="font-mono-tabular">{settings.borderRadius}px</span>
          </label>
          <input
            type="range"
            min={6}
            max={28}
            value={settings.borderRadius}
            onChange={(e) => update('borderRadius', Number(e.target.value))}
            className="w-full accent-[#315EF6] mt-2"
          />
        </div>
      </div>
    </div>
  );
}
