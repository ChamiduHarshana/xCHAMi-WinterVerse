import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  Lock,
  ShieldCheck,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { useWinterversePreferences } from '../context/WinterversePreferencesContext';
import { buildSandboxedAdSrcDoc } from '../park/adBannerSandbox';
import type { DirectLinkUnlockProgress } from '../park/types';
import type { DirectLinkVerificationPhase } from '../park/useDirectLinkUnlock';

interface HomeDirectLinkUnlockCardProps {
  progress: DirectLinkUnlockProgress;
  requireUnlockForPark: boolean;
  safeDirectLinkUrl: string;
  safeDirectLinkUrls?: [string, string, string];
  verificationPhase: DirectLinkVerificationPhase;
  countdownSec: number;
  countdownProgress: number;
  noUrlNotice: boolean;
  awaitingFallbackReady: boolean;
  highlightPulse?: boolean;
  isAdminMode?: boolean;
  onDirectLinkClick: () => void;
  onTriggerReturnVerification: () => void;
  onCancelPendingStep: () => void;
  onEnterParkUnlocked: () => void;
}

export const HomeDirectLinkUnlockCard: React.FC<HomeDirectLinkUnlockCardProps> = ({
  progress,
  requireUnlockForPark,
  safeDirectLinkUrl,
  safeDirectLinkUrls,
  verificationPhase,
  countdownSec,
  countdownProgress,
  noUrlNotice,
  awaitingFallbackReady,
  highlightPulse = false,
  isAdminMode = false,
  onDirectLinkClick,
  onTriggerReturnVerification,
  onCancelPendingStep,
  onEnterParkUnlocked,
}) => {
  const { t } = useWinterversePreferences();
  const adsDone = Math.max(0, Math.min(3, progress.adsCompleted));
  const isUnlocked = progress.lifetimeParkUnlocked || adsDone >= 3;
  const isVerifying = verificationPhase === 'verifying';
  const isAwaitingReturn = verificationPhase === 'awaiting_return';

  const statusHeadline = (() => {
    if (isUnlocked) {
      return 'Lifetime Park Access Unlocked (3/3)';
    }
    if (isVerifying) {
      return `${t('directLinkVerifying')}… ${countdownSec}s`;
    }
    if (isAwaitingReturn) {
      return t('directLinkWaitingReturn');
    }
    if (noUrlNotice) {
      return t('directLinkNoUrlNotice');
    }
    if (progress.lastStepMessage) {
      return `${progress.lastStepMessage} — ${3 - adsDone} ${3 - adsDone === 1 ? 'step' : 'steps'} left for Lifetime Park Access`;
    }
    return requireUnlockForPark
      ? t('directLinkCardSubtitle')
      : t('directLinkOptionalSubtitle');
  })();

  const progressLabel = isUnlocked ? t('directLinkUnlockedLabel') : `${adsDone}/3`;
  const ringCircumference = 2 * Math.PI * 18;
  const ringOffset = ringCircumference * (1 - Math.max(0, Math.min(1, countdownProgress)));

  return (
    <section
      id="direct-link-unlock"
      aria-label="Lifetime Park Access Direct Link Progress"
      className="lg:col-span-12 min-w-0"
    >
      <div
        className={`rf-glass-panel rf-spatial-card relative overflow-hidden rounded-[28px] p-4 sm:p-5 transition-all duration-300 ${
          isUnlocked
            ? 'border-[#34d399]/50'
            : highlightPulse
              ? 'border-[#ffd166] ring-2 ring-[#ffd166]/45 shadow-[0_0_32px_rgba(251,191,36,0.28)]'
              : 'border-[#7dd3fc]/32'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Step Status, 3-Step Visual Orbs & 5s Verification Feedback */}
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-display text-base sm:text-lg font-bold tracking-tight text-[#f8fafc]">
                {isUnlocked ? (
                  <Unlock className="h-4 w-4 text-[#34d399] shrink-0" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4 text-[#ffd166] shrink-0" aria-hidden="true" />
                )}
                <span>{t('directLinkCardTitle')}</span>
              </span>

              <span aria-hidden="true" className="text-white/25">
                ·
              </span>

              <span
                data-testid="direct-link-count"
                className={`font-mono-num text-xs font-bold tracking-wide ${
                  isUnlocked ? 'text-[#34d399]' : 'text-[#fde68a]'
                }`}
              >
                {progressLabel}
              </span>

              <span aria-hidden="true" className="text-white/25">
                ·
              </span>

              <span className="text-[11px] text-[#94a3b8]">
                {isUnlocked
                  ? 'Saved permanently in browser'
                  : requireUnlockForPark
                    ? '3 × 5s return verification'
                    : 'Gate Optional'}
              </span>

              {isAdminMode && !isUnlocked && (
                <>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7dd3fc]">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    <span>Admin Preview</span>
                  </span>
                </>
              )}
            </div>

            {/* 3-Step Progress Track + Orbs */}
            <div className="rf-gel-well flex flex-col sm:flex-row sm:items-center gap-3 rounded-[20px] px-3.5 py-2.5">
              <div className="flex items-center gap-2 shrink-0" aria-label={`Step progress ${adsDone} of 3`}>
                {[0, 1, 2].map((stepIdx) => {
                  const completed = adsDone > stepIdx;
                  const activeStep = !isUnlocked && adsDone === stepIdx;
                  return (
                    <React.Fragment key={stepIdx}>
                      <div
                        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-mono-num text-xs font-bold transition-all ${
                          completed
                            ? 'border-[#34d399]/75 bg-[#34d399]/22 text-[#a7f3d0] shadow-[0_0_16px_rgba(52,211,153,0.3)]'
                            : activeStep && isVerifying
                              ? 'border-[#67e8f9]/85 bg-[#67e8f9]/20 text-[#f8fafc] shadow-[0_0_18px_rgba(103,232,249,0.35)]'
                              : activeStep
                                ? 'border-[#ffd166]/65 bg-[#ffd166]/14 text-[#fde68a]'
                                : 'border-white/15 bg-white/[0.04] text-[#94a3b8]'
                        }`}
                      >
                        {activeStep && isVerifying ? (
                          <>
                            <svg
                              className="absolute inset-0 h-full w-full -rotate-90"
                              viewBox="0 0 42 42"
                              aria-hidden="true"
                            >
                              <circle
                                cx="21"
                                cy="21"
                                r="18"
                                fill="none"
                                stroke="rgba(103,232,249,0.2)"
                                strokeWidth="2.5"
                              />
                              <circle
                                cx="21"
                                cy="21"
                                r="18"
                                fill="none"
                                stroke="#67e8f9"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeDasharray={ringCircumference}
                                strokeDashoffset={ringOffset}
                              />
                            </svg>
                            <span className="relative z-10 font-mono-num text-xs font-bold text-[#e0f2fe]">
                              {countdownSec}
                            </span>
                          </>
                        ) : completed ? (
                          <Check className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                        ) : (
                          <span>{stepIdx + 1}</span>
                        )}
                      </div>

                      {stepIdx < 2 && (
                        <div className="h-1.5 w-6 sm:w-8 overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              adsDone > stepIdx
                                ? 'w-full bg-gradient-to-r from-[#34d399] to-[#67e8f9]'
                                : 'w-0 bg-[#67e8f9]'
                            }`}
                          />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              <p
                role="status"
                aria-live="polite"
                className={`min-w-0 flex-1 text-xs sm:text-[13px] leading-snug ${
                  isUnlocked
                    ? 'font-semibold text-[#a7f3d0]'
                    : noUrlNotice
                      ? 'font-medium text-[#fde68a]'
                      : isVerifying
                        ? 'font-semibold text-[#bae6fd]'
                        : 'text-[#cbd5e1]'
                }`}
              >
                {statusHeadline}
              </p>
            </div>

            {!safeDirectLinkUrl && !isUnlocked && (
              <p className="flex items-center gap-1.5 text-[11px] text-[#94a3b8]">
                <AlertCircle className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                <span>
                  {t('directLinkNoUrlNotice')}
                </span>
              </p>
            )}
          </div>

          {/* Right: Direct Link Action Button / Countdown Indicator / Unlocked CTA */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-2 shrink-0 lg:min-w-[232px]">
            {isUnlocked ? (
              <button
                type="button"
                onClick={onEnterParkUnlocked}
                className="rf-cta-luminous inline-flex min-h-[44px] w-full sm:w-auto lg:w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#34d399] via-[#67e8f9] to-[#ffd166] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#030610] whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('enterPark')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            ) : isVerifying ? (
              <div className="rf-gel-well inline-flex min-h-[44px] w-full sm:w-auto lg:w-full items-center justify-center gap-2 rounded-full border border-[#67e8f9]/55 bg-[#67e8f9]/14 px-5 py-2.5 text-xs font-bold text-[#e0f2fe] whitespace-nowrap">
                <Clock className="h-4 w-4 text-[#67e8f9] animate-spin shrink-0" aria-hidden="true" />
                <span className="font-mono-num">
                  Verifying… {countdownSec}s ({adsDone + 1}/3)
                </span>
              </div>
            ) : (
              <>
                {safeDirectLinkUrl ? (
                  <a
                    href={safeDirectLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onDirectLinkClick}
                    className="rf-cta-luminous inline-flex min-h-[44px] w-full sm:w-auto lg:w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#67e8f9] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#030610] whitespace-nowrap"
                  >
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {safeDirectLinkUrls &&
                      safeDirectLinkUrls.filter(Boolean).length > 1
                        ? `Direct Link ${adsDone + 1} (${adsDone + 1}/3)`
                        : `${t('directLinkBtn')} (${adsDone + 1}/3)`}
                    </span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onDirectLinkClick}
                    className="rf-control-btn inline-flex min-h-[44px] w-full sm:w-auto lg:w-full items-center justify-center gap-2 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/12 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#fde68a] whitespace-nowrap"
                  >
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {t('directLinkBtn')} ({adsDone}/3)
                    </span>
                  </button>
                )}

                {isAwaitingReturn && (
                  <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2">
                    {awaitingFallbackReady && (
                      <button
                        type="button"
                        onClick={onTriggerReturnVerification}
                        className="rf-control-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border-[#67e8f9]/55 bg-[#67e8f9]/16 px-3.5 py-1.5 text-[11px] font-semibold text-[#e0f2fe] whitespace-nowrap"
                      >
                        <Clock className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
                        <span>{t('directLinkVerifyNowFallback')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onCancelPendingStep}
                      className="text-[11px] font-medium text-[#94a3b8] underline-offset-4 hover:text-[#e0f2fe] hover:underline px-2 py-1"
                    >
                      Reset Pending
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

interface HomeAdSlotCardProps {
  homeAdEnabled: boolean;
  homeAdBannerHtml: string;
  safeDirectLinkUrl: string;
  onDirectLinkClick?: () => void;
}

export const HomeAdSlotCard: React.FC<HomeAdSlotCardProps> = ({
  homeAdEnabled,
  homeAdBannerHtml,
  safeDirectLinkUrl,
  onDirectLinkClick,
}) => {
  const { t } = useWinterversePreferences();
  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);
  const [bannerFallbackActive, setBannerFallbackActive] = React.useState(false);

  const trimmedBannerHtml = homeAdBannerHtml.trim();

  React.useEffect(() => {
    setBannerFallbackActive(false);
  }, [trimmedBannerHtml]);

  React.useEffect(() => {
    if (!trimmedBannerHtml) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: string } | null;
      if (data && data.type === 'xchami-ad-fallback') {
        setBannerFallbackActive(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [trimmedBannerHtml]);

  const srcDoc = React.useMemo(
    () => (trimmedBannerHtml ? buildSandboxedAdSrcDoc(trimmedBannerHtml) : ''),
    [trimmedBannerHtml],
  );

  if (!homeAdEnabled) return null;

  const showSandboxedBanner = Boolean(trimmedBannerHtml && !bannerFallbackActive);

  return (
    <section
      id="home-ad-slot"
      aria-label="Sponsored Home Page Ad Container"
      className="py-2 sm:py-4 min-w-0"
    >
      <div className="rf-glass-panel rf-spatial-card relative overflow-hidden rounded-[26px] border border-white/14 p-4 sm:p-5 min-h-[124px] sm:min-h-[136px] flex flex-col justify-center gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono-num uppercase tracking-[0.14em] text-[#94a3b8]">
            <span>{t('homeAdSlotKicker')}</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span className="text-[#7dd3fc]">xCHAMi STUDIO</span>
          </div>

          {safeDirectLinkUrl && (
            <a
              href={safeDirectLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onDirectLinkClick}
              className="rf-control-btn inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/12 px-4 py-1.5 text-xs font-semibold text-[#bae6fd] whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
              <span>{t('homeAdSlotCta')}</span>
            </a>
          )}
        </div>

        {showSandboxedBanner ? (
          <div className="rf-gel-well w-full min-h-[104px] overflow-hidden rounded-[18px] border border-white/10 bg-[#040814]/55 p-2 flex items-center justify-center">
            <iframe
              ref={iframeRef}
              title="Sponsored Advertisement Banner"
              sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer"
              srcDoc={srcDoc}
              className="w-full min-h-[96px] h-[110px] sm:h-[120px] border-0 bg-transparent"
            />
          </div>
        ) : (
          <div className="rf-gel-well flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[18px] border border-white/10 px-4 py-3.5 min-h-[76px]">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs sm:text-sm font-semibold text-[#f8fafc] truncate">
                {t('homeAdSlotTitle')}
              </p>
              <p className="text-[11.5px] text-[#cbd5e1] leading-snug">
                {bannerFallbackActive ? t('homeAdBlockedFallback') : t('homeAdSlotDesc')}
              </p>
            </div>

            {!safeDirectLinkUrl && (
              <span className="text-[11px] font-mono-num text-[#94a3b8] shrink-0">
                {t('homeAdSlotStandby')}
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

