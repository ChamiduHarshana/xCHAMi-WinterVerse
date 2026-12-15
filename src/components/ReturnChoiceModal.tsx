import React, { useState } from 'react';
import { LogOut, Sparkles, Star, Ticket, TrainFront } from 'lucide-react';

interface ReturnChoiceModalProps {
  isOpen: boolean;
  visitorName?: string;
  personaName: string;
  canPlaceTreeStar?: boolean;
  treeStarPlaced?: boolean;
  onPlaceStarOnTree?: () => void;
  onExitPark: () => void;
  onSummonTrain: () => void;
}

export const ReturnChoiceModal: React.FC<ReturnChoiceModalProps> = ({
  isOpen,
  visitorName = '',
  personaName,
  canPlaceTreeStar = false,
  treeStarPlaced = false,
  onPlaceStarOnTree,
  onExitPark,
  onSummonTrain,
}) => {
  const [ticketRevealed, setTicketRevealed] = useState(false);

  if (!isOpen) return null;

  const passengerLabel = visitorName.trim() || personaName || 'Holiday Guest';

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/76 backdrop-blur-md p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={ticketRevealed ? 'North Pole Express VIP Train Ticket' : 'Return Landing Choice'}
    >
      {!ticketRevealed ? (
        <div className="rf-glass-panel rf-modal-enter w-full max-w-md rounded-[28px] border border-[#fbbf24]/38 p-6 sm:p-7 text-center text-[#f8fafc] shadow-2xl">
          <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#fbbf24]/45 bg-gradient-to-br from-[#ff5a5f]/25 to-[#fbbf24]/25 shadow-lg">
            {canPlaceTreeStar ? (
              <Star className="h-6 w-6 text-[#fde047] fill-[#fde047]/35" aria-hidden="true" />
            ) : (
              <Ticket className="h-6 w-6 text-[#fbbf24]" aria-hidden="true" />
            )}
          </div>

          <p className="font-mono-num text-[11px] uppercase tracking-wider text-[#7dd3fc]">
            Safe Landing · Tree Plaza
          </p>
          <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
            {canPlaceTreeStar ? 'Crown the Giant Tree!' : 'One More Holiday Surprise?'}
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
            {canPlaceTreeStar ? (
              <>
                You brought back the{' '}
                <span className="font-semibold text-[#fde047]">Celestial Christmas Star</span>!
                Send it soaring to the peak of the Giant Tree, or claim the{' '}
                <span className="font-semibold text-[#fde68a]">North Pole Express Train Ticket</span>{' '}
                waiting for <span className="font-semibold text-[#f8fafc]">{passengerLabel}</span>.
              </>
            ) : (
              <>
                Santa&apos;s sleigh returned you safely to the park—and Santa just left a{' '}
                <span className="font-semibold text-[#fde68a]">North Pole Express Train Ticket</span>{' '}
                waiting for <span className="font-semibold text-[#f8fafc]">{passengerLabel}</span>!
              </>
            )}
          </p>

          {treeStarPlaced && !canPlaceTreeStar && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#34d399]/45 bg-[#34d399]/16 px-3 py-1 text-[11px] font-medium text-[#a7f3d0]">
              <Star className="h-3.5 w-3.5 text-[#fde047] fill-[#fde047]" aria-hidden="true" />
              <span>Giant Central Tree Crowned with Celestial Star!</span>
            </div>
          )}

          {canPlaceTreeStar && onPlaceStarOnTree && (
            <div className="mt-5">
              <button
                type="button"
                onClick={onPlaceStarOnTree}
                className="rf-cta-luminous inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fde047] via-[#fbbf24] to-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#050814] shadow-[0_10px_30px_rgba(253,224,71,0.45)]"
              >
                <Star className="h-4 w-4 shrink-0 fill-[#050814]/20" aria-hidden="true" />
                <span>Place Star on Giant Tree</span>
              </button>
            </div>
          )}

          <div
            className={`${
              canPlaceTreeStar ? 'mt-3' : 'mt-6'
            } flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5`}
          >
            <button
              type="button"
              onClick={onExitPark}
              className="rf-control-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-medium text-[#cbd5e1] whitespace-nowrap"
            >
              <LogOut className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
              <span>Exit Park</span>
            </button>

            <button
              type="button"
              onClick={() => setTicketRevealed(true)}
              className={`${
                canPlaceTreeStar
                  ? 'rf-control-btn border-[#fbbf24]/50 bg-[#fbbf24]/15 text-[#fde68a]'
                  : 'rf-cta-luminous bg-gradient-to-r from-[#fbbf24] via-[#f59e0b] to-[#ff5a5f] text-[#050814] shadow-[0_8px_28px_rgba(251,191,36,0.38)] font-bold'
              } inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap`}
            >
              <Ticket className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Accept North Pole Train Ticket</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rf-glass-panel rf-modal-enter w-full max-w-md rounded-[28px] border border-[#fbbf24]/55 p-6 sm:p-7 text-center text-[#f8fafc] shadow-2xl">
          <div className="rounded-2xl border border-[#fbbf24]/50 bg-gradient-to-br from-[#7f1d1d]/45 via-[#0f172a]/85 to-[#064e3b]/45 p-4 text-left shadow-inner">
            <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2.5">
              <div className="flex items-center gap-2">
                <TrainFront className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
                <span className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#fde68a]">
                  North Pole Express · VIP
                </span>
              </div>
              <span className="rounded-full border border-[#34d399]/50 bg-[#34d399]/18 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[#a7f3d0]">
                BOARDING NOW
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#94a3b8]">
                  Passenger
                </p>
                <p className="mt-0.5 font-semibold text-[#f8fafc] truncate">{passengerLabel}</p>
              </div>
              <div>
                <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#94a3b8]">
                  Platform
                </p>
                <p className="mt-0.5 font-semibold text-[#7dd3fc]">Behind You · South</p>
              </div>
              <div className="col-span-2">
                <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#94a3b8]">
                  Destination
                </p>
                <p className="mt-0.5 font-semibold text-[#fde68a]">
                  Snow Ridge Slide &amp; Santa&apos;s Party Palace
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
            Listen for the steam whistle! The North Pole Express is rolling up right behind you to carry you into the winter forest and up the mountain.
          </p>

          <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTicketRevealed(false);
                onExitPark();
              }}
              className="rf-control-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-[#cbd5e1] whitespace-nowrap"
            >
              <LogOut className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
              <span>Exit</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTicketRevealed(false);
                onSummonTrain();
              }}
              className="rf-cta-luminous inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff5a5f] via-[#fbbf24] to-[#34d399] px-6 py-2.5 text-xs sm:text-sm font-bold text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.42)] whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Summon North Pole Train</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
