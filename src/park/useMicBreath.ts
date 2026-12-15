import { useCallback, useEffect, useRef, useState } from 'react';

export interface MicBreathState {
  supported: boolean;
  enabled: boolean;
  error: string | null;
  breathLevel: number;
  breathLevelRef: React.MutableRefObject<number>;
  toggleMic: () => Promise<void>;
  disableMic: () => void;
}

export function useMicBreath(): MicBreathState {
  const supported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [breathLevel, setBreathLevel] = useState(0);
  const breathLevelRef = useRef(0);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  const stopPipeline = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    analyserRef.current = null;
    freqBufRef.current = null;
    breathLevelRef.current = 0;
    setBreathLevel(0);
  }, []);

  const disableMic = useCallback(() => {
    stopPipeline();
    setEnabled(false);
  }, [stopPipeline]);

  const toggleMic = useCallback(async () => {
    if (enabled) {
      disableMic();
      setError(null);
      return;
    }
    if (!supported) {
      setError('Microphone breath detection is unavailable in this browser.');
      return;
    }

    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        stream.getTracks().forEach((t) => t.stop());
        setError('Web Audio API is unavailable for breath detection.');
        return;
      }

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      streamRef.current = stream;
      ctxRef.current = ctx;
      analyserRef.current = analyser;
      freqBufRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      setEnabled(true);

      let lastUiPush = 0;
      const sampleLoop = (now: number) => {
        const an = analyserRef.current;
        const buf = freqBufRef.current;
        if (!an || !buf) return;

        an.getByteFrequencyData(buf);
        // Breath wind energy peaks across low-to-mid FFT bins (bins 1..24)
        let sum = 0;
        const span = Math.min(24, buf.length);
        for (let i = 1; i < span; i++) {
          sum += buf[i];
        }
        const avg = sum / Math.max(1, (span - 1) * 255);
        const normalized = Math.max(0, Math.min(1, (avg - 0.055) * 3.1));
        const smoothed =
          normalized > breathLevelRef.current
            ? breathLevelRef.current * 0.6 + normalized * 0.4
            : breathLevelRef.current * 0.88 + normalized * 0.12;
        breathLevelRef.current = smoothed;

        if (now - lastUiPush >= 90) {
          lastUiPush = now;
          setBreathLevel(smoothed);
        }
        rafRef.current = requestAnimationFrame(sampleLoop);
      };
      rafRef.current = requestAnimationFrame(sampleLoop);
    } catch {
      stopPipeline();
      setEnabled(false);
      setError('Mic access declined or unavailable — breath frost stays off.');
    }
  }, [enabled, supported, disableMic, stopPipeline]);

  useEffect(() => {
    return () => {
      stopPipeline();
    };
  }, [stopPipeline]);

  return {
    supported,
    enabled,
    error,
    breathLevel,
    breathLevelRef,
    toggleMic,
    disableMic,
  };
}
