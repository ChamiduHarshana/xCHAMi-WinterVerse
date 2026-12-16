import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_DIRECT_LINK_PROGRESS,
  type DirectLinkUnlockProgress,
} from './types';
import {
  loadDirectLinkUnlockProgress,
  resetDirectLinkUnlockProgress,
  sanitizeDirectLinkAdUrl,
  saveDirectLinkUnlockProgress,
} from './visitorStorage';

export type DirectLinkVerificationPhase = 'idle' | 'awaiting_return' | 'verifying';

export interface UseDirectLinkUnlockOptions {
  directLinkAdUrl: string;
  directLinkAdUrl2?: string;
  directLinkAdUrl3?: string;
  activeOnLanding?: boolean;
  onStepCredited?: (adsCompleted: number, unlocked: boolean, message: string) => void;
}

const VERIFICATION_DURATION_MS = 5000;

export function useDirectLinkUnlock({
  directLinkAdUrl,
  directLinkAdUrl2 = '',
  directLinkAdUrl3 = '',
  activeOnLanding = true,
  onStepCredited,
}: UseDirectLinkUnlockOptions) {
  const [progress, setProgress] = useState<DirectLinkUnlockProgress>(() =>
    loadDirectLinkUnlockProgress(),
  );
  const [verificationPhase, setVerificationPhase] =
    useState<DirectLinkVerificationPhase>(() => {
      const initial = loadDirectLinkUnlockProgress();
      if (initial.pendingAdStep && !initial.lifetimeParkUnlocked) {
        return 'awaiting_return';
      }
      return 'idle';
    });
  const [countdownSec, setCountdownSec] = useState(0);
  const [countdownProgress, setCountdownProgress] = useState(0);
  const [noUrlNotice, setNoUrlNotice] = useState(false);
  const [awaitingFallbackReady, setAwaitingFallbackReady] = useState(false);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const phaseRef = useRef(verificationPhase);
  phaseRef.current = verificationPhase;
  const activeOnLandingRef = useRef(activeOnLanding);
  activeOnLandingRef.current = activeOnLanding;
  const onStepCreditedRef = useRef(onStepCredited);
  onStepCreditedRef.current = onStepCredited;

  const leftWhilePendingRef = useRef(false);
  const completingRef = useRef(false);

  const safeDirectLinkUrls = useMemo<[string, string, string]>(
    () => [
      sanitizeDirectLinkAdUrl(directLinkAdUrl),
      sanitizeDirectLinkAdUrl(directLinkAdUrl2),
      sanitizeDirectLinkAdUrl(directLinkAdUrl3),
    ],
    [directLinkAdUrl, directLinkAdUrl2, directLinkAdUrl3],
  );

  const activeStepIndex = Math.min(2, Math.max(0, progress.adsCompleted));
  const safeDirectLinkUrl =
    safeDirectLinkUrls[activeStepIndex] || safeDirectLinkUrls.find(Boolean) || '';
  const homeAdDirectLinkUrl = safeDirectLinkUrls.find(Boolean) || '';

  useEffect(() => {
    if (safeDirectLinkUrl) {
      setNoUrlNotice(false);
    }
  }, [safeDirectLinkUrl]);

  const beginFiveSecondVerification = useCallback(() => {
    const current = progressRef.current;
    if (current.lifetimeParkUnlocked || current.adsCompleted >= 3) {
      setVerificationPhase('idle');
      return;
    }
    if (!current.pendingAdStep) return;
    if (phaseRef.current === 'verifying') return;

    completingRef.current = false;
    setAwaitingFallbackReady(false);
    setNoUrlNotice(false);
    setCountdownSec(5);
    setCountdownProgress(0);
    setVerificationPhase('verifying');
  }, []);

  // Run 5-second visible verification countdown when in 'verifying' phase on Home Page
  useEffect(() => {
    if (verificationPhase !== 'verifying' || !activeOnLanding) return;

    let elapsedActiveMs = 0;
    let lastTick = performance.now();

    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.max(0, Math.min(400, now - lastTick));
      lastTick = now;

      const isVisible =
        typeof document === 'undefined' ? true : document.visibilityState !== 'hidden';
      if (!isVisible || !activeOnLandingRef.current) {
        return;
      }

      elapsedActiveMs += delta;
      const ratio = Math.min(1, elapsedActiveMs / VERIFICATION_DURATION_MS);
      const remainingSec = Math.max(
        1,
        Math.ceil((VERIFICATION_DURATION_MS - elapsedActiveMs) / 1000),
      );
      setCountdownProgress(ratio);
      setCountdownSec(remainingSec);

      if (elapsedActiveMs >= VERIFICATION_DURATION_MS && !completingRef.current) {
        completingRef.current = true;
        window.clearInterval(timer);

        const latest = progressRef.current;
        const nextAds = Math.min(3, latest.adsCompleted + 1);
        const unlocked = nextAds >= 3;
        const stepMsg =
          nextAds === 1
            ? '1 Ad Watched (1/3)'
            : nextAds === 2
              ? '2 Ads Watched (2/3)'
              : 'Lifetime Park Access Unlocked (3/3)';

        const saved = saveDirectLinkUnlockProgress({
          adsCompleted: nextAds,
          lifetimeParkUnlocked: unlocked,
          pendingAdStep: false,
          pendingStartedAt: null,
          lastStepMessage: stepMsg,
          unlockedAt: unlocked ? new Date().toISOString() : null,
        });

        setProgress(saved);
        setVerificationPhase('idle');
        setCountdownSec(0);
        setCountdownProgress(0);
        leftWhilePendingRef.current = false;
        onStepCreditedRef.current?.(nextAds, unlocked, stepMsg);
      }
    }, 120);

    return () => window.clearInterval(timer);
  }, [verificationPhase, activeOnLanding]);

  // If visitor returned to Home Page after a same-tab redirect / page reload while pendingAdStep was true
  useEffect(() => {
    if (!activeOnLanding) return;
    const current = progressRef.current;
    if (
      current.pendingAdStep &&
      !current.lifetimeParkUnlocked &&
      phaseRef.current === 'awaiting_return' &&
      current.pendingStartedAt &&
      Date.now() - current.pendingStartedAt >= 550
    ) {
      beginFiveSecondVerification();
    }
  }, [activeOnLanding, beginFiveSecondVerification]);

  // Show gentle fallback verify trigger after 2.5s in awaiting_return in case an embed swallows focus/blur
  useEffect(() => {
    if (verificationPhase !== 'awaiting_return') {
      setAwaitingFallbackReady(false);
      return;
    }
    const t = window.setTimeout(() => {
      setAwaitingFallbackReady(true);
    }, 2500);
    return () => window.clearTimeout(t);
  }, [verificationPhase]);

  // Track visibilitychange / blur / focus / pageshow to detect leaving and returning from the Direct Link ad
  useEffect(() => {
    const handleLeft = () => {
      if (progressRef.current.pendingAdStep && !progressRef.current.lifetimeParkUnlocked) {
        leftWhilePendingRef.current = true;
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      if (document.hidden) {
        handleLeft();
        return;
      }
      const current = progressRef.current;
      if (
        activeOnLandingRef.current &&
        current.pendingAdStep &&
        !current.lifetimeParkUnlocked &&
        phaseRef.current === 'awaiting_return'
      ) {
        const elapsedSinceClick = current.pendingStartedAt
          ? Date.now() - current.pendingStartedAt
          : 0;
        if (leftWhilePendingRef.current || elapsedSinceClick >= 650) {
          beginFiveSecondVerification();
        }
      }
    };

    const handleReturnEvent = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const current = progressRef.current;
      if (
        activeOnLandingRef.current &&
        current.pendingAdStep &&
        !current.lifetimeParkUnlocked &&
        phaseRef.current === 'awaiting_return'
      ) {
        const elapsedSinceClick = current.pendingStartedAt
          ? Date.now() - current.pendingStartedAt
          : 0;
        if (leftWhilePendingRef.current || elapsedSinceClick >= 650) {
          beginFiveSecondVerification();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleLeft);
    window.addEventListener('focus', handleReturnEvent);
    window.addEventListener('pageshow', handleReturnEvent);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleLeft);
      window.removeEventListener('focus', handleReturnEvent);
      window.removeEventListener('pageshow', handleReturnEvent);
    };
  }, [beginFiveSecondVerification]);

  const handleDirectLinkClick = useCallback(() => {
    const current = progressRef.current;
    if (current.lifetimeParkUnlocked || current.adsCompleted >= 3) {
      return;
    }
    if (!safeDirectLinkUrl) {
      setNoUrlNotice(true);
      return;
    }

    setNoUrlNotice(false);
    leftWhilePendingRef.current = false;
    setAwaitingFallbackReady(false);
    const updated = saveDirectLinkUnlockProgress({
      ...current,
      pendingAdStep: true,
      pendingStartedAt: Date.now(),
    });
    setProgress(updated);
    setVerificationPhase('awaiting_return');
  }, [safeDirectLinkUrl]);

  const triggerReturnVerification = useCallback(() => {
    const current = progressRef.current;
    if (!current.pendingAdStep || current.lifetimeParkUnlocked) return;
    beginFiveSecondVerification();
  }, [beginFiveSecondVerification]);

  const cancelPendingStep = useCallback(() => {
    const current = progressRef.current;
    const saved = saveDirectLinkUnlockProgress({
      ...current,
      pendingAdStep: false,
      pendingStartedAt: null,
    });
    leftWhilePendingRef.current = false;
    setProgress(saved);
    setVerificationPhase('idle');
    setCountdownSec(0);
    setCountdownProgress(0);
    setAwaitingFallbackReady(false);
  }, []);

  const resetProgress = useCallback(() => {
    const fresh = resetDirectLinkUnlockProgress();
    leftWhilePendingRef.current = false;
    completingRef.current = false;
    setProgress(fresh);
    setVerificationPhase('idle');
    setCountdownSec(0);
    setCountdownProgress(0);
    setNoUrlNotice(false);
    setAwaitingFallbackReady(false);
  }, []);

  const syncFromStorage = useCallback(() => {
    const loaded = loadDirectLinkUnlockProgress();
    setProgress(loaded);
    if (!loaded.pendingAdStep || loaded.lifetimeParkUnlocked) {
      setVerificationPhase('idle');
      setCountdownSec(0);
      setCountdownProgress(0);
    }
  }, []);

  return {
    progress: progress || DEFAULT_DIRECT_LINK_PROGRESS,
    safeDirectLinkUrl,
    safeDirectLinkUrls,
    homeAdDirectLinkUrl,
    verificationPhase,
    countdownSec,
    countdownProgress,
    noUrlNotice,
    awaitingFallbackReady,
    handleDirectLinkClick,
    triggerReturnVerification,
    cancelPendingStep,
    resetProgress,
    syncFromStorage,
  };
}
