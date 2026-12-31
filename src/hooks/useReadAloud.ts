import { useCallback, useEffect, useRef, useState } from 'react';
import { base64ToBytes } from '../utils/pcmAudio';

export function cleanTextForSpeech(raw: string): string {
  return (raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[`*_~#>]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[•◦▪►◆→←]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

const MAX_CACHE_ENTRIES = 24;

export function useReadAloud(defaultVoice = 'Kore') {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const activeIdRef = useRef<string | null>(null);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const stopAll = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setActiveId(null);
    setLoadingId(null);
  }, []);

  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      stopAll();
      for (const url of cache.values()) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }
      cache.clear();
    };
  }, [stopAll]);

  const playBlobUrl = useCallback(
    async (id: string, url: string) => {
      const audio = new Audio(url);
      audio.preload = 'auto';
      audioRef.current = audio;
      setLoadingId(null);
      setActiveId(id);

      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setActiveId(null);
        }
      };
      audio.onerror = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setActiveId(null);
          setError('Audio playback was blocked or failed on this device.');
        }
      };

      await audio.play();
    },
    []
  );

  const fallbackBrowserSpeak = useCallback(
    (id: string, text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setLoadingId(null);
        setActiveId(null);
        setError('Read-aloud is unavailable right now. Please try again.');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => /en[-_]IN/i.test(v.lang)) ||
          voices.find((v) => /^en/i.test(v.lang));
        if (preferred) utter.voice = preferred;
        utter.lang = preferred?.lang || 'en-IN';
        utter.rate = 0.96;
        utter.onend = () => setActiveId(null);
        utter.onerror = () => {
          setActiveId(null);
          setError('Read-aloud could not start on this browser.');
        };
        setLoadingId(null);
        setActiveId(id);
        window.speechSynthesis.speak(utter);
      } catch {
        setLoadingId(null);
        setActiveId(null);
        setError('Read-aloud could not start on this browser.');
      }
    },
    []
  );

  const toggleSpeak = useCallback(
    async (id: string, rawText: string, voice = defaultVoice) => {
      setError(null);

      // If clicking the currently playing or loading item, stop it
      if (activeIdRef.current === id || loadingId === id) {
        stopAll();
        return;
      }

      const text = cleanTextForSpeech(rawText);
      if (!text) {
        setError('No readable text found for this item.');
        return;
      }

      stopAll();
      setLoadingId(id);

      const cacheKey = `${voice}::${text.slice(0, 1800)}`;
      const cachedUrl = cacheRef.current.get(cacheKey);
      if (cachedUrl) {
        try {
          await playBlobUrl(id, cachedUrl);
          return;
        } catch {
          // If cached playback failed (e.g. autoplay policy), fall through gracefully
          setError('Click Read again to allow audio playback in your browser.');
          setLoadingId(null);
          setActiveId(null);
          return;
        }
      }

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: text.slice(0, 1800), voice }),
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (!res.ok) {
          throw new Error(`TTS request failed (${res.status})`);
        }

        const json = await res.json();
        if (!json?.audio) {
          throw new Error('Empty audio payload');
        }

        const bytes = base64ToBytes(json.audio);
        const safeArray = new Uint8Array(bytes.byteLength);
        safeArray.set(bytes);
        const blob = new Blob([safeArray], { type: json.mimeType || 'audio/wav' });
        const objectUrl = URL.createObjectURL(blob);

        if (cacheRef.current.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = cacheRef.current.keys().next().value;
          if (oldestKey) {
            const oldUrl = cacheRef.current.get(oldestKey);
            if (oldUrl) URL.revokeObjectURL(oldUrl);
            cacheRef.current.delete(oldestKey);
          }
        }
        cacheRef.current.set(cacheKey, objectUrl);

        if (controller.signal.aborted) return;
        await playBlobUrl(id, objectUrl);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        // Graceful fallback to browser speechSynthesis if server TTS is unreachable
        fallbackBrowserSpeak(id, text);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [defaultVoice, fallbackBrowserSpeak, loadingId, playBlobUrl, stopAll]
  );

  return {
    activeId,
    loadingId,
    error,
    clearError: () => setError(null),
    toggleSpeak,
    stopAll,
  };
}
