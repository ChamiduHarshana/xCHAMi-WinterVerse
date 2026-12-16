import React from 'react';
import { Award, Check, RotateCcw, X } from 'lucide-react';
import { PASSPORT_STAMPS, type PassportState } from '../park/types';

interface HolidayPassportModalProps {
  visitorName: string;
  passportState: PassportState;
  masterSantaHelper?: boolean;
  onResetPassport: () => void;
  onClose: () => void;
}

export const HolidayPassportModal: React.FC<HolidayPassportModalProps> = ({
  visitorName,
  passportState,
  masterSantaHelper = false,
  onResetPassport,
  onClose,
}) => {
  const earnedCount = PASSPORT_STAMPS.filter((s) => Boolean(passportState.stamps[s.id])).length;
  const pct = Math.round((earnedCount / PASSPORT_STAMPS.length) * 100);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/74 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
      role="dialog"
      aria-modal="true"
      aria-label="Digital Holiday Passport"
    >
      <div className="rf-glass-panel rf-modal-enter my-auto w-full max-w-lg rounded-[28px] border-[#fbbf24]/38 p-5 sm:p-6 text-[#f8fafc]">
        <div className="mb-3 flex items-start justify-between gap-3 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="rf-gel-orb flex h-9 w-9 items-center justify-center rounded-2xl border border-[#fbbf24]/45">
              <Award className="h-4.5 w-4.5 text-[#fbbf24]" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#fde68a]">
                2027 Digital Holiday Passport
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                {visitorName.trim() ? `${visitorName.trim()}'s Passport` : 'Explorer Passport'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Holiday Passport"
            className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rf-gel-divider mb-3.5" />

        {/* Master Santa Helper Badge Banner */}
        <div
          className={`rf-gel-well mb-3.5 flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs ${
            masterSantaHelper
              ? 'border-[#fbbf24]/55 bg-gradient-to-r from-[#fbbf24]/16 via-transparent to-[#34d399]/14 text-[#fde68a]'
              : 'text-[#94a3b8]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Award
              className={`h-4 w-4 shrink-0 ${masterSantaHelper ? 'text-[#fbbf24]' : 'text-[#64748b]'}`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-semibold text-[#f8fafc] truncate">
                {masterSantaHelper ? 'Master Santa Helper Unlocked!' : 'Master Santa Helper Badge'}
              </p>
              <p className="text-[11px] text-[#cbd5e1] truncate">
                {masterSantaHelper
                  ? 'Delivered 3+ sleigh parachute gifts onto snowy cabin chimneys'
                  : 'Land 3 gifts in cabin chimneys during the Sleigh Gift-Drop challenge'}
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono-num text-[10px] font-bold ${
              masterSantaHelper
                ? 'bg-[#fbbf24] text-[#050814]'
                : 'border border-white/15 text-[#94a3b8]'
            }`}
          >
            {masterSantaHelper ? 'EARNED' : '0/3'}
          </span>
        </div>

        {/* Completion Progress Bar */}
        <div className="mb-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-[#cbd5e1]">
              Signature Landmark Stamps Collected
            </span>
            <span className="font-mono-num font-bold text-[#fde68a]">
              {earnedCount} / {PASSPORT_STAMPS.length} ({pct}%)
            </span>
          </div>
          <div className="rf-gel-well h-2.5 w-full overflow-hidden rounded-full p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7dd3fc] via-[#fbbf24] to-[#34d399] shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)] transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* 8-Stamp Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[46dvh] overflow-y-auto pr-0.5">
          {PASSPORT_STAMPS.map((stamp) => {
            const stampedAt = passportState.stamps[stamp.id];
            const earned = Boolean(stampedAt);
            return (
              <div
                key={stamp.id}
                className={`rf-gel-well flex items-start gap-2.5 rounded-2xl p-3 transition-colors ${
                  earned
                    ? 'border-[#34d399]/45 bg-[#34d399]/12'
                    : 'opacity-75'
                }`}
              >
                <span
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
                  style={{
                    borderColor: earned ? stamp.accent : 'rgba(255,255,255,0.18)',
                    backgroundColor: earned ? `${stamp.accent}26` : 'rgba(255,255,255,0.04)',
                    color: earned ? stamp.accent : '#64748b',
                  }}
                >
                  {earned ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : '·'}
                </span>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#f8fafc] truncate">{stamp.title}</p>
                  <p className="text-[11px] text-[#94a3b8] leading-snug">{stamp.subtitle}</p>
                  {earned && stampedAt && (
                    <p className="mt-1 font-mono-num text-[10px] text-[#a7f3d0]">
                      Stamped · {new Date(stampedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-white/10">
          {earnedCount > 0 ? (
            <button
              type="button"
              onClick={onResetPassport}
              className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs text-[#94a3b8] hover:text-[#f8fafc]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Stamps</span>
            </button>
          ) : (
            <span className="text-[11px] text-[#94a3b8]">Explore landmarks to stamp automatically</span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rf-cta-luminous inline-flex min-h-[38px] items-center rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 text-xs font-bold text-[#050814]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
