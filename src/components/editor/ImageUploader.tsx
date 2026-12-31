import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';

interface ImageUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onNotify?: (msg: string, isError?: boolean) => void;
  allowClear?: boolean;
  authToken?: string;
}

export function ImageUploader({
  label,
  value,
  onChange,
  onNotify,
  allowClear = true,
  authToken,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      const msg = 'Please select a JPG, JPEG, PNG, or WEBP image.';
      setError(msg);
      onNotify?.(msg, true);
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      const msg = 'Image must be 6 MB or smaller.';
      setError(msg);
      onNotify?.(msg, true);
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const headers: Record<string, string> = {};
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/upload', { method: 'POST', headers, body: formData });
      const json = await res.json();
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Upload failed.');
      }
      onChange(json.url);
      onNotify?.('Image uploaded successfully.');
    } catch (err: any) {
      const msg = err?.message || 'Unable to upload image.';
      setError(msg);
      onNotify?.(msg, true);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-[12.5px] font-semibold text-[#101B36]">{label}</label>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-28 h-20 rounded-[10px] border border-[#101B36]/12 bg-[#F6F8FC] overflow-hidden flex items-center justify-center shrink-0">
          {value ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-6 h-6 text-[#17233D]/30" />
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Image URL or upload below"
            className="w-full px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px] bg-white focus:outline-none focus:border-[#315EF6]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#EAF2FF] text-[#315EF6] text-[12.5px] font-semibold hover:bg-[#DCE9FF] disabled:opacity-60 cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
            </button>

            {allowClear && value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] text-[12.5px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
          {error && <p className="text-[12px] text-rose-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
