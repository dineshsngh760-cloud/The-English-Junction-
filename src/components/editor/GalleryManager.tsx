import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { GalleryImage } from '../../types/site';
import { reorderItems } from '../../utils/siteLogic';
import { ImageUploader } from './ImageUploader';

const GALLERY_CATS: Array<GalleryImage['category']> = [
  'Institute',
  'Classroom',
  'Sessions',
  'Events',
  'Activities',
];

export function GalleryManager({
  images,
  onChange,
  onNotify,
  authToken,
}: {
  images: GalleryImage[];
  onChange: (next: GalleryImage[]) => void;
  onNotify: (msg: string, isError?: boolean) => void;
  authToken?: string;
}) {
  const update = (id: string, patch: Partial<GalleryImage>) => {
    onChange(images.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  };

  const addImage = () => {
    onChange([
      {
        id: `gal-${Date.now()}`,
        imageUrl: '',
        altText: 'Institute photograph',
        caption: 'New gallery photograph',
        category: 'Institute',
        focalPoint: 'center',
        published: true,
      },
      ...images,
    ]);
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={addImage}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#315EF6] text-white text-[13.5px] font-semibold hover:bg-[#244CD1] cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Gallery Image</span>
      </button>

      <div className="space-y-4">
        {images.map((img, idx) => (
          <div
            key={img.id}
            className="bg-white border border-[#101B36]/10 rounded-[12px] p-4 space-y-3"
          >
            <ImageUploader
              label={`Photo ${idx + 1}`}
              value={img.imageUrl}
              onChange={(url) => update(img.id, { imageUrl: url })}
              onNotify={onNotify}
              authToken={authToken}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={img.caption}
                onChange={(e) => update(img.id, { caption: e.target.value })}
                placeholder="Caption"
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px]"
              />
              <input
                type="text"
                value={img.altText}
                onChange={(e) => update(img.id, { altText: e.target.value })}
                placeholder="Alt text (accessibility)"
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px]"
              />
              <select
                value={img.category}
                onChange={(e) => update(img.id, { category: e.target.value as GalleryImage['category'] })}
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px]"
              >
                {GALLERY_CATS.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={img.focalPoint}
                onChange={(e) => update(img.id, { focalPoint: e.target.value as GalleryImage['focalPoint'] })}
                className="px-2.5 py-1 rounded-[7px] border border-[#101B36]/12 text-[12px]"
              >
                <option value="center">Focus: Center</option>
                <option value="top">Focus: Top</option>
                <option value="bottom">Focus: Bottom</option>
                <option value="left">Focus: Left</option>
                <option value="right">Focus: Right</option>
              </select>

              <button
                type="button"
                disabled={idx === 0}
                onClick={() => onChange(reorderItems(images, idx, idx - 1))}
                className="p-1.5 rounded border border-[#101B36]/12 hover:bg-[#F6F8FC] disabled:opacity-30 cursor-pointer"
                title="Move up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === images.length - 1}
                onClick={() => onChange(reorderItems(images, idx, idx + 1))}
                className="p-1.5 rounded border border-[#101B36]/12 hover:bg-[#F6F8FC] disabled:opacity-30 cursor-pointer"
                title="Move down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>

              <label className="inline-flex items-center gap-1.5 text-[12px] text-[#17233D]/75 ml-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={img.published}
                  onChange={(e) => update(img.id, { published: e.target.checked })}
                  className="accent-[#315EF6]"
                />
                Published
              </label>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Delete this gallery photograph?')) {
                    onChange(images.filter((i) => i.id !== img.id));
                  }
                }}
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded text-[12px] text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
