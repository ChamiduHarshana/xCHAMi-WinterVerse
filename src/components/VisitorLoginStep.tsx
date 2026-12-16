import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Phone,
  RotateCcw,
  Sparkles,
  Trees,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HAT_SCARF_SWATCHES, type ParkGreeting } from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';
import { isValidPhoneInput } from '../park/visitorStorage';
import { LandingSnowCanvas } from './ParkPreviewArtwork';

interface VisitorLoginStepProps {
  visitorName: string;
  visitorPhone: string;
  initialHatScarfColor?: string;
  greeting: ParkGreeting | null;
  song: LocalSongState;
  onLoginSuccess: (details: {
    name: string;
    phone: string;
    hatScarfColor: string;
    hatScarfHex: number;
  }) => void;
  onContinueAsGuest: () => void;
  onAdminLogin?: () => void;
}

const SWATCH_DISPLAY_LABEL: Record<string, string> = {
  'holly-red': 'Holly Red',
  'ice-blue': 'Glacier Blue',
  'pine-emerald': 'Pine Emerald',
  'warm-gold': 'Fairy Gold',
};

export const VisitorLoginStep: React.FC<VisitorLoginStepProps> = ({
  visitorName,
  visitorPhone,
  initialHatScarfColor,
  greeting,
  song,
  onLoginSuccess,
  onContinueAsGuest,
  onAdminLogin,
}) => {
  const [nameInput, setNameInput] = useState(visitorName);
  const [phoneInput, setPhoneInput] = useState(visitorPhone);
  const [selectedScarfId, setSelectedScarfId] = useState(() => {
    const matched = HAT_SCARF_SWATCHES.find((sw) => sw.color === initialHatScarfColor);
    return matched ? matched.id : HAT_SCARF_SWATCHES[0].id;
  });
  const [switchedUser, setSwitchedUser] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(visitorName);
    setPhoneInput(visitorPhone);
    setSwitchedUser(false);
  }, [visitorName, visitorPhone]);

  useEffect(() => {
    if (!initialHatScarfColor) return;
    const matched = HAT_SCARF_SWATCHES.find((sw) => sw.color === initialHatScarfColor);
    if (matched) setSelectedScarfId(matched.id);
  }, [initialHatScarfColor]);

  const activeScarf =
    HAT_SCARF_SWATCHES.find((sw) => sw.id === selectedScarfId) || HAT_SCARF_SWATCHES[0];

  const trimmedName = nameInput.trim();
  const trimmedPhone = phoneInput.trim();
  const nameValid = trimmedName.length >= 2;
  const phoneValid = isValidPhoneInput(trimmedPhone);
  const hasSavedVisitor = visitorName.trim().length > 0 && !switchedUser;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    song.unlockPlay();

    if (
      onAdminLogin &&
      trimmedName.toLowerCase() === 'chamidu' &&
      (trimmedPhone === '1975' || trimmedPhone === '3522')
    ) {
      setErrorMsg(null);
      onAdminLogin();
      return;
    }

    if (!trimmedName) {
      setErrorMsg('Please enter your name, or choose Continue as Guest.');
      document.getElementById('visitor-name-input')?.focus();
      return;
    }

    if (!isValidPhoneInput(trimmedPhone)) {
      setErrorMsg('Please enter a valid phone number (6–16 digits), or choose Continue as Guest.');
      document.getElementById('visitor-phone-input')?.focus();
      return;
    }

    setErrorMsg(null);
    onLoginSuccess({
      name: trimmedName,
      phone: trimmedPhone,
      hatScarfColor: activeScarf.color,
      hatScarfHex: activeScarf.hex,
    });
  };

  const handleGuest = () => {
    setErrorMsg(null);
    song.unlockPlay();
    onContinueAsGuest();
  };

  const handleSwitchVisitor = () => {
    setSwitchedUser(true);
    setNameInput('');
    setPhoneInput('');
    setErrorMsg(null);
    window.setTimeout(() => {
      document.getElementById('visitor-name-input')?.focus();
    }, 30);
  };

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden touch-pan-y bg-[#030610] text-[#f8fafc] select-text">
      {/* Live Nocturnal Snowing & Bokeh Fairy Lights Backdrop */}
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
        {/* Minimal Quiet Top Row */}
        <header className="flex items-center justify-between gap-4 border-b border-white/[0.08] py-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc] whitespace-nowrap shrink-0">
              Christmas Park VR
            </span>
            <span className="hidden sm:inline font-mono-num text-[10px] uppercase tracking-[0.2em] text-[#94a3b8]">
              / 2027 Edition
            </span>
          </div>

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
        </header>

        {/* Centered Compact "North Pole Entry Pass" Editorial Obsidian Card */}
        <main className="my-auto flex w-full flex-col items-center py-6 sm:py-9">
          {greeting && (greeting.recipient || greeting.sender || greeting.wish) && (
            <div
              className="rf-glass-panel mb-4 w-full max-w-md rounded-2xl border px-4 py-3 text-center"
              style={{
                borderColor: `${greeting.accent || '#fbbf24'}44`,
              }}
            >
              <p className="text-xs sm:text-sm font-semibold text-[#ffd166]">
                {greeting.sender ? `Invited by ${greeting.sender} ✨` : 'Personal Christmas Park Invitation ✨'}
                {greeting.recipient ? ` · For ${greeting.recipient}` : ''}
              </p>
              {(greeting.wish || greeting.note) && (
                <p className="mt-0.5 text-xs italic text-[#e0f2fe]">
                  &ldquo;{greeting.wish || greeting.note}&rdquo;
                </p>
              )}
            </div>
          )}

          <form
            id="visitor-login-card"
            onSubmit={handleSubmit}
            noValidate
            className="rf-glass-panel rf-modal-enter relative w-full max-w-md overflow-hidden rounded-[22px] p-5 sm:p-7"
          >
            {/* Subtle Ambient Holiday Specular Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 inset-x-0 h-40 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,209,102,0.12),rgba(103,232,249,0.08)_48%,transparent_76%)]"
            />

            <div className="relative">
              {/* Top Seasonal Kicker (No Pill) */}
              <div className="inline-flex items-center gap-2 font-mono-num text-[10.5px] font-semibold tracking-[0.2em] text-[#ffd166] uppercase">
                <Trees className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                <span>North Pole Pass</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="text-[#94a3b8]">2027</span>
              </div>

              <h1 className="font-display mt-2.5 text-3xl sm:text-[2.35rem] font-bold leading-[1.06] tracking-tight text-[#f8fafc] text-balance">
                North Pole Entry Pass
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Check in to personalize your winter scarf accent, Giant Gift reveal, and 2027 sleigh ticket.
              </p>

              {/* Returning Visitor Quick-Fill Notice */}
              {hasSavedVisitor && (
                <div className="mt-4 flex items-center justify-between gap-2 border-y border-white/10 py-2.5 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Check className="h-4 w-4 shrink-0 text-[#34d399]" aria-hidden="true" />
                    <span className="truncate text-[#e0f2fe]">
                      Saved pass:{' '}
                      <strong className="font-semibold text-[#f8fafc]">{visitorName}</strong>
                      {visitorPhone ? (
                        <span className="font-mono-num text-[#94a3b8]"> · {visitorPhone}</span>
                      ) : null}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSwitchVisitor}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#67e8f9] hover:bg-white/[0.07] whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Switch</span>
                  </button>
                </div>
              )}

              {/* Check-In Inputs */}
              <div className="mt-5 space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="visitor-name-input"
                      className="text-xs font-medium text-[#e0f2fe]"
                    >
                      Visitor Name
                    </label>
                    <span className="text-[11px] text-[#94a3b8]">Printed on your pass</span>
                  </div>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#67e8f9]"
                      aria-hidden="true"
                    />
                    <input
                      id="visitor-name-input"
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
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="visitor-phone-input"
                      className="text-xs font-medium text-[#e0f2fe]"
                    >
                      Phone Number
                    </label>
                    <span
                      className={`font-mono-num text-[11px] ${
                        phoneValid ? 'text-[#34d399]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {phoneValid ? 'Ready' : 'Numeric pass ID'}
                    </span>
                  </div>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#ffd166]"
                      aria-hidden="true"
                    />
                    <input
                      id="visitor-phone-input"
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

                {/* Winter Scarf / Hat Accent Color Selector */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#e0f2fe]">
                      Winter Scarf &amp; Hat Accent
                    </span>
                    <span className="text-[11px] text-[#94a3b8]">
                      {SWATCH_DISPLAY_LABEL[activeScarf.id] || activeScarf.label}
                    </span>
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
                          className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-medium transition-all ${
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
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="mt-3.5 rounded-xl border border-[#fb7185]/40 bg-[#e11d48]/14 px-3.5 py-2 text-xs font-medium text-[#fecdd3]"
                >
                  {errorMsg}
                </p>
              )}

              {/* Primary Glowing Gold CTA + Guest Escape */}
              <div className="mt-6 space-y-2.5">
                <button
                  type="submit"
                  className="rf-cta-luminous flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#fbbf24] px-5 py-2.5 text-sm sm:text-base font-bold text-[#030610] shadow-[0_12px_30px_rgba(245,158,11,0.28)]"
                >
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Continue to Park</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleGuest}
                  className="rf-control-btn flex min-h-[44px] w-full items-center justify-center rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-[#cbd5e1]"
                >
                  Continue as Guest
                </button>
              </div>
            </div>
          </form>
        </main>

        <footer className="border-t border-white/[0.08] py-3 text-center text-[11px] sm:text-xs text-[#94a3b8]">
          Crafted by Chamidu Harshana · xCHAMi STUDIO · Saved locally in your browser
        </footer>
      </div>
    </div>
  );
};
