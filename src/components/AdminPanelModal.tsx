import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  Camera,
  CheckCircle2,
  CloudSnow,
  Coins,
  Compass,
  Download,
  Eye,
  Film,
  Flame,
  Gauge,
  Gift,
  Globe,
  KeyRound,
  Lock,
  Music,
  Play,
  Pause,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  DEFAULT_CINEMA_CONFIG,
  DEFAULT_COUNTDOWN_CONFIG,
  DEFAULT_CREATOR_GREETING,
  DEFAULT_VR_GIFT_CLUES,
  DEFAULT_VR_GIFT_CONFIG,
  SANTA_WORD,
  SKY_MOOD_OPTIONS,
  type AdminSceneJumpTarget,
  type CinemaTheaterConfig,
  type CountdownLockMode,
  type CreatorGreetingConfig,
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
  type TimeCapsuleEntry,
  type VrGiftClaimMode,
  type VrGiftConfig,
  type VrGiftTheme,
  type VrGiftType,
} from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';
import { resolveVideoSource } from '../park/videoSourceResolver';
import {
  getCountdownParts,
  type DailyMysteryState,
  type ParkVisitorRecord,
  type VrGiftClaimRecord,
} from '../park/visitorStorage';

type AdminTab = 'visitors' | 'quests' | 'visuals' | 'content' | 'cinema' | 'audio';

interface ReadinessCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface AdminPanelModalProps {
  isOpen: boolean;
  isInPark: boolean;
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
  onTriggerCoinShower?: () => void;
  onGrantFreeTicket: () => void;
  onRevokeTicket: () => void;
  onOpenTheaterPreview: () => void;
  countdownConfig: ParkCountdownConfig;
  onSaveCountdownConfig: (config: ParkCountdownConfig) => void;
  onResetCountdownConfig: () => void;
  onPreviewCountdownScreen: () => void;
}

const TABS: { id: AdminTab; label: string; badge: string }[] = [
  { id: 'visitors', label: 'Visitors & Gate', badge: '1-2' },
  { id: 'quests', label: 'Quests & Jump', badge: '3-4' },
  { id: 'visuals', label: 'Perf & Weather', badge: '5-6' },
  { id: 'content', label: 'Wishes & VR Gift', badge: '7-11' },
  { id: 'cinema', label: 'Cinema Studio', badge: '12' },
  { id: 'audio', label: 'Audio & Pages', badge: '9-10' },
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  isInPark,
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
  onTriggerCoinShower,
  onGrantFreeTicket,
  onRevokeTicket,
  onOpenTheaterPreview,
  countdownConfig,
  onSaveCountdownConfig,
  onResetCountdownConfig,
  onPreviewCountdownScreen,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('visitors');
  const [visitorQuery, setVisitorQuery] = useState('');
  const [confirmClearVisitors, setConfirmClearVisitors] = useState(false);
  const [confirmClearWishes, setConfirmClearWishes] = useState(false);
  const [draftGreeting, setDraftGreeting] = useState<CreatorGreetingConfig>(creatorGreeting);
  const [greetingSavedNotice, setGreetingSavedNotice] = useState(false);
  const [draftVrGift, setDraftVrGift] = useState<VrGiftConfig>(vrGiftConfig);
  const [vrGiftSavedNotice, setVrGiftSavedNotice] = useState(false);
  const [draftCinema, setDraftCinema] = useState<CinemaTheaterConfig>(cinemaConfig);
  const [cinemaSavedNotice, setCinemaSavedNotice] = useState(false);
  const [draftCountdown, setDraftCountdown] = useState<ParkCountdownConfig>(countdownConfig);
  const [countdownSavedNotice, setCountdownSavedNotice] = useState(false);
  const [lastNonZeroVol, setLastNonZeroVol] = useState(30);
  const [readinessChecks, setReadinessChecks] = useState<ReadinessCheckItem[]>([]);
  const [checkingReadiness, setCheckingReadiness] = useState(false);

  useEffect(() => {
    setDraftGreeting(creatorGreeting);
  }, [creatorGreeting]);

  useEffect(() => {
    setDraftVrGift(vrGiftConfig);
  }, [vrGiftConfig]);

  useEffect(() => {
    setDraftCinema(cinemaConfig);
  }, [cinemaConfig]);

  useEffect(() => {
    setDraftCountdown(countdownConfig);
  }, [countdownConfig]);

  useEffect(() => {
    if (song.volumePct > 0) {
      setLastNonZeroVol(song.volumePct);
    }
  }, [song.volumePct]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClearVisitors(false);
      setConfirmClearWishes(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const runReadinessDiagnostics = useCallback(async () => {
    setCheckingReadiness(true);
    const items: ReadinessCheckItem[] = [];

    // 1. localStorage check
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
      label: 'Browser localStorage',
      status: storageOk ? 'pass' : 'warn',
      detail: storageOk
        ? 'Read/write/delete active (visitors, wishes, creator greeting)'
        : 'Blocked or private mode — in-memory fallback active',
    });

    // 2. Relative ./ assets check (GitHub Pages sub-path safety)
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
          // Fallback GET in case static server rejects HEAD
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

    // 3. Relative DOM link check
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

    // 4. WebGL & Zero-Firebase client-only check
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
  }, []);

  useEffect(() => {
    if (isOpen && activeTab === 'audio' && readinessChecks.length === 0) {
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
  const resolvedDraftVideo = useMemo(
    () => resolveVideoSource(draftCinema.videoSource),
    [draftCinema.videoSource],
  );

  if (!isOpen) return null;

  const handleSaveGreeting = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCreatorGreeting(draftGreeting);
    setGreetingSavedNotice(true);
    window.setTimeout(() => setGreetingSavedNotice(false), 2400);
  };

  const handleResetGreeting = () => {
    setDraftGreeting({ ...DEFAULT_CREATOR_GREETING });
    onResetCreatorGreeting();
    setGreetingSavedNotice(true);
    window.setTimeout(() => setGreetingSavedNotice(false), 2400);
  };

  const handleSaveVrGift = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveVrGiftConfig(draftVrGift);
    setVrGiftSavedNotice(true);
    window.setTimeout(() => setVrGiftSavedNotice(false), 2400);
  };

  const handleResetVrGift = () => {
    setDraftVrGift({ ...DEFAULT_VR_GIFT_CONFIG, clueHints: [...DEFAULT_VR_GIFT_CLUES] });
    onResetVrGiftConfig();
    setVrGiftSavedNotice(true);
    window.setTimeout(() => setVrGiftSavedNotice(false), 2400);
  };

  const handleSaveCinema = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCinemaConfig(draftCinema);
    setCinemaSavedNotice(true);
    window.setTimeout(() => setCinemaSavedNotice(false), 2400);
  };

  const handleResetCinema = () => {
    setDraftCinema({ ...DEFAULT_CINEMA_CONFIG });
    onResetCinemaConfig();
    setCinemaSavedNotice(true);
    window.setTimeout(() => setCinemaSavedNotice(false), 2400);
  };

  const applyCinemaPreset = (patch: Partial<CinemaTheaterConfig>) => {
    const next: CinemaTheaterConfig = {
      ...draftCinema,
      ...patch,
    };
    setDraftCinema(next);
    onSaveCinemaConfig(next);
    setCinemaSavedNotice(true);
    window.setTimeout(() => setCinemaSavedNotice(false), 2400);
  };

  const handleCountdownModeChange = (mode: CountdownLockMode) => {
    const next: ParkCountdownConfig = { ...draftCountdown, mode };
    setDraftCountdown(next);
    onSaveCountdownConfig(next);
    setCountdownSavedNotice(true);
    window.setTimeout(() => setCountdownSavedNotice(false), 2200);
  };

  const handleSaveCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCountdownConfig(draftCountdown);
    setCountdownSavedNotice(true);
    window.setTimeout(() => setCountdownSavedNotice(false), 2400);
  };

  const handleResetCountdown = () => {
    setDraftCountdown({ ...DEFAULT_COUNTDOWN_CONFIG });
    onResetCountdownConfig();
    setCountdownSavedNotice(true);
    window.setTimeout(() => setCountdownSavedNotice(false), 2400);
  };

  const handleToggleSongMute = () => {
    if (song.volumePct > 0) {
      setLastNonZeroVol(song.volumePct);
      song.setVolumePct(0);
    } else {
      song.setVolumePct(lastNonZeroVol > 0 ? lastNonZeroVol : 30);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040711]/78 backdrop-blur-md p-2.5 sm:p-5 select-text"
      role="dialog"
      aria-modal="true"
      aria-label="RainyFocus Admin Console"
    >
      <div className="rf-glass-panel rf-modal-enter flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] border border-[#fbbf24]/35 text-[#f8fafc] shadow-2xl">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/12 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#fbbf24]/45 bg-gradient-to-br from-[#fbbf24]/25 to-[#7dd3fc]/20">
              <ShieldCheck className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc] truncate">
                  Admin Console
                </h2>
                <span className="rounded-full border border-[#fbbf24]/40 bg-[#fbbf24]/14 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[#fde68a]">
                  chamidu · 3522
                </span>
              </div>
              <p className="text-[11px] text-[#94a3b8] truncate">
                10 Live Management, Scene Testing &amp; GitHub Pages Diagnostics Tools
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEnterParkAsAdmin}
              className="rf-cta-luminous inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#f59e0b] to-[#34d399] px-3.5 py-1.5 text-xs font-bold text-[#050814]"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isInPark ? 'Resume Park' : 'Enter 3D Park'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Console"
              className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full text-[#cbd5e1]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Live Telemetry Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-white/10 bg-[#050814]/45 px-4 py-2.5 sm:px-6 text-[11px]">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
            <span className="text-[#94a3b8]">Visitors</span>
            <span className="font-mono-num font-semibold text-[#fbbf24]">
              {visitorRecords.length}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
            <span className="text-[#94a3b8]">S-A-N-T-A</span>
            <span className="font-mono-num font-semibold text-[#34d399]">
              {collectedLettersCount}/5
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
            <span className="text-[#94a3b8]">FPS / Tier</span>
            <span className="font-mono-num font-semibold text-[#7dd3fc]">
              {diagnostics.fps} · {resolvedQuality.toUpperCase()}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
            <span className="text-[#94a3b8]">./song.mp3</span>
            <span className="font-mono-num font-semibold text-[#e0f2fe]">
              {song.isPlaying ? `${song.volumePct}%` : 'Paused'}
            </span>
          </div>
        </div>

        {/* Scrollable Tabs (Mobile 360px+ safe) */}
        <nav
          aria-label="Admin sections"
          className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5 sm:px-6"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rf-control-btn inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  active
                    ? 'border-[#7dd3fc]/65 bg-[#7dd3fc]/20 text-[#e0f2fe]'
                    : 'text-[#cbd5e1]'
                }`}
              >
                <span className="font-mono-num text-[10px] text-[#fbbf24]">{tab.badge}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable Panel Body */}
        <div className="flex-1 overflow-y-auto touch-pan-y p-4 sm:p-6 space-y-5">
          {/* TAB 1: FEATURES 1 & 2 — VISITOR LOG VIEWER + EXPORT / CLEAR */}
          {activeTab === 'visitors' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      1. Live Visitor Log Viewer &amp; Search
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
                  <div className="rounded-xl border border-dashed border-white/15 bg-[#050814]/45 px-4 py-6 text-center text-xs text-[#94a3b8]">
                    {visitorRecords.length === 0
                      ? 'No visitors saved in localStorage yet. Normal logins will appear here automatically.'
                      : 'No visitor entries match your filter.'}
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                    {filteredVisitors.map((rec) => (
                      <div
                        key={rec.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2.5 text-xs"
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
              </section>

              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    2. Single-File Visitor Log Export &amp; Clear
                  </h3>
                </div>
                <p className="text-xs text-[#cbd5e1]">
                  Download all saved entries as{' '}
                  <code className="font-mono-num text-[#7dd3fc]">christmas-park-visitors.json</code>{' '}
                  or safely reset test records.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onExportVisitors}
                    className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/15 px-4 py-1.5 text-xs font-semibold text-[#fde68a]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>Export JSON ({visitorRecords.length})</span>
                  </button>

                  {!confirmClearVisitors ? (
                    <button
                      type="button"
                      disabled={visitorRecords.length === 0}
                      onClick={() => setConfirmClearVisitors(true)}
                      className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#ff5a5f]/40 bg-[#ff5a5f]/12 px-4 py-1.5 text-xs font-semibold text-[#fecaca] disabled:opacity-45"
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

              {/* December 23 Countdown Gate Controller */}
              {(() => {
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
                  <section className="rounded-2xl border border-[#ffd166]/30 bg-white/[0.03] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#ffd166]" aria-hidden="true" />
                        <h3 className="text-sm font-semibold text-[#f8fafc]">
                          December 23 Countdown Gate &amp; Lock Control
                        </h3>
                      </div>
                      <span className="rounded-full border border-[#67e8f9]/40 bg-[#67e8f9]/12 px-2.5 py-0.5 font-mono-num text-[10.5px] font-semibold text-[#bae6fd]">
                        {countdownSavedNotice ? 'Saved!' : statusLabel}
                      </span>
                    </div>

                    <p className="text-xs text-[#cbd5e1]">
                      Regular visitors see the dark-glass December 23 Countdown screen prior to opening date. Admin credentials (<code className="font-mono-num text-[#fde68a]">chamidu / 3522</code>) always unlock silently.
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
                            onClick={() => handleCountdownModeChange(opt.id)}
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
                        onClick={onPreviewCountdownScreen}
                        className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/14 px-3.5 text-xs font-semibold text-[#bae6fd]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                        <span>Preview Countdown Screen</span>
                      </button>
                    </div>

                    <form onSubmit={handleSaveCountdown} className="space-y-2.5 border-t border-white/10 pt-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                            Custom Target Date/Time (Blank = Dec 23 00:00)
                          </label>
                          <input
                            type="datetime-local"
                            value={draftCountdown.customTargetIso}
                            onChange={(e) =>
                              setDraftCountdown((p) => ({
                                ...p,
                                customTargetIso: e.target.value,
                              }))
                            }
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
                          className="rf-input min-h-[38px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-1.5 text-xs text-[#cbd5e1]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="submit"
                          className="rf-cta-luminous inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-4 text-xs font-bold text-[#050814]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save Countdown Settings</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleResetCountdown}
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
            </div>
          )}

          {/* TAB 2: FEATURES 3 & 4 — SANTA LETTER CONTROLLER + SCENE TELEPORTER */}
          {activeTab === 'quests' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      3. Instant Quest &amp; &ldquo;SANTA&rdquo; Letter Controller
                    </h3>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#34d399]">
                    {collectedLettersCount}/5 Unlocked
                  </span>
                </div>
                <p className="text-xs text-[#cbd5e1]">
                  Tap individual letters to toggle collection state live, unlock the Secret Castle Door instantly, or reset the puzzle.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  {SANTA_WORD.map((letter, idx) => {
                    const active = Boolean(santaLetterSlots[idx]);
                    return (
                      <button
                        key={`${letter}-${idx}`}
                        type="button"
                        onClick={() => onToggleSantaLetter(idx)}
                        aria-pressed={active}
                        className={`rf-control-btn flex h-12 w-12 items-center justify-center rounded-2xl font-mono-num text-base font-bold transition-all ${
                          active
                            ? 'border-[#34d399]/70 bg-[#34d399]/24 text-[#a7f3d0] shadow-[0_0_18px_rgba(52,211,153,0.28)]'
                            : 'border-white/15 bg-white/[0.04] text-[#94a3b8]'
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onUnlockAllLetters}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#34d399]/45 bg-[#34d399]/16 px-4 text-xs font-semibold text-[#a7f3d0]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                    <span>Unlock All 5 Letters</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetSantaPuzzle}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#fecaca]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                    <span>Reset Puzzle</span>
                  </button>
                </div>
              </section>

              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      4. Direct Scene &amp; Finale Sequence Teleporter
                    </h3>
                  </div>
                  <span className="rounded-full border border-white/14 bg-white/[0.06] px-2.5 py-0.5 font-mono-num text-[10px] text-[#7dd3fc]">
                    Stage: {sleighRideStage}
                  </span>
                </div>
                <p className="text-xs text-[#cbd5e1]">
                  Jump straight into any park landmark or test the Santa Sleigh Ride &amp; 2027 Aurora Finale stages immediately.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        target: 'park-start',
                        title: 'Main Park Start',
                        sub: 'Tree Plaza · Eye-level POV',
                        accent: 'text-[#fbbf24]',
                      },
                      {
                        target: 'grand-castle',
                        title: 'Grand Castle',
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
                        title: 'North Pole Train & Palace',
                        sub: 'Train arrival → Snow slide → Party Palace',
                        accent: 'text-[#ff5a5f]',
                      },
                      {
                        target: 'movie-theater',
                        title: '3D Movie Theater Hall',
                        sub: 'Exterior Gate → VIP Seat → Big Screen',
                        accent: 'text-[#fbbf24]',
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.target}
                      type="button"
                      onClick={() => onJumpToScene(item.target)}
                      className="rf-control-btn flex flex-col items-start rounded-2xl p-3 text-left"
                    >
                      <span className={`text-xs font-semibold ${item.accent}`}>{item.title}</span>
                      <span className="mt-0.5 text-[11px] text-[#94a3b8]">{item.sub}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-[#c4b5fd]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      2027 Crystal Time Capsule &amp; Sleigh Gift-Drop Mastery
                    </h3>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#7dd3fc]">
                    {timeCapsuleEntry ? 'Letter Sealed' : 'No Letter Sealed'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onToggleTimeCapsulePreview && (
                    <button
                      type="button"
                      onClick={onToggleTimeCapsulePreview}
                      aria-pressed={timeCapsulePreviewUnlock}
                      className={`rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold ${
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
                          ? '2027 Unlock Preview: ON'
                          : 'Test Jan 1, 2027 Unlock'}
                      </span>
                    </button>
                  )}

                  {onResetTimeCapsule && timeCapsuleEntry && (
                    <button
                      type="button"
                      onClick={onResetTimeCapsule}
                      className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#fecaca]"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                      <span>Clear Sealed Letter</span>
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
                    <span>
                      Master Santa Helper: {masterSantaHelper ? 'Earned' : 'Locked'}
                    </span>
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
            </div>
          )}

          {/* TAB 3: FEATURES 5 & 6 — PERFORMANCE/QUALITY + WEATHER/SKY/FIREWORKS */}
          {activeTab === 'visuals' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      5. Live Performance &amp; Quality Mode Override
                    </h3>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#34d399]">
                    {diagnostics.fps} FPS · {diagnostics.qualityTier.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 rounded-full border border-white/12 bg-white/[0.04] p-1">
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
                        className={`rounded-full py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'border border-[#7dd3fc]/60 bg-[#7dd3fc]/22 text-[#e0f2fe]'
                            : 'border border-transparent text-[#cbd5e1] hover:text-[#f8fafc]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  <div className="rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2">
                    <p className="text-[10px] text-[#94a3b8]">Live Frame Rate</p>
                    <p className="font-mono-num text-sm font-bold text-[#34d399]">
                      {diagnostics.fps} FPS
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2">
                    <p className="text-[10px] text-[#94a3b8]">Draw Calls</p>
                    <p className="font-mono-num text-sm font-bold text-[#7dd3fc]">
                      {diagnostics.drawCalls}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2">
                    <p className="text-[10px] text-[#94a3b8]">Triangles</p>
                    <p className="font-mono-num text-sm font-bold text-[#fbbf24]">
                      {diagnostics.triangles.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2">
                    <p className="text-[10px] text-[#94a3b8]">Pixel Ratio</p>
                    <p className="font-mono-num text-sm font-bold text-[#e0f2fe]">
                      {diagnostics.pixelRatio}x
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2">
                    <p className="text-[10px] text-[#94a3b8]">Geo / Textures</p>
                    <p className="font-mono-num text-sm font-bold text-[#cbd5e1]">
                      {diagnostics.geometries} / {diagnostics.textures}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2">
                    <p className="text-[10px] text-[#94a3b8]">JS Heap Memory</p>
                    <p className="font-mono-num text-sm font-bold text-[#cbd5e1]">
                      {diagnostics.jsHeapMB !== null ? `${diagnostics.jsHeapMB} MB` : 'Browser N/A'}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3.5">
                <div className="flex items-center gap-2">
                  <CloudSnow className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#f8fafc]">
                    6. Weather, Snow &amp; Sky Atmosphere Controls
                  </h3>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#cbd5e1]">Snowfall Intensity</span>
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
                            active
                              ? 'border-white/40 bg-white/15 text-[#f8fafc]'
                              : 'text-[#cbd5e1]'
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
            </div>
          )}

          {/* TAB 4: FEATURES 7 & 8 — CREATOR GREETING CUSTOMIZER + WISH WALL / MYSTERY */}
          {activeTab === 'content' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      7. Creator &amp; 2027 Holiday Greeting Customizer
                    </h3>
                  </div>
                  {greetingSavedNotice && (
                    <span className="font-mono-num text-[11px] text-[#34d399]">
                      Saved &amp; synced to 3D Sky!
                    </span>
                  )}
                </div>

                <form onSubmit={handleSaveGreeting} className="space-y-3">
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
                      className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                    />
                  </div>

                  {/* Live Preview Card */}
                  <div className="rounded-2xl border border-[#fbbf24]/30 bg-[#050814]/75 p-3.5 text-center">
                    <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#fde68a]">
                      Upper-Sky Finale Live Preview
                    </p>
                    <p className="font-display mt-1 text-xl font-bold text-[#f8fafc]">
                      {draftGreeting.christmasTitle} {draftGreeting.newYearMessage}
                    </p>
                    <p className="mt-1 text-xs text-[#7dd3fc]">
                      Created by {draftGreeting.creatorName} ({draftGreeting.studioName})
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#94a3b8]">
                      {draftGreeting.footerNote}
                    </p>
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
                        onSaveCreatorGreeting(draftGreeting);
                        onJumpToScene('upper-wishes');
                      }}
                      className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#7dd3fc]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Preview in Upper Sky</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetGreeting}
                      className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset Defaults</span>
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gift className="h-4 w-4 text-[#ff5a5f]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      8. Wish Wall &amp; Daily Mystery Box Manager
                    </h3>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#94a3b8]">
                    {wishes.length} saved wishes
                  </span>
                </div>

                {/* Mystery Box Cooldown Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fbbf24]/25 bg-[#050814]/65 px-3.5 py-2.5 text-xs">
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

                {/* Wish Wall List */}
                {wishes.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/14 bg-[#050814]/45 px-4 py-4 text-center text-xs text-[#94a3b8]">
                    No wishes stored in localStorage right now.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {wishes.map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2 text-xs"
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

              {/* Feature 11: VR Gift & Secret Word Editor */}
              <section className="rounded-2xl border border-[#ffd166]/30 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Camera className="h-4 w-4 text-[#ffd166]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      11. VR Gift &amp; Secret Word Editor
                    </h3>
                  </div>
                  {vrGiftSavedNotice && (
                    <span className="font-mono-num text-[11px] text-[#34d399]">
                      Saved &amp; synced to Park Book!
                    </span>
                  )}
                </div>

                <form onSubmit={handleSaveVrGift} className="space-y-3">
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
                        placeholder="Golden 2027 Snow Crystal"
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
                      placeholder="Write the message revealed when the VR Gift opens..."
                      className="rf-input w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                    />
                  </div>

                  {/* Gift Type 3D Model Selector (#6) */}
                  <div>
                    <span className="mb-1.5 block text-[11px] font-medium text-[#cbd5e1]">
                      3D Gift Type Inside Box
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'golden-star', label: 'Golden Star' },
                          { id: 'aurora-crystal', label: 'Aurora Crystal' },
                          { id: 'vip-train-pass', label: 'VIP Train Pass' },
                          { id: 'secret-scroll', label: 'Secret Scroll' },
                        ] as { id: VrGiftType; label: string }[]
                      ).map((opt) => {
                        const active = draftVrGift.giftType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setDraftVrGift((p) => ({ ...p, giftType: opt.id }))
                            }
                            aria-pressed={active}
                            className={`flex min-h-[38px] items-center justify-center rounded-xl border px-2.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#67e8f9]/70 bg-[#67e8f9]/18 text-[#e0f2fe]'
                                : 'border-white/12 bg-[#050814]/65 text-[#cbd5e1] hover:bg-white/[0.06]'
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Box Color Accent Theme */}
                  <div>
                    <span className="mb-1.5 block text-[11px] font-medium text-[#cbd5e1]">
                      VR Gift Box Accent Theme
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'golden-star', label: 'Golden Star', dot: '#ffd166' },
                          { id: 'aurora-cyan', label: 'Aurora Cyan', dot: '#67e8f9' },
                          { id: 'holly-ruby', label: 'Holly Ruby', dot: '#fb7185' },
                        ] as { id: VrGiftTheme; label: string; dot: string }[]
                      ).map((opt) => {
                        const active = draftVrGift.theme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setDraftVrGift((p) => ({ ...p, theme: opt.id }))
                            }
                            aria-pressed={active}
                            className={`flex min-h-[38px] items-center justify-center gap-2 rounded-xl border px-2.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#ffd166]/65 bg-[#ffd166]/14 text-[#f8fafc]'
                                : 'border-white/12 bg-[#050814]/65 text-[#cbd5e1] hover:bg-white/[0.06]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: opt.dot }}
                            />
                            <span className="truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* One-Time vs Unlimited Claim Toggle (#8) */}
                  <div className="rounded-xl border border-white/12 bg-[#050814]/65 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-[#f8fafc]">
                          Visitor Claim Mode
                        </p>
                        <p className="text-[10px] text-[#94a3b8]">
                          Recorded claims: {vrClaimCount} visitor{vrClaimCount === 1 ? '' : 's'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { id: 'one-time', label: 'One-Time Only' },
                            { id: 'unlimited', label: 'Unlimited Replay' },
                          ] as { id: VrGiftClaimMode; label: string }[]
                        ).map((modeOpt) => {
                          const active = draftVrGift.claimMode === modeOpt.id;
                          return (
                            <button
                              key={modeOpt.id}
                              type="button"
                              onClick={() =>
                                setDraftVrGift((p) => ({ ...p, claimMode: modeOpt.id }))
                              }
                              aria-pressed={active}
                              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                                active
                                  ? 'border-[#34d399]/65 bg-[#34d399]/18 text-[#a7f3d0]'
                                  : 'border-white/15 bg-white/[0.04] text-[#cbd5e1]'
                              }`}
                            >
                              {modeOpt.label}
                            </button>
                          );
                        })}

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
                  </div>

                  {/* Multi-Stage Clue Chain Hints Editor (#1) */}
                  <div className="rounded-xl border border-white/12 bg-[#050814]/65 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#67e8f9]">
                        3-Stage Park Clue Chain Hints
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftVrGift((p) => ({
                            ...p,
                            clueChainEnabled: !p.clueChainEnabled,
                          }))
                        }
                        aria-pressed={draftVrGift.clueChainEnabled}
                        className={`rounded-full border px-3 py-0.5 text-[10px] font-semibold ${
                          draftVrGift.clueChainEnabled
                            ? 'border-[#67e8f9]/60 bg-[#67e8f9]/18 text-[#e0f2fe]'
                            : 'border-white/15 bg-white/[0.04] text-[#94a3b8]'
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
                          onSaveVrGiftConfig(draftVrGift);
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
                      onClick={handleResetVrGift}
                      className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset Default</span>
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}

          {/* TAB 4B: FEATURE 12 — MOVIE THEATER & TICKET STUDIO */}
          {activeTab === 'cinema' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-[#fbbf24]/30 bg-white/[0.03] p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      12. Movie Theater &amp; Ticket Studio
                    </h3>
                  </div>
                  {cinemaSavedNotice && (
                    <span className="font-mono-num text-[11px] text-[#34d399]">
                      Saved &amp; synced to Ticket Booth!
                    </span>
                  )}
                </div>

                {/* Live Economy Status & Quick Test Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl border border-white/10 bg-[#050814]/70 px-3 py-2 flex items-center justify-between">
                    <span className="text-[#94a3b8]">Visitor Coins</span>
                    <span className="font-mono-num font-bold text-[#fde68a]">
                      {coinsBalance} Coins
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#050814]/70 px-3 py-2 flex items-center justify-between">
                    <span className="text-[#94a3b8]">Ticket Status</span>
                    <span
                      className={`font-mono-num font-bold ${
                        movieTicket ? 'text-[#a7f3d0]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {movieTicket ? `#${movieTicket.serialCode}` : 'Not Redeemed'}
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#050814]/70 px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#94a3b8] shrink-0">Stream Type</span>
                    <span
                      className={`font-mono-num text-[11px] font-bold truncate ${
                        resolvedDraftVideo.kind === 'invalid'
                          ? 'text-[#ff5a5f]'
                          : resolvedDraftVideo.kind === 'empty'
                            ? 'text-[#fbbf24]'
                            : 'text-[#34d399]'
                      }`}
                    >
                      {resolvedDraftVideo.label}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAddTestCoins(5)}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#fbbf24]/50 bg-[#fbbf24]/15 px-3.5 text-xs font-semibold text-[#fde68a]"
                  >
                    <Coins className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>+5 Test Coins</span>
                  </button>

                  {onTriggerCoinShower && (
                    <button
                      type="button"
                      onClick={onTriggerCoinShower}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#fde047]/60 bg-gradient-to-r from-[#fbbf24]/25 to-[#f59e0b]/25 px-3.5 text-xs font-semibold text-[#fef08a]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#fde047]" aria-hidden="true" />
                      <span>Trigger Coin Shower</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onGrantFreeTicket}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#34d399]/50 bg-[#34d399]/16 px-3.5 text-xs font-semibold text-[#a7f3d0]"
                  >
                    <Ticket className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                    <span>Grant Free Ticket</span>
                  </button>

                  <button
                    type="button"
                    onClick={onRevokeTicket}
                    disabled={!movieTicket}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#fecaca] disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                    <span>Revoke Ticket</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSaveCinemaConfig(draftCinema);
                      onOpenTheaterPreview();
                    }}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[#7dd3fc]/50 bg-[#7dd3fc]/16 px-3.5 text-xs font-semibold text-[#bae6fd]"
                  >
                    <Play className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Enter 3D Movie Theater</span>
                  </button>
                </div>

                {/* Theater & Ticket Metadata Form */}
                <form onSubmit={handleSaveCinema} className="space-y-3 border-t border-white/10 pt-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Cinema / Venue Name
                      </label>
                      <input
                        type="text"
                        maxLength={48}
                        value={draftCinema.venueName}
                        onChange={(e) =>
                          setDraftCinema((p) => ({ ...p, venueName: e.target.value }))
                        }
                        className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Movie / Screening Title
                      </label>
                      <input
                        type="text"
                        maxLength={72}
                        value={draftCinema.movieTitle}
                        onChange={(e) =>
                          setDraftCinema((p) => ({ ...p, movieTitle: e.target.value }))
                        }
                        className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Showtime &amp; Date
                      </label>
                      <input
                        type="text"
                        maxLength={44}
                        value={draftCinema.showtimeDate}
                        onChange={(e) =>
                          setDraftCinema((p) => ({ ...p, showtimeDate: e.target.value }))
                        }
                        className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Hall / Seat Label
                      </label>
                      <input
                        type="text"
                        maxLength={44}
                        value={draftCinema.hallSeatLabel}
                        onChange={(e) =>
                          setDraftCinema((p) => ({ ...p, hallSeatLabel: e.target.value }))
                        }
                        className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Special Note / Subtitle
                      </label>
                      <input
                        type="text"
                        maxLength={96}
                        value={draftCinema.specialNote}
                        onChange={(e) =>
                          setDraftCinema((p) => ({ ...p, specialNote: e.target.value }))
                        }
                        className="rf-input min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#f8fafc]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Edition Badge
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={draftCinema.editionBadge}
                        onChange={(e) =>
                          setDraftCinema((p) => ({ ...p, editionBadge: e.target.value }))
                        }
                        placeholder="2027 HOLIDAY EDITION"
                        className="rf-input font-mono-num min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#bae6fd]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#cbd5e1]">
                        Coin Cost
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={draftCinema.ticketCoinCost}
                        onChange={(e) =>
                          setDraftCinema((p) => ({
                            ...p,
                            ticketCoinCost: Math.max(1, Math.min(99, Number(e.target.value) || 5)),
                          }))
                        }
                        className="rf-input font-mono-num min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#fde68a]"
                      />
                    </div>
                  </div>

                  {/* Quick Test Presets for Local ./, Cloudflare R2 HTTPS, YouTube & Title Card */}
                  <div className="rounded-xl border border-white/10 bg-[#050814]/65 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#fde68a]">
                        Quick Test Presets (Auto-Save &amp; Sync)
                      </span>
                      <span className="font-mono-num text-[10px] text-[#94a3b8]">
                        1-click source fill
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          applyCinemaPreset({
                            videoSource: './cinema.mp4',
                            editionBadge: 'LOCAL ./ PREMIERE',
                            specialNote: 'Local ./cinema.mp4 screening · Sub-path safe',
                          })
                        }
                        className="rf-control-btn rounded-full border-[#34d399]/40 bg-[#34d399]/12 px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#a7f3d0]"
                      >
                        Local ./cinema.mp4
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          applyCinemaPreset({
                            videoSource: 'https://pub-christmaspark.r2.dev/starlight-2027.mp4',
                            editionBadge: 'R2 HTTPS STREAM',
                            specialNote:
                              'Cloudflare R2 template — swap bucket URL with your .mp4 file',
                          })
                        }
                        className="rf-control-btn rounded-full border-[#7dd3fc]/40 bg-[#7dd3fc]/12 px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#bae6fd]"
                      >
                        Cloudflare R2 (.mp4)
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          applyCinemaPreset({
                            videoSource: 'https://youtu.be/aqz-KE-bpKQ',
                            editionBadge: 'YOUTUBE PREMIERE',
                            specialNote:
                              'YouTube Screening · ./song.mp3 pauses automatically during play',
                          })
                        }
                        className="rf-control-btn rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/12 px-3 py-1.5 font-mono-num text-[11px] font-semibold text-[#fde68a]"
                      >
                        YouTube URL
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          applyCinemaPreset({
                            videoSource: '',
                            editionBadge: DEFAULT_CINEMA_CONFIG.editionBadge,
                            specialNote: DEFAULT_CINEMA_CONFIG.specialNote,
                          })
                        }
                        className="rf-control-btn rounded-full px-3 py-1.5 font-mono-num text-[11px] font-medium text-[#cbd5e1]"
                      >
                        Standby Card (Empty)
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] font-medium text-[#cbd5e1]">
                        Video Source URL / Relative Path
                      </label>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono-num text-[10px] font-semibold ${
                          resolvedDraftVideo.kind === 'invalid'
                            ? 'bg-[#ff5a5f]/20 text-[#fecaca]'
                            : resolvedDraftVideo.kind === 'empty'
                              ? 'bg-[#fbbf24]/15 text-[#fde68a]'
                              : 'bg-[#34d399]/18 text-[#a7f3d0]'
                        }`}
                      >
                        Detected: {resolvedDraftVideo.label}
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={500}
                      value={draftCinema.videoSource}
                      onChange={(e) =>
                        setDraftCinema((p) => ({ ...p, videoSource: e.target.value }))
                      }
                      placeholder="./cinema.mp4 or https://pub-...r2.dev/movie.mp4 or https://youtu.be/..."
                      className="rf-input font-mono-num min-h-[40px] w-full rounded-xl border border-white/15 bg-[#050814]/80 px-3 py-2 text-xs text-[#e0f2fe]"
                    />
                    <p className="mt-1 text-[10.5px] text-[#94a3b8]">
                      Supports GitHub Pages relative paths (<code className="text-[#fde68a]">./movie.mp4</code>), HTTPS streams (Cloudflare R2 <code className="text-[#fde68a]">.mp4</code>/<code className="text-[#fde68a]">.webm</code>), or YouTube links.
                      {resolvedDraftVideo.reason ? ` — ${resolvedDraftVideo.reason}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      className="rf-cta-luminous inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] px-4 py-1.5 text-xs font-bold text-[#050814]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Theater Settings</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetCinema}
                      className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#cbd5e1]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset Defaults</span>
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}

          {/* TAB 5: FEATURES 9 & 10 — AUDIO MONITOR + GITHUB PAGES READINESS */}
          {activeTab === 'audio' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Music className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      9. Audio (./song.mp3) &amp; Sound Zone Monitor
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
                    <span>Master Music Volume</span>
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

                {/* Live Proximity Sound Zone Meters */}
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
                      className="rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#cbd5e1]">{zone.label}</span>
                        <span className="font-mono-num text-[#e0f2fe]">{zone.pct}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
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

              <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#f8fafc]">
                      10. GitHub Pages Readiness &amp; Diagnostics Check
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
                      className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-[#050814]/65 px-3 py-2 text-xs"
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
