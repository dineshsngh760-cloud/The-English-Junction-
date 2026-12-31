// Pure PCM audio encoding, decoding, resampling, and Web Audio helpers
// for Gemini Live API (16 kHz Int16 LE input, 24 kHz Int16 LE output).

export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 3.2);
}

export function downsampleFloat32(
  buffer: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number
): Float32Array {
  if (targetSampleRate >= inputSampleRate || buffer.length === 0) {
    return buffer;
  }
  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export function float32ToInt16Bytes(samples: Float32Array): Uint8Array {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Uint8Array(buffer);
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(base64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function float32ToInt16PcmBase64(samples: Float32Array): string {
  return bytesToBase64(float32ToInt16Bytes(samples));
}

export function base64ToFloat32Pcm(base64: string): Float32Array {
  const bytes = base64ToBytes(base64);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return float32;
}

// Gapless 24 kHz PCM playback scheduler with instant barge-in interruption
export class LivePcmPlayer {
  private ctx: AudioContext | null = null;
  private nextStartTime = 0;
  private activeSources: Set<AudioBufferSourceNode> = new Set();
  private onLevel?: (level: number) => void;
  private onSpeakingChange?: (speaking: boolean) => void;
  private speaking = false;
  private levelTimer: number | null = null;

  constructor(opts?: {
    onLevel?: (level: number) => void;
    onSpeakingChange?: (speaking: boolean) => void;
  }) {
    this.onLevel = opts?.onLevel;
    this.onSpeakingChange = opts?.onSpeakingChange;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx({ sampleRate: 24000 });
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  enqueue(base64Pcm: string, sampleRate = 24000) {
    const samples = base64ToFloat32Pcm(base64Pcm);
    if (samples.length === 0) return;

    const ctx = this.ensureContext();
    const audioBuffer = ctx.createBuffer(1, samples.length, sampleRate);
    audioBuffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    if (this.nextStartTime < now + 0.02) {
      this.nextStartTime = now + 0.03;
    }

    const startTime = this.nextStartTime;
    this.nextStartTime += audioBuffer.duration;
    this.activeSources.add(source);

    if (!this.speaking) {
      this.speaking = true;
      this.onSpeakingChange?.(true);
    }

    const rms = computeRms(samples);
    this.onLevel?.(rms);
    if (this.levelTimer) window.clearTimeout(this.levelTimer);
    this.levelTimer = window.setTimeout(() => {
      if (this.activeSources.size === 0) {
        this.onLevel?.(0);
      }
    }, Math.max(80, Math.round(audioBuffer.duration * 1000) + 40));

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0) {
        this.speaking = false;
        this.onSpeakingChange?.(false);
        this.onLevel?.(0);
      }
    };

    source.start(startTime);
  }

  interrupt() {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    this.activeSources.clear();
    if (this.ctx) {
      this.nextStartTime = this.ctx.currentTime;
    } else {
      this.nextStartTime = 0;
    }
    if (this.levelTimer) {
      window.clearTimeout(this.levelTimer);
      this.levelTimer = null;
    }
    if (this.speaking) {
      this.speaking = false;
      this.onSpeakingChange?.(false);
    }
    this.onLevel?.(0);
  }

  close() {
    this.interrupt();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export interface MicCaptureHandle {
  stop: () => void;
}

export async function startMicCapture(opts: {
  onChunk: (base64Pcm16k: string) => void;
  onLevel?: (level: number) => void;
  isMutedRef: { current: boolean };
}): Promise<MicCaptureHandle> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone capture is not supported in this browser.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  });

  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const ctx = new AudioCtx({ sampleRate: 16000 });
  if (ctx.state === 'suspended') {
    await ctx.resume().catch(() => {});
  }

  const source = ctx.createMediaStreamSource(stream);
  const processor = ctx.createScriptProcessor(4096, 1, 1);

  source.connect(processor);
  // Keep processor active without echoing mic audio to speakers
  const silentGain = ctx.createGain();
  silentGain.gain.value = 0;
  processor.connect(silentGain);
  silentGain.connect(ctx.destination);

  processor.onaudioprocess = (event: AudioProcessingEvent) => {
    if (opts.isMutedRef.current) {
      opts.onLevel?.(0);
      return;
    }
    const raw = event.inputBuffer.getChannelData(0);
    const pcm16k =
      ctx.sampleRate !== 16000 ? downsampleFloat32(raw, ctx.sampleRate, 16000) : raw;
    opts.onLevel?.(computeRms(pcm16k));
    opts.onChunk(float32ToInt16PcmBase64(pcm16k));
  };

  return {
    stop: () => {
      try {
        processor.disconnect();
        source.disconnect();
        silentGain.disconnect();
      } catch {
        // ignore
      }
      stream.getTracks().forEach((t) => t.stop());
      ctx.close().catch(() => {});
      opts.onLevel?.(0);
    },
  };
}
