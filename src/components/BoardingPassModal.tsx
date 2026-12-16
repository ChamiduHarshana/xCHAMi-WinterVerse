import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, Ticket, X } from 'lucide-react';
import type { CharacterPersona } from '../park/types';

interface BoardingPassModalProps {
  visitorName: string;
  persona: CharacterPersona;
  onLaunchNow: () => void;
  onCancel: () => void;
}

const AUTO_LAUNCH_MS = 4500;

export const BoardingPassModal: React.FC<BoardingPassModalProps> = ({
  visitorName,
  persona,
  onLaunchNow,
  onCancel,
}) => {
  const [remainingMs, setRemainingMs] = useState(AUTO_LAUNCH_MS);
  const didLaunchRef = useRef(false);

  const handleLaunchOnce = useCallback(() => {
    if (didLaunchRef.current) return;
    didLaunchRef.current = true;
    onLaunchNow();
  }, [onLaunchNow]);

  useEffect(() => {
    const start = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const left = Math.max(0, AUTO_LAUNCH_MS - elapsed);
      setRemainingMs(left);
      if (left <= 0) {
        window.clearInterval(interval);
        handleLaunchOnce();
      }
    }, 60);
    return () => window.clearInterval(interval);
  }, [handleLaunchOnce]);

  const progressPct = Math.max(0, Math.min(100, ((AUTO_LAUNCH_MS - remainingMs) / AUTO_LAUNCH_MS) * 100));
  const passenger = visitorName.trim() || persona.displayName || 'Holiday Guest';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/76 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
      role="dialog"
      aria-modal="true"
      aria-label="Santa Sleigh Golden Boarding Pass"
    >
      <div className="rf-glass-panel rf-modal-enter my-auto w-full max-w-md rounded-[28px] border-[#fbbf24]/50 p-5 sm:p-6 text-[#f8fafc]">
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="inline-flex items-center gap-2.5">
            <span className="rf-gel-orb flex h-9 w-9 items-center justify-center rounded-2xl border border-[#fbbf24]/50">
              <Ticket className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#fde68a]">
                Golden Boarding Pass
              </p>
              <p className="font-mono-num text-xs font-bold text-[#fbbf24]">
                TICKET #2027 · EXPRESS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close boarding pass"
            className="rf-control-btn flex h-8 w-8 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rf-gel-divider" />

        {/* Route Banner */}
        <div className="rf-gel-well my-4 rounded-[22px] border-[#fbbf24]/30 bg-gradient-to-br from-[#fbbf24]/12 via-transparent to-[#34d399]/12 p-4 text-center">
          <p className="font-mono-num text-[11px] font-semibold tracking-wider text-[#fde68a]">
            NORTH POLE &nbsp;&rarr;&nbsp; 2027 AURORA
          </p>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc] truncate">
            {passenger}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#cbd5e1]">
            <span className="rf-gel-chip inline-flex items-center gap-1.5 rounded-full px-3 py-0.5">
              <span>{persona.roleTitle}</span>
            </span>
            <span className="rf-gel-chip inline-flex items-center gap-1.5 rounded-full px-3 py-0.5">
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/60 shadow-sm"
                style={{ backgroundColor: persona.hatScarfColor }}
              />
              <span>Hat &amp; Scarf Accent</span>
            </span>
          </div>
        </div>

        {/* Smooth Auto-Launch Progress */}
        <div className="mb-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#cbd5e1]">
            <span>Preparing Sleigh Flight</span>
            <span className="font-mono-num text-[#fde68a]">
              Launching in {Math.ceil(remainingMs / 1000)}s
            </span>
          </div>
          <div className="rf-gel-well h-2.5 w-full overflow-hidden rounded-full p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#fbbf24] via-[#7dd3fc] to-[#34d399] shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)] transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rf-control-btn inline-flex min-h-[40px] items-center rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-[#cbd5e1]"
          >
            Stay Here
          </button>
          <button
            type="button"
            onClick={handleLaunchOnce}
            className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#fde047] to-[#34d399] px-5 py-2 text-xs sm:text-sm font-bold text-[#050814]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Launch Sleigh</span>
          </button>
        </div>
      </div>
    </div>
  );
};
