import {
  createDefaultCinemaConfig,
  DEFAULT_ADMIN_ACCESS_CODE,
  DEFAULT_ADMIN_WORLD_OVERRIDES,
  DEFAULT_CINEMA_CONFIG,
  DEFAULT_CINEMA_MOVIES,
  DEFAULT_COUNTDOWN_CONFIG,
  DEFAULT_CREATOR_GREETING,
  DEFAULT_DIRECT_LINK_CONFIG,
  DEFAULT_DIRECT_LINK_PROGRESS,
  DEFAULT_VIP_ACCESS_CODE,
  DEFAULT_VR_GIFT_CLUES,
  DEFAULT_VR_GIFT_CONFIG,
  PASSPORT_STAMPS,
  TIME_CAPSULE_UNLOCK_ISO,
  type AdminWorldOverrides,
  type CharacterPersona,
  type CinemaMovieSlot,
  type CinemaMovieSlotId,
  type CinemaTheaterConfig,
  type CountdownLockMode,
  type CreatorGreetingConfig,
  type DirectLinkUnlockConfig,
  type DirectLinkUnlockProgress,
  type GhostWaypoint,
  type GraphicsQualityMode,
  type MovieTicketRecord,
  type MovieTicketStatus,
  type ParkAmbiencePreset,
  type ParkCountdownConfig,
  type PassportStampId,
  type PassportState,
  type PersonaId,
  type SkyAmbience,
  type TheaterCrowdLevel,
  type TheaterHallAmbience,
  type TimeCapsuleEntry,
  type UnifiedAdminStore,
  type VrGiftClaimMode,
  type VrGiftConfig,
  type VrGiftTheme,
  type VrGiftType,
} from './types';

export interface ParkVisitorRecord {
  id: string;
  name: string;
  phone: string;
  personaId: PersonaId;
  personaName: string;
  hatScarfColor?: string;
  enteredAt: string;
}

export interface ActiveVisitorInfo {
  name: string;
  phone: string;
  hatScarfColor?: string;
}

const VISITOR_LOG_STORAGE_KEY = 'rainyfocus_park_visitors_v1';
const ACTIVE_VISITOR_STORAGE_KEY = 'rainyfocus_active_visitor_v1';
const MAX_VISITOR_RECORDS = 500;

let memoryVisitorLog: ParkVisitorRecord[] = [];
let memoryActiveVisitor: ActiveVisitorInfo | null = null;

export function normalizePhoneInput(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 24);
}

export function isValidPhoneInput(raw: string): boolean {
  const cleaned = raw.trim();
  if (!cleaned) return false;
  if (!/^[+\d()\s.-]{6,24}$/.test(cleaned)) return false;
  const digitCount = (cleaned.match(/\d/g) || []).length;
  return digitCount >= 6 && digitCount <= 16;
}

export function loadVisitorRecords(): ParkVisitorRecord[] {
  if (typeof window === 'undefined') return memoryVisitorLog;
  try {
    const raw = window.localStorage.getItem(VISITOR_LOG_STORAGE_KEY);
    if (!raw) return memoryVisitorLog;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return memoryVisitorLog;
    const valid = parsed.filter(
      (item): item is ParkVisitorRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.phone === 'string' &&
        typeof item.enteredAt === 'string',
    );
    memoryVisitorLog = valid.slice(0, MAX_VISITOR_RECORDS);
    return memoryVisitorLog;
  } catch {
    return memoryVisitorLog;
  }
}

export function saveVisitorRecord(entry: {
  name: string;
  phone: string;
  persona: CharacterPersona;
}): ParkVisitorRecord[] {
  const cleanName = entry.name.trim().slice(0, 48);
  const cleanPhone = normalizePhoneInput(entry.phone);
  if (!cleanName && !cleanPhone) {
    return loadVisitorRecords();
  }

  const record: ParkVisitorRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: cleanName || 'Guest',
    phone: cleanPhone || 'Not provided',
    personaId: entry.persona.id,
    personaName: entry.persona.displayName,
    hatScarfColor: entry.persona.hatScarfColor,
    enteredAt: new Date().toISOString(),
  };

  const existing = loadVisitorRecords();
  const next = [record, ...existing].slice(0, MAX_VISITOR_RECORDS);
  memoryVisitorLog = next;
  try {
    window.localStorage.setItem(VISITOR_LOG_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors and keep in-memory copy
  }
  return next;
}

export function loadActiveVisitor(): ActiveVisitorInfo | null {
  if (typeof window === 'undefined') return memoryActiveVisitor;
  try {
    const raw = window.localStorage.getItem(ACTIVE_VISITOR_STORAGE_KEY);
    if (!raw) return memoryActiveVisitor;
    const parsed = JSON.parse(raw) as Partial<ActiveVisitorInfo>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return memoryActiveVisitor;
    const info: ActiveVisitorInfo = {
      name: typeof parsed.name === 'string' ? parsed.name.trim().slice(0, 48) : '',
      phone: typeof parsed.phone === 'string' ? normalizePhoneInput(parsed.phone) : '',
      hatScarfColor:
        typeof parsed.hatScarfColor === 'string' ? parsed.hatScarfColor.slice(0, 16) : undefined,
    };
    memoryActiveVisitor = info;
    return info;
  } catch {
    return memoryActiveVisitor;
  }
}

export function saveActiveVisitor(info: ActiveVisitorInfo | null): void {
  memoryActiveVisitor = info;
  if (typeof window === 'undefined') return;
  try {
    if (!info || (!info.name.trim() && !info.phone.trim())) {
      window.localStorage.removeItem(ACTIVE_VISITOR_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        ACTIVE_VISITOR_STORAGE_KEY,
        JSON.stringify({
          name: info.name.trim().slice(0, 48),
          phone: normalizePhoneInput(info.phone),
          ...(info.hatScarfColor ? { hatScarfColor: info.hatScarfColor.slice(0, 16) } : {}),
        }),
      );
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function exportVisitorsAsSingleFile(records: ParkVisitorRecord[]): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const payload = {
      app: 'RainyFocus Christmas Park VR',
      exportedAt: new Date().toISOString(),
      totalVisitors: records.length,
      visitors: records,
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'christmas-park-visitors.json';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function clearVisitorRecords(): ParkVisitorRecord[] {
  memoryVisitorLog = [];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(VISITOR_LOG_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  return [];
}

export interface DailyMysteryState {
  lastOpenedDate: string;
  openCount: number;
}

const DAILY_MYSTERY_STORAGE_KEY = 'rainyfocus_daily_mystery_v1';
const SNOWBALL_BEST_STORAGE_KEY = 'rainyfocus_snowball_best_v1';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadDailyMysteryState(): DailyMysteryState {
  if (typeof window === 'undefined') return { lastOpenedDate: '', openCount: 0 };
  try {
    const raw = window.localStorage.getItem(DAILY_MYSTERY_STORAGE_KEY);
    if (!raw) return { lastOpenedDate: '', openCount: 0 };
    const parsed = JSON.parse(raw) as Partial<DailyMysteryState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { lastOpenedDate: '', openCount: 0 };
    }
    return {
      lastOpenedDate: typeof parsed.lastOpenedDate === 'string' ? parsed.lastOpenedDate : '',
      openCount:
        typeof parsed.openCount === 'number' && Number.isFinite(parsed.openCount) && parsed.openCount >= 0
          ? Math.floor(parsed.openCount)
          : 0,
    };
  } catch {
    return { lastOpenedDate: '', openCount: 0 };
  }
}

export function isMysteryOpenedToday(): boolean {
  return loadDailyMysteryState().lastOpenedDate === getTodayDateKey();
}

export function markDailyMysteryOpened(): DailyMysteryState {
  const prev = loadDailyMysteryState();
  const today = getTodayDateKey();
  const next: DailyMysteryState = {
    lastOpenedDate: today,
    openCount: prev.lastOpenedDate === today ? Math.max(1, prev.openCount) : prev.openCount + 1,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DAILY_MYSTERY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore private mode quota error
    }
  }
  return next;
}

export function resetDailyMysteryState(): DailyMysteryState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(DAILY_MYSTERY_STORAGE_KEY);
    } catch {
      // Ignore private mode errors
    }
  }
  return { lastOpenedDate: '', openCount: 0 };
}

export function loadSnowballBestScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(SNOWBALL_BEST_STORAGE_KEY);
    const n = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveSnowballBestScore(score: number): number {
  const clean = Math.max(0, Math.floor(score));
  const best = Math.max(loadSnowballBestScore(), clean);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SNOWBALL_BEST_STORAGE_KEY, String(best));
    } catch {
      // Ignore storage failures
    }
  }
  return best;
}

const ONBOARDING_DISMISSED_KEY = 'rainyfocus_onboarding_done_v1';
const CANDY_MASTER_KEY = 'rainyfocus_candy_master_v1';

export function loadOnboardingDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ONBOARDING_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markOnboardingDismissed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ONBOARDING_DISMISSED_KEY, '1');
  } catch {
    // Ignore private-mode storage errors
  }
}

export function loadCandyQuestMastered(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CANDY_MASTER_KEY) === '1';
  } catch {
    return false;
  }
}

export function markCandyQuestMastered(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CANDY_MASTER_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

const SLEIGH_QUEST_DONE_KEY = 'rainyfocus_sleigh_quest_done_v1';

export function loadSleighQuestCompleted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SLEIGH_QUEST_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markSleighQuestCompleted(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SLEIGH_QUEST_DONE_KEY, '1');
  } catch {
    // Ignore private-mode storage errors
  }
}

const CREATOR_GREETING_STORAGE_KEY = 'rainyfocus_creator_greeting_v1';

export function loadCreatorGreetingConfig(): CreatorGreetingConfig {
  return { ...loadUnifiedAdminStore().creatorGreeting };
}

export function saveCreatorGreetingConfig(config: CreatorGreetingConfig): CreatorGreetingConfig {
  const sanitized = sanitizeCreatorGreeting(config);
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    creatorGreeting: sanitized,
  }));
  return { ...store.creatorGreeting };
}

export function resetCreatorGreetingConfig(): CreatorGreetingConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CREATOR_GREETING_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    creatorGreeting: { ...DEFAULT_CREATOR_GREETING },
  }));
  return { ...store.creatorGreeting };
}

const HOLIDAY_PASSPORT_KEY = 'rainyfocus_holiday_passport_v1';
const MEMORY_GHOST_TRAIL_KEY = 'rainyfocus_memory_trail_v1';

export function loadPassportState(): PassportState {
  if (typeof window === 'undefined') return { stamps: {} };
  try {
    const raw = window.localStorage.getItem(HOLIDAY_PASSPORT_KEY);
    if (!raw) return { stamps: {} };
    const parsed = JSON.parse(raw) as Partial<PassportState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { stamps: {} };
    }
    const cleanStamps: Partial<Record<PassportStampId, number>> = {};
    if (parsed.stamps && typeof parsed.stamps === 'object' && !Array.isArray(parsed.stamps)) {
      Object.entries(parsed.stamps).forEach(([k, v]) => {
        if (typeof v === 'number' && Number.isFinite(v)) {
          cleanStamps[k as PassportStampId] = v;
        }
      });
    }
    return { stamps: cleanStamps };
  } catch {
    return { stamps: {} };
  }
}

export function awardPassportStamp(
  current: PassportState,
  stampId: PassportStampId,
): { next: PassportState; newlyEarned: boolean } {
  if (current.stamps[stampId]) {
    return { next: current, newlyEarned: false };
  }
  const next: PassportState = {
    stamps: {
      ...current.stamps,
      [stampId]: Date.now(),
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HOLIDAY_PASSPORT_KEY, JSON.stringify(next));
    } catch {
      // Ignore private-mode storage errors
    }
  }
  return { next, newlyEarned: true };
}

export function resetPassportState(): PassportState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(HOLIDAY_PASSPORT_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  return { stamps: {} };
}

export function loadGhostTrail(): GhostWaypoint[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MEMORY_GHOST_TRAIL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (pt): pt is GhostWaypoint =>
          Boolean(pt) &&
          typeof pt.x === 'number' &&
          Number.isFinite(pt.x) &&
          typeof pt.y === 'number' &&
          Number.isFinite(pt.y) &&
          typeof pt.z === 'number' &&
          Number.isFinite(pt.z),
      )
      .slice(0, 140);
  } catch {
    return [];
  }
}

export function saveGhostTrail(points: GhostWaypoint[]): void {
  if (typeof window === 'undefined' || points.length < 2) return;
  try {
    const compact = points.slice(-120).map((p) => ({
      x: Math.round(p.x * 100) / 100,
      y: Math.round(p.y * 100) / 100,
      z: Math.round(p.z * 100) / 100,
    }));
    window.localStorage.setItem(MEMORY_GHOST_TRAIL_KEY, JSON.stringify(compact));
  } catch {
    // Ignore private-mode or quota errors
  }
}

const VR_GIFT_CONFIG_STORAGE_KEY = 'rainyfocus_vr_gift_config_v1';
const VR_GIFT_CLAIMS_STORAGE_KEY = 'rainyfocus_vr_gift_claims_v1';
const VR_CLUE_CHAIN_PROGRESS_KEY = 'rainyfocus_vr_clue_progress_v1';

export interface VrGiftClaimRecord {
  visitorKey: string;
  visitorName: string;
  giftTitle: string;
  giftType: VrGiftType;
  claimedAt: string;
}

export interface VrClueChainProgress {
  clockTowerFound: boolean;
  cabinTrackFound: boolean;
  castleBookFound: boolean;
}

export function normalizeVrSecretWord(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  return cleaned || DEFAULT_VR_GIFT_CONFIG.secretWord;
}

export function normalizeCompactSecretMatch(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function sanitizeVrGiftTheme(theme: unknown): VrGiftTheme {
  if (theme === 'aurora-cyan' || theme === 'holly-ruby' || theme === 'golden-star') {
    return theme;
  }
  return DEFAULT_VR_GIFT_CONFIG.theme;
}

function sanitizeVrGiftType(giftType: unknown): VrGiftType {
  if (
    giftType === 'golden-star' ||
    giftType === 'aurora-crystal' ||
    giftType === 'vip-train-pass' ||
    giftType === 'secret-scroll'
  ) {
    return giftType;
  }
  return DEFAULT_VR_GIFT_CONFIG.giftType;
}

function sanitizeClaimMode(mode: unknown): VrGiftClaimMode {
  if (mode === 'unlimited' || mode === 'one-time') {
    return mode;
  }
  return DEFAULT_VR_GIFT_CONFIG.claimMode;
}

function sanitizeClueHints(hints: unknown): [string, string, string] {
  if (!Array.isArray(hints)) {
    return [...DEFAULT_VR_GIFT_CLUES];
  }
  const h0 =
    typeof hints[0] === 'string' && hints[0].trim()
      ? hints[0].trim().slice(0, 160)
      : DEFAULT_VR_GIFT_CLUES[0];
  const h1 =
    typeof hints[1] === 'string' && hints[1].trim()
      ? hints[1].trim().slice(0, 160)
      : DEFAULT_VR_GIFT_CLUES[1];
  const h2 =
    typeof hints[2] === 'string' && hints[2].trim()
      ? hints[2].trim().slice(0, 160)
      : DEFAULT_VR_GIFT_CLUES[2];
  return [h0, h1, h2];
}

export function loadVrGiftConfig(): VrGiftConfig {
  const cfg = loadUnifiedAdminStore().vrGift;
  return { ...cfg, clueHints: [...cfg.clueHints] };
}

export function saveVrGiftConfig(config: VrGiftConfig): VrGiftConfig {
  const sanitized = sanitizeVrGiftConfig(config);
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    vrGift: sanitized,
  }));
  return { ...store.vrGift, clueHints: [...store.vrGift.clueHints] };
}

export function resetVrGiftConfig(): VrGiftConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(VR_GIFT_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    vrGift: { ...DEFAULT_VR_GIFT_CONFIG, clueHints: [...DEFAULT_VR_GIFT_CLUES] },
  }));
  return { ...store.vrGift, clueHints: [...store.vrGift.clueHints] };
}

export function getVisitorVrClaimKey(name?: string, phone?: string): string {
  const cleanName = (name || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim().replace(/\s+/g, '');
  if (!cleanName && !cleanPhone) return 'guest-visitor';
  return `${cleanName || 'guest'}::${cleanPhone || 'no-phone'}`;
}

export function loadVrGiftClaims(): Record<string, VrGiftClaimRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VR_GIFT_CLAIMS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, VrGiftClaimRecord>;
  } catch {
    return {};
  }
}

export function getVisitorVrGiftClaim(visitorKey: string): VrGiftClaimRecord | null {
  const all = loadVrGiftClaims();
  return all[visitorKey] || null;
}

export function recordVisitorVrGiftClaim(
  visitorKey: string,
  visitorName: string,
  config: VrGiftConfig,
): Record<string, VrGiftClaimRecord> {
  const all = loadVrGiftClaims();
  const next: Record<string, VrGiftClaimRecord> = {
    ...all,
    [visitorKey]: {
      visitorKey,
      visitorName: visitorName.trim() || 'Holiday Guest',
      giftTitle: config.giftTitle,
      giftType: config.giftType,
      claimedAt: new Date().toISOString(),
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VR_GIFT_CLAIMS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore private-mode or quota errors
    }
  }
  return next;
}

export function clearAllVrGiftClaims(): Record<string, VrGiftClaimRecord> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(VR_GIFT_CLAIMS_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  return {};
}

export function loadVrClueChainProgress(): VrClueChainProgress {
  const empty: VrClueChainProgress = {
    clockTowerFound: false,
    cabinTrackFound: false,
    castleBookFound: false,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(VR_CLUE_CHAIN_PROGRESS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<VrClueChainProgress>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return empty;
    return {
      clockTowerFound: Boolean(parsed.clockTowerFound),
      cabinTrackFound: Boolean(parsed.cabinTrackFound),
      castleBookFound: Boolean(parsed.castleBookFound),
    };
  } catch {
    return empty;
  }
}

export function unlockVrClueChainStage(
  stage: keyof VrClueChainProgress,
): { next: VrClueChainProgress; newlyUnlocked: boolean } {
  const prev = loadVrClueChainProgress();
  if (prev[stage]) {
    return { next: prev, newlyUnlocked: false };
  }
  const next: VrClueChainProgress = { ...prev, [stage]: true };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VR_CLUE_CHAIN_PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }
  }
  return { next, newlyUnlocked: true };
}

const TIME_CAPSULE_STORAGE_KEY = 'rainyfocus_time_capsule_2027_v1';
const MASTER_SANTA_HELPER_KEY = 'rainyfocus_master_santa_helper_v1';

export function loadTimeCapsule(): TimeCapsuleEntry | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TIME_CAPSULE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TimeCapsuleEntry>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || typeof parsed.letter !== 'string' || !parsed.letter.trim()) {
      return null;
    }
    return {
      letter: parsed.letter.trim().slice(0, 600),
      author: typeof parsed.author === 'string' && parsed.author.trim() ? parsed.author.trim().slice(0, 48) : 'Holiday Explorer',
      sealedAt: typeof parsed.sealedAt === 'string' ? parsed.sealedAt : new Date().toISOString(),
      unlockAt: typeof parsed.unlockAt === 'string' ? parsed.unlockAt : TIME_CAPSULE_UNLOCK_ISO,
    };
  } catch {
    return null;
  }
}

export function saveTimeCapsule(letter: string, author: string): TimeCapsuleEntry {
  const entry: TimeCapsuleEntry = {
    letter: letter.trim().slice(0, 600),
    author: author.trim().slice(0, 48) || 'Holiday Explorer',
    sealedAt: new Date().toISOString(),
    unlockAt: TIME_CAPSULE_UNLOCK_ISO,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TIME_CAPSULE_STORAGE_KEY, JSON.stringify(entry));
    } catch {
      // Ignore storage failures
    }
  }
  return entry;
}

export function clearTimeCapsule(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TIME_CAPSULE_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function isTimeCapsuleUnlocked(
  entry: TimeCapsuleEntry | null,
  adminPreviewUnlock = false,
): boolean {
  if (!entry) return false;
  if (adminPreviewUnlock) return true;
  const unlockMs = Date.parse(entry.unlockAt || TIME_CAPSULE_UNLOCK_ISO);
  return Number.isFinite(unlockMs) ? Date.now() >= unlockMs : false;
}

export function loadMasterSantaHelper(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MASTER_SANTA_HELPER_KEY) === '1';
  } catch {
    return false;
  }
}

export function markMasterSantaHelper(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MASTER_SANTA_HELPER_KEY, '1');
  } catch {
    // Ignore storage failures
  }
}

export function resetMasterSantaHelper(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(MASTER_SANTA_HELPER_KEY);
  } catch {
    // Ignore storage failures
  }
}

// =========================================================================
// Unified Versioned Admin & Experience Store (Single Source of Truth)
// =========================================================================

const GOLDEN_COINS_STORAGE_KEY = 'rainyfocus_golden_coins_v1';
const MOVIE_TICKET_STORAGE_KEY = 'rainyfocus_movie_ticket_v1';
const CINEMA_CONFIG_STORAGE_KEY = 'rainyfocus_cinema_config_v1';
const COUNTDOWN_CONFIG_STORAGE_KEY = 'rainyfocus_dec23_countdown_v1';
const PARK_SETTINGS_STORAGE_KEY = 'rainyfocus_park_settings_v1';
const AUDIO_VOLUME_STORAGE_KEY = 'xchami_winterverse_audio_volume_v1';
export const DEFAULT_AUDIO_VOLUME_PCT = 50;
export const UNIFIED_ADMIN_STORE_KEY = 'xchami_winterverse_admin_store_v1';

let memoryUnifiedStore: UnifiedAdminStore | null = null;

function readJsonFromStorage<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function sanitizeCreatorGreeting(
  raw: Partial<CreatorGreetingConfig> | null | undefined,
): CreatorGreetingConfig {
  return {
    creatorName:
      typeof raw?.creatorName === 'string' && raw.creatorName.trim()
        ? raw.creatorName.trim().slice(0, 48)
        : DEFAULT_CREATOR_GREETING.creatorName,
    studioName:
      typeof raw?.studioName === 'string' && raw.studioName.trim()
        ? raw.studioName.trim().slice(0, 40)
        : DEFAULT_CREATOR_GREETING.studioName,
    christmasTitle:
      typeof raw?.christmasTitle === 'string' && raw.christmasTitle.trim()
        ? raw.christmasTitle.trim().slice(0, 48)
        : DEFAULT_CREATOR_GREETING.christmasTitle,
    newYearMessage:
      typeof raw?.newYearMessage === 'string' && raw.newYearMessage.trim()
        ? raw.newYearMessage.trim().slice(0, 64)
        : DEFAULT_CREATOR_GREETING.newYearMessage,
    footerNote:
      typeof raw?.footerNote === 'string' && raw.footerNote.trim()
        ? raw.footerNote.trim().slice(0, 80)
        : DEFAULT_CREATOR_GREETING.footerNote,
  };
}

export function sanitizeVrGiftConfig(raw: Partial<VrGiftConfig> | null | undefined): VrGiftConfig {
  return {
    secretWord:
      typeof raw?.secretWord === 'string' && raw.secretWord.trim()
        ? normalizeVrSecretWord(raw.secretWord)
        : DEFAULT_VR_GIFT_CONFIG.secretWord,
    giftTitle:
      typeof raw?.giftTitle === 'string' && raw.giftTitle.trim()
        ? raw.giftTitle.trim().slice(0, 64)
        : DEFAULT_VR_GIFT_CONFIG.giftTitle,
    giftMessage:
      typeof raw?.giftMessage === 'string' && raw.giftMessage.trim()
        ? raw.giftMessage.trim().slice(0, 240)
        : DEFAULT_VR_GIFT_CONFIG.giftMessage,
    theme: sanitizeVrGiftTheme(raw?.theme),
    giftType: sanitizeVrGiftType(raw?.giftType),
    claimMode: sanitizeClaimMode(raw?.claimMode),
    clueChainEnabled:
      typeof raw?.clueChainEnabled === 'boolean'
        ? raw.clueChainEnabled
        : DEFAULT_VR_GIFT_CONFIG.clueChainEnabled,
    clueHints: sanitizeClueHints(raw?.clueHints),
  };
}

export function sanitizeSerialPrefix(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_CINEMA_CONFIG.ticketSerialPrefix;
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 14);
  return cleaned || DEFAULT_CINEMA_CONFIG.ticketSerialPrefix;
}

function sanitizeCrowdLevel(raw: unknown): TheaterCrowdLevel {
  if (raw === 'cozy' || raw === 'private' || raw === 'full') return raw;
  return DEFAULT_CINEMA_CONFIG.theaterCrowdLevel;
}

function sanitizeHallAmbience(raw: unknown): TheaterHallAmbience {
  if (raw === 'candlelight' || raw === 'starlight' || raw === 'classic') return raw;
  return DEFAULT_CINEMA_CONFIG.theaterHallAmbience;
}

export function sanitizePosterImage(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > 480_000) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\.{1,2}\/[^\s"'<>]+$/.test(trimmed)) {
    return trimmed.slice(0, 512);
  }
  if (/^https?:\/\/[^\s"'<>]+$/i.test(trimmed)) {
    return trimmed.slice(0, 512);
  }
  return '';
}

export async function compressPosterImageFile(
  file: File,
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!file || !file.type.startsWith('image/')) {
    return { ok: false, error: 'Select a valid image file (PNG, JPG, WebP, GIF, or SVG).' };
  }
  if (file.size > 12 * 1024 * 1024) {
    return { ok: false, error: 'Image is larger than 12 MB. Choose a smaller file.' };
  }

  const readAsDataUrl = (): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Could not read image'));
      };
      reader.onerror = () => reject(new Error('Could not read image'));
      reader.readAsDataURL(file);
    });

  try {
    const rawDataUrl = await readAsDataUrl();
    if (file.type === 'image/svg+xml' || (file.type === 'image/gif' && rawDataUrl.length <= 260_000)) {
      const safe = sanitizePosterImage(rawDataUrl);
      if (safe) return { ok: true, dataUrl: safe };
    }

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = rawDataUrl;
    });

    const maxDim = 680;
    const scale = Math.min(1, maxDim / Math.max(1, img.naturalWidth || maxDim, img.naturalHeight || maxDim));
    const width = Math.max(1, Math.round((img.naturalWidth || 480) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 270) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const fallback = sanitizePosterImage(rawDataUrl);
      return fallback
        ? { ok: true, dataUrl: fallback }
        : { ok: false, error: 'Image is too large to save in browser storage.' };
    }

    ctx.drawImage(img, 0, 0, width, height);
    let out = canvas.toDataURL('image/webp', 0.82);
    if (!out.startsWith('data:image/webp') || out.length > 260_000) {
      out = canvas.toDataURL('image/jpeg', 0.78);
    }
    if (out.length > 360_000) {
      out = canvas.toDataURL('image/jpeg', 0.62);
    }
    const safeOut = sanitizePosterImage(out);
    if (!safeOut) {
      return { ok: false, error: 'Compressed image still exceeds browser storage limits.' };
    }
    return { ok: true, dataUrl: safeOut };
  } catch {
    return { ok: false, error: 'Unable to load or process that image file.' };
  }
}

function sanitizeMovieIndex(raw: unknown): 0 | 1 | 2 {
  const num = Number(raw);
  if (num === 1) return 1;
  if (num === 2) return 2;
  return 0;
}

function sanitizeMovieSlot(
  raw: Partial<CinemaMovieSlot> | null | undefined,
  fallback: CinemaMovieSlot,
  slotId: CinemaMovieSlotId,
): CinemaMovieSlot {
  return {
    id: slotId,
    movieTitle:
      typeof raw?.movieTitle === 'string' && raw.movieTitle.trim()
        ? raw.movieTitle.trim().slice(0, 80)
        : fallback.movieTitle,
    showtimeDate:
      typeof raw?.showtimeDate === 'string' && raw.showtimeDate.trim()
        ? raw.showtimeDate.trim().slice(0, 48)
        : fallback.showtimeDate,
    hallSeatLabel:
      typeof raw?.hallSeatLabel === 'string' && raw.hallSeatLabel.trim()
        ? raw.hallSeatLabel.trim().slice(0, 48)
        : fallback.hallSeatLabel,
    specialNote:
      typeof raw?.specialNote === 'string' && raw.specialNote.trim()
        ? raw.specialNote.trim().slice(0, 140)
        : fallback.specialNote,
    editionBadge:
      typeof raw?.editionBadge === 'string' && raw.editionBadge.trim()
        ? raw.editionBadge.trim().slice(0, 32)
        : fallback.editionBadge,
    durationLabel:
      typeof raw?.durationLabel === 'string'
        ? raw.durationLabel.trim().slice(0, 28)
        : fallback.durationLabel || '',
    videoSource:
      typeof raw?.videoSource === 'string' ? raw.videoSource.trim().slice(0, 512) : '',
    posterImage: sanitizePosterImage(raw?.posterImage),
  };
}

export function withActiveCinemaMovie(
  config: CinemaTheaterConfig,
  index: 0 | 1 | 2,
): CinemaTheaterConfig {
  const safeIndex = sanitizeMovieIndex(index);
  const slot = config.movies?.[safeIndex] || DEFAULT_CINEMA_MOVIES[safeIndex];
  return {
    ...config,
    activeMovieIndex: safeIndex,
    movieTitle: slot.movieTitle,
    showtimeDate: slot.showtimeDate,
    hallSeatLabel: slot.hallSeatLabel,
    specialNote: slot.specialNote,
    editionBadge: slot.editionBadge,
    videoSource: slot.videoSource,
    posterImage: slot.posterImage,
  };
}

export function applyMovieSlotPatch(
  config: CinemaTheaterConfig,
  slotIndex: 0 | 1 | 2,
  patch: Partial<CinemaMovieSlot>,
): CinemaTheaterConfig {
  const safeIdx = sanitizeMovieIndex(slotIndex);
  const currentMovies = config.movies || [
    { ...DEFAULT_CINEMA_MOVIES[0] },
    { ...DEFAULT_CINEMA_MOVIES[1] },
    { ...DEFAULT_CINEMA_MOVIES[2] },
  ];
  const updatedSlot: CinemaMovieSlot = {
    ...currentMovies[safeIdx],
    ...patch,
    id: DEFAULT_CINEMA_MOVIES[safeIdx].id,
  };
  const nextMovies: [CinemaMovieSlot, CinemaMovieSlot, CinemaMovieSlot] = [
    safeIdx === 0 ? updatedSlot : currentMovies[0],
    safeIdx === 1 ? updatedSlot : currentMovies[1],
    safeIdx === 2 ? updatedSlot : currentMovies[2],
  ];
  const nextConfig: CinemaTheaterConfig = {
    ...config,
    movies: nextMovies,
  };
  return safeIdx === config.activeMovieIndex
    ? withActiveCinemaMovie(nextConfig, safeIdx)
    : nextConfig;
}

export function reorderCinemaMovieSlots(
  config: CinemaTheaterConfig,
  fromIndex: 0 | 1 | 2,
  toIndex: 0 | 1 | 2,
): CinemaTheaterConfig {
  const safeFrom = sanitizeMovieIndex(fromIndex);
  const safeTo = sanitizeMovieIndex(toIndex);
  if (safeFrom === safeTo) return config;

  const base = config.movies || [
    { ...DEFAULT_CINEMA_MOVIES[0] },
    { ...DEFAULT_CINEMA_MOVIES[1] },
    { ...DEFAULT_CINEMA_MOVIES[2] },
  ];
  const swapped = [...base];
  const temp = swapped[safeFrom];
  swapped[safeFrom] = swapped[safeTo];
  swapped[safeTo] = temp;

  const reindexed: [CinemaMovieSlot, CinemaMovieSlot, CinemaMovieSlot] = [
    { ...swapped[0], id: 'movie-1' },
    { ...swapped[1], id: 'movie-2' },
    { ...swapped[2], id: 'movie-3' },
  ];

  const currentActive = sanitizeMovieIndex(config.activeMovieIndex);
  let nextActive: 0 | 1 | 2 = currentActive;
  if (currentActive === safeFrom) nextActive = safeTo;
  else if (currentActive === safeTo) nextActive = safeFrom;

  return withActiveCinemaMovie(
    {
      ...config,
      movies: reindexed,
    },
    nextActive,
  );
}

export function clearCinemaMovieSlot(
  config: CinemaTheaterConfig,
  slotIndex: 0 | 1 | 2,
): CinemaTheaterConfig {
  const safeIdx = sanitizeMovieIndex(slotIndex);
  return applyMovieSlotPatch(config, safeIdx, {
    movieTitle: `Open Screening Slot ${safeIdx + 1}`,
    showtimeDate: 'Schedule TBD',
    hallSeatLabel: 'General Hall · Open Seating',
    specialNote: 'Slot cleared — ready for a new feature screening.',
    editionBadge: 'STANDBY SLOT',
    durationLabel: '',
    videoSource: '',
    posterImage: '',
  });
}

export function sanitizeCinemaConfig(
  raw: Partial<CinemaTheaterConfig> | null | undefined,
): CinemaTheaterConfig {
  const costRaw = Number(raw?.ticketCoinCost);
  const ticketCoinCost = Number.isFinite(costRaw)
    ? Math.max(1, Math.min(999, Math.round(costRaw)))
    : DEFAULT_CINEMA_CONFIG.ticketCoinCost;

  const loadingDurRaw = Number(raw?.miniLoadingDurationSec);
  const miniLoadingDurationSec = Number.isFinite(loadingDurRaw)
    ? Math.round(Math.max(0.5, Math.min(5.0, loadingDurRaw)) * 10) / 10
    : DEFAULT_CINEMA_CONFIG.miniLoadingDurationSec;

  const activeMovieIndex = sanitizeMovieIndex(raw?.activeMovieIndex);
  const rawMovies = Array.isArray(raw?.movies) ? raw.movies : null;

  const slot0Source: Partial<CinemaMovieSlot> = rawMovies?.[0]
    ? rawMovies[0]
    : {
        movieTitle: raw?.movieTitle,
        showtimeDate: raw?.showtimeDate,
        hallSeatLabel: raw?.hallSeatLabel,
        specialNote: raw?.specialNote,
        editionBadge: raw?.editionBadge,
        durationLabel: DEFAULT_CINEMA_MOVIES[0].durationLabel,
        videoSource: raw?.videoSource,
        posterImage: raw?.posterImage,
      };

  const movies: [CinemaMovieSlot, CinemaMovieSlot, CinemaMovieSlot] = [
    sanitizeMovieSlot(slot0Source, DEFAULT_CINEMA_MOVIES[0], 'movie-1'),
    sanitizeMovieSlot(rawMovies?.[1], DEFAULT_CINEMA_MOVIES[1], 'movie-2'),
    sanitizeMovieSlot(rawMovies?.[2], DEFAULT_CINEMA_MOVIES[2], 'movie-3'),
  ];

  const activeSlot = movies[activeMovieIndex];

  return {
    venueName:
      typeof raw?.venueName === 'string' && raw.venueName.trim()
        ? raw.venueName.trim().slice(0, 64)
        : DEFAULT_CINEMA_CONFIG.venueName,
    movieTitle: activeSlot.movieTitle,
    showtimeDate: activeSlot.showtimeDate,
    hallSeatLabel: activeSlot.hallSeatLabel,
    specialNote: activeSlot.specialNote,
    editionBadge: activeSlot.editionBadge,
    ticketCoinCost,
    videoSource: activeSlot.videoSource,
    posterImage: activeSlot.posterImage,
    activeMovieIndex,
    movies,
    ticketSerialPrefix: sanitizeSerialPrefix(raw?.ticketSerialPrefix),
    miniLoadingEnabled:
      typeof raw?.miniLoadingEnabled === 'boolean'
        ? raw.miniLoadingEnabled
        : DEFAULT_CINEMA_CONFIG.miniLoadingEnabled,
    miniLoadingDurationSec,
    theaterCrowdLevel: sanitizeCrowdLevel(raw?.theaterCrowdLevel),
    theaterHallAmbience: sanitizeHallAmbience(raw?.theaterHallAmbience),
  };
}

function sanitizeCountdownMode(mode: unknown): CountdownLockMode {
  if (mode === 'force_locked' || mode === 'force_unlocked' || mode === 'auto') {
    return mode;
  }
  return 'auto';
}

export function sanitizeVipAccessCode(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_VIP_ACCESS_CODE;
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 32);
  return cleaned || DEFAULT_VIP_ACCESS_CODE;
}

export function sanitizeAdminAccessCode(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_ADMIN_ACCESS_CODE;
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 32);
  return cleaned || DEFAULT_ADMIN_ACCESS_CODE;
}

export function sanitizeCountdownConfig(
  raw: Partial<ParkCountdownConfig> | null | undefined,
): ParkCountdownConfig {
  return {
    mode: sanitizeCountdownMode(raw?.mode),
    customTargetIso:
      typeof raw?.customTargetIso === 'string' ? raw.customTargetIso.trim().slice(0, 32) : '',
    headline:
      typeof raw?.headline === 'string' && raw.headline.trim()
        ? raw.headline.trim().slice(0, 80)
        : DEFAULT_COUNTDOWN_CONFIG.headline,
    subtext:
      typeof raw?.subtext === 'string' && raw.subtext.trim()
        ? raw.subtext.trim().slice(0, 180)
        : DEFAULT_COUNTDOWN_CONFIG.subtext,
    vipAccessCode: sanitizeVipAccessCode(raw?.vipAccessCode),
  };
}

function sanitizeMovieTicket(
  raw: Partial<MovieTicketRecord> | null | undefined,
): MovieTicketRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.serialCode !== 'string' || !raw.serialCode.trim()) return null;
  const status: MovieTicketStatus = raw.status === 'used' ? 'used' : 'unused';
  const movieId: CinemaMovieSlotId | undefined =
    raw.movieId === 'movie-1' || raw.movieId === 'movie-2' || raw.movieId === 'movie-3'
      ? raw.movieId
      : undefined;
  const usedForMovieId: CinemaMovieSlotId | undefined =
    raw.usedForMovieId === 'movie-1' ||
    raw.usedForMovieId === 'movie-2' ||
    raw.usedForMovieId === 'movie-3'
      ? raw.usedForMovieId
      : undefined;
  return {
    serialCode: raw.serialCode.trim().slice(0, 28),
    issuedAt:
      typeof raw.issuedAt === 'string' && raw.issuedAt ? raw.issuedAt : new Date().toISOString(),
    holderName:
      typeof raw.holderName === 'string' && raw.holderName.trim()
        ? raw.holderName.trim().slice(0, 48)
        : 'Holiday Guest',
    grantedByAdmin: Boolean(raw.grantedByAdmin),
    movieId: movieId || usedForMovieId,
    movieTitle:
      typeof raw.movieTitle === 'string' && raw.movieTitle.trim()
        ? raw.movieTitle.trim().slice(0, 64)
        : undefined,
    status,
    usedAt: status === 'used' && typeof raw.usedAt === 'string' && raw.usedAt ? raw.usedAt : null,
    usedForMovieId: status === 'used' ? usedForMovieId : undefined,
    usedForMovieTitle:
      status === 'used' && typeof raw.usedForMovieTitle === 'string' && raw.usedForMovieTitle.trim()
        ? raw.usedForMovieTitle.trim().slice(0, 64)
        : undefined,
  };
}

export function sanitizeWorldOverrides(
  raw: Partial<AdminWorldOverrides> | null | undefined,
): AdminWorldOverrides {
  const q: GraphicsQualityMode =
    raw?.qualityMode === 'smooth' ||
    raw?.qualityMode === 'high' ||
    raw?.qualityMode === 'ultra' ||
    raw?.qualityMode === 'auto'
      ? raw.qualityMode
      : DEFAULT_ADMIN_WORLD_OVERRIDES.qualityMode;

  const sky: SkyAmbience =
    raw?.skyAmbience === 'auto' ||
    raw?.skyAmbience === 'starry' ||
    raw?.skyAmbience === 'dusk' ||
    raw?.skyAmbience === 'aurora' ||
    raw?.skyAmbience === 'storm'
      ? raw.skyAmbience
      : DEFAULT_ADMIN_WORLD_OVERRIDES.skyAmbience;

  const amb: ParkAmbiencePreset =
    raw?.ambiencePreset === 'festive' || raw?.ambiencePreset === 'quiet' || raw?.ambiencePreset === 'cozy'
      ? raw.ambiencePreset
      : DEFAULT_ADMIN_WORLD_OVERRIDES.ambiencePreset;

  const snowRaw = Number(raw?.snowIntensity);
  const snowIntensity = Number.isFinite(snowRaw)
    ? Math.round(Math.max(0.2, Math.min(2.5, snowRaw)) * 100) / 100
    : DEFAULT_ADMIN_WORLD_OVERRIDES.snowIntensity;

  const multRaw = Number(raw?.coinDropMultiplier);
  const coinDropMultiplier = Number.isFinite(multRaw)
    ? Math.max(1, Math.min(5, Math.round(multRaw)))
    : DEFAULT_ADMIN_WORLD_OVERRIDES.coinDropMultiplier;

  return {
    qualityMode: q,
    skyAmbience: sky,
    ambiencePreset: amb,
    sfxEnabled:
      typeof raw?.sfxEnabled === 'boolean'
        ? raw.sfxEnabled
        : DEFAULT_ADMIN_WORLD_OVERRIDES.sfxEnabled,
    snowIntensity,
    festiveLightingBoost:
      typeof raw?.festiveLightingBoost === 'boolean'
        ? raw.festiveLightingBoost
        : DEFAULT_ADMIN_WORLD_OVERRIDES.festiveLightingBoost,
    luckyChestEnabled:
      typeof raw?.luckyChestEnabled === 'boolean'
        ? raw.luckyChestEnabled
        : DEFAULT_ADMIN_WORLD_OVERRIDES.luckyChestEnabled,
    coinDropMultiplier,
  };
}

export function sanitizeDirectLinkAdUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 1024);
  if (!trimmed) return '';
  if (/^\.\/[^\s"'<>]+$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Ignore invalid URL syntax
  }
  return '';
}

export function sanitizeHomeAdBannerHtml(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 4096);
  if (!trimmed) return '';
  if (/javascript\s*:/i.test(trimmed)) return '';
  return trimmed;
}

export function sanitizeDirectLinkConfig(
  raw: Partial<DirectLinkUnlockConfig> | null | undefined,
): DirectLinkUnlockConfig {
  return {
    directLinkAdUrl: sanitizeDirectLinkAdUrl(raw?.directLinkAdUrl),
    requireUnlockForPark:
      typeof raw?.requireUnlockForPark === 'boolean'
        ? raw.requireUnlockForPark
        : DEFAULT_DIRECT_LINK_CONFIG.requireUnlockForPark,
    homeAdEnabled:
      typeof raw?.homeAdEnabled === 'boolean'
        ? raw.homeAdEnabled
        : DEFAULT_DIRECT_LINK_CONFIG.homeAdEnabled,
    homeAdBannerHtml: sanitizeHomeAdBannerHtml(raw?.homeAdBannerHtml),
    skyAdEnabled:
      typeof raw?.skyAdEnabled === 'boolean'
        ? raw.skyAdEnabled
        : DEFAULT_DIRECT_LINK_CONFIG.skyAdEnabled,
    skyAdDirectLinkUrl: sanitizeDirectLinkAdUrl(raw?.skyAdDirectLinkUrl),
    skyAdBannerHtml: sanitizeHomeAdBannerHtml(raw?.skyAdBannerHtml),
  };
}

function buildDefaultUnifiedStore(): UnifiedAdminStore {
  return {
    version: 1,
    lastSavedAt: null,
    countdown: { ...DEFAULT_COUNTDOWN_CONFIG },
    cinema: createDefaultCinemaConfig(),
    creatorGreeting: { ...DEFAULT_CREATOR_GREETING },
    vrGift: { ...DEFAULT_VR_GIFT_CONFIG, clueHints: [...DEFAULT_VR_GIFT_CLUES] },
    world: { ...DEFAULT_ADMIN_WORLD_OVERRIDES },
    directLink: { ...DEFAULT_DIRECT_LINK_CONFIG },
    economy: {
      coinsBalance: 0,
      movieTicket: null,
    },
  };
}

function sanitizeUnifiedStore(raw: Partial<UnifiedAdminStore> | null | undefined): UnifiedAdminStore {
  const coinsRaw = Number(raw?.economy?.coinsBalance);
  const coinsBalance = Number.isFinite(coinsRaw)
    ? Math.max(0, Math.min(999999, Math.floor(coinsRaw)))
    : 0;

  return {
    version: 1,
    lastSavedAt: typeof raw?.lastSavedAt === 'string' ? raw.lastSavedAt : null,
    countdown: sanitizeCountdownConfig(raw?.countdown),
    cinema: sanitizeCinemaConfig(raw?.cinema),
    creatorGreeting: sanitizeCreatorGreeting(raw?.creatorGreeting),
    vrGift: sanitizeVrGiftConfig(raw?.vrGift),
    world: sanitizeWorldOverrides(raw?.world),
    directLink: sanitizeDirectLinkConfig(raw?.directLink),
    economy: {
      coinsBalance,
      movieTicket: sanitizeMovieTicket(raw?.economy?.movieTicket),
    },
  };
}

function persistUnifiedStoreToStorage(store: UnifiedAdminStore): void {
  memoryUnifiedStore = store;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UNIFIED_ADMIN_STORE_KEY, JSON.stringify(store));
    // Mirror into legacy keys so older modules or bookmarks remain consistent
    window.localStorage.setItem(CINEMA_CONFIG_STORAGE_KEY, JSON.stringify(store.cinema));
    window.localStorage.setItem(COUNTDOWN_CONFIG_STORAGE_KEY, JSON.stringify(store.countdown));
    window.localStorage.setItem(
      CREATOR_GREETING_STORAGE_KEY,
      JSON.stringify(store.creatorGreeting),
    );
    window.localStorage.setItem(VR_GIFT_CONFIG_STORAGE_KEY, JSON.stringify(store.vrGift));
    window.localStorage.setItem(GOLDEN_COINS_STORAGE_KEY, String(store.economy.coinsBalance));
    window.localStorage.setItem(
      PARK_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        skyAmbience: store.world.skyAmbience,
        ambiencePreset: store.world.ambiencePreset,
        qualityMode: store.world.qualityMode,
        sfxEnabled: store.world.sfxEnabled,
      }),
    );
    if (store.economy.movieTicket) {
      window.localStorage.setItem(
        MOVIE_TICKET_STORAGE_KEY,
        JSON.stringify(store.economy.movieTicket),
      );
    } else {
      window.localStorage.removeItem(MOVIE_TICKET_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions; memory copy remains active
  }
}

export function loadUnifiedAdminStore(): UnifiedAdminStore {
  if (typeof window === 'undefined') {
    return memoryUnifiedStore || buildDefaultUnifiedStore();
  }

  try {
    const rawUnified = window.localStorage.getItem(UNIFIED_ADMIN_STORE_KEY);
    if (rawUnified) {
      const parsed = JSON.parse(rawUnified) as Partial<UnifiedAdminStore>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const sanitized = sanitizeUnifiedStore(parsed);
        memoryUnifiedStore = sanitized;
        return sanitized;
      }
    }

    // One-time graceful hydration from legacy keys without overwriting any saved data
    const legacyCoinsRaw = window.localStorage.getItem(GOLDEN_COINS_STORAGE_KEY);
    const legacyCoins = legacyCoinsRaw ? Number.parseInt(legacyCoinsRaw, 10) : 0;
    const legacySettings = readJsonFromStorage<Partial<AdminWorldOverrides>>(
      PARK_SETTINGS_STORAGE_KEY,
    );
    const legacyCinema = readJsonFromStorage<Partial<CinemaTheaterConfig>>(
      CINEMA_CONFIG_STORAGE_KEY,
    );
    const legacyCountdown = readJsonFromStorage<Partial<ParkCountdownConfig>>(
      COUNTDOWN_CONFIG_STORAGE_KEY,
    );
    const legacyGreeting = readJsonFromStorage<Partial<CreatorGreetingConfig>>(
      CREATOR_GREETING_STORAGE_KEY,
    );
    const legacyVrGift = readJsonFromStorage<Partial<VrGiftConfig>>(VR_GIFT_CONFIG_STORAGE_KEY);
    const legacyTicket = readJsonFromStorage<Partial<MovieTicketRecord>>(MOVIE_TICKET_STORAGE_KEY);

    const hasLegacy = Boolean(
      legacyCoinsRaw ||
        legacySettings ||
        legacyCinema ||
        legacyCountdown ||
        legacyGreeting ||
        legacyVrGift ||
        legacyTicket,
    );

    const migrated = sanitizeUnifiedStore({
      version: 1,
      lastSavedAt: hasLegacy ? new Date().toISOString() : null,
      countdown: sanitizeCountdownConfig(legacyCountdown),
      cinema: sanitizeCinemaConfig(legacyCinema),
      creatorGreeting: sanitizeCreatorGreeting(legacyGreeting),
      vrGift: sanitizeVrGiftConfig(legacyVrGift),
      world: sanitizeWorldOverrides(legacySettings),
      directLink: { ...DEFAULT_DIRECT_LINK_CONFIG },
      economy: {
        coinsBalance: Number.isFinite(legacyCoins) && legacyCoins > 0 ? legacyCoins : 0,
        movieTicket: legacyTicket ? sanitizeMovieTicket(legacyTicket) : null,
      },
    });

    if (hasLegacy) {
      persistUnifiedStoreToStorage(migrated);
    } else {
      memoryUnifiedStore = migrated;
    }
    return migrated;
  } catch {
    return memoryUnifiedStore || buildDefaultUnifiedStore();
  }
}

export function patchUnifiedAdminStore(
  updater: (current: UnifiedAdminStore) => UnifiedAdminStore,
): UnifiedAdminStore {
  const current = loadUnifiedAdminStore();
  const nextRaw = updater(current);
  const sanitized = sanitizeUnifiedStore({
    ...nextRaw,
    version: 1,
    lastSavedAt: new Date().toISOString(),
  });
  persistUnifiedStoreToStorage(sanitized);
  return sanitized;
}

export function saveWorldOverrides(patch: Partial<AdminWorldOverrides>): UnifiedAdminStore {
  return patchUnifiedAdminStore((prev) => ({
    ...prev,
    world: sanitizeWorldOverrides({ ...prev.world, ...patch }),
  }));
}

/**
 * Applies a fetched Global Config (GitHub Gist / ./winterverse-config.json) cleanly
 * onto the shared store sections while STRICTLY preserving visitor personal state:
 * economy.coinsBalance, economy.movieTicket, directLinkUnlockProgress, and audio volume.
 */
export function applyRemoteGlobalConfigToStore(remoteConfig: {
  publishedAt?: string | null;
  countdown?: Partial<ParkCountdownConfig>;
  cinema?: Partial<CinemaTheaterConfig>;
  creatorGreeting?: Partial<CreatorGreetingConfig>;
  vrGift?: Partial<VrGiftConfig>;
  world?: Partial<AdminWorldOverrides>;
  directLink?: Partial<DirectLinkUnlockConfig>;
}): UnifiedAdminStore {
  const current = loadUnifiedAdminStore();
  const next = sanitizeUnifiedStore({
    ...current,
    version: 1,
    lastSavedAt:
      typeof remoteConfig.publishedAt === 'string' && remoteConfig.publishedAt.trim()
        ? remoteConfig.publishedAt.trim()
        : current.lastSavedAt || new Date().toISOString(),
    countdown: remoteConfig.countdown
      ? sanitizeCountdownConfig(remoteConfig.countdown)
      : current.countdown,
    cinema: remoteConfig.cinema ? sanitizeCinemaConfig(remoteConfig.cinema) : current.cinema,
    creatorGreeting: remoteConfig.creatorGreeting
      ? sanitizeCreatorGreeting(remoteConfig.creatorGreeting)
      : current.creatorGreeting,
    vrGift: remoteConfig.vrGift ? sanitizeVrGiftConfig(remoteConfig.vrGift) : current.vrGift,
    world: remoteConfig.world
      ? sanitizeWorldOverrides({ ...current.world, ...remoteConfig.world })
      : current.world,
    directLink: remoteConfig.directLink
      ? sanitizeDirectLinkConfig(remoteConfig.directLink)
      : current.directLink,
    economy: current.economy,
  });
  persistUnifiedStoreToStorage(next);
  return next;
}

export function exportAdminConfigJson(): string {
  const store = loadUnifiedAdminStore();
  return JSON.stringify(
    {
      app: 'xCHAMi-WinterVerse / Christmas Park VR',
      exportedAt: new Date().toISOString(),
      store,
    },
    null,
    2,
  );
}

export function importAdminConfigJson(
  jsonText: string,
): { ok: true; store: UnifiedAdminStore } | { ok: false; error: string } {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste a valid JSON configuration backup first.' };
  }
  try {
    const parsed = JSON.parse(trimmed) as { store?: Partial<UnifiedAdminStore> } & Partial<UnifiedAdminStore>;
    const candidate = parsed?.store && typeof parsed.store === 'object' ? parsed.store : parsed;
    if (!candidate || typeof candidate !== 'object') {
      return { ok: false, error: 'Invalid JSON configuration structure.' };
    }
    const hasExpectedKey = Boolean(
      candidate.cinema ||
        candidate.countdown ||
        candidate.creatorGreeting ||
        candidate.vrGift ||
        candidate.world ||
        candidate.economy,
    );
    if (!hasExpectedKey) {
      return {
        ok: false,
        error: 'JSON does not contain valid Christmas Park Admin configuration fields.',
      };
    }
    const next = sanitizeUnifiedStore({
      ...loadUnifiedAdminStore(),
      ...candidate,
      version: 1,
      lastSavedAt: new Date().toISOString(),
    });
    persistUnifiedStoreToStorage(next);
    return { ok: true, store: next };
  } catch {
    return { ok: false, error: 'Could not parse JSON. Check syntax and try again.' };
  }
}

export function resetUnifiedAdminStoreToDefaults(): UnifiedAdminStore {
  const fresh = sanitizeUnifiedStore({
    ...buildDefaultUnifiedStore(),
    lastSavedAt: new Date().toISOString(),
  });
  persistUnifiedStoreToStorage(fresh);
  return fresh;
}

export function loadGoldenCoins(): number {
  return loadUnifiedAdminStore().economy.coinsBalance;
}

export function saveGoldenCoins(count: number): number {
  const safe = Math.max(0, Math.min(999999, Math.floor(Number.isFinite(count) ? count : 0)));
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    economy: {
      ...prev.economy,
      coinsBalance: safe,
    },
  }));
  return store.economy.coinsBalance;
}

export function setExactGoldenCoins(amount: number): number {
  return saveGoldenCoins(amount);
}

export function addGoldenCoins(delta: number): number {
  const current = loadGoldenCoins();
  return saveGoldenCoins(current + delta);
}

export function generateTicketSerialCode(prefix = 'XMAS-2027'): string {
  const cleanPrefix = sanitizeSerialPrefix(prefix);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${cleanPrefix}-${suffix}`;
}

export function isMovieTicketUnused(ticket: MovieTicketRecord | null | undefined): boolean {
  return Boolean(ticket && ticket.status === 'unused');
}

export function loadMovieTicket(): MovieTicketRecord | null {
  return loadUnifiedAdminStore().economy.movieTicket;
}

export function saveMovieTicket(ticket: MovieTicketRecord | null): MovieTicketRecord | null {
  const sanitized = sanitizeMovieTicket(ticket);
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    economy: {
      ...prev.economy,
      movieTicket: sanitized,
    },
  }));
  return store.economy.movieTicket;
}

export function consumeMovieTicket(
  movieSlotId?: CinemaMovieSlotId,
  movieTitle?: string,
): MovieTicketRecord | null {
  const store = loadUnifiedAdminStore();
  const existing = store.economy.movieTicket;
  if (!existing || existing.status !== 'unused') {
    return existing;
  }
  const boundMovieId = existing.movieId || movieSlotId;
  const boundMovieTitle =
    existing.movieTitle ||
    (typeof movieTitle === 'string' && movieTitle.trim()
      ? movieTitle.trim().slice(0, 64)
      : store.cinema.movieTitle);
  const consumed: MovieTicketRecord = {
    ...existing,
    movieId: boundMovieId,
    movieTitle: boundMovieTitle,
    status: 'used',
    usedAt: new Date().toISOString(),
    usedForMovieId: boundMovieId,
    usedForMovieTitle: boundMovieTitle,
  };
  return saveMovieTicket(consumed);
}

export function regenerateMovieTicketSerial(
  prefix?: string,
  fallbackHolder = 'Holiday Guest',
): MovieTicketRecord {
  const store = loadUnifiedAdminStore();
  const existing = store.economy.movieTicket;
  const activeSlot = store.cinema.movies?.[store.cinema.activeMovieIndex ?? 0];
  const nextTicket: MovieTicketRecord = {
    serialCode: generateTicketSerialCode(prefix || store.cinema.ticketSerialPrefix),
    issuedAt: new Date().toISOString(),
    holderName: existing?.holderName || fallbackHolder.trim().slice(0, 48) || 'Holiday Guest',
    grantedByAdmin: existing?.grantedByAdmin ?? true,
    movieId: existing?.movieId || activeSlot?.id || 'movie-1',
    movieTitle: existing?.movieTitle || activeSlot?.movieTitle || store.cinema.movieTitle,
    status: 'unused',
    usedAt: null,
    usedForMovieId: undefined,
    usedForMovieTitle: undefined,
  };
  saveMovieTicket(nextTicket);
  return nextTicket;
}

export function redeemMovieTicket(
  holderName: string,
  costCoins: number,
  movieSlotId?: CinemaMovieSlotId,
  movieTitle?: string,
):
  | { ok: true; coins: number; ticket: MovieTicketRecord }
  | {
      ok: false;
      reason: 'active-ticket-exists' | 'insufficient-coins';
      coins: number;
      needed?: number;
      ticket?: MovieTicketRecord;
    } {
  const store = loadUnifiedAdminStore();
  const currentCoins = store.economy.coinsBalance;
  const safeCost = Math.max(1, Math.min(999, Math.round(costCoins)));
  const existing = store.economy.movieTicket;
  if (existing && existing.status === 'unused') {
    return {
      ok: false,
      reason: 'active-ticket-exists',
      coins: currentCoins,
      ticket: existing,
    };
  }
  if (currentCoins < safeCost) {
    return {
      ok: false,
      reason: 'insufficient-coins',
      coins: currentCoins,
      needed: safeCost - currentCoins,
    };
  }
  const activeSlot = store.cinema.movies?.[store.cinema.activeMovieIndex ?? 0];
  const targetMovieId = movieSlotId || activeSlot?.id || 'movie-1';
  const targetMovieTitle = (
    movieTitle ||
    activeSlot?.movieTitle ||
    store.cinema.movieTitle ||
    'Holiday Screening'
  )
    .trim()
    .slice(0, 64);
  const ticket: MovieTicketRecord = {
    serialCode: generateTicketSerialCode(store.cinema.ticketSerialPrefix),
    issuedAt: new Date().toISOString(),
    holderName: holderName.trim().slice(0, 48) || 'Holiday Guest',
    grantedByAdmin: false,
    movieId: targetMovieId,
    movieTitle: targetMovieTitle,
    status: 'unused',
    usedAt: null,
    usedForMovieId: undefined,
    usedForMovieTitle: undefined,
  };
  const updated = patchUnifiedAdminStore((prev) => ({
    ...prev,
    economy: {
      coinsBalance: Math.max(0, prev.economy.coinsBalance - safeCost),
      movieTicket: ticket,
    },
  }));
  return {
    ok: true,
    coins: updated.economy.coinsBalance,
    ticket: updated.economy.movieTicket || ticket,
  };
}

export function grantAdminMovieTicket(
  holderName: string,
  movieSlotId?: CinemaMovieSlotId,
  movieTitle?: string,
): MovieTicketRecord {
  const store = loadUnifiedAdminStore();
  const existing = store.economy.movieTicket;
  const keepExistingSerial = existing && existing.status === 'unused';
  const activeSlot = store.cinema.movies?.[store.cinema.activeMovieIndex ?? 0];
  const targetMovieId =
    (keepExistingSerial ? existing.movieId : undefined) ||
    movieSlotId ||
    activeSlot?.id ||
    'movie-1';
  const targetMovieTitle =
    (keepExistingSerial ? existing.movieTitle : undefined) ||
    (movieTitle || activeSlot?.movieTitle || store.cinema.movieTitle || 'Holiday Screening')
      .trim()
      .slice(0, 64);
  const ticket: MovieTicketRecord = {
    serialCode: keepExistingSerial
      ? existing.serialCode
      : generateTicketSerialCode(store.cinema.ticketSerialPrefix),
    issuedAt: keepExistingSerial ? existing.issuedAt : new Date().toISOString(),
    holderName: holderName.trim().slice(0, 48) || existing?.holderName || 'Holiday Guest',
    grantedByAdmin: true,
    movieId: targetMovieId,
    movieTitle: targetMovieTitle,
    status: 'unused',
    usedAt: null,
    usedForMovieId: undefined,
    usedForMovieTitle: undefined,
  };
  saveMovieTicket(ticket);
  return ticket;
}

export function revokeMovieTicket(): void {
  saveMovieTicket(null);
}

export function loadCinemaConfig(): CinemaTheaterConfig {
  return sanitizeCinemaConfig(loadUnifiedAdminStore().cinema);
}

export function saveCinemaConfig(config: CinemaTheaterConfig): CinemaTheaterConfig {
  const sanitized = sanitizeCinemaConfig(config);
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    cinema: sanitized,
  }));
  return sanitizeCinemaConfig(store.cinema);
}

export function setActiveCinemaMovie(index: 0 | 1 | 2): CinemaTheaterConfig {
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    cinema: sanitizeCinemaConfig(withActiveCinemaMovie(prev.cinema, index)),
  }));
  return sanitizeCinemaConfig(store.cinema);
}

export function resetCinemaConfig(): CinemaTheaterConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CINEMA_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    cinema: createDefaultCinemaConfig(),
  }));
  return sanitizeCinemaConfig(store.cinema);
}

export function loadStoredAudioVolumePct(): number {
  if (typeof window === 'undefined') return DEFAULT_AUDIO_VOLUME_PCT;
  try {
    const raw = window.localStorage.getItem(AUDIO_VOLUME_STORAGE_KEY);
    if (raw === null) return DEFAULT_AUDIO_VOLUME_PCT;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return DEFAULT_AUDIO_VOLUME_PCT;
    return Math.max(0, Math.min(100, parsed));
  } catch {
    return DEFAULT_AUDIO_VOLUME_PCT;
  }
}

export function saveStoredAudioVolumePct(pct: number): number {
  const safe = Math.max(0, Math.min(100, Math.round(Number.isFinite(pct) ? pct : DEFAULT_AUDIO_VOLUME_PCT)));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AUDIO_VOLUME_STORAGE_KEY, String(safe));
    } catch {
      // Ignore storage failures
    }
  }
  return safe;
}

const LUCKY_CHEST_STORAGE_KEY = 'rainyfocus_lucky_chest_v1';
export const LUCKY_CHEST_COOLDOWN_MS = 90_000;

export function loadLuckyChestRemainingMs(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(LUCKY_CHEST_STORAGE_KEY);
    if (!raw) return 0;
    const lastOpenedMs = Number.parseInt(raw, 10);
    if (!Number.isFinite(lastOpenedMs) || lastOpenedMs <= 0) return 0;
    const elapsed = Date.now() - lastOpenedMs;
    if (elapsed < 0 || elapsed >= LUCKY_CHEST_COOLDOWN_MS) return 0;
    return LUCKY_CHEST_COOLDOWN_MS - elapsed;
  } catch {
    return 0;
  }
}

export function openLuckyChest(
  bonusCoins = 3,
):
  | { ok: true; coins: number; bonus: number }
  | { ok: false; coins: number; remainingMs: number } {
  const remainingMs = loadLuckyChestRemainingMs();
  if (remainingMs > 0) {
    return { ok: false, coins: loadGoldenCoins(), remainingMs };
  }
  const safeBonus = Math.max(1, Math.round(bonusCoins));
  const coins = addGoldenCoins(safeBonus);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LUCKY_CHEST_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage failures
    }
  }
  return { ok: true, coins, bonus: safeBonus };
}

export function resetLuckyChestCooldown(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LUCKY_CHEST_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
}

// =========================================================================
// December 23 Countdown Lock Persistence & Local-Time Resolution
// =========================================================================

const ADMIN_ACCESS_CODE_STORAGE_KEY = 'xchami_winterverse_admin_code_v1';

export function loadAdminAccessCode(): string {
  if (typeof window === 'undefined') return DEFAULT_ADMIN_ACCESS_CODE;
  try {
    const raw = window.localStorage.getItem(ADMIN_ACCESS_CODE_STORAGE_KEY);
    return sanitizeAdminAccessCode(raw);
  } catch {
    return DEFAULT_ADMIN_ACCESS_CODE;
  }
}

export function saveAdminAccessCode(rawCode: string): string {
  const sanitized = sanitizeAdminAccessCode(rawCode);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ADMIN_ACCESS_CODE_STORAGE_KEY, sanitized);
    } catch {
      // Ignore storage failures
    }
  }
  return sanitized;
}

export function resetAdminAccessCode(): string {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(ADMIN_ACCESS_CODE_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  return DEFAULT_ADMIN_ACCESS_CODE;
}

export function loadCountdownConfig(): ParkCountdownConfig {
  return { ...loadUnifiedAdminStore().countdown };
}

export function saveCountdownConfig(config: ParkCountdownConfig): ParkCountdownConfig {
  const sanitized = sanitizeCountdownConfig(config);
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    countdown: sanitized,
  }));
  return { ...store.countdown };
}

export function resetCountdownConfig(): ParkCountdownConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(COUNTDOWN_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    countdown: { ...DEFAULT_COUNTDOWN_CONFIG },
  }));
  return { ...store.countdown };
}

function parseLocalTargetMs(rawIso: string): number | null {
  const trimmed = rawIso.trim();
  if (!trimmed) return null;
  const localMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (localMatch) {
    const year = Number(localMatch[1]);
    const month = Number(localMatch[2]) - 1;
    const day = Number(localMatch[3]);
    const hour = Number(localMatch[4]);
    const min = Number(localMatch[5]);
    const sec = Number(localMatch[6] || '0');
    const ms = new Date(year, month, day, hour, min, sec, 0).getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function resolveCountdownTargetMs(
  config: ParkCountdownConfig,
  nowMs: number = Date.now(),
): number {
  const customMs = parseLocalTargetMs(config.customTargetIso);
  if (customMs !== null) {
    if (config.mode === 'force_locked' && customMs <= nowMs) {
      const d = new Date(nowMs);
      return new Date(d.getFullYear() + 1, 11, 23, 0, 0, 0, 0).getTime();
    }
    return customMs;
  }

  const now = new Date(nowMs);
  const thisYearDec23 = new Date(now.getFullYear(), 11, 23, 0, 0, 0, 0).getTime();

  // When testing the countdown screen after Dec 23 with force_locked, count to next Dec 23
  if (config.mode === 'force_locked' && nowMs >= thisYearDec23) {
    return new Date(now.getFullYear() + 1, 11, 23, 0, 0, 0, 0).getTime();
  }

  return thisYearDec23;
}

export interface CountdownRemainingParts {
  targetMs: number;
  remainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

export function getCountdownParts(
  config: ParkCountdownConfig,
  nowMs: number = Date.now(),
): CountdownRemainingParts {
  const targetMs = resolveCountdownTargetMs(config, nowMs);
  const remainingMs = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    targetMs,
    remainingMs,
    days,
    hours,
    minutes,
    seconds,
    reached: remainingMs <= 0,
  };
}

export function isCountdownLockActive(
  config: ParkCountdownConfig,
  isAdminMode: boolean,
  nowMs: number = Date.now(),
): boolean {
  if (isAdminMode) return false;
  if (config.mode === 'force_unlocked') return false;
  if (config.mode === 'force_locked') return true;
  const parts = getCountdownParts(config, nowMs);
  return !parts.reached;
}

// =========================================================================
// 3-Step Direct Link Ad + 5-Second Return Verification -> Lifetime Park Unlock
// =========================================================================

const DIRECT_LINK_UNLOCK_STORAGE_KEY = 'xchami_winterverse_direct_unlock_v1';
let memoryDirectLinkUnlockProgress: DirectLinkUnlockProgress = { ...DEFAULT_DIRECT_LINK_PROGRESS };

export function sanitizeDirectLinkUnlockProgress(
  raw: Partial<DirectLinkUnlockProgress> | null | undefined,
): DirectLinkUnlockProgress {
  const adsRaw = Number(raw?.adsCompleted);
  const adsCompleted = Number.isFinite(adsRaw) ? Math.max(0, Math.min(3, Math.floor(adsRaw))) : 0;
  const lifetimeParkUnlocked = Boolean(raw?.lifetimeParkUnlocked) || adsCompleted >= 3;
  const normalizedAds = lifetimeParkUnlocked ? 3 : adsCompleted;
  return {
    adsCompleted: normalizedAds,
    lifetimeParkUnlocked,
    pendingAdStep: lifetimeParkUnlocked ? false : Boolean(raw?.pendingAdStep),
    pendingStartedAt:
      !lifetimeParkUnlocked &&
      raw?.pendingAdStep &&
      typeof raw?.pendingStartedAt === 'number' &&
      Number.isFinite(raw.pendingStartedAt)
        ? raw.pendingStartedAt
        : null,
    lastStepMessage:
      typeof raw?.lastStepMessage === 'string' && raw.lastStepMessage.trim()
        ? raw.lastStepMessage.trim().slice(0, 120)
        : normalizedAds === 1
          ? '1 Ad Watched (1/3)'
          : normalizedAds === 2
            ? '2 Ads Watched (2/3)'
            : lifetimeParkUnlocked
              ? 'Lifetime Park Access Unlocked (3/3)'
              : null,
    unlockedAt:
      lifetimeParkUnlocked && typeof raw?.unlockedAt === 'string' && raw.unlockedAt
        ? raw.unlockedAt
        : null,
  };
}

export function loadDirectLinkUnlockProgress(): DirectLinkUnlockProgress {
  if (typeof window === 'undefined') return { ...memoryDirectLinkUnlockProgress };
  try {
    const raw = window.localStorage.getItem(DIRECT_LINK_UNLOCK_STORAGE_KEY);
    if (!raw) return { ...memoryDirectLinkUnlockProgress };
    const parsed = JSON.parse(raw) as Partial<DirectLinkUnlockProgress>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...memoryDirectLinkUnlockProgress };
    }
    const clean = sanitizeDirectLinkUnlockProgress(parsed);
    memoryDirectLinkUnlockProgress = clean;
    return clean;
  } catch {
    return { ...memoryDirectLinkUnlockProgress };
  }
}

export function saveDirectLinkUnlockProgress(
  next: DirectLinkUnlockProgress,
): DirectLinkUnlockProgress {
  const clean = sanitizeDirectLinkUnlockProgress(next);
  memoryDirectLinkUnlockProgress = clean;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DIRECT_LINK_UNLOCK_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }
  return clean;
}

export function resetDirectLinkUnlockProgress(): DirectLinkUnlockProgress {
  const fresh: DirectLinkUnlockProgress = { ...DEFAULT_DIRECT_LINK_PROGRESS };
  memoryDirectLinkUnlockProgress = fresh;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(DIRECT_LINK_UNLOCK_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return fresh;
}

export function loadDirectLinkConfig(): DirectLinkUnlockConfig {
  return { ...loadUnifiedAdminStore().directLink };
}

export function saveDirectLinkConfig(
  config: DirectLinkUnlockConfig,
): DirectLinkUnlockConfig {
  const sanitized = sanitizeDirectLinkConfig(config);
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    directLink: sanitized,
  }));
  return { ...store.directLink };
}

export function resetDirectLinkConfig(): DirectLinkUnlockConfig {
  const store = patchUnifiedAdminStore((prev) => ({
    ...prev,
    directLink: { ...DEFAULT_DIRECT_LINK_CONFIG },
  }));
  return { ...store.directLink };
}

/**
 * Resets all visitor-side demo progress (Direct Link 0/3 unlock state, coins, ticket,
 * passport stamps, mystery/chest cooldowns, VR gift claims & clue progress)
 * while strictly keeping GitHub Gist credentials, PAT tokens, Admin code, and Global Config safe.
 */
export function resetVisitorDemoProgressStore(): void {
  resetDirectLinkUnlockProgress();
  resetDailyMysteryState();
  resetPassportState();
  clearAllVrGiftClaims();
  clearTimeCapsule();
  resetMasterSantaHelper();
  resetLuckyChestCooldown();

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(VR_CLUE_CHAIN_PROGRESS_KEY);
      window.localStorage.removeItem(ONBOARDING_DISMISSED_KEY);
      window.localStorage.removeItem(CANDY_MASTER_KEY);
      window.localStorage.removeItem(SLEIGH_QUEST_DONE_KEY);
      window.localStorage.removeItem(MEMORY_GHOST_TRAIL_KEY);
    } catch {
      // Ignore private-mode restrictions
    }
  }

  patchUnifiedAdminStore((prev) => ({
    ...prev,
    economy: {
      coinsBalance: 0,
      movieTicket: null,
    },
  }));
}
