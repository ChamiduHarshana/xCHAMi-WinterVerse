export type ResolvedVideoSourceKind = 'empty' | 'local' | 'https' | 'youtube' | 'gdrive' | 'invalid';

export interface ResolvedVideoSource {
  kind: ResolvedVideoSourceKind;
  label: string;
  normalizedUrl: string;
  embedUrl?: string;
  youtubeId?: string;
  gdriveId?: string;
  reason?: string;
}

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const GDRIVE_ID_REGEX = /^[A-Za-z0-9_-]{10,80}$/;

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0] || '';
    return YOUTUBE_ID_REGEX.test(seg) ? seg : null;
  }
  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const vParam = url.searchParams.get('v') || '';
    if (YOUTUBE_ID_REGEX.test(vParam)) return vParam;

    const segments = url.pathname.split('/').filter(Boolean);
    if (
      segments.length >= 2 &&
      (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live') &&
      YOUTUBE_ID_REGEX.test(segments[1])
    ) {
      return segments[1];
    }
  }
  return null;
}

function extractGoogleDriveId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'drive.google.com') return null;

  const segments = url.pathname.split('/').filter(Boolean);
  // /file/d/<ID>/view or /file/d/<ID>/preview
  const fileIdx = segments.indexOf('d');
  if (fileIdx >= 0 && segments[fileIdx + 1] && GDRIVE_ID_REGEX.test(segments[fileIdx + 1])) {
    return segments[fileIdx + 1];
  }

  // /open?id=<ID> or /uc?id=<ID>
  const idParam = url.searchParams.get('id') || '';
  if (GDRIVE_ID_REGEX.test(idParam)) {
    return idParam;
  }

  return null;
}

export function resolveVideoSource(rawInput: string | undefined | null): ResolvedVideoSource {
  const raw = (rawInput || '').trim();
  if (!raw) {
    return {
      kind: 'empty',
      label: 'Not Configured',
      normalizedUrl: '',
      reason: 'No screening video configured yet.',
    };
  }

  const lower = raw.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return {
      kind: 'invalid',
      label: 'Blocked URL',
      normalizedUrl: '',
      reason: 'Unsafe URL scheme is not allowed.',
    };
  }

  // Relative path for GitHub Pages / Vite static hosting (e.g. ./cinema.mp4 or videos/holiday.mp4)
  if (
    raw.startsWith('./') ||
    raw.startsWith('../') ||
    (!raw.includes('://') && /\.(mp4|webm|m4v|mov|ogg)(\?.*)?$/i.test(raw))
  ) {
    const normalized =
      raw.startsWith('./') || raw.startsWith('../') || raw.startsWith('/')
        ? raw
        : `./${raw}`;
    return {
      kind: 'local',
      label: 'Local Video File',
      normalizedUrl: normalized,
    };
  }

  // Full URL handling (YouTube, Google Drive /preview, or direct HTTPS / R2 / pomf.lain.la stream)
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        kind: 'invalid',
        label: 'Invalid Protocol',
        normalizedUrl: '',
        reason: 'Use a relative path (./...) or HTTPS video URL.',
      };
    }

    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const isYouTubeHost =
      host === 'youtu.be' ||
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com';

    if (isYouTubeHost) {
      const ytId = extractYouTubeId(parsed);
      if (!ytId) {
        return {
          kind: 'invalid',
          label: 'Invalid YouTube Link',
          normalizedUrl: '',
          reason: 'Paste a standard YouTube watch, youtu.be, or shorts URL.',
        };
      }
      return {
        kind: 'youtube',
        label: 'YouTube Screening',
        normalizedUrl: parsed.toString(),
        youtubeId: ytId,
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1`,
      };
    }

    if (host === 'drive.google.com') {
      const driveId = extractGoogleDriveId(parsed);
      if (!driveId) {
        return {
          kind: 'invalid',
          label: 'Invalid Drive Link',
          normalizedUrl: '',
          reason: 'Use a Google Drive share link like https://drive.google.com/file/d/FILE_ID/view.',
        };
      }
      return {
        kind: 'gdrive',
        label: 'Google Drive Preview',
        normalizedUrl: parsed.toString(),
        gdriveId: driveId,
        embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      };
    }

    if (parsed.protocol === 'http:') {
      return {
        kind: 'invalid',
        label: 'HTTPS Required',
        normalizedUrl: '',
        reason: 'External video streams must use https:// (e.g. Cloudflare R2, pomf.lain.la, or Drive).',
      };
    }

    return {
      kind: 'https',
      label: 'HTTPS Video Stream',
      normalizedUrl: parsed.toString(),
    };
  } catch {
    return {
      kind: 'invalid',
      label: 'Invalid Source',
      normalizedUrl: '',
      reason: 'Enter ./cinema.mp4, an HTTPS MP4 URL, YouTube link, or Google Drive link.',
    };
  }
}
