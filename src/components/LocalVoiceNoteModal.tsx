import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, ShieldCheck, Square, Trash2, Volume2, X } from 'lucide-react';
import { useWinterversePreferences } from '../context/WinterversePreferencesContext';

interface LocalVoiceNoteModalProps {
  isOpen: boolean;
  voiceNoteUrl: string | null;
  voiceNoteDurationSec: number;
  onSaveVoiceNote: (blobUrl: string, durationSec: number) => void;
  onDeleteVoiceNote: () => void;
  onPauseBackgroundMusic?: () => void;
  onResumeBackgroundMusic?: () => void;
  onClose: () => void;
}

const MAX_CLIP_SECONDS = 10;

export const LocalVoiceNoteModal: React.FC<LocalVoiceNoteModalProps> = ({
  isOpen,
  voiceNoteUrl,
  voiceNoteDurationSec,
  onSaveVoiceNote,
  onDeleteVoiceNote,
  onPauseBackgroundMusic,
  onResumeBackgroundMusic,
  onClose,
}) => {
  const { t } = useWinterversePreferences();
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopRecordingInternal = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const stopPlaybackInternal = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setPlayProgress(0);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopRecordingInternal();
      stopPlaybackInternal();
      setErrorMsg(null);
      onResumeBackgroundMusic?.();
    }
  }, [isOpen, onResumeBackgroundMusic, stopPlaybackInternal, stopRecordingInternal]);

  useEffect(() => {
    return () => {
      stopRecordingInternal();
      stopPlaybackInternal();
    };
  }, [stopPlaybackInternal, stopRecordingInternal]);

  if (!isOpen) return null;

  const isSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const startRecording = async () => {
    setErrorMsg(null);
    stopPlaybackInternal();

    if (!isSupported) {
      setErrorMsg(t('voiceUnsupported'));
      return;
    }

    try {
      onPauseBackgroundMusic?.();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m));
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      // Optional live waveform analyser
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);

          const drawWave = () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const c2d = canvas.getContext('2d');
            if (!c2d) return;
            analyser.getByteFrequencyData(data);
            c2d.clearRect(0, 0, canvas.width, canvas.height);
            const bars = 24;
            const barW = canvas.width / bars;
            for (let i = 0; i < bars; i++) {
              const val = data[i % data.length] / 255;
              const h = Math.max(4, val * (canvas.height - 6));
              const x = i * barW + 2;
              const y = (canvas.height - h) / 2;
              c2d.fillStyle = val > 0.55 ? '#67e8f9' : 'rgba(186, 230, 253, 0.55)';
              c2d.fillRect(x, y, Math.max(2, barW - 4), h);
            }
            rafRef.current = window.requestAnimationFrame(drawWave);
          };
          drawWave();
        }
      } catch {
        // Ignore visualizer failure; recording continues cleanly
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const type = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type });
        if (blob.size > 0) {
          const blobUrl = URL.createObjectURL(blob);
          const duration = Math.max(1, Math.min(MAX_CLIP_SECONDS, elapsedRef.current || 1));
          onSaveVoiceNote(blobUrl, duration);
        }
        onResumeBackgroundMusic?.();
      };

      elapsedRef.current = 0;
      setElapsedSec(0);
      setIsRecording(true);
      recorder.start(120);

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSec(elapsedRef.current);
        if (elapsedRef.current >= MAX_CLIP_SECONDS) {
          stopRecordingInternal();
        }
      }, 1000);
    } catch (err) {
      onResumeBackgroundMusic?.();
      const message = err instanceof Error ? err.message : '';
      if (/Permission|NotAllowed|denied/i.test(message)) {
        setErrorMsg(t('voicePermissionDenied'));
      } else {
        setErrorMsg(t('voiceUnsupported'));
      }
      stopRecordingInternal();
    }
  };

  const togglePlayback = () => {
    if (!voiceNoteUrl || !audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      onResumeBackgroundMusic?.();
      return;
    }
    onPauseBackgroundMusic?.();
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch(() => {
        setIsPlaying(false);
        setErrorMsg(t('voiceUnsupported'));
      });
  };

  const handleDelete = () => {
    stopPlaybackInternal();
    onDeleteVoiceNote();
    onResumeBackgroundMusic?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/72 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="local-voice-note-title"
    >
      <div className="rf-glass-panel rf-modal-enter relative w-full max-w-md rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rf-gel-orb flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-cyan-200">
              <Mic className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="local-voice-note-title"
                className="font-display text-xl font-semibold tracking-wide text-slate-50"
              >
                {t('voiceStudioTitle')}
              </h2>
              <p className="text-xs text-slate-300/85">{t('voiceStudioSubtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('done')}
            className="rf-control-btn flex h-8 w-8 items-center justify-center rounded-full text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rf-gel-well mb-4 rounded-2xl p-4">
          {isRecording ? (
            <div className="space-y-2.5 text-center">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-rose-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                  Recording...
                </span>
                <span className="font-mono-num text-cyan-200">
                  {elapsedSec}s / {MAX_CLIP_SECONDS}s
                </span>
              </div>
              <canvas
                ref={canvasRef}
                width={320}
                height={44}
                className="h-11 w-full rounded-xl bg-slate-950/50"
              />
            </div>
          ) : voiceNoteUrl ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-200">
                  <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
                  Session Voice Clip Ready
                </span>
                <span className="font-mono-num text-slate-300">{voiceNoteDurationSec}s</span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/90">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300 transition-all duration-150"
                  style={{ width: `${Math.round(playProgress * 100)}%` }}
                />
              </div>

              <audio
                ref={audioRef}
                src={voiceNoteUrl}
                onTimeUpdate={(e) => {
                  const el = e.currentTarget;
                  if (el.duration && Number.isFinite(el.duration)) {
                    setPlayProgress(Math.min(1, el.currentTime / el.duration));
                  }
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  setPlayProgress(0);
                  onResumeBackgroundMusic?.();
                }}
              />
            </div>
          ) : (
            <p className="py-2 text-center text-xs leading-relaxed text-slate-300/80">
              {t('voiceEmptyHint')}
            </p>
          )}
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-2xl border border-rose-300/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="rf-cta-luminous flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-teal-300 px-4 py-2.5 text-xs font-semibold text-slate-950"
            >
              <Mic className="h-4 w-4" />
              <span>{t('voiceRecordBtn')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecordingInternal}
              className="rf-cta-luminous flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-400 to-amber-300 px-4 py-2.5 text-xs font-semibold text-slate-950"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>{t('voiceStopBtn')}</span>
            </button>
          )}

          {voiceNoteUrl && !isRecording && (
            <>
              <button
                type="button"
                onClick={togglePlayback}
                className="rf-control-btn flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-cyan-100"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? t('voicePauseBtn') : t('voicePlayBtn')}</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                aria-label={t('voiceDeleteBtn')}
                className="rf-control-btn flex items-center gap-1 rounded-2xl border-rose-300/30 bg-rose-500/15 px-3 py-2.5 text-xs font-medium text-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('voiceDeleteBtn')}</span>
              </button>
            </>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            100% session-only browser Blob URL
          </span>
          <button
            type="button"
            onClick={onClose}
            className="font-medium text-cyan-200 hover:text-cyan-100"
          >
            {t('done')}
          </button>
        </div>
      </div>
    </div>
  );
};
