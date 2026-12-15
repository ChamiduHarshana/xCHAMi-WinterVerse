import React, { useEffect } from 'react';
import { Coins, Film, Sparkles, Ticket, Trees, X } from 'lucide-react';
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
  onRedeemTicket,
  onOpenTheater,
  onEnterParkToCollect,
  onClose,
}) => {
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

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={source === 'park-booth' ? 'Cinema Ticket Booth' : 'Golden Coins and Movie Ticket'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040711]/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
    >
      <div className="rf-glass-panel rf-modal-enter my-auto w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-[28px] border border-[#fbbf24]/35 p-4 sm:p-6 text-[#f8fafc] space-y-4">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fbbf24]/45 bg-[#fbbf24]/15 px-3 py-0.5 text-[11px] font-semibold text-[#fde68a]">
                <Coins className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                <span className="font-mono-num">{coinsBalance} Coins</span>
              </span>
              {movieTicket && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#34d399]/50 bg-[#34d399]/16 px-2.5 py-0.5 text-[11px] font-semibold text-[#a7f3d0]">
                  <Ticket className="h-3 w-3" aria-hidden="true" />
                  <span>Ticket Unlocked</span>
                </span>
              )}
            </div>
            <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
              {source === 'park-booth'
                ? 'Cinema Ticket Booth'
                : movieTicket
                  ? 'Your Christmas Movie Pass'
                  : 'Golden Coin Wallet & Ticket Booth'}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#cbd5e1]">
              {cinemaConfig.venueName} · Now Featuring: {cinemaConfig.movieTitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket modal"
            className="rf-control-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#cbd5e1] hover:text-[#f8fafc]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body: Unlocked Ticket OR Coin Exchange */}
        {movieTicket ? (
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
                {source === 'park-booth' ? 'Continue Exploring Park' : 'Close'}
              </button>

              <button
                type="button"
                onClick={onOpenTheater}
                className="rf-cta-luminous inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#f59e0b] to-[#34d399] px-6 py-2.5 text-xs sm:text-sm font-bold text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.36)]"
              >
                <Film className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {source === 'park-booth' ? 'Enter 3D Movie Theater' : 'Enter 3D Movie Theater'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Ticket Cost & Progress Card */}
            <div className="rounded-2xl border border-white/14 bg-white/[0.04] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#fbbf24]/45 bg-[#fbbf24]/15 text-[#fbbf24]">
                    <Ticket className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#f8fafc]">
                      Official Movie Theater Ticket
                    </p>
                    <p className="text-xs text-[#94a3b8]">
                      Cost: <span className="font-mono-num font-bold text-[#fde68a]">{cost} Golden Coins</span>
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-3 py-1 font-mono-num text-xs font-bold ${
                    canAfford
                      ? 'border border-[#34d399]/50 bg-[#34d399]/18 text-[#a7f3d0]'
                      : 'border border-[#fbbf24]/40 bg-[#fbbf24]/14 text-[#fde68a]'
                  }`}
                >
                  {coinsBalance} / {cost}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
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
                  <span className="font-mono-num font-bold">{cost} Coins</span> to mint your{' '}
                  <span className="font-semibold text-[#fde68a]">Luxury Movie Ticket</span> and unlock the Christmas Movie Theater.
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-[#e0f2fe]">
                  Collect{' '}
                  <span className="font-mono-num font-bold text-[#fbbf24]">
                    {coinsNeeded} more {coinsNeeded === 1 ? 'Golden Coin' : 'Golden Coins'}
                  </span>{' '}
                  falling from the snowy sky inside the 3D Christmas Park to unlock your ticket!
                </p>
              )}
            </div>

            {/* Ticket Preview Teaser */}
            <div className="opacity-85">
              <LuxuryMovieTicketCard
                config={cinemaConfig}
                ticket={null}
                fallbackHolderName={visitorName}
                compact
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
              {isAdminMode && (
                <button
                  type="button"
                  onClick={onOpenTheater}
                  className="rf-control-btn inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/14 px-4 py-2 text-xs font-semibold text-[#bae6fd]"
                >
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Admin: Preview 3D Theater</span>
                </button>
              )}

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
                  <span>Exchange {cost} Coins for Movie Ticket</span>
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
