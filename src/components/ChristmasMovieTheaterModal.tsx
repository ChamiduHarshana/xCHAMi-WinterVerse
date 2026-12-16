import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Film,
  Link2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Sparkles,
  Subtitles,
  Ticket,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { CinemaTheaterConfig, MovieTicketRecord } from '../park/types';
import {
  findActiveSubtitleText,
  parseSubtitleFile,
  type SubtitleCue,
} from '../park/subtitleParser';
import { buildWatchPartyUrl } from '../park/watchPartyHash';
import { resolveVideoSource } from '../park/videoSourceResolver';
import { LuxuryMovieTicketCard } from './LuxuryMovieTicketCard';

interface ChristmasMovieTheaterModalProps {
  isOpen: boolean;
  cinemaConfig: CinemaTheaterConfig;
  movieTicket: MovieTicketRecord | null;
  visitorName: string;
  isAdminMode?: boolean;
  songIsPlaying: boolean;
  onPauseBackgroundSong: () => void;
  onResumeBackgroundSong: () => void;
  onClose: () => void;
}

function formatVideoTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const ChristmasMovieTheaterModal: React.FC<ChristmasMovieTheaterModalProps> = ({
  isOpen,
  cinemaConfig,
  movieTicket,
  visitorName,
  isAdminMode = false,
  songIsPlaying,
  onPauseBackgroundSong,
  onResumeBackgroundSong,
  onClose,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [currentSec, setCurrentSec] = useState(0);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTicketDrawer, setShowTicketDrawer] = useState(false);
  const [youtubeFallbackNotice, setYoutubeFallbackNotice] = useState(false);
  const [subtitleCues, setSubtitleCues] = useState<SubtitleCue[]>([]);
  const [subtitleFileName, setSubtitleFileName] = useState('');
  const [subtitleOffsetSec, setSubtitleOffsetSec] = useState(0);
  const [subtitleError, setSubtitleError] = useState<string | null>(null);
  const [watchPartyCopied, setWatchPartyCopied] = useState(false);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);

  const activeSubtitleText = useMemo(
    () => findActiveSubtitleText(subtitleCues, currentSec, subtitleOffsetSec),
    [subtitleCues, currentSec, subtitleOffsetSec],
  );

  const resolvedSource = useMemo(
    () => resolveVideoSource(cinemaConfig.videoSource),
    [cinemaConfig.videoSource],
  );

  // Reset transient playback states whenever modal opens or source changes
  useEffect(() => {
    setVideoError(null);
    setIsPlaying(false);
    setDurationSec(0);
    setCurrentSec(0);
    setYoutubeFallbackNotice(false);
    setShowTicketDrawer(false);
  }, [isOpen, cinemaConfig.videoSource]);

  // Coordinate ./song.mp3: pause while YouTube embed or actively playing video is running
  useEffect(() => {
    if (!isOpen) {
      onResumeBackgroundSong();
      return;
    }
    if (resolvedSource.kind === 'youtube' && !youtubeFallbackNotice) {
      onPauseBackgroundSong();
    }
  }, [
    isOpen,
    resolvedSource.kind,
    youtubeFallbackNotice,
    onPauseBackgroundSong,
    onResumeBackgroundSong,
  ]);

  // Ensure song resumes if modal unmounts
  useEffect(() => {
    return () => {
      onResumeBackgroundSong();
    };
  }, [onResumeBackgroundSong]);

  // Fullscreen change & Escape handling
  useEffect(() => {
    if (!isOpen) return;
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showTicketDrawer) {
          setShowTicketDrawer(false);
        } else if (!document.fullscreenElement) {
          onClose();
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, showTicketDrawer, onClose]);

  if (!isOpen) return null;

  void isAdminMode;
  const hasAccess = Boolean(movieTicket && movieTicket.status === 'unused');

  const handleTogglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused || vid.ended) {
      void vid.play().catch(() => {
        setVideoError('Tap play again or check that the video URL supports browser playback.');
      });
    } else {
      vid.pause();
    }
  };

  const handleToggleMute = () => {
    const vid = videoRef.current;
    const next = !isMuted;
    setIsMuted(next);
    if (vid) {
      vid.muted = next;
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    if (!vid || !durationSec) return;
    const nextTime = Number(e.target.value);
    vid.currentTime = nextTime;
    setCurrentSec(nextTime);
  };

  const handleToggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.().catch(() => {
        // Ignore fullscreen API refusal inside restricted iframes
      });
    } else {
      void document.exitFullscreen?.().catch(() => {
        // Ignore exit errors
      });
    }
  };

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
      seatLabel: cinemaConfig.hallSeatLabel,
      timeSec: currentSec > 2 ? Math.floor(currentSec) : undefined,
    });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        window.location.hash = url.slice(url.indexOf('#'));
      }
    } catch {
      window.location.hash = url.slice(url.indexOf('#'));
    }
    setWatchPartyCopied(true);
    window.setTimeout(() => setWatchPartyCopied(false), 2500);
  };

  const canPlayDirectVideo =
    (resolvedSource.kind === 'local' || resolvedSource.kind === 'https') && !videoError;
  const canShowYoutube = resolvedSource.kind === 'youtube' && !youtubeFallbackNotice;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Christmas Movie Theater"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto overflow-x-hidden bg-[#02040a]/96 backdrop-blur-xl text-[#f8fafc]"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Subtle Ambient Cinema Screen Glow Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className="absolute left-1/2 top-1/3 h-[56vh] w-[78vw] max-w-4xl -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.16) 0%, rgba(52,211,153,0.10) 45%, rgba(5,10,24,0) 78%)',
          }}
        />
      </div>

      {/* Top Cinema Control Bar (360px+ Safe) */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <button
          type="button"
          onClick={() => {
            onResumeBackgroundSong();
            onClose();
          }}
          className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-xs font-semibold text-[#e0f2fe] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="min-w-0 text-center hidden sm:block">
          <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#fbbf24] truncate">
            {cinemaConfig.venueName}
          </p>
          <h2 className="font-display text-lg font-bold tracking-tight text-[#f8fafc] truncate">
            {cinemaConfig.movieTitle}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyWatchParty()}
            className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/14 px-3 text-xs font-semibold text-[#bae6fd] whitespace-nowrap"
          >
            {watchPartyCopied ? (
              <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{watchPartyCopied ? 'Copied!' : 'Watch Party'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTicketDrawer((prev) => !prev)}
            className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#fbbf24]/50 bg-[#fbbf24]/15 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-[#fde68a] whitespace-nowrap"
          >
            <Ticket className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
            <span>View My Ticket</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onResumeBackgroundSong();
              onClose();
            }}
            aria-label="Close movie theater"
            className="rf-control-btn flex h-10 w-10 items-center justify-center rounded-full text-[#cbd5e1] hover:text-[#f8fafc]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Theater Screen & Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-3 sm:px-6 py-3 sm:py-4">
        {/* Compact Mobile Title */}
        <div className="mb-2.5 text-center sm:hidden">
          <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#fbbf24]">
            {cinemaConfig.venueName}
          </p>
          <h2 className="font-display text-lg font-bold text-[#f8fafc]">
            {cinemaConfig.movieTitle}
          </h2>
        </div>

        {!hasAccess ? (
          <div className="rf-glass-panel w-full max-w-lg rounded-[26px] border border-[#fbbf24]/40 p-6 text-center space-y-3">
            <Ticket className="mx-auto h-10 w-10 text-[#fbbf24]" aria-hidden="true" />
            <h3 className="font-display text-2xl font-bold">Movie Ticket Required</h3>
            <p className="text-xs sm:text-sm text-[#cbd5e1]">
              Collect {cinemaConfig.ticketCoinCost} Golden Coins in the 3D Christmas Park and exchange them for your Luxury Movie Ticket to unlock this screening.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rf-cta-luminous inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-6 text-xs font-bold text-[#050814]"
            >
              Return Home
            </button>
          </div>
        ) : (
          <div
            ref={stageRef}
            className="relative w-full overflow-hidden rounded-[24px] sm:rounded-[28px] border border-[#fbbf24]/35 bg-[#040712] shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_48px_rgba(251,191,36,0.14)]"
          >
            {/* Cinema Screen 16:9 Container */}
            <div className="relative aspect-video w-full bg-[#02050d]">
              {canPlayDirectVideo ? (
                <video
                  ref={videoRef}
                  src={resolvedSource.normalizedUrl}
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
                    setDurationSec(e.currentTarget.duration || 0);
                  }}
                  onTimeUpdate={(e) => {
                    setCurrentSec(e.currentTarget.currentTime || 0);
                  }}
                  onError={() => {
                    setIsPlaying(false);
                    onResumeBackgroundSong();
                    setVideoError(
                      'Unable to play the configured video stream. Verify the video URL or relative path.',
                    );
                  }}
                  className="h-full w-full object-contain bg-black"
                />
              ) : canShowYoutube ? (
                <iframe
                  title={cinemaConfig.movieTitle}
                  src={resolvedSource.embedUrl}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                /* Graceful Dark-Glass Curtain Fallback */
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#0b132b] via-[#060b18] to-[#03050c] p-5 sm:p-8 text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#fbbf24]/45 bg-[#fbbf24]/12 text-[#fbbf24]">
                    {videoError || resolvedSource.kind === 'invalid' ? (
                      <AlertTriangle className="h-7 w-7 text-[#fbbf24]" aria-hidden="true" />
                    ) : (
                      <Film className="h-7 w-7 text-[#fbbf24]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="font-mono-num text-[10px] uppercase tracking-widest text-[#7dd3fc]">
                    {cinemaConfig.showtimeDate} · {cinemaConfig.hallSeatLabel}
                  </p>
                  <h3 className="font-display mt-1.5 text-xl sm:text-3xl font-bold text-[#f8fafc]">
                    {cinemaConfig.movieTitle}
                  </h3>
                  <p className="mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                    {videoError ||
                      resolvedSource.reason ||
                      'This screening screen is ready for a local ./video.mp4 path, Cloudflare R2 HTTPS video URL, or YouTube link.'}
                  </p>
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1 text-[11px] text-[#fde68a]">
                    <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>Screen ready for holiday feature presentation</span>
                  </div>
                </div>
              )}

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

            {/* Custom Dark-Glass Cinema Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 bg-[#050916]/92 px-3 sm:px-4 py-2.5">
              {canPlayDirectVideo ? (
                <>
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label={isPlaying ? 'Pause movie' : 'Play movie'}
                      className="rf-control-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[#fbbf24]/55 bg-[#fbbf24]/20 text-[#fde68a]"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4 ml-0.5" aria-hidden="true" />
                      )}
                    </button>

                    <span className="font-mono-num text-[11px] text-[#cbd5e1] shrink-0">
                      {formatVideoTime(currentSec)} / {formatVideoTime(durationSec)}
                    </span>

                    <input
                      type="range"
                      min={0}
                      max={durationSec || 100}
                      step={0.1}
                      value={Math.min(currentSec, durationSec || 100)}
                      onChange={handleSeek}
                      aria-label="Seek movie timeline"
                      className="rf-slider flex-1 min-w-[70px]"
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
                          ? `Loaded: ${subtitleFileName} (${subtitleCues.length} cues)`
                          : 'Load local .srt or .vtt subtitles'
                      }
                      className={`rf-control-btn inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${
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
                      <button
                        type="button"
                        onClick={() => {
                          setSubtitleCues([]);
                          setSubtitleFileName('');
                          setSubtitleOffsetSec(0);
                          setSubtitleError(null);
                        }}
                        aria-label="Clear subtitles"
                        className="rf-control-btn flex h-8 w-8 items-center justify-center rounded-full text-[#fca5a5]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleToggleMute}
                      aria-label={isMuted ? 'Unmute movie' : 'Mute movie'}
                      className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full text-[#e0f2fe]"
                    >
                      {isMuted ? (
                        <VolumeX className="h-4 w-4 text-[#ff5a5f]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleFullscreen}
                      aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                      className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full text-[#e0f2fe]"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                      ) : (
                        <Maximize2 className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#cbd5e1] min-w-0">
                    <span className="h-2 w-2 rounded-full bg-[#34d399] shrink-0" />
                    <span className="truncate">
                      {resolvedSource.kind === 'youtube'
                        ? youtubeFallbackNotice
                          ? 'Fallback theater view active'
                          : 'YouTube Theater Player · Park ./song.mp3 paused'
                        : `${cinemaConfig.showtimeDate} · ${cinemaConfig.hallSeatLabel}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {resolvedSource.kind === 'youtube' && (
                      <button
                        type="button"
                        onClick={() => {
                          setYoutubeFallbackNotice((prev) => !prev);
                          if (!youtubeFallbackNotice) {
                            onResumeBackgroundSong();
                          }
                        }}
                        className="rf-control-btn rounded-full px-3 py-1 text-[11px] font-medium text-[#fde68a]"
                      >
                        {youtubeFallbackNotice ? 'Retry Embed' : 'Show Screen Info'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleToggleFullscreen}
                      aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                      className="rf-control-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-[#e0f2fe]"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">Fullscreen</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quiet Song & Subtitle Status Note */}
        <p className="mt-2.5 text-center font-mono-num text-[10.5px] text-[#94a3b8]">
          {subtitleError
            ? subtitleError
            : subtitleFileName
              ? `Subtitles loaded: ${subtitleFileName} (${subtitleCues.length} lines)`
              : songIsPlaying
                ? 'Park music (./song.mp3) active — pauses automatically when film plays'
                : 'Theater ambiance muted for screening · Music restores on Home'}
        </p>
      </main>

      {/* Stylized Foreground Nocturnal Theater Seating Silhouettes */}
      <footer
        aria-hidden="true"
        className="pointer-events-none relative z-10 mx-auto w-full max-w-5xl px-4 pt-1 select-none opacity-85"
      >
        <div className="flex items-end justify-center gap-1.5 sm:gap-3">
          {Array.from({ length: 11 }).map((_, idx) => {
            const isCenter = idx >= 3 && idx <= 7;
            return (
              <div
                key={idx}
                className={`h-7 sm:h-10 flex-1 max-w-[68px] rounded-t-2xl border-t border-x ${
                  isCenter
                    ? 'border-[#fbbf24]/20 bg-gradient-to-b from-[#17213d] to-[#060914]'
                    : 'border-white/10 bg-gradient-to-b from-[#0f172a] to-[#040711]'
                }`}
              />
            );
          })}
        </div>
      </footer>

      {/* Inline Ticket Peek Overlay */}
      {showTicketDrawer && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowTicketDrawer(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040a]/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
        >
          <div className="w-full max-w-xl space-y-3 my-auto">
            <div className="flex items-center justify-between text-xs text-[#fde68a]">
              <span className="font-mono-num uppercase tracking-wider">
                Your Admitted Screening Pass
              </span>
              <button
                type="button"
                onClick={() => setShowTicketDrawer(false)}
                className="rf-control-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs text-[#e0f2fe]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Film</span>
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
  );
};
