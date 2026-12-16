import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_AUDIO_VOLUME_PCT,
  loadStoredAudioVolumePct,
  saveStoredAudioVolumePct,
} from './visitorStorage';

const SONG_URL = './song.mp3';

export interface LocalSongState {
  isPlaying: boolean;
  volumePct: number;
  chillMode: boolean;
  togglePlay: () => void;
  unlockPlay: () => void;
  setVolumePct: (pct: number) => void;
  toggleChillMode: () => void;
  pauseForExternalMedia: () => void;
  resumeAfterExternalMedia: () => void;
  duckForBurst: (durationMs?: number) => void;
  reinitialize: () => void;
}

export function useLocalSong(): LocalSongState {
  const songRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const [initialVolPct] = useState<number>(() => loadStoredAudioVolumePct());
  const volumeRef = useRef<number>(initialVolPct / 100);
  const chillModeRef = useRef<boolean>(false);
  const userStoppedRef = useRef<boolean>(false);
  const externalMediaHoldRef = useRef<boolean>(false);
  const resumeAfterExternalRef = useRef<boolean>(false);
  const pausedByVisibilityRef = useRef<boolean>(false);
  const loadFailedRef = useRef<boolean>(false);
  const isDisposingRef = useRef<boolean>(false);
  const duckFactorRef = useRef<number>(1);
  const duckTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volumePct, setVolumePctState] = useState<number>(initialVolPct ?? DEFAULT_AUDIO_VOLUME_PCT);
  const [chillMode, setChillMode] = useState(false);

  const applyFilter = useCallback((isChill: boolean) => {
    const ctx = ctxRef.current;
    const filter = filterRef.current;
    if (!ctx || !filter) return;
    const now = ctx.currentTime;
    try {
      filter.frequency.cancelScheduledValues(now);
      filter.frequency.setValueAtTime(Math.max(120, filter.frequency.value), now);
      filter.frequency.exponentialRampToValueAtTime(isChill ? 980 : 19500, now + 0.45);
      filter.Q.setTargetAtTime(isChill ? 0.85 : 0.45, now, 0.15);
    } catch {
      filter.frequency.value = isChill ? 980 : 19500;
    }
  }, []);

  const applyVolume = useCallback((vol: number) => {
    const effectiveVol = (chillModeRef.current ? vol * 0.92 : vol) * duckFactorRef.current;
    if (gainRef.current && songRef.current) {
      gainRef.current.gain.value = effectiveVol;
      songRef.current.volume = 1;
    } else if (songRef.current) {
      songRef.current.volume = effectiveVol;
    }
  }, []);

  const connectAudioGraph = useCallback(() => {
    try {
      const song = songRef.current;
      if (!song) return;
      if (window.location.protocol === 'file:') return;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!ctxRef.current) {
        const nav = navigator as Navigator & { audioSession?: { type: string } };
        if (nav.audioSession) {
          nav.audioSession.type = 'playback';
        }
        const ctx = new AudioCtx();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = chillModeRef.current ? 980 : 19500;
        filter.Q.value = chillModeRef.current ? 0.85 : 0.45;

        const gain = ctx.createGain();
        const source = ctx.createMediaElementSource(song);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        ctxRef.current = ctx;
        filterRef.current = filter;
        gainRef.current = gain;
        applyVolume(volumeRef.current);
      }

      if (ctxRef.current.state !== 'running') {
        ctxRef.current.resume().catch(() => {});
      }
    } catch {
      // Fallback cleanly to native <audio> element volume control
    }
  }, [applyVolume]);

  useEffect(() => {
    isDisposingRef.current = false;
    loadFailedRef.current = false;
    let song: HTMLAudioElement | null = null;
    try {
      song = new Audio(SONG_URL);
      song.loop = true;
      song.preload = 'auto';
      songRef.current = song;
      applyVolume(volumeRef.current);
    } catch {
      loadFailedRef.current = true;
      return;
    }

    const onPlay = () => {
      loadFailedRef.current = false;
      setIsPlaying(true);
    };
    const onPause = () => setIsPlaying(false);
    const onCanPlay = () => {
      loadFailedRef.current = false;
    };
    const onError = () => {
      if (isDisposingRef.current) return;
      loadFailedRef.current = true;
      setIsPlaying(false);
    };

    song.addEventListener('play', onPlay);
    song.addEventListener('pause', onPause);
    song.addEventListener('canplay', onCanPlay);
    song.addEventListener('error', onError);

    const unlock = (e: Event) => {
      try {
        const target = e.target as HTMLElement | null;
        if (target?.closest?.('#audio-mute-btn, [data-audio-toggle]')) return;
        if (
          !externalMediaHoldRef.current &&
          !userStoppedRef.current &&
          !loadFailedRef.current &&
          song
        ) {
          connectAudioGraph();
          song.play().catch(() => {});
        }
      } catch {
        // Ignore playback errors
      }
    };

    const events: (keyof DocumentEventMap)[] = ['click', 'touchend', 'keydown'];
    events.forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));

    const onVisibilityChange = () => {
      if (!song) return;
      if (document.hidden) {
        if (!song.paused) {
          pausedByVisibilityRef.current = true;
          try {
            song.pause();
          } catch {
            // Ignore pause error on tab hide
          }
        }
      } else if (pausedByVisibilityRef.current) {
        pausedByVisibilityRef.current = false;
        if (!externalMediaHoldRef.current && !userStoppedRef.current && !loadFailedRef.current) {
          connectAudioGraph();
          song.play().catch(() => {});
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    try {
      song.play().catch(() => {});
    } catch {
      // Autoplay blocked until gesture
    }

    return () => {
      isDisposingRef.current = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      events.forEach((ev) => document.removeEventListener(ev, unlock));
      if (song) {
        song.removeEventListener('play', onPlay);
        song.removeEventListener('pause', onPause);
        song.removeEventListener('canplay', onCanPlay);
        song.removeEventListener('error', onError);
        try {
          song.pause();
          song.removeAttribute('src');
          song.load();
        } catch {
          // Ignore teardown errors
        }
      }
      if (duckTimerRef.current !== null) {
        window.clearTimeout(duckTimerRef.current);
        duckTimerRef.current = null;
      }
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
      filterRef.current = null;
      gainRef.current = null;
      songRef.current = null;
    };
  }, [applyVolume, connectAudioGraph]);

  // Subtle ambient crystalline chill bell bed while Lo-Fi / Silent Night Chill mode is active and playing
  useEffect(() => {
    if (!chillMode || !isPlaying) return;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    let step = 0;

    const triggerSoftPadChime = () => {
      const ctx = ctxRef.current;
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const freq = notes[step % notes.length];
      step += 1;
      try {
        const osc = ctx.createOscillator();
        const padGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.5, now);
        const targetAmp = Math.max(0.008, volumeRef.current * 0.036);
        padGain.gain.setValueAtTime(0.0001, now);
        padGain.gain.exponentialRampToValueAtTime(targetAmp, now + 0.35);
        padGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
        osc.connect(padGain);
        padGain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.9);
      } catch {
        // Ignore transient audio scheduling error
      }
    };

    const timer = window.setInterval(triggerSoftPadChime, 4200);
    return () => window.clearInterval(timer);
  }, [chillMode, isPlaying]);

  const togglePlay = useCallback(() => {
    try {
      const song = songRef.current;
      if (!song) return;
      connectAudioGraph();
      const shouldStop = !song.paused;
      userStoppedRef.current = shouldStop;
      if (shouldStop) {
        song.pause();
      } else {
        if (loadFailedRef.current) {
          loadFailedRef.current = false;
          song.src = SONG_URL;
          song.load();
        }
        song.play().catch(() => {
          setIsPlaying(false);
        });
      }
    } catch {
      setIsPlaying(false);
    }
  }, [connectAudioGraph]);

  const unlockPlay = useCallback(() => {
    try {
      const song = songRef.current;
      if (
        !song ||
        externalMediaHoldRef.current ||
        userStoppedRef.current ||
        loadFailedRef.current
      ) {
        return;
      }
      connectAudioGraph();
      song.play().catch(() => {});
    } catch {
      // Ignore blocked playback
    }
  }, [connectAudioGraph]);

  const setVolumePct = useCallback(
    (pct: number) => {
      const clamped = saveStoredAudioVolumePct(pct);
      const vol = clamped / 100;
      volumeRef.current = vol;
      setVolumePctState(clamped);
      applyVolume(vol);
    },
    [applyVolume],
  );

  const toggleChillMode = useCallback(() => {
    connectAudioGraph();
    setChillMode((prev) => {
      const next = !prev;
      chillModeRef.current = next;
      applyFilter(next);
      applyVolume(volumeRef.current);
      return next;
    });
  }, [applyFilter, applyVolume, connectAudioGraph]);

  const pauseForExternalMedia = useCallback(() => {
    externalMediaHoldRef.current = true;
    const song = songRef.current;
    if (song && (!song.paused || pausedByVisibilityRef.current)) {
      resumeAfterExternalRef.current = true;
      pausedByVisibilityRef.current = false;
      try {
        song.pause();
      } catch {
        // Ignore pause failures
      }
    }
  }, []);

  const resumeAfterExternalMedia = useCallback(() => {
    externalMediaHoldRef.current = false;
    const shouldResume = resumeAfterExternalRef.current;
    resumeAfterExternalRef.current = false;
    const song = songRef.current;
    if (shouldResume && song && !userStoppedRef.current && !loadFailedRef.current) {
      connectAudioGraph();
      song.play().catch(() => {});
    }
  }, [connectAudioGraph]);

  const duckForBurst = useCallback(
    (durationMs = 2200) => {
      if (duckTimerRef.current !== null) {
        window.clearTimeout(duckTimerRef.current);
      }
      duckFactorRef.current = 0.35;
      applyVolume(volumeRef.current);
      duckTimerRef.current = window.setTimeout(() => {
        duckTimerRef.current = null;
        duckFactorRef.current = 1;
        applyVolume(volumeRef.current);
      }, Math.max(400, Math.min(6000, durationMs)));
    },
    [applyVolume],
  );

  const reinitialize = useCallback(() => {
    if (duckTimerRef.current !== null) {
      window.clearTimeout(duckTimerRef.current);
      duckTimerRef.current = null;
    }
    duckFactorRef.current = 1;
    pausedByVisibilityRef.current = false;
    resumeAfterExternalRef.current = false;
    const storedPct = loadStoredAudioVolumePct();
    const vol = storedPct / 100;
    volumeRef.current = vol;
    setVolumePctState(storedPct);
    applyVolume(vol);

    const song = songRef.current;
    if (!song) return;
    try {
      if (song.readyState >= 1) {
        song.currentTime = 0;
      }
      if (!externalMediaHoldRef.current && !userStoppedRef.current && !loadFailedRef.current) {
        connectAudioGraph();
        song.play().catch(() => {});
      }
    } catch {
      // Ignore audio seek/play reset failures
    }
  }, [applyVolume, connectAudioGraph]);

  return {
    isPlaying,
    volumePct,
    chillMode,
    togglePlay,
    unlockPlay,
    setVolumePct,
    toggleChillMode,
    pauseForExternalMedia,
    resumeAfterExternalMedia,
    duckForBurst,
    reinitialize,
  };
}
