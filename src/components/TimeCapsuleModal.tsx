import React, { useEffect, useState } from 'react';
import {
  Clock,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { TIME_CAPSULE_UNLOCK_ISO, type TimeCapsuleEntry } from '../park/types';
import { isTimeCapsuleUnlocked } from '../park/visitorStorage';

export interface TimeCapsuleModalProps {
  isOpen: boolean;
  entry: TimeCapsuleEntry | null;
  visitorName: string;
  adminPreviewUnlock: boolean;
  onSealCapsule: (letter: string, author: string) => void;
  onResetCapsule: () => void;
  onClose: () => void;
}

function formatCountdownParts(targetIso: string, nowMs: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
} {
  const targetMs = Date.parse(targetIso || TIME_CAPSULE_UNLOCK_ISO);
  const diff = Math.max(0, (Number.isFinite(targetMs) ? targetMs : 0) - nowMs);
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, reached: false };
}

export const TimeCapsuleModal: React.FC<TimeCapsuleModalProps> = ({
  isOpen,
  entry,
  visitorName,
  adminPreviewUnlock,
  onSealCapsule,
  onResetCapsule,
  onClose,
}) => {
  const [draftLetter, setDraftLetter] = useState('');
  const [draftAuthor, setDraftAuthor] = useState(visitorName);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDraftAuthor(visitorName);
  }, [visitorName]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      return;
    }
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unlocked = isTimeCapsuleUnlocked(entry, adminPreviewUnlock);
  const countdown = formatCountdownParts(
    entry?.unlockAt || TIME_CAPSULE_UNLOCK_ISO,
    nowMs,
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLetter = draftLetter.trim();
    if (!cleanLetter) return;
    onSealCapsule(cleanLetter, draftAuthor.trim() || visitorName.trim() || 'Holiday Explorer');
    setDraftLetter('');
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#040711]/78 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y select-text"
      role="dialog"
      aria-modal="true"
      aria-label="2027 Crystal Time Capsule"
    >
      <div className="rf-glass-panel rf-modal-enter my-auto w-full max-w-lg rounded-[26px] border border-[#7dd3fc]/35 p-5 sm:p-6 text-[#f8fafc] shadow-2xl">
        {/* Header */}
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                unlocked
                  ? 'border-[#fbbf24]/55 bg-[#fbbf24]/20 text-[#fbbf24]'
                  : entry
                    ? 'border-[#7dd3fc]/50 bg-[#7dd3fc]/18 text-[#7dd3fc]'
                    : 'border-[#34d399]/45 bg-[#34d399]/16 text-[#34d399]'
              }`}
            >
              {unlocked ? (
                <Unlock className="h-5 w-5" aria-hidden="true" />
              ) : entry ? (
                <Lock className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#7dd3fc]">
                Crystal Monument · Opens Jan 1, 2027
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                2027 Time-Capsule Letter
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Time Capsule"
            className="rf-control-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Unsealed State — Compose & Seal */}
        {!entry && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Seal a private note, goal, or holiday wish inside the crystal monument. Your letter remains safely encrypted in this browser until{' '}
              <strong className="text-[#ffd166]">January 1, 2027 at midnight</strong>.
            </p>

            <div>
              <label
                htmlFor="capsule-author-input"
                className="mb-1.5 block text-xs font-medium text-[#e0f2fe]"
              >
                Signed By
              </label>
              <input
                id="capsule-author-input"
                type="text"
                maxLength={48}
                value={draftAuthor}
                onChange={(e) => setDraftAuthor(e.target.value)}
                placeholder="Your name"
                className="rf-input min-h-[42px] w-full rounded-xl border border-white/15 bg-[#050a18]/80 px-3.5 py-2 text-xs sm:text-sm text-[#f8fafc]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="capsule-letter-input"
                  className="font-medium text-[#e0f2fe]"
                >
                  Letter to Your 2027 Self
                </label>
                <span className="font-mono-num text-[11px] text-[#94a3b8]">
                  {draftLetter.length}/600
                </span>
              </div>
              <textarea
                id="capsule-letter-input"
                rows={4}
                maxLength={600}
                required
                value={draftLetter}
                onChange={(e) => setDraftLetter(e.target.value)}
                placeholder="Dear 2027 me — I hope you remember the winter lights tonight and..."
                className="rf-input w-full rounded-2xl border border-white/15 bg-[#050a18]/80 px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed text-[#f8fafc] placeholder:text-[#94a3b8]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rf-control-btn inline-flex min-h-[42px] items-center rounded-full px-4 text-xs font-medium text-[#cbd5e1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!draftLetter.trim()}
                className="rf-cta-luminous inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-[#7dd3fc] via-[#67e8f9] to-[#fbbf24] px-5 text-xs sm:text-sm font-bold text-[#050a18] disabled:opacity-45"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Seal Until Jan 1, 2027</span>
              </button>
            </div>
          </form>
        )}

        {/* Sealed & Locked State */}
        {entry && !unlocked && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#7dd3fc]/30 bg-[#050a18]/75 p-4 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#7dd3fc]/35 bg-[#7dd3fc]/14 px-3 py-1 text-[11px] font-semibold text-[#7dd3fc]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Crystal Vault Sealed</span>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                {[
                  { label: 'Days', value: countdown.days },
                  { label: 'Hours', value: countdown.hours },
                  { label: 'Mins', value: countdown.minutes },
                  { label: 'Secs', value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-xl border border-white/12 bg-white/[0.04] px-2 py-2.5"
                  >
                    <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#f8fafc]">
                      {String(unit.value).padStart(2, '0')}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#94a3b8]">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>

              <p className="text-xs text-[#cbd5e1]">
                Sealed by <strong className="text-[#ffd166]">{entry.author}</strong> on{' '}
                {new Date(entry.sealedAt).toLocaleDateString()}. Come back on{' '}
                <span className="text-[#a7f3d0]">January 1, 2027</span> to unseal and read your crystal letter!
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs text-[#94a3b8] hover:text-[#fecaca]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replace Letter</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetCapsule();
                      setConfirmReset(false);
                    }}
                    className="rounded-full bg-[#ff5a5f] px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    Erase &amp; Rewrite
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-[#e0f2fe]"
                  >
                    Keep Sealed
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="rf-cta-luminous inline-flex min-h-[40px] items-center rounded-full bg-gradient-to-r from-[#7dd3fc] to-[#38bdf8] px-5 text-xs font-bold text-[#050a18]"
              >
                Keep Exploring
              </button>
            </div>
          </div>
        )}

        {/* Unlocked State (Jan 1, 2027 or Admin Preview Unlock) */}
        {entry && unlocked && (
          <div className="space-y-4">
            {adminPreviewUnlock && !countdown.reached && (
              <div className="flex items-center gap-2 rounded-xl border border-[#fbbf24]/40 bg-[#fbbf24]/14 px-3 py-2 text-[11px] font-medium text-[#fde68a]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#fbbf24]" aria-hidden="true" />
                <span>Admin Preview Unlock Active — testing 2027 Crystal Letter reveal</span>
              </div>
            )}

            <div className="rounded-2xl border border-[#fbbf24]/45 bg-gradient-to-br from-[#fbbf24]/14 via-[#050a18]/80 to-[#34d399]/10 p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#fde68a]">
                <span className="font-semibold uppercase tracking-wider">
                  Happy New Year 2027
                </span>
                <span className="font-mono-num text-[#94a3b8]">
                  Sealed {new Date(entry.sealedAt).toLocaleDateString()}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-[#f8fafc]">
                &ldquo;{entry.letter}&rdquo;
              </p>
              <p className="pt-1 text-right text-xs font-semibold text-[#67e8f9]">
                — {entry.author}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onResetCapsule}
                className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs text-[#cbd5e1]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Write New Capsule</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-5 text-xs font-bold text-[#050a18]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Celebrate 2027</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
