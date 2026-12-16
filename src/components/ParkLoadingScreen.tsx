import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Film,
  Sparkles,
  TrainFront,
  UserRound,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useWinterversePreferences } from '../context/WinterversePreferencesContext';
import { PARK_CREATOR_INFO, type ParkGreeting } from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';

interface ParkLoadingScreenProps {
  mode?: 'boot' | 'park';
  sceneReady?: boolean;
  durationMs?: number;
  personaName?: string;
  visitorName?: string;
  greeting?: ParkGreeting | null;
  isReturnVisit?: boolean;
  syncStatusLabel?: string;
  song?: LocalSongState;
  onFinished: () => void;
}

interface SnowFlakeParticle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
  depth: 0 | 1;
}

const SVG_RING_RADIUS = 122;
const SVG_RING_CIRCUMFERENCE = 2 * Math.PI * SVG_RING_RADIUS;

const TREE_ORNAMENTS = [
  // Lower tier (illuminates early: 8% -> 34%)
  { cx: 66, cy: 174, r: 4.9, color: '#ffd166', threshold: 8, twinkleDelay: '0s' },
  { cx: 95, cy: 168, r: 4.5, color: '#fb7185', threshold: 16, twinkleDelay: '0.4s' },
  { cx: 126, cy: 178, r: 5.0, color: '#67e8f9', threshold: 24, twinkleDelay: '0.9s' },
  { cx: 154, cy: 170, r: 4.5, color: '#ffd166', threshold: 32, twinkleDelay: '1.3s' },
  // Mid-lower tier (34% -> 58%)
  { cx: 74, cy: 141, r: 4.4, color: '#67e8f9', threshold: 38, twinkleDelay: '0.2s' },
  { cx: 109, cy: 135, r: 4.6, color: '#ffd166', threshold: 46, twinkleDelay: '0.7s' },
  { cx: 142, cy: 144, r: 4.4, color: '#fb7185', threshold: 54, twinkleDelay: '1.1s' },
  // Mid-upper tier (58% -> 78%)
  { cx: 88, cy: 108, r: 4.1, color: '#fb7185', threshold: 62, twinkleDelay: '0.5s' },
  { cx: 121, cy: 104, r: 4.2, color: '#67e8f9', threshold: 70, twinkleDelay: '1.4s' },
  // Crown tier (78% -> 90%)
  { cx: 104, cy: 76, r: 3.8, color: '#ffd166', threshold: 78, twinkleDelay: '0.3s' },
  { cx: 118, cy: 82, r: 3.6, color: '#fb7185', threshold: 84, twinkleDelay: '0.8s' },
] as const;

export const ParkLoadingScreen: React.FC<ParkLoadingScreenProps> = ({
  mode = 'park',
  sceneReady = true,
  durationMs,
  personaName = 'Winter Explorer',
  visitorName = '',
  greeting = null,
  isReturnVisit = false,
  syncStatusLabel,
  song,
  onFinished,
}) => {
  const { language, toggleLanguage, quietMode, toggleQuietMode, t } =
    useWinterversePreferences();

  const resolvedDurationMs =
    durationMs ?? (mode === 'boot' ? 10000 : isReturnVisit ? 1400 : 3200);

  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const [showSkipBtn, setShowSkipBtn] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  progressRef.current = progress;
  const quietModeRef = useRef(quietMode);
  quietModeRef.current = quietMode;
  const sceneReadyRef = useRef(sceneReady);
  sceneReadyRef.current = sceneReady;
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const doneTriggeredRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);

  // Coordinated ~10s (boot) or park-entry progress timer with visibilitychange pause/resume
  useEffect(() => {
    doneTriggeredRef.current = false;
    let activeElapsedMs = 0;
    let lastTickAt = performance.now();
    let isDocHidden = typeof document !== 'undefined' ? document.hidden : false;
    const safetyCapMs = mode === 'boot' ? resolvedDurationMs + 1500 : resolvedDurationMs + 3200;

    const completeTransition = () => {
      if (doneTriggeredRef.current) return;
      doneTriggeredRef.current = true;
      setProgress(100);
      setFadingOut(true);
      finishTimerRef.current = window.setTimeout(() => {
        onFinishedRef.current();
      }, 380);
    };

    const onVisibilityChange = () => {
      isDocHidden = document.hidden;
      lastTickAt = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tickInterval = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(200, Math.max(0, now - lastTickAt));
      lastTickAt = now;

      if (isDocHidden || doneTriggeredRef.current) return;
      activeElapsedMs += dt;

      if (activeElapsedMs >= (mode === 'boot' ? 3500 : 1200)) {
        setShowSkipBtn(true);
      }

      const rawRatio = Math.min(1, activeElapsedMs / Math.max(400, resolvedDurationMs));
      const smoothRatio =
        rawRatio < 0.86
          ? rawRatio * 0.985
          : 0.847 + ((rawRatio - 0.86) / 0.14) * 0.153;

      const ready = mode === 'boot' ? true : sceneReadyRef.current;

      if (activeElapsedMs >= safetyCapMs) {
        completeTransition();
        return;
      }

      if (rawRatio < 1 || !ready) {
        const cap = ready ? 99 : 92;
        setProgress(Math.min(cap, Math.round(smoothRatio * cap)));
      } else {
        completeTransition();
      }
    }, 40);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(tickInterval);
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };
  }, [mode, resolvedDurationMs]);

  // Multi-depth falling snow inside the circular ring visibly filling from 0% to 100%
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 288;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const flakeCount = reducedMotion ? 26 : 84;
    const flakes: SnowFlakeParticle[] = Array.from({ length: flakeCount }, (_, i) => {
      const depth: 0 | 1 = i % 3 === 0 ? 1 : 0;
      return {
        x: Math.random() * size,
        y: Math.random() * size,
        r: depth === 1 ? 1.8 + (i % 3) * 0.65 : 0.9 + (i % 3) * 0.4,
        vy: depth === 1 ? 36 + (i % 4) * 10 : 19 + (i % 4) * 7,
        vx: -5 + (i % 7) * 1.8,
        alpha: depth === 1 ? 0.65 + (i % 3) * 0.1 : 0.34 + (i % 4) * 0.08,
        phase: Math.random() * Math.PI * 2,
        depth,
      };
    });

    let rafId = 0;
    let lastTime = performance.now();
    let waveTime = 0;
    let disposed = false;

    const mistGrad = ctx.createRadialGradient(size / 2, 74, 10, size / 2, 110, 130);
    mistGrad.addColorStop(0, 'rgba(103, 232, 249, 0.16)');
    mistGrad.addColorStop(0.55, 'rgba(52, 211, 153, 0.09)');
    mistGrad.addColorStop(1, 'rgba(3, 6, 16, 0)');

    let cachedSnowTopQ = -999;
    let cachedSnowGrad: CanvasGradient | null = null;

    const drawFrame = (now: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(drawFrame);

      if (typeof document !== 'undefined' && document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const calmScale = quietModeRef.current || reducedMotion ? 0.45 : 1;
      waveTime += dt * calmScale;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const center = size / 2;
      const clipRadius = size / 2 - 4;
      ctx.beginPath();
      ctx.arc(center, center, clipRadius, 0, Math.PI * 2);
      ctx.clip();

      const fillPct = Math.max(0, Math.min(100, progressRef.current)) / 100;
      const minFillY = size - 5;
      const maxFillY = 22;
      const snowTopY = minFillY - (minFillY - maxFillY) * fillPct;

      // 1. Background soft aurora mist inside the snow globe (reused gradient)
      ctx.globalAlpha = 0.52 + fillPct * 0.48;
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = 1;

      // 2. Multi-depth falling snowflakes inside the circular ring
      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.y += f.vy * dt * calmScale;
        f.x += (f.vx + Math.sin(waveTime * (f.depth === 1 ? 1.7 : 1.1) + f.phase) * 10) * dt * calmScale;

        if (f.y > snowTopY + 14) {
          f.y = -6 - Math.random() * 14;
          f.x = 16 + Math.random() * (size - 32);
        }
        if (f.x < 4) f.x = size - 6;
        if (f.x > size - 4) f.x = 6;

        if (f.depth === 1) {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 2.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(186, 230, 253, ${f.alpha * 0.22})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 249, 255, ${f.alpha})`;
        ctx.fill();
      }

      // 3. Accumulated rising snowbank inside the circular ring (0% -> 100%)
      if (fillPct > 0.005) {
        ctx.beginPath();
        ctx.moveTo(0, size);
        ctx.lineTo(0, snowTopY);

        const step = 9;
        for (let x = 0; x <= size; x += step) {
          const ridge =
            Math.sin(x * 0.035 + waveTime * 1.15) * 4.6 +
            Math.cos(x * 0.072 - waveTime * 0.8) * 2.3;
          ctx.lineTo(x, snowTopY + ridge);
        }
        ctx.lineTo(size, size);
        ctx.closePath();

        const snowTopQ = Math.round(snowTopY * 0.5);
        if (!cachedSnowGrad || snowTopQ !== cachedSnowTopQ) {
          cachedSnowTopQ = snowTopQ;
          const g = ctx.createLinearGradient(0, snowTopY - 10, 0, size);
          g.addColorStop(0, 'rgba(248, 250, 252, 0.78)');
          g.addColorStop(0.24, 'rgba(224, 242, 254, 0.56)');
          g.addColorStop(0.68, 'rgba(103, 232, 249, 0.36)');
          g.addColorStop(1, 'rgba(56, 189, 248, 0.28)');
          cachedSnowGrad = g;
        }
        ctx.fillStyle = cachedSnowGrad;
        ctx.fill();

        // Luminous frost crest along the rising snow surface
        ctx.beginPath();
        for (let x = 0; x <= size; x += step) {
          const ridge =
            Math.sin(x * 0.035 + waveTime * 1.15) * 4.6 +
            Math.cos(x * 0.072 - waveTime * 0.8) * 2.3;
          if (x === 0) ctx.moveTo(x, snowTopY + ridge);
          else ctx.lineTo(x, snowTopY + ridge);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Settled crystalline glints inside the filled snow volume
        const speckCount = Math.floor(12 + fillPct * 26);
        for (let s = 0; s < speckCount; s += 1) {
          const sx = ((s * 67 + 29) % (size - 32)) + 16;
          const span = Math.max(12, Math.floor(size - snowTopY - 8));
          const sy = snowTopY + (((s * 43 + 17) % span) + 6);
          if (sy < size - 6) {
            const twinkle = 0.25 + 0.35 * Math.sin(waveTime * 2.2 + s);
            ctx.beginPath();
            ctx.arc(sx, sy, s % 3 === 0 ? 1.45 : 1.0, 0, Math.PI * 2);
            ctx.fillStyle =
              s % 5 === 0
                ? `rgba(255, 209, 102, ${Math.max(0.15, twinkle)})`
                : `rgba(255, 255, 255, ${Math.max(0.18, twinkle)})`;
            ctx.fill();
          }
        }
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const ringStrokeOffset =
    SVG_RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(100, progress)) / 100);
  const progressAngleRad = (Math.max(0, Math.min(100, progress)) / 100) * Math.PI * 2;
  const sparkX = 132 + SVG_RING_RADIUS * Math.cos(progressAngleRad);
  const sparkY = 132 + SVG_RING_RADIUS * Math.sin(progressAngleRad);

  const starIntensity = progress >= 85 ? 1 : progress >= 55 ? 0.65 : 0.32;
  const treeIllumBoost = 0.72 + (progress / 100) * 0.32;

  const activeStepMessage = (() => {
    if (progress < 28) {
      return syncStatusLabel && mode === 'boot'
        ? `${t('loadingStatusConfig')} (${syncStatusLabel})`
        : t('loadingStatusConfig');
    }
    if (progress < 56) {
      return t('loadingStatusAudio');
    }
    if (progress < 82) {
      return t('loadingStatusCinema');
    }
    return t('loadingStatusWorld');
  })();

  const handleManualFinish = () => {
    if (doneTriggeredRef.current) return;
    doneTriggeredRef.current = true;
    song?.unlockPlay();
    setProgress(100);
    setFadingOut(true);
    finishTimerRef.current = window.setTimeout(() => {
      onFinishedRef.current();
    }, 260);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#030610] text-[#f8fafc] transition-[opacity,transform] duration-400 ease-out ${
        fadingOut ? 'opacity-0 scale-[1.015] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Lightweight Atmospheric Radial Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(103,232,249,0.14),transparent_48%),radial-gradient(circle_at_50%_42%,rgba(255,209,102,0.11),transparent_38%),radial-gradient(circle_at_22%_82%,rgba(52,211,153,0.08),transparent_46%)]"
      />

      <div
        className="relative z-10 mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-between px-4 py-4 sm:px-6 sm:py-6"
        style={{
          paddingTop: 'max(0.85rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Top Compact Utility Row (>=44px touch targets) */}
        <header className="flex w-full items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.2em] text-[#ffd166]">
              {t('loadingBrandKicker')}
            </span>
            <span className="hidden sm:inline font-mono-num text-[11px] text-[#94a3b8]">
              {' · '}
              {PARK_CREATOR_INFO.studioName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              className="rf-gel-chip inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-semibold text-[#e0f2fe]"
              aria-label={t('languageLabel')}
            >
              {language === 'en' ? 'සිංහල' : 'EN'}
            </button>

            <button
              type="button"
              data-audio-toggle="true"
              onClick={() => {
                if (quietMode) {
                  toggleQuietMode();
                } else if (song) {
                  song.togglePlay();
                }
              }}
              className="rf-control-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#e0f2fe]"
              aria-label={quietMode || !song?.isPlaying ? t('playMusic') : t('pauseMusic')}
            >
              {quietMode || !song?.isPlaying ? (
                <VolumeX className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
              )}
              <span className="font-mono-num tabular-nums">
                {quietMode ? t('quietMode') : `${song?.volumePct ?? 50}%`}
              </span>
            </button>
          </div>
        </header>

        {/* Central Lush Christmas Tree + Snow-Filling Circular Ring */}
        <section className="my-3 sm:my-5 flex w-full flex-col items-center text-center">
          {(visitorName.trim() || greeting?.recipient || mode === 'park') && (
            <p className="mb-2.5 font-mono-num text-[11px] font-semibold uppercase tracking-[0.18em] text-[#bae6fd]">
              {visitorName.trim()
                ? `${visitorName.trim()} · ${personaName}`
                : greeting?.recipient
                  ? `${greeting.recipient}`
                  : personaName}
            </p>
          )}

          {/* Circular Snow-Globe Ring Container (238px mobile -> 274px desktop) */}
          <div className="relative mx-auto flex h-[238px] w-[238px] sm:h-[274px] sm:w-[274px] items-center justify-center">
            {/* Soft outer ambient halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,0.22)_0%,rgba(255,209,102,0.14)_46%,transparent_72%)] blur-xl"
            />

            {/* Gel Glass Inner Sphere + Falling Snow Canvas */}
            <div className="relative h-full w-full overflow-hidden rounded-full border border-white/25 bg-[radial-gradient(circle_at_50%_22%,rgba(28,56,106,0.50)_0%,rgba(7,14,32,0.88)_64%,rgba(3,6,16,0.97)_100%)] shadow-[inset_0_2px_4px_rgba(255,255,255,0.36),inset_0_-18px_36px_rgba(56,189,248,0.22),0_26px_64px_rgba(1,4,14,0.85)]">
              {/* Falling Snow + Rising Accumulated Snowbank Canvas */}
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full rounded-full"
              />

              {/* Lush Illuminated Central Christmas Tree SVG */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center pb-2"
                style={{ filter: `brightness(${treeIllumBoost.toFixed(2)})` }}
              >
                <svg
                  viewBox="0 0 220 246"
                  className="h-[82%] w-[82%] drop-shadow-[0_12px_26px_rgba(2,6,18,0.72)]"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="rfTreeStarGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#fffbeb" stopOpacity="1" />
                      <stop offset="45%" stopColor="#ffd166" stopOpacity="0.92" />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="rfTreePineT1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6ee7b7" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                    <linearGradient id="rfTreePineT2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" />
                      <stop offset="100%" stopColor="#047857" />
                    </linearGradient>
                    <linearGradient id="rfTreePineT3" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#065f46" />
                    </linearGradient>
                    <linearGradient id="rfTreePineT4" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#059669" />
                      <stop offset="100%" stopColor="#064e3b" />
                    </linearGradient>
                    <linearGradient id="rfTreeTrunk" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#78350f" />
                      <stop offset="50%" stopColor="#d97706" />
                      <stop offset="100%" stopColor="#78350f" />
                    </linearGradient>
                  </defs>

                  {/* Soft Emerald Tree Aura */}
                  <ellipse
                    cx="110"
                    cy="132"
                    rx="70"
                    ry="80"
                    fill={`rgba(52, 211, 153, ${(0.08 + (progress / 100) * 0.14).toFixed(2)})`}
                  />

                  {/* Warm Trunk & Pedestal */}
                  <rect
                    x="97"
                    y="194"
                    width="26"
                    height="26"
                    rx="5"
                    fill="url(#rfTreeTrunk)"
                  />

                  {/* Tier 4 (Base) — Scalloped Evergreen Bough */}
                  <path
                    d="M110 132 L182 192 Q158 202 134 195 Q110 204 86 195 Q62 202 38 192 Z"
                    fill="url(#rfTreePineT4)"
                    stroke="rgba(167, 243, 208, 0.36)"
                    strokeWidth="1.4"
                  />
                  {/* Tier 3 (Lower-Mid) */}
                  <path
                    d="M110 100 L169 156 Q146 165 128 159 Q110 166 92 159 Q74 165 51 156 Z"
                    fill="url(#rfTreePineT3)"
                    stroke="rgba(167, 243, 208, 0.42)"
                    strokeWidth="1.4"
                  />
                  {/* Tier 2 (Upper-Mid) */}
                  <path
                    d="M110 70 L154 121 Q136 128 122 123 Q110 129 98 123 Q84 128 66 121 Z"
                    fill="url(#rfTreePineT2)"
                    stroke="rgba(224, 242, 254, 0.48)"
                    strokeWidth="1.4"
                  />
                  {/* Tier 1 (Crown) */}
                  <path
                    d="M110 42 L139 87 Q125 93 110 90 Q95 93 81 87 Z"
                    fill="url(#rfTreePineT1)"
                    stroke="rgba(224, 242, 254, 0.62)"
                    strokeWidth="1.4"
                  />

                  {/* Snow Frost Bough Trim */}
                  <path
                    d="M82 87 Q96 92 110 89 Q124 92 138 87"
                    fill="none"
                    stroke="rgba(240, 249, 255, 0.80)"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M67 121 Q88 127 110 124 Q132 127 153 121"
                    fill="none"
                    stroke="rgba(240, 249, 255, 0.78)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M52 156 Q81 163 110 159 Q139 163 168 156"
                    fill="none"
                    stroke="rgba(240, 249, 255, 0.74)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M40 192 Q75 199 110 196 Q145 199 180 192"
                    fill="none"
                    stroke="rgba(240, 249, 255, 0.72)"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />

                  {/* Progressive Fairy Garland Sweeps */}
                  <path
                    d="M89 79 Q112 91 131 82"
                    fill="none"
                    stroke="#ffd166"
                    strokeOpacity={progress >= 72 ? 0.92 : 0.25}
                    strokeWidth="2"
                    strokeDasharray="3 5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M73 112 Q112 128 146 115"
                    fill="none"
                    stroke="#67e8f9"
                    strokeOpacity={progress >= 52 ? 0.92 : 0.25}
                    strokeWidth="2.1"
                    strokeDasharray="3 5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M59 145 Q111 164 160 148"
                    fill="none"
                    stroke="#ffd166"
                    strokeOpacity={progress >= 30 ? 0.92 : 0.28}
                    strokeWidth="2.2"
                    strokeDasharray="3 5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M46 179 Q110 200 174 181"
                    fill="none"
                    stroke="#67e8f9"
                    strokeOpacity={progress >= 12 ? 0.92 : 0.3}
                    strokeWidth="2.4"
                    strokeDasharray="3 6"
                    strokeLinecap="round"
                  />

                  {/* Progressively Illuminated Ornaments */}
                  {TREE_ORNAMENTS.map((orb, idx) => {
                    const lit = progress >= orb.threshold;
                    return (
                      <g key={idx} opacity={lit ? 1 : 0.26}>
                        {lit && (
                          <circle
                            cx={orb.cx}
                            cy={orb.cy}
                            r={orb.r * 2.1}
                            fill={orb.color}
                            opacity={0.28}
                          />
                        )}
                        <circle
                          cx={orb.cx}
                          cy={orb.cy}
                          r={orb.r}
                          fill={orb.color}
                          className={
                            lit && !quietMode ? 'animate-pulse' : undefined
                          }
                          style={lit ? { animationDelay: orb.twinkleDelay } : undefined}
                        />
                        <circle
                          cx={orb.cx - orb.r * 0.28}
                          cy={orb.cy - orb.r * 0.28}
                          r={orb.r * 0.32}
                          fill="#ffffff"
                          opacity={lit ? 0.78 : 0.3}
                        />
                      </g>
                    );
                  })}

                  {/* Radiant Christmas Star Topper (grows brighter as ring approaches 100%) */}
                  <circle
                    cx="110"
                    cy="29"
                    r={22 + starIntensity * 8}
                    fill="url(#rfTreeStarGlow)"
                    opacity={starIntensity}
                  />
                  <polygon
                    points="110,10 114.8,21.8 127,22.4 117.6,29.8 120.8,41.5 110,34.6 99.2,41.5 102.4,29.8 93,22.4 105.2,21.8"
                    fill="#ffd166"
                    stroke="#fffbeb"
                    strokeWidth="1.3"
                  />
                </svg>
              </div>

              {/* Curved Top Gel Glass Specular Dome Sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[10%] top-2 h-[33%] rounded-full bg-gradient-to-b from-white/28 via-white/6 to-transparent"
              />
            </div>

            {/* Outer Circular SVG Progress Ring (0% -> 100%) */}
            <svg
              viewBox="0 0 264 264"
              className="pointer-events-none absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)] -rotate-90"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="rfSnowRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--rf-accent, #67e8f9)" />
                  <stop offset="55%" stopColor="#ffd166" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
              </defs>
              <circle
                cx="132"
                cy="132"
                r={SVG_RING_RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="7"
              />
              <circle
                cx="132"
                cy="132"
                r={SVG_RING_RADIUS}
                fill="none"
                stroke="url(#rfSnowRingGrad)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={SVG_RING_CIRCUMFERENCE}
                strokeDashoffset={ringStrokeOffset}
                className="transition-[stroke-dashoffset] duration-150 ease-out"
                style={{
                  filter: 'drop-shadow(0 0 10px var(--rf-accent-glow, rgba(103,232,249,0.52)))',
                }}
              />
              {progress > 0 && progress < 100 && (
                <circle
                  cx={sparkX}
                  cy={sparkY}
                  r="5.2"
                  fill="#ffffff"
                  style={{
                    filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.95))',
                  }}
                />
              )}
            </svg>

            {/* Progress Readout Anchored Cleanly Below Ring Edge */}
            <div className="rf-glass-pill absolute -bottom-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3.5 py-1 shadow-[0_8px_20px_rgba(2,6,18,0.68)]">
              <span className="font-mono-num text-xs font-bold tabular-nums text-[#f8fafc]">
                {progress}%
              </span>
              <span className="ml-1.5 text-[10.5px] font-medium text-[#bae6fd]">
                {t('loadingSnowFillLabel')}
              </span>
            </div>
          </div>

          <h1 className="font-display mt-7 text-2xl sm:text-4xl font-bold tracking-tight text-[#f8fafc] text-balance">
            {mode === 'boot' ? t('loadingTitleBoot') : t('loadingTitlePark')}
          </h1>

          <p className="mt-2 min-h-[22px] flex items-center justify-center gap-1.5 text-xs sm:text-sm text-[#cbd5e1]">
            <Sparkles className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
            <span>{activeStepMessage}</span>
          </p>

          {showSkipBtn && (
            <div className="mt-3.5">
              <button
                type="button"
                onClick={handleManualFinish}
                className="rf-control-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-[#e0f2fe]"
              >
                <span>
                  {mode === 'boot' ? t('loadingContinueBtn') : t('loadingEnterParkBtn')}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Refined Gel / Jelly Glass Creator & Website Info Section Below */}
        <section
          aria-label={t('loadingSiteOverviewTitle')}
          className="rf-glass-panel mt-2 w-full rounded-[24px] p-4 sm:p-5 text-left"
        >
          <div className="grid gap-4 sm:grid-cols-[1fr_1.45fr] sm:gap-5 items-start">
            {/* Creator & Studio Credit */}
            <div className="space-y-1.5 sm:border-r sm:border-white/10 sm:pr-4">
              <div className="flex items-center gap-2 text-[#ffd166]">
                <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.16em]">
                  {t('loadingCreatorRole')}
                </span>
              </div>
              <p className="font-display text-lg sm:text-xl font-bold leading-snug text-[#f8fafc]">
                {PARK_CREATOR_INFO.creatorName}
              </p>
              <p className="text-xs font-medium text-[var(--rf-accent-soft,#bae6fd)]">
                {PARK_CREATOR_INFO.studioName} · {t('loadingCreatorCraft')}
              </p>
            </div>

            {/* Website Description */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#f8fafc]">
                <TrainFront className="h-4 w-4 text-[var(--rf-accent,#67e8f9)] shrink-0" aria-hidden="true" />
                <span>{t('loadingSiteOverviewTitle')}</span>
                <span className="text-[#64748b]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#cbd5e1]">
                  <Film className="h-3 w-3 text-[#ffd166]" aria-hidden="true" />
                  {t('loadingParkCinemaTag')}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#cbd5e1]">
                {t('loadingSiteOverviewDesc')}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
