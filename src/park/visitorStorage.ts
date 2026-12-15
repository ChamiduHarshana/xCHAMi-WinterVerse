import {
  DEFAULT_CINEMA_CONFIG,
  DEFAULT_COUNTDOWN_CONFIG,
  DEFAULT_CREATOR_GREETING,
  DEFAULT_VR_GIFT_CLUES,
  DEFAULT_VR_GIFT_CONFIG,
  PASSPORT_STAMPS,
  TIME_CAPSULE_UNLOCK_ISO,
  type CharacterPersona,
  type CinemaTheaterConfig,
  type CountdownLockMode,
  type CreatorGreetingConfig,
  type GhostWaypoint,
  type MovieTicketRecord,
  type ParkCountdownConfig,
  type PassportStampId,
  type PassportState,
  type PersonaId,
  type TimeCapsuleEntry,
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
    if (!parsed || typeof parsed !== 'object') return memoryActiveVisitor;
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
    return {
      lastOpenedDate: typeof parsed?.lastOpenedDate === 'string' ? parsed.lastOpenedDate : '',
      openCount: typeof parsed?.openCount === 'number' ? parsed.openCount : 0,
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
  if (typeof window === 'undefined') return { ...DEFAULT_CREATOR_GREETING };
  try {
    const raw = window.localStorage.getItem(CREATOR_GREETING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CREATOR_GREETING };
    const parsed = JSON.parse(raw) as Partial<CreatorGreetingConfig>;
    return {
      creatorName:
        typeof parsed?.creatorName === 'string' && parsed.creatorName.trim()
          ? parsed.creatorName.trim().slice(0, 48)
          : DEFAULT_CREATOR_GREETING.creatorName,
      studioName:
        typeof parsed?.studioName === 'string' && parsed.studioName.trim()
          ? parsed.studioName.trim().slice(0, 40)
          : DEFAULT_CREATOR_GREETING.studioName,
      christmasTitle:
        typeof parsed?.christmasTitle === 'string' && parsed.christmasTitle.trim()
          ? parsed.christmasTitle.trim().slice(0, 48)
          : DEFAULT_CREATOR_GREETING.christmasTitle,
      newYearMessage:
        typeof parsed?.newYearMessage === 'string' && parsed.newYearMessage.trim()
          ? parsed.newYearMessage.trim().slice(0, 64)
          : DEFAULT_CREATOR_GREETING.newYearMessage,
      footerNote:
        typeof parsed?.footerNote === 'string' && parsed.footerNote.trim()
          ? parsed.footerNote.trim().slice(0, 80)
          : DEFAULT_CREATOR_GREETING.footerNote,
    };
  } catch {
    return { ...DEFAULT_CREATOR_GREETING };
  }
}

export function saveCreatorGreetingConfig(config: CreatorGreetingConfig): CreatorGreetingConfig {
  const clean: CreatorGreetingConfig = {
    creatorName: config.creatorName.trim().slice(0, 48) || DEFAULT_CREATOR_GREETING.creatorName,
    studioName: config.studioName.trim().slice(0, 40) || DEFAULT_CREATOR_GREETING.studioName,
    christmasTitle: config.christmasTitle.trim().slice(0, 48) || DEFAULT_CREATOR_GREETING.christmasTitle,
    newYearMessage: config.newYearMessage.trim().slice(0, 64) || DEFAULT_CREATOR_GREETING.newYearMessage,
    footerNote: config.footerNote.trim().slice(0, 80) || DEFAULT_CREATOR_GREETING.footerNote,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CREATOR_GREETING_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return clean;
}

export function resetCreatorGreetingConfig(): CreatorGreetingConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CREATOR_GREETING_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  return { ...DEFAULT_CREATOR_GREETING };
}

const HOLIDAY_PASSPORT_KEY = 'rainyfocus_holiday_passport_v1';
const MEMORY_GHOST_TRAIL_KEY = 'rainyfocus_memory_trail_v1';

export function loadPassportState(): PassportState {
  if (typeof window === 'undefined') return { stamps: {} };
  try {
    const raw = window.localStorage.getItem(HOLIDAY_PASSPORT_KEY);
    if (!raw) return { stamps: {} };
    const parsed = JSON.parse(raw) as Partial<PassportState>;
    const cleanStamps: Partial<Record<PassportStampId, number>> = {};
    if (parsed?.stamps && typeof parsed.stamps === 'object') {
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
  if (typeof window === 'undefined') {
    return { ...DEFAULT_VR_GIFT_CONFIG, clueHints: [...DEFAULT_VR_GIFT_CLUES] };
  }
  try {
    const raw = window.localStorage.getItem(VR_GIFT_CONFIG_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_VR_GIFT_CONFIG, clueHints: [...DEFAULT_VR_GIFT_CLUES] };
    }
    const parsed = JSON.parse(raw) as Partial<VrGiftConfig>;
    return {
      secretWord:
        typeof parsed?.secretWord === 'string' && parsed.secretWord.trim()
          ? normalizeVrSecretWord(parsed.secretWord)
          : DEFAULT_VR_GIFT_CONFIG.secretWord,
      giftTitle:
        typeof parsed?.giftTitle === 'string' && parsed.giftTitle.trim()
          ? parsed.giftTitle.trim().slice(0, 64)
          : DEFAULT_VR_GIFT_CONFIG.giftTitle,
      giftMessage:
        typeof parsed?.giftMessage === 'string' && parsed.giftMessage.trim()
          ? parsed.giftMessage.trim().slice(0, 240)
          : DEFAULT_VR_GIFT_CONFIG.giftMessage,
      theme: sanitizeVrGiftTheme(parsed?.theme),
      giftType: sanitizeVrGiftType(parsed?.giftType),
      claimMode: sanitizeClaimMode(parsed?.claimMode),
      clueChainEnabled:
        typeof parsed?.clueChainEnabled === 'boolean'
          ? parsed.clueChainEnabled
          : DEFAULT_VR_GIFT_CONFIG.clueChainEnabled,
      clueHints: sanitizeClueHints(parsed?.clueHints),
    };
  } catch {
    return { ...DEFAULT_VR_GIFT_CONFIG, clueHints: [...DEFAULT_VR_GIFT_CLUES] };
  }
}

export function saveVrGiftConfig(config: VrGiftConfig): VrGiftConfig {
  const sanitized: VrGiftConfig = {
    secretWord: normalizeVrSecretWord(config.secretWord || DEFAULT_VR_GIFT_CONFIG.secretWord),
    giftTitle:
      (config.giftTitle || DEFAULT_VR_GIFT_CONFIG.giftTitle).trim().slice(0, 64) ||
      DEFAULT_VR_GIFT_CONFIG.giftTitle,
    giftMessage:
      (config.giftMessage || DEFAULT_VR_GIFT_CONFIG.giftMessage).trim().slice(0, 240) ||
      DEFAULT_VR_GIFT_CONFIG.giftMessage,
    theme: sanitizeVrGiftTheme(config.theme),
    giftType: sanitizeVrGiftType(config.giftType),
    claimMode: sanitizeClaimMode(config.claimMode),
    clueChainEnabled:
      typeof config.clueChainEnabled === 'boolean'
        ? config.clueChainEnabled
        : DEFAULT_VR_GIFT_CONFIG.clueChainEnabled,
    clueHints: sanitizeClueHints(config.clueHints),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VR_GIFT_CONFIG_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }
  return sanitized;
}

export function resetVrGiftConfig(): VrGiftConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(VR_GIFT_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  return { ...DEFAULT_VR_GIFT_CONFIG, clueHints: [...DEFAULT_VR_GIFT_CLUES] };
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
    return {
      clockTowerFound: Boolean(parsed?.clockTowerFound),
      cabinTrackFound: Boolean(parsed?.cabinTrackFound),
      castleBookFound: Boolean(parsed?.castleBookFound),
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
    if (!parsed || typeof parsed.letter !== 'string' || !parsed.letter.trim()) return null;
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
// Golden Coins, Movie Ticket & Cinema Theater Studio Persistence
// =========================================================================

const GOLDEN_COINS_STORAGE_KEY = 'rainyfocus_golden_coins_v1';
const MOVIE_TICKET_STORAGE_KEY = 'rainyfocus_movie_ticket_v1';
const CINEMA_CONFIG_STORAGE_KEY = 'rainyfocus_cinema_config_v1';

export function loadGoldenCoins(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(GOLDEN_COINS_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveGoldenCoins(count: number): number {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GOLDEN_COINS_STORAGE_KEY, String(safe));
    } catch {
      // Ignore storage failures
    }
  }
  return safe;
}

export function addGoldenCoins(delta: number): number {
  const current = loadGoldenCoins();
  return saveGoldenCoins(current + delta);
}

function generateTicketSerialCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `XMAS-2027-${suffix}`;
}

export function loadMovieTicket(): MovieTicketRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MOVIE_TICKET_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MovieTicketRecord>;
    if (!parsed || typeof parsed.serialCode !== 'string' || !parsed.serialCode.trim()) return null;
    return {
      serialCode: parsed.serialCode.trim().slice(0, 24),
      issuedAt:
        typeof parsed.issuedAt === 'string' && parsed.issuedAt
          ? parsed.issuedAt
          : new Date().toISOString(),
      holderName:
        typeof parsed.holderName === 'string' && parsed.holderName.trim()
          ? parsed.holderName.trim().slice(0, 48)
          : 'Holiday Guest',
      grantedByAdmin: Boolean(parsed.grantedByAdmin),
    };
  } catch {
    return null;
  }
}

export function saveMovieTicket(ticket: MovieTicketRecord | null): MovieTicketRecord | null {
  if (typeof window !== 'undefined') {
    try {
      if (!ticket) {
        window.localStorage.removeItem(MOVIE_TICKET_STORAGE_KEY);
      } else {
        window.localStorage.setItem(MOVIE_TICKET_STORAGE_KEY, JSON.stringify(ticket));
      }
    } catch {
      // Ignore storage failures
    }
  }
  return ticket;
}

export function redeemMovieTicket(
  holderName: string,
  costCoins: number,
): { ok: true; coins: number; ticket: MovieTicketRecord } | { ok: false; coins: number; needed: number } {
  const currentCoins = loadGoldenCoins();
  const safeCost = Math.max(1, Math.min(999, Math.round(costCoins)));
  const existing = loadMovieTicket();
  if (existing) {
    return { ok: true, coins: currentCoins, ticket: existing };
  }
  if (currentCoins < safeCost) {
    return { ok: false, coins: currentCoins, needed: safeCost - currentCoins };
  }
  const nextCoins = saveGoldenCoins(currentCoins - safeCost);
  const ticket: MovieTicketRecord = {
    serialCode: generateTicketSerialCode(),
    issuedAt: new Date().toISOString(),
    holderName: holderName.trim().slice(0, 48) || 'Holiday Guest',
    grantedByAdmin: false,
  };
  saveMovieTicket(ticket);
  return { ok: true, coins: nextCoins, ticket };
}

export function grantAdminMovieTicket(holderName: string): MovieTicketRecord {
  const existing = loadMovieTicket();
  const ticket: MovieTicketRecord = {
    serialCode: existing?.serialCode || generateTicketSerialCode(),
    issuedAt: existing?.issuedAt || new Date().toISOString(),
    holderName: holderName.trim().slice(0, 48) || existing?.holderName || 'Holiday Guest',
    grantedByAdmin: true,
  };
  saveMovieTicket(ticket);
  return ticket;
}

export function revokeMovieTicket(): void {
  saveMovieTicket(null);
}

function sanitizeCinemaConfig(raw: Partial<CinemaTheaterConfig> | null | undefined): CinemaTheaterConfig {
  const costRaw = Number(raw?.ticketCoinCost);
  const ticketCoinCost = Number.isFinite(costRaw)
    ? Math.max(1, Math.min(999, Math.round(costRaw)))
    : DEFAULT_CINEMA_CONFIG.ticketCoinCost;

  return {
    venueName:
      typeof raw?.venueName === 'string' && raw.venueName.trim()
        ? raw.venueName.trim().slice(0, 64)
        : DEFAULT_CINEMA_CONFIG.venueName,
    movieTitle:
      typeof raw?.movieTitle === 'string' && raw.movieTitle.trim()
        ? raw.movieTitle.trim().slice(0, 80)
        : DEFAULT_CINEMA_CONFIG.movieTitle,
    showtimeDate:
      typeof raw?.showtimeDate === 'string' && raw.showtimeDate.trim()
        ? raw.showtimeDate.trim().slice(0, 48)
        : DEFAULT_CINEMA_CONFIG.showtimeDate,
    hallSeatLabel:
      typeof raw?.hallSeatLabel === 'string' && raw.hallSeatLabel.trim()
        ? raw.hallSeatLabel.trim().slice(0, 48)
        : DEFAULT_CINEMA_CONFIG.hallSeatLabel,
    specialNote:
      typeof raw?.specialNote === 'string' && raw.specialNote.trim()
        ? raw.specialNote.trim().slice(0, 140)
        : DEFAULT_CINEMA_CONFIG.specialNote,
    editionBadge:
      typeof raw?.editionBadge === 'string' && raw.editionBadge.trim()
        ? raw.editionBadge.trim().slice(0, 32)
        : DEFAULT_CINEMA_CONFIG.editionBadge,
    ticketCoinCost,
    videoSource:
      typeof raw?.videoSource === 'string' ? raw.videoSource.trim().slice(0, 512) : '',
  };
}

export function loadCinemaConfig(): CinemaTheaterConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_CINEMA_CONFIG };
  try {
    const raw = window.localStorage.getItem(CINEMA_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CINEMA_CONFIG };
    const parsed = JSON.parse(raw) as Partial<CinemaTheaterConfig>;
    return sanitizeCinemaConfig(parsed);
  } catch {
    return { ...DEFAULT_CINEMA_CONFIG };
  }
}

export function saveCinemaConfig(config: CinemaTheaterConfig): CinemaTheaterConfig {
  const sanitized = sanitizeCinemaConfig(config);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CINEMA_CONFIG_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage failures
    }
  }
  return sanitized;
}

export function resetCinemaConfig(): CinemaTheaterConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CINEMA_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  return { ...DEFAULT_CINEMA_CONFIG };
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

const COUNTDOWN_CONFIG_STORAGE_KEY = 'rainyfocus_dec23_countdown_v1';

function sanitizeCountdownMode(mode: unknown): CountdownLockMode {
  if (mode === 'force_locked' || mode === 'force_unlocked' || mode === 'auto') {
    return mode;
  }
  return 'auto';
}

function sanitizeCountdownConfig(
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
  };
}

export function loadCountdownConfig(): ParkCountdownConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_COUNTDOWN_CONFIG };
  try {
    const raw = window.localStorage.getItem(COUNTDOWN_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_COUNTDOWN_CONFIG };
    const parsed = JSON.parse(raw) as Partial<ParkCountdownConfig>;
    return sanitizeCountdownConfig(parsed);
  } catch {
    return { ...DEFAULT_COUNTDOWN_CONFIG };
  }
}

export function saveCountdownConfig(config: ParkCountdownConfig): ParkCountdownConfig {
  const sanitized = sanitizeCountdownConfig(config);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COUNTDOWN_CONFIG_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage failures
    }
  }
  return sanitized;
}

export function resetCountdownConfig(): ParkCountdownConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(COUNTDOWN_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
  return { ...DEFAULT_COUNTDOWN_CONFIG };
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
