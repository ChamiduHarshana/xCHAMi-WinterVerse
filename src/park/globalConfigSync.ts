import type {
  AdminWorldOverrides,
  CinemaTheaterConfig,
  CreatorGreetingConfig,
  DirectLinkUnlockConfig,
  ParkCountdownConfig,
  UnifiedAdminStore,
  VrGiftConfig,
} from './types';
import {
  applyRemoteGlobalConfigToStore,
  sanitizeCinemaConfig,
  sanitizeCountdownConfig,
  sanitizeCreatorGreeting,
  sanitizeDirectLinkConfig,
  sanitizeVrGiftConfig,
  sanitizeWorldOverrides,
} from './visitorStorage';

export const GLOBAL_CONFIG_FILENAME = 'winterverse-config.json';
export const DEFAULT_PUBLIC_GIST_ID = '';
const LOCAL_CONFIG_RELATIVE_PATH = `./${GLOBAL_CONFIG_FILENAME}`;

const GIST_ID_STORAGE_KEY = 'xchami_winterverse_gist_id_v1';
const ADMIN_GIST_PAT_STORAGE_KEY = 'xchami_winterverse_admin_gist_pat_v1';

// Standard GitHub Gist hex ID (20-40 hex characters)
const GIST_ID_HEX_REGEX = /^[a-f0-9]{20,40}$/i;

export interface WinterverseGlobalConfigPayload {
  schemaVersion: 1;
  app: string;
  publishedAt: string;
  publishedBy: string;
  publicGistId: string;
  countdown: ParkCountdownConfig;
  cinema: CinemaTheaterConfig;
  creatorGreeting: CreatorGreetingConfig;
  vrGift: VrGiftConfig;
  world: AdminWorldOverrides;
  directLink: DirectLinkUnlockConfig;
}

export interface GlobalSyncCredentials {
  gistId: string;
  githubToken: string;
}

export type GlobalFetchSource = 'gist-api' | 'gist-raw' | 'local-json';

export type FetchGlobalConfigResult =
  | {
      ok: true;
      source: GlobalFetchSource;
      gistId: string;
      payload: WinterverseGlobalConfigPayload;
    }
  | {
      ok: false;
      error: string;
    };

export type PublishGlobalConfigResult =
  | {
      ok: true;
      gistId: string;
      htmlUrl: string;
      publishedAt: string;
      createdNew: boolean;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Extracts and validates a 20-40 character hex Gist ID from either a raw ID
 * or a pasted GitHub Gist URL (e.g. https://gist.github.com/user/<id>).
 */
export function extractValidGistId(rawInput: string | null | undefined): string {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return '';
  if (GIST_ID_HEX_REGEX.test(trimmed)) return trimmed.toLowerCase();

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'gist.github.com' || host === 'gist.githubusercontent.com' || host === 'api.github.com') {
      const segments = parsed.pathname.split('/').filter(Boolean);
      for (let i = segments.length - 1; i >= 0; i--) {
        if (GIST_ID_HEX_REGEX.test(segments[i])) {
          return segments[i].toLowerCase();
        }
      }
    }
  } catch {
    // Not a full URL
  }
  return '';
}

export function getGistIdFromUrlParam(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    return extractValidGistId(params.get('gist'));
  } catch {
    return '';
  }
}

export function loadGlobalSyncCredentials(): GlobalSyncCredentials {
  if (typeof window === 'undefined') {
    return { gistId: DEFAULT_PUBLIC_GIST_ID, githubToken: '' };
  }
  let storedGistId = '';
  let storedToken = '';
  try {
    storedGistId = extractValidGistId(window.localStorage.getItem(GIST_ID_STORAGE_KEY));
  } catch {
    storedGistId = '';
  }
  try {
    storedToken = (window.localStorage.getItem(ADMIN_GIST_PAT_STORAGE_KEY) || '').trim();
  } catch {
    storedToken = '';
  }
  const paramGistId = getGistIdFromUrlParam();
  return {
    gistId: storedGistId || paramGistId || DEFAULT_PUBLIC_GIST_ID,
    githubToken: storedToken,
  };
}

export function saveGlobalSyncCredentials(creds: Partial<GlobalSyncCredentials>): GlobalSyncCredentials {
  const current = loadGlobalSyncCredentials();
  const nextGistId =
    creds.gistId !== undefined ? extractValidGistId(creds.gistId) : current.gistId;
  const nextToken =
    creds.githubToken !== undefined ? creds.githubToken.trim().slice(0, 260) : current.githubToken;

  if (typeof window !== 'undefined') {
    try {
      if (nextGistId) {
        window.localStorage.setItem(GIST_ID_STORAGE_KEY, nextGistId);
      } else {
        window.localStorage.removeItem(GIST_ID_STORAGE_KEY);
      }
      if (nextToken) {
        window.localStorage.setItem(ADMIN_GIST_PAT_STORAGE_KEY, nextToken);
      } else {
        window.localStorage.removeItem(ADMIN_GIST_PAT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }
  }

  return { gistId: nextGistId, githubToken: nextToken };
}

export function clearStoredGithubToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ADMIN_GIST_PAT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Builds a clean, visitor-safe global configuration payload.
 * Never exports visitor economy state (coins, movie tickets) or any GitHub tokens.
 */
export function buildGlobalConfigPayload(
  store: UnifiedAdminStore,
  publicGistId = '',
  publishedAt = new Date().toISOString(),
): WinterverseGlobalConfigPayload {
  const validGistId = extractValidGistId(publicGistId);
  return {
    schemaVersion: 1,
    app: 'xCHAMi-WinterVerse / Christmas Park VR',
    publishedAt,
    publishedBy: 'Chamidu Harshana · xCHAMi STUDIO',
    publicGistId: validGistId,
    countdown: sanitizeCountdownConfig(store.countdown),
    cinema: sanitizeCinemaConfig(store.cinema),
    creatorGreeting: sanitizeCreatorGreeting(store.creatorGreeting),
    vrGift: sanitizeVrGiftConfig(store.vrGift),
    world: sanitizeWorldOverrides(store.world),
    directLink: sanitizeDirectLinkConfig(store.directLink),
  };
}

export function serializeGlobalConfigJson(
  store: UnifiedAdminStore,
  publicGistId = '',
): string {
  return JSON.stringify(buildGlobalConfigPayload(store, publicGistId), null, 2);
}

export function parseAndSanitizeGlobalConfig(
  raw: unknown,
): WinterverseGlobalConfigPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const candidate = raw as Partial<WinterverseGlobalConfigPayload> & {
    store?: Partial<UnifiedAdminStore>;
  };

  // Support both direct winterverse-config.json format and wrapped { store } export format
  const source =
    candidate.store && typeof candidate.store === 'object' ? candidate.store : candidate;

  const hasKnownSection = Boolean(
    source.cinema ||
      source.countdown ||
      source.creatorGreeting ||
      source.vrGift ||
      source.world ||
      source.directLink,
  );
  if (!hasKnownSection) return null;

  return {
    schemaVersion: 1,
    app: 'xCHAMi-WinterVerse / Christmas Park VR',
    publishedAt:
      typeof candidate.publishedAt === 'string' && candidate.publishedAt.trim()
        ? candidate.publishedAt.trim().slice(0, 64)
        : new Date().toISOString(),
    publishedBy:
      typeof candidate.publishedBy === 'string' && candidate.publishedBy.trim()
        ? candidate.publishedBy.trim().slice(0, 80)
        : 'Chamidu Harshana · xCHAMi STUDIO',
    publicGistId: extractValidGistId(candidate.publicGistId),
    countdown: sanitizeCountdownConfig(source.countdown),
    cinema: sanitizeCinemaConfig(source.cinema),
    creatorGreeting: sanitizeCreatorGreeting(source.creatorGreeting),
    vrGift: sanitizeVrGiftConfig(source.vrGift),
    world: sanitizeWorldOverrides(source.world),
    directLink: sanitizeDirectLinkConfig(source.directLink),
  };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 7500): Promise<unknown> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    return await resp.json();
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function fetchFromPublicGist(
  gistId: string,
): Promise<{ ok: true; source: 'gist-api' | 'gist-raw'; payload: WinterverseGlobalConfigPayload } | { ok: false; error: string }> {
  const validId = extractValidGistId(gistId);
  if (!validId) {
    return { ok: false, error: 'Invalid GitHub Gist ID.' };
  }
  const ts = Date.now();

  // 1) GitHub Gist API (reflects edits immediately without CDN lag)
  try {
    const apiData = (await fetchJsonWithTimeout(
      `https://api.github.com/gists/${validId}?t=${ts}`,
    )) as {
      files?: Record<string, { content?: string; raw_url?: string }>;
    };
    const files = apiData?.files;
    if (files && typeof files === 'object') {
      const targetFile =
        files[GLOBAL_CONFIG_FILENAME] ||
        Object.entries(files).find(([name]) => name.toLowerCase().endsWith('.json'))?.[1];

      if (targetFile?.content) {
        const parsedContent = JSON.parse(targetFile.content) as unknown;
        const validated = parseAndSanitizeGlobalConfig(parsedContent);
        if (validated) {
          return {
            ok: true,
            source: 'gist-api',
            payload: { ...validated, publicGistId: validated.publicGistId || validId },
          };
        }
      } else if (targetFile?.raw_url && targetFile.raw_url.startsWith('https://gist.githubusercontent.com/')) {
        const rawJson = await fetchJsonWithTimeout(`${targetFile.raw_url}?t=${ts}`);
        const validated = parseAndSanitizeGlobalConfig(rawJson);
        if (validated) {
          return {
            ok: true,
            source: 'gist-raw',
            payload: { ...validated, publicGistId: validated.publicGistId || validId },
          };
        }
      }
    }
  } catch {
    // Fall through to gistusercontent raw fallback
  }

  // 2) GitHub Gist Raw Endpoint fallback (useful if GitHub REST API rate-limit is hit on shared Wi-Fi)
  try {
    const rawJson = await fetchJsonWithTimeout(
      `https://gist.githubusercontent.com/raw/${validId}/${GLOBAL_CONFIG_FILENAME}?t=${ts}`,
    );
    const validated = parseAndSanitizeGlobalConfig(rawJson);
    if (validated) {
      return {
        ok: true,
        source: 'gist-raw',
        payload: { ...validated, publicGistId: validated.publicGistId || validId },
      };
    }
  } catch {
    // Handled below
  }

  return { ok: false, error: 'Could not load global config from GitHub Gist.' };
}

async function fetchFromLocalFallbackJson(): Promise<WinterverseGlobalConfigPayload | null> {
  try {
    const ts = Date.now();
    const raw = await fetchJsonWithTimeout(`${LOCAL_CONFIG_RELATIVE_PATH}?t=${ts}`, 4500);
    return parseAndSanitizeGlobalConfig(raw);
  } catch {
    return null;
  }
}

/**
 * Public read-only fetch (zero GitHub token required):
 * 1. Tries public GitHub Gist if a valid Gist ID is configured (URL ?gist=, Admin storage, DEFAULT_PUBLIC_GIST_ID, or ./winterverse-config.json publicGistId)
 * 2. Falls back to relative ./winterverse-config.json
 */
export async function fetchGlobalConfigWithFallback(
  overrideGistId?: string,
): Promise<FetchGlobalConfigResult> {
  const creds = loadGlobalSyncCredentials();
  const paramId = getGistIdFromUrlParam();
  const initialGistId =
    extractValidGistId(overrideGistId) || paramId || creds.gistId || DEFAULT_PUBLIC_GIST_ID;

  if (initialGistId) {
    const gistRes = await fetchFromPublicGist(initialGistId);
    if (gistRes.ok) {
      return {
        ok: true,
        source: gistRes.source,
        gistId: initialGistId,
        payload: gistRes.payload,
      };
    }
  }

  const localPayload = await fetchFromLocalFallbackJson();
  if (localPayload) {
    // If ./winterverse-config.json advertises a publicGistId and we hadn't fetched it yet, auto-fetch the live Gist
    if (!initialGistId && localPayload.publicGistId) {
      const chainedRes = await fetchFromPublicGist(localPayload.publicGistId);
      if (chainedRes.ok) {
        return {
          ok: true,
          source: chainedRes.source,
          gistId: localPayload.publicGistId,
          payload: chainedRes.payload,
        };
      }
    }
    return {
      ok: true,
      source: 'local-json',
      gistId: localPayload.publicGistId || initialGistId || '',
      payload: localPayload,
    };
  }

  return {
    ok: false,
    error: 'No remote GitHub Gist or ./winterverse-config.json reachable — using saved local defaults.',
  };
}

/**
 * Applies a validated global config payload to localStorage while keeping each visitor's
 * personal coin wallet, single-use movie ticket, and audio volume intact.
 */
export function applyFetchedGlobalConfig(
  payload: WinterverseGlobalConfigPayload,
): UnifiedAdminStore {
  return applyRemoteGlobalConfigToStore({
    publishedAt: payload.publishedAt,
    countdown: payload.countdown,
    cinema: payload.cinema,
    creatorGreeting: payload.creatorGreeting,
    vrGift: payload.vrGift,
    world: payload.world,
    directLink: payload.directLink,
  });
}

/**
 * Admin-only: Updates an existing public GitHub Gist (PATCH) or creates a new public Gist (POST)
 * containing `winterverse-config.json`. Token is strictly read from memory/parameter and never persisted in output JSON.
 */
export async function publishGlobalConfigToGist(params: {
  gistId?: string;
  token: string;
  store: UnifiedAdminStore;
}): Promise<PublishGlobalConfigResult> {
  const cleanToken = params.token.trim();
  if (!cleanToken) {
    return {
      ok: false,
      error: 'Enter your GitHub Personal Access Token (with "gist" scope) first.',
    };
  }

  const rawGistId = (params.gistId || '').trim();
  const validGistId = extractValidGistId(rawGistId);
  if (rawGistId && !validGistId) {
    return {
      ok: false,
      error: 'Gist ID must be a 20–40 character hex ID or a valid gist.github.com URL.',
    };
  }

  const creatingNew = !validGistId;
  const publishedAt = new Date().toISOString();
  const payload = buildGlobalConfigPayload(params.store, validGistId, publishedAt);

  const endpoint = creatingNew
    ? 'https://api.github.com/gists'
    : `https://api.github.com/gists/${validGistId}`;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), 10_000);

  try {
    const resp = await fetch(endpoint, {
      method: creatingNew ? 'POST' : 'PATCH',
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: controller.signal,
      body: JSON.stringify({
        description: 'xCHAMi-WinterVerse · Christmas Park VR Global Config',
        ...(creatingNew ? { public: true } : {}),
        files: {
          [GLOBAL_CONFIG_FILENAME]: {
            content: JSON.stringify(payload, null, 2),
          },
        },
      }),
    });

    if (!resp.ok) {
      let apiMsg = '';
      try {
        const errBody = (await resp.json()) as { message?: string };
        apiMsg = typeof errBody?.message === 'string' ? errBody.message : '';
      } catch {
        apiMsg = '';
      }

      if (resp.status === 401) {
        return {
          ok: false,
          error: 'GitHub rejected the token (401 Unauthorized). Check that your PAT is active.',
        };
      }
      if (resp.status === 403) {
        return {
          ok: false,
          error: apiMsg
            ? `GitHub access denied (403): ${apiMsg}`
            : 'GitHub denied access (403). Ensure your token includes the "gist" scope.',
        };
      }
      if (resp.status === 404) {
        return {
          ok: false,
          error:
            'Gist not found (404). Verify the Gist ID and make sure it belongs to the token owner.',
        };
      }
      return {
        ok: false,
        error: `GitHub API error (${resp.status})${apiMsg ? `: ${apiMsg}` : ''}.`,
      };
    }

    const result = (await resp.json()) as { id?: string; html_url?: string };
    const finalGistId = extractValidGistId(result?.id) || validGistId;
    if (!finalGistId) {
      return {
        ok: false,
        error: 'Gist saved, but response did not include a valid Gist ID.',
      };
    }

    // Store Gist ID & PAT locally in Admin browser for future updates
    saveGlobalSyncCredentials({ gistId: finalGistId, githubToken: cleanToken });

    // If newly created, patch once more so `publicGistId` inside winterverse-config.json matches the new Gist ID
    if (creatingNew) {
      const updatedPayload = buildGlobalConfigPayload(params.store, finalGistId, publishedAt);
      void fetch(`https://api.github.com/gists/${finalGistId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${cleanToken}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({
          files: {
            [GLOBAL_CONFIG_FILENAME]: {
              content: JSON.stringify(updatedPayload, null, 2),
            },
          },
        }),
      }).catch(() => {});
    }

    return {
      ok: true,
      gistId: finalGistId,
      htmlUrl:
        typeof result?.html_url === 'string' && result.html_url.startsWith('https://')
          ? result.html_url
          : `https://gist.github.com/${finalGistId}`,
      publishedAt,
      createdNew: creatingNew,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'Request timed out contacting GitHub Gist API. Check your internet connection.',
      };
    }
    return {
      ok: false,
      error: 'Network error while publishing to GitHub Gist. Check your connection and retry.',
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
