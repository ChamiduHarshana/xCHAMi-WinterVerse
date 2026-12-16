import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  KeyRound,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DEFAULT_ADMIN_ACCESS_CODE,
  DEFAULT_VIP_ACCESS_CODE,
  PARK_CREATOR_INFO,
  type ParkCountdownConfig,
  type ParkGreeting,
} from '../park/types';
import { useWinterversePreferences } from '../context/WinterversePreferencesContext';
import type { LocalSongState } from '../park/useLocalSong';
import { getCountdownParts } from '../park/visitorStorage';
import { LandingSnowCanvas } from './ParkPreviewArtwork';

interface CountdownLockScreenProps {
  config: ParkCountdownConfig;
  adminAccessCode?: string;
  greeting: ParkGreeting | null;
  song: LocalSongState;
  showPreviewReturn?: boolean;
  onUnlockVipAccess: () => void;
  onUnlockSpecialAccess: () => void;
  onCountdownReached: () => void;
  onExitPreview?: () => void;
}

function padTwo(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export const CountdownLockScreen: React.FC<CountdownLockScreenProps> = ({
  config,
  adminAccessCode = DEFAULT_ADMIN_ACCESS_CODE,
  greeting,
  song,
  showPreviewReturn = false,
  onUnlockVipAccess,
  onUnlockSpecialAccess,
  onCountdownReached,
  onExitPreview,
}) => {
  const { language, toggleLanguage, t } = useWinterversePreferences();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [accessCodeInput, setAccessCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [vipSuccessMsg, setVipSuccessMsg] = useState<string | null>(null);
  const [shakeCard, setShakeCard] = useState(false);

  const triggerShake = () => {
    setShakeCard(false);
    window.requestAnimationFrame(() => setShakeCard(true));
  };

  useEffect(() => {
    if (!shakeCard) return;
    const t = window.setTimeout(() => setShakeCard(false), 520);
    return () => window.clearTimeout(t);
  }, [shakeCard]);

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

    const trimmedCode = accessCodeInput.trim();
    if (!trimmedCode) {
      setVipSuccessMsg(null);
      setErrorMsg('Please enter your VIP access code.');
      triggerShake();
      document.getElementById('vip-access-code-input')?.focus();
      return;
    }

    const expectedAdminCode = (adminAccessCode || DEFAULT_ADMIN_ACCESS_CODE).trim();
    if (trimmedCode === expectedAdminCode) {
      setErrorMsg(null);
      setVipSuccessMsg(null);
      setAccessCodeInput('');
      onUnlockSpecialAccess();
      return;
    }

    const expectedVipCode = (config.vipAccessCode || DEFAULT_VIP_ACCESS_CODE).trim();
    if (expectedVipCode && trimmedCode.toLowerCase() === expectedVipCode.toLowerCase()) {
      setErrorMsg(null);
      setVipSuccessMsg('VIP access verified — unlocking early entry...');
      setAccessCodeInput('');
      onUnlockVipAccess();
      return;
    }

    setVipSuccessMsg(null);
    setErrorMsg('Invalid access code. Please check your invitation code and try again.');
    triggerShake();
    document.getElementById('vip-access-code-input')?.focus();
  };

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden touch-pan-y bg-[#030610] text-[#f8fafc] select-text">
      <LandingSnowCanvas />

      <div
        className="relative z-10 mx-auto flex min-h-full max-w-5xl flex-col justify-between px-3.5 sm:px-6"
        style={{
          paddingTop: 'max(0.85rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.875rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.875rem, env(safe-area-inset-right))',
        }}
      >
        <header className="rf-glass-pill rf-fairy-strand flex items-center justify-between gap-2.5 rounded-full px-4 py-2.5 sm:px-5">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="font-display text-lg sm:text-2xl font-bold tracking-tight text-[#f8fafc] whitespace-nowrap truncate">
              Christmas Park VR
            </span>
            <span className="hidden sm:inline font-mono-num text-[10px] uppercase tracking-[0.2em] text-[#94a3b8] shrink-0">
              / {PARK_CREATOR_INFO.studioName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t('languageLabel')}
              className="rf-control-btn inline-flex min-h-[40px] items-center rounded-full px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#e0f2fe] whitespace-nowrap"
            >
              {language === 'en' ? 'සිං' : 'EN'}
            </button>

            {showPreviewReturn && onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#67e8f9]/45 bg-[#67e8f9]/14 px-3.5 py-1.5 text-xs font-semibold text-[#bae6fd] whitespace-nowrap"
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
                  <span>{t('musicOn')}</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
                  <span>{t('playMusic')}</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="my-auto flex w-full flex-col items-center gap-5 py-5 sm:py-7">
          {greeting && (greeting.recipient || greeting.sender || greeting.wish) && (
            <div
              className="rf-glass-panel w-full max-w-2xl rounded-[22px] px-4 py-3 text-center"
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

          {/* Gel Glass December 23 Countdown Stage */}
          <section
            aria-label="Opening countdown"
            className="rf-glass-panel rf-modal-enter relative w-full max-w-2xl overflow-hidden rounded-[28px] p-5 sm:p-8 text-center"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 inset-x-0 h-44 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,209,102,0.14),rgba(103,232,249,0.10)_50%,transparent_76%)]"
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

              {/* Plush Gel Glass Countdown Capsules */}
              <div className="rf-gel-well grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-[22px] p-2.5 sm:p-3">
                {[
                  {
                    label: 'Days',
                    value: padTwo(parts.days),
                    accent: 'text-[#ffd166]',
                    glow: 'from-[#ffd166]/14 via-transparent to-transparent',
                  },
                  {
                    label: 'Hours',
                    value: padTwo(parts.hours),
                    accent: 'text-[#67e8f9]',
                    glow: 'from-[#67e8f9]/14 via-transparent to-transparent',
                  },
                  {
                    label: 'Minutes',
                    value: padTwo(parts.minutes),
                    accent: 'text-[#34d399]',
                    glow: 'from-[#34d399]/14 via-transparent to-transparent',
                  },
                  {
                    label: 'Seconds',
                    value: padTwo(parts.seconds),
                    accent: 'text-[#f8fafc]',
                    glow: 'from-white/12 via-transparent to-transparent',
                  },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className={`rf-spatial-card relative overflow-hidden rounded-[16px] bg-gradient-to-b ${unit.glow} px-2 py-3 sm:px-3 sm:py-4`}
                  >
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

          {/* Pre Login for VIP Members Gel Card */}
          <form
            id="vip-prelogin-card"
            onSubmit={handleSubmit}
            noValidate
            className={`rf-glass-panel relative w-full max-w-md overflow-hidden rounded-[28px] p-5 sm:p-6 ${
              shakeCard ? 'rf-ring-shake' : ''
            }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 inset-x-0 h-36 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,209,102,0.12),rgba(103,232,249,0.09)_50%,transparent_76%)]"
            />

            <div className="relative space-y-4">
              <div className="flex items-end justify-between gap-2 pb-1">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#ffd166]">
                    <KeyRound className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                    <span>North Pole Pass</span>
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc]">
                    {t('vipPreLoginTitle')}
                  </h2>
                </div>
                <span className="font-mono-num text-[10.5px] uppercase tracking-wider text-[#94a3b8] shrink-0">
                  Priority Entry
                </span>
              </div>

              <div className="rf-gel-divider" />

              <p className="text-xs leading-relaxed text-[#cbd5e1]">
                Have a VIP invitation? Enter your access code below for early entry into Christmas Park VR.
              </p>

              <div>
                <label
                  htmlFor="vip-access-code-input"
                  className="mb-1.5 block text-xs font-medium text-[#e0f2fe]"
                >
                  Access Code
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#ffd166]"
                    aria-hidden="true"
                  />
                  <input
                    id="vip-access-code-input"
                    type="text"
                    maxLength={32}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={accessCodeInput}
                    onChange={(e) => {
                      setAccessCodeInput(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                      if (vipSuccessMsg) setVipSuccessMsg(null);
                    }}
                    placeholder="Enter access code"
                    className="rf-input min-h-[48px] w-full rounded-2xl border border-white/15 bg-[#030610]/80 py-2.5 pr-4 pl-10 font-mono-num text-sm tracking-wide text-[#f8fafc] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#64748b]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-2xl border border-[#fb7185]/45 bg-[#e11d48]/16 px-3.5 py-2.5 text-xs font-medium text-[#fecdd3] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                >
                  {errorMsg}
                </p>
              )}

              {vipSuccessMsg && (
                <p
                  role="status"
                  className="rounded-2xl border border-[#34d399]/45 bg-[#34d399]/16 px-3.5 py-2.5 text-xs font-medium text-[#a7f3d0] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                >
                  {vipSuccessMsg}
                </p>
              )}

              <button
                type="submit"
                className="rf-cta-luminous flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#fbbf24] px-5 py-2.5 text-sm font-bold text-[#030610]"
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('vipUnlockBtn')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </form>
        </main>

        <footer className="py-3 text-center text-[11px] sm:text-xs text-[#94a3b8]">
          Crafted by {PARK_CREATOR_INFO.creatorName} · {PARK_CREATOR_INFO.studioName} · Saved locally in your browser
        </footer>
      </div>
    </div>
  );
};
