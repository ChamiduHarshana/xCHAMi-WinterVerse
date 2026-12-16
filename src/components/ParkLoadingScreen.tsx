import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Snowflake, Sparkles, Star } from 'lucide-react';
import type { ParkGreeting } from '../park/types';

interface ParkLoadingScreenProps {
  sceneReady: boolean;
  personaName: string;
  visitorName?: string;
  greeting: ParkGreeting | null;
  isReturnVisit?: boolean;
  onFinished: () => void;
}

const LOADING_MESSAGES = [
  'Awakening the midnight snowfall...',
  'Lighting the giant centerpiece tree...',
  "Guiding Santa's sleigh across the stars...",
  'Hiding the five golden secrets in the pines...',
];

export const ParkLoadingScreen: React.FC<ParkLoadingScreenProps> = ({
  sceneReady,
  personaName,
  visitorName = '',
  greeting,
  isReturnVisit = false,
  onFinished,
}) => {
  const [progress, setProgress] = useState(14);
  const [messageIdx, setMessageIdx] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const [showInstantSkip, setShowInstantSkip] = useState(false);

  const sceneReadyRef = useRef(sceneReady);
  sceneReadyRef.current = sceneReady;
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    const msgInterval = window.setInterval(() => {
      setMessageIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 520);

    const startedAt = performance.now();
    const minDurationMs = isReturnVisit ? 550 : 1550;
    const maxSafetyMs = isReturnVisit ? 1050 : 3400;
    let doneTriggered = false;
    let finishTimer: number | null = null;

    const completeTransition = () => {
      if (doneTriggered) return;
      doneTriggered = true;
      setProgress(100);
      setFadingOut(true);
      finishTimer = window.setTimeout(() => {
        onFinishedRef.current();
      }, 360);
    };

    const skipRevealTimer = window.setTimeout(() => {
      setShowInstantSkip(true);
    }, 1250);

    const safetyTimeout = window.setTimeout(() => {
      completeTransition();
    }, maxSafetyMs);

    const tickInterval = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const ratio = Math.min(1, elapsed / minDurationMs);
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const ready = sceneReadyRef.current;

      if (ratio < 1 || !ready) {
        const cap = ready ? 97 : 92;
        setProgress(Math.round(14 + eased * (cap - 14)));
      } else {
        completeTransition();
      }
    }, 45);

    return () => {
      window.clearInterval(msgInterval);
      window.clearInterval(tickInterval);
      window.clearTimeout(skipRevealTimer);
      window.clearTimeout(safetyTimeout);
      if (finishTimer !== null) {
        window.clearTimeout(finishTimer);
      }
    };
  }, [isReturnVisit]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#030610]/96 px-4 backdrop-blur-xl transition-opacity duration-350 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Spatial Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,209,102,0.10),transparent_48%),radial-gradient(circle_at_24%_70%,rgba(103,232,249,0.09),transparent_44%),radial-gradient(circle_at_78%_76%,rgba(52,211,153,0.07),transparent_44%)]"
      />

      {/* Gel Glass Spatial Progress Frame */}
      <div className="rf-glass-panel rf-modal-enter relative w-full max-w-md rounded-[28px] p-6 sm:p-8 text-center text-[#f8fafc]">
        {/* Architectural Star Orbital Gel Reticle */}
        <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-dashed border-[#67e8f9]/45 animate-[spin_12s_linear_infinite]"
          />
          <div
            aria-hidden="true"
            className="rf-gel-orb absolute inset-2.5 rounded-full"
          />
          <Star
            className="relative h-7 w-7 text-[#ffd166] fill-[#ffd166]/75"
            aria-hidden="true"
          />
          <Snowflake
            className="absolute -top-0.5 right-2 h-4 w-4 text-[#67e8f9]"
            aria-hidden="true"
          />
        </div>

        <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ffd166]">
          {visitorName.trim()
            ? `${visitorName.trim()} · ${personaName}`
            : greeting?.recipient
              ? `Invitation · ${greeting.recipient}`
              : `Explorer · ${personaName}`}
        </p>

        <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
          Preparing Christmas Park VR
        </h2>

        <p className="mt-2.5 min-h-[22px] text-xs sm:text-sm text-[#cbd5e1] flex items-center justify-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
          <span>{LOADING_MESSAGES[messageIdx]}</span>
        </p>

        {/* Plump Gel Progress Well */}
        <div className="rf-gel-well mt-6 rounded-2xl p-3.5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08] p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ffd166] via-[#67e8f9] to-[#34d399] shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),0_0_12px_rgba(103,232,249,0.55)] transition-[width] duration-150 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between font-mono-num text-[11px] text-[#94a3b8]">
            <span>WebGL Spatial World</span>
            <span className="font-semibold text-[#f8fafc]">{progress}%</span>
          </div>
        </div>

        {/* Manual Skip once scene settles */}
        {showInstantSkip && (
          <div className="mt-4 flex items-center justify-center">
            <button
              type="button"
              onClick={() => onFinishedRef.current()}
              className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-[#e0f2fe]"
            >
              <span>Enter Park Now</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
