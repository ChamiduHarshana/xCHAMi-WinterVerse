import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpFromLine,
  Check,
  Coffee,
  Coins,
  Film,
  Link2,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Popcorn,
  RotateCw,
  Smartphone,
  Sparkles,
  Subtitles,
  Ticket,
  TrainFront,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  CinemaExperienceStage,
  CinemaReactionKind,
  CinemaTheaterConfig,
  MovieTicketRecord,
} from '../park/types';
import {
  findActiveSubtitleText,
  parseSubtitleFile,
  type SubtitleCue,
} from '../park/subtitleParser';
import { buildWatchPartyUrl } from '../park/watchPartyHash';
import { resolveVideoSource } from '../park/videoSourceResolver';
import { LuxuryMovieTicketCard } from './LuxuryMovieTicketCard';

const CINEMA_REACTIONS: { emoji: CinemaReactionKind; label: string }[] = [
  { emoji: '👏', label: 'Applause' },
  { emoji: '✨', label: 'Magic' },
  { emoji: '❤️', label: 'Love' },
  { emoji: '🎉', label: 'Celebrate' },
];

interface FloatingHudReaction {
  id: number;
  emoji: CinemaReactionKind;
  leftPct: number;
}

interface CinemaTheaterOverlayProps {
  cinemaStage: CinemaExperienceStage;
  cinemaConfig: CinemaTheaterConfig;
  movieTicket: MovieTicketRecord | null;
  hasActiveHallAdmission?: boolean;
  coinsBalance: number;
  visitorName: string;
  isAdminMode?: boolean;
  songIsPlaying: boolean;
  songVolumePct?: number;
  gateDeniedOpen: boolean;
  activeSeatIndex?: number;
  activeSeatLabel?: string;
  onDismissGateDenied: () => void;
  onOpenTicketWallet: () => void;
  onAdminGrantTicket?: () => void;
  onStandUp: () => void;
  onExitTheater: () => void;
  onPauseBackgroundSong: () => void;
  onResumeBackgroundSong: () => void;
  onSwitchSeat?: () => void;
  onSelectMovie?: (index: 0 | 1 | 2) => void;
  onSendReaction?: (emoji: CinemaReactionKind) => void;
  onEnjoySnack?: (kind: 'cocoa' | 'popcorn') => void;
  onBoardReturnTrain?: () => void;
}

function formatVideoTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const CinemaTheaterOverlay: React.FC<CinemaTheaterOverlayProps> = ({
  cinemaStage,
  cinemaConfig,
  movieTicket,
  hasActiveHallAdmission = false,
  coinsBalance,
  visitorName,
  isAdminMode = false,
  songIsPlaying,
  songVolumePct = 50,
  gateDeniedOpen,
  activeSeatIndex = 0,
  activeSeatLabel,
  onDismissGateDenied,
  onOpenTicketWallet,
  onAdminGrantTicket,
  onStandUp,
  onExitTheater,
  onPauseBackgroundSong,
  onResumeBackgroundSong,
  onSwitchSeat,
  onSelectMovie,
  onSendReaction,
  onEnjoySnack,
  onBoardReturnTrain,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [currentSec, setCurrentSec] = useState(0);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );
  const [orientationPromptDismissed, setOrientationPromptDismissed] = useState(false);
  const [rotatingShowcaseIdx, setRotatingShowcaseIdx] = useState<0 | 1 | 2>(0);
  const [showcasePosterErrors, setShowcasePosterErrors] = useState<Record<number, boolean>>({});
  const [showTicketDrawer, setShowTicketDrawer] = useState(false);
  const [youtubeFallbackNotice, setYoutubeFallbackNotice] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState<FloatingHudReaction[]>([]);
  const [activeSnackNote, setActiveSnackNote] = useState<string | null>(null);
  const [subtitleCues, setSubtitleCues] = useState<SubtitleCue[]>([]);
  const [subtitleFileName, setSubtitleFileName] = useState('');
  const [subtitleOffsetSec, setSubtitleOffsetSec] = useState(0);
  const [subtitleError, setSubtitleError] = useState<string | null>(null);
  const [watchPartyCopied, setWatchPartyCopied] = useState(false);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);
  const reactionIdRef = useRef(0);
  const snackTimerRef = useRef<number | null>(null);
  const watchPartyTimerRef = useRef<number | null>(null);

  const activeSubtitleText = useMemo(
    () => findActiveSubtitleText(subtitleCues, currentSec, subtitleOffsetSec),
    [subtitleCues, currentSec, subtitleOffsetSec],
  );

  const resolvedSource = useMemo(
    () => resolveVideoSource(cinemaConfig.videoSource),
    [cinemaConfig.videoSource],
  );

  const activePosterImage = (
    cinemaConfig.posterImage ||
    cinemaConfig.movies?.[cinemaConfig.activeMovieIndex ?? 0]?.posterImage ||
    ''
  ).trim();

  useEffect(() => {
    setPosterFailed(false);
  }, [activePosterImage]);

  useEffect(() => {
    setShowcasePosterErrors({});
  }, [cinemaConfig.movies]);

  // Auto-cycle highlighted movie inside the Movie Hall lobby every 3.2s
  useEffect(() => {
    if (cinemaStage !== 'outside_gate' || gateDeniedOpen) return;
    const timer = window.setInterval(() => {
      setRotatingShowcaseIdx((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [cinemaStage, gateDeniedOpen]);

  // Live orientation detection for Fullscreen "Rotate Phone Sideways (Landscape)" prompt
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortraitViewport(portrait);
      if (!portrait) {
        setOrientationPromptDismissed(false);
      }
    };
    updateOrientation();
    const mq = window.matchMedia?.('(orientation: landscape)');
    mq?.addEventListener?.('change', updateOrientation);
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      mq?.removeEventListener?.('change', updateOrientation);
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  const isWatching = cinemaStage === 'watching';
  const isLoadingSeat = cinemaStage === 'seated_loading';
  const displayedSeatLabel = activeSeatLabel || cinemaConfig.hallSeatLabel;
  const hasUnusedTicket = Boolean(movieTicket && movieTicket.status === 'unused');
  const hasUsedTicket = Boolean(movieTicket && movieTicket.status === 'used');
  const hasHallAccess = hasUnusedTicket || hasActiveHallAdmission;
  const boundTicketMovieId = movieTicket?.movieId || movieTicket?.usedForMovieId;

  // Sync theater <video> volume to configured volumePct
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.volume = Math.max(0, Math.min(1, songVolumePct / 100));
  }, [songVolumePct, isWatching, cinemaConfig.videoSource]);

  // Reset playback state when leaving watching state or changing source
  useEffect(() => {
    if (!isWatching) {
      setIsPlaying(false);
      setVideoError(null);
      setDurationSec(0);
      setCurrentSec(0);
      setYoutubeFallbackNotice(false);
      setShowTicketDrawer(false);
    } else {
      setVideoError(null);
      setYoutubeFallbackNotice(false);
    }
  }, [isWatching, cinemaConfig.videoSource]);

  // Autoplay video or pause ./song.mp3 smoothly once seated screening begins with valid admission
  useEffect(() => {
    if (!isWatching || !hasHallAccess) {
      onResumeBackgroundSong();
      return;
    }

    if (
      (resolvedSource.kind === 'youtube' || resolvedSource.kind === 'gdrive') &&
      !youtubeFallbackNotice
    ) {
      onPauseBackgroundSong();
      return;
    }

    if (
      (resolvedSource.kind === 'local' || resolvedSource.kind === 'https') &&
      videoRef.current
    ) {
      const vid = videoRef.current;
      void vid
        .play()
        .then(() => {
          setIsPlaying(true);
          onPauseBackgroundSong();
        })
        .catch(() => {
          // Mobile autoplay without gesture fallback: keep ready with Play button
          setIsPlaying(false);
        });
    }
  }, [
    isWatching,
    hasHallAccess,
    resolvedSource.kind,
    youtubeFallbackNotice,
    onPauseBackgroundSong,
    onResumeBackgroundSong,
  ]);

  useEffect(() => {
    return () => {
      onResumeBackgroundSong();
      try {
        (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
      } catch {
        // Safe ignore on unsupported browsers
      }
    };
  }, [onResumeBackgroundSong]);

  useEffect(() => {
    if (!isWatching) {
      setIsFullscreen(false);
      try {
        (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
      } catch {
        // Safe ignore
      }
      return;
    }
    const vid = videoRef.current as
      | (HTMLVideoElement & {
          webkitDisplayingFullscreen?: boolean;
        })
      | null;
    const onFsChange = () => {
      const docFs = Boolean(
        document.fullscreenElement ||
          (document as Document & { webkitFullscreenElement?: Element | null })
            .webkitFullscreenElement,
      );
      const videoFs = Boolean(vid?.webkitDisplayingFullscreen);
      const nextFs = docFs || videoFs;
      setIsFullscreen(nextFs);
      setIsPortraitViewport(window.innerHeight > window.innerWidth);
      if (!nextFs) {
        setOrientationPromptDismissed(false);
        try {
          (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
        } catch {
          // Safe ignore
        }
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showTicketDrawer) {
          setShowTicketDrawer(false);
        } else if (!document.fullscreenElement) {
          onResumeBackgroundSong();
          onStandUp();
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    vid?.addEventListener?.('webkitbeginfullscreen', onFsChange);
    vid?.addEventListener?.('webkitendfullscreen', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      vid?.removeEventListener?.('webkitbeginfullscreen', onFsChange);
      vid?.removeEventListener?.('webkitendfullscreen', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isWatching, showTicketDrawer, onStandUp, onResumeBackgroundSong]);

  useEffect(() => {
    return () => {
      if (snackTimerRef.current !== null) {
        window.clearTimeout(snackTimerRef.current);
      }
      if (watchPartyTimerRef.current !== null) {
        window.clearTimeout(watchPartyTimerRef.current);
      }
    };
  }, []);

  const handleSubtitleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1_500_000) {
      setSubtitleError('Subtitle file exceeds 1.5 MB limit.');
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseSubtitleFile(text);
      if (parsed.length === 0) {
        setSubtitleError('No timed cues found in .srt / .vtt file.');
        return;
      }
      setSubtitleCues(parsed);
      setSubtitleFileName(file.name);
      setSubtitleOffsetSec(0);
      setSubtitleError(null);
    } catch {
      setSubtitleError('Could not read subtitle file.');
    }
  };

  const handleCopyWatchParty = async () => {
    const url = buildWatchPartyUrl({
      movieIndex: (cinemaConfig.activeMovieIndex ?? 0) as 0 | 1 | 2,
      seatIndex: activeSeatIndex,
      seatLabel: displayedSeatLabel,
      timeSec: currentSec > 2 ? Math.floor(currentSec) : undefined,
    });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        window.location.hash = url.slice(url.indexOf('#'));
      }
      setWatchPartyCopied(true);
      if (watchPartyTimerRef.current !== null) {
        window.clearTimeout(watchPartyTimerRef.current);
      }
      watchPartyTimerRef.current = window.setTimeout(() => setWatchPartyCopied(false), 2600);
    } catch {
      window.location.hash = url.slice(url.indexOf('#'));
      setWatchPartyCopied(true);
      if (watchPartyTimerRef.current !== null) {
        window.clearTimeout(watchPartyTimerRef.current);
      }
      watchPartyTimerRef.current = window.setTimeout(() => setWatchPartyCopied(false), 2600);
    }
  };

  if (cinemaStage === 'inactive') return null;

  const cost = Math.max(1, cinemaConfig.ticketCoinCost || 5);
  const canPlayDirectVideo =
    (resolvedSource.kind === 'local' || resolvedSource.kind === 'https') && !videoError;
  const canShowEmbedPlayer =
    (resolvedSource.kind === 'youtube' || resolvedSource.kind === 'gdrive') &&
    !youtubeFallbackNotice;

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused || vid.ended) {
      void vid.play().catch(() => {
        setVideoError('Tap Play again or verify the video source.');
      });
    } else {
      vid.pause();
    }
  };

  const handleToggleMute = () => {
    const vid = videoRef.current;
    const next = !isMuted;
    setIsMuted(next);
    if (vid) vid.muted = next;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    if (!vid || !durationSec) return;
    const nextTime = Number(e.target.value);
    vid.currentTime = nextTime;
    setCurrentSec(nextTime);
  };


  const handleToggleFullscreen = async () => {
    const el = stageRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    const vid = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!el) return;

    const fsDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const activeFsEl = document.fullscreenElement || fsDoc.webkitFullscreenElement;

    if (!activeFsEl) {
      setOrientationPromptDismissed(false);
      let entered = false;
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          entered = true;
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
          entered = true;
        }
      } catch {
        entered = false;
      }

      if (!entered && vid?.webkitEnterFullscreen) {
        try {
          vid.webkitEnterFullscreen();
          entered = true;
        } catch {
          // Safe ignore on unsupported iOS context
        }
      }

      if (entered) {
        setIsFullscreen(true);
        setIsPortraitViewport(window.innerHeight > window.innerWidth);
        try {
          await (
            screen.orientation as { lock?: (orientation: string) => Promise<void> } | undefined
          )?.lock?.('landscape');
        } catch {
          // Browsers that block orientation.lock fall back cleanly to our sideways prompt
        }
      }
    } else {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (fsDoc.webkitExitFullscreen) {
          await fsDoc.webkitExitFullscreen();
        }
      } catch {
        // Safe ignore
      }
      try {
        (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
      } catch {
        // Safe ignore
      }
      setIsFullscreen(false);
    }
  };

  const handleTriggerReaction = (emoji: CinemaReactionKind) => {
    const nextId = ++reactionIdRef.current;
    const leftPct = 22 + Math.random() * 56;
    setFloatingReactions((prev) => [...prev.slice(-10), { id: nextId, emoji, leftPct }]);
    window.setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((item) => item.id !== nextId));
    }, 1900);
    onSendReaction?.(emoji);
  };

  const handleTriggerSnack = (kind: 'cocoa' | 'popcorn') => {
    const label = kind === 'cocoa' ? 'Sipping Warm Hot Cocoa ☕' : 'Enjoying Caramel Popcorn 🍿';
    setActiveSnackNote(label);
    if (snackTimerRef.current !== null) {
      window.clearTimeout(snackTimerRef.current);
    }
    snackTimerRef.current = window.setTimeout(() => {
      snackTimerRef.current = null;
      setActiveSnackNote(null);
    }, 2400);
    onEnjoySnack?.(kind);
  };

  const showcaseMovies = cinemaConfig.movies?.slice(0, 3) || [];

  return (
    <>
      {/* 0. Movie Hall Lobby: Top Rotating 3-Movie Custom Image Strip & Hall Box Office Trigger */}
      {cinemaStage === 'outside_gate' && !gateDeniedOpen && showcaseMovies.length > 0 && (
        <aside
          aria-label="Now Showing Inside Movie Hall"
          className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-2.5 sm:px-4"
          style={{ top: 'max(4.15rem, calc(env(safe-area-inset-top) + 3.6rem))' }}
        >
          <div className="pointer-events-auto rf-glass-pill rf-fairy-strand flex w-full max-w-[560px] items-center justify-between gap-2 rounded-[24px] border border-[#fbbf24]/30 px-2.5 py-2">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
              {showcaseMovies.map((slot, idx) => {
                const slotIdx = idx as 0 | 1 | 2;
                const isSelected = (cinemaConfig.activeMovieIndex ?? 0) === slotIdx;
                const isSpotlight = rotatingShowcaseIdx === slotIdx;
                const lockedByUnused = Boolean(
                  hasUnusedTicket && boundTicketMovieId && boundTicketMovieId !== slot.id,
                );
                const posterUrl = (slot.posterImage || '').trim();
                const showImg = Boolean(posterUrl) && !showcasePosterErrors[idx];

                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={lockedByUnused}
                    onClick={() => onSelectMovie?.(slotIdx)}
                    title={
                      lockedByUnused
                        ? '1 active unused ticket already bound — use at gate first'
                        : `Select Movie ${idx + 1}: ${slot.movieTitle}`
                    }
                    className={`rf-gel-chip group flex min-w-0 flex-1 items-center gap-1.5 rounded-2xl px-1.5 py-1 text-left ${
                      lockedByUnused
                        ? 'cursor-not-allowed opacity-50'
                        : isSelected
                          ? 'border-[#fbbf24]/75 bg-[#fbbf24]/18 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                          : isSpotlight
                            ? 'border-[#7dd3fc]/60 bg-[#7dd3fc]/12'
                            : 'hover:border-white/25'
                    }`}
                  >
                    <div className="relative h-8 w-6 shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#060b18]">
                      {showImg ? (
                        <img
                          src={posterUrl}
                          alt={slot.movieTitle}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setShowcasePosterErrors((prev) => ({ ...prev, [idx]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#fbbf24]/80">
                          <Film className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                      )}
                      {lockedByUnused && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[#fde68a]">
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono-num text-[8.5px] font-bold uppercase tracking-wider text-[#fbbf24]">
                        M{idx + 1}
                        {isSpotlight ? ' · ★' : ''}
                      </p>
                      <p className="truncate text-[10px] font-semibold text-[#f8fafc]">
                        {slot.movieTitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenTicketWallet}
              className={`rf-control-btn inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-[10.5px] font-bold ${
                hasUnusedTicket
                  ? 'border-[#34d399]/60 bg-[#34d399]/18 text-[#a7f3d0]'
                  : 'border-[#fbbf24]/60 bg-[#fbbf24]/18 text-[#fde68a]'
              }`}
              aria-label="Open Movie Hall Box Office"
            >
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {hasUnusedTicket ? '1 Active Pass' : 'Hall Box Office'}
              </span>
              <span className="sm:hidden">{hasUnusedTicket ? 'Pass' : 'Buy'}</span>
            </button>
          </div>
        </aside>
      )}

      {/* 1. Ticket Gate Denied Prompt (outside_gate without unused ticket) */}
      {gateDeniedOpen && cinemaStage === 'outside_gate' && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onDismissGateDenied();
          }}
          role="dialog"
          aria-modal="true"
          aria-label={hasUsedTicket ? 'Movie Ticket Already Used' : 'Movie Ticket Required at Gate'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030610]/82 backdrop-blur-md p-3 sm:p-5"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[28px] border-[#fbbf24]/35 p-5 sm:p-6 text-center text-[#f8fafc] space-y-3.5">
            <div
              className={`rf-gel-orb mx-auto flex h-13 w-13 items-center justify-center rounded-full ${
                hasUsedTicket
                  ? 'border-[#fb7185]/50 text-[#fecdd3]'
                  : 'border-[#fbbf24]/50 text-[#fbbf24]'
              }`}
            >
              <Ticket className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold">
              {hasUsedTicket ? 'Movie Ticket Already Used' : 'Movie Ticket Required at Gate'}
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              {hasUsedTicket && movieTicket ? (
                <>
                  Pass <span className="font-mono-num font-bold text-[#fecdd3]">#{movieTicket.serialCode}</span> was already used
                  {movieTicket.usedForMovieTitle ? ` for "${movieTicket.usedForMovieTitle}"` : ''}. Each ticket admits one movie screening — redeem a fresh ticket ({cost} Golden Coins). You have{' '}
                  <span className="font-mono-num font-bold text-[#fde68a]">{coinsBalance} Coins</span>.
                </>
              ) : (
                <>
                  The golden turnstile needs an unused Movie Ticket ({cost} Golden Coins). You currently have{' '}
                  <span className="font-mono-num font-bold text-[#fde68a]">{coinsBalance} Coins</span>.
                </>
              )}
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDismissGateDenied();
                  onOpenTicketWallet();
                }}
                className="rf-cta-luminous inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-5 text-xs sm:text-sm font-bold text-[#050814]"
              >
                <Coins className="h-4 w-4" aria-hidden="true" />
                <span>
                  {coinsBalance >= cost
                    ? hasUsedTicket
                      ? 'Redeem New Ticket'
                      : 'Redeem Ticket Now'
                    : 'Open Coin Wallet'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDismissGateDenied();
                  onExitTheater();
                }}
                className="rf-control-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#e0f2fe]"
              >
                <LogOut className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>Exit to Collect Coins</span>
              </button>
            </div>
            {onBoardReturnTrain && (
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onDismissGateDenied();
                    onBoardReturnTrain();
                  }}
                  className="rf-control-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border-[#34d399]/45 bg-[#34d399]/14 px-4 text-xs font-semibold text-[#a7f3d0]"
                >
                  <TrainFront className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>Take Train Back to Park</span>
                </button>
              </div>
            )}
            {isAdminMode && onAdminGrantTicket && (
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onAdminGrantTicket();
                    onDismissGateDenied();
                  }}
                  className="rf-control-btn inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/14 px-4 text-xs font-semibold text-[#bae6fd]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Admin: Grant Fresh Unused Ticket</span>
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onDismissGateDenied}
              className="text-[11px] text-[#94a3b8] hover:text-[#f8fafc]"
            >
              Stay Outside Theater
            </button>
          </div>
        </div>
      )}

      {/* 1B. Hard Hall Entry & Playback Blocker if ever reached without valid ticket/session admission */}
      {(isLoadingSeat || isWatching) && !hasHallAccess && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Movie Ticket Required for Hall Entry"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030610]/88 backdrop-blur-md p-4"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[28px] border-[#fb7185]/35 p-5 sm:p-6 text-center text-[#f8fafc] space-y-3.5">
            <div className="rf-gel-orb mx-auto flex h-13 w-13 items-center justify-center rounded-full border-[#fb7185]/50 text-[#fecdd3]">
              <Ticket className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold">
              {hasUsedTicket ? 'Movie Ticket Already Used' : 'Unused Movie Ticket Required'}
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              {hasUsedTicket && movieTicket
                ? `Ticket #${movieTicket.serialCode} has already been consumed for a single screening. Buy a new unused ticket (${cost} Golden Coins) inside the Movie Hall Box Office to enter the hall.`
                : `An unused Movie Ticket (${cost} Golden Coins) from the Movie Hall Box Office is required to enter and start playback.`}
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenTicketWallet}
                className="rf-cta-luminous inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-5 text-xs sm:text-sm font-bold text-[#030610]"
              >
                <Coins className="h-4 w-4" aria-hidden="true" />
                <span>Open Hall Box Office</span>
              </button>
              <button
                type="button"
                onClick={onExitTheater}
                className="rf-control-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#e0f2fe]"
              >
                <LogOut className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>Exit Theater</span>
              </button>
            </div>
            {onBoardReturnTrain && (
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={onBoardReturnTrain}
                  className="rf-control-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border-[#34d399]/45 bg-[#34d399]/14 px-4 text-xs font-semibold text-[#a7f3d0]"
                >
                  <TrainFront className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>Take Train Back to Park</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Seated Mini Loading Screen while Auditorium House Lights Dim */}
      {isLoadingSeat && hasHallAccess && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#030610]/70 backdrop-blur-sm p-4"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-sm rounded-[28px] border-[#fbbf24]/35 p-5 sm:p-6 text-center text-[#f8fafc] space-y-3">
            {activePosterImage && !posterFailed ? (
              <div className="mx-auto h-24 w-16 overflow-hidden rounded-2xl border border-[#fbbf24]/55 shadow-lg">
                <img
                  src={activePosterImage}
                  alt={cinemaConfig.movieTitle}
                  referrerPolicy="no-referrer"
                  onError={() => setPosterFailed(true)}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="rf-gel-orb mx-auto flex h-13 w-13 items-center justify-center rounded-full border-[#fbbf24]/50 text-[#fbbf24]">
                <Film className="h-6 w-6 animate-spin" aria-hidden="true" />
              </div>
            )}
            <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#34d399]">
              {displayedSeatLabel}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f8fafc]">
              Preparing Your Cinema Seat...
            </h2>
            <p className="text-xs text-[#cbd5e1]">
              Dimming house lights ({cinemaConfig.theaterHallAmbience || 'classic'}) &amp; warming up projector for{' '}
              <span className="font-semibold text-[#fde68a]">{cinemaConfig.movieTitle}</span>
            </p>
            <div className="rf-gel-well h-2.5 w-full overflow-hidden rounded-full p-0.5">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#34d399] to-[#7dd3fc] transition-all duration-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)]" />
            </div>
          </div>
        </div>
      )}

      {/* 3. Big Cinema Screen Screening Overlay Framed Over the Live Dimmed 3D Auditorium */}
      {isWatching && hasHallAccess && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="3D Cinema Screening View"
          className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between overflow-hidden"
          style={{
            paddingTop: 'max(0.65rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))',
          }}
        >
          {/* Top Screening Bar (360px+ Clean) */}
          <header className="pointer-events-auto mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
            <div className="rf-glass-pill rf-fairy-strand flex min-w-0 items-center gap-2 rounded-full px-3.5 sm:px-4 py-1.5">
              <Film className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#f8fafc]">
                  {cinemaConfig.movieTitle}
                </p>
                <p className="hidden sm:block truncate font-mono-num text-[10px] text-[#7dd3fc]">
                  {cinemaConfig.venueName} · {displayedSeatLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyWatchParty()}
                aria-label="Copy Watch Party Link"
                title="Copy #watchparty link for this movie & seat"
                className="rf-control-btn rf-glass-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/14 px-2.5 sm:px-3 text-xs font-semibold text-[#bae6fd]"
              >
                {watchPartyCopied ? (
                  <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                ) : (
                  <Link2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {watchPartyCopied ? 'Copied!' : 'Watch Party'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowTicketDrawer((p) => !p)}
                aria-label="View My Movie Ticket"
                className="rf-control-btn rf-glass-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#fbbf24]/50 bg-[#fbbf24]/15 px-3 text-xs font-semibold text-[#fde68a]"
              >
                <Ticket className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                <span className="hidden sm:inline">Ticket</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResumeBackgroundSong();
                  onStandUp();
                }}
                className="rf-control-btn rf-glass-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#e0f2fe]"
              >
                <ArrowUpFromLine className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>Stand Up</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResumeBackgroundSong();
                  onExitTheater();
                }}
                aria-label="Exit Movie Theater"
                className="rf-control-btn rf-glass-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#ff5a5f]/40 bg-[#ff5a5f]/15 px-3 text-xs font-semibold text-[#fecaca]"
              >
                <LogOut className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                <span className="hidden sm:inline">Exit</span>
              </button>
            </div>
          </header>

          {/* Upper-Center Framed Cinema Screen (Leaves 3D Curtains, Sconces & Audience Visible Around It) */}
          <div
            className={`mx-auto flex w-full flex-col items-center my-auto ${
              isFullscreen ? 'h-full max-w-none px-0' : 'max-w-[780px] px-3 sm:px-6'
            }`}
          >
            <div
              ref={stageRef}
              className={`pointer-events-auto relative w-full overflow-hidden bg-[#02050d]/96 ${
                isFullscreen
                  ? 'flex h-full flex-col rounded-none border-0'
                  : 'rounded-[24px] border border-[#fbbf24]/45 shadow-[0_20px_70px_rgba(0,0,0,0.88),0_0_40px_rgba(251,191,36,0.18)]'
              }`}
            >
              {/* Fullscreen Mobile Portrait -> Landscape Rotation Prompt (auto-hides once rotated sideways) */}
              {isFullscreen && isPortraitViewport && !orientationPromptDismissed && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rf-glass-panel pointer-events-auto absolute inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-[24px] border-[#fbbf24]/55 px-3.5 py-2.5 text-left text-[#f8fafc]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="rf-gel-orb relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[#fbbf24]/50 text-[#fbbf24]">
                      <Smartphone className="h-4 w-4 rotate-90 transition-transform" aria-hidden="true" />
                      <RotateCw
                        className="absolute -bottom-0.5 -right-0.5 h-3 w-3 text-[#7dd3fc] animate-spin"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#fde68a]">
                        Rotate Phone Sideways (Landscape)
                      </p>
                      <p className="text-[10.5px] leading-snug text-[#cbd5e1]">
                        Turn your phone horizontally for widescreen fullscreen playback.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrientationPromptDismissed(true)}
                    aria-label="Dismiss rotate prompt"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#94a3b8] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div
                className={`relative w-full bg-black ${
                  isFullscreen ? 'flex-1 min-h-0 h-full' : 'aspect-video max-h-[54dvh]'
                }`}
              >
                {canPlayDirectVideo ? (
                  <>
                    <video
                      ref={videoRef}
                      src={resolvedSource.normalizedUrl}
                      poster={activePosterImage && !posterFailed ? activePosterImage : undefined}
                      playsInline
                      preload="metadata"
                      muted={isMuted}
                      onPlay={() => {
                        setIsPlaying(true);
                        onPauseBackgroundSong();
                      }}
                      onPause={() => {
                        setIsPlaying(false);
                        onResumeBackgroundSong();
                      }}
                      onEnded={() => {
                        setIsPlaying(false);
                        onResumeBackgroundSong();
                      }}
                      onLoadedMetadata={(e) => {
                        e.currentTarget.volume = Math.max(0, Math.min(1, songVolumePct / 100));
                        setDurationSec(e.currentTarget.duration || 0);
                      }}
                      onTimeUpdate={(e) => {
                        setCurrentSec(e.currentTarget.currentTime || 0);
                      }}
                      onError={() => {
                        setIsPlaying(false);
                        onResumeBackgroundSong();
                        setVideoError(
                          'Unable to load video stream. Check the video source URL or relative path.',
                        );
                      }}
                      className="h-full w-full object-contain bg-black"
                    />
                    {!isPlaying && (
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        aria-label="Play feature film"
                        className="absolute inset-0 flex items-center justify-center bg-[#02050d]/45 transition hover:bg-[#02050d]/30"
                      >
                        <span className="rf-gel-orb flex h-16 w-16 items-center justify-center rounded-full border-[#fbbf24]/80 bg-gradient-to-br from-[#fde047] to-[#f59e0b] text-[#050814] shadow-[0_0_32px_rgba(251,191,36,0.55)]">
                          <Play className="h-7 w-7 ml-0.5" aria-hidden="true" />
                        </span>
                      </button>
                    )}
                  </>
                ) : canShowEmbedPlayer ? (
                  <iframe
                    title={cinemaConfig.movieTitle}
                    src={resolvedSource.embedUrl}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                ) : (
                  <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0b132b] via-[#060b18] to-[#03050c] p-4 sm:p-6 text-center">
                    {activePosterImage && !posterFailed && (
                      <img
                        src={activePosterImage}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        onError={() => setPosterFailed(true)}
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22 blur-[2px] scale-105"
                      />
                    )}
                    <div className="relative z-10 flex flex-col items-center">
                      {activePosterImage && !posterFailed ? (
                        <div className="mb-2.5 h-20 w-14 sm:h-24 sm:w-16 overflow-hidden rounded-xl border border-[#fbbf24]/55 bg-[#050814] shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
                          <img
                            src={activePosterImage}
                            alt={`${cinemaConfig.movieTitle} poster`}
                            referrerPolicy="no-referrer"
                            onError={() => setPosterFailed(true)}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#fbbf24]/45 bg-[#fbbf24]/12 text-[#fbbf24]">
                          {videoError || resolvedSource.kind === 'invalid' ? (
                            <AlertTriangle className="h-6 w-6 text-[#fbbf24]" aria-hidden="true" />
                          ) : (
                            <Film className="h-6 w-6 text-[#fbbf24]" aria-hidden="true" />
                          )}
                        </div>
                      )}
                      <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#7dd3fc]">
                        {cinemaConfig.showtimeDate} · {cinemaConfig.hallSeatLabel}
                      </p>
                      <h3 className="font-display mt-1 text-lg sm:text-2xl font-bold text-[#f8fafc]">
                        {cinemaConfig.movieTitle}
                      </h3>
                      <p className="mt-1.5 max-w-md text-[11px] sm:text-xs leading-relaxed text-[#cbd5e1]">
                        {videoError ||
                          resolvedSource.reason ||
                          'Screen ready for a local ./video.mp4 path, HTTPS stream (Cloudflare R2), or YouTube link.'}
                      </p>
                      <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[10.5px] text-[#fde68a]">
                        <Sparkles className="h-3 w-3 text-[#fbbf24]" aria-hidden="true" />
                        <span>
                          {isAdminMode
                            ? 'Set Video Source in Admin → Cinema Studio'
                            : 'Screening will begin shortly — enjoy the cozy cinema hall'}
                        </span>
                      </span>
                    </div>
                  </div>
                )}

                {/* Timed Client-Side .SRT / .VTT Live Subtitle Bar */}
                {canPlayDirectVideo && activeSubtitleText && (
                  <div
                    aria-live="off"
                    className="pointer-events-none absolute inset-x-4 bottom-3 z-20 flex justify-center"
                  >
                    <div className="max-w-[92%] whitespace-pre-line rounded-2xl border border-white/18 bg-[#02050d]/82 px-3.5 py-1.5 text-center text-xs sm:text-sm font-medium leading-snug text-[#f8fafc] shadow-[0_8px_24px_rgba(0,0,0,0.72)] backdrop-blur-md">
                      {activeSubtitleText}
                    </div>
                  </div>
                )}
              </div>

              <input
                ref={subtitleInputRef}
                type="file"
                accept=".srt,.vtt,text/vtt,application/x-subrip"
                onChange={(e) => void handleSubtitleFileChange(e)}
                className="hidden"
              />

              {/* Compact Theater Controls Strip */}
              <div className="rf-gel-well flex flex-wrap items-center justify-between gap-2 border-t border-white/12 px-3 py-2">
                {canPlayDirectVideo ? (
                  <>
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        aria-label={isPlaying ? 'Pause movie' : 'Play movie'}
                        className="rf-control-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[#fbbf24]/55 bg-[#fbbf24]/20 text-[#fde68a]"
                      >
                        {isPlaying ? (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Play className="h-3.5 w-3.5 ml-0.5" aria-hidden="true" />
                        )}
                      </button>

                      <span className="font-mono-num text-[10.5px] text-[#cbd5e1] shrink-0">
                        {formatVideoTime(currentSec)} / {formatVideoTime(durationSec)}
                      </span>

                      <input
                        type="range"
                        min={0}
                        max={durationSec || 100}
                        step={0.1}
                        value={Math.min(currentSec, durationSec || 100)}
                        onChange={handleSeek}
                        aria-label="Seek film timeline"
                        className="rf-slider flex-1 min-w-[60px]"
                        style={
                          {
                            '--vol-fill': `${durationSec > 0 ? Math.round((currentSec / durationSec) * 100) : 0}%`,
                          } as React.CSSProperties
                        }
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => subtitleInputRef.current?.click()}
                        aria-label="Load .srt or .vtt subtitles"
                        title={
                          subtitleFileName
                            ? `Loaded: ${subtitleFileName} (${subtitleCues.length} lines)`
                            : 'Load local .srt or .vtt subtitle file'
                        }
                        className={`rf-control-btn inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-semibold ${
                          subtitleCues.length > 0
                            ? 'border-[#34d399]/55 bg-[#34d399]/18 text-[#a7f3d0]'
                            : 'text-[#e0f2fe]'
                        }`}
                      >
                        <Subtitles className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                        <span className="hidden sm:inline">
                          {subtitleCues.length > 0 ? `${subtitleCues.length} Subs` : '.SRT/.VTT'}
                        </span>
                      </button>

                      {subtitleCues.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => setSubtitleOffsetSec((o) => Math.round((o - 0.5) * 10) / 10)}
                            title="Shift subtitles 0.5s earlier"
                            className="rf-control-btn hidden sm:inline-flex h-7 items-center rounded-full px-2 font-mono-num text-[10px] text-[#cbd5e1]"
                          >
                            -0.5s
                          </button>
                          <button
                            type="button"
                            onClick={() => setSubtitleOffsetSec((o) => Math.round((o + 0.5) * 10) / 10)}
                            title="Shift subtitles 0.5s later"
                            className="rf-control-btn hidden sm:inline-flex h-7 items-center rounded-full px-2 font-mono-num text-[10px] text-[#cbd5e1]"
                          >
                            +0.5s
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSubtitleCues([]);
                              setSubtitleFileName('');
                              setSubtitleOffsetSec(0);
                              setSubtitleError(null);
                            }}
                            aria-label="Clear subtitles"
                            title="Remove loaded subtitles"
                            className="rf-control-btn flex h-7 w-7 items-center justify-center rounded-full text-[#fca5a5]"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleToggleMute}
                        aria-label={isMuted ? 'Unmute movie' : 'Mute movie'}
                        className="rf-control-btn flex h-8 w-8 items-center justify-center rounded-full text-[#e0f2fe]"
                      >
                        {isMuted ? (
                          <VolumeX className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen screen'}
                        className="rf-control-btn flex h-8 w-8 items-center justify-center rounded-full text-[#fbbf24]"
                      >
                        {isFullscreen ? (
                          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex w-full items-center justify-between gap-2 text-[11px] text-[#cbd5e1]">
                    <span className="truncate">
                      {resolvedSource.kind === 'youtube'
                        ? youtubeFallbackNotice
                          ? 'Screen card view active'
                          : 'YouTube Player · ./song.mp3 auto-paused'
                        : resolvedSource.kind === 'gdrive'
                          ? youtubeFallbackNotice
                            ? 'Screen card view active'
                            : 'Google Drive Player · ./song.mp3 auto-paused'
                          : `${cinemaConfig.showtimeDate} · ${cinemaConfig.hallSeatLabel}`}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(resolvedSource.kind === 'youtube' || resolvedSource.kind === 'gdrive') && (
                        <button
                          type="button"
                          onClick={() => {
                            setYoutubeFallbackNotice((p) => !p);
                            if (!youtubeFallbackNotice) onResumeBackgroundSong();
                          }}
                          className="rf-control-btn rounded-full px-2.5 py-1 text-[10.5px] text-[#fde68a]"
                        >
                          {youtubeFallbackNotice ? 'Retry Embed' : 'Info'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        className="rf-control-btn flex h-7 w-7 items-center justify-center rounded-full text-[#fbbf24]"
                      >
                        {isFullscreen ? (
                          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Floating Audience Reactions Layer */}
          {floatingReactions.length > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 bottom-24 h-48 overflow-hidden z-45"
            >
              {floatingReactions.map((r) => (
                <span
                  key={r.id}
                  style={{ left: `${r.leftPct}%` }}
                  className="rf-reaction-float absolute bottom-0 text-2xl sm:text-3xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]"
                >
                  {r.emoji}
                </span>
              ))}
            </div>
          )}

          {/* Bottom Interactive Theater Dock: Reactions, Seat Switcher & Cozy Snacks */}
          <footer className="pointer-events-auto mx-auto flex w-full max-w-3xl flex-col items-center gap-1.5 px-2.5 sm:px-4">
            <div className="rf-glass-pill rf-fairy-strand flex flex-wrap items-center justify-center gap-1.5 rounded-[24px] sm:rounded-full px-3 py-2">
              {/* Live Reactions */}
              <div className="flex items-center gap-1" role="group" aria-label="Send theater reaction">
                {CINEMA_REACTIONS.map((item) => (
                  <button
                    key={item.emoji}
                    type="button"
                    onClick={() => handleTriggerReaction(item.emoji)}
                    aria-label={`Send ${item.label} reaction`}
                    title={item.label}
                    className="rf-gel-orb flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-base"
                  >
                    <span>{item.emoji}</span>
                  </button>
                ))}
              </div>

              <span className="hidden sm:inline-block h-4 w-px bg-white/12" aria-hidden="true" />

              {/* Movie Slot Indicator (Locked mid-screening so 1 ticket admits 1 screening) */}
              {(cinemaConfig.movies?.length || 0) >= 3 && (
                <div
                  className="rf-gel-well flex items-center gap-1 rounded-full p-1"
                  role="group"
                  aria-label="Current admitted movie screening"
                >
                  {([0, 1, 2] as const).map((idx) => {
                    const active = (cinemaConfig.activeMovieIndex ?? 0) === idx;
                    const slotTitle = cinemaConfig.movies[idx]?.movieTitle || `Movie ${idx + 1}`;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!active}
                        onClick={() => {
                          if (active) onSelectMovie?.(idx);
                        }}
                        title={
                          active
                            ? `Now Playing: ${slotTitle}`
                            : `Locked during screening — 1 ticket admits 1 movie (${slotTitle})`
                        }
                        aria-pressed={active}
                        className={`rf-gel-chip inline-flex h-7 sm:h-8 items-center gap-1 rounded-full px-2.5 font-mono-num text-[10.5px] font-bold ${
                          active
                            ? 'border-[#fbbf24]/70 bg-[#fbbf24]/22 text-[#fde68a]'
                            : 'cursor-not-allowed opacity-40 text-[#64748b]'
                        }`}
                      >
                        {!active && <Lock className="h-2.5 w-2.5" aria-hidden="true" />}
                        <span>M{idx + 1}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Open Seat Switcher */}
              {onSwitchSeat && (
                <button
                  type="button"
                  onClick={onSwitchSeat}
                  aria-label="Switch open theater seat"
                  title={`Current: ${displayedSeatLabel}`}
                  className="rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/14 px-2.5 sm:px-3 text-[11px] font-semibold text-[#bae6fd]"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Seat {(activeSeatIndex % 3) + 1}/3</span>
                </button>
              )}

              {/* Cozy Cocoa & Popcorn Treats */}
              {onEnjoySnack && (
                <div className="flex items-center gap-1" role="group" aria-label="Cozy theater treats">
                  <button
                    type="button"
                    onClick={() => handleTriggerSnack('cocoa')}
                    aria-label="Sip cozy hot cocoa"
                    className="rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1 rounded-full border-[#fb923c]/45 bg-[#fb923c]/14 px-2.5 text-[11px] font-semibold text-[#fed7aa]"
                  >
                    <Coffee className="h-3.5 w-3.5 text-[#fb923c]" aria-hidden="true" />
                    <span className="hidden sm:inline">Cocoa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTriggerSnack('popcorn')}
                    aria-label="Enjoy festive popcorn"
                    className="rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/14 px-2.5 text-[11px] font-semibold text-[#fde68a]"
                  >
                    <Popcorn className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span className="hidden sm:inline">Popcorn</span>
                  </button>
                </div>
              )}
            </div>

            <span className="px-3 py-0.5 font-mono-num text-[10px] tracking-wide text-[#94a3b8] text-center">
              {subtitleError
                ? subtitleError
                : activeSnackNote
                  ? activeSnackNote
                  : subtitleFileName
                    ? `Subs: ${subtitleFileName}${subtitleOffsetSec !== 0 ? ` (${subtitleOffsetSec > 0 ? '+' : ''}${subtitleOffsetSec}s)` : ''} · ${displayedSeatLabel}`
                    : songIsPlaying
                      ? `${displayedSeatLabel} · Look around to see fellow guests · ./song.mp3 pauses on play`
                      : `${displayedSeatLabel} · Dimmed 3D Auditorium`}
            </span>
          </footer>

          {/* Ticket Peek Drawer */}
          {showTicketDrawer && (
            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowTicketDrawer(false);
              }}
              className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#02040a]/82 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
            >
              <div className="w-full max-w-xl space-y-3 my-auto">
                <div className="flex items-center justify-between text-xs text-[#fde68a]">
                  <span className="font-mono-num uppercase tracking-wider">
                    Admitted Screening Pass
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTicketDrawer(false)}
                    className="rf-control-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs text-[#e0f2fe]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back to Screening</span>
                  </button>
                </div>
                <LuxuryMovieTicketCard
                  config={cinemaConfig}
                  ticket={movieTicket}
                  fallbackHolderName={visitorName}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
