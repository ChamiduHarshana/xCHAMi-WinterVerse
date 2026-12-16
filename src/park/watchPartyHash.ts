export interface WatchPartyPayload {
  movieIndex: 0 | 1 | 2;
  seatIndex?: number;
  seatLabel?: string;
  timeSec?: number;
  note?: string;
}

const WATCH_PARTY_PREFIX = '#watchparty=';

export function buildWatchPartyUrl(payload: WatchPartyPayload): string {
  const params = new URLSearchParams();
  params.set('m', String(payload.movieIndex + 1));
  if (typeof payload.seatIndex === 'number' && Number.isFinite(payload.seatIndex)) {
    params.set('s', String(Math.max(1, Math.min(3, Math.floor(payload.seatIndex) + 1))));
  }
  if (payload.seatLabel?.trim()) {
    params.set('seat', payload.seatLabel.trim().slice(0, 48));
  }
  if (typeof payload.timeSec === 'number' && Number.isFinite(payload.timeSec) && payload.timeSec > 0) {
    params.set('t', String(Math.floor(payload.timeSec)));
  }
  if (payload.note?.trim()) {
    params.set('note', payload.note.trim().slice(0, 80));
  }

  if (typeof window === 'undefined') {
    return `${WATCH_PARTY_PREFIX}${params.toString()}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${WATCH_PARTY_PREFIX}${params.toString()}`;
}

export function parseWatchPartyHash(rawHash?: string): WatchPartyPayload | null {
  const hash =
    typeof rawHash === 'string'
      ? rawHash
      : typeof window !== 'undefined'
        ? window.location.hash
        : '';
  if (!hash || !hash.startsWith(WATCH_PARTY_PREFIX)) return null;

  try {
    const query = hash.slice(WATCH_PARTY_PREFIX.length);
    const params = new URLSearchParams(query);
    const rawMovie = Number.parseInt(params.get('m') || '1', 10);
    const movieIndex: 0 | 1 | 2 =
      rawMovie === 2 ? 1 : rawMovie === 3 ? 2 : 0;
    const rawSeat = Number.parseInt(params.get('s') || '', 10);
    const seatIndex =
      Number.isFinite(rawSeat) && rawSeat >= 1 && rawSeat <= 3 ? rawSeat - 1 : undefined;
    const seatLabel = params.get('seat')?.trim().slice(0, 48) || undefined;
    const rawTime = Number.parseInt(params.get('t') || '0', 10);
    const timeSec = Number.isFinite(rawTime) && rawTime > 0 ? rawTime : undefined;
    const note = params.get('note')?.trim().slice(0, 80) || undefined;

    return {
      movieIndex,
      seatIndex,
      seatLabel,
      timeSec,
      note,
    };
  } catch {
    return null;
  }
}
