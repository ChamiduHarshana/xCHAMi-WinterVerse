import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Film,
  Lock,
  Sparkles,
  Ticket,
  TrainFront,
} from 'lucide-react';
import type {
  CinemaMovieSlot,
  CinemaTheaterConfig,
  MovieTicketRecord,
} from '../park/types';
import { useWinterversePreferences } from '../context/WinterversePreferencesContext';

interface HomeRotatingMovieCardProps {
  cinemaConfig: CinemaTheaterConfig;
  coinsBalance: number;
  movieTicket: MovieTicketRecord | null;
  onOpenMovieTheater: (preferredMovieIndex?: 0 | 1 | 2) => void;
  onEnterParkForTrain: () => void;
}

const SLOT_PALETTES = [
  {
    accent: '#fbbf24',
    accentSoft: 'rgba(251, 191, 36, 0.22)',
    glow: 'radial-gradient(circle at 28% 22%, rgba(251, 191, 36, 0.28), rgba(245, 158, 11, 0.08) 46%, transparent 74%)',
    badgeClass: 'border-[#fbbf24]/45 bg-[#fbbf24]/14 text-[#fde68a]',
    bgFrom: '#1b1407',
    bgTo: '#060916',
  },
  {
    accent: '#67e8f9',
    accentSoft: 'rgba(103, 232, 249, 0.22)',
    glow: 'radial-gradient(circle at 32% 24%, rgba(103, 232, 249, 0.28), rgba(52, 211, 153, 0.1) 48%, transparent 74%)',
    badgeClass: 'border-[#67e8f9]/45 bg-[#67e8f9]/14 text-[#bae6fd]',
    bgFrom: '#071c2b',
    bgTo: '#050a18',
  },
  {
    accent: '#fb7185',
    accentSoft: 'rgba(251, 113, 133, 0.22)',
    glow: 'radial-gradient(circle at 30% 24%, rgba(251, 113, 133, 0.26), rgba(251, 191, 36, 0.1) 48%, transparent 74%)',
    badgeClass: 'border-[#fb7185]/45 bg-[#fb7185]/14 text-[#fecdd3]',
    bgFrom: '#230b17',
    bgTo: '#060916',
  },
] as const;

const ROTATION_INTERVAL_MS = 4400;

const FallbackPosterArt: React.FC<{
  slotIndex: number;
  title: string;
}> = ({ slotIndex, title }) => {
  const palette = SLOT_PALETTES[slotIndex % SLOT_PALETTES.length];
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-4 text-center"
      style={{
        background: `radial-gradient(circle at 50% 28%, ${palette.accentSoft}, transparent 60%), linear-gradient(155deg, ${palette.bgFrom} 0%, ${palette.bgTo} 100%)`,
      }}
    >
      <svg
        viewBox="0 0 320 220"
        className="absolute inset-0 h-full w-full opacity-80"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id={`posterGlow-${slotIndex}`} cx="50%" cy="38%" r="52%">
            <stop offset="0%" stopColor={palette.accent} stopOpacity="0.42" />
            <stop offset="100%" stopColor={palette.bgTo} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="220" fill={`url(#posterGlow-${slotIndex})`} />
        <circle cx="52" cy="40" r="1.4" fill="#e0f2fe" opacity="0.7" />
        <circle cx="118" cy="26" r="1.8" fill="#fef08a" opacity="0.85" />
        <circle cx="246" cy="34" r="1.5" fill="#e0f2fe" opacity="0.75" />
        <circle cx="278" cy="64" r="1.2" fill="#bae6fd" opacity="0.65" />
        <circle cx="84" cy="72" r="1.1" fill="#e0f2fe" opacity="0.55" />

        {slotIndex === 0 && (
          <g transform="translate(160, 108)">
            <polygon points="0,-54 -26,-10 26,-10" fill="#0f513d" opacity="0.9" />
            <polygon points="0,-32 -38,20 38,20" fill="#0b3f30" opacity="0.95" />
            <polygon points="0,-6 -50,52 50,52" fill="#083024" />
            <circle cx="0" cy="-58" r="7" fill="#fef08a" opacity="0.95" />
            <circle cx="-14" cy="6" r="3.2" fill="#fb7185" />
            <circle cx="16" cy="28" r="3.4" fill="#fbbf24" />
            <circle cx="-22" cy="38" r="3.2" fill="#67e8f9" />
          </g>
        )}

        {slotIndex === 1 && (
          <g transform="translate(160, 118)">
            <path
              d="M-120 -44 Q-40 -82 36 -50 T130 -60"
              fill="none"
              stroke="#67e8f9"
              strokeWidth="10"
              strokeOpacity="0.22"
              strokeLinecap="round"
            />
            <path
              d="M-110 -32 Q-30 -64 44 -38 T130 -44"
              fill="none"
              stroke="#34d399"
              strokeWidth="6"
              strokeOpacity="0.24"
              strokeLinecap="round"
            />
            <rect x="-56" y="-8" width="112" height="34" rx="8" fill="#1e293b" stroke="#67e8f9" strokeOpacity="0.45" />
            <rect x="-42" y="0" width="20" height="14" rx="3" fill="#fde68a" opacity="0.85" />
            <rect x="-12" y="0" width="20" height="14" rx="3" fill="#fde68a" opacity="0.85" />
            <rect x="18" y="0" width="20" height="14" rx="3" fill="#fde68a" opacity="0.85" />
            <circle cx="-34" cy="30" r="7" fill="#94a3b8" />
            <circle cx="0" cy="30" r="7" fill="#94a3b8" />
            <circle cx="34" cy="30" r="7" fill="#94a3b8" />
          </g>
        )}

        {slotIndex === 2 && (
          <g transform="translate(160, 110)">
            {[
              [-54, -26, 0.9],
              [0, -40, 1.05],
              [56, -20, 0.85],
            ].map(([lx, ly, s], i) => (
              <g key={i} transform={`translate(${lx}, ${ly}) scale(${s})`}>
                <circle cx="0" cy="0" r="24" fill={palette.accent} opacity="0.18" />
                <path d="M-10 -14 L10 -14 L7 12 L-7 12 Z" fill="#fb7185" opacity="0.9" />
                <circle cx="0" cy="3" r="4" fill="#fef08a" />
              </g>
            ))}
            <path d="M-140 58 Q0 32 140 58 L140 90 L-140 90 Z" fill="#0f172a" opacity="0.85" />
          </g>
        )}
      </svg>

      <div className="rf-gel-orb relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border-white/25">
        <Film className="h-5 w-5" style={{ color: palette.accent }} aria-hidden="true" />
      </div>
      <p className="relative z-10 mt-2.5 line-clamp-2 max-w-[90%] font-display text-base font-bold text-[#f8fafc] drop-shadow">
        {title}
      </p>
      <span className="relative z-10 mt-1 font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#cbd5e1]/85">
        Slot 0{slotIndex + 1} · Screening Poster
      </span>
    </div>
  );
};

export const HomeRotatingMovieCard: React.FC<HomeRotatingMovieCardProps> = ({
  cinemaConfig,
  coinsBalance,
  movieTicket,
  onOpenMovieTheater,
  onEnterParkForTrain,
}) => {
  const { t } = useWinterversePreferences();
  const movies: CinemaMovieSlot[] = useMemo(
    () => (cinemaConfig.movies || []).slice(0, 3),
    [cinemaConfig.movies],
  );

  const [activeIndex, setActiveIndex] = useState<0 | 1 | 2>(() => {
    const initial = cinemaConfig.activeMovieIndex ?? 0;
    return initial === 1 || initial === 2 ? initial : 0;
  });
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [failedPosterKeys, setFailedPosterKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setFailedPosterKeys({});
  }, [cinemaConfig.movies]);

  useEffect(() => {
    if (movies.length <= 1 || isPaused || reducedMotion) return;

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setDirection(1);
      setActiveIndex((prev) => ((prev + 1) % movies.length) as 0 | 1 | 2);
    }, ROTATION_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [movies.length, isPaused, reducedMotion]);

  if (movies.length === 0) return null;

  const safeIndex = (activeIndex % movies.length) as 0 | 1 | 2;
  const activeMovie = movies[safeIndex];
  const palette = SLOT_PALETTES[safeIndex % SLOT_PALETTES.length];
  const cost = Math.max(1, cinemaConfig.ticketCoinCost || 5);
  const hasUnusedTicket = Boolean(movieTicket && movieTicket.status === 'unused');
  const hasUsedTicket = Boolean(movieTicket && movieTicket.status === 'used');
  const isLockedToOther = Boolean(
    hasUnusedTicket && movieTicket?.movieId && movieTicket.movieId !== activeMovie.id,
  );

  const goToSlide = (nextIdx: number, dir: 1 | -1) => {
    const normalized = (((nextIdx % movies.length) + movies.length) % movies.length) as 0 | 1 | 2;
    setDirection(dir);
    setActiveIndex(normalized);
  };

  const handlePrev = () => {
    goToSlide(safeIndex - 1, -1);
  };

  const handleNext = () => {
    goToSlide(safeIndex + 1, 1);
  };

  return (
    <section
      id="cinema-showcase"
      aria-label="North Pole Movie Hall Rotating Lineup"
      className="lg:col-span-12 min-w-0"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
    >
      <div
        className="rf-glass-panel rf-spatial-card rf-fairy-strand relative overflow-hidden rounded-[28px] p-3.5 sm:p-5"
        style={{
          backgroundImage: `${palette.glow}, radial-gradient(125% 58% at 50% -6%, rgba(255, 255, 255, 0.14) 0%, rgba(186, 230, 253, 0.05) 44%, transparent 72%), linear-gradient(162deg, rgba(16, 28, 58, 0.66) 0%, rgba(8, 14, 32, 0.78) 56%, rgba(4, 8, 20, 0.86) 100%)`,
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-stretch gap-4 sm:gap-5">
          {/* Left: Rotating Gel Poster Frame (Click/Tap to Cycle Posters) */}
          <div className="relative w-full lg:w-[290px] xl:w-[320px] shrink-0">
            <button
              type="button"
              onClick={handleNext}
              aria-label={`Cycle movie poster (${safeIndex + 1} of ${movies.length}): ${activeMovie.movieTitle}`}
              className="group relative block w-full aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[196px] overflow-hidden rounded-[22px] border border-white/20 bg-[#040814] text-left shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.28),0_16px_36px_rgba(1,4,14,0.62)] focus-visible:outline-2 focus-visible:outline-[#67e8f9]"
            >
              {movies.map((slot, idx) => {
                const isCurrent = idx === safeIndex;
                const posterUrl = (slot.posterImage || '').trim();
                const posterKey = `${slot.id}:${posterUrl}`;
                const hasCustomPoster = Boolean(posterUrl) && !failedPosterKeys[posterKey];

                const slideTransform = isCurrent
                  ? 'opacity-100 scale-100 translate-x-0 z-10'
                  : direction >= 0
                    ? 'opacity-0 scale-[1.03] -translate-x-3 pointer-events-none z-0'
                    : 'opacity-0 scale-[1.03] translate-x-3 pointer-events-none z-0';

                return (
                  <div
                    key={slot.id}
                    aria-hidden={!isCurrent}
                    className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${slideTransform}`}
                  >
                    {hasCustomPoster ? (
                      <img
                        src={posterUrl}
                        alt={slot.movieTitle}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedPosterKeys((prev) => ({ ...prev, [posterKey]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <FallbackPosterArt slotIndex={idx} title={slot.movieTitle} />
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030610]/90 via-[#030610]/20 to-white/[0.06]"
                    />
                  </div>
                );
              })}

              {/* Top Specular Gloss & Feature Counter Pill */}
              <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-2">
                <span className="rf-glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono-num text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f8fafc]">
                  <span
                    className="h-1.5 w-1.5 rounded-full animate-pulse"
                    style={{ backgroundColor: palette.accent }}
                  />
                  <span>
                    0{safeIndex + 1} / 0{movies.length}
                  </span>
                </span>

                <span className="rf-glass-pill hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium text-[#cbd5e1] opacity-90 transition-opacity group-hover:opacity-100">
                  <Sparkles className="h-3 w-3 text-[#ffd166]" aria-hidden="true" />
                  <span>Tap to cycle</span>
                </span>
              </div>

              {/* Bottom Caption Inside Poster */}
              <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-20 flex items-center justify-between gap-2 text-[11px] text-[#e0f2fe]">
                <span className="truncate font-medium">
                  {activeMovie.showtimeDate || 'Holiday Screening'}
                </span>
                {activeMovie.durationLabel ? (
                  <span className="font-mono-num shrink-0 rounded-full bg-black/45 px-2 py-0.5 text-[10px] text-[#fde68a]">
                    {activeMovie.durationLabel}
                  </span>
                ) : null}
              </div>
            </button>
          </div>

          {/* Center: Rotating Movie Details + 3-Slot Interactive Dots & Thumbnails */}
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#7dd3fc]">
                    <Film className="h-3.5 w-3.5 text-[#ffd166] shrink-0" aria-hidden="true" />
                    <span className="truncate">{cinemaConfig.venueName}</span>
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono-num text-[10px] font-semibold tracking-wider ${palette.badgeClass}`}
                  >
                    {activeMovie.editionBadge || `FEATURE 0${safeIndex + 1}`}
                  </span>
                </div>

                {/* Prev / Next Gel Orbs */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous movie poster"
                    className="rf-gel-orb flex h-8 w-8 items-center justify-center rounded-full text-[#e0f2fe]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next movie poster"
                    className="rf-gel-orb flex h-8 w-8 items-center justify-center rounded-full text-[#e0f2fe]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div key={activeMovie.id} className="rf-poster-swap-in space-y-1">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc] leading-snug truncate">
                  {activeMovie.movieTitle}
                </h2>
                <p className="line-clamp-2 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                  {activeMovie.specialNote ||
                    'Now featured inside the North Pole Movie Hall — arrive via the 3D Park train or step straight inside.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-[#94a3b8]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-[#67e8f9]" aria-hidden="true" />
                  <span>{activeMovie.showtimeDate}</span>
                </span>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span className="truncate">{activeMovie.hallSeatLabel}</span>
              </div>
            </div>

            {/* Interactive 3-Movie Indicator Dots & Quick Slot Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <div
                className="rf-gel-well grid grid-cols-3 gap-1.5 rounded-[18px] p-1 flex-1"
                role="tablist"
                aria-label="Select featured movie to inspect"
              >
                {movies.map((slot, idx) => {
                  const isCurrent = idx === safeIndex;
                  const slotPalette = SLOT_PALETTES[idx % SLOT_PALETTES.length];
                  const slotPoster = (slot.posterImage || '').trim();
                  const slotKey = `${slot.id}:${slotPoster}`;
                  const showThumb = Boolean(slotPoster) && !failedPosterKeys[slotKey];

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      onClick={() => goToSlide(idx, idx >= safeIndex ? 1 : -1)}
                      className={`rf-gel-chip flex min-h-[38px] min-w-0 items-center gap-1.5 rounded-[13px] px-2 py-1 text-left ${
                        isCurrent
                          ? 'border-[#7dd3fc]/60 bg-white/[0.11] text-[#f8fafc] shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_12px_rgba(2,6,20,0.45)]'
                          : 'border-transparent bg-transparent text-[#94a3b8] hover:text-[#e0f2fe]'
                      }`}
                    >
                      <span className="relative h-6 w-5 shrink-0 overflow-hidden rounded-[6px] border border-white/15 bg-[#050a18]">
                        {showThumb ? (
                          <img
                            src={slotPoster}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span
                            className="flex h-full w-full items-center justify-center font-mono-num text-[9px] font-bold"
                            style={{ color: slotPalette.accent }}
                          >
                            {idx + 1}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[11px] font-semibold">
                        {slot.movieTitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Subtle Indicator Dots */}
              <div className="flex items-center justify-center gap-1.5 px-1 shrink-0" aria-hidden="true">
                {movies.map((slot, idx) => {
                  const isCurrent = idx === safeIndex;
                  return (
                    <span
                      key={slot.id}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        isCurrent
                          ? 'w-6 bg-gradient-to-r from-[#ffd166] to-[#67e8f9] shadow-[0_0_10px_rgba(103,232,249,0.55)]'
                          : 'w-2 bg-white/25'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Hall-Only Ticket Notice & Clean Jump Actions (NO Home Ticket Buying) */}
          <div className="flex flex-col justify-between gap-2.5 lg:w-[238px] xl:w-[254px] shrink-0 lg:border-l lg:border-white/10 lg:pl-5">
            <div className="rf-gel-well rounded-[20px] px-3.5 py-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#fde68a]">
                  {hasUnusedTicket ? (
                    <Ticket className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  ) : (
                    <Coins className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  )}
                  <span>
                    {hasUnusedTicket
                      ? '1 Active Ticket'
                      : `${coinsBalance}/${cost} Coins`}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num text-[10px] text-[#94a3b8]">
                  <Lock className="h-2.5 w-2.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>{t('hallOnlyBadge')}</span>
                </span>
              </div>
              <p className="text-[11px] leading-snug text-[#cbd5e1]">
                {hasUnusedTicket
                  ? isLockedToOther
                    ? `Pass #${movieTicket?.serialCode} is bound to "${movieTicket?.movieTitle}". Watch it first before switching.`
                    : `Pass #${movieTicket?.serialCode} is ready to scan at the Movie Hall gate.`
                  : hasUsedTicket
                    ? 'Previous pass used. Claim your next ticket inside the Movie Hall.'
                    : `Tickets (${cost} Coins) are issued exclusively inside the Movie Hall.`}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => onOpenMovieTheater(safeIndex)}
                className="rf-cta-luminous inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffd166] via-[#f59e0b] to-[#34d399] px-4 py-2 text-xs font-bold text-[#030610]"
              >
                <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('inspectMovieHall')}</span>
              </button>

              <button
                type="button"
                onClick={onEnterParkForTrain}
                className="rf-control-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#e0f2fe]"
              >
                <TrainFront className="h-3.5 w-3.5 text-[#67e8f9] shrink-0" aria-hidden="true" />
                <span className="truncate">{t('rideTrainPark')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
