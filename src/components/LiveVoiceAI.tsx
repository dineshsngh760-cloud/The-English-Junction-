import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Sparkles,
  Send,
  Volume2,
  GraduationCap,
  Briefcase,
  HelpCircle,
  MessageSquare,
  SkipForward,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ArrowRight,
  Trash2,
  Radio,
  Hand,
} from 'lucide-react';
import {
  LivePcmPlayer,
  MicCaptureHandle,
  base64ToBytes,
  computeRms,
  startMicCapture,
} from '../utils/pcmAudio';

type LivePersonaMode = 'tutor' | 'interviewer' | 'quiz' | 'partner';
type TalkMode = 'push' | 'live';
type LiveState = 'idle' | 'connecting' | 'recording' | 'thinking' | 'listening' | 'speaking' | 'error';

interface TranscriptTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  time: string;
}

interface SessionReport {
  overallFeedback: string;
  fluencyNote: string;
  strengths: string[];
  corrections: Array<{ said: string; better: string; why: string }>;
  vocabularyUpgrades: string[];
  recommendedCourse: string;
}

interface VoiceOption {
  id: string;
  label: string;
  style: string;
}

interface LiveVoiceAIProps {
  onEnquireCourse: (courseTitle: string) => void;
  onStartQuiz?: (topic: string) => void;
}

const PERSONAS: Array<{
  id: LivePersonaMode;
  label: string;
  tagline: string;
  icon: React.FC<{ className?: string }>;
  defaultTopic: string;
  topics: string[];
}> = [
  {
    id: 'tutor',
    label: 'Live Tutor',
    tagline: 'Answers doubts aloud & teaches step by step',
    icon: GraduationCap,
    defaultTopic: 'Tenses & Natural Speaking',
    topics: ['Tenses & Natural Speaking', 'Daily English Q&A', 'Common Mistakes Fix', 'Pronunciation & Flow'],
  },
  {
    id: 'interviewer',
    label: 'Mock Interviewer',
    tagline: 'Conducts live HR & placement Q&A',
    icon: Briefcase,
    defaultTopic: 'HR & Campus Placement',
    topics: ['HR & Campus Placement', 'Software / IT Role', 'MBA & Admission Panel', 'Customer Service Role'],
  },
  {
    id: 'quiz',
    label: 'Live Quiz Master',
    tagline: 'Asks questions & scores answers aloud',
    icon: HelpCircle,
    defaultTopic: 'Grammar & Vocabulary Rapid Fire',
    topics: ['Grammar & Vocabulary Rapid Fire', 'Idioms & Phrases', 'Confusing Words Quiz', 'IELTS Speaking Prompts'],
  },
  {
    id: 'partner',
    label: 'Conversation Partner',
    tagline: 'Free-flowing everyday speaking practice',
    icon: MessageSquare,
    defaultTopic: 'College, Career & Daily Life',
    topics: ['College, Career & Daily Life', 'Travel & Storytelling', 'Office Meetings & Teamwork', 'Hobbies & Opinions'],
  },
];

const DEFAULT_VOICES: VoiceOption[] = [
  { id: 'Zephyr', label: 'Zephyr', style: 'Warm & clear' },
  { id: 'Puck', label: 'Puck', style: 'Upbeat & friendly' },
  { id: 'Kore', label: 'Kore', style: 'Calm & articulate' },
  { id: 'Aoede', label: 'Aoede', style: 'Expressive & bright' },
  { id: 'Charon', label: 'Charon', style: 'Deep & steady' },
  { id: 'Fenrir', label: 'Fenrir', style: 'Confident & energetic' },
];

function pickRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported?.(c)) return c;
  }
  return '';
}

function formatMicError(micErr: any): string {
  const name = micErr?.name || '';
  const msg = String(micErr?.message || '');
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || /denied|permission/i.test(msg)) {
    return 'Microphone permission is blocked. Click the lock/mic icon in your browser bar (or open this app in a new tab), allow Microphone, then hold the button again.';
  }
  if (name === 'NotFoundError' || /not found|no device/i.test(msg)) {
    return 'No microphone detected on this device. Connect a mic or type your replies below.';
  }
  return msg
    ? `${msg} You can still listen and type your replies below.`
    : 'Could not open your microphone. You can still listen and type your replies below.';
}

export const LiveVoiceAI: React.FC<LiveVoiceAIProps> = ({ onEnquireCourse, onStartQuiz }) => {
  const [talkMode, setTalkMode] = useState<TalkMode>('push');
  const [mode, setMode] = useState<LivePersonaMode>('tutor');
  const [topic, setTopic] = useState<string>(PERSONAS[0].defaultTopic);
  const [voices, setVoices] = useState<VoiceOption[]>(DEFAULT_VOICES);
  const [voice, setVoice] = useState<string>('Zephyr');
  const [liveState, setLiveState] = useState<LiveState>('idle');
  const [muted, setMuted] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [report, setReport] = useState<SessionReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [hintText, setHintText] = useState<string | null>(null);

  // Refs for Push-to-Talk recording & persistent playback
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const currentBlobUrlRef = useRef<string | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordStartedAtRef = useRef<number>(0);
  const isHoldingRef = useRef<boolean>(false);
  const analyserRafRef = useRef<number | null>(null);
  const analyserCtxRef = useRef<AudioContext | null>(null);
  const abortCtrlRef = useRef<AbortController | null>(null);

  // Refs for Hands-Free Live WS mode
  const wsRef = useRef<WebSocket | null>(null);
  const playerRef = useRef<LivePcmPlayer | null>(null);
  const micRef = useRef<MicCaptureHandle | null>(null);
  const mutedRef = useRef(false);
  const aiSpeakingRef = useRef(false);
  const liveActiveRef = useRef(false);

  const transcriptRef = useRef<TranscriptTurn[]>([]);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const activePersona = PERSONAS.find((p) => p.id === mode) || PERSONAS[0];
  const isWsConnected = talkMode === 'live' && (liveState === 'listening' || liveState === 'speaking');

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    transcriptRef.current = transcript;
    if (transcript.length > 0) {
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [transcript]);

  useEffect(() => {
    fetch('/api/ai/voices')
      .then((r) => {
        if (!r.ok || !(r.headers.get('content-type') || '').includes('application/json')) {
          return null;
        }
        return r.json();
      })
      .then((json) => {
        if (Array.isArray(json?.voices) && json.voices.length > 0) {
          setVoices(json.voices);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const shouldTick = liveState === 'recording' || (talkMode === 'live' && isWsConnected);
    if (shouldTick) {
      if (liveState === 'recording') setTimerSeconds(0);
      timerRef.current = window.setInterval(() => {
        setTimerSeconds((s) => s + 1);
      }, 1000);
    } else if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [liveState, talkMode, isWsConnected]);

  const stopAnalyser = useCallback(() => {
    if (analyserRafRef.current) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = null;
    }
    if (analyserCtxRef.current) {
      analyserCtxRef.current.close().catch(() => {});
      analyserCtxRef.current = null;
    }
  }, []);

  const stopPttAudioPlayback = useCallback(() => {
    if (audioElRef.current) {
      try {
        audioElRef.current.pause();
        audioElRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    aiSpeakingRef.current = false;
  }, []);

  const releaseRecorderStream = useCallback(() => {
    stopAnalyser();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    recorderRef.current = null;
  }, [stopAnalyser]);

  const cleanupWsSession = useCallback((resetState = true) => {
    liveActiveRef.current = false;
    aiSpeakingRef.current = false;
    if (micRef.current) {
      micRef.current.stop();
      micRef.current = null;
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.close();
      playerRef.current = null;
    }
    setAudioLevel(0);
    if (resetState) setLiveState('idle');
  }, []);

  useEffect(() => {
    return () => {
      abortCtrlRef.current?.abort();
      releaseRecorderStream();
      stopPttAudioPlayback();
      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
        currentBlobUrlRef.current = null;
      }
      cleanupWsSession(false);
    };
  }, [cleanupWsSession, releaseRecorderStream, stopPttAudioPlayback]);

  const appendTurn = useCallback((role: 'user' | 'assistant', text: string) => {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setTranscript((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, role, text: clean, time: nowTime },
    ]);
  }, []);

  const appendWsTranscriptChunk = useCallback((role: 'user' | 'assistant', chunkText: string) => {
    if (!chunkText || !chunkText.trim()) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role && last.text.length < 700) {
        const joined = `${last.text}${chunkText.startsWith(' ') || /^[,.;!?']/.test(chunkText) ? chunkText : ` ${chunkText.trim()}`}`
          .replace(/\s+/g, ' ')
          .replace(/\s+([,.;!?])/g, '$1')
          .trim();
        return [...prev.slice(0, -1), { ...last, text: joined }];
      }
      return [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, role, text: chunkText.replace(/\s+/g, ' ').trim(), time: nowTime },
      ];
    });
  }, []);

  const unlockAudioElement = useCallback(() => {
    if (!audioElRef.current) {
      audioElRef.current = new Audio();
      audioElRef.current.preload = 'auto';
    }
    return audioElRef.current;
  }, []);

  const playWavBase64 = useCallback(
    async (base64Audio: string, mimeType = 'audio/wav') => {
      if (!base64Audio) {
        setLiveState('idle');
        return;
      }
      const audioEl = unlockAudioElement();
      const bytes = base64ToBytes(base64Audio);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const blob = new Blob([copy], { type: mimeType });
      const url = URL.createObjectURL(blob);

      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
      }
      currentBlobUrlRef.current = url;

      stopPttAudioPlayback();
      audioEl.src = url;
      aiSpeakingRef.current = true;
      setLiveState('speaking');
      setAudioLevel(0.65);

      audioEl.onended = () => {
        aiSpeakingRef.current = false;
        setAudioLevel(0);
        setLiveState('idle');
      };
      audioEl.onerror = () => {
        aiSpeakingRef.current = false;
        setAudioLevel(0);
        setLiveState('idle');
        setError('Could not play audio on this device.');
      };

      try {
        await audioEl.play();
      } catch {
        aiSpeakingRef.current = false;
        setAudioLevel(0);
        setLiveState('idle');
        setError('Tap the Listen/Speak button once more to allow speaker playback in your browser.');
      }
    },
    [stopPttAudioPlayback, unlockAudioElement]
  );

  // ---------- PUSH-TO-TALK (HOLD TO SPEAK -> RELEASE -> AI SPEAKS) ----------

  const callLiveTurnApi = useCallback(
    async (formData: FormData) => {
      abortCtrlRef.current?.abort();
      const controller = new AbortController();
      abortCtrlRef.current = controller;

      setError(null);
      setHintText(null);
      setLiveState('thinking');
      setAudioLevel(0.25);

      formData.append('mode', mode);
      formData.append('voice', voice);
      formData.append('topic', topic);
      formData.append(
        'history',
        JSON.stringify(transcriptRef.current.slice(-10).map((t) => ({ role: t.role, text: t.text })))
      );

      try {
        const res = await fetch('/api/ai/live-turn', {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) {
          throw new Error('Live Voice A.I. needs the backend server and is unavailable on static hosting (like GitHub Pages).');
        }
        const json = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok) {
          throw new Error(json.error || 'Voice assistant could not respond right now.');
        }
        if (json.userTranscript) {
          appendTurn('user', json.userTranscript);
        }
        if (json.reply) {
          appendTurn('assistant', json.reply);
        }
        if (json.audio) {
          await playWavBase64(json.audio, json.mimeType || 'audio/wav');
        } else {
          setLiveState('idle');
          setAudioLevel(0);
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setError(err?.message || 'Could not process voice message right now.');
        setLiveState('error');
        setAudioLevel(0);
      } finally {
        if (abortCtrlRef.current === controller) {
          abortCtrlRef.current = null;
        }
      }
    },
    [appendTurn, mode, playWavBase64, topic, voice]
  );

  const startHoldToSpeak = useCallback(async () => {
    if (isHoldingRef.current || talkMode !== 'push') return;
    isHoldingRef.current = true;

    setError(null);
    setMicError(null);
    setHintText(null);
    unlockAudioElement();
    stopPttAudioPlayback();
    abortCtrlRef.current?.abort();

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      isHoldingRef.current = false;
      setMicError('Voice recording is not supported in this browser. Type your message below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      // User already released while permission dialog was open
      if (!isHoldingRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        setHintText('Microphone enabled! Now press & hold to speak, then release.');
        return;
      }

      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];
      const chosenMime = pickRecorderMime();
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const elapsedMs = Date.now() - recordStartedAtRef.current;
        const mime = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: mime });
        recordedChunksRef.current = [];
        releaseRecorderStream();

        if (elapsedMs < 320 || blob.size < 400) {
          setAudioLevel(0);
          setLiveState('idle');
          setHintText('Hold the button while speaking, then release when you finish.');
          return;
        }

        const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : 'webm';
        const fd = new FormData();
        fd.append('audio', blob, `voice.${ext}`);
        fd.append('action', 'turn');
        callLiveTurnApi(fd);
      };

      recorderRef.current = recorder;
      recordStartedAtRef.current = Date.now();
      recorder.start();
      setLiveState('recording');

      // Live volume meter
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        analyserCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Float32Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!isHoldingRef.current) return;
          analyser.getFloatTimeDomainData(buf);
          setAudioLevel(computeRms(buf));
          analyserRafRef.current = requestAnimationFrame(tick);
        };
        analyserRafRef.current = requestAnimationFrame(tick);
      } catch {
        setAudioLevel(0.45);
      }
    } catch (micErr: any) {
      isHoldingRef.current = false;
      releaseRecorderStream();
      setLiveState('idle');
      setMicError(formatMicError(micErr));
    }
  }, [callLiveTurnApi, releaseRecorderStream, stopPttAudioPlayback, talkMode, unlockAudioElement]);

  const stopHoldToSpeak = useCallback(() => {
    if (!isHoldingRef.current) return;
    isHoldingRef.current = false;
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        releaseRecorderStream();
        setLiveState('idle');
      }
    } else {
      releaseRecorderStream();
      setLiveState('idle');
    }
  }, [releaseRecorderStream]);

  // Keyboard Spacebar Hold-to-Speak support
  useEffect(() => {
    if (talkMode !== 'push') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      startHoldToSpeak();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      if (isHoldingRef.current) {
        e.preventDefault();
        stopHoldToSpeak();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startHoldToSpeak, stopHoldToSpeak, talkMode]);

  const triggerPttAction = (action: 'greet' | 'next_question') => {
    unlockAudioElement();
    stopPttAudioPlayback();
    setReport(null);
    const fd = new FormData();
    fd.append('action', action);
    callLiveTurnApi(fd);
  };

  // ---------- HANDS-FREE LIVE (GEMINI LIVE WEBSOCKET) ----------

  const attachWsMicrophone = async (ws: WebSocket) => {
    if (micRef.current) {
      micRef.current.stop();
      micRef.current = null;
    }
    setMicError(null);
    try {
      const mic = await startMicCapture({
        isMutedRef: mutedRef,
        onLevel: (lvl) => {
          if (liveActiveRef.current && !aiSpeakingRef.current) {
            setAudioLevel((prev) => Math.max(lvl, prev * 0.72));
          }
        },
        onChunk: (base64Pcm16k) => {
          // Half-duplex echo guard: pause mic stream while AI speaks so speakers don't interrupt
          if (
            ws.readyState === WebSocket.OPEN &&
            liveActiveRef.current &&
            !aiSpeakingRef.current &&
            !mutedRef.current
          ) {
            ws.send(JSON.stringify({ type: 'audio', data: base64Pcm16k }));
          }
        },
      });
      micRef.current = mic;
      setMicError(null);
    } catch (micErr: any) {
      setMicError(formatMicError(micErr));
    }
  };

  const startLiveWsCall = async () => {
    setError(null);
    setMicError(null);
    setHintText(null);
    setReport(null);
    setTranscript([]);
    setTimerSeconds(0);
    setMuted(false);
    mutedRef.current = false;
    setLiveState('connecting');
    liveActiveRef.current = true;

    const player = new LivePcmPlayer({
      onLevel: (lvl) => setAudioLevel(lvl),
      onSpeakingChange: (speaking) => {
        aiSpeakingRef.current = speaking;
        if (!liveActiveRef.current) return;
        setLiveState(speaking ? 'speaking' : 'listening');
      },
    });
    playerRef.current = player;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-ws`);
    wsRef.current = ws;

    // Request mic inside the direct click gesture
    const micPromise = attachWsMicrophone(ws);

    ws.onopen = async () => {
      if (!liveActiveRef.current) return;
      ws.send(JSON.stringify({ type: 'start', mode, voice, topic }));
      await micPromise;
    };

    ws.onmessage = (event) => {
      let msg: any;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === 'audio' && msg.data) {
        const rateMatch = typeof msg.mimeType === 'string' ? msg.mimeType.match(/rate=(\d+)/) : null;
        player.enqueue(msg.data, rateMatch ? Number(rateMatch[1]) : 24000);
        return;
      }
      if (msg.type === 'transcript' && msg.text) {
        appendWsTranscriptChunk(msg.role === 'user' ? 'user' : 'assistant', msg.text);
        return;
      }
      if (msg.type === 'interrupted') {
        player.interrupt();
        aiSpeakingRef.current = false;
        if (liveActiveRef.current) setLiveState('listening');
        return;
      }
      if (msg.type === 'status') {
        if (msg.state === 'listening' || msg.state === 'connected') {
          if (liveActiveRef.current && !aiSpeakingRef.current) setLiveState('listening');
        } else if (msg.state === 'closed') {
          cleanupWsSession(true);
        }
        return;
      }
      if (msg.type === 'error') {
        setError(msg.message || 'Live Voice A.I. encountered a connection issue.');
        cleanupWsSession(false);
        setLiveState('error');
      }
    };

    ws.onerror = () => {
      if (!liveActiveRef.current) return;
      setError('Could not connect to Hands-Free Live server. Switch to Hold to Speak for best reliability.');
      cleanupWsSession(false);
      setLiveState('error');
    };

    ws.onclose = () => {
      if (liveActiveRef.current) cleanupWsSession(true);
    };
  };

  const endTurnWs = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'end_turn' }));
    }
  };

  const askNextQuestion = () => {
    if (talkMode === 'push') {
      triggerPttAction('next_question');
      return;
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      playerRef.current?.interrupt();
      wsRef.current.send(JSON.stringify({ type: 'next_question' }));
    }
  };

  const generateReport = async (turnsToAnalyze: TranscriptTurn[]) => {
    const meaningful = turnsToAnalyze.filter((t) => t.text.trim().length > 0);
    if (meaningful.length < 2) return;
    setReportLoading(true);
    try {
      const res = await fetch('/api/ai/live-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          topic,
          transcript: meaningful.map((t) => ({ role: t.role, text: t.text })),
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return;
      const json = await res.json();
      if (res.ok && json.report) setReport(json.report);
    } catch {
      // non-blocking
    } finally {
      setReportLoading(false);
    }
  };

  const endSessionAndFeedback = () => {
    const snapshot = transcriptRef.current.slice();
    stopPttAudioPlayback();
    releaseRecorderStream();
    abortCtrlRef.current?.abort();
    cleanupWsSession(true);
    if (snapshot.some((t) => t.role === 'user')) {
      generateReport(snapshot);
    } else {
      setHintText('Speak or type at least one reply first to generate your feedback report.');
    }
  };

  const sendTypedMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = typedInput.trim();
    if (!text) return;
    setTypedInput('');

    if (talkMode === 'push') {
      unlockAudioElement();
      stopPttAudioPlayback();
      const fd = new FormData();
      fd.append('action', 'turn');
      fd.append('text', text);
      callLiveTurnApi(fd);
      return;
    }

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      playerRef.current?.interrupt();
      wsRef.current.send(JSON.stringify({ type: 'text', text }));
      appendTurn('user', text);
    }
  };

  const switchTalkMode = (next: TalkMode) => {
    if (next === talkMode) return;
    stopHoldToSpeak();
    stopPttAudioPlayback();
    abortCtrlRef.current?.abort();
    cleanupWsSession(true);
    setMicError(null);
    setError(null);
    setHintText(null);
    setTalkMode(next);
  };

  const handlePersonaChange = (nextMode: LivePersonaMode) => {
    stopHoldToSpeak();
    stopPttAudioPlayback();
    cleanupWsSession(true);
    setMode(nextMode);
    const found = PERSONAS.find((p) => p.id === nextMode);
    if (found) setTopic(found.defaultTopic);
    setReport(null);
    setError(null);
    setHintText(null);
  };

  const formatDuration = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const orbActive =
    liveState === 'recording' || liveState === 'speaking' || liveState === 'listening';
  const orbScale = orbActive ? 1 + audioLevel * 0.22 : 1;
  const barHeights = [0.45, 0.72, 1, 0.85, 0.6, 0.92, 0.55].map((w) =>
    orbActive ? Math.max(12, Math.min(40, Math.round((14 + audioLevel * 42) * w))) : 10
  );

  return (
    <div className="rounded-3xl bg-[#0D1526]/92 border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.55)] overflow-hidden backdrop-blur-xl">
      {/* Persona Switcher Bar */}
      <div className="p-3 sm:p-3.5 bg-[#09101E] border-b border-white/[0.08]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {PERSONAS.map((p) => {
            const Icon = p.icon;
            const active = mode === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePersonaChange(p.id)}
                className={`text-left rounded-2xl px-3.5 py-2.5 border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-[#4B7BFF]/22 to-[#15223B] border-[#4B7BFF]/55 text-white shadow-[0_8px_24px_rgba(75,123,255,0.2)]'
                    : 'bg-transparent border-transparent hover:bg-white/[0.04] text-[#9FB0CC] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F5B951]' : 'text-[#6E96FF]'}`} />
                  <span className="text-xs font-bold tracking-tight">{p.label}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#7D91B5] line-clamp-1">{p.tagline}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-12">
        {/* Left: Voice Stage */}
        <div className="lg:col-span-6 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col items-center justify-between bg-[radial-gradient(circle_at_50%_40%,rgba(75,123,255,0.14),transparent_65%)]">
          {/* Top Controls: Talk Mode + Voice + Topic */}
          <div className="w-full space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Hold to Speak vs Hands-Free Live switcher */}
              <div className="inline-flex rounded-xl bg-[#070B14] p-1 border border-white/10">
                <button
                  type="button"
                  onClick={() => switchTalkMode('push')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    talkMode === 'push'
                      ? 'bg-[#4B7BFF] text-white'
                      : 'text-[#9FB0CC] hover:text-white'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                  Hold to Speak
                </button>
                <button
                  type="button"
                  onClick={() => switchTalkMode('live')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    talkMode === 'live'
                      ? 'bg-[#F5B951] text-[#070B14]'
                      : 'text-[#9FB0CC] hover:text-white'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  Hands-Free
                </button>
              </div>

              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#9FB0CC]">
                <Volume2 className="w-3.5 h-3.5 text-[#F5B951]" />
                <select
                  value={voice}
                  disabled={isWsConnected || liveState === 'connecting'}
                  onChange={(e) => setVoice(e.target.value)}
                  className="rounded-lg bg-[#070B14] border border-white/12 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#4B7BFF] disabled:opacity-60"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} ({v.style})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activePersona.topics.map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={isWsConnected || liveState === 'connecting'}
                  onClick={() => setTopic(t)}
                  className={`rounded-xl px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-60 ${
                    topic === t
                      ? 'bg-[#4B7BFF]/20 border-[#4B7BFF]/55 text-white'
                      : 'bg-[#070B14]/80 border-white/10 text-[#9FB0CC] hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Center Orb + Live Status */}
          <div className="my-5 flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center w-36 h-36">
              <motion.div
                animate={{
                  scale: orbActive ? [1, 1.15, 1] : 1,
                  opacity: orbActive ? [0.28, 0.58, 0.28] : 0.14,
                }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className={`absolute inset-0 rounded-full blur-2xl ${
                  liveState === 'recording'
                    ? 'bg-emerald-400'
                    : liveState === 'speaking'
                      ? 'bg-[#F5B951]'
                      : 'bg-[#4B7BFF]'
                }`}
              />
              <motion.div
                animate={{ scale: orbScale }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className={`relative w-28 h-28 rounded-full border flex flex-col items-center justify-center shadow-[0_0_50px_rgba(75,123,255,0.28)] ${
                  liveState === 'recording'
                    ? 'bg-gradient-to-br from-emerald-500/35 via-[#112B2B] to-[#0A1120] border-emerald-400/70'
                    : liveState === 'speaking'
                      ? 'bg-gradient-to-br from-[#F5B951]/35 via-[#182542] to-[#0A1120] border-[#F5B951]/65'
                      : liveState === 'listening'
                        ? 'bg-gradient-to-br from-[#4B7BFF]/35 via-[#152440] to-[#0A1120] border-[#6E96FF]/65'
                        : 'bg-gradient-to-br from-[#16233D] to-[#09101E] border-white/15'
                }`}
              >
                {liveState === 'connecting' || liveState === 'thinking' ? (
                  <Loader2 className="w-8 h-8 text-[#F5B951] animate-spin" />
                ) : (
                  <div className="flex items-end gap-1.5 h-10" aria-hidden="true">
                    {barHeights.map((h, i) => (
                      <motion.span
                        key={i}
                        animate={{ height: h }}
                        transition={{ duration: 0.1 }}
                        className={`w-1.5 rounded-full ${
                          liveState === 'recording'
                            ? 'bg-gradient-to-t from-emerald-400 to-emerald-200'
                            : liveState === 'speaking'
                              ? 'bg-gradient-to-t from-[#F5B951] to-[#FFE3A6]'
                              : liveState === 'listening'
                                ? 'bg-gradient-to-t from-[#4B7BFF] to-[#90B4FF]'
                                : 'bg-white/35'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            </div>

            <div className="mt-2 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9FB0CC]">
              <span
                className={`w-2 h-2 rounded-full ${
                  liveState === 'recording'
                    ? 'bg-emerald-400 animate-pulse'
                    : liveState === 'speaking'
                      ? 'bg-[#F5B951] animate-pulse'
                      : liveState === 'thinking' || liveState === 'connecting'
                        ? 'bg-[#6E96FF] animate-pulse'
                        : liveState === 'error'
                          ? 'bg-rose-400'
                          : 'bg-white/30'
                }`}
              />
              {liveState === 'idle' && (talkMode === 'push' ? 'Ready — Press & Hold to Talk' : 'Ready for Hands-Free Live')}
              {liveState === 'recording' && `Recording · ${formatDuration(timerSeconds)} — Release to Send`}
              {liveState === 'thinking' && 'Listening & Preparing Reply...'}
              {liveState === 'connecting' && 'Connecting live voice...'}
              {liveState === 'listening' && `Listening · ${formatDuration(timerSeconds)}`}
              {liveState === 'speaking' && `${activePersona.label} is Speaking...`}
              {liveState === 'error' && 'Try Again'}
            </div>

            {hintText && (
              <p className="mt-1.5 text-[11px] text-[#FFE3A6] text-center max-w-sm">{hintText}</p>
            )}
          </div>

          {/* Error / Mic Permission Banner */}
          {(error || micError) && (
            <div className="w-full mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-rose-500/12 border border-rose-400/25 px-3.5 py-2.5 text-xs text-rose-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                <span>{micError || error}</span>
              </div>
              {micError && (
                <button
                  type="button"
                  onClick={() => {
                    setMicError(null);
                    if (talkMode === 'live') startLiveWsCall();
                    else startHoldToSpeak();
                  }}
                  className="shrink-0 rounded-lg bg-[#F5B951] hover:bg-[#F9C86E] text-[#070B14] font-bold px-3 py-1.5 text-[11px] cursor-pointer"
                >
                  Retry Mic
                </button>
              )}
            </div>
          )}

          {/* Primary Voice Controls */}
          {talkMode === 'push' ? (
            <div className="w-full space-y-3">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHoldToSpeak();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  stopHoldToSpeak();
                }}
                onPointerLeave={() => {
                  if (isHoldingRef.current) stopHoldToSpeak();
                }}
                onPointerCancel={() => {
                  if (isHoldingRef.current) stopHoldToSpeak();
                }}
                onContextMenu={(e) => e.preventDefault()}
                className={`w-full select-none touch-none rounded-2xl px-6 py-4 text-sm font-bold flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-lg ${
                  liveState === 'recording'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-[#041312] scale-[0.99] ring-4 ring-emerald-400/35'
                    : liveState === 'thinking'
                      ? 'bg-[#172440] text-[#FFE3A6] border border-[#F5B951]/40'
                      : liveState === 'speaking'
                        ? 'bg-gradient-to-r from-[#F5B951] to-[#E5A23A] text-[#070B14] shadow-[0_12px_30px_rgba(245,185,81,0.3)]'
                        : 'bg-gradient-to-r from-[#4B7BFF] to-[#3B66EB] hover:from-[#5C89FF] hover:to-[#4B7BFF] text-white shadow-[0_14px_34px_rgba(75,123,255,0.35)]'
                }`}
              >
                {liveState === 'recording' ? (
                  <>
                    <Mic className="w-5 h-5 animate-pulse" />
                    Release to Hear A.I. Reply ({formatDuration(timerSeconds)})
                  </>
                ) : liveState === 'thinking' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Preparing Spoken Reply...
                  </>
                ) : liveState === 'speaking' ? (
                  <>
                    <Mic className="w-4 h-4" />
                    Hold to Interrupt &amp; Speak
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5" />
                    Hold to Speak (or Hold Spacebar)
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={liveState === 'thinking' || liveState === 'recording'}
                  onClick={() => triggerPttAction(transcript.length === 0 ? 'greet' : 'next_question')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#111B30] hover:bg-[#172440] border border-[#F5B951]/35 px-3.5 py-2 text-xs font-semibold text-[#FFE3A6] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  {transcript.length === 0 ? 'Let A.I. Start First' : 'Next Question'}
                </button>

                {liveState === 'speaking' && (
                  <button
                    type="button"
                    onClick={() => {
                      stopPttAudioPlayback();
                      setAudioLevel(0);
                      setLiveState('idle');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#111B30] hover:bg-[#172440] border border-white/12 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Stop Audio
                  </button>
                )}

                {transcript.length > 0 && (
                  <button
                    type="button"
                    onClick={endSessionAndFeedback}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                    Get Feedback Report
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-wrap items-center justify-center gap-2.5">
              {!isWsConnected && liveState !== 'connecting' ? (
                <button
                  type="button"
                  onClick={startLiveWsCall}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#4B7BFF] to-[#3B66EB] hover:from-[#5C89FF] hover:to-[#4B7BFF] text-white font-bold px-8 py-3.5 text-sm shadow-[0_14px_34px_rgba(75,123,255,0.35)] transition-all cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                  Start Hands-Free Call
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold border cursor-pointer ${
                      muted
                        ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                        : 'bg-[#111B30] hover:bg-[#172440] border-white/12 text-white'
                    }`}
                  >
                    {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-400" />}
                    {muted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={endTurnWs}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/85 hover:bg-emerald-500 px-3.5 py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Done Speaking
                  </button>
                  <button
                    type="button"
                    onClick={askNextQuestion}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#111B30] hover:bg-[#172440] border border-[#F5B951]/35 px-3.5 py-2.5 text-xs font-semibold text-[#FFE3A6] cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    Next Q
                  </button>
                  <button
                    type="button"
                    onClick={endSessionAndFeedback}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" />
                    End
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: Live Transcript + Text Input + Feedback Report */}
        <div className="lg:col-span-6 p-5 sm:p-6 bg-[#0A1120] flex flex-col min-h-[380px]">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9FB0CC]">
              Live Q&amp;A Transcript
            </span>
            <div className="flex items-center gap-2.5">
              {onStartQuiz && (
                <button
                  type="button"
                  onClick={() => onStartQuiz(topic)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F5B951] hover:text-[#FFE3A6] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Quiz on Topic
                </button>
              )}
              {transcript.length > 0 && liveState !== 'recording' && !isWsConnected && (
                <button
                  type="button"
                  onClick={() => {
                    setTranscript([]);
                    setReport(null);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#7D91B5] hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 max-h-[320px] overflow-y-auto pr-1 space-y-3">
            {transcript.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4">
                <div className="w-11 h-11 rounded-2xl bg-[#111B30] border border-white/10 flex items-center justify-center text-[#F5B951] mb-3">
                  <Volume2 className="w-5 h-5" />
                </div>
                <h4 className="font-heading text-base font-bold text-white">
                  {talkMode === 'push' ? 'Press, Speak, Release & Listen' : 'Hands-Free Live Voice'}
                </h4>
                <p className="mt-1.5 text-xs text-[#9FB0CC] max-w-sm leading-relaxed">
                  {talkMode === 'push'
                    ? 'Hold the blue button (or Spacebar), speak naturally, and release — the A.I. transcribes your words and replies aloud instantly.'
                    : 'Click Start Hands-Free Call for a continuous Gemini Live voice session. Half-duplex echo protection prevents accidental cut-offs.'}
                </p>
              </div>
            ) : (
              transcript.map((turn) => (
                <div
                  key={turn.id}
                  className={`rounded-2xl p-3.5 text-sm leading-relaxed ${
                    turn.role === 'user'
                      ? 'ml-auto max-w-[85%] bg-[#4B7BFF]/20 border border-[#4B7BFF]/35 text-white'
                      : 'mr-auto max-w-[90%] bg-[#111B30] border border-white/10 text-[#F4F7FC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9FB0CC]">
                      {turn.role === 'user' ? 'You' : `${activePersona.label} (${voice})`}
                    </span>
                    <span className="text-[10px] text-[#6B7E9F]">{turn.time}</span>
                  </div>
                  <p>{turn.text}</p>
                </div>
              ))
            )}
            <div ref={transcriptEndRef} />
          </div>

          {/* Typed message bar (works in BOTH Hold-to-Speak and Live mode!) */}
          <form onSubmit={sendTypedMessage} className="mt-4 flex items-center gap-2">
            <input
              type="text"
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              disabled={talkMode === 'live' && !isWsConnected}
              placeholder={
                talkMode === 'push'
                  ? 'Or type a reply here — A.I. answers aloud too...'
                  : isWsConnected
                    ? 'Type a question or answer during the live call...'
                    : 'Start a live call to speak or type...'
              }
              className="flex-1 rounded-xl bg-[#070B14] border border-white/12 focus:border-[#4B7BFF] px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-[#5B6E91] outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={(talkMode === 'live' && !isWsConnected) || !typedInput.trim() || liveState === 'thinking'}
              aria-label="Send message"
              className="rounded-xl bg-[#4B7BFF] hover:bg-[#5E8BFF] disabled:opacity-45 text-white px-4 py-2.5 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Post-Call Feedback Report */}
          <AnimatePresence>
            {(reportLoading || report) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 rounded-2xl bg-[#0F182B] border border-[#F5B951]/30 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#F5B951]">
                    <CheckCircle2 className="w-4 h-4" />
                    Speaking Feedback Report
                  </span>
                  {report?.recommendedCourse && (
                    <button
                      type="button"
                      onClick={() => onEnquireCourse(report.recommendedCourse)}
                      className="text-[11px] font-semibold text-[#6E96FF] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      {report.recommendedCourse} <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {reportLoading ? (
                  <div className="flex items-center gap-2 text-xs text-[#9FB0CC] py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B951]" />
                    Preparing your personalized speaking summary...
                  </div>
                ) : (
                  report && (
                    <div className="space-y-2.5 text-xs text-[#C9D6EC]">
                      <p className="text-white leading-relaxed">{report.overallFeedback}</p>
                      {report.fluencyNote && (
                        <p className="text-[#9FB0CC]">
                          <strong className="text-[#6E96FF]">Fluency note:</strong> {report.fluencyNote}
                        </p>
                      )}
                      {report.corrections?.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="font-bold text-[#F5B951] uppercase text-[10px] tracking-[0.12em]">
                            Quick Upgrades
                          </span>
                          {report.corrections.slice(0, 3).map((c, idx) => (
                            <div key={idx} className="rounded-lg bg-[#070B14] border border-white/8 p-2.5">
                              <p className="line-through text-rose-300/85">{c.said}</p>
                              <p className="text-emerald-300 font-semibold mt-0.5">{c.better}</p>
                              <p className="text-[#9FB0CC] mt-0.5">{c.why}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      {report.vocabularyUpgrades?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {report.vocabularyUpgrades.map((v, idx) => (
                            <span
                              key={idx}
                              className="rounded-lg bg-[#4B7BFF]/15 border border-[#4B7BFF]/30 px-2 py-1 text-[11px] text-[#DCE6F8]"
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
