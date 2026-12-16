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

    if (
      trimmedName.toLowerCase() === 'chamidu' &&
      (trimmedPhone === '1975' || trimmedPhone === '3522')
    ) {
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
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden touch-pan-y bg-[#030610] text-[#f8fafc] select-text">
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
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.08] py-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc] whitespace-nowrap shrink-0">
              Christmas Park VR
            </span>
            <span className="hidden sm:inline font-mono-num text-[10px] uppercase tracking-[0.2em] text-[#94a3b8]">
              / {PARK_CREATOR_INFO.studioName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showPreviewReturn && onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#67e8f9]/45 bg-[#67e8f9]/12 px-3.5 py-1.5 text-xs font-semibold text-[#bae6fd] whitespace-nowrap"
              >
                <span>Exit Preview</span>
              </button>
            )}

            <button
              type="button"
              data-audio-toggle="true"
              onClick={song.togglePlay}
              aria-pressed={song.isPlaying}
              className="rf-control-btn inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap shrink-0"
            >
              {song.isPlaying ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                  <span>Music On</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
                  <span>Play Music</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="my-auto flex w-full flex-col items-center gap-6 py-5 sm:py-8">
          {greeting && (greeting.recipient || greeting.sender || greeting.wish) && (
            <div
              className="rf-glass-panel w-full max-w-2xl rounded-2xl border px-4 py-3 text-center"
              style={{
                borderColor: `${greeting.accent || '#fbbf24'}44`,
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

          {/* Editorial Obsidian December 23 Countdown Stage */}
          <section
            aria-label="Opening countdown"
            className="rf-glass-panel rf-modal-enter relative w-full max-w-2xl overflow-hidden rounded-[22px] p-5 sm:p-8 text-center"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 inset-x-0 h-44 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,209,102,0.12),rgba(103,232,249,0.08)_50%,transparent_76%)]"
            />

            <div className="relative space-y-5">
              <div className="inline-flex items-center justify-center gap-2 font-mono-num text-[11px] font-semibold tracking-[0.2em] text-[#ffd166] uppercase">
                <Calendar className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                <span>Opening {targetDateLabel}</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="text-[#94a3b8]">2027 Season</span>
              </div>

              <h1
                className="font-display font-bold leading-[1.04] tracking-tight text-[#f8fafc] text-balance"
                style={{ fontSize: 'clamp(2rem, 4.5vw, 3.25rem)' }}
              >
                {config.headline}
              </h1>

              <p className="mx-auto max-w-lg text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                {config.subtext}
              </p>

              {/* Architectural Hairline Countdown Matrix */}
              <div className="grid grid-cols-4 divide-x divide-white/10 overflow-hidden rounded-2xl border border-white/12 bg-[#030610]/70">
                {[
                  { label: 'Days', value: padTwo(parts.days), accent: 'text-[#ffd166]' },
                  { label: 'Hours', value: padTwo(parts.hours), accent: 'text-[#67e8f9]' },
                  { label: 'Minutes', value: padTwo(parts.minutes), accent: 'text-[#34d399]' },
                  { label: 'Seconds', value: padTwo(parts.seconds), accent: 'text-[#f8fafc]' },
                ].map((unit) => (
                  <div key={unit.label} className="px-2 py-3.5 sm:px-4 sm:py-5">
                    <p
                      className={`font-mono-num text-2xl sm:text-4xl font-bold tracking-tight ${unit.accent}`}
                    >
                      {unit.value}
                    </p>
                    <p className="mt-1 font-mono-num text-[9.5px] sm:text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#94a3b8]">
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
            className="rf-glass-panel relative w-full max-w-md overflow-hidden rounded-[22px] p-5 sm:p-6"
          >
            <div className="space-y-4">
              <div className="flex items-end justify-between gap-2 border-b border-white/[0.08] pb-3.5">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#34d399]">
                    <Trees className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>North Pole Pass</span>
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc]">
                    Visitor Check-In
                  </h2>
                </div>
                <span className="font-mono-num text-[10.5px] uppercase tracking-wider text-[#94a3b8]">
                  Early Access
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
                      className="rf-input min-h-[46px] w-full rounded-xl border border-white/14 bg-[#030610]/85 py-2.5 pr-10 pl-10 text-sm text-[#f8fafc] placeholder:text-[#64748b]"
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
                      className="rf-input min-h-[46px] w-full rounded-xl border border-white/14 bg-[#030610]/85 py-2.5 pr-10 pl-10 font-mono-num text-sm text-[#f8fafc] placeholder:font-sans placeholder:text-[#64748b]"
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
                            ? 'border-[#67e8f9]/70 bg-white/[0.10] text-[#f8fafc]'
                            : 'border-white/10 bg-white/[0.03] text-[#cbd5e1] hover:bg-white/[0.07]'
                        }`}
                      >
                        <span
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/40"
                          style={{ backgroundColor: sw.color }}
                        >
                          {chosen && (
                            <Check className="h-2.5 w-2.5 text-[#030610] stroke-[3]" aria-hidden="true" />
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
                  className="rounded-xl border border-[#fb7185]/40 bg-[#e11d48]/14 px-3.5 py-2 text-xs font-medium text-[#fecdd3]"
                >
                  {errorMsg}
                </p>
              )}

              {reservedBanner && (
                <p
                  role="status"
                  className="rounded-xl border border-[#34d399]/40 bg-[#34d399]/14 px-3.5 py-2.5 text-xs font-medium text-[#a7f3d0]"
                >
                  {reservedBanner}
                </p>
              )}

              <button
                type="submit"
                className="rf-cta-luminous flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#fbbf24] px-5 py-2.5 text-sm font-bold text-[#030610] shadow-[0_12px_30px_rgba(245,158,11,0.28)]"
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Reserve Entry Pass</span>
              </button>
            </div>
          </form>
        </main>

        <footer className="border-t border-white/[0.08] py-3 text-center text-[11px] sm:text-xs text-[#94a3b8]">
          Crafted by {PARK_CREATOR_INFO.creatorName} · {PARK_CREATOR_INFO.studioName} · Saved locally in your browser
        </footer>
      </div>
    </div>
  );
};
