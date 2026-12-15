import React from 'react';
import { CheckCircle2, Compass, Cpu, Gift, Lightbulb, Sparkles, Star, X } from 'lucide-react';
import { SANTA_WORD, TOTAL_CANDY_CANES, type ParkTelemetry } from '../park/types';

interface WorkshopBlueprintModalProps {
  santaLetterSlots: boolean[];
  collectedGiftsCount: number;
  totalGifts: number;
  telemetry: ParkTelemetry;
  onRequestHint: () => void;
  onClose: () => void;
}

export const WorkshopBlueprintModal: React.FC<WorkshopBlueprintModalProps> = ({
  santaLetterSlots,
  collectedGiftsCount,
  totalGifts,
  telemetry,
  onRequestHint,
  onClose,
}) => {
  const lettersFound = santaLetterSlots.filter(Boolean).length;
  const allLetters = lettersFound >= SANTA_WORD.length;
  const candyCount = telemetry.candyCanesCollected ?? 0;
  const skyStars = telemetry.constellationProgress ?? 0;
  const finaleReady = allLetters && telemetry.giantGiftOpened;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/74 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
      role="dialog"
      aria-modal="true"
      aria-label="Castle Workshop Blueprint Mini-Terminal"
    >
      <div className="rf-glass-panel rf-modal-enter my-auto w-full max-w-lg rounded-[26px] border border-[#38bdf8]/40 p-5 sm:p-6 text-[#f8fafc] shadow-[0_24px_56px_rgba(0,0,0,0.65)]">
        <div className="mb-3 flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#38bdf8]/45 bg-[#38bdf8]/15">
              <Cpu className="h-4.5 w-4.5 text-[#7dd3fc]" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#7dd3fc]">
                Castle Holo-Terminal · Sector N-04
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Workshop Blueprint Status
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Workshop Blueprint"
            className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* S-A-N-T-A Cipher Slots */}
        <div className="mb-3 rounded-2xl border border-white/12 bg-[#050814]/60 p-3.5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-[#e0f2fe]">S-A-N-T-A Door Cipher</span>
            <span className="font-mono-num font-semibold text-[#fde68a]">
              {lettersFound} / {SANTA_WORD.length}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {SANTA_WORD.map((ch, idx) => {
              const collected = Boolean(santaLetterSlots[idx]);
              return (
                <div
                  key={`${ch}-${idx}`}
                  className={`flex h-10 items-center justify-center rounded-xl border font-mono-num text-sm font-bold ${
                    collected
                      ? 'border-[#34d399]/60 bg-[#34d399]/20 text-[#a7f3d0]'
                      : 'border-white/14 bg-white/[0.04] text-[#64748b]'
                  }`}
                >
                  {ch}
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-[#94a3b8]">
            {allLetters
              ? telemetry.secretDoorOpen
                ? 'Vault Door unlocked & open — enter the Secret Gift Room at North Wall.'
                : 'All 5 letters found! Head to the North Secret Door to unlock it.'
              : `${SANTA_WORD.length - lettersFound} letter gift${SANTA_WORD.length - lettersFound === 1 ? '' : 's'} remaining across the park.`}
          </p>
        </div>

        {/* 4 Collectible Diagnostics Tiles */}
        <div className="mb-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#94a3b8]">
              <Gift className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
              <span>Golden Gifts</span>
            </div>
            <p className="mt-1 font-mono-num text-base font-bold text-[#fde68a]">
              {collectedGiftsCount} / {totalGifts}
            </p>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#94a3b8]">
              <Sparkles className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
              <span>Candy Canes</span>
            </div>
            <p className="mt-1 font-mono-num text-base font-bold text-[#fecaca]">
              {candyCount} / {TOTAL_CANDY_CANES}
            </p>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#94a3b8]">
              <Star className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
              <span>Sky Constellation</span>
            </div>
            <p className="mt-1 font-mono-num text-base font-bold text-[#bae6fd]">
              {skyStars} / 5 {telemetry.constellationComplete ? '★' : ''}
            </p>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#94a3b8]">
              <Compass className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
              <span>2027 Finale</span>
            </div>
            <p className="mt-1 font-mono-num text-sm font-bold text-[#a7f3d0]">
              {finaleReady || telemetry.sleighPortalUnlocked ? 'Ready to Fly' : 'Locked'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] text-[#94a3b8]">
            <CheckCircle2
              className={`h-3.5 w-3.5 ${telemetry.niceCertified ? 'text-[#34d399]' : 'text-[#64748b]'}`}
              aria-hidden="true"
            />
            <span>{telemetry.niceCertified ? '100% Nice List Certified' : 'Visit Nice Meter in Courtyard'}</span>
          </div>

          <div className="flex items-center gap-2">
            {!allLetters && (
              <button
                type="button"
                onClick={() => {
                  onRequestHint();
                  onClose();
                }}
                className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/14 px-3.5 text-xs font-semibold text-[#fde68a]"
              >
                <Lightbulb className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                <span>Next Letter Hint</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rf-cta-luminous inline-flex min-h-[38px] items-center rounded-full bg-gradient-to-r from-[#7dd3fc] to-[#38bdf8] px-4 text-xs font-bold text-[#050814]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
