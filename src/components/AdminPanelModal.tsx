import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  CloudSnow,
  Coins,
  Compass,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  Film,
  Flame,
  Gauge,
  Gift,
  Globe,
  HardDriveDownload,
  KeyRound,
  Lock,
  Music,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  Unlock,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import {
  createDefaultCinemaConfig,
  DEFAULT_ADMIN_ACCESS_CODE,
  DEFAULT_ADMIN_WORLD_OVERRIDES,
  DEFAULT_CINEMA_CONFIG,
  DEFAULT_CINEMA_MOVIES,
  DEFAULT_COUNTDOWN_CONFIG,
  DEFAULT_CREATOR_GREETING,
  DEFAULT_DIRECT_LINK_CONFIG,
  DEFAULT_VIP_ACCESS_CODE,
  DEFAULT_VR_GIFT_CLUES,
  DEFAULT_VR_GIFT_CONFIG,
  SANTA_WORD,
  SKY_MOOD_OPTIONS,
  type AdminSceneJumpTarget,
  type AdminWorldOverrides,
  type CinemaMovieSlot,
  type CinemaTheaterConfig,
  type CountdownLockMode,
  type CreatorGreetingConfig,
  type DirectLinkUnlockConfig,
  type DirectLinkUnlockProgress,
  type GraphicsQualityMode,
  type MovieTicketRecord,
  type ParkAmbiencePreset,
  type ParkAudioZoneLevels,
  type ParkCountdownConfig,
  type ParkDiagnostics,
  type ParkWish,
  type ResolvedQualityTier,
  type ResolvedSkyMood,
  type SkyAmbience,
  type SleighRideStage,
  type TheaterCrowdLevel,
  type TheaterHallAmbience,
  type TimeCapsuleEntry,
  type VrGiftClaimMode,
  type VrGiftConfig,
  type VrGiftTheme,
  type VrGiftType,
} from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';
import { resolveVideoSource } from '../park/videoSourceResolver';
import {
  applyMovieSlotPatch,
  clearCinemaMovieSlot,
  compressPosterImageFile,
  DEFAULT_AUDIO_VOLUME_PCT,
  exportAdminConfigJson,
  getCountdownParts,
  loadUnifiedAdminStore,
  reorderCinemaMovieSlots,
  sanitizeDirectLinkAdUrl,
  sanitizeDirectLinkConfig,
  sanitizeHomeAdBannerHtml,
  sanitizePosterImage,
  sanitizeSerialPrefix,
  sanitizeVipAccessCode,
  withActiveCinemaMovie,
  type DailyMysteryState,
  type ParkVisitorRecord,
  type VrGiftClaimRecord,
} from '../park/visitorStorage';
import {
  applyFetchedGlobalConfig,
  clearStoredGithubToken,
  extractValidGistId,
  fetchGlobalConfigWithFallback,
  GLOBAL_CONFIG_FILENAME,
  loadGlobalSyncCredentials,
  publishGlobalConfigToGist,
  saveGlobalSyncCredentials,
  serializeGlobalConfigJson,
} from '../park/globalConfigSync';
import type { UnifiedAdminStore } from '../park/types';
import { LuxuryMovieTicketCard } from './LuxuryMovieTicketCard';

type AdminTab = 'visitors' | 'cinema' | 'global' | 'economy' | 'visuals' | 'content';

interface ReadinessCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface AdminPanelModalProps {
  isOpen: boolean;
  isInPark: boolean;
  visitorName?: string;
  lastSavedAt: string | null;
  visitorRecords: ParkVisitorRecord[];
  santaLetterSlots: boolean[];
  sleighRideStage: SleighRideStage;
  qualityMode: GraphicsQualityMode;
  resolvedQuality: ResolvedQualityTier;
  diagnostics: ParkDiagnostics;
  skyAmbience: SkyAmbience;
  ambiencePreset: ParkAmbiencePreset;
  snowIntensity: number;
  festiveLightingBoost: boolean;
  luckyChestEnabled: boolean;
  coinDropMultiplier: number;
  creatorGreeting: CreatorGreetingConfig;
  wishes: ParkWish[];
  mysteryState: DailyMysteryState;
  sfxEnabled: boolean;
  audioZones: ParkAudioZoneLevels;
  song: LocalSongState;
  onClose: () => void;
  onEnterParkAsAdmin: () => void;
  onExportVisitors: () => void;
  onClearVisitors: () => void;
  onToggleSantaLetter: (slotIndex: number) => void;
  onUnlockAllLetters: () => void;
  onResetSantaPuzzle: () => void;
  onJumpToScene: (target: AdminSceneJumpTarget) => void;
  onSelectQualityMode: (mode: GraphicsQualityMode) => void;
  onChangeSnowIntensity: (value: number) => void;
  onToggleSkyAmbience?: () => void;
  onSelectSkyAmbience: (mode: SkyAmbience) => void;
  resolvedSkyMood?: ResolvedSkyMood;
  onSelectAmbiencePreset: (preset: ParkAmbiencePreset) => void;
  onLaunchFireworks: () => void;
  onToggleFestiveLightingBoost: () => void;
  onSwirlSnow: () => void;
  onRetryWebgl: () => void;
  onSaveCreatorGreeting: (config: CreatorGreetingConfig) => void;
  onResetCreatorGreeting: () => void;
  onDeleteWish: (id: string) => void;
  onClearWishes: () => void;
  onResetMysteryCooldown: () => void;
  onToggleSfx: () => void;
  onPlayTestCue: (cue: 'bells' | 'chime' | 'fireworks' | 'fanfare') => void;
  vrGiftConfig: VrGiftConfig;
  vrGiftClaims: Record<string, VrGiftClaimRecord>;
  onSaveVrGiftConfig: (config: VrGiftConfig) => void;
  onResetVrGiftConfig: () => void;
  onResetVrGiftClaims: () => void;
  onOpenVrGiftTest?: () => void;
  timeCapsuleEntry?: TimeCapsuleEntry | null;
  timeCapsulePreviewUnlock?: boolean;
  onToggleTimeCapsulePreview?: () => void;
  onResetTimeCapsule?: () => void;
  masterSantaHelper?: boolean;
  onResetMasterSantaHelper?: () => void;
  coinsBalance: number;
  movieTicket: MovieTicketRecord | null;
  cinemaConfig: CinemaTheaterConfig;
  onSaveCinemaConfig: (config: CinemaTheaterConfig) => void;
  onResetCinemaConfig: () => void;
  onAddTestCoins: (amount: number) => void;
  onSetExactCoins: (amount: number) => void;
  onClearCoins: () => void;
  onTriggerCoinShower?: () => void;
  onToggleLuckyChestEnabled: () => void;
  onResetLuckyChestCooldown: () => void;
  onChangeCoinDropMultiplier: (mult: number) => void;
  onGrantFreeTicket: () => void;
  onRevokeTicket: () => void;
  onRegenerateTicketSerial: (prefixOverride?: string) => void;
  onOpenTheaterPreview: () => void;
  countdownConfig: ParkCountdownConfig;
  onSaveCountdownConfig: (config: ParkCountdownConfig) => void;
  onResetCountdownConfig: () => void;
  onPreviewCountdownScreen: () => void;
  directLinkConfig: DirectLinkUnlockConfig;
  directLinkProgress: DirectLinkUnlockProgress;
  onSaveDirectLinkConfig: (config: DirectLinkUnlockConfig) => void;
  onResetDirectLinkConfig: () => void;
  onResetAllVisitorDemoState: () => void;
  adminAccessCode?: string;
  onSaveAdminAccessCode?: (code: string) => void;
  onResetAdminAccessCode?: () => void;
  onSaveAllAdminChanges: (bundle: {
    countdown: ParkCountdownConfig;
    cinema: CinemaTheaterConfig;
    creatorGreeting: CreatorGreetingConfig;
    vrGift: VrGiftConfig;
    directLink?: DirectLinkUnlockConfig;
    world?: Partial<AdminWorldOverrides>;
  }) => void;
  onImportAdminConfig: (jsonText: string) => { ok: boolean; error?: string };
  onResetAllAdminConfig: () => void;
  globalSyncStatusLabel?: string;
  onApplyRemoteGlobalStore?: (store: UnifiedAdminStore) => void;
}

const TABS: { id: AdminTab; label: string; shortTag: string }[] = [
  { id: 'visitors', label: 'Visitors & Gate', shortTag: '01' },
  { id: 'cinema', label: 'Movies & Ticket', shortTag: '02' },
  { id: 'global', label: 'Global Sync', shortTag: '03' },
  { id: 'economy', label: 'Coins & Quests', shortTag: '04' },
  { id: 'visuals', label: 'Visuals & Audio', shortTag: '05' },
  { id: 'content', label: 'Wishes & VR Gift', shortTag: '06' },
];

function formatSavedTime(iso: string | null): string {
  if (!iso) return 'Synced';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Synced';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return 'Synced';
  }
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  isInPark,
  visitorName = '',
  lastSavedAt,
  visitorRecords,
  santaLetterSlots,
  sleighRideStage,
  qualityMode,
  resolvedQuality,
  diagnostics,
  skyAmbience,
  resolvedSkyMood,
  ambiencePreset,
  snowIntensity,
  festiveLightingBoost,
  luckyChestEnabled,
  coinDropMultiplier,
  creatorGreeting,
  wishes,
  mysteryState,
  sfxEnabled,
  audioZones,
  song,
  onClose,
  onEnterParkAsAdmin,
  onExportVisitors,
  onClearVisitors,
  onToggleSantaLetter,
  onUnlockAllLetters,
  onResetSantaPuzzle,
  onJumpToScene,
  onSelectQualityMode,
  onChangeSnowIntensity,
  onToggleSkyAmbience,
  onSelectSkyAmbience,
  onSelectAmbiencePreset,
  onLaunchFireworks,
  onToggleFestiveLightingBoost,
  onSwirlSnow,
  onRetryWebgl,
  onSaveCreatorGreeting,
  onResetCreatorGreeting,
  onDeleteWish,
  onClearWishes,
  onResetMysteryCooldown,
  onToggleSfx,
  onPlayTestCue,
  vrGiftConfig,
  vrGiftClaims,
  onSaveVrGiftConfig,
  onResetVrGiftConfig,
  onResetVrGiftClaims,
  onOpenVrGiftTest,
  timeCapsuleEntry = null,
  timeCapsulePreviewUnlock = false,
  onToggleTimeCapsulePreview,
  onResetTimeCapsule,
  masterSantaHelper = false,
  onResetMasterSantaHelper,
  coinsBalance,
  movieTicket,
  cinemaConfig,
  onSaveCinemaConfig,
  onResetCinemaConfig,
  onAddTestCoins,
  onSetExactCoins,
  onClearCoins,
  onTriggerCoinShower,
  onToggleLuckyChestEnabled,
  onResetLuckyChestCooldown,
  onChangeCoinDropMultiplier,
  onGrantFreeTicket,
  onRevokeTicket,
  onRegenerateTicketSerial,
  onOpenTheaterPreview,
  countdownConfig,
  onSaveCountdownConfig,
  onResetCountdownConfig,
  onPreviewCountdownScreen,
  directLinkConfig,
  directLinkProgress,
  onSaveDirectLinkConfig,
  onResetDirectLinkConfig,
  onResetAllVisitorDemoState,
  adminAccessCode = DEFAULT_ADMIN_ACCESS_CODE,
  onSaveAdminAccessCode,
  onResetAdminAccessCode,
  onSaveAllAdminChanges,
  onImportAdminConfig,
  onResetAllAdminConfig,
  globalSyncStatusLabel,
  onApplyRemoteGlobalStore,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('visitors');
  const [toolSearchQuery, setToolSearchQuery] = useState('');
  const [visitorQuery, setVisitorQuery] = useState('');
  const [confirmClearVisitors, setConfirmClearVisitors] = useState(false);
  const [confirmClearWishes, setConfirmClearWishes] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [confirmResetDemoState, setConfirmResetDemoState] = useState(false);

  const [draftGreeting, setDraftGreeting] = useState<CreatorGreetingConfig>(creatorGreeting);
  const [draftVrGift, setDraftVrGift] = useState<VrGiftConfig>(vrGiftConfig);
  const [draftCinema, setDraftCinema] = useState<CinemaTheaterConfig>(cinemaConfig);
  const draftCinemaRef = useRef<CinemaTheaterConfig>(draftCinema);
  draftCinemaRef.current = draftCinema;
  const [editingMovieIndex, setEditingMovieIndex] = useState<0 | 1 | 2>(
    cinemaConfig.activeMovieIndex ?? 0,
  );
  const [posterUploadNotice, setPosterUploadNotice] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const posterFileInputRef = useRef<HTMLInputElement | null>(null);
  const [postalBoardUploadNotice, setPostalBoardUploadNotice] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const postalBoardFileInputRef = useRef<HTMLInputElement | null>(null);

  const [draftCountdown, setDraftCountdown] = useState<ParkCountdownConfig>(countdownConfig);
  const [draftDirectLink, setDraftDirectLink] = useState<DirectLinkUnlockConfig>(directLinkConfig);
  const [draftAdminCode, setDraftAdminCode] = useState<string>(adminAccessCode);
  const [showAdminCodeValue, setShowAdminCodeValue] = useState(false);
  const [exactCoinInput, setExactCoinInput] = useState<string>(() => String(coinsBalance));

  const [saveFlashNotice, setSaveFlashNotice] = useState<string | null>(null);
  const [lastNonZeroVol, setLastNonZeroVol] = useState(DEFAULT_AUDIO_VOLUME_PCT);
  const [readinessChecks, setReadinessChecks] = useState<ReadinessCheckItem[]>([]);
  const [checkingReadiness, setCheckingReadiness] = useState(false);

  const [importJsonText, setImportJsonText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copiedJsonBackup, setCopiedJsonBackup] = useState(false);

  // Global Sync (GitHub Gist) Admin-only local credentials & live publish state
  const [gistIdInput, setGistIdInput] = useState<string>(() => loadGlobalSyncCredentials().gistId);
  const [githubTokenInput, setGithubTokenInput] = useState<string>(
    () => loadGlobalSyncCredentials().githubToken,
  );
  const [showGithubToken, setShowGithubToken] = useState(false);
  const [globalSyncBusy, setGlobalSyncBusy] = useState<'idle' | 'publishing' | 'pulling'>('idle');
  const [globalSyncFeedback, setGlobalSyncFeedback] = useState<{
    ok: boolean;
    msg: string;
    url?: string;
  } | null>(null);
  const [copiedGlobalJson, setCopiedGlobalJson] = useState(false);

  const wasOpenRef = useRef(false);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync local drafts ONLY when modal opens (false -> true) so unrelated prop updates never wipe edits!
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setDraftGreeting(creatorGreeting);
      setDraftVrGift(vrGiftConfig);
      setDraftCinema(cinemaConfig);
      draftCinemaRef.current = cinemaConfig;
      setEditingMovieIndex(cinemaConfig.activeMovieIndex ?? 0);
      setPosterUploadNotice(null);
      setDraftCountdown(countdownConfig);
      setDraftDirectLink(directLinkConfig);
      setDraftAdminCode(adminAccessCode);
      setShowAdminCodeValue(false);
      setExactCoinInput(String(coinsBalance));
      setConfirmClearVisitors(false);
      setConfirmClearWishes(false);
      setConfirmResetAll(false);
      setConfirmResetDemoState(false);
      setImportFeedback(null);
      const creds = loadGlobalSyncCredentials();
      setGistIdInput(creds.gistId);
      setGithubTokenInput(creds.githubToken);
      setShowGithubToken(false);
      setGlobalSyncFeedback(null);
    }
    wasOpenRef.current = isOpen;
  }, [
    isOpen,
    creatorGreeting,
    vrGiftConfig,
    cinemaConfig,
    countdownConfig,
    directLinkConfig,
    adminAccessCode,
    coinsBalance,
  ]);

  // Keep coin numeric box synced when quick coin buttons (+5/+25/Clear) change coinsBalance
  useEffect(() => {
    if (isOpen) {
      setExactCoinInput(String(coinsBalance));
    }
  }, [isOpen, coinsBalance]);

  useEffect(() => {
    if (song.volumePct > 0) {
      setLastNonZeroVol(song.volumePct);
    }
  }, [song.volumePct]);

  const hasUnsavedChanges = useMemo(() => {
    return (
      JSON.stringify(draftCountdown) !== JSON.stringify(countdownConfig) ||
      JSON.stringify(sanitizeDirectLinkConfig(draftDirectLink)) !==
        JSON.stringify(directLinkConfig) ||
      draftAdminCode.trim() !== adminAccessCode.trim() ||
      JSON.stringify(draftCinema) !== JSON.stringify(cinemaConfig) ||
      JSON.stringify(draftGreeting) !== JSON.stringify(creatorGreeting) ||
      JSON.stringify(draftVrGift) !== JSON.stringify(vrGiftConfig)
    );
  }, [
    draftCountdown,
    countdownConfig,
    draftDirectLink,
    directLinkConfig,
    draftAdminCode,
    adminAccessCode,
    draftCinema,
    cinemaConfig,
    draftGreeting,
    creatorGreeting,
    draftVrGift,
    vrGiftConfig,
  ]);

  const flashSavedBanner = useCallback((label = 'Saved & Synced') => {
    setSaveFlashNotice(label);
    window.setTimeout(() => setSaveFlashNotice(null), 2600);
  }, []);

  const flushAllDrafts = useCallback(
    (force = false) => {
      const latestCinema = draftCinemaRef.current;
      const sanitizedDirectLink = sanitizeDirectLinkConfig(draftDirectLink);
      const adminCodeChanged = draftAdminCode.trim() !== adminAccessCode.trim();
      const latestUnsaved =
        JSON.stringify(draftCountdown) !== JSON.stringify(countdownConfig) ||
        JSON.stringify(sanitizedDirectLink) !== JSON.stringify(directLinkConfig) ||
        adminCodeChanged ||
        JSON.stringify(latestCinema) !== JSON.stringify(cinemaConfig) ||
        JSON.stringify(draftGreeting) !== JSON.stringify(creatorGreeting) ||
        JSON.stringify(draftVrGift) !== JSON.stringify(vrGiftConfig);
      if (!force && !latestUnsaved) return;
      if ((force || adminCodeChanged) && onSaveAdminAccessCode) {
        const sanitizedAdmin = draftAdminCode.trim() || DEFAULT_ADMIN_ACCESS_CODE;
        setDraftAdminCode(sanitizedAdmin);
        onSaveAdminAccessCode(sanitizedAdmin);
      }
      const normalizedCountdown: ParkCountdownConfig = {
        ...draftCountdown,
        vipAccessCode: sanitizeVipAccessCode(draftCountdown.vipAccessCode),
      };
      setDraftCountdown(normalizedCountdown);
      setDraftDirectLink(sanitizedDirectLink);
      onSaveAllAdminChanges({
        countdown: normalizedCountdown,
        cinema: {
          ...latestCinema,
          ticketSerialPrefix: sanitizeSerialPrefix(latestCinema.ticketSerialPrefix),
        },
        creatorGreeting: draftGreeting,
        vrGift: draftVrGift,
        directLink: sanitizedDirectLink,
        world: {
          skyAmbience,
          ambiencePreset,
          qualityMode,
          sfxEnabled,
          snowIntensity,
          festiveLightingBoost,
          luckyChestEnabled,
          coinDropMultiplier,
        },
      });
      flashSavedBanner('All Admin Settings Saved Locally');
    },
    [
      countdownConfig,
      directLinkConfig,
      draftDirectLink,
      adminAccessCode,
      draftAdminCode,
      onSaveAdminAccessCode,
      cinemaConfig,
      creatorGreeting,
      vrGiftConfig,
      onSaveAllAdminChanges,
      draftCountdown,
      draftGreeting,
      draftVrGift,
      skyAmbience,
      ambiencePreset,
      qualityMode,
      sfxEnabled,
      snowIntensity,
      festiveLightingBoost,
      luckyChestEnabled,
      coinDropMultiplier,
      flashSavedBanner,
    ],
  );

  const handleCloseSafely = useCallback(() => {
    flushAllDrafts(false);
    onClose();
  }, [flushAllDrafts, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseSafely();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleCloseSafely]);

  const runReadinessDiagnostics = useCallback(async () => {
    setCheckingReadiness(true);
    const items: ReadinessCheckItem[] = [];

    let storageOk = false;
    try {
      const testKey = '__rf_admin_diag_test__';
      window.localStorage.setItem(testKey, '1');
      const val = window.localStorage.getItem(testKey);
      window.localStorage.removeItem(testKey);
      storageOk = val === '1';
    } catch {
      storageOk = false;
    }
    items.push({
      id: 'local-storage',
      label: 'Browser localStorage (Unified Admin Store v1)',
      status: storageOk ? 'pass' : 'warn',
      detail: storageOk
        ? 'Active & synced across Countdown, Home, Ticket Studio & 3D Park'
        : 'Blocked or private mode — in-memory store active',
    });

    const relativeAssets: { path: string; label: string }[] = [
      { path: './song.mp3', label: 'Local Audio (./song.mp3)' },
      { path: './manifest.json', label: 'PWA Manifest (./manifest.json)' },
      { path: './sw.js', label: 'Service Worker (./sw.js)' },
      { path: './icon.svg', label: 'App Icon (./icon.svg)' },
    ];

    const assetResults = await Promise.all(
      relativeAssets.map(async ({ path, label }) => {
        try {
          const resp = await fetch(path, { method: 'HEAD', cache: 'no-store' });
          if (resp.ok) {
            return {
              id: path,
              label,
              status: 'pass' as const,
              detail: `HTTP ${resp.status} · Relative sub-path resolved cleanly`,
            };
          }
          const getResp = await fetch(path, { method: 'GET', cache: 'no-store' });
          return {
            id: path,
            label,
            status: getResp.ok ? ('pass' as const) : ('fail' as const),
            detail: getResp.ok
              ? `HTTP ${getResp.status} · Relative sub-path resolved cleanly`
              : `HTTP ${getResp.status} · Asset missing or blocked`,
          };
        } catch {
          return {
            id: path,
            label,
            status: 'fail' as const,
            detail: 'Fetch error — verify relative file exists in public/',
          };
        }
      }),
    );
    items.push(...assetResults);

    const manifestHref = document.querySelector('link[rel="manifest"]')?.getAttribute('href') || '';
    const iconHref = document.querySelector('link[rel="icon"]')?.getAttribute('href') || '';
    const relPathsOk = manifestHref.startsWith('./') && iconHref.startsWith('./');
    items.push({
      id: 'html-paths',
      label: 'Index HTML Sub-Path Links',
      status: relPathsOk ? 'pass' : 'warn',
      detail: relPathsOk
        ? `Manifest (${manifestHref}) & Icon (${iconHref}) use ./ relative paths`
        : 'Check index.html for root-relative / links',
    });

    let webglOk = isInPark && diagnostics.fps > 0;
    if (!webglOk) {
      try {
        const probe = document.createElement('canvas');
        const ctx =
          probe.getContext('webgl2', {
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
          }) ||
          probe.getContext('webgl', {
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
          });
        webglOk = Boolean(ctx);
        ctx?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        webglOk = false;
      }
    }
    items.push({
      id: 'webgl-client',
      label: 'WebGL & Static Hosting Mode',
      status: webglOk ? 'pass' : 'warn',
      detail: webglOk
        ? `WebGL active · Zero Firebase · Base path: ${window.location.pathname || '/'}`
        : 'WebGL probe unavailable — cozy fallback ready',
    });

    setReadinessChecks(items);
    setCheckingReadiness(false);
  }, [isInPark, diagnostics.fps]);

  useEffect(() => {
    if (isOpen && activeTab === 'global' && readinessChecks.length === 0) {
      void runReadinessDiagnostics();
    }
  }, [isOpen, activeTab, readinessChecks.length, runReadinessDiagnostics]);

  const filteredVisitors = useMemo(() => {
    const q = visitorQuery.trim().toLowerCase();
    if (!q) return visitorRecords;
    return visitorRecords.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.phone.toLowerCase().includes(q) ||
        v.personaName.toLowerCase().includes(q) ||
        (v.hatScarfColor || '').toLowerCase().includes(q),
    );
  }, [visitorRecords, visitorQuery]);

  const collectedLettersCount = santaLetterSlots.filter(Boolean).length;
  const todayKey = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);
  const mysteryOpenedToday = mysteryState.lastOpenedDate === todayKey;
  const vrClaimCount = Object.keys(vrGiftClaims).length;
  const editingSlot: CinemaMovieSlot = useMemo(() => {
    return (
      draftCinema.movies?.[editingMovieIndex] || DEFAULT_CINEMA_MOVIES[editingMovieIndex]
    );
  }, [draftCinema.movies, editingMovieIndex]);

  const resolvedDraftVideo = useMemo(
    () => resolveVideoSource(editingSlot.videoSource),
    [editingSlot.videoSource],
  );

  // Search filtering across all Admin sections
  const normalizedSearch = toolSearchQuery.trim().toLowerCase();
  const isSearchActive = normalizedSearch.length > 0;
  const matchesSearch = useCallback(
    (keywords: string) => {
      if (!normalizedSearch) return true;
      return keywords.toLowerCase().includes(normalizedSearch);
    },
    [normalizedSearch],
  );

  const showSection = useCallback(
    (tab: AdminTab, keywords: string) => {
      if (isSearchActive) return matchesSearch(keywords);
      return activeTab === tab;
    },
    [isSearchActive, activeTab, matchesSearch],
  );

  if (!isOpen) return null;

  const commitCinema = (next: CinemaTheaterConfig) => {
    const cleaned = {
      ...next,
      ticketSerialPrefix: sanitizeSerialPrefix(next.ticketSerialPrefix),
    };
    setDraftCinema(cleaned);
    draftCinemaRef.current = cleaned;
    onSaveCinemaConfig(cleaned);
    flashSavedBanner('Cinema & 3-Movie Studio Saved');
  };

  const updateDraftCinema = (
    updater: (prev: CinemaTheaterConfig) => CinemaTheaterConfig,
    commitImmediately = false,
  ) => {
    const updated = updater(draftCinemaRef.current);
    setDraftCinema(updated);
    draftCinemaRef.current = updated;
    if (commitImmediately) {
      commitCinema(updated);
    }
  };

  const updateDraftSlot = (patch: Partial<CinemaMovieSlot>, commitImmediately = false) => {
    updateDraftCinema(
      (prev) => applyMovieSlotPatch(prev, editingMovieIndex, patch),
      commitImmediately,
    );
  };

  const handleSelectActiveMovieInAdmin = (idx: 0 | 1 | 2) => {
    const updated = withActiveCinemaMovie(draftCinemaRef.current, idx);
    commitCinema(updated);
    flashSavedBanner(`Featured Movie set to Movie ${idx + 1}`);
  };

  const handleReorderMovieSlot = (direction: -1 | 1) => {
    const target = editingMovieIndex + direction;
    if (target < 0 || target > 2) return;
    const toIdx = target as 0 | 1 | 2;
    const reordered = reorderCinemaMovieSlots(draftCinemaRef.current, editingMovieIndex, toIdx);
    commitCinema(reordered);
    setEditingMovieIndex(toIdx);
    setPosterUploadNotice({
      ok: true,
      msg: `Moved Movie slot to position ${toIdx + 1}.`,
    });
  };

  const handleClearMovieSlot = () => {
    const cleared = clearCinemaMovieSlot(draftCinemaRef.current, editingMovieIndex);
    commitCinema(cleared);
    setPosterUploadNotice({
      ok: true,
      msg: `Cleared Movie ${editingMovieIndex + 1} slot to clean standby.`,
    });
  };

  const handleUploadPosterImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPosterUploadNotice({ ok: true, msg: 'Optimizing image for safe browser storage...' });
    const res = await compressPosterImageFile(file);
    if (!res.ok) {
      setPosterUploadNotice({ ok: false, msg: res.error });
      return;
    }
    updateDraftSlot({ posterImage: res.dataUrl }, true);
    setPosterUploadNotice({
      ok: true,
      msg: `Custom poster saved cleanly to Movie ${editingMovieIndex + 1}!`,
    });
  };

  const handleUploadPostalBoardImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPostalBoardUploadNotice({ ok: true, msg: 'Optimizing board banner for 3D display...' });
    const res = await compressPosterImageFile(file);
    if (!res.ok) {
      setPostalBoardUploadNotice({ ok: false, msg: res.error });
      return;
    }
    commitDirectLink({
      ...draftDirectLink,
      postalBoardImageUrl: res.dataUrl,
    });
    setPostalBoardUploadNotice({
      ok: true,
      msg: 'Custom banner image saved to North Pole Postal Board!',
    });
  };

  const buildCurrentStoreForGlobalSync = (): UnifiedAdminStore => {
    flushAllDrafts(true);
    const current = loadUnifiedAdminStore();
    return {
      ...current,
      countdown: {
        ...draftCountdown,
        vipAccessCode: sanitizeVipAccessCode(draftCountdown.vipAccessCode),
      },
      cinema: {
        ...draftCinemaRef.current,
        ticketSerialPrefix: sanitizeSerialPrefix(draftCinemaRef.current.ticketSerialPrefix),
      },
      creatorGreeting: draftGreeting,
      vrGift: draftVrGift,
      directLink: sanitizeDirectLinkConfig(draftDirectLink),
      world: {
        skyAmbience,
        ambiencePreset,
        qualityMode,
        sfxEnabled,
        snowIntensity,
        festiveLightingBoost,
        luckyChestEnabled,
        coinDropMultiplier,
      },
    };
  };

  const handlePublishGlobalConfig = async () => {
    const cleanToken = githubTokenInput.trim();
    if (!cleanToken) {
      setActiveTab('global');
      setToolSearchQuery('');
      setGlobalSyncFeedback({
        ok: false,
        msg: 'Enter your GitHub Personal Access Token (gist scope) below to publish live.',
      });
      return;
    }

    setGlobalSyncBusy('publishing');
    setGlobalSyncFeedback(null);
    const latestStore = buildCurrentStoreForGlobalSync();
    saveGlobalSyncCredentials({ gistId: gistIdInput, githubToken: cleanToken });

    const res = await publishGlobalConfigToGist({
      gistId: gistIdInput,
      token: cleanToken,
      store: latestStore,
    });
    setGlobalSyncBusy('idle');

    if (res.ok) {
      setGistIdInput(res.gistId);
      setGlobalSyncFeedback({
        ok: true,
        msg: res.createdNew
          ? `Created & Published New Public Gist (${res.gistId.slice(0, 8)}...) Live to All Visitors!`
          : `Published Live to All Visitors! (${new Date(res.publishedAt).toLocaleTimeString()})`,
        url: res.htmlUrl,
      });
      flashSavedBanner('Published Live to All Visitors!');
    } else {
      setActiveTab('global');
      setGlobalSyncFeedback({ ok: false, msg: res.error });
    }
  };

  const handlePullGlobalConfigNow = async () => {
    setGlobalSyncBusy('pulling');
    setGlobalSyncFeedback(null);
    const savedCreds = saveGlobalSyncCredentials({
      gistId: gistIdInput,
      githubToken: githubTokenInput,
    });
    const res = await fetchGlobalConfigWithFallback(savedCreds.gistId);
    setGlobalSyncBusy('idle');

    if (!res.ok) {
      setGlobalSyncFeedback({ ok: false, msg: res.error });
      return;
    }

    const applied = applyFetchedGlobalConfig(res.payload);
    onApplyRemoteGlobalStore?.(applied);
    setDraftCountdown(applied.countdown);
    setDraftDirectLink(applied.directLink);
    setDraftCinema(applied.cinema);
    draftCinemaRef.current = applied.cinema;
    setDraftGreeting(applied.creatorGreeting);
    setDraftVrGift(applied.vrGift);
    if (res.gistId) {
      setGistIdInput(res.gistId);
      saveGlobalSyncCredentials({ gistId: res.gistId });
    }
    const sourceText =
      res.source === 'gist-api'
        ? 'GitHub Gist API'
        : res.source === 'gist-raw'
          ? 'GitHub Gist Raw CDN'
          : './winterverse-config.json fallback';
    setGlobalSyncFeedback({
      ok: true,
      msg: `Pulled latest Global Config from ${sourceText}!`,
    });
    flashSavedBanner('Pulled Global Config');
  };

  const handleDownloadWinterverseConfigJson = () => {
    try {
      const store = buildCurrentStoreForGlobalSync();
      const json = serializeGlobalConfigJson(store, extractValidGistId(gistIdInput));
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = GLOBAL_CONFIG_FILENAME;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      flashSavedBanner(`Downloaded ${GLOBAL_CONFIG_FILENAME}`);
    } catch {
      flashSavedBanner('Download blocked — use Copy Config instead');
    }
  };

  const handleCopyWinterverseConfigJson = async () => {
    const store = buildCurrentStoreForGlobalSync();
    const json = serializeGlobalConfigJson(store, extractValidGistId(gistIdInput));
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
        setCopiedGlobalJson(true);
        window.setTimeout(() => setCopiedGlobalJson(false), 2400);
        return;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = json;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedGlobalJson(true);
      window.setTimeout(() => setCopiedGlobalJson(false), 2400);
    } catch {
      // Ignore copy fallback error
    }
  };

  const commitCountdown = (next: ParkCountdownConfig) => {
    const normalized: ParkCountdownConfig = {
      ...next,
      vipAccessCode: sanitizeVipAccessCode(next.vipAccessCode),
    };
    setDraftCountdown(normalized);
    onSaveCountdownConfig(normalized);
    flashSavedBanner('Countdown & VIP Code Saved');
  };

  const commitDirectLink = (next: DirectLinkUnlockConfig) => {
    const normalized = sanitizeDirectLinkConfig(next);
    setDraftDirectLink(normalized);
    onSaveDirectLinkConfig(normalized);
    flashSavedBanner('Direct Link Unlock Gate Saved');
  };

  const commitGreeting = (next: CreatorGreetingConfig) => {
    setDraftGreeting(next);
    onSaveCreatorGreeting(next);
    flashSavedBanner('Creator Greeting Saved');
  };

  const commitVrGift = (next: VrGiftConfig) => {
    setDraftVrGift(next);
    onSaveVrGiftConfig(next);
    flashSavedBanner('VR Gift Config Saved');
  };

  const handleToggleSongMute = () => {
    if (song.volumePct > 0) {
      setLastNonZeroVol(song.volumePct);
      song.setVolumePct(0);
    } else {
      song.setVolumePct(lastNonZeroVol > 0 ? lastNonZeroVol : DEFAULT_AUDIO_VOLUME_PCT);
    }
  };

  const handleApplyExactCoins = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(exactCoinInput, 10);
    const safe = Number.isFinite(parsed) ? Math.max(0, Math.min(999999, parsed)) : 0;
    onSetExactCoins(safe);
    setExactCoinInput(String(safe));
    flashSavedBanner(`Coin Balance Saved: ${safe}`);
  };

  const handleDownloadJsonBackup = () => {
    try {
      const json = exportAdminConfigJson();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `winterverse-admin-config-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      flashSavedBanner('Downloaded Admin JSON Backup');
    } catch {
      flashSavedBanner('Download blocked — use Copy JSON instead');
    }
  };

  const handleCopyJsonBackup = async () => {
    const json = exportAdminConfigJson();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
        setCopiedJsonBackup(true);
        window.setTimeout(() => setCopiedJsonBackup(false), 2400);
        return;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = json;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedJsonBackup(true);
      window.setTimeout(() => setCopiedJsonBackup(false), 2400);
    } catch {
      // Ignore copy fallback error
    }
  };

  const handleApplyJsonText = (rawText: string) => {
    const res = onImportAdminConfig(rawText);
    if (res.ok) {
      const latest = loadUnifiedAdminStore();
      setDraftCountdown(latest.countdown);
      setDraftDirectLink(latest.directLink);
      setDraftCinema(latest.cinema);
      setDraftGreeting(latest.creatorGreeting);
      setDraftVrGift(latest.vrGift);
      setExactCoinInput(String(latest.economy.coinsBalance));
      setImportFeedback({ ok: true, msg: 'Imported & synced all settings!' });
      setImportJsonText('');
    } else {
      setImportFeedback({ ok: false, msg: res.error || 'Invalid JSON backup.' });
    }
  };

  const handleApplyJsonImport = () => {
    handleApplyJsonText(importJsonText);
  };

  const handleUploadJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) {
      setImportFeedback({ ok: false, msg: 'JSON backup exceeds 2 MB limit.' });
      return;
    }
    try {
      const text = await file.text();
      setImportJsonText(text);
      handleApplyJsonText(text);
    } catch {
      setImportFeedback({ ok: false, msg: 'Could not read selected .json file.' });
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseSafely();
      }}
      className="pointer-events-auto fixed inset-0 z-[70] flex items-center justify-center bg-[#030610]/86 backdrop-blur-md p-2 sm:p-4 select-text"
      role="dialog"
      aria-modal="true"
      aria-label="xCHAMi WinterVerse Admin Console"
    >
      <div className="rf-glass-panel rf-spatial-card rf-modal-enter flex h-[92dvh] max-h-[92dvh] min-h-0 w-full max-w-5xl flex-col overflow-hidden rounded-[24px] sm:rounded-[28px] border border-[#fbbf24]/28 text-[#f8fafc] shadow-2xl">
        {/* Sticky Top Header (shrink-0 so controls never collapse/clip) */}
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#050a18]/78 backdrop-blur-md px-3.5 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="rf-gel-orb flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[#fbbf24]/45">
              <ShieldCheck className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="font-display text-base sm:text-xl font-bold tracking-tight text-[#f8fafc] truncate">
                  Admin Console
                </h2>
                <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#fde68a]">
                  chamidu · {adminAccessCode}
                </span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1.5 font-mono-num text-[10px] uppercase tracking-[0.12em] font-semibold transition-colors ${
                    hasUnsavedChanges ? 'text-[#fde68a]' : 'text-[#a7f3d0]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      hasUnsavedChanges ? 'bg-[#fbbf24]' : 'bg-[#34d399]'
                    }`}
                  />
                  <span>
                    {saveFlashNotice
                      ? saveFlashNotice
                      : hasUnsavedChanges
                        ? 'Unsaved edits'
                        : `Saved · ${formatSavedTime(lastSavedAt)}`}
                  </span>
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-[#94a3b8] truncate">
                Movies, GitHub Gist Global Sync, Countdown Gate &amp; Economy Controls
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                flushAllDrafts(false);
                onEnterParkAsAdmin();
              }}
              className="rf-cta-luminous inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#f59e0b] to-[#34d399] px-3 sm:px-3.5 py-1.5 text-xs font-bold text-[#030610] whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isInPark ? 'Resume Park' : 'Enter 3D Park'}</span>
            </button>

            <button
              type="button"
              onClick={handleCloseSafely}
              aria-label="Save & Close Admin Console"
              title="Save & Close Admin"
              className="rf-control-btn inline-flex h-9 items-center gap-1 rounded-full px-2.5 sm:px-3 text-xs font-semibold text-[#e2e8f0] whitespace-nowrap"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </header>

        {/* Compact Telemetry Strip (shrink-0, horizontally scrollable on 360px mobile) */}
        <div className="shrink-0 flex sm:grid sm:grid-cols-5 items-center gap-1.5 sm:gap-2 overflow-x-auto border-b border-white/10 bg-[#050916]/62 px-3.5 py-1.5 sm:px-6 text-[11px]">
          <div className="rf-gel-well flex shrink-0 items-center justify-between gap-2 rounded-full px-3 py-1 whitespace-nowrap">
            <span className="text-[#94a3b8]">Visitors</span>
            <span className="font-mono-num font-semibold text-[#fbbf24]">
              {visitorRecords.length}
            </span>
          </div>
          <div className="rf-gel-well flex shrink-0 items-center justify-between gap-2 rounded-full px-3 py-1 whitespace-nowrap">
            <span className="text-[#94a3b8]">Coins</span>
            <span className="font-mono-num font-semibold text-[#fde047]">{coinsBalance}</span>
          </div>
          <div className="rf-gel-well flex shrink-0 items-center justify-between gap-2 rounded-full px-3 py-1 whitespace-nowrap">
            <span className="text-[#94a3b8]">S-A-N-T-A</span>
            <span className="font-mono-num font-semibold text-[#34d399]">
              {collectedLettersCount}/5
            </span>
          </div>
          <div className="rf-gel-well flex shrink-0 items-center justify-between gap-2 rounded-full px-3 py-1 whitespace-nowrap">
            <span className="text-[#94a3b8]">FPS</span>
            <span className="font-mono-num font-semibold text-[#7dd3fc]">
              {diagnostics.fps} · {resolvedQuality.toUpperCase()}
            </span>
          </div>
          <div className="rf-gel-well flex shrink-0 items-center justify-between gap-2 rounded-full px-3 py-1 whitespace-nowrap">
            <span className="text-[#94a3b8]">./song.mp3</span>
            <span className="font-mono-num font-semibold text-[#e0f2fe]">
              {song.isPlaying ? `${song.volumePct}%` : 'Paused'}
            </span>
          </div>
        </div>

        {/* Tool Search + Scrollable Tabs (shrink-0, Mobile 360px+ safe) */}
        <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 bg-[#050916]/52 px-3.5 py-2 sm:px-6">
          <nav
            aria-label="Admin sections"
            className="rf-gel-well flex items-center gap-1 overflow-x-auto rounded-full p-1 min-w-0"
          >
            {TABS.map((tab) => {
              const active = !isSearchActive && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    flushAllDrafts(false);
                    setToolSearchQuery('');
                    setActiveTab(tab.id);
                  }}
                  className={`rf-gel-chip inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    active
                      ? 'border-[#7dd3fc]/65 bg-[#7dd3fc]/22 text-[#e0f2fe] shadow-[0_0_14px_rgba(125,211,252,0.18)]'
                      : 'border-transparent text-[#cbd5e1] shadow-none'
                  }`}
                >
                  <span className="font-mono-num text-[10px] text-[#fbbf24]">{tab.shortTag}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="relative shrink-0 sm:w-52">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={toolSearchQuery}
              onChange={(e) => setToolSearchQuery(e.target.value)}
              placeholder="Search tools (movie, gist, milk)..."
              aria-label="Filter Admin tools"
              className="rf-input min-h-[34px] w-full rounded-full border border-white/15 bg-[#030610]/85 py-1 pr-7 pl-8 text-[11px] text-[#f8fafc] placeholder:text-[#94a3b8]"
            />
            {toolSearchQuery && (
              <button
                type="button"
                onClick={() => setToolSearchQuery('')}
                aria-label="Clear tool filter"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-[#94a3b8] hover:text-[#f8fafc]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Panel Body (min-h-0 + overscroll-contain guarantees zero clipping) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3.5 sm:p-5 space-y-4">
          {isSearchActive && (
            <div className="rf-gel-well flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#7dd3fc]/35 bg-[#7dd3fc]/10 px-3.5 py-2 text-xs text-[#bae6fd]">
              <span>
                Showing tools matching <strong className="text-[#f8fafc]">&ldquo;{toolSearchQuery}&rdquo;</strong> across all tabs
              </span>
              <button
                type="button"
                onClick={() => setToolSearchQuery('')}
                className="rf-gel-chip rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#f8fafc]"
              >
                Back to Tabs
              </button>
            </div>
          )}

          {/* ================= TAB 1: VISITORS & DEC 23 GATE ================= */}
          {showSection('visitors', 'visitor log search phone export json clear records') && (
            <div className="space-y-4">
              <section className="rf-spatial-card rounded-[24px] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      Live Visitor Log Viewer &amp; Search
                    </h3>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#94a3b8]">
                    Showing {filteredVisitors.length} of {visitorRecords.length}
                  </span>
                </div>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={visitorQuery}
                    onChange={(e) => setVisitorQuery(e.target.value)}
                    placeholder="Filter by visitor name, phone, persona, or color..."
                    className="rf-input min-h-[42px] w-full rounded-xl border border-white/15 bg-[#050814]/80 py-2 pr-9 pl-10 text-xs sm:text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                  />
                  {visitorQuery && (
                    <button
                      type="button"
                      onClick={() => setVisitorQuery('')}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-[#94a3b8] hover:text-[#f8fafc]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {filteredVisitors.length === 0 ? (
                  <div className="rf-gel-well rounded-2xl border-dashed border-white/15 px-4 py-6 text-center text-xs text-[#94a3b8]">
                    {visitorRecords.length === 0
                      ? 'No visitors saved in localStorage yet. Normal logins will appear here automatically.'
                      : 'No visitor entries match your filter.'}
                  </div>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {filteredVisitors.map((rec) => (
                      <div
                        key={rec.id}
                        className="rf-gel-well flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-white/40"
                            style={{ backgroundColor: rec.hatScarfColor || '#ff5a5f' }}
                            title={rec.hatScarfColor || '#ff5a5f'}
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#f8fafc] truncate">{rec.name}</p>
                            <p className="font-mono-num text-[11px] text-[#7dd3fc] truncate">
                              {rec.phone}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-[11px] font-medium text-[#fde68a]">
                            {rec.personaName}
                          </p>
                          <p className="font-mono-num text-[10px] text-[#94a3b8]">
                            {new Date(rec.enteredAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={onExportVisitors}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/15 px-4 py-1.5 text-xs font-semibold text-[#fde68a]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>Export Visitors JSON ({visitorRecords.length})</span>
                  </button>

                  {!confirmClearVisitors ? (
                    <button
                      type="button"
                      disabled={visitorRecords.length === 0}
                      onClick={() => setConfirmClearVisitors(true)}
                      className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#ff5a5f]/40 bg-[#ff5a5f]/12 px-4 py-1.5 text-xs font-semibold text-[#fecaca] disabled:opacity-45"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                      <span>Clear Visitor Log</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 rounded-full border border-[#ff5a5f]/50 bg-[#ff5a5f]/18 px-3 py-1">
                      <span className="text-[11px] font-medium text-[#fecaca]">
                        Delete {visitorRecords.length} entries?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearVisitors();
                          setConfirmClearVisitors(false);
                        }}
                        className="rounded-full bg-[#ff5a5f] px-3 py-1 text-[11px] font-bold text-white"
                      >
                        Confirm Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearVisitors(false)}
                        className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#e0f2fe]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {showSection(
            'visitors',
            'countdown december 23 lock gate unlock early force lock preview target date headline vip access code best 1975 admin',
          ) &&
            (() => {
              const cdParts = getCountdownParts(draftCountdown);
              const statusLabel =
                draftCountdown.mode === 'force_unlocked'
                  ? 'Unlocked Early (Open to All)'
                  : draftCountdown.mode === 'force_locked'
                    ? 'Force Locked (Test Preview)'
                    : cdParts.reached
                      ? 'Open (Dec 23+ Reached)'
                      : `Locked (${cdParts.days}d ${cdParts.hours}h ${cdParts.minutes}m left)`;
              return (
                <section className="rf-spatial-card rounded-[24px] border-[#ffd166]/30 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-[#ffd166]" aria-hidden="true" />
                      <h3 className="text-sm font-semibold text-[#f8fafc]">
                        December 23 Countdown &amp; VIP Pre-Login Gate
                      </h3>
                    </div>
                    <span className="rounded-full border border-[#67e8f9]/40 bg-[#67e8f9]/12 px-2.5 py-0.5 font-mono-num text-[10.5px] font-semibold text-[#bae6fd]">
                      {statusLabel}
                    </span>
                  </div>

                  <p className="text-xs text-[#cbd5e1]">
                    Regular visitors see the dark-glass December 23 Countdown &amp;{' '}
                    <strong>Pre Login for VIP Members</strong> card. VIP code (
                    <code className="font-mono-num text-[#67e8f9]">
                      {sanitizeVipAccessCode(draftCountdown.vipAccessCode)}
                    </code>
                    ) grants early entry (synced globally via GitHub Gist); Admin code (
                    <code className="font-mono-num text-[#fde68a]">{adminAccessCode}</code>) opens this console silently.
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: 'auto', label: 'Auto (Dec 23 00:00)' },
                        { id: 'force_locked', label: 'Force Lock (Test)' },
                        { id: 'force_unlocked', label: 'Unlock Early' },
                      ] as const
                    ).map((opt) => {
                      const active = draftCountdown.mode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => commitCountdown({ ...draftCountdown, mode: opt.id })}
                          aria-pressed={active}
                          className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold ${
                            active
                              ? 'border-[#ffd166]/65 bg-[#ffd166]/20 text-[#fde68a]'
                              : 'text-[#cbd5e1]'
                          }`}
                        >
                          {opt.id === 'force_unlocked' ? (
                            <Unlock className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
                          )}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        flushAllDrafts(false);
                        onPreviewCountdownScreen();
                      }}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/14 px-3.5 text-xs font-semibold text-[#bae6fd]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Preview Countdown Screen</span>
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitCountdown(draftCountdown);
                      if (onSaveAdminAccessCode) {
                        const cleanedAdmin = draftAdminCode.trim() || DEFAULT_ADMIN_ACCESS_CODE;
                        setDraftAdminCode(cleanedAdmin);
                        onSaveAdminAccessCode(cleanedAdmin);
                      }
                    }}
                    className="space-y-3 border-t border-white/10 pt-3"
                  >
                    {/* VIP Member Access Code & Admin Access Code Controls */}
                    <div className="rf-gel-well rounded-2xl border-[#67e8f9]/28 p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <KeyRound className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                          <span className="text-xs font-semibold text-[#f8fafc]">
                            Pre Login Access Codes (VIP &amp; Admin)
                          </span>
                        </div>
                        <span className="font-mono-num text-[10px] text-[#a7f3d0]">
                          VIP Syncs Globally · Admin Local Only
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor="admin-vip-access-code"
                            className="mb-1 block text-[11px] font-medium text-[#cbd5e1]"
                          >
                            VIP Member Access Code (Global Sync)
                          </label>
                          <input
                            id="admin-vip-access-code"
                            type="text"
                            maxLength={32}
                            autoComplete="off"
                            value={draftCountdown.vipAccessCode}
                            onChange={(e) =>
                              setDraftCountdown((p) => ({
                                ...p,
                                vipAccessCode: e.target.value,
                              }))
                            }
                            onBlur={() => commitCountdown(draftCountdown)}
                            placeholder={DEFAULT_VIP_ACCESS_CODE}
                            className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-[#67e8f9]/30 bg-[#040711]/90 px-3 py-1.5 text-xs text-[#67e8f9]"
                          />
                          <p className="mt-1 text-[10px] text-[#94a3b8]">
                            Default: <code className="text-[#bae6fd]">best</code> · Included when you Publish to GitHub Gist.
                          </p>
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <label
                              htmlFor="admin-secret-access-code"
                              className="text-[11px] font-medium text-[#cbd5e1]"
                            >
                              Admin Access Code (This Browser)
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowAdminCodeValue((p) => !p)}
                              className="text-[10px] font-semibold text-[#7dd3fc] hover:text-[#bae6fd]"
                            >
                              {showAdminCodeValue ? 'Hide' : 'Show'}
                            </button>
                          </div>
                          <input
                            id="admin-secret-access-code"
                            type={showAdminCodeValue ? 'text' : 'password'}
                            maxLength={32}
                            autoComplete="off"
                            value={draftAdminCode}
                            onChange={(e) => setDraftAdminCode(e.target.value)}
                            onBlur={() => {
                              if (onSaveAdminAccessCode) {
                                const cleaned = draftAdminCode.trim() || DEFAULT_ADMIN_ACCESS_CODE;
                                setDraftAdminCode(cleaned);
                                onSaveAdminAccessCode(cleaned);
                              }
                            }}
                            placeholder={DEFAULT_ADMIN_ACCESS_CODE}
                            className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-[#fbbf24]/30 bg-[#040711]/90 px-3 py-1.5 text-xs text-[#fde68a]"
                          />
                          <p className="mt-1 text-[10px] text-[#94a3b8]">
                            Default: <code className="text-[#fde68a]">1975</code> · Stored locally &amp; never published in public Gist.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                          Custom Target Date/Time (Blank = Dec 23 00:00)
                        </label>
                        <input
                          type="datetime-local"
                          value={draftCountdown.customTargetIso}
                          onChange={(e) => {
                            const next = { ...draftCountdown, customTargetIso: e.target.value };
                            setDraftCountdown(next);
                          }}
                          onBlur={() => commitCountdown(draftCountdown)}
                          className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#e0f2fe]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                          Countdown Headline
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={draftCountdown.headline}
                          onChange={(e) =>
                            setDraftCountdown((p) => ({ ...p, headline: e.target.value }))
                          }
                          onBlur={() => commitCountdown(draftCountdown)}
                          className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#f8fafc]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Countdown Subtitle
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={draftCountdown.subtext}
                        onChange={(e) =>
                          setDraftCountdown((p) => ({ ...p, subtext: e.target.value }))
                        }
                        onBlur={() => commitCountdown(draftCountdown)}
                        className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#cbd5e1]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="submit"
                        className="rf-cta-luminous inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-4 text-xs font-bold text-[#050814]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Gate &amp; Access Codes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftCountdown((p) => {
                            const updated = { ...p, vipAccessCode: DEFAULT_VIP_ACCESS_CODE };
                            onSaveCountdownConfig(updated);
                            return updated;
                          });
                          setDraftAdminCode(DEFAULT_ADMIN_ACCESS_CODE);
                          onResetAdminAccessCode?.();
                          flashSavedBanner('Codes Reset (best / 1975)');
                        }}
                        className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#bae6fd]"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                        <span>Reset Codes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftCountdown({ ...DEFAULT_COUNTDOWN_CONFIG });
                          onResetCountdownConfig();
                        }}
                        className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reset to Dec 23 Default</span>
                      </button>
                    </div>
                  </form>
                </section>
              );
            })()}

          {showSection(
            'visitors',
            'direct link 1 2 3 ad url home page container north pole postal board 3d signboard billboard banner image link toggle lifetime park unlock 3 step 5s require gate reset visitor demo state',
          ) &&
            (() => {
              const rawUrl = draftDirectLink.directLinkAdUrl.trim();
              const sanitizedUrl = sanitizeDirectLinkAdUrl(rawUrl);
              const urlInvalid = rawUrl.length > 0 && !sanitizedUrl;
              const rawUrl2 = (draftDirectLink.directLinkAdUrl2 ?? '').trim();
              const sanitizedUrl2 = sanitizeDirectLinkAdUrl(rawUrl2);
              const url2Invalid = rawUrl2.length > 0 && !sanitizedUrl2;
              const rawUrl3 = (draftDirectLink.directLinkAdUrl3 ?? '').trim();
              const sanitizedUrl3 = sanitizeDirectLinkAdUrl(rawUrl3);
              const url3Invalid = rawUrl3.length > 0 && !sanitizedUrl3;
              const hasAnyDirectLink = Boolean(sanitizedUrl || sanitizedUrl2 || sanitizedUrl3);
              const rawBanner = draftDirectLink.homeAdBannerHtml.trim();
              const sanitizedBanner = sanitizeHomeAdBannerHtml(rawBanner);
              const bannerInvalid = rawBanner.length > 0 && !sanitizedBanner;
              const rawBoardImg = draftDirectLink.postalBoardImageUrl.trim();
              const sanitizedBoardImg = sanitizePosterImage(rawBoardImg);
              const boardImgInvalid = rawBoardImg.length > 0 && !sanitizedBoardImg;
              const rawBoardUrl = draftDirectLink.postalBoardDirectLinkUrl.trim();
              const sanitizedBoardUrl = sanitizeDirectLinkAdUrl(rawBoardUrl);
              const boardUrlInvalid = rawBoardUrl.length > 0 && !sanitizedBoardUrl;
              const adsCount = directLinkProgress.lifetimeParkUnlocked
                ? 3
                : directLinkProgress.adsCompleted;
              return (
                <section className="rf-spatial-card rounded-[24px] border-[#67e8f9]/35 p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ExternalLink className="h-4 w-4 text-[#67e8f9]" aria-hidden="true" />
                      <h3 className="text-sm font-semibold text-[#f8fafc]">
                        3-Step Direct Link (Links 1–3), Home Ad &amp; North Pole Postal Board
                      </h3>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono-num text-[10.5px] font-semibold ${
                        draftDirectLink.requireUnlockForPark
                          ? 'border-[#fbbf24]/45 bg-[#fbbf24]/14 text-[#fde68a]'
                          : 'border-[#34d399]/45 bg-[#34d399]/14 text-[#a7f3d0]'
                      }`}
                    >
                      {draftDirectLink.requireUnlockForPark
                        ? `Gate ON · This Browser: ${directLinkProgress.lifetimeParkUnlocked ? 'Unlocked (3/3)' : `${adsCount}/3`}`
                        : 'Gate OFF · Open Access'}
                    </span>
                  </div>

                  <p className="text-xs text-[#cbd5e1] leading-relaxed">
                    Configure up to <strong>3 separate Direct Link URLs</strong> (<strong>Direct Link 1</strong>,{' '}
                    <strong>Direct Link 2</strong>, and <strong>Direct Link 3</strong> for the 3× 5s unlock steps — blanks fall back cleanly to Link 1), toggle the{' '}
                    <strong>Home Page Ad Container</strong> above the footer, and manage the{' '}
                    <strong>North Pole Postal Board</strong> (large 3D signboard behind the North Pole Postal Spot in the 3D Park). All settings sync globally via GitHub Gist.
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        commitDirectLink({
                          ...draftDirectLink,
                          requireUnlockForPark: !draftDirectLink.requireUnlockForPark,
                        })
                      }
                      aria-pressed={draftDirectLink.requireUnlockForPark}
                      className={`rf-control-btn inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 text-xs font-semibold ${
                        draftDirectLink.requireUnlockForPark
                          ? 'border-[#34d399]/60 bg-[#34d399]/18 text-[#a7f3d0]'
                          : 'border-white/15 bg-white/[0.04] text-[#cbd5e1]'
                      }`}
                    >
                      {draftDirectLink.requireUnlockForPark ? (
                        <Lock className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
                      )}
                      <span>
                        Require 3x 5s Direct Link Ads to Unlock Park:{' '}
                        {draftDirectLink.requireUnlockForPark ? 'ENABLED' : 'DISABLED'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        commitDirectLink({
                          ...draftDirectLink,
                          homeAdEnabled: !draftDirectLink.homeAdEnabled,
                        })
                      }
                      aria-pressed={draftDirectLink.homeAdEnabled}
                      className={`rf-control-btn inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 text-xs font-semibold ${
                        draftDirectLink.homeAdEnabled
                          ? 'border-[#7dd3fc]/60 bg-[#7dd3fc]/16 text-[#bae6fd]'
                          : 'border-white/15 bg-white/[0.04] text-[#cbd5e1]'
                      }`}
                    >
                      <Globe
                        className={`h-3.5 w-3.5 ${
                          draftDirectLink.homeAdEnabled ? 'text-[#7dd3fc]' : 'text-[#94a3b8]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        Home Page Ad Container: {draftDirectLink.homeAdEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        commitDirectLink({
                          ...draftDirectLink,
                          postalBoardEnabled: !draftDirectLink.postalBoardEnabled,
                        })
                      }
                      aria-pressed={draftDirectLink.postalBoardEnabled}
                      className={`rf-control-btn inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 text-xs font-semibold ${
                        draftDirectLink.postalBoardEnabled
                          ? 'border-[#34d399]/60 bg-[#34d399]/16 text-[#a7f3d0]'
                          : 'border-white/15 bg-white/[0.04] text-[#cbd5e1]'
                      }`}
                    >
                      <Sparkles
                        className={`h-3.5 w-3.5 ${
                          draftDirectLink.postalBoardEnabled ? 'text-[#34d399]' : 'text-[#94a3b8]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        North Pole Postal Board: {draftDirectLink.postalBoardEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitDirectLink(draftDirectLink);
                    }}
                    className="space-y-3 border-t border-white/10 pt-3"
                  >
                    <div className="grid grid-cols-1 gap-2.5">
                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="admin-direct-link-url"
                            className="text-[11px] font-medium text-[#cbd5e1]"
                          >
                            Direct Link 1 URL (Step 1/3 &amp; Home Ad Default)
                          </label>
                          <span
                            className={`font-mono-num text-[10.5px] ${
                              urlInvalid
                                ? 'text-[#fecaca]'
                                : sanitizedUrl
                                  ? 'text-[#a7f3d0]'
                                  : 'text-[#fde68a]'
                            }`}
                          >
                            {urlInvalid
                              ? 'Must start with https:// or http://'
                              : sanitizedUrl
                                ? 'Valid URL · Ready'
                                : 'Not set yet'}
                          </span>
                        </div>
                        <input
                          id="admin-direct-link-url"
                          type="url"
                          maxLength={1024}
                          value={draftDirectLink.directLinkAdUrl}
                          onChange={(e) =>
                            setDraftDirectLink((p) => ({
                              ...p,
                              directLinkAdUrl: e.target.value,
                            }))
                          }
                          onBlur={() => commitDirectLink(draftDirectLink)}
                          placeholder="https://example.com/direct-link-1"
                          className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-1.5 text-xs text-[#e0f2fe]"
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="admin-direct-link-url-2"
                            className="text-[11px] font-medium text-[#cbd5e1]"
                          >
                            Direct Link 2 URL (Step 2/3 — falls back to Link 1 if blank)
                          </label>
                          <span
                            className={`font-mono-num text-[10.5px] ${
                              url2Invalid
                                ? 'text-[#fecaca]'
                                : sanitizedUrl2
                                  ? 'text-[#a7f3d0]'
                                  : 'text-[#94a3b8]'
                            }`}
                          >
                            {url2Invalid
                              ? 'Must start with https:// or http://'
                              : sanitizedUrl2
                                ? 'Valid URL · Ready'
                                : 'Optional fallback to Link 1'}
                          </span>
                        </div>
                        <input
                          id="admin-direct-link-url-2"
                          type="url"
                          maxLength={1024}
                          value={draftDirectLink.directLinkAdUrl2 ?? ''}
                          onChange={(e) =>
                            setDraftDirectLink((p) => ({
                              ...p,
                              directLinkAdUrl2: e.target.value,
                            }))
                          }
                          onBlur={() => commitDirectLink(draftDirectLink)}
                          placeholder="https://example.com/direct-link-2"
                          className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-1.5 text-xs text-[#e0f2fe]"
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="admin-direct-link-url-3"
                            className="text-[11px] font-medium text-[#cbd5e1]"
                          >
                            Direct Link 3 URL (Step 3/3 — falls back to Link 1 if blank)
                          </label>
                          <span
                            className={`font-mono-num text-[10.5px] ${
                              url3Invalid
                                ? 'text-[#fecaca]'
                                : sanitizedUrl3
                                  ? 'text-[#a7f3d0]'
                                  : 'text-[#94a3b8]'
                            }`}
                          >
                            {url3Invalid
                              ? 'Must start with https:// or http://'
                              : sanitizedUrl3
                                ? 'Valid URL · Ready'
                                : 'Optional fallback to Link 1'}
                          </span>
                        </div>
                        <input
                          id="admin-direct-link-url-3"
                          type="url"
                          maxLength={1024}
                          value={draftDirectLink.directLinkAdUrl3 ?? ''}
                          onChange={(e) =>
                            setDraftDirectLink((p) => ({
                              ...p,
                              directLinkAdUrl3: e.target.value,
                            }))
                          }
                          onBlur={() => commitDirectLink(draftDirectLink)}
                          placeholder="https://example.com/direct-link-3"
                          className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-1.5 text-xs text-[#e0f2fe]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="admin-home-ad-banner-html"
                          className="text-[11px] font-medium text-[#cbd5e1]"
                        >
                          Optional Home Page Banner / Ad Script Code (Sandboxed Frame)
                        </label>
                        <span
                          className={`font-mono-num text-[10.5px] ${
                            bannerInvalid
                              ? 'text-[#fecaca]'
                              : sanitizedBanner
                                ? 'text-[#a7f3d0]'
                                : 'text-[#94a3b8]'
                          }`}
                        >
                          {bannerInvalid
                            ? 'Blocked: javascript: URLs not allowed'
                            : sanitizedBanner
                              ? `${sanitizedBanner.length} chars · Sandboxed`
                              : 'Empty (clean Gel Glass fallback)'}
                        </span>
                      </div>
                      <textarea
                        id="admin-home-ad-banner-html"
                        rows={3}
                        maxLength={4096}
                        value={draftDirectLink.homeAdBannerHtml}
                        onChange={(e) =>
                          setDraftDirectLink((p) => ({
                            ...p,
                            homeAdBannerHtml: e.target.value,
                          }))
                        }
                        onBlur={() => commitDirectLink(draftDirectLink)}
                        placeholder='<script src="https://..."></script> or <a href="https://..." target="_blank"><img src="https://..." alt="Ad" /></a>'
                        className="rf-input font-mono-num w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-2 text-[11px] leading-relaxed text-[#e0f2fe]"
                      />
                    </div>

                    {/* North Pole Postal Board (3D Signboard Behind Postal Spot) */}
                    <div className="rf-gel-well rounded-[18px] border border-white/10 p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11.5px] font-semibold text-[#e0f2fe]">
                          North Pole Postal Board (3D Signboard Behind Postal Spot)
                        </span>
                        {sanitizedUrl && !sanitizedBoardUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              commitDirectLink({
                                ...draftDirectLink,
                                postalBoardDirectLinkUrl: sanitizedUrl,
                              })
                            }
                            className="text-[10.5px] font-semibold text-[#7dd3fc] hover:underline"
                          >
                            Copy Main Direct Link URL
                          </button>
                        )}
                      </div>

                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="admin-postal-board-image"
                            className="text-[11px] font-medium text-[#cbd5e1]"
                          >
                            3D Board Ad Banner / Poster Image URL
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              ref={postalBoardFileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={(e) => void handleUploadPostalBoardImage(e)}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => postalBoardFileInputRef.current?.click()}
                              className="rf-control-btn inline-flex min-h-[28px] items-center gap-1 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/14 px-2.5 text-[10.5px] font-semibold text-[#bae6fd]"
                            >
                              <Upload className="h-3 w-3" aria-hidden="true" />
                              <span>Upload Banner</span>
                            </button>
                            <span
                              className={`font-mono-num text-[10.5px] ${
                                boardImgInvalid
                                  ? 'text-[#fecaca]'
                                  : sanitizedBoardImg
                                    ? 'text-[#a7f3d0]'
                                    : 'text-[#94a3b8]'
                              }`}
                            >
                              {boardImgInvalid
                                ? 'Invalid image URL'
                                : sanitizedBoardImg
                                  ? 'Custom banner ready'
                                  : 'Seasonal fallback graphic'}
                            </span>
                          </div>
                        </div>
                        <input
                          id="admin-postal-board-image"
                          type="text"
                          maxLength={480_000}
                          value={draftDirectLink.postalBoardImageUrl}
                          onChange={(e) => {
                            setPostalBoardUploadNotice(null);
                            setDraftDirectLink((p) => ({
                              ...p,
                              postalBoardImageUrl: e.target.value,
                            }));
                          }}
                          onBlur={() => {
                            const rawVal = draftDirectLink.postalBoardImageUrl.trim();
                            const cleaned = sanitizePosterImage(rawVal);
                            if (rawVal && !cleaned) {
                              setPostalBoardUploadNotice({
                                ok: false,
                                msg: 'Invalid image URL or size limit exceeded. Use ./banner.jpg, https://..., or Upload Banner.',
                              });
                            }
                            commitDirectLink({
                              ...draftDirectLink,
                              postalBoardImageUrl: cleaned,
                            });
                          }}
                          placeholder="./postal-banner.jpg or https://example.com/banner.jpg"
                          className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-1.5 text-xs text-[#e0f2fe]"
                        />
                        {postalBoardUploadNotice && (
                          <p
                            className={`mt-1 text-[10.5px] font-medium ${
                              postalBoardUploadNotice.ok ? 'text-[#a7f3d0]' : 'text-[#fecaca]'
                            }`}
                          >
                            {postalBoardUploadNotice.msg}
                          </p>
                        )}
                        {sanitizedBoardImg && (
                          <div className="mt-2 flex items-center gap-3 rounded-xl border border-white/10 bg-[#050814]/70 p-2">
                            <img
                              src={sanitizedBoardImg}
                              alt="North Pole Postal Board Banner Preview"
                              className="h-12 w-22 rounded-lg object-cover border border-white/15"
                            />
                            <div className="min-w-0 flex-1 text-[10.5px] text-[#cbd5e1]">
                              <p className="font-semibold text-[#e0f2fe]">3D Board Preview (16:9)</p>
                              <p className="truncate text-[#94a3b8]">
                                Displayed on the large signboard behind the North Pole Postal Spot
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="admin-postal-board-url"
                            className="text-[11px] font-medium text-[#cbd5e1]"
                          >
                            3D Postal Board Direct Link URL (Click / Tap Board to Open)
                          </label>
                          <span
                            className={`font-mono-num text-[10.5px] ${
                              boardUrlInvalid
                                ? 'text-[#fecaca]'
                                : sanitizedBoardUrl
                                  ? 'text-[#a7f3d0]'
                                  : 'text-[#94a3b8]'
                            }`}
                          >
                            {boardUrlInvalid
                              ? 'Must start with https:// or http://'
                              : sanitizedBoardUrl
                                ? 'Valid URL · Interactive'
                                : 'Optional / Display-Only'}
                          </span>
                        </div>
                        <input
                          id="admin-postal-board-url"
                          type="url"
                          maxLength={1024}
                          value={draftDirectLink.postalBoardDirectLinkUrl}
                          onChange={(e) =>
                            setDraftDirectLink((p) => ({
                              ...p,
                              postalBoardDirectLinkUrl: e.target.value,
                            }))
                          }
                          onBlur={() => commitDirectLink(draftDirectLink)}
                          placeholder="https://example.com/sponsor-link"
                          className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-1.5 text-xs text-[#e0f2fe]"
                        />
                      </div>
                    </div>

                    {draftDirectLink.requireUnlockForPark && !hasAnyDirectLink && (
                      <p className="flex items-center gap-1.5 text-[11px] text-[#fde68a]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Gate is enabled, but no Direct Link URL is set yet. Enter a valid https:// URL above and click Publish to All Visitors.
                        </span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="submit"
                        className="rf-cta-luminous inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7dd3fc] to-[#34d399] px-4 text-xs font-bold text-[#050814]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Ad &amp; Direct Link Settings</span>
                      </button>

                      {(draftDirectLink.directLinkAdUrl ||
                        draftDirectLink.directLinkAdUrl2 ||
                        draftDirectLink.directLinkAdUrl3) && (
                        <button
                          type="button"
                          onClick={() =>
                            commitDirectLink({
                              ...draftDirectLink,
                              directLinkAdUrl: '',
                              directLinkAdUrl2: '',
                              directLinkAdUrl3: '',
                            })
                          }
                          className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                          <span>Clear Direct Links (1–3)</span>
                        </button>
                      )}

                      {draftDirectLink.homeAdBannerHtml && (
                        <button
                          type="button"
                          onClick={() =>
                            commitDirectLink({ ...draftDirectLink, homeAdBannerHtml: '' })
                          }
                          className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                          <span>Clear Home Banner</span>
                        </button>
                      )}

                      {(draftDirectLink.postalBoardImageUrl ||
                        draftDirectLink.postalBoardDirectLinkUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPostalBoardUploadNotice(null);
                            commitDirectLink({
                              ...draftDirectLink,
                              postalBoardImageUrl: '',
                              postalBoardDirectLinkUrl: '',
                            });
                          }}
                          className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                          <span>Clear Postal Board</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onResetAllVisitorDemoState();
                          flashSavedBanner('Visitor Demo State Reset (Gist Safe)');
                        }}
                        className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/12 px-3.5 text-xs font-semibold text-[#fde68a]"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                        <span>Reset All Visitor Demo State</span>
                      </button>
                    </div>
                  </form>
                </section>
              );
            })()}

          {/* ================= TAB 2: CINEMA & 3-MOVIE TICKET STUDIO ================= */}
          {showSection(
            'cinema',
            'movie ticket card studio live preview serial prefix regenerate venue title showtime seat badge edition special note poster image 3 movies',
          ) && (
            <section className="rf-spatial-card rounded-[24px] border-[#fbbf24]/30 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    3-Movie Ticket Card Studio &amp; Live Card Preview
                  </h3>
                </div>
                <span
                  className={`font-mono-num text-[11px] ${
                    movieTicket?.status === 'used' ? 'text-[#fecdd3]' : 'text-[#a7f3d0]'
                  }`}
                >
                  {movieTicket
                    ? movieTicket.status === 'used'
                      ? `Used: #${movieTicket.serialCode}`
                      : `Unused: #${movieTicket.serialCode}`
                    : 'No Ticket Issued Yet'}
                </span>
              </div>

              {/* 3-Movie Slot Selector + Reorder / Clear / Active Screening Controls */}
              <div className="rf-gel-well rounded-[22px] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#fde68a]">
                    Select Movie Slot to Customize (1–3)
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={editingMovieIndex === 0}
                      onClick={() => handleReorderMovieSlot(-1)}
                      title="Move slot left"
                      className="rf-control-btn inline-flex min-h-[30px] items-center rounded-full px-2.5 text-[10.5px] font-semibold text-[#cbd5e1] disabled:opacity-35"
                    >
                      &larr; Move Left
                    </button>
                    <button
                      type="button"
                      disabled={editingMovieIndex === 2}
                      onClick={() => handleReorderMovieSlot(1)}
                      title="Move slot right"
                      className="rf-control-btn inline-flex min-h-[30px] items-center rounded-full px-2.5 text-[10.5px] font-semibold text-[#cbd5e1] disabled:opacity-35"
                    >
                      Move Right &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={handleClearMovieSlot}
                      title="Reset this slot to an empty standby slot"
                      className="rf-control-btn inline-flex min-h-[30px] items-center gap-1 rounded-full border-[#ff5a5f]/35 bg-[#ff5a5f]/10 px-2.5 text-[10.5px] font-semibold text-[#fecaca]"
                    >
                      <Trash2 className="h-3 w-3 text-[#ff5a5f]" aria-hidden="true" />
                      <span>Clear Slot</span>
                    </button>
                    {draftCinema.activeMovieIndex === editingMovieIndex ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#34d399]/55 bg-[#34d399]/18 px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-[#a7f3d0]">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectActiveMovieInAdmin(editingMovieIndex)}
                        className="rf-control-btn inline-flex min-h-[30px] items-center gap-1.5 rounded-full border-[#fbbf24]/60 bg-[#fbbf24]/18 px-3 text-[11px] font-bold text-[#fde68a]"
                      >
                        <Sparkles className="h-3 w-3 text-[#fbbf24]" aria-hidden="true" />
                        <span>Set Featured</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {([0, 1, 2] as const).map((idx) => {
                    const slot = draftCinema.movies?.[idx] || DEFAULT_CINEMA_MOVIES[idx];
                    const isEditing = editingMovieIndex === idx;
                    const isFeatured = draftCinema.activeMovieIndex === idx;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          setEditingMovieIndex(idx);
                          setPosterUploadNotice(null);
                        }}
                        aria-pressed={isEditing}
                        className={`rf-gel-chip flex items-center gap-2.5 rounded-2xl p-2 text-left ${
                          isEditing
                            ? 'border-[#7dd3fc]/70 bg-[#7dd3fc]/18 shadow-[0_4px_16px_rgba(125,211,252,0.18)]'
                            : 'hover:border-white/25'
                        }`}
                      >
                        <div className="relative h-10 w-8 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#040711] flex items-center justify-center">
                          {slot.posterImage ? (
                            <img
                              src={slot.posterImage}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Film className="h-3.5 w-3.5 text-[#fbbf24]/75" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-num text-[10px] font-bold text-[#7dd3fc]">
                              Movie {idx + 1}
                            </span>
                            {isFeatured && (
                              <span className="rounded-full bg-[#34d399]/22 px-1.5 py-0.5 font-mono-num text-[8.5px] font-bold text-[#a7f3d0]">
                                ACTIVE
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs font-semibold text-[#f8fafc]">
                            {slot.movieTitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left: Ticket Fields */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitCinema(draftCinemaRef.current);
                  }}
                  className="lg:col-span-7 min-w-0 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="min-w-0">
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Cinema / Venue Name (All Movies)
                      </label>
                      <input
                        type="text"
                        maxLength={64}
                        value={draftCinema.venueName}
                        onChange={(e) =>
                          updateDraftCinema((p) => ({ ...p, venueName: e.target.value }))
                        }
                        onBlur={() => commitCinema(draftCinemaRef.current)}
                        className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#f8fafc]"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Movie {editingMovieIndex + 1} Title
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={editingSlot.movieTitle}
                        onChange={(e) => updateDraftSlot({ movieTitle: e.target.value })}
                        onBlur={() => commitCinema(draftCinemaRef.current)}
                        className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#f8fafc]"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Showtime &amp; Date (Movie {editingMovieIndex + 1})
                      </label>
                      <input
                        type="text"
                        maxLength={48}
                        value={editingSlot.showtimeDate}
                        onChange={(e) => updateDraftSlot({ showtimeDate: e.target.value })}
                        onBlur={() => commitCinema(draftCinemaRef.current)}
                        className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#f8fafc]"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Hall / Seat Label (Movie {editingMovieIndex + 1})
                      </label>
                      <input
                        type="text"
                        maxLength={48}
                        value={editingSlot.hallSeatLabel}
                        onChange={(e) => updateDraftSlot({ hallSeatLabel: e.target.value })}
                        onBlur={() => commitCinema(draftCinemaRef.current)}
                        className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#f8fafc]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Edition Badge
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={editingSlot.editionBadge}
                        onChange={(e) => updateDraftSlot({ editionBadge: e.target.value })}
                        onBlur={() => commitCinema(draftCinemaRef.current)}
                        className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#bae6fd]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Duration / Runtime
                      </label>
                      <input
                        type="text"
                        maxLength={28}
                        value={editingSlot.durationLabel || ''}
                        onChange={(e) => updateDraftSlot({ durationLabel: e.target.value })}
                        onBlur={() => commitCinema(draftCinemaRef.current)}
                        placeholder="15m · Feature"
                        className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#e2e8f0]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Serial Prefix
                      </label>
                      <input
                        type="text"
                        maxLength={14}
                        value={draftCinema.ticketSerialPrefix}
                        onChange={(e) =>
                          updateDraftCinema((p) => ({
                            ...p,
                            ticketSerialPrefix: e.target.value.toUpperCase(),
                          }))
                        }
                        onBlur={() => commitCinema(draftCinemaRef.current)}
                        placeholder="XMAS-2027"
                        className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs uppercase text-[#fde68a]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Ticket Coin Cost
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={draftCinema.ticketCoinCost}
                        onChange={(e) =>
                          updateDraftCinema((p) => ({
                            ...p,
                            ticketCoinCost: Math.max(1, Math.min(999, Number(e.target.value) || 5)),
                          }))
                        }
                        onBlur={() => commitCinema(draftCinemaRef.current)}
                        className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#fde68a]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                      Special Note / Description (Movie {editingMovieIndex + 1})
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={editingSlot.specialNote}
                      onChange={(e) => updateDraftSlot({ specialNote: e.target.value })}
                      onBlur={() => commitCinema(draftCinemaRef.current)}
                      className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#f8fafc]"
                    />
                  </div>

                  {/* Custom Movie / Ticket Image Controls */}
                  <div className="rf-gel-well rounded-2xl p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#fde68a]">
                        <ImageIcon className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                        <span>Movie {editingMovieIndex + 1} &amp; Ticket Custom Artwork</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={posterFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleUploadPosterImage(e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => posterFileInputRef.current?.click()}
                          className="rf-control-btn inline-flex min-h-[30px] items-center gap-1 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/14 px-2.5 text-[11px] font-semibold text-[#bae6fd]"
                        >
                          <Upload className="h-3 w-3" aria-hidden="true" />
                          <span>Upload Image</span>
                        </button>
                        {editingSlot.posterImage && (
                          <button
                            type="button"
                            onClick={() => {
                              updateDraftSlot({ posterImage: '' }, true);
                              setPosterUploadNotice({
                                ok: true,
                                msg: `Cleared custom image on Movie ${editingMovieIndex + 1}.`,
                              });
                            }}
                            className="rf-control-btn inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-[11px] text-[#fecaca]"
                          >
                            <Trash2 className="h-3 w-3 text-[#ff5a5f]" aria-hidden="true" />
                            <span>Clear</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      maxLength={480_000}
                      value={editingSlot.posterImage}
                      onChange={(e) => {
                        setPosterUploadNotice(null);
                        updateDraftSlot({ posterImage: e.target.value });
                      }}
                      onBlur={() => {
                        const rawVal = (
                          draftCinemaRef.current.movies[editingMovieIndex]?.posterImage || ''
                        ).trim();
                        const cleaned = sanitizePosterImage(rawVal);
                        if (rawVal && !cleaned) {
                          setPosterUploadNotice({
                            ok: false,
                            msg: 'Invalid artwork URL or image exceeds storage limit. Use ./poster.jpg, https://..., or Upload Image.',
                          });
                        }
                        updateDraftSlot({ posterImage: cleaned }, true);
                      }}
                      placeholder="./poster-1.jpg or https://... or upload image file"
                      className="rf-input font-mono-num min-h-[36px] w-full rounded-xl border border-white/15 bg-[#040711] px-3 py-1.5 text-[11px] text-[#e0f2fe]"
                    />
                    {posterUploadNotice && (
                      <p
                        className={`text-[10.5px] font-medium ${
                          posterUploadNotice.ok ? 'text-[#a7f3d0]' : 'text-[#fecaca]'
                        }`}
                      >
                        {posterUploadNotice.msg}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      className="rf-cta-luminous inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-4 text-xs font-bold text-[#050814]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Ticket Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cleanPrefix = sanitizeSerialPrefix(
                          draftCinemaRef.current.ticketSerialPrefix,
                        );
                        commitCinema({
                          ...draftCinemaRef.current,
                          ticketSerialPrefix: cleanPrefix,
                        });
                        onRegenerateTicketSerial(cleanPrefix);
                      }}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/14 px-3.5 text-xs font-semibold text-[#bae6fd]"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Regenerate Serial</span>
                    </button>
                    <button
                      type="button"
                      onClick={onGrantFreeTicket}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#34d399]/50 bg-[#34d399]/16 px-3.5 text-xs font-semibold text-[#a7f3d0]"
                    >
                      <Ticket className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                      <span>
                        {movieTicket?.status === 'used' ? 'Grant Fresh Ticket' : 'Grant Ticket'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={onRevokeTicket}
                      disabled={!movieTicket}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#fecaca] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                      <span>Revoke</span>
                    </button>
                  </div>
                </form>

                {/* Right: Real-time Live LuxuryMovieTicketCard Preview */}
                <div className="rf-gel-well lg:col-span-5 min-w-0 space-y-2 rounded-[22px] p-3">
                  <div className="flex items-center justify-between text-[10.5px] px-1">
                    <span className="font-mono-num uppercase tracking-wider text-[#fde68a]">
                      Live Preview · Movie {editingMovieIndex + 1}
                    </span>
                    <span className="font-mono-num text-[#94a3b8]">Keystroke-Live</span>
                  </div>
                  <LuxuryMovieTicketCard
                    config={{
                      ...draftCinema,
                      ticketSerialPrefix: sanitizeSerialPrefix(draftCinema.ticketSerialPrefix),
                    }}
                    slotOverride={editingSlot}
                    ticket={movieTicket}
                    fallbackHolderName={visitorName || 'Chamidu'}
                    compact
                  />
                </div>
              </div>
            </section>
          )}

          {showSection(
            'cinema',
            '3d movie theater smart hybrid video mp4 youtube cloudflare r2 mini loading screen crowd level ambience hall lights preview',
          ) && (
            <section className="rf-spatial-card rounded-[24px] border-[#7dd3fc]/30 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Film className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    Movie {editingMovieIndex + 1} Video Source &amp; 3D Hall Ambience
                  </h3>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono-num text-[10.5px] font-semibold ${
                    resolvedDraftVideo.kind === 'invalid'
                      ? 'bg-[#ff5a5f]/20 text-[#fecaca]'
                      : resolvedDraftVideo.kind === 'empty'
                        ? 'bg-[#fbbf24]/15 text-[#fde68a]'
                        : 'bg-[#34d399]/18 text-[#a7f3d0]'
                  }`}
                >
                  Mode: {resolvedDraftVideo.label}
                </span>
              </div>

              {/* 1-Click Video Presets (Applies ONLY to currently selected Movie 1/2/3 slot) */}
              <div className="rf-gel-well rounded-2xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#fde68a]">
                    1-Click Video Presets (Movie {editingMovieIndex + 1})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const withSelectedActive = withActiveCinemaMovie(
                        draftCinemaRef.current,
                        editingMovieIndex,
                      );
                      commitCinema(withSelectedActive);
                      onOpenTheaterPreview();
                    }}
                    className="rf-control-btn inline-flex min-h-[32px] items-center gap-1.5 rounded-full border-[#7dd3fc]/60 bg-[#7dd3fc]/18 px-3 text-[11px] font-semibold text-[#bae6fd]"
                  >
                    <Play className="h-3 w-3 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Watch Movie {editingMovieIndex + 1} in 3D</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateDraftSlot(
                        {
                          videoSource: './cinema.mp4',
                          editionBadge: 'LOCAL ./ PREMIERE',
                          specialNote: 'Local ./cinema.mp4 screening · Sub-path safe',
                        },
                        true,
                      )
                    }
                    className="rf-control-btn rounded-full border-[#34d399]/40 bg-[#34d399]/12 px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#a7f3d0]"
                  >
                    Local ./cinema.mp4
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateDraftSlot(
                        {
                          videoSource: 'https://pub-christmaspark.r2.dev/starlight-2027.mp4',
                          editionBadge: 'R2 HTTPS STREAM',
                          specialNote:
                            'Cloudflare R2 template — swap bucket URL with your .mp4 file',
                        },
                        true,
                      )
                    }
                    className="rf-control-btn rounded-full border-[#7dd3fc]/40 bg-[#7dd3fc]/12 px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#bae6fd]"
                  >
                    Cloudflare R2 (.mp4)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateDraftSlot(
                        {
                          videoSource: 'https://youtu.be/aqz-KE-bpKQ',
                          editionBadge: 'YOUTUBE PREMIERE',
                          specialNote:
                            'YouTube Screening · ./song.mp3 pauses automatically during play',
                        },
                        true,
                      )
                    }
                    className="rf-control-btn rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/12 px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#fde68a]"
                  >
                    YouTube URL
                  </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateDraftSlot(
                          {
                            videoSource: 'https://drive.google.com/file/d/YOUR_DRIVE_FILE_ID/view',
                            editionBadge: 'GDRIVE STREAM',
                            specialNote:
                              'Google Drive /preview embed — paste your Drive share link above',
                          },
                          true,
                        )
                      }
                      className="rf-control-btn rounded-full border-[#a78bfa]/45 bg-[#a78bfa]/14 px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#ddd6fe]"
                    >
                      Google Drive
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateDraftSlot(
                          {
                            videoSource: '',
                            editionBadge: DEFAULT_CINEMA_MOVIES[editingMovieIndex].editionBadge,
                            specialNote: DEFAULT_CINEMA_MOVIES[editingMovieIndex].specialNote,
                          },
                          true,
                        )
                      }
                      className="rf-control-btn rounded-full px-3 py-1.5 font-mono-num text-[11px] font-medium text-[#cbd5e1]"
                    >
                      Standby Card (Empty)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                    Video Source URL / Relative Path (Movie {editingMovieIndex + 1})
                  </label>
                  <input
                    type="text"
                    maxLength={512}
                    value={editingSlot.videoSource}
                    onChange={(e) => updateDraftSlot({ videoSource: e.target.value })}
                    onBlur={() => commitCinema(draftCinemaRef.current)}
                    placeholder="./cinema.mp4, https://.../movie.mp4, https://youtu.be/..., or Google Drive link"
                    className="rf-input font-mono-num min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#e0f2fe]"
                  />
                  <p className="mt-1 text-[10.5px] text-[#94a3b8]">
                    Supports relative paths (<code className="text-[#fde68a]">./movie.mp4</code>), HTTPS MP4/WebM streams (R2 / pomf.lain.la), YouTube, and Google Drive links.
                    {resolvedDraftVideo.reason ? ` — ${resolvedDraftVideo.reason}` : ''}
                  </p>
                </div>

                {/* Mini Loading Screen + Duration Slider */}
                <div className="rf-gel-well grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl p-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#f8fafc]">
                        Seat Mini Loading Sequence
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraftCinema(
                            (p) => ({
                              ...p,
                              miniLoadingEnabled: !p.miniLoadingEnabled,
                            }),
                            true,
                          )
                        }
                        aria-pressed={draftCinema.miniLoadingEnabled}
                        className={`rounded-full border px-3 py-0.5 font-mono-num text-[10.5px] font-semibold ${
                          draftCinema.miniLoadingEnabled
                            ? 'border-[#34d399]/60 bg-[#34d399]/18 text-[#a7f3d0]'
                            : 'border-white/15 bg-white/[0.04] text-[#94a3b8]'
                        }`}
                      >
                        {draftCinema.miniLoadingEnabled ? 'Enabled' : 'Instant Start'}
                      </button>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[#94a3b8]">
                        <span>Dimming Curtain Duration</span>
                        <span className="font-mono-num text-[#fde68a]">
                          {draftCinema.miniLoadingDurationSec.toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={5.0}
                        step={0.1}
                        disabled={!draftCinema.miniLoadingEnabled}
                        value={draftCinema.miniLoadingDurationSec}
                        onChange={(e) =>
                          updateDraftCinema((p) => ({
                            ...p,
                            miniLoadingDurationSec: Number(e.target.value),
                          }))
                        }
                        onMouseUp={() => commitCinema(draftCinemaRef.current)}
                        onTouchEnd={() => commitCinema(draftCinemaRef.current)}
                        className="rf-slider w-full disabled:opacity-45"
                        style={
                          {
                            '--vol-fill': `${((draftCinema.miniLoadingDurationSec - 0.5) / 4.5) * 100}%`,
                          } as React.CSSProperties
                        }
                      />
                    </div>
                  </div>

                  {/* Theater Crowd Level & Hall Lighting Ambience */}
                  <div className="space-y-2.5">
                    <div>
                      <span className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                        Theater Audience Crowd Level
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'full', label: 'Full Crowd' },
                            { id: 'cozy', label: 'Cozy' },
                            { id: 'private', label: 'Private VIP' },
                          ] as { id: TheaterCrowdLevel; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateDraftCinema(
                                (p) => ({ ...p, theaterCrowdLevel: opt.id }),
                                true,
                              )
                            }
                            aria-pressed={draftCinema.theaterCrowdLevel === opt.id}
                            className={`rf-gel-chip rounded-full py-1 text-[11px] font-medium ${
                              draftCinema.theaterCrowdLevel === opt.id
                                ? 'border-[#7dd3fc]/65 bg-[#7dd3fc]/20 text-[#e0f2fe]'
                                : 'text-[#cbd5e1]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                        Hall Lighting Ambience
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'classic', label: 'Classic Gold' },
                            { id: 'candlelight', label: 'Candlelight' },
                            { id: 'starlight', label: 'Starlight' },
                          ] as { id: TheaterHallAmbience; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateDraftCinema(
                                (p) => ({ ...p, theaterHallAmbience: opt.id }),
                                true,
                              )
                            }
                          aria-pressed={draftCinema.theaterHallAmbience === opt.id}
                          className={`rf-gel-chip rounded-full py-1 text-[11px] font-medium ${
                            draftCinema.theaterHallAmbience === opt.id
                              ? 'border-[#fbbf24]/65 bg-[#fbbf24]/20 text-[#fde68a]'
                              : 'text-[#cbd5e1]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => commitCinema(draftCinemaRef.current)}
                  className="rf-cta-luminous inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-4 text-xs font-bold text-[#050814]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Cinema Locally</span>
                </button>
                <button
                  type="button"
                  disabled={globalSyncBusy !== 'idle'}
                  onClick={() => void handlePublishGlobalConfig()}
                  className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#7dd3fc]/55 bg-[#7dd3fc]/16 px-4 text-xs font-semibold text-[#e0f2fe] disabled:opacity-50"
                >
                  <Globe
                    className={`h-3.5 w-3.5 text-[#7dd3fc] ${
                      globalSyncBusy === 'publishing' ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {globalSyncBusy === 'publishing' ? 'Publishing...' : 'Publish to All Visitors'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fresh = createDefaultCinemaConfig();
                    setDraftCinema(fresh);
                    draftCinemaRef.current = fresh;
                    setEditingMovieIndex(0);
                    setPosterUploadNotice(null);
                    onResetCinemaConfig();
                  }}
                  className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Theater Defaults</span>
                </button>
              </div>
              {globalSyncFeedback && (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    globalSyncFeedback.ok
                      ? 'border-[#34d399]/45 bg-[#34d399]/12 text-[#a7f3d0]'
                      : 'border-[#ff5a5f]/45 bg-[#ff5a5f]/12 text-[#fecaca]'
                  }`}
                >
                  {globalSyncFeedback.msg}
                </div>
              )}
            </section>
          )}

          {/* ================= TAB 3: ECONOMY, COINS & QUEST TELEPORTER ================= */}
          {showSection(
            'economy',
            'coins golden economy exact balance add clear shower lucky chest multiplier 1x 2x 3x 5x ticket',
          ) && (
            <section className="rf-spatial-card rounded-[24px] border-[#fde047]/30 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4 text-[#fde047]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    Golden Coins, Lucky Chest &amp; Drop Rate Multiplier
                  </h3>
                </div>
                <span className="font-mono-num text-xs font-bold text-[#fde68a]">
                  Balance: {coinsBalance} Coins
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <form
                  onSubmit={handleApplyExactCoins}
                  className="rf-gel-well flex flex-wrap items-center gap-2 rounded-2xl p-3"
                >
                  <label className="text-[11px] font-medium text-[#cbd5e1] w-full">
                    Set Exact Coin Balance
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999999}
                    value={exactCoinInput}
                    onChange={(e) => setExactCoinInput(e.target.value)}
                    className="rf-input font-mono-num min-h-[36px] w-28 rounded-xl border border-white/15 bg-[#040711] px-3 py-1 text-xs text-[#fde68a]"
                  />
                  <button
                    type="submit"
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1 rounded-full border-[#fbbf24]/55 bg-[#fbbf24]/20 px-3.5 text-xs font-semibold text-[#fde68a]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Apply</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddTestCoins(5)}
                    className="rf-control-btn min-h-[36px] rounded-full px-3 text-xs font-semibold text-[#fde68a]"
                  >
                    +5
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddTestCoins(25)}
                    className="rf-control-btn min-h-[36px] rounded-full px-3 text-xs font-semibold text-[#a7f3d0]"
                  >
                    +25
                  </button>
                  <button
                    type="button"
                    onClick={onClearCoins}
                    className="rf-control-btn min-h-[36px] rounded-full px-3 text-xs font-medium text-[#fecaca]"
                  >
                    Clear 0
                  </button>
                </form>

                <div className="rf-gel-well space-y-2.5 rounded-2xl p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#cbd5e1]">
                      Sky Coin Drop Multiplier
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 5].map((mult) => (
                        <button
                          key={mult}
                          type="button"
                          onClick={() => onChangeCoinDropMultiplier(mult)}
                          aria-pressed={coinDropMultiplier === mult}
                          className={`rf-gel-chip rounded-full px-2.5 py-0.5 font-mono-num text-[11px] font-bold ${
                            coinDropMultiplier === mult
                              ? 'border-[#fde047]/70 bg-[#fde047]/22 text-[#fef08a]'
                              : 'text-[#cbd5e1]'
                          }`}
                        >
                          {mult}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleLuckyChestEnabled}
                      aria-pressed={luckyChestEnabled}
                      className={`rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold ${
                        luckyChestEnabled
                          ? 'border-[#34d399]/55 bg-[#34d399]/16 text-[#a7f3d0]'
                          : 'border-[#ff5a5f]/40 bg-[#ff5a5f]/12 text-[#fecaca]'
                      }`}
                    >
                      <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lucky Chest: {luckyChestEnabled ? 'Enabled' : 'Hidden'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onResetLuckyChestCooldown}
                      className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[11px] font-medium text-[#bae6fd]"
                    >
                      <RotateCcw className="h-3 w-3 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Reset Chest Timer</span>
                    </button>

                    {onTriggerCoinShower && (
                      <button
                        type="button"
                        onClick={onTriggerCoinShower}
                        className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-[#fde047]/60 bg-[#fbbf24]/20 px-3 text-[11px] font-semibold text-[#fef08a]"
                      >
                        <Sparkles className="h-3 w-3 text-[#fde047]" aria-hidden="true" />
                        <span>Coin Shower</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {showSection(
            'economy',
            'santa letters secret castle door puzzle teleport jump landmark cinema booth ticket booth movie theater train aurora star summit time capsule',
          ) && (
            <div className="space-y-4">
              <section className="rf-spatial-card rounded-[24px] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      &ldquo;SANTA&rdquo; Letter Puzzle &amp; Time Capsule Controller
                    </h3>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#34d399]">
                    {collectedLettersCount}/5 Letters
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {SANTA_WORD.map((letter, idx) => {
                    const active = Boolean(santaLetterSlots[idx]);
                    return (
                      <button
                        key={`${letter}-${idx}`}
                        type="button"
                        onClick={() => onToggleSantaLetter(idx)}
                        aria-pressed={active}
                        className={`rf-gel-orb flex h-11 w-11 items-center justify-center rounded-full font-mono-num text-sm font-bold ${
                          active
                            ? 'border-[#34d399]/75 bg-[#34d399]/24 text-[#a7f3d0] shadow-[0_0_16px_rgba(52,211,153,0.28)]'
                            : 'text-[#94a3b8]'
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={onUnlockAllLetters}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#34d399]/45 bg-[#34d399]/16 px-4 text-xs font-semibold text-[#a7f3d0]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                    <span>Unlock All 5</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetSantaPuzzle}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#fecaca]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                    <span>Reset Puzzle</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  {onToggleTimeCapsulePreview && (
                    <button
                      type="button"
                      onClick={onToggleTimeCapsulePreview}
                      aria-pressed={timeCapsulePreviewUnlock}
                      className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold ${
                        timeCapsulePreviewUnlock
                          ? 'border-[#fbbf24]/60 bg-[#fbbf24]/20 text-[#fde68a]'
                          : 'border-[#c4b5fd]/40 bg-[#c4b5fd]/12 text-[#e0f2fe]'
                      }`}
                    >
                      {timeCapsulePreviewUnlock ? (
                        <Unlock className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-[#c4b5fd]" aria-hidden="true" />
                      )}
                      <span>
                        {timeCapsulePreviewUnlock
                          ? '2027 Capsule Unlock Preview: ON'
                          : 'Test Jan 1, 2027 Capsule Unlock'}
                      </span>
                    </button>
                  )}

                  {onResetTimeCapsule && timeCapsuleEntry && (
                    <button
                      type="button"
                      onClick={onResetTimeCapsule}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#fecaca]"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                      <span>Clear Capsule Letter</span>
                    </button>
                  )}

                  <span
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium ${
                      masterSantaHelper
                        ? 'border-[#fbbf24]/50 bg-[#fbbf24]/15 text-[#fde68a]'
                        : 'border-white/12 bg-white/[0.04] text-[#94a3b8]'
                    }`}
                  >
                    <Award className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>Master Santa Helper: {masterSantaHelper ? 'Earned' : 'Locked'}</span>
                  </span>

                  {onResetMasterSantaHelper && masterSantaHelper && (
                    <button
                      type="button"
                      onClick={onResetMasterSantaHelper}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-medium text-[#fecaca]"
                    >
                      <RotateCcw className="h-3 w-3 text-[#ff5a5f]" aria-hidden="true" />
                      <span>Reset Badge</span>
                    </button>
                  )}
                </div>
              </section>

              <section className="rf-spatial-card rounded-[24px] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      Direct Scene &amp; Landmark Teleporter
                    </h3>
                  </div>
                  <span className="rounded-full border border-white/14 bg-white/[0.06] px-2.5 py-0.5 font-mono-num text-[10px] text-[#7dd3fc]">
                    Stage: {sleighRideStage}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        target: 'park-start',
                        title: 'Park Entrance Plaza',
                        sub: 'Tree Plaza · Eye-level POV',
                        accent: 'text-[#fbbf24]',
                      },
                      {
                        target: 'movie-theater',
                        title: '3D Movie Theater Hall & Box Office',
                        sub: 'Rotating 3-Movie Posters · Hall Ticket Desk → Screen',
                        accent: 'text-[#fbbf24]',
                      },
                      {
                        target: 'grand-castle',
                        title: 'Grand Castle Courtyard',
                        sub: 'North Courtyard Plaza',
                        accent: 'text-[#7dd3fc]',
                      },
                      {
                        target: 'secret-gift-room',
                        title: 'Secret Gift Room',
                        sub: 'Auto-unlocks & enters room',
                        accent: 'text-[#34d399]',
                      },
                      {
                        target: 'sleigh-finale',
                        title: 'Santa Sleigh Ride Finale',
                        sub: 'Starts pickup + park flight',
                        accent: 'text-[#ff5a5f]',
                      },
                      {
                        target: 'aurora-2027',
                        title: '"Welcome to 2027" Aurora',
                        sub: 'High-sky Aurora centerpiece',
                        accent: 'text-[#a7f3d0]',
                      },
                      {
                        target: 'upper-wishes',
                        title: 'Upper-Sky Creator Wishes',
                        sub: 'Creator & New Year 2027 stage',
                        accent: 'text-[#fde68a]',
                      },
                      {
                        target: 'star-summit',
                        title: 'Collect Sky Star (148m)',
                        sub: 'Celestial Starlight Summit',
                        accent: 'text-[#fde047]',
                      },
                      {
                        target: 'north-pole-train-palace',
                        title: 'North Pole Express → Movie Hall',
                        sub: 'Forest cabins → Direct Movie Hall stop',
                        accent: 'text-[#ff5a5f]',
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.target}
                      type="button"
                      onClick={() => {
                        flushAllDrafts(false);
                        onJumpToScene(item.target);
                      }}
                      className="rf-control-btn flex flex-col items-start rounded-2xl p-3 text-left"
                    >
                      <span className={`text-xs font-semibold ${item.accent}`}>{item.title}</span>
                      <span className="mt-0.5 text-[11px] text-[#94a3b8]">{item.sub}</span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ================= TAB 4: VISUALS, PERFORMANCE & 3D VIEW ================= */}
          {showSection(
            'visuals',
            'performance quality auto ultra fps draw calls triangles retry 3d view webgl context',
          ) && (
            <section className="rf-spatial-card rounded-[24px] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gauge className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    Performance Preset, Telemetry &amp; WebGL Recovery
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onRetryWebgl}
                  className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/16 px-3.5 text-xs font-semibold text-[#bae6fd]"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Retry 3D View</span>
                </button>
              </div>

              <div className="rf-gel-well grid grid-cols-3 gap-1.5 rounded-full p-1">
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'smooth', label: 'Performance' },
                    { id: 'ultra', label: 'Ultra' },
                  ] as const
                ).map((opt) => {
                  const active = qualityMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectQualityMode(opt.id)}
                      aria-pressed={active}
                      className={`rf-gel-chip rounded-full py-2 text-xs font-semibold ${
                        active
                          ? 'border-[#7dd3fc]/60 bg-[#7dd3fc]/22 text-[#e0f2fe]'
                          : 'border-transparent text-[#cbd5e1] shadow-none hover:text-[#f8fafc]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                <div className="rf-gel-well rounded-2xl px-3 py-2.5">
                  <p className="text-[10px] text-[#94a3b8]">Live Frame Rate</p>
                  <p className="font-mono-num text-sm font-bold text-[#34d399]">
                    {diagnostics.fps} FPS
                  </p>
                </div>
                <div className="rf-gel-well rounded-2xl px-3 py-2.5">
                  <p className="text-[10px] text-[#94a3b8]">Draw Calls</p>
                  <p className="font-mono-num text-sm font-bold text-[#7dd3fc]">
                    {diagnostics.drawCalls}
                  </p>
                </div>
                <div className="rf-gel-well rounded-2xl px-3 py-2.5">
                  <p className="text-[10px] text-[#94a3b8]">Triangles</p>
                  <p className="font-mono-num text-sm font-bold text-[#fbbf24]">
                    {diagnostics.triangles.toLocaleString()}
                  </p>
                </div>
                <div className="rf-gel-well rounded-2xl px-3 py-2.5">
                  <p className="text-[10px] text-[#94a3b8]">Pixel Ratio</p>
                  <p className="font-mono-num text-sm font-bold text-[#e0f2fe]">
                    {diagnostics.pixelRatio}x
                  </p>
                </div>
                <div className="rf-gel-well rounded-2xl px-3 py-2.5">
                  <p className="text-[10px] text-[#94a3b8]">Geo / Textures</p>
                  <p className="font-mono-num text-sm font-bold text-[#cbd5e1]">
                    {diagnostics.geometries} / {diagnostics.textures}
                  </p>
                </div>
                <div className="rf-gel-well rounded-2xl px-3 py-2.5">
                  <p className="text-[10px] text-[#94a3b8]">JS Heap Memory</p>
                  <p className="font-mono-num text-sm font-bold text-[#cbd5e1]">
                    {diagnostics.jsHeapMB !== null ? `${diagnostics.jsHeapMB} MB` : 'Browser N/A'}
                  </p>
                </div>
              </div>
            </section>
          )}

          {showSection(
            'visuals',
            'snow snowfall weather blizzard sky mood fireworks vortex lighting festive boost',
          ) && (
            <section className="rf-spatial-card rounded-[24px] p-4 space-y-3.5">
              <div className="flex items-center gap-2">
                <CloudSnow className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#f8fafc]">
                  Weather, Snowfall &amp; Sky Atmosphere Controls
                </h3>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#cbd5e1]">Snowfall Intensity (Persisted)</span>
                  <span className="font-mono-num font-semibold text-[#7dd3fc]">
                    {snowIntensity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.05}
                  value={snowIntensity}
                  onChange={(e) => onChangeSnowIntensity(Number(e.target.value))}
                  aria-label="Snowfall intensity"
                  className="rf-slider w-full"
                  style={
                    {
                      '--vol-fill': `${((snowIntensity - 0.2) / 2.3) * 100}%`,
                    } as React.CSSProperties
                  }
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Calm 0.4x', val: 0.4 },
                    { label: 'Normal 1.0x', val: 1.0 },
                    { label: 'Heavy 1.8x', val: 1.8 },
                    { label: 'Blizzard 2.5x', val: 2.5 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onChangeSnowIntensity(preset.val)}
                      className={`rf-control-btn rounded-full px-3 py-1 text-[11px] font-medium ${
                        Math.abs(snowIntensity - preset.val) < 0.08
                          ? 'border-[#7dd3fc]/60 bg-[#7dd3fc]/20 text-[#e0f2fe]'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onLaunchFireworks}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#ff5a5f]/50 bg-[#ff5a5f]/16 px-4 text-xs font-semibold text-[#fecaca]"
                >
                  <Flame className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                  <span>Launch Sky Fireworks</span>
                </button>

                <button
                  type="button"
                  onClick={onSwirlSnow}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#e0f2fe]"
                >
                  <CloudSnow className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Snow Vortex Swirl</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleFestiveLightingBoost}
                  aria-pressed={festiveLightingBoost}
                  className={`rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium ${
                    festiveLightingBoost
                      ? 'border-[#fbbf24]/65 bg-[#fbbf24]/22 text-[#fde68a]'
                      : 'text-[#cbd5e1]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>
                    {festiveLightingBoost ? 'Festive Boost: ON' : 'Festive Lighting Boost'}
                  </span>
                </button>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#94a3b8]">Sky &amp; Weather Mood Sync</span>
                  {skyAmbience === 'auto' && resolvedSkyMood && (
                    <span className="font-mono-num uppercase text-[#67e8f9]">
                      Resolved: {resolvedSkyMood}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {SKY_MOOD_OPTIONS.map((opt) => {
                    const active = skyAmbience === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (onSelectSkyAmbience) {
                            onSelectSkyAmbience(opt.id);
                          } else {
                            onToggleSkyAmbience?.();
                          }
                        }}
                        aria-pressed={active}
                        className={`rf-control-btn rounded-xl px-2.5 py-2 text-[11px] font-medium ${
                          active ? 'border-white/40 bg-white/15 text-[#f8fafc]' : 'text-[#cbd5e1]'
                        }`}
                        style={active ? { color: opt.accent } : undefined}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-[#94a3b8]">Lighting Mood:</span>
                {(['cozy', 'festive', 'quiet'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSelectAmbiencePreset(preset)}
                    aria-pressed={ambiencePreset === preset}
                    className={`rf-control-btn rounded-full px-3 py-1 text-[11px] font-medium capitalize ${
                      ambiencePreset === preset
                        ? 'border-[#fbbf24]/60 bg-[#fbbf24]/20 text-[#fde68a]'
                        : 'text-[#cbd5e1]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* ================= TAB 5: CREATOR GREETING, WISHES & VR GIFT ================= */}
          {showSection(
            'content',
            'creator greeting 2027 holiday upper sky studio label wish footer',
          ) && (
            <section className="rf-spatial-card rounded-[24px] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    Creator &amp; 2027 Holiday Greeting Customizer
                  </h3>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitGreeting(draftGreeting);
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                      Creator Name
                    </label>
                    <input
                      type="text"
                      maxLength={48}
                      value={draftGreeting.creatorName}
                      onChange={(e) =>
                        setDraftGreeting((p) => ({ ...p, creatorName: e.target.value }))
                      }
                      onBlur={() => commitGreeting(draftGreeting)}
                      className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                      Studio Label
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={draftGreeting.studioName}
                      onChange={(e) =>
                        setDraftGreeting((p) => ({ ...p, studioName: e.target.value }))
                      }
                      onBlur={() => commitGreeting(draftGreeting)}
                      className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                      Christmas Headline
                    </label>
                    <input
                      type="text"
                      maxLength={48}
                      value={draftGreeting.christmasTitle}
                      onChange={(e) =>
                        setDraftGreeting((p) => ({ ...p, christmasTitle: e.target.value }))
                      }
                      onBlur={() => commitGreeting(draftGreeting)}
                      className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                      New Year 2027 Wish
                    </label>
                    <input
                      type="text"
                      maxLength={64}
                      value={draftGreeting.newYearMessage}
                      onChange={(e) =>
                        setDraftGreeting((p) => ({ ...p, newYearMessage: e.target.value }))
                      }
                      onBlur={() => commitGreeting(draftGreeting)}
                      className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                    Upper-Sky Footer Note
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={draftGreeting.footerNote}
                    onChange={(e) =>
                      setDraftGreeting((p) => ({ ...p, footerNote: e.target.value }))
                    }
                    onBlur={() => commitGreeting(draftGreeting)}
                    className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                  />
                </div>

                <div className="rf-gel-well rounded-2xl border-[#fbbf24]/30 p-3.5 text-center">
                  <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#fde68a]">
                    Upper-Sky Finale Live Preview
                  </p>
                  <p className="font-display mt-1 text-xl font-bold text-[#f8fafc]">
                    {draftGreeting.christmasTitle} {draftGreeting.newYearMessage}
                  </p>
                  <p className="mt-1 text-xs text-[#7dd3fc]">
                    Created by {draftGreeting.creatorName} ({draftGreeting.studioName})
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#94a3b8]">{draftGreeting.footerNote}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="rf-cta-luminous inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-4 py-1.5 text-xs font-bold text-[#050814]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save &amp; Apply</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      commitGreeting(draftGreeting);
                      onJumpToScene('upper-wishes');
                    }}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#7dd3fc]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Preview in Upper Sky</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDraftGreeting({ ...DEFAULT_CREATOR_GREETING });
                      onResetCreatorGreeting();
                    }}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Defaults</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          {showSection('content', 'wish wall mystery box cooldown clear wishes') && (
            <section className="rf-spatial-card rounded-[24px] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gift className="h-4 w-4 text-[#ff5a5f]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    Wish Wall &amp; Daily Mystery Box Manager
                  </h3>
                </div>
                <span className="font-mono-num text-[11px] text-[#94a3b8]">
                  {wishes.length} saved wishes
                </span>
              </div>

              <div className="rf-gel-well flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[#fbbf24]/25 px-3.5 py-2.5 text-xs">
                <div>
                  <p className="font-medium text-[#fde68a]">
                    Daily Mystery Box:{' '}
                    <span className={mysteryOpenedToday ? 'text-[#fbbf24]' : 'text-[#34d399]'}>
                      {mysteryOpenedToday ? 'Opened Today (Cooldown Active)' : 'Ready to Open'}
                    </span>
                  </p>
                  <p className="font-mono-num text-[10px] text-[#94a3b8]">
                    Total opens: {mysteryState.openCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onResetMysteryCooldown}
                  className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#34d399]/45 bg-[#34d399]/14 px-3.5 text-xs font-semibold text-[#a7f3d0]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>Reset Daily Cooldown</span>
                </button>
              </div>

              {wishes.length === 0 ? (
                <p className="rf-gel-well rounded-2xl border-dashed border-white/14 px-4 py-4 text-center text-xs text-[#94a3b8]">
                  No wishes stored in localStorage right now.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {wishes.map((w) => (
                    <div
                      key={w.id}
                      className="rf-gel-well flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="text-[#f8fafc] break-words">&ldquo;{w.text}&rdquo;</p>
                        <p className="font-mono-num text-[10px] text-[#94a3b8]">
                          {w.author || 'Guest'} · {new Date(w.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteWish(w.id)}
                        aria-label={`Delete wish ${w.text}`}
                        className="rf-control-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#fecaca]"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {wishes.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {!confirmClearWishes ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearWishes(true)}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#fecaca]"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                      <span>Clear All Wishes</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClearWishes();
                          setConfirmClearWishes(false);
                        }}
                        className="rounded-full bg-[#ff5a5f] px-3 py-1 text-[11px] font-bold text-white"
                      >
                        Confirm Clear Wishes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearWishes(false)}
                        className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-[#e0f2fe]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {showSection('content', 'vr gift secret word clue chain box lens scanner') && (
            <section className="rf-spatial-card rounded-[24px] border-[#ffd166]/30 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#ffd166]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#f8fafc]">
                  VR Gift &amp; Secret Word Editor
                </h3>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitVrGift(draftVrGift);
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                      Secret Word (shown in Park Book)
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={draftVrGift.secretWord}
                      onChange={(e) =>
                        setDraftVrGift((p) => ({
                          ...p,
                          secretWord: e.target.value.toUpperCase(),
                        }))
                      }
                      onBlur={() => commitVrGift(draftVrGift)}
                      placeholder="STARLIGHT"
                      className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 font-mono-num text-xs uppercase tracking-wider text-[#fde68a]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                      VR Gift Title
                    </label>
                    <input
                      type="text"
                      maxLength={64}
                      value={draftVrGift.giftTitle}
                      onChange={(e) =>
                        setDraftVrGift((p) => ({ ...p, giftTitle: e.target.value }))
                      }
                      onBlur={() => commitVrGift(draftVrGift)}
                      className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                    Gift Message / Dedication Inside Box
                  </label>
                  <textarea
                    rows={2}
                    maxLength={240}
                    value={draftVrGift.giftMessage}
                    onChange={(e) =>
                      setDraftVrGift((p) => ({ ...p, giftMessage: e.target.value }))
                    }
                    onBlur={() => commitVrGift(draftVrGift)}
                    className="rf-input w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'golden-star', label: 'Golden Star' },
                      { id: 'aurora-crystal', label: 'Aurora Crystal' },
                      { id: 'vip-train-pass', label: 'VIP Train Pass' },
                      { id: 'secret-scroll', label: 'Secret Scroll' },
                    ] as { id: VrGiftType; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => commitVrGift({ ...draftVrGift, giftType: opt.id })}
                      aria-pressed={draftVrGift.giftType === opt.id}
                      className={`rf-gel-chip flex min-h-[36px] items-center justify-center rounded-2xl px-2.5 text-xs font-medium ${
                        draftVrGift.giftType === opt.id
                          ? 'border-[#67e8f9]/70 bg-[#67e8f9]/18 text-[#e0f2fe]'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'golden-star', label: 'Golden Star', dot: '#ffd166' },
                      { id: 'aurora-cyan', label: 'Aurora Cyan', dot: '#67e8f9' },
                      { id: 'holly-ruby', label: 'Holly Ruby', dot: '#fb7185' },
                    ] as { id: VrGiftTheme; label: string; dot: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => commitVrGift({ ...draftVrGift, theme: opt.id })}
                      aria-pressed={draftVrGift.theme === opt.id}
                      className={`rf-gel-chip flex min-h-[36px] items-center justify-center gap-2 rounded-2xl px-2.5 text-xs font-medium ${
                        draftVrGift.theme === opt.id
                          ? 'border-[#ffd166]/65 bg-[#ffd166]/14 text-[#f8fafc]'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: opt.dot }}
                      />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>

                <div className="rf-gel-well flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#f8fafc]">Visitor Claim Mode</p>
                    <p className="text-[10px] text-[#94a3b8]">
                      Recorded claims: {vrClaimCount} visitor{vrClaimCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'one-time', label: 'One-Time Only' },
                        { id: 'unlimited', label: 'Unlimited Replay' },
                      ] as { id: VrGiftClaimMode; label: string }[]
                    ).map((modeOpt) => (
                      <button
                        key={modeOpt.id}
                        type="button"
                        onClick={() => commitVrGift({ ...draftVrGift, claimMode: modeOpt.id })}
                        aria-pressed={draftVrGift.claimMode === modeOpt.id}
                        className={`rf-gel-chip rounded-full px-3 py-1 text-[11px] font-semibold ${
                          draftVrGift.claimMode === modeOpt.id
                            ? 'border-[#34d399]/65 bg-[#34d399]/18 text-[#a7f3d0]'
                            : 'text-[#cbd5e1]'
                        }`}
                      >
                        {modeOpt.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={vrClaimCount === 0}
                      onClick={onResetVrGiftClaims}
                      className="rf-control-btn rounded-full border-[#ff5a5f]/35 bg-[#ff5a5f]/12 px-2.5 py-1 text-[10px] font-semibold text-[#fecaca] disabled:opacity-40"
                    >
                      Reset Claims
                    </button>
                  </div>
                </div>

                <div className="rf-gel-well rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#67e8f9]">
                      3-Stage Park Clue Chain Hints
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        commitVrGift({
                          ...draftVrGift,
                          clueChainEnabled: !draftVrGift.clueChainEnabled,
                        })
                      }
                      aria-pressed={draftVrGift.clueChainEnabled}
                      className={`rf-gel-chip rounded-full px-3 py-0.5 text-[10px] font-semibold ${
                        draftVrGift.clueChainEnabled
                          ? 'border-[#67e8f9]/60 bg-[#67e8f9]/18 text-[#e0f2fe]'
                          : 'text-[#94a3b8]'
                      }`}
                    >
                      {draftVrGift.clueChainEnabled ? 'Clue Chain: ON' : 'Clue Chain: OFF'}
                    </button>
                  </div>
                  {draftVrGift.clueChainEnabled && (
                    <div className="space-y-2">
                      {[
                        'Stage 1 · Clock Tower Clue',
                        'Stage 2 · Forest Cabins / Train Clue',
                        'Stage 3 · Grand Castle & Book Clue',
                      ].map((label, idx) => (
                        <div key={label}>
                          <label className="mb-0.5 block text-[10px] text-[#94a3b8]">
                            {label}
                          </label>
                          <input
                            type="text"
                            maxLength={160}
                            value={draftVrGift.clueHints[idx]}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftVrGift((p) => {
                                const nextHints: [string, string, string] = [
                                  p.clueHints[0],
                                  p.clueHints[1],
                                  p.clueHints[2],
                                ];
                                nextHints[idx] = val;
                                return { ...p, clueHints: nextHints };
                              });
                            }}
                            onBlur={() => commitVrGift(draftVrGift)}
                            className="rf-input min-h-[36px] w-full rounded-lg border border-white/12 bg-[#040711]/85 px-2.5 py-1.5 text-[11px] text-[#f8fafc]"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="rf-cta-luminous inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffd166] to-[#34d399] px-4 py-1.5 text-xs font-bold text-[#050814]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save VR Gift</span>
                  </button>

                  {onOpenVrGiftTest && (
                    <button
                      type="button"
                      onClick={() => {
                        commitVrGift(draftVrGift);
                        onOpenVrGiftTest();
                      }}
                      className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#67e8f9]"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#67e8f9]" aria-hidden="true" />
                      <span>Open Circular VR Lens</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setDraftVrGift({
                        ...DEFAULT_VR_GIFT_CONFIG,
                        clueHints: [...DEFAULT_VR_GIFT_CLUES],
                      });
                      onResetVrGiftConfig();
                    }}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Default</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* ================= TAB 5: AUDIO (.song.mp3) & SOUND ZONES ================= */}
          {showSection(
            'visuals',
            'audio song mp3 music volume mute ducking theater sfx sound zones cues bells chime',
          ) && (
            <section className="rf-spatial-card rounded-[24px] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Music className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    Audio (./song.mp3), Ducking &amp; Sound Zone Monitor
                  </h3>
                </div>
                <span className="font-mono-num text-[11px] text-[#7dd3fc]">
                  {song.isPlaying ? 'Playing ./song.mp3' : 'Paused'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-audio-toggle="true"
                  onClick={song.togglePlay}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/16 px-4 text-xs font-semibold text-[#e0f2fe]"
                >
                  {song.isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Pause Song</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                      <span>Play ./song.mp3</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleSongMute}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                >
                  {song.volumePct === 0 ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                      <span>Unmute</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Mute ({song.volumePct}%)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onToggleSfx}
                  aria-pressed={sfxEnabled}
                  className={`rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium ${
                    sfxEnabled
                      ? 'border-[#34d399]/55 bg-[#34d399]/16 text-[#a7f3d0]'
                      : 'text-[#94a3b8]'
                  }`}
                >
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Web Audio SFX: {sfxEnabled ? 'ON' : 'MUTED'}</span>
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#94a3b8]">
                  <span>Master Music Volume (Auto-pauses when Movie Theater plays video)</span>
                  <span className="font-mono-num text-[#e0f2fe]">{song.volumePct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={song.volumePct}
                  onChange={(e) => song.setVolumePct(Number(e.target.value))}
                  aria-label="Admin music volume"
                  className="rf-slider w-full"
                  style={{ '--vol-fill': `${song.volumePct}%` } as React.CSSProperties}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {[
                  {
                    label: 'Campfire Crackle Zone',
                    pct: Math.round(audioZones.fireProximity * 100),
                    color: 'bg-[#fb923c]',
                  },
                  {
                    label: 'Castle Shimmer Zone',
                    pct: Math.round(audioZones.castleProximity * 100),
                    color: 'bg-[#7dd3fc]',
                  },
                  {
                    label: 'Toy Train Chug Zone',
                    pct: Math.round(audioZones.trainProximity * 100),
                    color: 'bg-[#fbbf24]',
                  },
                  {
                    label: 'Ice Rink Skate Glide',
                    pct: Math.min(100, Math.round((audioZones.iceGlideSpeed / 6) * 100)),
                    color: 'bg-[#34d399]',
                  },
                ].map((zone) => (
                  <div
                    key={zone.label}
                    className="rf-gel-well rounded-2xl px-3 py-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#cbd5e1]">{zone.label}</span>
                      <span className="font-mono-num text-[#e0f2fe]">{zone.pct}%</span>
                    </div>
                    <div className="rf-gel-well mt-1.5 h-2 w-full overflow-hidden rounded-full p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${zone.color}`}
                        style={{ width: `${zone.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-[#94a3b8] mr-1">Test Cues:</span>
                {(
                  [
                    { cue: 'bells', label: 'Sleigh Bells' },
                    { cue: 'chime', label: 'Tree Chime' },
                    { cue: 'fireworks', label: 'Fireworks' },
                    { cue: 'fanfare', label: 'Gift Fanfare' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.cue}
                    type="button"
                    onClick={() => onPlayTestCue(item.cue)}
                    className="rf-control-btn rounded-full px-3 py-1 text-[11px] font-medium text-[#fde68a]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>
          )}

          {showSection(
            'global',
            'global sync github gist publish visitors remote winterverse-config json token pull',
          ) && (
            <section className="rf-spatial-card rounded-[24px] border-[#7dd3fc]/40 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe className="h-4 w-4 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    Global Sync (GitHub Gist + ./winterverse-config.json)
                  </h3>
                </div>
                <span className="rounded-full border border-[#34d399]/40 bg-[#34d399]/14 px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#a7f3d0]">
                  {globalSyncStatusLabel || 'Zero Firebase · 100% Free'}
                </span>
              </div>

              <p className="text-[11.5px] leading-relaxed text-[#cbd5e1]">
                Publish your <strong>3 Movies, Custom Posters, Direct Link Ad Gate, Coin/Ticket settings, VIP Pre-Login Access Code, Countdown Gate, Creator Greeting</strong> &amp; <strong>VR Gift</strong> so every visitor logging in from any phone or browser automatically receives your latest updates.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                    Public GitHub Gist ID (or paste Gist URL; leave blank to auto-create)
                  </label>
                  <input
                    type="text"
                    maxLength={180}
                    value={gistIdInput}
                    onChange={(e) => {
                      setGistIdInput(e.target.value);
                      setGlobalSyncFeedback(null);
                    }}
                    onBlur={() => {
                      const extracted = extractValidGistId(gistIdInput);
                      if (extracted) setGistIdInput(extracted);
                      saveGlobalSyncCredentials({ gistId: extracted || gistIdInput });
                    }}
                    placeholder="e.g. a1b2c3d4e5f6... or https://gist.github.com/..."
                    className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-1.5 text-xs text-[#e0f2fe]"
                  />
                </div>

                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-medium text-[#cbd5e1]">
                      GitHub Personal Access Token (<code className="text-[#fde68a]">gist</code> scope · browser-only)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowGithubToken((p) => !p)}
                        className="text-[10.5px] font-semibold text-[#7dd3fc] hover:text-[#bae6fd]"
                      >
                        {showGithubToken ? 'Hide' : 'Show'}
                      </button>
                      {githubTokenInput && (
                        <button
                          type="button"
                          onClick={() => {
                            setGithubTokenInput('');
                            clearStoredGithubToken();
                            setGlobalSyncFeedback({
                              ok: true,
                              msg: 'Cleared GitHub token from this browser.',
                            });
                          }}
                          className="text-[10.5px] font-semibold text-[#fecaca] hover:text-white"
                        >
                          Clear Token
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type={showGithubToken ? 'text' : 'password'}
                    autoComplete="off"
                    maxLength={260}
                    value={githubTokenInput}
                    onChange={(e) => {
                      setGithubTokenInput(e.target.value);
                      setGlobalSyncFeedback(null);
                    }}
                    onBlur={() => saveGlobalSyncCredentials({ githubToken: githubTokenInput })}
                    placeholder="ghp_... or github_pat_... (stored ONLY in this browser)"
                    className="rf-input font-mono-num min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-1.5 text-xs text-[#fde68a]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const saved = saveGlobalSyncCredentials({
                      gistId: gistIdInput,
                      githubToken: githubTokenInput,
                    });
                    if (saved.gistId) setGistIdInput(saved.gistId);
                    flushAllDrafts(true);
                    setGlobalSyncFeedback({
                      ok: true,
                      msg: 'Saved changes & credentials locally in this browser.',
                    });
                  }}
                  className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#34d399]/50 bg-[#34d399]/14 px-3.5 text-xs font-semibold text-[#a7f3d0]"
                >
                  <Save className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>Save Locally</span>
                </button>

                <button
                  type="button"
                  disabled={globalSyncBusy !== 'idle'}
                  onClick={() => void handlePublishGlobalConfig()}
                  className="rf-cta-luminous inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7dd3fc] via-[#38bdf8] to-[#34d399] px-4 text-xs font-bold text-[#050814] disabled:opacity-50"
                >
                  <Globe
                    className={`h-3.5 w-3.5 ${globalSyncBusy === 'publishing' ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {globalSyncBusy === 'publishing'
                      ? 'Publishing Live...'
                      : extractValidGistId(gistIdInput)
                        ? 'Publish to All Visitors'
                        : 'Create Public Gist & Publish'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={globalSyncBusy !== 'idle'}
                  onClick={() => void handlePullGlobalConfigNow()}
                  className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/14 px-3.5 text-xs font-semibold text-[#fde68a] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-[#fbbf24] ${
                      globalSyncBusy === 'pulling' ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {globalSyncBusy === 'pulling' ? 'Pulling...' : 'Pull Latest Global Config'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadWinterverseConfigJson}
                  className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#e0f2fe]"
                >
                  <Download className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Download {GLOBAL_CONFIG_FILENAME}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyWinterverseConfigJson()}
                  className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#bae6fd]"
                >
                  {copiedGlobalJson ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                      <span>Copied Global JSON!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Copy Global JSON</span>
                    </>
                  )}
                </button>
              </div>

              {globalSyncFeedback && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                    globalSyncFeedback.ok
                      ? 'border-[#34d399]/50 bg-[#34d399]/14 text-[#a7f3d0]'
                      : 'border-[#ff5a5f]/50 bg-[#ff5a5f]/14 text-[#fecaca]'
                  }`}
                >
                  <span className="font-medium">{globalSyncFeedback.msg}</span>
                  {extractValidGistId(gistIdInput) && (
                    <span className="font-mono-num text-[10.5px] text-[#e0f2fe]">
                      Share parameter: <code className="text-[#fde68a]">?gist={extractValidGistId(gistIdInput)}</code>
                    </span>
                  )}
                </div>
              )}

              <p className="text-[10.5px] leading-relaxed text-[#94a3b8]">
                Tip: To make your Gist automatic for all GitHub Pages visitors even without <code className="text-[#fde68a]">?gist=...</code>, click <strong>Download winterverse-config.json</strong> (it includes your <code className="text-[#fde68a]">publicGistId</code>) and replace <code className="text-[#fde68a]">public/winterverse-config.json</code> once — every future <strong>Publish to All Visitors</strong> click updates live immediately! Visitor coins, tickets &amp; hero progress stay private to each visitor.
              </p>
            </section>
          )}

          {showSection(
            'global',
            'backup export import json config persistence store reset defaults restore',
          ) && (
            <section className="rf-spatial-card rounded-[24px] border-[#34d399]/30 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    Admin Configuration Backup, JSON Import &amp; Safe Reset
                  </h3>
                </div>
                <span className="font-mono-num text-[10.5px] text-[#a7f3d0]">
                  Last synced: {formatSavedTime(lastSavedAt)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadJsonBackup}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#34d399]/50 bg-[#34d399]/16 px-4 text-xs font-semibold text-[#a7f3d0]"
                >
                  <HardDriveDownload className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>Download Config JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyJsonBackup()}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/14 px-4 text-xs font-semibold text-[#bae6fd]"
                >
                  {copiedJsonBackup ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                      <span>Copied JSON!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Copy Config JSON</span>
                    </>
                  )}
                </button>

                {!confirmResetDemoState ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetDemoState(true)}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/12 px-4 text-xs font-semibold text-[#fde68a]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>Reset All Visitor Demo State</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-full border border-[#fbbf24]/55 bg-[#fbbf24]/18 px-3 py-1">
                    <span className="text-[11px] font-semibold text-[#fde68a]">
                      Reset visitor 0/3 unlock, coins &amp; quests? (Keeps Gist &amp; Token safe)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllVisitorDemoState();
                        setExactCoinInput('0');
                        setConfirmResetDemoState(false);
                        flashSavedBanner('Visitor Demo State Reset (Gist & Token Safe)');
                      }}
                      className="rounded-full bg-[#fbbf24] px-3 py-1 text-[11px] font-bold text-[#050814]"
                    >
                      Confirm Demo Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetDemoState(false)}
                      className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-[#e0f2fe]"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {!confirmResetAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#ff5a5f]/40 bg-[#ff5a5f]/12 px-4 text-xs font-semibold text-[#fecaca]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                    <span>Reset All Defaults</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-full border border-[#ff5a5f]/55 bg-[#ff5a5f]/20 px-3 py-1">
                    <span className="text-[11px] font-semibold text-[#fecaca]">
                      Reset all Admin settings, coins &amp; ticket?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllAdminConfig();
                        setDraftCountdown({ ...DEFAULT_COUNTDOWN_CONFIG });
                        setDraftDirectLink({ ...DEFAULT_DIRECT_LINK_CONFIG });
                        setDraftAdminCode(DEFAULT_ADMIN_ACCESS_CODE);
                        const freshCinema = createDefaultCinemaConfig();
                        setDraftCinema(freshCinema);
                        draftCinemaRef.current = freshCinema;
                        setEditingMovieIndex(0);
                        setDraftGreeting({ ...DEFAULT_CREATOR_GREETING });
                        setDraftVrGift({
                          ...DEFAULT_VR_GIFT_CONFIG,
                          clueHints: [...DEFAULT_VR_GIFT_CLUES],
                        });
                        setExactCoinInput('0');
                        setConfirmResetAll(false);
                        flashSavedBanner(
                          `Reset to Defaults (Snow ${DEFAULT_ADMIN_WORLD_OVERRIDES.snowIntensity}x)`,
                        );
                      }}
                      className="rounded-full bg-[#ff5a5f] px-3 py-1 text-[11px] font-bold text-white"
                    >
                      Confirm Reset All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetAll(false)}
                      className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-[#e0f2fe]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-white/10 pt-3">
                <label className="block text-[11px] font-medium text-[#cbd5e1]">
                  Import Admin Configuration JSON (Paste backup &amp; Apply)
                </label>
                <textarea
                  rows={3}
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  placeholder='Paste exported JSON starting with { "app": "xCHAMi-WinterVerse...", "store": { ... } }'
                  className="rf-input font-mono-num w-full rounded-xl border border-white/15 bg-[#050814]/85 px-3 py-2 text-[11px] text-[#e0f2fe]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={jsonFileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => void handleUploadJsonFile(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => jsonFileInputRef.current?.click()}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/16 px-4 text-xs font-semibold text-[#bae6fd]"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Upload .json File</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyJsonImport}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#34d399]/50 bg-[#34d399]/16 px-4 text-xs font-semibold text-[#a7f3d0]"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                    <span>Import &amp; Apply JSON</span>
                  </button>
                  {importFeedback && (
                    <span
                      className={`text-xs font-medium ${
                        importFeedback.ok ? 'text-[#34d399]' : 'text-[#fecaca]'
                      }`}
                    >
                      {importFeedback.msg}
                    </span>
                  )}
                </div>
              </div>
            </section>
          )}

          {showSection(
            'global',
            'github pages readiness diagnostics relative paths localstorage webgl check',
          ) && (
            <section className="rf-spatial-card rounded-[24px] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    GitHub Pages Readiness &amp; Sub-Path Diagnostics
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => void runReadinessDiagnostics()}
                  disabled={checkingReadiness}
                  className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#7dd3fc] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${checkingReadiness ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{checkingReadiness ? 'Checking...' : 'Re-run Check'}</span>
                </button>
              </div>

              <div className="space-y-2">
                {readinessChecks.map((chk) => (
                  <div
                    key={chk.id}
                    className="rf-gel-well flex items-start justify-between gap-2 rounded-2xl px-3 py-2 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {chk.status === 'pass' ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#34d399]"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            chk.status === 'warn' ? 'text-[#fbbf24]' : 'text-[#ff5a5f]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-[#f8fafc]">{chk.label}</p>
                        <p className="text-[11px] text-[#94a3b8] break-words">{chk.detail}</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase ${
                        chk.status === 'pass'
                          ? 'bg-[#34d399]/18 text-[#a7f3d0]'
                          : chk.status === 'warn'
                            ? 'bg-[#fbbf24]/18 text-[#fde68a]'
                            : 'bg-[#ff5a5f]/20 text-[#fecaca]'
                      }`}
                    >
                      {chk.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Bottom Action Bar (shrink-0, always visible & clickable on 360px+ & short screens) */}
        <footer className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#050a18]/82 backdrop-blur-md px-3.5 py-2.5 sm:px-6 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
          <span className="hidden sm:inline font-mono-num text-[11px] text-[#94a3b8] truncate">
            {globalSyncFeedback
              ? globalSyncFeedback.msg
              : hasUnsavedChanges
                ? 'Unsaved local edits ready to save or publish'
                : globalSyncStatusLabel || 'All local edits synced'}
          </span>
          <div className="flex w-full sm:w-auto flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => flushAllDrafts(true)}
              className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                hasUnsavedChanges
                  ? 'border-[#34d399]/75 bg-[#34d399]/24 text-[#a7f3d0]'
                  : 'border-[#34d399]/40 bg-[#34d399]/12 text-[#a7f3d0]'
              }`}
            >
              <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Save Locally</span>
            </button>

            <button
              type="button"
              disabled={globalSyncBusy !== 'idle'}
              onClick={() => void handlePublishGlobalConfig()}
              className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#7dd3fc]/55 bg-[#7dd3fc]/16 px-3 py-1.5 text-xs font-bold text-[#e0f2fe] disabled:opacity-50"
            >
              <Globe
                className={`h-3.5 w-3.5 shrink-0 text-[#7dd3fc] ${
                  globalSyncBusy === 'publishing' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span>
                {globalSyncBusy === 'publishing' ? 'Publishing...' : 'Publish Global'}
              </span>
            </button>

            <button
              type="button"
              disabled={globalSyncBusy !== 'idle'}
              onClick={() => void handlePullGlobalConfigNow()}
              className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/14 px-3 py-1.5 text-xs font-semibold text-[#fde68a] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 text-[#fbbf24] ${
                  globalSyncBusy === 'pulling' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span>{globalSyncBusy === 'pulling' ? 'Pulling...' : 'Pull Global'}</span>
            </button>

            <button
              type="button"
              onClick={handleCloseSafely}
              className="rf-control-btn inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#e2e8f0]"
            >
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
