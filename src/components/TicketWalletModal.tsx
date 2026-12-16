import React, { useEffect, useState } from 'react';
import { Coins, Film, Lock, Sparkles, Ticket, Trees, X } from 'lucide-react';
import type { CinemaTheaterConfig, MovieTicketRecord } from '../park/types';
import { LuxuryMovieTicketCard } from './LuxuryMovieTicketCard';

interface TicketWalletModalProps {
  isOpen: boolean;
  source: 'home' | 'park-booth';
  coinsBalance: number;
  movieTicket: MovieTicketRecord | null;
  cinemaConfig: CinemaTheaterConfig;
  visitorName: string;
  isAdminMode?: boolean;
  onSelectMovie?: (index: 0 | 1 | 2) => void;
  onRedeemTicket: () => void;
  onOpenTheater: () => void;
  onEnterParkToCollect?: () => void;
  onClose: () => void;
}

export const TicketWalletModal: React.FC<TicketWalletModalProps> = ({
  isOpen,
  source,
  coinsBalance,
  movieTicket,
  cinemaConfig,
  visitorName,
  isAdminMode = false,
  onSelectMovie,
  onRedeemTicket,
  onOpenTheater,
  onEnterParkToCollect,
  onClose,
}) => {
  const [failedPosterSlots, setFailedPosterSlots] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setFailedPosterSlots({});
  }, [cinemaConfig.movies]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cost = Math.max(1, cinemaConfig.ticketCoinCost || 5);
  const coinsNeeded = Math.max(0, cost - coinsBalance);
  const canAfford = coinsBalance >= cost;
  const progressPct = Math.min(100, Math.round((coinsBalance / cost) * 100));
  const movies = cinemaConfig.movies || [];
  const activeMovieIdx = cinemaConfig.activeMovieIndex ?? 0;
  const hasUnusedTicket = Boolean(movieTicket && movieTicket.status === 'unused');
  const hasUsedTicket = Boolean(movieTicket && movieTicket.status === 'used');
  void isAdminMode;

  const lockedSlotIdx =
    hasUnusedTicket && movieTicket?.movieId
      ? movies.findIndex((m) => m.id === movieTicket.movieId)
      : -1;
  const effectiveMovieIdx = lockedSlotIdx >= 0 ? lockedSlotIdx : activeMovieIdx;
  const lockedMovieTitle =
    (lockedSlotIdx >= 0 ? movies[lockedSlotIdx]?.movieTitle : movieTicket?.movieTitle) ||
    cinemaConfig.movieTitle;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Movie Hall Box Office and Ticket Pass"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030610]/84 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
    >
      <div className="rf-glass-panel rf-spatial-card rf-modal-enter my-auto w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-[28px] border-[#fbbf24]/28 p-4 sm:p-6 text-[#f8fafc] space-y-4">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="rf-gel-orb flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[#fbbf24]/45 text-[#fbbf24]">
              <Ticket className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.14em]">
                <span className="inline-flex items-center gap-1.5 text-[#fde68a]">
                  <Coins className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>{coinsBalance} Coins</span>
                </span>
                {hasUnusedTicket && (
                  <>
                    <span className="text-white/25" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#a7f3d0]">
                      <Ticket className="h-3 w-3" aria-hidden="true" />
                      <span>1 Active Ticket · Scan at Gate</span>
                    </span>
                  </>
                )}
                {hasUsedTicket && (
                  <>
                    <span className="text-white/25" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#fecdd3]">
                      <Ticket className="h-3 w-3" aria-hidden="true" />
                      <span>Previous Ticket Used · Buy Next</span>
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
                Movie Hall Box Office
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#cbd5e1]">
                {cinemaConfig.venueName} ·{' '}
                {hasUnusedTicket ? `Locked Screening: ${lockedMovieTitle}` : `Featured: ${cinemaConfig.movieTitle}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket counter"
            className="rf-control-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#cbd5e1] hover:text-[#f8fafc]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rf-gel-divider" />

        {/* 1-Active-Ticket Rule Lock Notice */}
        {hasUnusedTicket && movieTicket && (
          <div className="rf-gel-well flex items-start gap-2.5 rounded-[20px] border border-[#fbbf24]/40 bg-[#fbbf24]/[0.08] px-3.5 py-2.5 text-xs text-[#fde68a]">
            <Lock className="h-4 w-4 text-[#fbbf24] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              Only <strong className="text-[#f8fafc]">1 active ticket</strong> is allowed at a time. Scan and watch{' '}
              <strong className="text-[#f8fafc]">&ldquo;{lockedMovieTitle}&rdquo;</strong> using pass{' '}
              <span className="font-mono-num font-bold text-[#a7f3d0]">#{movieTicket.serialCode}</span> before selecting or buying another movie.
            </p>
          </div>
        )}

        {/* 3-Movie Featured Screening Selector */}
        {movies.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#94a3b8]">
              <span className="font-mono-num font-semibold uppercase tracking-[0.14em] text-[#fde68a]">
                {hasUnusedTicket
                  ? 'Active Pass Movie (Other Slots Locked)'
                  : 'Choose Movie Screening (1 Ticket = 1 Movie)'}
              </span>
              <span className="font-mono-num text-[#7dd3fc]">
                Movie {effectiveMovieIdx + 1}/3
              </span>
            </div>
            <div className="rf-gel-well grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-[22px] p-1.5">
              {movies.slice(0, 3).map((slot, idx) => {
                const slotIdx = idx as 0 | 1 | 2;
                const isSelected = effectiveMovieIdx === slotIdx;
                const isLockedOut = hasUnusedTicket && !isSelected;
                const hasPoster = Boolean(slot.posterImage) && !failedPosterSlots[slotIdx];
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={isLockedOut}
                    onClick={() => onSelectMovie?.(slotIdx)}
                    aria-pressed={isSelected}
                    className={`rf-gel-chip flex items-center gap-2.5 rounded-2xl p-2 text-left ${
                      isSelected
                        ? 'border-[#fbbf24]/75 bg-[#fbbf24]/18 shadow-[0_6px_18px_rgba(251,191,36,0.18)]'
                        : isLockedOut
                          ? 'opacity-45 cursor-not-allowed'
                          : 'hover:border-white/25'
                    }`}
                  >
                    <div className="relative h-11 w-9 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-gradient-to-br from-[#131d3b] to-[#261428]">
                      {hasPoster ? (
                        <img
                          src={slot.posterImage}
                          alt={`${slot.movieTitle} poster`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedPosterSlots((prev) => ({ ...prev, [slotIdx]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Film className="h-4 w-4 text-[#fbbf24]/80" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 font-mono-num text-[9.5px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                        <span>
                          Movie {slotIdx + 1}
                          {isSelected ? ' · Selected' : ''}
                        </span>
                        {isLockedOut && <Lock className="h-2.5 w-2.5 text-[#94a3b8]" aria-hidden="true" />}
                      </p>
                      <p className="truncate text-xs font-semibold text-[#f8fafc]">
                        {slot.movieTitle}
                      </p>
                      <p className="truncate font-mono-num text-[10px] text-[#94a3b8]">
                        {slot.showtimeDate}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Body: Valid Unused Ticket OR Used/Empty Coin Exchange */}
        {hasUnusedTicket && movieTicket ? (
          <div className="space-y-4">
            <LuxuryMovieTicketCard
              config={cinemaConfig}
              ticket={movieTicket}
              fallbackHolderName={visitorName}
            />

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rf-control-btn inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-2 text-xs sm:text-sm font-medium text-[#e0f2fe]"
              >
                {source === 'park-booth' ? 'Walk to Turnstile Gate' : 'Close'}
              </button>

              {source === 'home' && (
                <button
                  type="button"
                  onClick={onOpenTheater}
                  className="rf-cta-luminous inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#f59e0b] to-[#34d399] px-6 py-2.5 text-xs sm:text-sm font-bold text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.36)]"
                >
                  <Film className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Enter 3D Movie Theater</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {hasUsedTicket && movieTicket && (
              <div className="rf-gel-well rounded-[20px] border border-[#fb7185]/40 bg-[#fb7185]/[0.08] px-3.5 py-2.5 text-xs text-[#fecdd3]">
                Your previous pass <span className="font-mono-num font-bold">#{movieTicket.serialCode}</span> was already redeemed for 1 movie watch. Each ticket admits one screening — exchange{' '}
                <span className="font-mono-num font-bold text-[#fde68a]">{cost} Golden Coins</span> below for a fresh unused pass.
              </div>
            )}

            {/* Ticket Cost & Progress Card */}
            <div className="rf-gel-well rounded-[22px] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="rf-gel-orb flex h-11 w-11 items-center justify-center rounded-full border-[#fbbf24]/45 text-[#fbbf24]">
                    <Ticket className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#f8fafc]">
                      {hasUsedTicket
                        ? 'New Single-Use Movie Ticket'
                        : 'Official Movie Theater Ticket'}
                    </p>
                    <p className="text-xs text-[#94a3b8]">
                      Cost: <span className="font-mono-num font-bold text-[#fde68a]">{cost} Golden Coins</span> · 1 screening per pass
                    </p>
                  </div>
                </div>

                <span
                  className={`font-mono-num text-xs font-bold ${
                    canAfford ? 'text-[#a7f3d0]' : 'text-[#fde68a]'
                  }`}
                >
                  {coinsBalance} / {cost}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="rf-gel-well h-3 w-full overflow-hidden rounded-full p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)] ${
                    canAfford
                      ? 'bg-gradient-to-r from-[#fbbf24] to-[#34d399]'
                      : 'bg-gradient-to-r from-[#f59e0b] to-[#fde047]'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {canAfford ? (
                <p className="text-xs sm:text-sm text-[#a7f3d0]">
                  You have enough Golden Coins! Exchange{' '}
                  <span className="font-mono-num font-bold">{cost} Coins</span> to mint a fresh unused{' '}
                  <span className="font-semibold text-[#fde68a]">Luxury Movie Ticket</span> and enter the Christmas Movie Theater.
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-[#e0f2fe]">
                  Collect{' '}
                  <span className="font-mono-num font-bold text-[#fbbf24]">
                    {coinsNeeded} more {coinsNeeded === 1 ? 'Golden Coin' : 'Golden Coins'}
                  </span>{' '}
                  falling from the snowy sky inside the 3D Christmas Park to unlock a new ticket!
                </p>
              )}
            </div>

            {/* Used Pass Receipt or Preview Teaser */}
            <div className="opacity-90">
              <LuxuryMovieTicketCard
                config={cinemaConfig}
                ticket={hasUsedTicket ? movieTicket : null}
                fallbackHolderName={visitorName}
                compact
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
              {!canAfford && source === 'home' && onEnterParkToCollect && (
                <button
                  type="button"
                  onClick={onEnterParkToCollect}
                  className="rf-cta-luminous inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7dd3fc] via-[#34d399] to-[#fbbf24] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#050814]"
                >
                  <Trees className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Explore Park &amp; Collect Coins</span>
                </button>
              )}

              {canAfford && (
                <button
                  type="button"
                  onClick={onRedeemTicket}
                  className="rf-cta-luminous inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#f59e0b] to-[#34d399] px-6 py-2.5 text-xs sm:text-sm font-bold text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.38)]"
                >
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {hasUsedTicket
                      ? `Exchange ${cost} Coins for New Ticket`
                      : `Exchange ${cost} Coins for Movie Ticket`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="rf-control-btn inline-flex min-h-[42px] items-center justify-center rounded-full px-4 py-2 text-xs font-medium text-[#cbd5e1]"
              >
                {source === 'park-booth' ? 'Back to Park' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
