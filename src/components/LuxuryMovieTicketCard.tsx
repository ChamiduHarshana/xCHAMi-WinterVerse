import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Film,
  Link2,
  MapPin,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import type {
  CinemaMovieSlot,
  CinemaTheaterConfig,
  MovieTicketRecord,
} from '../park/types';

interface LuxuryMovieTicketCardProps {
  config: CinemaTheaterConfig;
  ticket: MovieTicketRecord | null;
  fallbackHolderName?: string;
  compact?: boolean;
  inviteWish?: string;
  slotOverride?: CinemaMovieSlot;
}

function buildInviteUrl(senderName: string, wishText: string): string {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    url.hash = '';
    url.searchParams.delete('to');
    url.searchParams.delete('note');
    url.searchParams.delete('from');
    url.searchParams.delete('wish');
    url.searchParams.delete('accent');
    url.searchParams.set('from', senderName.trim().slice(0, 28) || 'Holiday Guest');
    url.searchParams.set('wish', wishText.trim().slice(0, 120));
    url.searchParams.set('accent', '#fbbf24');
    return url.toString();
  } catch {
    return '';
  }
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const LuxuryMovieTicketCard: React.FC<LuxuryMovieTicketCardProps> = ({
  config,
  ticket,
  fallbackHolderName = 'Holiday Guest',
  compact = false,
  inviteWish,
  slotOverride,
}) => {
  const ticketSlotId = ticket?.movieId || ticket?.usedForMovieId;
  const matchedTicketSlot = ticketSlotId
    ? config.movies?.find((m) => m.id === ticketSlotId)
    : undefined;
  const activeSlot =
    slotOverride || matchedTicketSlot || config.movies?.[config.activeMovieIndex ?? 0];
  const holderName = (ticket?.holderName || fallbackHolderName || 'Holiday Guest').trim();
  const venueName = config.venueName || 'North Pole Midnight Cinema';
  const movieTitle =
    activeSlot?.movieTitle ||
    ticket?.movieTitle ||
    config.movieTitle ||
    'A Starlight Winter Evening';
  const showtimeDate =
    activeSlot?.showtimeDate || config.showtimeDate || 'Dec 24 · 8:30 PM';
  const hallSeatLabel =
    activeSlot?.hallSeatLabel || config.hallSeatLabel || 'Royal Box · Row A, Seat 07';
  const specialNote =
    activeSlot?.specialNote ??
    (config.specialNote || 'Complimentary Holiday Screening · Warm cocoa welcome');
  const editionBadge =
    activeSlot?.editionBadge || config.editionBadge || '2027 HOLIDAY EDITION';
  const durationLabel = (activeSlot?.durationLabel || '').trim();
  const posterImage = (activeSlot?.posterImage ?? config.posterImage ?? '').trim();

  const [posterLoadFailed, setPosterLoadFailed] = useState(false);

  useEffect(() => {
    setPosterLoadFailed(false);
  }, [posterImage]);

  const serialPrefix = useMemo(() => {
    const cleaned = (config.ticketSerialPrefix || 'XMAS-2027')
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 14);
    return cleaned || 'XMAS-2027';
  }, [config.ticketSerialPrefix]);

  const previewSerial = useMemo(() => {
    const seed = `${holderName}|${movieTitle}`.toUpperCase();
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[(hash >>> (i * 5)) % chars.length];
    }
    return `${serialPrefix}-${code}`;
  }, [holderName, movieTitle, serialPrefix]);

  const serialCode = ticket?.serialCode || previewSerial;

  const [inviteCopied, setInviteCopied] = useState(false);
  const [serialCopied, setSerialCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const serialTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (serialTimerRef.current !== null) window.clearTimeout(serialTimerRef.current);
    };
  }, []);

  const defaultInviteWish = useMemo(() => {
    if (inviteWish?.trim()) return inviteWish.trim().slice(0, 120);
    return `Watch "${movieTitle}" with me at ${venueName} (${showtimeDate})!`.slice(0, 120);
  }, [inviteWish, movieTitle, venueName, showtimeDate]);

  const handleCopyInviteLink = async () => {
    const link = buildInviteUrl(holderName, defaultInviteWish);
    const ok = await copyTextSafe(link);
    if (ok) {
      setInviteCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setInviteCopied(false);
        copyTimerRef.current = null;
      }, 2500);
    }
  };

  const handleCopySerial = async () => {
    const ok = await copyTextSafe(serialCode);
    if (ok) {
      setSerialCopied(true);
      if (serialTimerRef.current !== null) window.clearTimeout(serialTimerRef.current);
      serialTimerRef.current = window.setTimeout(() => {
        setSerialCopied(false);
        serialTimerRef.current = null;
      }, 2000);
    }
  };

  const showPosterImg = Boolean(posterImage) && !posterLoadFailed;
  const isUsedTicket = ticket?.status === 'used';
  const usedMovieNote = useMemo(() => {
    if (!isUsedTicket) return '';
    const titlePart = ticket?.usedForMovieTitle
      ? `Watched "${ticket.usedForMovieTitle}"`
      : 'Single-use screening redeemed';
    if (ticket?.usedAt) {
      try {
        const formatted = new Date(ticket.usedAt).toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });
        return `${titlePart} · ${formatted}`;
      } catch {
        return titlePart;
      }
    }
    return titlePart;
  }, [isUsedTicket, ticket?.usedAt, ticket?.usedForMovieTitle]);

  return (
    <div
      className="relative overflow-hidden rounded-[20px] border border-[#fbbf24]/38 bg-gradient-to-br from-[#060c1a]/96 via-[#030610]/98 to-[#0e0814]/96 text-[#f8fafc] shadow-[0_18px_50px_rgba(0,0,0,0.68),0_0_28px_rgba(251,191,36,0.12)]"
      role="region"
      aria-label="Official Christmas Movie Theater Ticket"
    >
      {/* Top gold foil hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-[2px] w-full bg-gradient-to-r from-[#f59e0b] via-[#fef08a] to-[#34d399]"
      />

      {/* Subtle diagonal gold watermark glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-[#fbbf24]/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-12 h-36 w-36 rounded-full bg-[#34d399]/8 blur-2xl"
      />

      <div className="relative flex flex-col sm:flex-row">
        {/* Main Admission Ticket Body */}
        <div className={`flex-1 min-w-0 ${compact ? 'p-3.5 sm:p-4' : 'p-4 sm:p-5'} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-[10px] font-semibold uppercase tracking-[0.14em]">
              <span className="inline-flex items-center gap-1 text-[#fde68a]">
                <Sparkles className="h-3 w-3 text-[#fbbf24]" aria-hidden="true" />
                <span>
                  {ticket
                    ? ticket.grantedByAdmin
                      ? 'VIP Admin Pass'
                      : 'Official Cinema Pass'
                    : 'Pass Preview'}
                </span>
              </span>
              {ticket && (
                <>
                  <span className="text-white/25" aria-hidden="true">·</span>
                  <span className={isUsedTicket ? 'text-[#fecdd3]' : 'text-[#a7f3d0]'}>
                    {isUsedTicket ? 'Used · 1 Screening' : 'Unused · Valid'}
                  </span>
                </>
              )}
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="text-[#7dd3fc]">{editionBadge}</span>
              {durationLabel && (
                <>
                  <span className="text-white/25" aria-hidden="true">·</span>
                  <span className="text-[#cbd5e1]">{durationLabel}</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleCopySerial()}
              title="Copy Ticket Pass Serial"
              className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#030610]/70 px-2.5 py-0.5 font-mono-num text-[10.5px] font-bold tracking-wider text-[#fde68a] transition hover:border-[#fbbf24]/45 hover:bg-[#fbbf24]/10"
            >
              <span>#{serialCode}</span>
              {serialCopied ? (
                <Check className="h-3 w-3 text-[#34d399]" aria-hidden="true" />
              ) : (
                <Copy className="h-2.5 w-2.5 text-[#94a3b8]" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Custom Movie / Ticket Artwork Frame (Zero-Broken-Image Safe Fallback) */}
            <div
              className={`relative shrink-0 overflow-hidden rounded-xl border border-[#fbbf24]/35 bg-gradient-to-br from-[#0e1730] via-[#070d1d] to-[#1a0d1c] shadow-[0_6px_18px_rgba(0,0,0,0.45)] ${
                compact ? 'h-16 w-12 sm:h-[70px] sm:w-[54px]' : 'h-20 w-14 sm:h-24 sm:w-[70px]'
              }`}
            >
              {showPosterImg ? (
                <img
                  src={posterImage}
                  alt={`${movieTitle} artwork`}
                  referrerPolicy="no-referrer"
                  onError={() => setPosterLoadFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-1 text-center">
                  <Film className="h-5 w-5 text-[#fbbf24]/85" aria-hidden="true" />
                  <span className="font-mono-num text-[8px] font-bold uppercase tracking-wider text-[#fde68a]/75">
                    VR
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#7dd3fc]">
                <Film className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                <span className="truncate">{venueName}</span>
              </p>
              <h3
                className={`font-display mt-1 font-bold tracking-tight text-[#f8fafc] leading-snug ${
                  compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                }`}
              >
                {movieTitle}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-white/10 bg-[#030610]/65 p-3 text-xs">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-[#94a3b8]">Ticket Holder</p>
              <p className="mt-0.5 font-semibold text-[#fde68a] truncate">{holderName}</p>
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#94a3b8]">
                <Calendar className="h-3 w-3 text-[#7dd3fc]" aria-hidden="true" />
                <span>Showtime &amp; Date</span>
              </p>
              <p className="mt-0.5 font-mono-num text-[11.5px] font-semibold text-[#e0f2fe] truncate">
                {showtimeDate}
              </p>
            </div>
            <div className="sm:col-span-2 min-w-0 border-t border-white/10 pt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#94a3b8]">
                  <MapPin className="h-3 w-3 text-[#34d399]" aria-hidden="true" />
                  <span>Hall &amp; Seat</span>
                </p>
                <p className="mt-0.5 font-mono-num text-[11.5px] font-semibold text-[#a7f3d0] truncate">
                  {hallSeatLabel}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-[9.5px] uppercase tracking-wider text-[#94a3b8]">Pass Serial</p>
                <p className="mt-0.5 font-mono-num text-[11px] font-bold tracking-wider text-[#fde68a]">
                  {serialCode}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {isUsedTicket && usedMovieNote ? (
              <p className="min-w-0 flex-1 text-[11px] font-medium text-[#fecdd3] truncate">
                {usedMovieNote}
              </p>
            ) : specialNote ? (
              <p className="min-w-0 flex-1 text-[11px] italic text-[#cbd5e1] truncate">
                &ldquo;{specialNote}&rdquo;
              </p>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => void handleCopyInviteLink()}
              className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                inviteCopied
                  ? 'border-[#34d399]/60 bg-[#34d399]/20 text-[#a7f3d0]'
                  : 'border-[#7dd3fc]/40 bg-[#7dd3fc]/10 text-[#bae6fd] hover:border-[#fbbf24]/55 hover:bg-[#fbbf24]/15 hover:text-[#fde68a]'
              }`}
            >
              {inviteCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>Invite Link Copied!</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Copy Invite Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Perforation Divider with Semicircle Notches */}
        <div className="relative flex sm:flex-col items-center justify-center">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-6 rounded-full border border-[#fbbf24]/30 bg-[#030610]"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -bottom-3 left-1/2 -translate-x-1/2 h-6 w-6 rounded-full border border-[#fbbf24]/30 bg-[#030610]"
          />
          <div
            aria-hidden="true"
            className="sm:hidden absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full border border-[#fbbf24]/30 bg-[#030610]"
          />
          <div
            aria-hidden="true"
            className="sm:hidden absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full border border-[#fbbf24]/30 bg-[#030610]"
          />
          <div
            aria-hidden="true"
            className="w-full sm:w-px h-px sm:h-full border-t sm:border-t-0 sm:border-l border-dashed border-[#fbbf24]/35 mx-4 sm:mx-0 sm:my-4"
          />
        </div>

        {/* Luxury Tear-Off Stub */}
        <div
          className={`flex sm:flex-col items-center justify-between gap-3 sm:w-[144px] shrink-0 bg-[#fbbf24]/[0.04] ${
            compact ? 'px-4 py-3' : 'p-4 sm:py-5'
          }`}
        >
          <div className="flex sm:flex-col items-center gap-2 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#fbbf24]/55 bg-gradient-to-br from-[#fbbf24]/25 to-[#f59e0b]/10 shadow-[0_0_20px_rgba(251,191,36,0.22)]">
              <Star className="h-5 w-5 text-[#fde047] fill-[#fbbf24]/55" aria-hidden="true" />
            </div>
            <div className="text-left sm:text-center">
              <p className="font-mono-num text-[9.5px] font-bold uppercase tracking-widest text-[#fde68a]">
                NORTH POLE
              </p>
              <p className="font-mono-num text-[10px] font-semibold text-[#7dd3fc]">2027 SEAL</p>
            </div>
          </div>

          <div className="text-right sm:text-center space-y-1">
            <p
              className={`inline-flex items-center gap-1 font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] ${
                isUsedTicket ? 'text-[#fecdd3]' : 'text-[#a7f3d0]'
              }`}
            >
              <Ticket className="h-3 w-3" aria-hidden="true" />
              <span>{ticket ? (isUsedTicket ? 'USED PASS' : 'ADMIT ONE') : 'PREVIEW'}</span>
            </p>
            <p className="font-mono-num text-[9.5px] font-semibold tracking-widest text-[#fde68a]/90">
              #{serialCode}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
