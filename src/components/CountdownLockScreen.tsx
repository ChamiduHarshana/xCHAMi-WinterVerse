import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Phone,
  Sparkles,
  Trees,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  HAT_SCARF_SWATCHES,
  PARK_CREATOR_INFO,
  type ParkCountdownConfig,
  type ParkGreeting,
} from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';
import { getCountdownParts, isValidPhoneInput } from '../park/visitorStorage';
import { LandingSnowCanvas } from './ParkPreviewArtwork';

interface CountdownLockScreenProps {
  config: ParkCountdownConfig;
  visitorName: string;
  visitorPhone: string;
  initialHatScarfColor?: string;
  greeting: ParkGreeting | null;
  song: LocalSongState;
  showPreviewReturn?: boolean;
  onReservePass: (details: {
    name: string;
    phone: string;
    hatScarfColor: string;
    hatScarfHex: number;
  }) => void;
  onUnlockSpecialAccess: () => void;
  onCountdownReached: () => void;
  onExitPreview?: () => void;
}

const SWATCH_DISPLAY_LABEL: Record<string, string> = {
  'holly-red': 'Holly Red',
  'ice-blue': 'Glacier Blue',
  'pine-emerald': 'Pine Emerald',
  'warm-gold': 'Fairy Gold',
};

function padTwo(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export const CountdownLockScreen: React.FC<CountdownLockScreenProps> = ({
  config,
  visitorName,
  visitorPhone,
  initialHatScarfColor,
  greeting,
  song,
  showPreviewReturn = false,
  onReservePass,
  onUnlockSpecialAccess,
  onCountdownReached,
  onExitPreview,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [nameInput, setNameInput] = useState(visitorName);
  const [phoneInput, setPhoneInput] = useState(visitorPhone);
  const [selectedScarfId, setSelectedScarfId] = useState(() => {
    const matched = HAT_SCARF_SWATCHES.find((sw) => sw.color === initialHatScarfColor);
    return matched ? matched.id : HAT_SCARF_SWATCHES[0].id;
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reservedBanner, setReservedBanner] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      const nextNow = Date.now();
      setNowMs(nextNow);
      if (config.mode === 'auto' && !showPreviewReturn) {
        const parts = getCountdownParts(config, nextNow);
        if (parts.reached) {
          onCountdownReached();
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [config, showPreviewReturn, onCountdownReached]);

  const parts = getCountdownParts(config, nowMs);
  const activeScarf =
    HAT_SCARF_SWATCHES.find((sw) => sw.id === selectedScarfId) || HAT_SCARF_SWATCHES[0];

  const trimmedName = nameInput.trim();
  const trimmedPhone = phoneInput.trim();
  const nameValid = trimmedName.length >= 2;
  const phoneValid = isValidPhoneInput(trimmedPhone);

  const targetDateLabel = (() => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(parts.targetMs));
    } catch {
      return 'December 23';
    }
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    song.unlockPlay();

    if (trimmedName.toLowerCase() === 'chamidu' && trimmedPhone === '3522') {
      setErrorMsg(null);
      setReservedBanner(null);
      onUnlockSpecialAccess();
      return;
    }

    if (!trimmedName) {
      setErrorMsg('Please enter your name to reserve an early pass.');
      document.getElementById('countdown-visitor-name')?.focus();
      return;
    }

    if (!isValidPhoneInput(trimmedPhone)) {
      setErrorMsg('Please enter a valid phone number (6–16 digits) for your pass.');
      document.getElementById('countdown-visitor-phone')?.focus();
      return;
    }

    setErrorMsg(null);
    onReservePass({
      name: trimmedName,
      phone: trimmedPhone,
      hatScarfColor: activeScarf.color,
      hatScarfHex: activeScarf.hex,
    });
    setReservedBanner(
      `Pass reserved for ${trimmedName}! Come back on ${targetDateLabel} when the park gates open.`,
    );
  };

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden touch-pan-y bg-[#050a18] text-[#f8fafc] select-text">
      <LandingSnowCanvas />

      <div
        className="relative z-10 mx-auto flex min-h-full max-w-5xl flex-col justify-between px-4 sm:px-6"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        <header className="flex items-center justify-between gap-3 py-2">
          <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc] whitespace-nowrap shrink-0">
            Christmas Park VR
          </span>

          <div className="flex items-center gap-2 shrink-0">
            {showPreviewReturn && onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/14 px-3.5 py-1.5 text-xs font-semibold text-[#bae6fd] whitespace-nowrap"
              >
                <span>Exit Preview</span>
              </button>
            )}

            <button
              type="button"
              data-audio-toggle="true"
              onClick={song.togglePlay}
              aria-pressed={song.isPlaying}
              className="rf-control-btn inline-flex min-h-[42px] items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap shrink-0"
            >
              {song.isPlaying ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                  <span>Music On</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-[#cbd5e1]" aria-hidden="true" />
                  <span>Play Music</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="my-auto flex w-full flex-col items-center gap-5 py-4 sm:py-7">
          {greeting && (greeting.recipient || greeting.sender || greeting.wish) && (
            <div
              className="rf-glass-panel w-full max-w-2xl rounded-2xl border px-4 py-2.5 text-center"
              style={{
                borderColor: `${greeting.accent || '#fbbf24'}55`,
              }}
            >
              <p className="text-xs sm:text-sm font-semibold text-[#ffd166]">
                {greeting.sender
                  ? `Invited by ${greeting.sender} ✨`
                  : 'Personal Christmas Park Invitation ✨'}
                {greeting.recipient ? ` · For ${greeting.recipient}` : ''}
              </p>
              {(greeting.wish || greeting.note) && (
                <p className="mt-0.5 text-xs italic text-[#e0f2fe]">
                  &ldquo;{greeting.wish || greeting.note}&rdquo;
                </p>
              )}
            </div>
          )}

          {/* Sleek Dark-Glass December 23 Countdown Hero */}
          <section
            aria-label="Opening countdown"
            className="rf-glass-panel rf-modal-enter relative w-full max-w-2xl overflow-hidden rounded-[28px] p-5 sm:p-8 text-center"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 inset-x-0 h-48 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,209,102,0.18),rgba(103,232,249,0.12)_48%,transparent_76%)]"
            />

            <div className="relative space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#ffd166]/35 bg-[#ffd166]/10 px-3.5 py-1 text-[11px] font-semibold tracking-wider text-[#ffd166] uppercase">
                <Calendar className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                <span>Opening {targetDateLabel}</span>
              </div>

              <h1
                className="font-display font-bold leading-[1.06] tracking-tight text-[#f8fafc] text-balance"
                style={{ fontSize: 'clamp(1.9rem, 4.2vw, 3.1rem)' }}
              >
                {config.headline}
              </h1>

              <p className="mx-auto max-w-lg text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                {config.subtext}
              </p>

              {/* Live Days / Hours / Minutes / Seconds Grid */}
              <div className="grid grid-cols-4 gap-2 sm:gap-3.5 pt-2">
                {[
                  { label: 'Days', value: padTwo(parts.days), accent: 'text-[#ffd166]' },
                  { label: 'Hours', value: padTwo(parts.hours), accent: 'text-[#67e8f9]' },
                  { label: 'Minutes', value: padTwo(parts.minutes), accent: 'text-[#34d399]' },
                  { label: 'Seconds', value: padTwo(parts.seconds), accent: 'text-[#e0f2fe]' },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-2xl border border-white/14 bg-[#050a18]/72 px-2 py-3 sm:px-4 sm:py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                  >
                    <p
                      className={`font-mono-num text-2xl sm:text-4xl font-bold tracking-tight ${unit.accent}`}
                    >
                      {unit.value}
                    </p>
                    <p className="mt-1 text-[10px] sm:text-xs font-medium uppercase tracking-wider text-[#94a3b8]">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="inline-flex items-center gap-1.5 text-[11px] text-[#94a3b8]">
                <Clock className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                <span>Gates open automatically at 00:00 local time on December 23</span>
              </div>
            </div>
          </section>

          {/* Normal Visitor Entry / Early Check-In Card */}
          <form
            id="visitor-login-card"
            onSubmit={handleSubmit}
            noValidate
            className="rf-glass-panel relative w-full max-w-md overflow-hidden rounded-[26px] p-5 sm:p-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#34d399]">
                    <Trees className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>North Pole Pass</span>
                  </div>
                  <h2 className="font-display mt-0.5 text-2xl font-bold tracking-tight text-[#f8fafc]">
                    Visitor Check-In
                  </h2>
                </div>
                <span className="rounded-full border border-white/14 bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-[#cbd5e1]">
                  2027 Season
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#cbd5e1]">
                Reserve your personalized scarf color and holiday pass ahead of opening night.
              </p>

              <div className="space-y-3.5">
                <div>
                  <label
                    htmlFor="countdown-visitor-name"
                    className="mb-1.5 block text-xs font-medium text-[#e0f2fe]"
                  >
                    Visitor Name
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#67e8f9]"
                      aria-hidden="true"
                    />
                    <input
                      id="countdown-visitor-name"
                      type="text"
                      maxLength={48}
                      autoComplete="name"
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="Enter your name"
                      className="rf-input min-h-[46px] w-full rounded-2xl border border-white/18 bg-[#050a18]/75 py-2.5 pr-10 pl-10 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                    />
                    {nameValid && (
                      <Check
                        className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#34d399]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="countdown-visitor-phone"
                    className="mb-1.5 block text-xs font-medium text-[#e0f2fe]"
                  >
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#ffd166]"
                      aria-hidden="true"
                    />
                    <input
                      id="countdown-visitor-phone"
                      type="tel"
                      inputMode="tel"
                      maxLength={24}
                      autoComplete="tel"
                      value={phoneInput}
                      onChange={(e) => {
                        setPhoneInput(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="e.g. +94 77 123 4567"
                      className="rf-input min-h-[46px] w-full rounded-2xl border border-white/18 bg-[#050a18]/75 py-2.5 pr-10 pl-10 font-mono-num text-sm text-[#f8fafc] placeholder:font-sans placeholder:text-[#94a3b8]"
                    />
                    {phoneValid && (
                      <Check
                        className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#34d399]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HAT_SCARF_SWATCHES.map((sw) => {
                    const chosen = sw.id === activeScarf.id;
                    const label = SWATCH_DISPLAY_LABEL[sw.id] || sw.label;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setSelectedScarfId(sw.id)}
                        aria-pressed={chosen}
                        aria-label={`Select ${label} scarf accent`}
                        className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-medium transition-all ${
                          chosen
                            ? 'border-[#67e8f9]/75 bg-white/[0.11] text-[#f8fafc] shadow-[0_0_16px_rgba(103,232,249,0.18)]'
                            : 'border-white/14 bg-white/[0.04] text-[#cbd5e1] hover:bg-white/[0.08]'
                        }`}
                      >
                        <span
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/40 shadow-sm"
                          style={{ backgroundColor: sw.color }}
                        >
                          {chosen && (
                            <Check className="h-2.5 w-2.5 text-[#050a18] stroke-[3]" aria-hidden="true" />
                          )}
                        </span>
                        <span className="truncate">{label.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#fb7185]/40 bg-[#e11d48]/15 px-3.5 py-2 text-xs font-medium text-[#fecdd3]"
                >
                  {errorMsg}
                </p>
              )}

              {reservedBanner && (
                <p
                  role="status"
                  className="rounded-xl border border-[#34d399]/45 bg-[#34d399]/15 px-3.5 py-2.5 text-xs font-medium text-[#a7f3d0]"
                >
                  {reservedBanner}
                </p>
              )}

              <button
                type="submit"
                className="rf-cta-luminous flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#fbbf24] px-5 py-2.5 text-sm font-bold text-[#050a18] shadow-[0_14px_34px_rgba(245,158,11,0.32)]"
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Reserve Entry Pass</span>
              </button>
            </div>
          </form>
        </main>

        <footer className="py-2 text-center text-[11px] sm:text-xs text-[#94a3b8]">
          Crafted by {PARK_CREATOR_INFO.creatorName} · {PARK_CREATOR_INFO.studioName} · Saved locally in your browser
        </footer>
      </div>
    </div>
  );
};
