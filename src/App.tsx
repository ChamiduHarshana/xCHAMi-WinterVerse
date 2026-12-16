import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { CinemaTheaterOverlay } from './components/CinemaTheaterOverlay';
import { CountdownLockScreen } from './components/CountdownLockScreen';
import { GlobalExperienceOverlays } from './components/GlobalExperienceOverlays';
import { LocalVoiceNoteModal } from './components/LocalVoiceNoteModal';
import { ParkErrorBoundary } from './components/ParkErrorBoundary';
import { ParkHUD } from './components/ParkHUD';
import { ParkLandingPage } from './components/ParkLandingPage';
import { ParkLoadingScreen } from './components/ParkLoadingScreen';
import { SettingsModal } from './components/SettingsModal';
import { TicketWalletModal } from './components/TicketWalletModal';
import { TimeCapsuleModal } from './components/TimeCapsuleModal';
import { VisitorLoginStep } from './components/VisitorLoginStep';
import { VrGiftScannerModal } from './components/VrGiftScannerModal';
import { useWinterversePreferences } from './context/WinterversePreferencesContext';
import type { CarillonTriggerResult } from './park/buildHolidayDelights';
import type { SleighDropHitResult } from './park/buildSleighDropChallenge';
import { ParkVRCanvas } from './park/ParkVRCanvas';
import {
  CHARACTER_PRESETS,
  DEFAULT_DIRECT_LINK_CONFIG,
  HAT_SCARF_SWATCHES,
  PASSPORT_STAMPS,
  SANTA_WORD,
  SKY_MOOD_OPTIONS,
  TELEPORT_SPOTS,
  TOTAL_CANDY_CANES,
  WEATHER_MODE_OPTIONS,
  type ActivityToast,
  type AdminSceneJumpTarget,
  type AdminWorldOverrides,
  type CameraHeightMode,
  type CharacterPersona,
  type CinemaExperienceStage,
  type CinemaReactionKind,
  type CinemaTheaterConfig,
  type CreatorGreetingConfig,
  type DirectLinkUnlockConfig,
  type ExperienceMode,
  type GhostWaypoint,
  type GraphicsQualityMode,
  type MovieTicketRecord,
  type ParkAmbiencePreset,
  type ParkAudioZoneLevels,
  type ParkCountdownConfig,
  type ParkDiagnostics,
  type ParkGreeting,
  type ParkRadarSnapshot,
  type ParkTelemetry,
  type ParkWeatherMode,
  type ParkWish,
  type PassportStampId,
  type PassportState,
  type ResolvedQualityTier,
  type ScreenVignetteTint,
  type SkyAmbience,
  type SleighRideStage,
  type TeleportSpot,
  type TimeCapsuleEntry,
  type TrainPalaceStage,
  type TrainWindowLookMode,
  type UnifiedAdminStore,
  type VrGiftConfig,
  type WalkInputState,
} from './park/types';
import {
  applyFetchedGlobalConfig,
  fetchGlobalConfigWithFallback,
} from './park/globalConfigSync';
import { parseWatchPartyHash } from './park/watchPartyHash';
import { useDirectLinkUnlock } from './park/useDirectLinkUnlock';
import { useLocalSong } from './park/useLocalSong';
import { useMicBreath } from './park/useMicBreath';
import {
  addGoldenCoins,
  awardPassportStamp,
  clearAllVrGiftClaims,
  clearTimeCapsule,
  clearVisitorRecords,
  consumeMovieTicket,
  exportVisitorsAsSingleFile,
  getVisitorVrClaimKey,
  grantAdminMovieTicket,
  importAdminConfigJson,
  isCountdownLockActive,
  isMovieTicketUnused,
  isTimeCapsuleUnlocked,
  loadActiveVisitor,
  loadAdminAccessCode,
  loadCandyQuestMastered,
  loadDailyMysteryState,
  loadGhostTrail,
  loadGoldenCoins,
  loadLuckyChestRemainingMs,
  loadMasterSantaHelper,
  loadOnboardingDismissed,
  loadPassportState,
  loadSleighQuestCompleted,
  loadTimeCapsule,
  loadUnifiedAdminStore,
  loadVisitorRecords,
  loadVrClueChainProgress,
  loadVrGiftClaims,
  markCandyQuestMastered,
  markMasterSantaHelper,
  markOnboardingDismissed,
  markSleighQuestCompleted,
  openLuckyChest,
  patchUnifiedAdminStore,
  recordVisitorVrGiftClaim,
  redeemMovieTicket,
  regenerateMovieTicketSerial,
  resetAdminAccessCode,
  resetCinemaConfig,
  resetCountdownConfig,
  resetCreatorGreetingConfig,
  resetDailyMysteryState,
  resetDirectLinkConfig,
  resetLuckyChestCooldown,
  resetMasterSantaHelper,
  resetPassportState,
  resetUnifiedAdminStoreToDefaults,
  resetVisitorDemoProgressStore,
  resetVrGiftConfig,
  revokeMovieTicket,
  saveActiveVisitor,
  saveAdminAccessCode,
  saveCinemaConfig,
  saveCountdownConfig,
  saveCreatorGreetingConfig,
  saveDirectLinkConfig,
  saveGhostTrail,
  saveTimeCapsule,
  saveVisitorRecord,
  saveVrGiftConfig,
  saveWorldOverrides,
  setActiveCinemaMovie,
  setExactGoldenCoins,
  unlockVrClueChainStage,
  type DailyMysteryState,
  type ParkVisitorRecord,
  type VrClueChainProgress,
  type VrGiftClaimRecord,
} from './park/visitorStorage';

type ViewStage = 'countdown' | 'login' | 'landing' | 'loading' | 'park';

const TOTAL_GIFTS = 5;
const WISHES_STORAGE_KEY = 'rainyfocus_park_wishes_v1';
const WEATHER_STORAGE_KEY = 'xchami_winterverse_weather_v1';
const CAMERA_HEIGHT_STORAGE_KEY = 'xchami_winterverse_cam_height_v1';
const VIGNETTE_STORAGE_KEY = 'xchami_winterverse_vignette_v1';

function loadStoredWeatherMode(): ParkWeatherMode {
  if (typeof window === 'undefined') return 'light_snow';
  try {
    const raw = window.localStorage.getItem(WEATHER_STORAGE_KEY);
    if (raw === 'light_snow' || raw === 'blizzard' || raw === 'calm_night') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'light_snow';
}

function loadStoredCameraHeightMode(): CameraHeightMode {
  if (typeof window === 'undefined') return 'walk';
  try {
    const raw = window.localStorage.getItem(CAMERA_HEIGHT_STORAGE_KEY);
    if (raw === 'walk' || raw === 'float') return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'walk';
}

function loadStoredVignetteTint(): ScreenVignetteTint {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(VIGNETTE_STORAGE_KEY);
    if (
      raw === 'auto' ||
      raw === 'gel' ||
      raw === 'frost' ||
      raw === 'amber' ||
      raw === 'aurora' ||
      raw === 'off'
    ) {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'auto';
}

function sanitizeHexAccent(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned;
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned}`;
  return undefined;
}

function parseGreetingFromUrl(): ParkGreeting | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    let to = (params.get('to') || '').trim().slice(0, 28);
    let from = (params.get('from') || '').trim().slice(0, 28);
    let note = (params.get('note') || '').trim().slice(0, 140);
    let wish = (params.get('wish') || '').trim().slice(0, 120);
    let accent = sanitizeHexAccent(params.get('accent'));
    if (!to && !from && !note && !wish && window.location.hash.includes('?')) {
      const hashQuery = window.location.hash.split('?')[1];
      const hParams = new URLSearchParams(hashQuery);
      to = (hParams.get('to') || '').trim().slice(0, 28);
      from = (hParams.get('from') || '').trim().slice(0, 28);
      note = (hParams.get('note') || '').trim().slice(0, 140);
      wish = (hParams.get('wish') || '').trim().slice(0, 120);
      accent = sanitizeHexAccent(hParams.get('accent')) || accent;
    }
    if (!to && !from && !note && !wish) return null;
    return {
      recipient: to,
      sender: from,
      note: note || undefined,
      wish: wish || undefined,
      accent,
    };
  } catch {
    return null;
  }
}

function loadStoredWishes(): ParkWish[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WISHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ParkWish =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.text === 'string' &&
          typeof item.createdAt === 'number',
      )
      .slice(0, 6);
  } catch {
    return [];
  }
}

function parseDeepLinkFromUrl(): {
  view: 'park' | 'movie-hall' | 'home';
  spotId?: string;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    let viewRaw = (params.get('view') || '').trim().toLowerCase();
    let spotRaw = (params.get('spot') || '').trim();
    if (!viewRaw && window.location.hash.includes('?')) {
      const hParams = new URLSearchParams(window.location.hash.split('?')[1]);
      viewRaw = (hParams.get('view') || '').trim().toLowerCase();
      spotRaw = (hParams.get('spot') || '').trim();
    }
    if (viewRaw === 'park' || viewRaw === 'movie-hall' || viewRaw === 'home') {
      const validSpot = TELEPORT_SPOTS.find((s) => s.id === spotRaw)?.id;
      return {
        view: viewRaw,
        spotId: validSpot || undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredWishes(wishes: ParkWish[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(wishes.slice(0, 6)));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export default function App() {
  const {
    quietMode,
    toggleQuietMode,
    retroWireframe,
    toggleRetroWireframe,
    t,
  } = useWinterversePreferences();
  const [initialAdminStore] = useState(() => loadUnifiedAdminStore());
  const [adminLastSavedAt, setAdminLastSavedAt] = useState<string | null>(
    initialAdminStore.lastSavedAt,
  );
  const [countdownConfig, setCountdownConfig] = useState<ParkCountdownConfig>(
    () => initialAdminStore.countdown,
  );
  const [directLinkConfig, setDirectLinkConfig] = useState<DirectLinkUnlockConfig>(
    () => initialAdminStore.directLink || DEFAULT_DIRECT_LINK_CONFIG,
  );
  const [adminAccessCode, setAdminAccessCode] = useState<string>(() => loadAdminAccessCode());
  const [isPreviewingCountdown, setIsPreviewingCountdown] = useState(false);
  const [isBootLoading, setIsBootLoading] = useState(true);
  const [bootCycleKey, setBootCycleKey] = useState(0);
  const [viewStage, setViewStage] = useState<ViewStage>(() =>
    isCountdownLockActive(initialAdminStore.countdown, false) ? 'countdown' : 'login',
  );
  const [parkMounted, setParkMounted] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [hasVisitedPark, setHasVisitedPark] = useState(false);

  const initialVisitor = loadActiveVisitor();
  const [persona, setPersona] = useState<CharacterPersona>(() => {
    const base = CHARACTER_PRESETS[0];
    if (!initialVisitor?.hatScarfColor) return base;
    const matched = HAT_SCARF_SWATCHES.find((sw) => sw.color === initialVisitor.hatScarfColor);
    return matched
      ? { ...base, hatScarfColor: matched.color, hatScarfHex: matched.hex }
      : base;
  });
  const [isCharacterModalOpen, setIsCharacterModalOpen] = useState(false);
  const [isExploring, setIsExploring] = useState(false);

  const [skyAmbience, setSkyAmbience] = useState<SkyAmbience>(
    initialAdminStore.world.skyAmbience,
  );
  const [ambiencePreset, setAmbiencePreset] = useState<ParkAmbiencePreset>(
    initialAdminStore.world.ambiencePreset,
  );
  const [weatherMode, setWeatherMode] = useState<ParkWeatherMode>(() => loadStoredWeatherMode());
  const [cameraHeightMode, setCameraHeightMode] = useState<CameraHeightMode>(() =>
    loadStoredCameraHeightMode(),
  );
  const [vignetteTint, setVignetteTint] = useState<ScreenVignetteTint>(() =>
    loadStoredVignetteTint(),
  );
  const [hasTossedSnowball, setHasTossedSnowball] = useState(false);
  const [qualityMode, setQualityMode] = useState<GraphicsQualityMode>(
    initialAdminStore.world.qualityMode,
  );
  const [resolvedQuality, setResolvedQuality] = useState<ResolvedQualityTier>('high');
  const [fps, setFps] = useState(60);
  const [sfxEnabled, setSfxEnabled] = useState(initialAdminStore.world.sfxEnabled);
  const [collectedGiftIds, setCollectedGiftIds] = useState<string[]>([]);
  const [santaLetterSlots, setSantaLetterSlots] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);

  const [visitorName, setVisitorName] = useState(initialVisitor?.name || '');
  const [visitorPhone, setVisitorPhone] = useState(initialVisitor?.phone || '');
  const [visitorRecords, setVisitorRecords] = useState<ParkVisitorRecord[]>(() =>
    loadVisitorRecords(),
  );

  const [greeting, setGreeting] = useState<ParkGreeting | null>(() => parseGreetingFromUrl());
  const [wishes, setWishes] = useState<ParkWish[]>(() => loadStoredWishes());
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isWishModalOpen, setIsWishModalOpen] = useState(false);
  const [isGreetingCardOpen, setIsGreetingCardOpen] = useState(false);
  const [isGiantGiftRevealOpen, setIsGiantGiftRevealOpen] = useState(false);

  const [spotSantaTrigger, setSpotSantaTrigger] = useState(0);
  const [watchSantaArrivalTrigger, setWatchSantaArrivalTrigger] = useState(0);
  const [resetViewTrigger, setResetViewTrigger] = useState(0);
  const [pointerLockTrigger, setPointerLockTrigger] = useState(0);
  const [fireworksTrigger, setFireworksTrigger] = useState(0);
  const [resetHuntTrigger, setResetHuntTrigger] = useState(0);
  const [captureRequestCounter, setCaptureRequestCounter] = useState(0);
  const [santaDropTrigger, setSantaDropTrigger] = useState(0);
  const [openDoorTrigger, setOpenDoorTrigger] = useState(0);
  const [enterRoomTrigger, setEnterRoomTrigger] = useState(0);
  const [exitRoomTrigger, setExitRoomTrigger] = useState(0);
  const [openGiantGiftTrigger, setOpenGiantGiftTrigger] = useState(0);
  const [letterHintTrigger, setLetterHintTrigger] = useState(0);
  const [resetCastlePuzzleTrigger, setResetCastlePuzzleTrigger] = useState(0);
  const [startSleighRideTrigger, setStartSleighRideTrigger] = useState(0);
  const [ascendUpperTrigger, setAscendUpperTrigger] = useState(0);
  const [ascendStarSummitTrigger, setAscendStarSummitTrigger] = useState(0);
  const [collectSkyStarTrigger, setCollectSkyStarTrigger] = useState(0);
  const [placeTreeStarTrigger, setPlaceTreeStarTrigger] = useState(0);
  const [returnFromAuroraTrigger, setReturnFromAuroraTrigger] = useState(0);
  const [sleighSwoopTrigger, setSleighSwoopTrigger] = useState(0);
  const [hasChristmasStar, setHasChristmasStar] = useState(false);
  const [treeStarCrowned, setTreeStarCrowned] = useState(false);
  const [sleighPortalUnlocked, setSleighPortalUnlocked] = useState(() => loadSleighQuestCompleted());
  const [openMysteryGiftTrigger, setOpenMysteryGiftTrigger] = useState(0);
  const [throwSnowballTrigger, setThrowSnowballTrigger] = useState(0);
  const [feedReindeerTrigger, setFeedReindeerTrigger] = useState(0);
  const [contextInteractTrigger, setContextInteractTrigger] = useState(0);
  const [snowGlobeActive, setSnowGlobeActive] = useState(false);
  const [snowSwirlTrigger, setSnowSwirlTrigger] = useState(0);
  const [toggleTelescopeTrigger, setToggleTelescopeTrigger] = useState(0);
  const [captureSelfieTrigger, setCaptureSelfieTrigger] = useState(0);
  const [postcardIsSelfie, setPostcardIsSelfie] = useState(false);
  const [isPostOfficeOpen, setIsPostOfficeOpen] = useState(false);
  const [isBoardingPassOpen, setIsBoardingPassOpen] = useState(false);
  const [isWorkshopBlueprintOpen, setIsWorkshopBlueprintOpen] = useState(false);
  const [isPassportModalOpen, setIsPassportModalOpen] = useState(false);
  const [passportState, setPassportState] = useState<PassportState>(() => loadPassportState());
  const passportStateRef = useRef(passportState);
  passportStateRef.current = passportState;
  const [passportStampTrigger, setPassportStampTrigger] = useState(0);
  const [initialGhostTrail] = useState<GhostWaypoint[]>(() => loadGhostTrail());
  const [candyMastered, setCandyMastered] = useState(() => loadCandyQuestMastered());
  const [showOnboardingTip, setShowOnboardingTip] = useState(() => !loadOnboardingDismissed());
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [sleighRideStage, setSleighRideStage] = useState<SleighRideStage>('idle');
  const [trainPalaceStage, setTrainPalaceStage] = useState<TrainPalaceStage>('inactive');
  const [trainWindowLookMode, setTrainWindowLookMode] = useState<TrainWindowLookMode>('ahead');
  const [trainLookRequest, setTrainLookRequest] = useState<{
    id: number;
    mode: 'left' | 'ahead' | 'right';
  } | null>(null);
  const [isReturnChoiceOpen, setIsReturnChoiceOpen] = useState(false);
  const [summonTrainTrigger, setSummonTrainTrigger] = useState(0);
  const [boardTrainTrigger, setBoardTrainTrigger] = useState(0);
  const [disembarkTrainTrigger, setDisembarkTrainTrigger] = useState(0);
  const [boardReturnTrainTrigger, setBoardReturnTrainTrigger] = useState(0);
  const [disembarkParkTrigger, setDisembarkParkTrigger] = useState(0);
  const [resetTrainPalaceTrigger, setResetTrainPalaceTrigger] = useState(0);
  const [wishReleaseRequest, setWishReleaseRequest] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const [teleportRequest, setTeleportRequest] = useState<{
    id: number;
    spot: TeleportSpot;
  } | null>(null);

  const [isCapturing, setIsCapturing] = useState(false);
  const [postcardUrl, setPostcardUrl] = useState<string | null>(null);

  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [gyroNotice, setGyroNotice] = useState<string | null>(null);
  const [activityToast, setActivityToast] = useState<ActivityToast | null>(null);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);

  // Secret Admin Mode state (triggered by silent Admin code or chamidu / 1975)
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [snowIntensity, setSnowIntensity] = useState<number>(
    initialAdminStore.world.snowIntensity,
  );
  const [festiveLightingBoost, setFestiveLightingBoost] = useState<boolean>(
    initialAdminStore.world.festiveLightingBoost,
  );
  const [luckyChestEnabled, setLuckyChestEnabled] = useState<boolean>(
    initialAdminStore.world.luckyChestEnabled,
  );
  const [coinDropMultiplier, setCoinDropMultiplier] = useState<number>(
    initialAdminStore.world.coinDropMultiplier,
  );
  const [retryWebglTrigger, setRetryWebglTrigger] = useState(0);
  const [creatorGreeting, setCreatorGreeting] = useState<CreatorGreetingConfig>(
    () => initialAdminStore.creatorGreeting,
  );
  const [vrGiftConfig, setVrGiftConfig] = useState<VrGiftConfig>(() => initialAdminStore.vrGift);
  const [vrGiftClaims, setVrGiftClaims] = useState<Record<string, VrGiftClaimRecord>>(() =>
    loadVrGiftClaims(),
  );
  const [clueProgress, setClueProgress] = useState<VrClueChainProgress>(() =>
    loadVrClueChainProgress(),
  );
  const [isVrGiftModalOpen, setIsVrGiftModalOpen] = useState(false);
  const [timeCapsuleEntry, setTimeCapsuleEntry] = useState<TimeCapsuleEntry | null>(() =>
    loadTimeCapsule(),
  );
  const [isTimeCapsuleOpen, setIsTimeCapsuleOpen] = useState(false);
  const [adminCapsulePreviewUnlock, setAdminCapsulePreviewUnlock] = useState(false);
  const [masterSantaHelper, setMasterSantaHelper] = useState(() => loadMasterSantaHelper());
  const [coinsBalance, setCoinsBalance] = useState<number>(
    () => initialAdminStore.economy.coinsBalance,
  );
  const [coinStreak, setCoinStreak] = useState(0);
  const [luckyChestReady, setLuckyChestReady] = useState(() => loadLuckyChestRemainingMs() <= 0);
  const [coinShowerTrigger, setCoinShowerTrigger] = useState(0);
  const [movieTicket, setMovieTicket] = useState<MovieTicketRecord | null>(
    () => initialAdminStore.economy.movieTicket,
  );
  const admittedCinemaSerialRef = useRef<string | null>(null);
  const [hasActiveHallAdmission, setHasActiveHallAdmission] = useState(false);
  const [cinemaConfig, setCinemaConfig] = useState<CinemaTheaterConfig>(
    () => initialAdminStore.cinema,
  );
  const [isTicketWalletOpen, setIsTicketWalletOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [ticketWalletSource, setTicketWalletSource] = useState<'home' | 'park-booth'>('home');
  const [cinemaStage, setCinemaStage] = useState<CinemaExperienceStage>('inactive');
  const [ticketGateDeniedOpen, setTicketGateDeniedOpen] = useState(false);
  const [enterCinemaTheaterTrigger, setEnterCinemaTheaterTrigger] = useState(0);
  const [exitCinemaTheaterTrigger, setExitCinemaTheaterTrigger] = useState(0);
  const [verifyTicketGateTrigger, setVerifyTicketGateTrigger] = useState(0);
  const [sitAssignedSeatTrigger, setSitAssignedSeatTrigger] = useState(0);
  const [standUpSeatTrigger, setStandUpSeatTrigger] = useState(0);
  const [switchCinemaSeatTrigger, setSwitchCinemaSeatTrigger] = useState(0);
  const [activeCinemaSeatIndex, setActiveCinemaSeatIndex] = useState(0);
  const [activeCinemaSeatLabel, setActiveCinemaSeatLabel] = useState<string | undefined>(undefined);
  const [cinemaReactionRequest, setCinemaReactionRequest] = useState<{
    id: number;
    emoji: CinemaReactionKind;
  } | null>(null);
  const [cinemaSnackTrigger, setCinemaSnackTrigger] = useState<{
    id: number;
    kind: 'cocoa' | 'popcorn';
  } | null>(null);
  const [carillonNoteTrigger, setCarillonNoteTrigger] = useState<{
    id: number;
    noteIndex: number;
  } | null>(null);
  const [dropSleighGiftTrigger, setDropSleighGiftTrigger] = useState(0);
  const [replaySleighDropTrigger, setReplaySleighDropTrigger] = useState(0);
  const [mysteryState, setMysteryState] = useState<DailyMysteryState>(() =>
    loadDailyMysteryState(),
  );
  const [diagnostics, setDiagnostics] = useState<ParkDiagnostics>({
    fps: 60,
    qualityTier: 'high',
    pixelRatio: 1,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    jsHeapMB: null,
  });
  const [audioZones, setAudioZones] = useState<ParkAudioZoneLevels>({
    fireProximity: 0,
    castleProximity: 0,
    trainProximity: 0,
    iceGlideSpeed: 0,
  });
  const [adminSceneJump, setAdminSceneJump] = useState<{
    id: number;
    target: AdminSceneJumpTarget;
  } | null>(null);
  const [resetMysteryCooldownTrigger, setResetMysteryCooldownTrigger] = useState(0);
  const [testSfxCue, setTestSfxCue] = useState<{
    id: number;
    cue: 'bells' | 'chime' | 'fireworks' | 'fanfare';
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const recoveryTimerRef = useRef<number | null>(null);
  const starCrownChoiceTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);
  const wishCounterRef = useRef(0);
  const teleportCounterRef = useRef(0);
  const adminJumpCounterRef = useRef(0);
  const testCueCounterRef = useRef(0);
  const trainLookCounterRef = useRef(0);
  const carillonCounterRef = useRef(0);
  const cinemaActionCounterRef = useRef(0);
  const lastCoinCollectedAtRef = useRef(0);
  const coinStreakRef = useRef(0);
  const coinStreakExpiryTimerRef = useRef<number | null>(null);
  const hasShownInviteWelcomeRef = useRef(false);
  const cinemaReturnDestRef = useRef<'home' | 'park'>('home');

  const [telemetry, setTelemetry] = useState<ParkTelemetry>({
    headingDeg: 0,
    distanceFromTree: 14.5,
    santaVisibleOverhead: false,
    santaPhase: 'circling',
    inGiftRoom: false,
    nearSecretDoor: false,
    secretDoorOpen: false,
    nearGiantGift: false,
    giantGiftOpened: false,
    sleighRideStage: 'idle',
    onIceRink: false,
    nearMysteryGift: false,
    mysteryGiftOpenedToday: false,
    mysteryPerkActive: false,
    nearSnowballGame: false,
    nearWishWall: false,
    nearReindeerFeed: false,
    treatsFedCount: 0,
    nearPostOffice: false,
    nearTelescope: false,
    nearFireplace: false,
    nearClockTower: false,
    clockCelebrating: false,
    nearCocoaStall: false,
    cocoaWarmthActive: false,
    nearSleighPortal: false,
    sleighPortalUnlocked: loadSleighQuestCompleted(),
    telescopeActive: false,
    snowGlobeActive: false,
    niceCertified: false,
    candyCanesCollected: 0,
    totalCandyCanes: TOTAL_CANDY_CANES,
    candyMastered: loadCandyQuestMastered(),
  });

  const [radarData, setRadarData] = useState<ParkRadarSnapshot>({
    playerX: 0,
    playerZ: 14.5,
    headingDeg: 0,
    gifts: [],
    letterDrops: [],
    secretDoorUnlocked: false,
    inGiftRoom: false,
    santaDrop: { active: false, x: 0, z: 0 },
    santa: { x: 21.5, z: -13.5, phase: 'circling' },
  });

  const walkInputRef = useRef<WalkInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    moveX: 0,
    moveY: 0,
  });

  const song = useLocalSong();
  const micBreath = useMicBreath();

  const timeCapsuleSealed = Boolean(timeCapsuleEntry);
  const timeCapsuleUnlocked = isTimeCapsuleUnlocked(
    timeCapsuleEntry,
    adminCapsulePreviewUnlock,
  );

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('to');
      url.searchParams.delete('from');
      url.searchParams.delete('note');
      url.searchParams.delete('wish');
      url.searchParams.delete('accent');
      const sender = (greeting?.sender || visitorName).trim();
      const wishText = (greeting?.wish || greeting?.note || '').trim();
      if (greeting?.recipient?.trim()) url.searchParams.set('to', greeting.recipient.trim());
      if (sender) url.searchParams.set('from', sender);
      if (wishText) url.searchParams.set('wish', wishText);
      if (greeting?.accent) url.searchParams.set('accent', greeting.accent);
      return url.toString();
    } catch {
      return '';
    }
  }, [greeting, visitorName]);

  const showActivityToast = useCallback((message: string, durationMs = 3600) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    toastIdRef.current += 1;
    setActivityToast({ id: toastIdRef.current, message });
    toastTimerRef.current = window.setTimeout(() => {
      setActivityToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  const directLink = useDirectLinkUnlock({
    directLinkAdUrl: directLinkConfig.directLinkAdUrl,
    directLinkAdUrl2: directLinkConfig.directLinkAdUrl2,
    directLinkAdUrl3: directLinkConfig.directLinkAdUrl3,
    activeOnLanding: !isBootLoading && viewStage === 'landing',
    onStepCredited: (_ads, unlocked, message) => {
      showActivityToast(
        unlocked ? '🎉 Lifetime Park Access Unlocked (3/3)!' : `✨ ${message}`,
        unlocked ? 4600 : 3200,
      );
    },
  });

  const isParkAccessUnlocked =
    !directLinkConfig.requireUnlockForPark ||
    directLink.progress.lifetimeParkUnlocked ||
    isAdminMode;

  const showRecoveryNotice = useCallback((message: string, durationMs = 5200) => {
    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
    setRecoveryNotice(message);
    recoveryTimerRef.current = window.setTimeout(() => {
      setRecoveryNotice(null);
      recoveryTimerRef.current = null;
    }, durationMs);
  }, []);

  const syncAdminSavedTimestamp = useCallback(() => {
    setAdminLastSavedAt(loadUnifiedAdminStore().lastSavedAt);
  }, []);

  const [globalSyncStatusLabel, setGlobalSyncStatusLabel] = useState<string>(
    'Auto-syncing global config...',
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [networkSyncIssue, setNetworkSyncIssue] = useState<'offline' | 'slow' | null>(null);
  const [isRetryingSync, setIsRetryingSync] = useState(false);
  const [syncBannerDismissed, setSyncBannerDismissed] = useState(false);

  const [isVoiceNoteOpen, setIsVoiceNoteOpen] = useState(false);
  const [voiceNoteUrl, setVoiceNoteUrl] = useState<string | null>(null);
  const [voiceNoteDurationSec, setVoiceNoteDurationSec] = useState(0);
  const voiceNoteUrlRef = useRef<string | null>(null);

  const pendingDeepLinkRef = useRef<{
    view: 'park' | 'movie-hall' | 'home';
    spotId?: string;
  } | null>(parseDeepLinkFromUrl());
  const quietAudioPausedRef = useRef(false);

  const isAdminModeRef = useRef(false);
  const isVipPreLoginRef = useRef(false);
  const viewStageRef = useRef<ViewStage>(viewStage);
  viewStageRef.current = viewStage;

  const applySharedStoreState = useCallback((s: UnifiedAdminStore) => {
    setCountdownConfig(s.countdown);
    setDirectLinkConfig(s.directLink || DEFAULT_DIRECT_LINK_CONFIG);
    setCinemaConfig(s.cinema);
    setCreatorGreeting(s.creatorGreeting);
    setVrGiftConfig(s.vrGift);
    setSkyAmbience(s.world.skyAmbience);
    setAmbiencePreset(s.world.ambiencePreset);
    setQualityMode(s.world.qualityMode);
    setSfxEnabled(s.world.sfxEnabled);
    setSnowIntensity(s.world.snowIntensity);
    setFestiveLightingBoost(s.world.festiveLightingBoost);
    setLuckyChestEnabled(s.world.luckyChestEnabled);
    setCoinDropMultiplier(s.world.coinDropMultiplier);
    setAdminLastSavedAt(s.lastSavedAt);

    if (!isAdminModeRef.current && !isVipPreLoginRef.current) {
      const locked = isCountdownLockActive(s.countdown, false);
      if (locked && viewStageRef.current === 'login') {
        setViewStage('countdown');
      } else if (!locked && viewStageRef.current === 'countdown') {
        setViewStage('login');
      }
    }
  }, []);

  const syncGlobalConfigFromRemote = useCallback(
    async (forceEvenIfAdmin = false) => {
      if (!forceEvenIfAdmin && isAdminModeRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setNetworkSyncIssue('offline');
        setGlobalSyncStatusLabel('Offline — local cache active');
        return;
      }
      const slowTimer = window.setTimeout(() => {
        setNetworkSyncIssue((prev) => prev || 'slow');
      }, 3500);
      try {
        const res = await fetchGlobalConfigWithFallback();
        window.clearTimeout(slowTimer);
        if (!res.ok) {
          setGlobalSyncStatusLabel('Local defaults active');
          setNetworkSyncIssue('slow');
          return;
        }
        if (!forceEvenIfAdmin && isAdminModeRef.current) return;
        const applied = applyFetchedGlobalConfig(res.payload);
        applySharedStoreState(applied);
        const sourceText =
          res.source === 'gist-api'
            ? 'Synced via GitHub Gist API'
            : res.source === 'gist-raw'
              ? 'Synced via GitHub Gist CDN'
              : 'Synced via ./winterverse-config.json';
        setGlobalSyncStatusLabel(sourceText);
        setNetworkSyncIssue(null);
      } catch {
        window.clearTimeout(slowTimer);
        setNetworkSyncIssue(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'slow');
      }
    },
    [applySharedStoreState],
  );

  // Fetch global config on initial app load & monitor online/offline connectivity
  useEffect(() => {
    void syncGlobalConfigFromRemote(false);
    const handleOnline = () => {
      setIsOnline(true);
      setNetworkSyncIssue(null);
      setSyncBannerDismissed(false);
      void syncGlobalConfigFromRemote(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setNetworkSyncIssue('offline');
      setSyncBannerDismissed(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncGlobalConfigFromRemote]);

  // Preload Movie Hall showcase images cleanly in background during initial loading
  useEffect(() => {
    const movies = cinemaConfig.movies || [];
    const preloaded: HTMLImageElement[] = [];
    movies.forEach((slot) => {
      const src = slot?.posterImage?.trim();
      if (!src) return;
      const img = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.src = src;
      preloaded.push(img);
    });
    return () => {
      preloaded.length = 0;
    };
  }, [cinemaConfig.movies]);

  const handleRetrySync = useCallback(async () => {
    setIsRetryingSync(true);
    setSyncBannerDismissed(false);
    try {
      await syncGlobalConfigFromRemote(false);
    } finally {
      setIsRetryingSync(false);
    }
  }, [syncGlobalConfigFromRemote]);

  const handleSaveVoiceNote = useCallback((blobUrl: string, durationSec: number) => {
    if (voiceNoteUrlRef.current && voiceNoteUrlRef.current !== blobUrl) {
      URL.revokeObjectURL(voiceNoteUrlRef.current);
    }
    voiceNoteUrlRef.current = blobUrl;
    setVoiceNoteUrl(blobUrl);
    setVoiceNoteDurationSec(durationSec);
  }, []);

  const handleDeleteVoiceNote = useCallback(() => {
    if (voiceNoteUrlRef.current) {
      URL.revokeObjectURL(voiceNoteUrlRef.current);
      voiceNoteUrlRef.current = null;
    }
    setVoiceNoteUrl(null);
    setVoiceNoteDurationSec(0);
  }, []);

  useEffect(() => {
    return () => {
      if (voiceNoteUrlRef.current) {
        URL.revokeObjectURL(voiceNoteUrlRef.current);
        voiceNoteUrlRef.current = null;
      }
    };
  }, []);

  // Coordinate Quiet Mode with audio playback without mutating user's saved volume slider
  useEffect(() => {
    if (quietMode) {
      quietAudioPausedRef.current = true;
      song.pauseForExternalMedia();
    } else if (quietAudioPausedRef.current) {
      quietAudioPausedRef.current = false;
      song.resumeAfterExternalMedia();
    }
  }, [quietMode, song]);

  // Global keyboard shortcuts: 'Q' for Instant Quiet Mode + Konami sequence for Retro Wireframe
  useEffect(() => {
    const KONAMI = [
      'arrowup',
      'arrowup',
      'arrowdown',
      'arrowdown',
      'arrowleft',
      'arrowright',
      'arrowleft',
      'arrowright',
      'b',
      'a',
    ];
    let konamiIdx = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const activeEl = document.activeElement as HTMLElement | null;
      const isTextInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable ||
        activeEl?.tagName === 'INPUT' ||
        activeEl?.tagName === 'TEXTAREA' ||
        activeEl?.tagName === 'SELECT';
      if (isTextInput) return;

      const keyLower = (e.key || '').toLowerCase();
      if (keyLower === 'q' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleQuietMode();
        return;
      }

      if (keyLower === KONAMI[konamiIdx]) {
        konamiIdx += 1;
        if (konamiIdx === KONAMI.length) {
          konamiIdx = 0;
          toggleRetroWireframe();
          showActivityToast(
            !retroWireframe
              ? '👾 Secret Retro Wireframe Mode Unlocked!'
              : '✨ Restored Standard 3D Park Shaders',
            3200,
          );
        }
      } else {
        konamiIdx = keyLower === KONAMI[0] ? 1 : 0;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleQuietMode, toggleRetroWireframe, retroWireframe, showActivityToast]);

  const handleTriggerRetroEasterEgg = useCallback(() => {
    toggleRetroWireframe();
    showActivityToast(
      !retroWireframe
        ? '👾 Secret Retro Wireframe Mode Unlocked!'
        : '✨ Restored Standard 3D Park Shaders',
      3200,
    );
  }, [toggleRetroWireframe, retroWireframe, showActivityToast]);

  const grantStamp = useCallback(
    (stampId: PassportStampId) => {
      if (passportStateRef.current.stamps[stampId]) return;
      const res = awardPassportStamp(passportStateRef.current, stampId);
      if (!res.newlyEarned) return;
      passportStateRef.current = res.next;
      setPassportState(res.next);
      setPassportStampTrigger((c) => c + 1);
      const meta = PASSPORT_STAMPS.find((s) => s.id === stampId);
      const earnedNow = PASSPORT_STAMPS.filter((s) => Boolean(res.next.stamps[s.id])).length;
      showActivityToast(
        `Passport Stamped: ${meta?.title || stampId} (${earnedNow}/8)`,
        3400,
      );
    },
    [showActivityToast],
  );

  useEffect(() => {
    const onWindowError = (event: ErrorEvent) => {
      if (event.message && /ResizeObserver|Script error/i.test(event.message)) return;
      showRecoveryNotice('Recovered from a minor browser hiccup — park controls ready.');
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;
      const text = reason instanceof Error ? reason.message : String(reason || '');
      if (/AbortError|NotAllowedError/i.test(text)) return;
      showRecoveryNotice('Background action recovered smoothly.');
    };
    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    return () => {
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
      }
      if (starCrownChoiceTimerRef.current !== null) {
        window.clearTimeout(starCrownChoiceTimerRef.current);
      }
    };
  }, [showRecoveryNotice]);

  const handleBeginEnterPark = useCallback(() => {
    song.unlockPlay();
    setParkMounted(true);
    setIsCharacterModalOpen(false);
    setIsExploring(false);
    setViewStage('loading');
  }, [song]);

  const handleLoadingFinished = useCallback(() => {
    setViewStage('park');
    setHasVisitedPark(true);
    setIsExploring(true);
    if (greeting && !hasShownInviteWelcomeRef.current) {
      hasShownInviteWelcomeRef.current = true;
      showActivityToast(
        greeting.sender
          ? `Special park greeting from ${greeting.sender} — banner glowing ahead!`
          : 'Welcome to your personalized Christmas Park!',
        4600,
      );
    } else {
      showActivityToast(
        'Find 5 Golden Gifts, tap the sky for sparkles, or send a wish lantern!',
        4200,
      );
    }
  }, [greeting, showActivityToast]);

  const handleQuickStart = useCallback(() => {
    song.unlockPlay();
    setParkMounted(true);
    setIsCharacterModalOpen(false);
    handleLoadingFinished();
  }, [song, handleLoadingFinished]);

  const handleLoginSuccess = useCallback(
    ({
      name,
      phone,
      hatScarfColor,
      hatScarfHex,
    }: {
      name: string;
      phone: string;
      hatScarfColor: string;
      hatScarfHex: number;
    }) => {
      const cleanName = name.trim().slice(0, 48);
      const cleanPhone = phone.trim().slice(0, 24);
      const nextPersona: CharacterPersona = {
        ...persona,
        hatScarfColor,
        hatScarfHex,
      };
      setPersona(nextPersona);
      setVisitorName(cleanName);
      setVisitorPhone(cleanPhone);
      saveActiveVisitor({
        name: cleanName,
        phone: cleanPhone,
        hatScarfColor,
      });
      const updated = saveVisitorRecord({ name: cleanName, phone: cleanPhone, persona: nextPersona });
      setVisitorRecords(updated);
      song.unlockPlay();
      setViewStage('landing');
      void syncGlobalConfigFromRemote(false);
    },
    [persona, song, syncGlobalConfigFromRemote],
  );

  const handleLoginContinueAsGuest = useCallback(() => {
    setVisitorName('');
    setVisitorPhone('');
    saveActiveVisitor(null);
    song.unlockPlay();
    setViewStage('landing');
    void syncGlobalConfigFromRemote(false);
  }, [song, syncGlobalConfigFromRemote]);

  const handleUnlockVipAccess = useCallback(() => {
    isVipPreLoginRef.current = true;
    setIsPreviewingCountdown(false);
    setViewStage('landing');
    song.unlockPlay();
    showActivityToast(
      'VIP Pre-Login unlocked! Welcome to Christmas Park VR.',
      3800,
    );
  }, [song, showActivityToast]);

  const handleAdminLogin = useCallback(() => {
    isAdminModeRef.current = true;
    setIsAdminMode(true);
    setIsPreviewingCountdown(false);
    setIsAdminPanelOpen(true);
    setVisitorName((prev) => (prev.trim() ? prev : 'Chamidu'));
    setViewStage((prev) => (prev === 'countdown' ? 'landing' : prev));
    song.unlockPlay();
  }, [song]);

  const handleSaveCountdownConfig = useCallback(
    (next: ParkCountdownConfig) => {
      const saved = saveCountdownConfig(next);
      setCountdownConfig(saved);
      syncAdminSavedTimestamp();
      showActivityToast('Countdown & VIP Pre-Login settings saved.', 2600);
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleResetCountdownConfig = useCallback(() => {
    const reset = resetCountdownConfig();
    setCountdownConfig(reset);
    syncAdminSavedTimestamp();
    showActivityToast('Countdown restored to December 23 (00:00) default.', 2600);
  }, [showActivityToast, syncAdminSavedTimestamp]);

  const handleSaveDirectLinkConfig = useCallback(
    (next: DirectLinkUnlockConfig) => {
      const saved = saveDirectLinkConfig(next);
      setDirectLinkConfig(saved);
      syncAdminSavedTimestamp();
      showActivityToast(
        saved.directLinkAdUrl || saved.directLinkAdUrl2 || saved.directLinkAdUrl3
          ? 'Direct Link URLs (1–3) & 3-Step Gate saved!'
          : 'Direct Link Gate settings saved.',
        2800,
      );
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleResetDirectLinkConfig = useCallback(() => {
    const reset = resetDirectLinkConfig();
    setDirectLinkConfig(reset);
    syncAdminSavedTimestamp();
    showActivityToast('Direct Link settings restored to defaults.', 2600);
  }, [showActivityToast, syncAdminSavedTimestamp]);

  const handleResetAllVisitorDemoState = useCallback(() => {
    resetVisitorDemoProgressStore();
    directLink.resetProgress();
    setCoinsBalance(0);
    setCoinStreak(0);
    setMovieTicket(null);
    admittedCinemaSerialRef.current = null;
    setHasActiveHallAdmission(false);
    setCollectedGiftIds([]);
    setSantaLetterSlots([false, false, false, false, false]);
    setMysteryState(loadDailyMysteryState());
    setPassportState(loadPassportState());
    setVrGiftClaims(loadVrGiftClaims());
    setClueProgress(loadVrClueChainProgress());
    setMasterSantaHelper(false);
    setTimeCapsuleEntry(null);
    setCandyMastered(false);
    setSleighPortalUnlocked(false);
    setHasChristmasStar(false);
    setTreeStarCrowned(false);
    setLuckyChestReady(true);
    setShowOnboardingTip(true);
    setOnboardingStep(0);
    syncAdminSavedTimestamp();
    showActivityToast(
      'Visitor demo state reset (0/3 unlock, coins & ticket cleared — GitHub Gist & tokens untouched).',
      3800,
    );
  }, [directLink, showActivityToast, syncAdminSavedTimestamp]);

  const handleSaveAdminAccessCode = useCallback(
    (nextCode: string) => {
      const saved = saveAdminAccessCode(nextCode);
      setAdminAccessCode(saved);
      syncAdminSavedTimestamp();
      showActivityToast('Admin access code saved locally.', 2400);
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleResetAdminAccessCode = useCallback(() => {
    const reset = resetAdminAccessCode();
    setAdminAccessCode(reset);
    syncAdminSavedTimestamp();
    showActivityToast('Admin access code restored to 1975.', 2400);
  }, [showActivityToast, syncAdminSavedTimestamp]);

  const handlePreviewCountdownScreen = useCallback(() => {
    setIsAdminPanelOpen(false);
    setIsPreviewingCountdown(true);
    setViewStage('countdown');
  }, []);

  const handleExitCountdownPreview = useCallback(() => {
    setIsPreviewingCountdown(false);
    setViewStage('landing');
    setIsAdminPanelOpen(true);
  }, []);

  const handleCountdownReached = useCallback(() => {
    setViewStage((prev) => (prev === 'countdown' ? 'login' : prev));
  }, []);

  const handleEnterFromLanding = useCallback(
    (mode: 'enter' | 'quick') => {
      if (!isParkAccessUnlocked) {
        showActivityToast(t('directLinkGateBlockedNotice'), 3800);
        return;
      }
      if (mode === 'quick') {
        handleQuickStart();
      } else {
        handleBeginEnterPark();
      }
    },
    [isParkAccessUnlocked, handleQuickStart, handleBeginEnterPark, showActivityToast, t],
  );

  const handleExportVisitors = useCallback(() => {
    const ok = exportVisitorsAsSingleFile(visitorRecords);
    if (ok) {
      showActivityToast(
        `Exported ${visitorRecords.length} visitor ${visitorRecords.length === 1 ? 'entry' : 'entries'} to christmas-park-visitors.json`,
        3600,
      );
    } else {
      showActivityToast('Could not trigger file download in this browser.', 3200);
    }
  }, [visitorRecords, showActivityToast]);

  const handleSelectPersona = useCallback(
    (next: CharacterPersona) => {
      setPersona(next);
      if (visitorName.trim() || visitorPhone.trim()) {
        saveActiveVisitor({
          name: visitorName,
          phone: visitorPhone,
          hatScarfColor: next.hatScarfColor,
        });
      }
    },
    [visitorName, visitorPhone],
  );

  const handleEnterParkFromModal = useCallback(() => {
    setIsCharacterModalOpen(false);
    setIsExploring(true);
    song.unlockPlay();
  }, [song]);

  const handleReturnHome = useCallback(() => {
    micBreath.disableMic();
    setIsExploring(false);
    setIsCharacterModalOpen(false);
    setIsInviteModalOpen(false);
    setIsWishModalOpen(false);
    setIsGreetingCardOpen(false);
    setIsGiantGiftRevealOpen(false);
    setIsBoardingPassOpen(false);
    setIsReturnChoiceOpen(false);
    setIsWorkshopBlueprintOpen(false);
    setIsPassportModalOpen(false);
    setIsPostOfficeOpen(false);
    setIsTimeCapsuleOpen(false);
    setIsTicketWalletOpen(false);
    setIsSettingsModalOpen(false);
    setTicketGateDeniedOpen(false);
    admittedCinemaSerialRef.current = null;
    setHasActiveHallAdmission(false);
    setCinemaStage('inactive');
    setExitCinemaTheaterTrigger((c) => c + 1);
    song.resumeAfterExternalMedia();
    setSnowGlobeActive(false);
    setPostcardUrl(null);
    if (starCrownChoiceTimerRef.current !== null) {
      window.clearTimeout(starCrownChoiceTimerRef.current);
      starCrownChoiceTimerRef.current = null;
    }
    setHasChristmasStar(false);
    setTreeStarCrowned(false);
    setTrainPalaceStage('inactive');
    setTrainWindowLookMode('ahead');
    setResetTrainPalaceTrigger((c) => c + 1);
    setPointerLocked(false);
    setViewStage('landing');
  }, [micBreath, song]);

  const handleRefreshExperience = useCallback(() => {
    micBreath.disableMic();
    if (typeof document !== 'undefined' && document.pointerLockElement && typeof document.exitPointerLock === 'function') {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore pointer lock exit errors in restricted iframes
      }
    }
    setIsExploring(false);
    setIsCapturing(false);
    setIsCharacterModalOpen(false);
    setIsInviteModalOpen(false);
    setIsWishModalOpen(false);
    setIsGreetingCardOpen(false);
    setIsGiantGiftRevealOpen(false);
    setIsBoardingPassOpen(false);
    setIsReturnChoiceOpen(false);
    setIsWorkshopBlueprintOpen(false);
    setIsPassportModalOpen(false);
    setIsPostOfficeOpen(false);
    setIsTimeCapsuleOpen(false);
    setIsTicketWalletOpen(false);
    setIsSettingsModalOpen(false);
    setIsVrGiftModalOpen(false);
    setIsVoiceNoteOpen(false);
    setIsAdminPanelOpen(false);
    setTicketGateDeniedOpen(false);
    admittedCinemaSerialRef.current = null;
    setHasActiveHallAdmission(false);
    setCinemaStage('inactive');
    setExitCinemaTheaterTrigger((c) => c + 1);
    setSnowGlobeActive(false);
    setPostcardUrl(null);
    if (starCrownChoiceTimerRef.current !== null) {
      window.clearTimeout(starCrownChoiceTimerRef.current);
      starCrownChoiceTimerRef.current = null;
    }
    setHasChristmasStar(false);
    setTreeStarCrowned(false);
    setTrainPalaceStage('inactive');
    setTrainWindowLookMode('ahead');
    setResetTrainPalaceTrigger((c) => c + 1);
    setPointerLocked(false);
    setParkMounted(false);
    setSceneReady(false);
    song.reinitialize();
    setViewStage((prev) => (prev === 'park' || prev === 'loading' ? 'landing' : prev));
    setBootCycleKey((k) => k + 1);
    setIsBootLoading(true);
    void syncGlobalConfigFromRemote(false);
  }, [micBreath, song, syncGlobalConfigFromRemote]);

  const handleGiftCollected = useCallback(
    (giftId: string, giftLabel: string) => {
      setCollectedGiftIds((prev) => {
        if (prev.includes(giftId)) return prev;
        const next = [...prev, giftId];
        if (next.length >= TOTAL_GIFTS) {
          showActivityToast(
            `All ${TOTAL_GIFTS} Golden Gifts Found! Tree Celebration Active`,
            5600,
          );
        } else {
          showActivityToast(
            `Found ${giftLabel} (${next.length} / ${TOTAL_GIFTS})`,
            3400,
          );
        }
        return next;
      });
    },
    [showActivityToast],
  );

  const handleBellChimed = useCallback(
    (_bellIndex: number, label?: string) => {
      showActivityToast(label || 'Tree ornament chimed!', 2100);
    },
    [showActivityToast],
  );

  const handleLetterCollected = useCallback(
    (letter: string, _letterId: string) => {
      setSantaLetterSlots((prev) => {
        const targetIdx = SANTA_WORD.findIndex((ch, idx) => ch === letter && !prev[idx]);
        if (targetIdx === -1) return prev;
        const next = [...prev];
        next[targetIdx] = true;
        const count = next.filter(Boolean).length;
        if (count >= SANTA_WORD.length) {
          showActivityToast(
            'S-A-N-T-A complete! The Secret Castle Door is now unlocked!',
            5200,
          );
        } else {
          showActivityToast(
            `Collected letter "${letter}" for S-A-N-T-A (${count}/${SANTA_WORD.length})`,
            3400,
          );
        }
        return next;
      });
    },
    [showActivityToast],
  );

  const handleSecretDoorOpened = useCallback(() => {
    const res = unlockVrClueChainStage('castleBookFound');
    if (res.newlyUnlocked) setClueProgress(res.next);
    showActivityToast('Secret Castle Gift Room unlocked — step inside!', 4200);
  }, [showActivityToast]);

  const handleSecretDoorLockedNotice = useCallback(() => {
    showActivityToast('Collect all 5 S-A-N-T-A letter gifts to unlock the Secret Castle Door!', 4000);
  }, [showActivityToast]);

  const handleGiantGiftOpened = useCallback(() => {
    markSleighQuestCompleted();
    setSleighPortalUnlocked(true);
    setIsGiantGiftRevealOpen(true);
    const cleanName = visitorName.trim() || greeting?.recipient?.trim() || '';
    showActivityToast(
      cleanName
        ? `Merry Christmas, ${cleanName}! Giant Castle Gift opened!`
        : 'Merry Christmas! Giant Castle Gift opened!',
      5600,
    );
  }, [visitorName, greeting, showActivityToast]);

  const handleReplayCastleMystery = useCallback(() => {
    if (starCrownChoiceTimerRef.current !== null) {
      window.clearTimeout(starCrownChoiceTimerRef.current);
      starCrownChoiceTimerRef.current = null;
    }
    setIsGiantGiftRevealOpen(false);
    setHasChristmasStar(false);
    setTreeStarCrowned(false);
    setSantaLetterSlots([false, false, false, false, false]);
    setResetCastlePuzzleTrigger((c) => c + 1);
    showActivityToast('Castle S-A-N-T-A mystery reset — watch Santa drop new letters!', 4000);
  }, [showActivityToast]);

  const handleBoardSleighRide = useCallback(() => {
    setIsGiantGiftRevealOpen(false);
    setSnowGlobeActive(false);
    setIsWorkshopBlueprintOpen(false);
    setIsPassportModalOpen(false);
    setIsBoardingPassOpen(true);
  }, []);

  const handleLaunchSleighFromBoardingPass = useCallback(() => {
    setIsBoardingPassOpen(false);
    setStartSleighRideTrigger((c) => c + 1);
    showActivityToast("Boarding Pass verified — Santa's sleigh descends through the open roof!", 4400);
  }, [showActivityToast]);

  const handleAscendUpper = useCallback(() => {
    setAscendUpperTrigger((c) => c + 1);
    showActivityToast('Ascending higher above the Aurora into tranquil starlight...', 4200);
  }, [showActivityToast]);

  const handleAscendStarSummit = useCallback(() => {
    setAscendStarSummitTrigger((c) => c + 1);
    showActivityToast('Soaring higher toward the Celestial Christmas Star...', 4200);
  }, [showActivityToast]);

  const handleCollectSkyStar = useCallback(() => {
    setCollectSkyStarTrigger((c) => c + 1);
  }, []);

  const handleSkyStarCollected = useCallback(() => {
    setHasChristmasStar(true);
    showActivityToast('Christmas Star collected! Returning to Giant Tree Plaza...', 4400);
  }, [showActivityToast]);

  const handlePlaceStarOnTree = useCallback(() => {
    if (starCrownChoiceTimerRef.current !== null) {
      window.clearTimeout(starCrownChoiceTimerRef.current);
      starCrownChoiceTimerRef.current = null;
    }
    setIsReturnChoiceOpen(false);
    setPlaceTreeStarTrigger((c) => c + 1);
    showActivityToast('Watch the Christmas Star levitate up to the Giant Tree peak!', 4400);
  }, [showActivityToast]);

  const handleTreeStarCrowned = useCallback(() => {
    setTreeStarCrowned(true);
    setHasChristmasStar(false);
    showActivityToast('The Giant Christmas Tree shines with the Celestial Star!', 5000);
    if (starCrownChoiceTimerRef.current !== null) {
      window.clearTimeout(starCrownChoiceTimerRef.current);
    }
    starCrownChoiceTimerRef.current = window.setTimeout(() => {
      starCrownChoiceTimerRef.current = null;
      setIsReturnChoiceOpen(true);
    }, 3800);
  }, [showActivityToast]);

  const handleReturnFromAurora = useCallback(() => {
    setReturnFromAuroraTrigger((c) => c + 1);
    showActivityToast(
      'Descending smoothly back through the clouds to your starting point...',
      4400,
    );
  }, [showActivityToast]);

  const handleSleighRideStageChange = useCallback(
    (stage: SleighRideStage) => {
      setSleighRideStage(stage);
      if (stage === 'park_tour') {
        showActivityToast("Rising straight through the open roof over the illuminated Christmas Park!", 4400);
      } else if (stage === 'ascending') {
        showActivityToast('Climbing above the clouds into the Aurora Sky...', 4200);
      } else if (stage === 'aurora_2027') {
        markSleighQuestCompleted();
        setSleighPortalUnlocked(true);
        showActivityToast(
          'Welcome to 2027! Enjoy the Aurora Borealis view — press Go to ascend higher.',
          5600,
        );
      } else if (stage === 'upper_greeting') {
        markSleighQuestCompleted();
        setSleighPortalUnlocked(true);
        showActivityToast(
          `${creatorGreeting.christmasTitle} — ${creatorGreeting.creatorName} (${creatorGreeting.studioName})`,
          5600,
        );
      } else if (stage === 'ascending_star') {
        showActivityToast('Climbing above the sky wishes to reach the Celestial Star...', 4200);
      } else if (stage === 'star_summit') {
        markSleighQuestCompleted();
        setSleighPortalUnlocked(true);
        showActivityToast(
          'Celestial Starlight Summit reached! Tap the glowing star or press Take Christmas Star.',
          5600,
        );
      }
    },
    [creatorGreeting, showActivityToast],
  );

  const handleSleighRideCompleted = useCallback(() => {
    markSleighQuestCompleted();
    setSleighPortalUnlocked(true);
    setIsReturnChoiceOpen(true);
    showActivityToast(
      hasChristmasStar
        ? 'Landed at Tree Plaza with the Christmas Star! Place it on the Giant Tree or board the North Pole Train.'
        : 'Landed back at Tree Plaza! Choose Exit or accept Santa’s North Pole Train Ticket.',
      5200,
    );
  }, [hasChristmasStar, showActivityToast]);

  const handleSummonTrain = useCallback(() => {
    song.unlockPlay();
    if (starCrownChoiceTimerRef.current !== null) {
      window.clearTimeout(starCrownChoiceTimerRef.current);
      starCrownChoiceTimerRef.current = null;
    }
    setIsReturnChoiceOpen(false);
    setSummonTrainTrigger((c) => c + 1);
    showActivityToast(
      'Listen for the whistle — North Pole Express is arriving right behind you!',
      4400,
    );
  }, [song, showActivityToast]);

  const handleBoardTrain = useCallback(() => {
    song.unlockPlay();
    setTrainWindowLookMode('ahead');
    setBoardTrainTrigger((c) => c + 1);
    showActivityToast(
      'All aboard! Enjoy your cozy window seat straight to the Movie Hall...',
      4600,
    );
  }, [song, showActivityToast]);

  const handleTrainLook = useCallback((mode: 'left' | 'ahead' | 'right') => {
    trainLookCounterRef.current += 1;
    setTrainWindowLookMode(mode);
    setTrainLookRequest({ id: trainLookCounterRef.current, mode });
  }, []);

  const handleDisembarkTrain = useCallback(() => {
    song.unlockPlay();
    setDisembarkTrainTrigger((c) => c + 1);
    showActivityToast(
      'Stepping off right beside the North Pole Movie Hall entrance!',
      4400,
    );
  }, [song, showActivityToast]);

  const handleBoardReturnTrain = useCallback(() => {
    song.resumeAfterExternalMedia();
    song.unlockPlay();
    setTicketGateDeniedOpen(false);
    admittedCinemaSerialRef.current = null;
    setHasActiveHallAdmission(false);
    setTrainWindowLookMode('ahead');
    setBoardReturnTrainTrigger((c) => c + 1);
    showActivityToast(
      'All aboard! Returning along the snowy tracks to Christmas Park Plaza...',
      4400,
    );
  }, [song, showActivityToast]);

  const handleDisembarkParkTrain = useCallback(() => {
    song.unlockPlay();
    setDisembarkParkTrigger((c) => c + 1);
    showActivityToast(
      'Stepping back into Christmas Park VR! All park attractions are open.',
      4000,
    );
  }, [song, showActivityToast]);

  const handleTrainPalaceStageChange = useCallback(
    (nextStage: TrainPalaceStage) => {
      setTrainPalaceStage(nextStage);
      if (nextStage === 'train_waiting' || nextStage === 'train_ride') {
        const res = unlockVrClueChainStage('cabinTrackFound');
        if (res.newlyUnlocked) {
          setClueProgress(res.next);
        }
      }
      if (nextStage === 'train_waiting') {
        showActivityToast('The North Pole Express has arrived! Tap Board North Pole Train.', 4500);
      } else if (nextStage === 'movie_hall_stop') {
        showActivityToast(
          'Arrived beside the Movie Hall! Tap Get Off at Movie Hall to enter.',
          5200,
        );
      } else if (nextStage === 'movie_hall_docked') {
        showActivityToast(
          'Welcome to the North Pole Movie Hall! Step inside to view movies & claim your ticket.',
          6000,
        );
      } else if (nextStage === 'park_return_stop') {
        showActivityToast(
          'Back at 3D Park Station! Tap Step Off into 3D Park to explore.',
          5200,
        );
      } else if (nextStage === 'park_docked') {
        showActivityToast(
          'Welcome back to Christmas Park Plaza! Board again anytime from Plaza Station.',
          4200,
        );
      }
    },
    [showActivityToast],
  );

  const handleSleighSwoop = useCallback(() => {
    setSleighSwoopTrigger((c) => c + 1);
  }, []);

  const handleEnterSleighPortal = useCallback(() => {
    setIsGiantGiftRevealOpen(false);
    setSnowGlobeActive(false);
    setStartSleighRideTrigger((c) => c + 1);
    showActivityToast("Entering the Aurora Sleigh Portal — Santa's sleigh is arriving!", 4200);
  }, [showActivityToast]);

  const handleClockCelebrated = useCallback(() => {
    const res = unlockVrClueChainStage('clockTowerFound');
    if (res.newlyUnlocked) {
      setClueProgress(res.next);
    }
    showActivityToast(
      vrGiftConfig.clueChainEnabled
        ? 'Midnight 2027 Clock Chimes! Clue 1 unlocked: follow starlight northwest to the pine grove!'
        : 'Midnight 2027 Celebration! Clock tower chimes & golden sparkles!',
      4800,
    );
  }, [vrGiftConfig.clueChainEnabled, showActivityToast]);

  const handleCocoaWarmth = useCallback(() => {
    showActivityToast('Spiced Hot Cocoa — warming up with cozy winter glow!', 3600);
  }, [showActivityToast]);

  const handleLetterHint = useCallback(
    (message: string) => {
      showActivityToast(message, 4000);
    },
    [showActivityToast],
  );

  const handleApplyGreeting = useCallback(
    (nextGreeting: ParkGreeting | null) => {
      setGreeting(nextGreeting);
      if (nextGreeting) {
        showActivityToast(
          nextGreeting.recipient
            ? `3D Holiday Card updated for ${nextGreeting.recipient}!`
            : '3D Holiday Card updated on the South Promenade!',
          3400,
        );
      } else {
        showActivityToast('3D Greeting Banner cleared.', 2200);
      }
    },
    [showActivityToast],
  );

  const handleReleaseWish = useCallback(
    (rawText: string, rawAuthor?: string) => {
      const text = rawText.trim().slice(0, 60);
      if (!text) return;
      const author = (rawAuthor ?? visitorName).trim().slice(0, 28) || undefined;
      wishCounterRef.current += 1;
      setWishReleaseRequest({ id: wishCounterRef.current, text });

      setWishes((prev) => {
        const filtered = prev.filter((w) => w.text !== text);
        const next: ParkWish[] = [
          { id: `${Date.now()}-${wishCounterRef.current}`, text, author, createdAt: Date.now() },
          ...filtered,
        ].slice(0, 6);
        saveStoredWishes(next);
        return next;
      });

      showActivityToast(`Wish sky lantern released & etched on the Wish Wall: "${text}"`, 4000);
    },
    [visitorName, showActivityToast],
  );

  const handleClearWishes = useCallback(() => {
    setWishes([]);
    saveStoredWishes([]);
    showActivityToast('Cleared saved wish history.', 2200);
  }, [showActivityToast]);

  const handleSantaDropLaunched = useCallback(
    (message: string) => {
      showActivityToast(message, 4200);
    },
    [showActivityToast],
  );

  const handleSantaDropOpened = useCallback(
    (message: string) => {
      showActivityToast(message, 4800);
    },
    [showActivityToast],
  );

  const handleSantaPhaseNotice = useCallback(
    (message: string) => {
      showActivityToast(message, 4500);
    },
    [showActivityToast],
  );

  const handleMysteryGiftOpened = useCallback(
    (firstTimeToday: boolean) => {
      setMysteryState(loadDailyMysteryState());
      if (firstTimeToday) {
        showActivityToast(
          'Daily Mystery Gift unlocked! Starlight Aura & sparkling skate trail active!',
          4800,
        );
      } else {
        showActivityToast(
          'Today’s Daily Mystery Gift already unwrapped — come back tomorrow!',
          3400,
        );
      }
    },
    [showActivityToast],
  );

  const handleSnowballBurst = useCallback(
    (targetLabel: string) => {
      setHasTossedSnowball(true);
      showActivityToast(`${targetLabel} sparkled with winter magic!`, 2400);
    },
    [showActivityToast],
  );

  const handleReindeerFed = useCallback(
    (count: number) => {
      showActivityToast(
        `Shared a crisp winter carrot treat with the reindeer! (${count} fed)`,
        3000,
      );
    },
    [showActivityToast],
  );

  const handleWishWallSelected = useCallback(() => {
    setIsWishModalOpen(true);
  }, []);

  const handleNiceScanned = useCallback(() => {
    showActivityToast('100% NICE LIST — Certified Festive Spirit!', 4200);
  }, [showActivityToast]);

  const handleCandyCollected = useCallback(
    (result: { id: string; count: number; total: number; complete: boolean }) => {
      if (result.complete) {
        markCandyQuestMastered();
        setCandyMastered(true);
        showActivityToast(
          `All ${result.total} Golden Candy Canes found! Golden Sparkle Aura unlocked!`,
          5200,
        );
      } else {
        showActivityToast(
          `Found Golden Candy Cane (${result.count} / ${result.total})`,
          3000,
        );
      }
    },
    [showActivityToast],
  );

  const handleSteppingStoneChimed = useCallback(
    (_stepIndex: number, melodyComplete: boolean) => {
      if (melodyComplete) {
        showActivityToast('Musical Stepping Stones melody complete! Sparkles unleashed!', 3800);
      }
    },
    [showActivityToast],
  );

  const handleTelescopeChange = useCallback(
    (active: boolean) => {
      if (active) {
        showActivityToast('Castle Balcony Telescope — locked onto Santa’s sleigh!', 3200);
      }
    },
    [showActivityToast],
  );

  const handleToggleSnowGlobe = useCallback(() => {
    setSnowGlobeActive((prev) => {
      const next = !prev;
      showActivityToast(
        next
          ? 'Snow Globe Pocket View — drag to orbit, tap Swirl Snow!'
          : 'Returned to First-Person Park View',
        3200,
      );
      return next;
    });
  }, [showActivityToast]);

  const handleSnowSwirl = useCallback(() => {
    setSnowSwirlTrigger((c) => c + 1);
    showActivityToast('Swirling snow flurry inside the crystal dome!', 2200);
  }, [showActivityToast]);

  const handleToggleCameraHeightMode = useCallback(() => {
    setCameraHeightMode((prev) => {
      const next: CameraHeightMode = prev === 'walk' ? 'float' : 'walk';
      try {
        window.localStorage.setItem(CAMERA_HEIGHT_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      showActivityToast(
        next === 'float'
          ? 'Float View active — gliding above the expanded 3D Park!'
          : 'Walk View restored — strolling on snow!',
        2400,
      );
      return next;
    });
  }, [showActivityToast]);

  const handleSelectVignetteTint = useCallback(
    (next: ScreenVignetteTint) => {
      setVignetteTint(next);
      try {
        window.localStorage.setItem(VIGNETTE_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      showActivityToast(`Edge vignette tint: ${next.toUpperCase()}`, 2000);
    },
    [showActivityToast],
  );

  const handleAdvanceOnboarding = useCallback(() => {
    setOnboardingStep((prev) => {
      if (prev >= 2) {
        markOnboardingDismissed();
        setShowOnboardingTip(false);
        return prev;
      }
      return prev + 1;
    });
  }, []);

  const handleDismissOnboarding = useCallback(() => {
    markOnboardingDismissed();
    setShowOnboardingTip(false);
  }, []);

  const handleResetHunt = useCallback(() => {
    setCollectedGiftIds([]);
    setResetHuntTrigger((c) => c + 1);
    showActivityToast('Golden Gift Hunt reset — 5 gifts hidden in the park!', 3200);
  }, [showActivityToast]);

  const handleSelectSkyAmbience = useCallback(
    (mode: SkyAmbience) => {
      setSkyAmbience(mode);
      const saved = saveWorldOverrides({ skyAmbience: mode });
      setAdminLastSavedAt(saved.lastSavedAt);
      const opt = SKY_MOOD_OPTIONS.find((item) => item.id === mode);
      showActivityToast(`Sky & Weather Sync: ${opt?.label || mode}`, 2400);
    },
    [showActivityToast],
  );

  const handleToggleSkyAmbience = useCallback(() => {
    setSkyAmbience((prev) => {
      const next: SkyAmbience = prev === 'aurora' ? 'starry' : 'aurora';
      const saved = saveWorldOverrides({ skyAmbience: next });
      setAdminLastSavedAt(saved.lastSavedAt);
      showActivityToast(
        next === 'aurora' ? 'Aurora Sky activated' : 'Starry Night sky restored',
        2400,
      );
      return next;
    });
  }, [showActivityToast]);

  const handleSelectAmbiencePreset = useCallback(
    (preset: ParkAmbiencePreset) => {
      setAmbiencePreset(preset);
      const saved = saveWorldOverrides({ ambiencePreset: preset });
      setAdminLastSavedAt(saved.lastSavedAt);
      const label =
        preset === 'cozy'
          ? 'Cozy Ambience: warm fireside & gentle snowfall'
          : preset === 'festive'
            ? 'Festive Ambience: bright lights & brisk snowfall'
            : 'Quiet Ambience: calm moonlight & soft snow';
      showActivityToast(label, 2500);
    },
    [showActivityToast],
  );

  const handleSelectWeatherMode = useCallback(
    (mode: ParkWeatherMode) => {
      setWeatherMode(mode);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(WEATHER_STORAGE_KEY, mode);
        } catch {
          // Ignore storage write errors
        }
      }
      const opt = WEATHER_MODE_OPTIONS.find((item) => item.id === mode);
      showActivityToast(`Weather Intensity: ${opt?.label || mode}`, 2400);
    },
    [showActivityToast],
  );

  const handleQualityResolved = useCallback((tier: ResolvedQualityTier, measuredFps: number) => {
    setResolvedQuality(tier);
    setFps(measuredFps);
  }, []);

  const handleSelectQualityMode = useCallback(
    (mode: GraphicsQualityMode) => {
      setQualityMode(mode);
      const saved = saveWorldOverrides({ qualityMode: mode });
      setAdminLastSavedAt(saved.lastSavedAt);
      const label =
        mode === 'auto'
          ? 'Graphics Quality: Auto Adaptive (60 FPS target)'
          : mode === 'smooth'
            ? 'Graphics Quality: Smooth Performance'
            : mode === 'high'
              ? 'Graphics Quality: Balanced High'
              : 'Graphics Quality: Ultra Detail';
      showActivityToast(label, 2400);
    },
    [showActivityToast],
  );

  const handleTeleport = useCallback(
    (spot: TeleportSpot) => {
      teleportCounterRef.current += 1;
      setTeleportRequest({ id: teleportCounterRef.current, spot });
      showActivityToast(`Arrived at ${spot.label}`, 2400);
    },
    [showActivityToast],
  );

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      const saved = saveWorldOverrides({ sfxEnabled: next });
      setAdminLastSavedAt(saved.lastSavedAt);
      showActivityToast(next ? 'Park sound effects on' : 'Park sound effects muted', 2000);
      return next;
    });
  }, [showActivityToast]);

  const handleChangeSnowIntensity = useCallback((val: number) => {
    const saved = saveWorldOverrides({ snowIntensity: val });
    setSnowIntensity(saved.world.snowIntensity);
    setAdminLastSavedAt(saved.lastSavedAt);
  }, []);

  const handleToggleFestiveLightingBoost = useCallback(() => {
    setFestiveLightingBoost((prev) => {
      const next = !prev;
      const saved = saveWorldOverrides({ festiveLightingBoost: next });
      setAdminLastSavedAt(saved.lastSavedAt);
      return next;
    });
  }, []);

  const handleToggleLuckyChestEnabled = useCallback(() => {
    setLuckyChestEnabled((prev) => {
      const next = !prev;
      const saved = saveWorldOverrides({ luckyChestEnabled: next });
      setAdminLastSavedAt(saved.lastSavedAt);
      showActivityToast(
        next ? 'Lucky Coin Chest enabled in 3D Park.' : 'Lucky Coin Chest hidden in 3D Park.',
        2400,
      );
      return next;
    });
  }, [showActivityToast]);

  const handleChangeCoinDropMultiplier = useCallback(
    (mult: number) => {
      const saved = saveWorldOverrides({ coinDropMultiplier: mult });
      setCoinDropMultiplier(saved.world.coinDropMultiplier);
      setAdminLastSavedAt(saved.lastSavedAt);
      showActivityToast(
        `Sky Coin Drop Rate set to ${saved.world.coinDropMultiplier}x!`,
        2200,
      );
    },
    [showActivityToast],
  );

  const handleCapturePostcard = useCallback(() => {
    setIsCapturing(true);
    setPostcardIsSelfie(false);
    // Allow two animation frames so HUD unmounts completely before WebGL capture
    globalThis.requestAnimationFrame(() => {
      globalThis.requestAnimationFrame(() => {
        setCaptureRequestCounter((c) => c + 1);
      });
    });
  }, []);

  const handleCaptureSelfie = useCallback(() => {
    setIsCapturing(true);
    setPostcardIsSelfie(true);
    globalThis.requestAnimationFrame(() => {
      globalThis.requestAnimationFrame(() => {
        setCaptureSelfieTrigger((c) => c + 1);
      });
    });
  }, []);

  const handlePostcardCaptured = useCallback(
    (dataUrl: string, isSelfie?: boolean) => {
      setIsCapturing(false);
      setPostcardIsSelfie(Boolean(isSelfie));
      if (dataUrl) {
        setPostcardUrl(dataUrl);
      } else {
        showActivityToast('Could not capture snapshot in this browser.', 3000);
      }
    },
    [showActivityToast],
  );

  const handleToggleGyro = useCallback(async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      setGyroNotice(null);
      return;
    }

    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in globalThis)) {
      setGyroNotice('Gyro VR unavailable on this device — drag or use FPS Look instead.');
      globalThis.setTimeout(() => setGyroNotice(null), 3500);
      return;
    }

    const DOE = (
      globalThis as unknown as {
        DeviceOrientationEvent?: {
          requestPermission?: () => Promise<'granted' | 'denied'>;
        };
      }
    ).DeviceOrientationEvent;

    if (DOE && typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setGyroEnabled(true);
          setGyroNotice(null);
        } else {
          setGyroNotice('Motion permission declined — drag to look around.');
          globalThis.setTimeout(() => setGyroNotice(null), 3500);
        }
      } catch {
        setGyroNotice('Gyro VR requires HTTPS/mobile sensors — drag to look around.');
        globalThis.setTimeout(() => setGyroNotice(null), 3500);
      }
      return;
    }

    setGyroEnabled(true);
    setGyroNotice(null);
  }, [gyroEnabled]);

  const handleGyroFallback = useCallback((msg: string) => {
    setGyroEnabled(false);
    setGyroNotice(msg);
    globalThis.setTimeout(() => setGyroNotice(null), 3500);
  }, []);

  // Admin Panel Feature Handlers (Features 1–10)
  const handleClearVisitors = useCallback(() => {
    clearVisitorRecords();
    setVisitorRecords([]);
    showActivityToast('Visitor log cleared from browser storage.', 2600);
  }, [showActivityToast]);

  const handleToggleSantaLetter = useCallback((slotIndex: number) => {
    setSantaLetterSlots((prev) => {
      const next = [...prev];
      next[slotIndex] = !next[slotIndex];
      return next;
    });
  }, []);

  const handleUnlockAllLetters = useCallback(() => {
    setSantaLetterSlots([true, true, true, true, true]);
    showActivityToast('All 5 S-A-N-T-A letters unlocked! Secret Castle Door is ready.', 3200);
  }, [showActivityToast]);

  const handleEnterParkAsAdmin = useCallback(() => {
    song.unlockPlay();
    setIsAdminPanelOpen(false);
    setParkMounted(true);
    setHasVisitedPark(true);
    setIsCharacterModalOpen(false);
    setIsExploring(true);
    setViewStage('park');
  }, [song]);

  const handleSwitchMode = useCallback(
    (mode: ExperienceMode) => {
      song.unlockPlay();
      if (mode === 'park') {
        setPointerLocked(false);
        setParkMounted(true);
        setHasVisitedPark(true);
        setIsCharacterModalOpen(false);
        setIsExploring(true);
        setCinemaStage('inactive');
        setViewStage('park');
        return;
      }
      // mode === 'cinema'
      setPointerLocked(false);
      setParkMounted(true);
      setHasVisitedPark(true);
      setIsCharacterModalOpen(false);
      setIsExploring(true);
      setViewStage('park');
      window.setTimeout(() => {
        adminJumpCounterRef.current += 1;
        setAdminSceneJump({ id: adminJumpCounterRef.current, target: 'movie-theater' });
      }, 160);
    },
    [song],
  );

  const handleJumpToScene = useCallback(
    (target: AdminSceneJumpTarget) => {
      song.unlockPlay();
      setIsAdminPanelOpen(false);

      setParkMounted(true);
      setHasVisitedPark(true);
      setIsCharacterModalOpen(false);
      setIsGiantGiftRevealOpen(false);
      setIsReturnChoiceOpen(false);
      setSnowGlobeActive(false);
      setIsExploring(true);
      setViewStage('park');

      if (starCrownChoiceTimerRef.current !== null) {
        window.clearTimeout(starCrownChoiceTimerRef.current);
        starCrownChoiceTimerRef.current = null;
      }

      if (target === 'movie-theater') {
        cinemaReturnDestRef.current = viewStage === 'park' ? 'park' : 'home';
        setTicketGateDeniedOpen(false);
      } else {
        setCinemaStage('inactive');
        setTicketGateDeniedOpen(false);
      }

      if (target === 'secret-gift-room') {
        setSantaLetterSlots([true, true, true, true, true]);
      } else if (
        target === 'sleigh-finale' ||
        target === 'aurora-2027' ||
        target === 'upper-wishes' ||
        target === 'star-summit' ||
        target === 'north-pole-train-palace'
      ) {
        markSleighQuestCompleted();
        setSleighPortalUnlocked(true);
        if (target === 'sleigh-finale') {
          setHasChristmasStar(false);
          setTreeStarCrowned(false);
        }
      }

      adminJumpCounterRef.current += 1;
      setAdminSceneJump({ id: adminJumpCounterRef.current, target });
    },
    [song, viewStage],
  );

  const handleSaveCreatorGreeting = useCallback(
    (config: CreatorGreetingConfig) => {
      const saved = saveCreatorGreetingConfig(config);
      setCreatorGreeting(saved);
      syncAdminSavedTimestamp();
      showActivityToast('Creator & 2027 holiday greeting saved.', 2600);
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleResetCreatorGreeting = useCallback(() => {
    const reset = resetCreatorGreetingConfig();
    setCreatorGreeting(reset);
    syncAdminSavedTimestamp();
    showActivityToast('Creator greeting restored to defaults.', 2400);
  }, [showActivityToast, syncAdminSavedTimestamp]);

  const handleSaveVrGiftConfig = useCallback(
    (config: VrGiftConfig) => {
      const saved = saveVrGiftConfig(config);
      setVrGiftConfig(saved);
      syncAdminSavedTimestamp();
      showActivityToast(
        `VR Gift saved! Park Secret Book now reads "${saved.secretWord}".`,
        3200,
      );
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleResetVrGiftConfig = useCallback(() => {
    const reset = resetVrGiftConfig();
    setVrGiftConfig(reset);
    syncAdminSavedTimestamp();
    showActivityToast('VR Gift & secret word restored to default.', 2600);
  }, [showActivityToast, syncAdminSavedTimestamp]);

  const handleResetVrGiftClaims = useCallback(() => {
    const cleared = clearAllVrGiftClaims();
    setVrGiftClaims(cleared);
    showActivityToast('All visitor VR Gift claims cleared — ready for fresh claims.', 2800);
  }, [showActivityToast]);

  const handleRecordVrGiftClaim = useCallback(
    (claimedConfig: VrGiftConfig) => {
      const key = getVisitorVrClaimKey(visitorName, visitorPhone);
      const next = recordVisitorVrGiftClaim(key, visitorName, claimedConfig);
      setVrGiftClaims(next);
    },
    [visitorName, visitorPhone],
  );

  const handleSecretClueFound = useCallback(
    (word: string) => {
      const res = unlockVrClueChainStage('castleBookFound');
      if (res.newlyUnlocked) setClueProgress(res.next);
      showActivityToast(
        `Secret Book Clue: "${word}" — write it on paper & scan in "Enter the VR Gift" on Home!`,
        5600,
      );
    },
    [showActivityToast],
  );

  const handleDeleteWish = useCallback((id: string) => {
    setWishes((prev) => {
      const next = prev.filter((w) => w.id !== id);
      saveStoredWishes(next);
      return next;
    });
  }, []);

  const handleResetMysteryCooldown = useCallback(() => {
    const next = resetDailyMysteryState();
    setMysteryState(next);
    setResetMysteryCooldownTrigger((c) => c + 1);
    showActivityToast('Daily Mystery Gift cooldown reset — ready to unwrap again!', 2800);
  }, [showActivityToast]);

  const handlePlayTestCue = useCallback(
    (cue: 'bells' | 'chime' | 'fireworks' | 'fanfare') => {
      song.unlockPlay();
      testCueCounterRef.current += 1;
      setTestSfxCue({ id: testCueCounterRef.current, cue });
    },
    [song],
  );

  // Automatic 8-Stamp Holiday Passport updates while exploring landmarks
  useEffect(() => {
    if (!isExploring || viewStage !== 'park') return;
    if (telemetry.onIceRink) grantStamp('ice-rink');
    if (telemetry.nearSnowballGame || hasTossedSnowball) grantStamp('snowball-toss');
    if (telemetry.nearWishWall || isWishModalOpen) grantStamp('wish-wall');
    if (telemetry.nearPostOffice || isPostOfficeOpen) grantStamp('post-office');
    if (telemetry.nearClockTower || telemetry.clockCelebrating) grantStamp('clock-tower');
    if (radarData.playerZ < -26) grantStamp('grand-castle');
    if (telemetry.inGiftRoom) grantStamp('secret-gift-room');
    if (sleighRideStage !== 'idle') grantStamp('sleigh-ride');
  }, [
    isExploring,
    viewStage,
    telemetry.onIceRink,
    telemetry.nearSnowballGame,
    hasTossedSnowball,
    telemetry.nearWishWall,
    telemetry.nearPostOffice,
    telemetry.nearClockTower,
    telemetry.clockCelebrating,
    telemetry.inGiftRoom,
    isWishModalOpen,
    isPostOfficeOpen,
    radarData.playerZ,
    sleighRideStage,
    grantStamp,
  ]);

  const handleResetPassport = useCallback(() => {
    setPassportState(resetPassportState());
    showActivityToast('Holiday Passport stamps reset.', 2200);
  }, [showActivityToast]);

  const handleConstellationStarTapped = useCallback(
    (res: { count: number; total: number; complete: boolean; justCompleted: boolean }) => {
      if (res.justCompleted) {
        showActivityToast(
          'Holiday Sky Constellation linked! Starlight fireworks unleashed!',
          4600,
        );
      } else {
        showActivityToast(`Constellation Star ${res.count}/${res.total} illuminated!`, 2400);
      }
    },
    [showActivityToast],
  );

  const handleRingCarillonNote = useCallback(
    (noteIndex: number) => {
      song.unlockPlay();
      carillonCounterRef.current += 1;
      setCarillonNoteTrigger({ id: carillonCounterRef.current, noteIndex });
    },
    [song],
  );

  const handleCarillonNoteResult = useCallback(
    (res: CarillonTriggerResult) => {
      if (res.goldenTriggered) {
        showActivityToast(
          'Secret Chime C-E-G-A! Golden Snowfall showered the Clock Tower!',
          5200,
        );
      }
    },
    [showActivityToast],
  );

  const handleSleighDropHit = useCallback(
    (hit: SleighDropHitResult) => {
      if (hit.newlyMastered) {
        markMasterSantaHelper();
        setMasterSantaHelper(true);
        showActivityToast(
          `Master Santa Helper Unlocked! (${hit.hits}/${hit.goal} Cabin Chimneys Delivered!)`,
          5200,
        );
      } else {
        showActivityToast(
          `Cabin Chimney Delivery! (${hit.hits}/${hit.goal})`,
          2800,
        );
      }
    },
    [showActivityToast],
  );

  const handleReplaySleighDrop = useCallback(() => {
    setIsGiantGiftRevealOpen(false);
    setSnowGlobeActive(false);
    setIsReturnChoiceOpen(false);
    setReplaySleighDropTrigger((c) => c + 1);
    showActivityToast(
      'Sleigh Gift-Drop Challenge! Aim over glowing chimneys & press Drop!',
      4400,
    );
  }, [showActivityToast]);

  const handleSealTimeCapsule = useCallback(
    (letter: string, author: string) => {
      const saved = saveTimeCapsule(letter, author);
      setTimeCapsuleEntry(saved);
      showActivityToast(
        '2027 Crystal Time Capsule sealed until January 1, 2027!',
        4200,
      );
    },
    [showActivityToast],
  );

  const handleResetTimeCapsule = useCallback(() => {
    clearTimeCapsule();
    setTimeCapsuleEntry(null);
    setAdminCapsulePreviewUnlock(false);
    showActivityToast('2027 Time Capsule cleared.', 2600);
  }, [showActivityToast]);

  const handleResetMasterSantaHelper = useCallback(() => {
    resetMasterSantaHelper();
    setMasterSantaHelper(false);
    showActivityToast('Master Santa Helper badge reset.', 2600);
  }, [showActivityToast]);

  // Golden Coin Collection + Streak Bonus -> Lucky Chest -> Ticket Redemption
  useEffect(() => {
    if (luckyChestReady) return;
    const remaining = loadLuckyChestRemainingMs();
    if (remaining <= 0) {
      setLuckyChestReady(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setLuckyChestReady(true);
    }, remaining + 100);
    return () => window.clearTimeout(timer);
  }, [luckyChestReady]);

  useEffect(() => {
    return () => {
      if (coinStreakExpiryTimerRef.current !== null) {
        window.clearTimeout(coinStreakExpiryTimerRef.current);
      }
    };
  }, []);

  const handleCoinCollected = useCallback(() => {
    const now = Date.now();
    const withinStreak = now - lastCoinCollectedAtRef.current <= 12_000;
    const nextStreak = withinStreak ? coinStreakRef.current + 1 : 1;
    lastCoinCollectedAtRef.current = now;
    coinStreakRef.current = nextStreak;
    setCoinStreak(nextStreak);

    if (coinStreakExpiryTimerRef.current !== null) {
      window.clearTimeout(coinStreakExpiryTimerRef.current);
    }
    coinStreakExpiryTimerRef.current = window.setTimeout(() => {
      coinStreakRef.current = 0;
      setCoinStreak(0);
    }, 12_000);

    const streakBonus = nextStreak >= 3 ? 1 : 0;
    const gained = 1 + streakBonus;
    const next = addGoldenCoins(gained);
    setCoinsBalance(next);
    syncAdminSavedTimestamp();

    if (streakBonus > 0) {
      showActivityToast(
        `🔥 ${nextStreak}x Coin Streak! +${gained} Golden Coins (${next} total)`,
        3000,
      );
    } else if (nextStreak === 2) {
      showActivityToast(
        `+1 Golden Coin · 2x Streak! Grab 1 more quickly for +1 Bonus (${next} total)`,
        2600,
      );
    } else {
      showActivityToast(
        `+1 Golden Coin! (${next} total · ${cinemaConfig.ticketCoinCost} for Movie Ticket)`,
        2600,
      );
    }
  }, [cinemaConfig.ticketCoinCost, showActivityToast, syncAdminSavedTimestamp]);

  const handleLuckyChestOpened = useCallback(
    (bonusCoins: number) => {
      const result = openLuckyChest(bonusCoins);
      if (result.ok) {
        setCoinsBalance(result.coins);
        setLuckyChestReady(false);
        syncAdminSavedTimestamp();
        showActivityToast(
          `🎁 Lucky Coin Chest opened! +${result.bonus} Golden Coins (${result.coins} total)`,
          3600,
        );
      } else {
        setLuckyChestReady(false);
        const sec = Math.max(1, Math.ceil(result.remainingMs / 1000));
        showActivityToast(`Lucky Coin Chest recharging · Ready in ${sec}s!`, 2600);
      }
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleLuckyChestCooldownNotice = useCallback(
    (remainingSec: number) => {
      setLuckyChestReady(false);
      showActivityToast(
        `Lucky Coin Chest recharging · Ready in ${Math.max(1, remainingSec)}s!`,
        2400,
      );
    },
    [showActivityToast],
  );

  const handleOpenParkCinemaBooth = useCallback(() => {
    if (viewStage !== 'park' || cinemaStage === 'inactive') {
      showActivityToast('Enter the 3D Movie Theater Hall to visit the Ticket Counter!', 3200);
      return;
    }
    setTicketWalletSource('park-booth');
    setIsTicketWalletOpen(true);
  }, [viewStage, cinemaStage, showActivityToast]);

  const handleRedeemMovieTicket = useCallback(() => {
    if (viewStage !== 'park' || cinemaStage === 'inactive') {
      showActivityToast('Tickets can only be purchased inside the 3D Movie Theater Hall!', 3400);
      return;
    }
    if (isMovieTicketUnused(movieTicket)) {
      const boundTitle = movieTicket?.movieTitle || cinemaConfig.movieTitle;
      showActivityToast(
        `You already have an active ticket for "${boundTitle}". Watch & use it before buying another!`,
        3800,
      );
      return;
    }
    const holder = visitorName.trim() || persona.displayName || 'Holiday Guest';
    const activeSlot = cinemaConfig.movies?.[cinemaConfig.activeMovieIndex ?? 0];
    const result = redeemMovieTicket(
      holder,
      cinemaConfig.ticketCoinCost,
      activeSlot?.id,
      cinemaConfig.movieTitle,
    );
    if (result.ok) {
      setCoinsBalance(result.coins);
      setMovieTicket(result.ticket);
      setTicketGateDeniedOpen(false);
      syncAdminSavedTimestamp();
      showActivityToast(
        `Movie Ticket unlocked for "${result.ticket.movieTitle || cinemaConfig.movieTitle}"! Scan it at the Gate.`,
        4200,
      );
    } else if (result.reason === 'active-ticket-exists') {
      showActivityToast(
        `Only 1 active ticket is allowed at a time. Use pass #${result.ticket?.serialCode || ''} first!`,
        3800,
      );
    } else {
      showActivityToast(`Collect ${result.needed ?? 1} more Golden Coins in the 3D Park!`, 3200);
    }
  }, [
    viewStage,
    cinemaStage,
    movieTicket,
    visitorName,
    persona.displayName,
    cinemaConfig,
    showActivityToast,
    syncAdminSavedTimestamp,
  ]);

  const hasUnusedTicket = isMovieTicketUnused(movieTicket);
  const hasCinemaHallAccess = hasUnusedTicket || hasActiveHallAdmission;

  const handleCopySceneBookmark = useCallback(
    (spotIdOverride?: string) => {
      if (typeof window === 'undefined') return;
      try {
        const url = new URL(window.location.href);
        if (spotIdOverride === 'movie-hall' || (viewStage === 'park' && cinemaStage !== 'inactive')) {
          url.searchParams.set('view', 'movie-hall');
          url.searchParams.delete('spot');
        } else if (viewStage === 'park' || (spotIdOverride && spotIdOverride !== 'home')) {
          url.searchParams.set('view', 'park');
          if (spotIdOverride && spotIdOverride !== 'home') {
            url.searchParams.set('spot', spotIdOverride);
          } else {
            url.searchParams.delete('spot');
          }
        } else {
          url.searchParams.set('view', 'home');
          url.searchParams.delete('spot');
        }
        const finalUrl = url.toString();
        const copyFallback = () => {
          const ta = document.createElement('textarea');
          ta.value = finalUrl;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        };
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(finalUrl).catch(copyFallback);
        } else {
          copyFallback();
        }
        showActivityToast(t('bookmarkCopied'), 2600);
      } catch {
        // Ignore clipboard errors
      }
    },
    [viewStage, cinemaStage, showActivityToast, t],
  );

  const handleOpenMovieTheater = useCallback(
    (preferredMovieIndex?: 0 | 1 | 2) => {
      setIsTicketWalletOpen(false);
      setIsAdminPanelOpen(false);
      setIsSettingsModalOpen(false);
      setTicketGateDeniedOpen(false);
      if (isMovieTicketUnused(movieTicket) && movieTicket?.movieId) {
        const lockedIdx = cinemaConfig.movies?.findIndex((m) => m.id === movieTicket.movieId);
        if (lockedIdx === 0 || lockedIdx === 1 || lockedIdx === 2) {
          const synced = setActiveCinemaMovie(lockedIdx);
          setCinemaConfig(synced);
        }
      } else if (
        preferredMovieIndex === 0 ||
        preferredMovieIndex === 1 ||
        preferredMovieIndex === 2
      ) {
        const synced = setActiveCinemaMovie(preferredMovieIndex);
        setCinemaConfig(synced);
      }
      admittedCinemaSerialRef.current = null;
      setHasActiveHallAdmission(false);
      cinemaReturnDestRef.current = viewStage === 'park' ? 'park' : 'home';
      song.unlockPlay();
      setParkMounted(true);
      setHasVisitedPark(true);
      setIsCharacterModalOpen(false);
      setIsExploring(true);
      setViewStage('park');
      setEnterCinemaTheaterTrigger((c) => c + 1);
    },
    [viewStage, song, movieTicket, cinemaConfig.movies],
  );

  // Sync #watchparty=... hash link (movie slot & seat preset) on mount and hashchange
  useEffect(() => {
    const syncWatchParty = () => {
      const wp = parseWatchPartyHash();
      if (!wp) return;
      const synced = setActiveCinemaMovie(wp.movieIndex);
      setCinemaConfig(synced);
      if (!pendingDeepLinkRef.current) {
        pendingDeepLinkRef.current = { view: 'movie-hall' };
      }
      const seatDisplay =
        wp.seatLabel || (typeof wp.seatIndex === 'number' ? `#${wp.seatIndex + 1}` : 'VIP');
      showActivityToast(
        `Watch Party synced: Movie #${wp.movieIndex + 1} · Seat ${seatDisplay}`,
        3400,
      );
    };
    syncWatchParty();
    window.addEventListener('hashchange', syncWatchParty);
    return () => window.removeEventListener('hashchange', syncWatchParty);
  }, [showActivityToast]);

  // Apply shareable deep-link target once unlocked to the landing page
  useEffect(() => {
    if (viewStage !== 'landing') return;
    const pending = pendingDeepLinkRef.current;
    if (!pending) return;
    pendingDeepLinkRef.current = null;

    if (pending.view === 'movie-hall') {
      handleOpenMovieTheater();
      return;
    }

    if (pending.view === 'park') {
      if (!isParkAccessUnlocked) {
        showActivityToast(t('directLinkGateBlockedNotice'), 3800);
        return;
      }
      song.unlockPlay();
      setParkMounted(true);
      setHasVisitedPark(true);
      setIsCharacterModalOpen(false);
      setIsExploring(true);
      setViewStage('park');
      if (pending.spotId) {
        const spot = TELEPORT_SPOTS.find((s) => s.id === pending.spotId);
        if (spot) {
          window.setTimeout(() => {
            teleportCounterRef.current += 1;
            setTeleportRequest({ id: teleportCounterRef.current, spot });
            showActivityToast(`Landed at bookmarked spot: ${spot.label}`, 3000);
          }, 380);
        }
      }
    }
  }, [viewStage, isParkAccessUnlocked, handleOpenMovieTheater, song, showActivityToast, t]);

  const handleExitCinemaTheater = useCallback(() => {
    song.resumeAfterExternalMedia();
    setTicketGateDeniedOpen(false);
    admittedCinemaSerialRef.current = null;
    setHasActiveHallAdmission(false);
    setExitCinemaTheaterTrigger((c) => c + 1);
    setCinemaStage('inactive');
    if (cinemaReturnDestRef.current === 'home') {
      handleReturnHome();
    } else {
      showActivityToast('Returned to Christmas Park Plaza.', 2600);
    }
  }, [song, handleReturnHome, showActivityToast]);

  const handleCinemaStageChange = useCallback(
    (nextStage: CinemaExperienceStage) => {
      if (nextStage === 'inactive') {
        admittedCinemaSerialRef.current = null;
        setHasActiveHallAdmission(false);
        setCinemaStage('inactive');
        return;
      }

      if (
        nextStage === 'foyer_open' ||
        nextStage === 'seated_loading' ||
        nextStage === 'watching'
      ) {
        if (!admittedCinemaSerialRef.current) {
          if (!isMovieTicketUnused(movieTicket)) {
            setCinemaStage('outside_gate');
            setTicketGateDeniedOpen(true);
            showActivityToast(
              movieTicket?.status === 'used'
                ? 'That Movie Ticket was already used! Mint a new ticket to enter.'
                : 'A valid unused Movie Ticket is required at the Theater Gate.',
              3800,
            );
            return;
          }

          const activeSlot = cinemaConfig.movies?.[cinemaConfig.activeMovieIndex ?? 0];
          const consumed = consumeMovieTicket(activeSlot?.id, cinemaConfig.movieTitle);
          setMovieTicket(consumed);
          syncAdminSavedTimestamp();
          admittedCinemaSerialRef.current =
            consumed?.serialCode || movieTicket?.serialCode || 'ADMITTED';
          setHasActiveHallAdmission(true);
          setTicketGateDeniedOpen(false);
          setCinemaStage(nextStage);
          if (nextStage === 'foyer_open') {
            showActivityToast(
              `Ticket #${admittedCinemaSerialRef.current} redeemed for this screening! Walk inside to your VIP seat.`,
              4000,
            );
          }
          return;
        }
      }

      setTicketGateDeniedOpen(false);
      setCinemaStage(nextStage);
    },
    [movieTicket, cinemaConfig, showActivityToast, syncAdminSavedTimestamp],
  );

  const handleTicketGateDenied = useCallback(() => {
    setTicketGateDeniedOpen(true);
    showActivityToast(
      movieTicket?.status === 'used'
        ? 'Movie Ticket already used — exchange Golden Coins for a new ticket.'
        : 'Unused Movie Ticket required at the Theater Gate.',
      3400,
    );
  }, [movieTicket, showActivityToast]);

  const handleSaveCinemaConfig = useCallback(
    (nextConfig: CinemaTheaterConfig) => {
      const saved = saveCinemaConfig(nextConfig);
      setCinemaConfig(saved);
      syncAdminSavedTimestamp();
      showActivityToast(`Cinema Studio saved: "${saved.movieTitle}"`, 3000);
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleResetCinemaConfig = useCallback(() => {
    const reset = resetCinemaConfig();
    setCinemaConfig(reset);
    syncAdminSavedTimestamp();
    showActivityToast('Movie Theater settings restored to defaults.', 2600);
  }, [showActivityToast, syncAdminSavedTimestamp]);

  const handleSelectActiveMovie = useCallback(
    (index: 0 | 1 | 2) => {
      if (isMovieTicketUnused(movieTicket)) {
        const lockedIdx = movieTicket?.movieId
          ? cinemaConfig.movies?.findIndex((m) => m.id === movieTicket.movieId)
          : -1;
        if (lockedIdx !== index) {
          showActivityToast(
            `Active ticket is locked to "${movieTicket?.movieTitle || cinemaConfig.movieTitle}". Watch & use it before switching movies.`,
            3600,
          );
          return;
        }
      }
      if (
        cinemaStage === 'foyer_open' ||
        cinemaStage === 'seated_loading' ||
        cinemaStage === 'watching'
      ) {
        showActivityToast(
          '1 ticket admits 1 screening. Exit & redeem a new ticket to watch another movie.',
          3400,
        );
        return;
      }
      const next = setActiveCinemaMovie(index);
      setCinemaConfig(next);
      syncAdminSavedTimestamp();
      showActivityToast(`Selected Movie ${index + 1}/3: ${next.movieTitle}`, 2600);
    },
    [movieTicket, cinemaConfig.movies, cinemaConfig.movieTitle, cinemaStage, showActivityToast, syncAdminSavedTimestamp],
  );

  const handleAddTestCoins = useCallback(
    (amount: number) => {
      const next = addGoldenCoins(amount);
      setCoinsBalance(next);
      syncAdminSavedTimestamp();
      showActivityToast(`+${amount} Golden Coins added (${next} total).`, 2600);
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleSetExactCoins = useCallback(
    (amount: number) => {
      const next = setExactGoldenCoins(amount);
      setCoinsBalance(next);
      syncAdminSavedTimestamp();
      showActivityToast(`Coin balance set to ${next} Golden Coins.`, 2600);
    },
    [showActivityToast, syncAdminSavedTimestamp],
  );

  const handleClearCoins = useCallback(() => {
    const next = setExactGoldenCoins(0);
    setCoinsBalance(next);
    syncAdminSavedTimestamp();
    showActivityToast('Coin balance cleared to 0.', 2400);
  }, [showActivityToast, syncAdminSavedTimestamp]);

  const handleGrantFreeTicket = useCallback(() => {
    const holder = visitorName.trim() || 'Chamidu';
    const activeSlot = cinemaConfig.movies?.[cinemaConfig.activeMovieIndex ?? 0];
    const granted = grantAdminMovieTicket(holder, activeSlot?.id, cinemaConfig.movieTitle);
    setMovieTicket(granted);
    setTicketGateDeniedOpen(false);
    syncAdminSavedTimestamp();
    showActivityToast(
      `Admin VIP Movie Ticket granted to ${granted.holderName} for "${granted.movieTitle || cinemaConfig.movieTitle}"!`,
      3200,
    );
  }, [visitorName, cinemaConfig.movies, cinemaConfig.activeMovieIndex, cinemaConfig.movieTitle, showActivityToast, syncAdminSavedTimestamp]);

  const handleRevokeTicket = useCallback(() => {
    revokeMovieTicket();
    setMovieTicket(null);
    admittedCinemaSerialRef.current = null;
    setHasActiveHallAdmission(false);
    if (cinemaStage !== 'inactive') {
      song.resumeAfterExternalMedia();
      setExitCinemaTheaterTrigger((c) => c + 1);
      setCinemaStage('inactive');
    }
    syncAdminSavedTimestamp();
    showActivityToast('Movie Ticket revoked.', 2600);
  }, [cinemaStage, song, showActivityToast, syncAdminSavedTimestamp]);

  const handleRegenerateTicketSerial = useCallback(
    (prefixOverride?: string) => {
      const holder = visitorName.trim() || 'Chamidu';
      const updated = regenerateMovieTicketSerial(
        prefixOverride || cinemaConfig.ticketSerialPrefix,
        holder,
      );
      setMovieTicket(updated);
      setTicketGateDeniedOpen(false);
      syncAdminSavedTimestamp();
      showActivityToast(`New Ticket Pass Serial issued: #${updated.serialCode}`, 3000);
    },
    [visitorName, cinemaConfig.ticketSerialPrefix, showActivityToast, syncAdminSavedTimestamp],
  );

  const handleResetLuckyChestCooldown = useCallback(() => {
    resetLuckyChestCooldown();
    setLuckyChestReady(true);
    showActivityToast('Lucky Coin Chest cooldown cleared — chest ready now!', 2600);
  }, [showActivityToast]);

  const handleSaveAllAdminChanges = useCallback(
    (bundle: {
      countdown: ParkCountdownConfig;
      cinema: CinemaTheaterConfig;
      creatorGreeting: CreatorGreetingConfig;
      vrGift: VrGiftConfig;
      directLink?: DirectLinkUnlockConfig;
      world?: Partial<AdminWorldOverrides>;
    }) => {
      const saved = patchUnifiedAdminStore((prev) => ({
        ...prev,
        countdown: bundle.countdown,
        cinema: bundle.cinema,
        creatorGreeting: bundle.creatorGreeting,
        vrGift: bundle.vrGift,
        directLink: bundle.directLink ? bundle.directLink : prev.directLink,
        world: bundle.world ? { ...prev.world, ...bundle.world } : prev.world,
      }));
      setCountdownConfig(saved.countdown);
      setDirectLinkConfig(saved.directLink);
      setCinemaConfig(saved.cinema);
      setCreatorGreeting(saved.creatorGreeting);
      setVrGiftConfig(saved.vrGift);
      setSkyAmbience(saved.world.skyAmbience);
      setAmbiencePreset(saved.world.ambiencePreset);
      setQualityMode(saved.world.qualityMode);
      setSfxEnabled(saved.world.sfxEnabled);
      setSnowIntensity(saved.world.snowIntensity);
      setFestiveLightingBoost(saved.world.festiveLightingBoost);
      setLuckyChestEnabled(saved.world.luckyChestEnabled);
      setCoinDropMultiplier(saved.world.coinDropMultiplier);
      setAdminLastSavedAt(saved.lastSavedAt);
      showActivityToast('All Admin changes saved & synced locally!', 3000);
    },
    [showActivityToast],
  );

  const handleImportAdminConfig = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      const res = importAdminConfigJson(jsonText);
      if (!res.ok) return { ok: false, error: res.error };
      const s = res.store;
      setCountdownConfig(s.countdown);
      setDirectLinkConfig(s.directLink);
      setCinemaConfig(s.cinema);
      setCreatorGreeting(s.creatorGreeting);
      setVrGiftConfig(s.vrGift);
      setSkyAmbience(s.world.skyAmbience);
      setAmbiencePreset(s.world.ambiencePreset);
      setQualityMode(s.world.qualityMode);
      setSfxEnabled(s.world.sfxEnabled);
      setSnowIntensity(s.world.snowIntensity);
      setFestiveLightingBoost(s.world.festiveLightingBoost);
      setLuckyChestEnabled(s.world.luckyChestEnabled);
      setCoinDropMultiplier(s.world.coinDropMultiplier);
      setCoinsBalance(s.economy.coinsBalance);
      setMovieTicket(s.economy.movieTicket);
      admittedCinemaSerialRef.current = null;
      setHasActiveHallAdmission(false);
      setAdminLastSavedAt(s.lastSavedAt);
      showActivityToast('Admin configuration JSON imported & applied!', 3200);
      return { ok: true };
    },
    [showActivityToast],
  );

  const handleResetAllAdminConfig = useCallback(() => {
    const s = resetUnifiedAdminStoreToDefaults();
    setAdminAccessCode(resetAdminAccessCode());
    setCountdownConfig(s.countdown);
    setDirectLinkConfig(s.directLink);
    setCinemaConfig(s.cinema);
    setCreatorGreeting(s.creatorGreeting);
    setVrGiftConfig(s.vrGift);
    setSkyAmbience(s.world.skyAmbience);
    setAmbiencePreset(s.world.ambiencePreset);
    setQualityMode(s.world.qualityMode);
    setSfxEnabled(s.world.sfxEnabled);
    setSnowIntensity(s.world.snowIntensity);
    setFestiveLightingBoost(s.world.festiveLightingBoost);
    setLuckyChestEnabled(s.world.luckyChestEnabled);
    setCoinDropMultiplier(s.world.coinDropMultiplier);
    setCoinsBalance(s.economy.coinsBalance);
    setMovieTicket(s.economy.movieTicket);
    admittedCinemaSerialRef.current = null;
    setHasActiveHallAdmission(false);
    setAdminLastSavedAt(s.lastSavedAt);
    showActivityToast('All Admin settings restored to factory defaults.', 3200);
  }, [showActivityToast]);

  const handleRetryWebgl = useCallback(() => {
    setRetryWebglTrigger((c) => c + 1);
    showActivityToast('Re-initializing 3D WebGL renderer...', 2600);
  }, [showActivityToast]);

  const handleTriggerCoinShower = useCallback(() => {
    setIsAdminPanelOpen(false);
    resetLuckyChestCooldown();
    setLuckyChestReady(true);
    const alreadyInPark = viewStage === 'park' && parkMounted;
    if (!alreadyInPark) {
      song.unlockPlay();
      setParkMounted(true);
      setHasVisitedPark(true);
      setIsCharacterModalOpen(false);
      setIsExploring(true);
      setViewStage('park');
      window.setTimeout(() => {
        setCoinShowerTrigger((c) => c + 1);
      }, 450);
    } else {
      setCoinShowerTrigger((c) => c + 1);
    }
    showActivityToast('✨ Golden Coin Shower launched across the Park!', 3400);
  }, [viewStage, parkMounted, song, showActivityToast]);

  const handleSwitchCinemaSeat = useCallback(() => {
    setSwitchCinemaSeatTrigger((c) => c + 1);
  }, []);

  const handleCinemaSeatChange = useCallback(
    (info: { index: number; label: string }) => {
      setActiveCinemaSeatIndex(info.index);
      setActiveCinemaSeatLabel(info.label);
      showActivityToast(`Switched seat: ${info.label}`, 2200);
    },
    [showActivityToast],
  );

  const handleSendCinemaReaction = useCallback((emoji: CinemaReactionKind) => {
    const id = ++cinemaActionCounterRef.current;
    setCinemaReactionRequest({ id, emoji });
  }, []);

  const handleEnjoyCinemaSnack = useCallback((kind: 'cocoa' | 'popcorn') => {
    const id = ++cinemaActionCounterRef.current;
    setCinemaSnackTrigger({ id, kind });
  }, []);

  return (
    <ParkErrorBoundary onRecover={handleReturnHome}>
      <main
        className={`relative h-[100dvh] w-screen overflow-hidden bg-[#060b16] text-[#f8fafc] ${
          viewStage === 'park'
            ? 'touch-none overscroll-none'
            : 'touch-pan-y'
        }`}
      >
        {parkMounted && (
          <ParkErrorBoundary
            fallbackTitle="3D View Needed a Quick Refresh"
            onRecover={() => {
              setParkMounted(false);
              window.setTimeout(() => setParkMounted(true), 50);
            }}
          >
            <ParkVRCanvas
              persona={persona}
              isExploring={isExploring}
              isPaused={
                isBootLoading ||
                viewStage === 'countdown' ||
                viewStage === 'login' ||
                viewStage === 'landing'
              }
              retroWireframe={retroWireframe}
              quietMode={quietMode}
              postalBoardEnabled={directLinkConfig.postalBoardEnabled}
              postalBoardImageUrl={directLinkConfig.postalBoardImageUrl}
              postalBoardDirectLinkUrl={directLinkConfig.postalBoardDirectLinkUrl}
              cameraHeightMode={cameraHeightMode}
              skyAmbience={skyAmbience}
              ambiencePreset={ambiencePreset}
              weatherMode={weatherMode}
              qualityMode={qualityMode}
              sfxEnabled={sfxEnabled && !quietMode}
              sfxVolume={song.volumePct / 100}
              greeting={greeting}
              visitorName={visitorName}
              wishes={wishes}
              walkInputRef={walkInputRef}
              spotSantaTrigger={spotSantaTrigger}
              watchSantaArrivalTrigger={watchSantaArrivalTrigger}
              resetViewTrigger={resetViewTrigger}
              pointerLockTrigger={pointerLockTrigger}
              fireworksTrigger={fireworksTrigger}
              resetHuntTrigger={resetHuntTrigger}
              captureRequestCounter={captureRequestCounter}
              wishReleaseRequest={wishReleaseRequest}
              santaDropTrigger={santaDropTrigger}
              teleportRequest={teleportRequest}
              collectedGiftIds={collectedGiftIds}
              santaLetterSlots={santaLetterSlots}
              openDoorTrigger={openDoorTrigger}
              enterRoomTrigger={enterRoomTrigger}
              exitRoomTrigger={exitRoomTrigger}
              openGiantGiftTrigger={openGiantGiftTrigger}
              letterHintTrigger={letterHintTrigger}
              resetCastlePuzzleTrigger={resetCastlePuzzleTrigger}
              startSleighRideTrigger={startSleighRideTrigger}
              ascendUpperTrigger={ascendUpperTrigger}
              ascendStarSummitTrigger={ascendStarSummitTrigger}
              collectSkyStarTrigger={collectSkyStarTrigger}
              placeTreeStarTrigger={placeTreeStarTrigger}
              returnFromAuroraTrigger={returnFromAuroraTrigger}
              openMysteryGiftTrigger={openMysteryGiftTrigger}
              throwSnowballTrigger={throwSnowballTrigger}
              feedReindeerTrigger={feedReindeerTrigger}
              contextInteractTrigger={contextInteractTrigger}
              snowGlobeActive={snowGlobeActive}
              snowSwirlTrigger={snowSwirlTrigger}
              toggleTelescopeTrigger={toggleTelescopeTrigger}
              captureSelfieTrigger={captureSelfieTrigger}
              candyMastered={candyMastered}
              sleighSwoopTrigger={sleighSwoopTrigger}
              sleighPortalUnlocked={sleighPortalUnlocked}
              gyroEnabled={gyroEnabled}
              onSceneReady={() => setSceneReady(true)}
              onSceneError={(msg) => showRecoveryNotice(msg, 6000)}
              onQualityResolved={handleQualityResolved}
              onGyroFallback={handleGyroFallback}
              onPointerLockChange={setPointerLocked}
              onTelemetry={setTelemetry}
              onRadarUpdate={setRadarData}
              onGiftCollected={handleGiftCollected}
              onLetterCollected={handleLetterCollected}
              onSecretDoorOpened={handleSecretDoorOpened}
              onSecretDoorLockedNotice={handleSecretDoorLockedNotice}
              onGiantGiftOpened={handleGiantGiftOpened}
              onLetterHint={handleLetterHint}
              onBellChimed={handleBellChimed}
              onPostcardCaptured={handlePostcardCaptured}
              onSantaDropOpened={handleSantaDropOpened}
              onSantaDropLaunched={handleSantaDropLaunched}
              onSantaPhaseNotice={handleSantaPhaseNotice}
              onSleighRideStageChange={handleSleighRideStageChange}
              onSleighRideCompleted={handleSleighRideCompleted}
              onSkyStarCollected={handleSkyStarCollected}
              onTreeStarCrowned={handleTreeStarCrowned}
              onMysteryGiftOpened={handleMysteryGiftOpened}
              onSnowballBurst={handleSnowballBurst}
              onReindeerFed={handleReindeerFed}
              onWishWallSelected={handleWishWallSelected}
              onPostOfficeSelected={() => setIsPostOfficeOpen(true)}
              onPostalBoardSelected={({ hasUrl }) =>
                showActivityToast(
                  t(hasUrl ? 'postalBoardOpenedToast' : 'postalBoardStandbyToast'),
                  2800,
                )
              }
              onNiceScanned={handleNiceScanned}
              onCandyCollected={handleCandyCollected}
              onSteppingStoneChimed={handleSteppingStoneChimed}
              onTelescopeChange={handleTelescopeChange}
              onClockCelebrated={handleClockCelebrated}
              onCocoaWarmth={handleCocoaWarmth}
              snowIntensity={snowIntensity}
              festiveLightingBoost={festiveLightingBoost}
              creatorGreeting={creatorGreeting}
              adminSceneJump={adminSceneJump}
              resetMysteryCooldownTrigger={resetMysteryCooldownTrigger}
              testSfxCue={testSfxCue}
              onDiagnostics={setDiagnostics}
              onAudioZonesUpdate={setAudioZones}
              initialGhostTrail={initialGhostTrail}
              onGhostTrailSnapshot={saveGhostTrail}
              onWorkshopTerminalSelected={() => setIsWorkshopBlueprintOpen(true)}
              onConstellationStarTapped={handleConstellationStarTapped}
              passportStampTrigger={passportStampTrigger}
              summonTrainTrigger={summonTrainTrigger}
              boardTrainTrigger={boardTrainTrigger}
              disembarkTrainTrigger={disembarkTrainTrigger}
              boardReturnTrainTrigger={boardReturnTrainTrigger}
              disembarkParkTrigger={disembarkParkTrigger}
              resetTrainPalaceTrigger={resetTrainPalaceTrigger}
              trainLookRequest={trainLookRequest}
              onTrainPalaceStageChange={handleTrainPalaceStageChange}
              onTrainLookModeChange={setTrainWindowLookMode}
              vrGiftSecretWord={vrGiftConfig.secretWord}
              onSecretClueSelected={handleSecretClueFound}
              shareUrl={shareUrl}
              timeCapsuleSealed={timeCapsuleSealed}
              timeCapsuleUnlocked={timeCapsuleUnlocked}
              micBreathLevelRef={micBreath.breathLevelRef}
              carillonNoteTrigger={carillonNoteTrigger}
              dropSleighGiftTrigger={dropSleighGiftTrigger}
              replaySleighDropTrigger={replaySleighDropTrigger}
              onCarillonNoteResult={handleCarillonNoteResult}
              onTimeCapsuleSelected={() => setIsTimeCapsuleOpen(true)}
              onSleighDropHit={handleSleighDropHit}
              cinemaVenueName={cinemaConfig.venueName}
              cinemaMovieTitle={cinemaConfig.movieTitle}
              cinemaShowtimeDate={cinemaConfig.showtimeDate}
              cinemaSeatLabel={cinemaConfig.hallSeatLabel}
              cinemaEditionBadge={cinemaConfig.editionBadge}
              cinemaMovies={cinemaConfig.movies}
              cinemaCoinCost={cinemaConfig.ticketCoinCost}
              cinemaMiniLoadingEnabled={cinemaConfig.miniLoadingEnabled}
              cinemaMiniLoadingDurationSec={cinemaConfig.miniLoadingDurationSec}
              cinemaCrowdLevel={cinemaConfig.theaterCrowdLevel}
              cinemaHallAmbience={cinemaConfig.theaterHallAmbience}
              movieTicketOwned={hasUnusedTicket}
              hasCinemaHallAccess={hasCinemaHallAccess}
              isAdminMode={isAdminMode}
              coinsBalance={coinsBalance}
              cinemaStageProp={cinemaStage}
              enterCinemaTheaterTrigger={enterCinemaTheaterTrigger}
              exitCinemaTheaterTrigger={exitCinemaTheaterTrigger}
              verifyTicketGateTrigger={verifyTicketGateTrigger}
              sitAssignedSeatTrigger={sitAssignedSeatTrigger}
              standUpSeatTrigger={standUpSeatTrigger}
              switchCinemaSeatTrigger={switchCinemaSeatTrigger}
              cinemaReactionRequest={cinemaReactionRequest}
              cinemaSnackTrigger={cinemaSnackTrigger}
              coinShowerTrigger={coinShowerTrigger}
              luckyChestReady={luckyChestReady}
              luckyChestEnabled={luckyChestEnabled}
              coinDropMultiplier={coinDropMultiplier}
              retryWebglTrigger={retryWebglTrigger}
              onCoinCollected={handleCoinCollected}
              onLuckyChestOpened={handleLuckyChestOpened}
              onLuckyChestCooldownNotice={handleLuckyChestCooldownNotice}
              onCinemaBoothSelected={handleOpenParkCinemaBooth}
              onOpenTicketWalletFallback={handleOpenParkCinemaBooth}
              onCinemaStageChange={handleCinemaStageChange}
              onCinemaSeatChange={handleCinemaSeatChange}
              onCinemaSnackTapped={() =>
                showActivityToast('Cozy Cocoa & Popcorn treat enjoyed! ☕🍿', 2200)
              }
              onTicketGateDenied={handleTicketGateDenied}
            />
          </ParkErrorBoundary>
        )}

        {viewStage === 'park' && (
          <ParkHUD
            persona={persona}
            isCharacterModalOpen={isCharacterModalOpen}
            isExploring={isExploring}
            isCapturing={isCapturing}
            telemetry={telemetry}
            radarData={radarData}
            skyAmbience={skyAmbience}
            ambiencePreset={ambiencePreset}
            weatherMode={weatherMode}
            qualityMode={qualityMode}
            resolvedQuality={resolvedQuality}
            fps={fps}
            sfxEnabled={sfxEnabled}
            collectedCount={collectedGiftIds.length}
            totalGifts={TOTAL_GIFTS}
            santaLetterSlots={santaLetterSlots}
            isGiantGiftRevealOpen={isGiantGiftRevealOpen}
            sleighRideStage={sleighRideStage}
            activityToast={activityToast}
            recoveryNotice={recoveryNotice}
            postcardUrl={postcardUrl}
            greeting={greeting}
            visitorName={visitorName}
            visitorCount={visitorRecords.length}
            wishes={wishes}
            isInviteModalOpen={isInviteModalOpen}
            isWishModalOpen={isWishModalOpen}
            isGreetingCardOpen={isGreetingCardOpen}
            gyroEnabled={gyroEnabled}
            pointerLocked={pointerLocked}
            gyroNotice={gyroNotice}
            song={song}
            walkInputRef={walkInputRef}
            onSelectPersona={handleSelectPersona}
            onEnterPark={handleEnterParkFromModal}
            onOpenCharacterModal={() => setIsCharacterModalOpen(true)}
            onSpotSanta={() => setSpotSantaTrigger((c) => c + 1)}
            onWatchSantaArrival={() => setWatchSantaArrivalTrigger((c) => c + 1)}
            onLaunchFireworks={() => setFireworksTrigger((c) => c + 1)}
            onTriggerSantaDrop={() => setSantaDropTrigger((c) => c + 1)}
            onToggleSkyAmbience={handleToggleSkyAmbience}
            onSelectSkyAmbience={handleSelectSkyAmbience}
            onSelectAmbiencePreset={handleSelectAmbiencePreset}
            onSelectWeatherMode={handleSelectWeatherMode}
            onSelectQualityMode={handleSelectQualityMode}
            onTeleport={handleTeleport}
            onOpenSecretDoor={() => setOpenDoorTrigger((c) => c + 1)}
            onEnterGiftRoom={() => setEnterRoomTrigger((c) => c + 1)}
            onExitGiftRoom={() => setExitRoomTrigger((c) => c + 1)}
            onOpenGiantGift={() => setOpenGiantGiftTrigger((c) => c + 1)}
            onLetterHint={() => setLetterHintTrigger((c) => c + 1)}
            onCloseGiantGiftReveal={() => setIsGiantGiftRevealOpen(false)}
            onReplayCastleMystery={handleReplayCastleMystery}
            onBoardSleighRide={handleBoardSleighRide}
            onAscendUpper={handleAscendUpper}
            onReturnFromAurora={handleReturnFromAurora}
            onDismissRecovery={() => setRecoveryNotice(null)}
            onToggleSfx={handleToggleSfx}
            onCapturePostcard={handleCapturePostcard}
            onClosePostcard={() => setPostcardUrl(null)}
            onResetHunt={handleResetHunt}
            onResetView={() => setResetViewTrigger((c) => c + 1)}
            onToggleGyro={handleToggleGyro}
            onTogglePointerLock={() => setPointerLockTrigger((c) => c + 1)}
            onOpenInviteModal={() => setIsInviteModalOpen(true)}
            onCloseInviteModal={() => setIsInviteModalOpen(false)}
            onApplyGreeting={handleApplyGreeting}
            onOpenWishModal={() => setIsWishModalOpen(true)}
            onCloseWishModal={() => setIsWishModalOpen(false)}
            onReleaseWish={handleReleaseWish}
            onClearWishes={handleClearWishes}
            onOpenGreetingCard={() => setIsGreetingCardOpen(true)}
            onCloseGreetingCard={() => setIsGreetingCardOpen(false)}
            onOpenDailyMysteryGift={() => setOpenMysteryGiftTrigger((c) => c + 1)}
            onThrowSnowball={() => setThrowSnowballTrigger((c) => c + 1)}
            onFeedReindeer={() => setFeedReindeerTrigger((c) => c + 1)}
            onContextInteract={() => setContextInteractTrigger((c) => c + 1)}
            snowGlobeActive={snowGlobeActive}
            onToggleSnowGlobe={handleToggleSnowGlobe}
            onSnowSwirl={handleSnowSwirl}
            onToggleTelescope={() => setToggleTelescopeTrigger((c) => c + 1)}
            onCaptureSelfie={handleCaptureSelfie}
            postcardIsSelfie={postcardIsSelfie}
            isPostOfficeOpen={isPostOfficeOpen}
            onOpenPostOffice={() => setIsPostOfficeOpen(true)}
            onClosePostOffice={() => setIsPostOfficeOpen(false)}
            showOnboardingTip={showOnboardingTip}
            onboardingStep={onboardingStep}
            onAdvanceOnboarding={handleAdvanceOnboarding}
            onDismissOnboarding={handleDismissOnboarding}
            onExportVisitors={handleExportVisitors}
            onSleighSwoop={handleSleighSwoop}
            sleighPortalUnlocked={sleighPortalUnlocked}
            onEnterSleighPortal={handleEnterSleighPortal}
            isAdminMode={isAdminMode}
            onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
            creatorGreeting={creatorGreeting}
            passportState={passportState}
            isPassportModalOpen={isPassportModalOpen}
            onOpenPassportModal={() => setIsPassportModalOpen(true)}
            onClosePassportModal={() => setIsPassportModalOpen(false)}
            onResetPassport={handleResetPassport}
            isWorkshopBlueprintOpen={isWorkshopBlueprintOpen}
            onOpenWorkshopBlueprint={() => setIsWorkshopBlueprintOpen(true)}
            onCloseWorkshopBlueprint={() => setIsWorkshopBlueprintOpen(false)}
            isBoardingPassOpen={isBoardingPassOpen}
            onLaunchFromBoardingPass={handleLaunchSleighFromBoardingPass}
            onCancelBoardingPass={() => setIsBoardingPassOpen(false)}
            trainPalaceStage={trainPalaceStage}
            trainWindowLookMode={trainWindowLookMode}
            isReturnChoiceOpen={isReturnChoiceOpen}
            canPlaceTreeStar={hasChristmasStar}
            treeStarPlaced={treeStarCrowned}
            onSummonTrain={handleSummonTrain}
            onBoardTrain={handleBoardTrain}
            onTrainLook={handleTrainLook}
            onDisembarkTrain={handleDisembarkTrain}
            onBoardReturnTrain={handleBoardReturnTrain}
            onDisembarkParkTrain={handleDisembarkParkTrain}
            onExitFromPalace={handleReturnHome}
            onReturnHome={handleReturnHome}
            onAscendStarSummit={handleAscendStarSummit}
            onCollectSkyStar={handleCollectSkyStar}
            onPlaceStarOnTree={handlePlaceStarOnTree}
            micBreathEnabled={micBreath.enabled}
            micBreathSupported={micBreath.supported}
            micBreathLevel={micBreath.breathLevel}
            micBreathError={micBreath.error}
            onToggleMicBreath={() => void micBreath.toggleMic()}
            onRingCarillonNote={handleRingCarillonNote}
            onDropSleighGift={() => setDropSleighGiftTrigger((c) => c + 1)}
            onReplaySleighDrop={handleReplaySleighDrop}
            onOpenTimeCapsule={() => setIsTimeCapsuleOpen(true)}
            masterSantaHelper={masterSantaHelper}
            coinsBalance={coinsBalance}
            coinStreak={coinStreak}
            movieTicket={movieTicket}
            cinemaCoinCost={cinemaConfig.ticketCoinCost}
            isCinemaBoothModalOpen={isTicketWalletOpen && viewStage === 'park'}
            onOpenCinemaBoothModal={handleOpenParkCinemaBooth}
            onCloseCinemaBoothModal={() => setIsTicketWalletOpen(false)}
            onVerifyTicketGate={() => setVerifyTicketGateTrigger((c) => c + 1)}
            onSitAssignedSeat={() => setSitAssignedSeatTrigger((c) => c + 1)}
            onExitCinemaTheater={handleExitCinemaTheater}
            isSettingsModalOpen={isSettingsModalOpen}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            onSwitchMode={handleSwitchMode}
            onOpenVoiceNote={() => setIsVoiceNoteOpen(true)}
            onCopySceneBookmark={handleCopySceneBookmark}
            onRefreshApp={handleRefreshExperience}
            cameraHeightMode={cameraHeightMode}
            onToggleCameraHeightMode={handleToggleCameraHeightMode}
            vignetteTint={vignetteTint}
            onSelectVignetteTint={handleSelectVignetteTint}
          />
        )}

        {isBootLoading && (
          <ParkLoadingScreen
            key={`boot-${bootCycleKey}`}
            mode="boot"
            durationMs={5000}
            sceneReady={true}
            personaName={persona.displayName}
            visitorName={visitorName}
            greeting={greeting}
            syncStatusLabel={globalSyncStatusLabel}
            song={song}
            onFinished={() => setIsBootLoading(false)}
          />
        )}

        {!isBootLoading && viewStage === 'loading' && (
          <ParkLoadingScreen
            mode="park"
            sceneReady={sceneReady}
            personaName={persona.displayName}
            visitorName={visitorName}
            greeting={greeting}
            isReturnVisit={hasVisitedPark}
            syncStatusLabel={globalSyncStatusLabel}
            song={song}
            onFinished={handleLoadingFinished}
          />
        )}

        {!isBootLoading && viewStage === 'landing' && (
          <ParkLandingPage
            persona={persona}
            greeting={greeting}
            hasVisitedPark={hasVisitedPark}
            visitorName={visitorName}
            visitorPhone={visitorPhone}
            visitorCount={visitorRecords.length}
            qualityMode={qualityMode}
            song={song}
            isAdminMode={isAdminMode}
            timeCapsuleSealed={timeCapsuleSealed}
            onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            onSelectPersona={handleSelectPersona}
            onSelectQualityMode={handleSelectQualityMode}
            onEnterPark={handleEnterFromLanding}
            onEditLogin={() => setViewStage('login')}
            onExportVisitors={handleExportVisitors}
            onOpenVrGiftScanner={() => setIsVrGiftModalOpen(true)}
            onOpenTimeCapsule={() => setIsTimeCapsuleOpen(true)}
            coinsBalance={coinsBalance}
            movieTicket={movieTicket}
            cinemaConfig={cinemaConfig}
            directLinkConfig={directLinkConfig}
            directLinkProgress={directLink.progress}
            safeDirectLinkUrl={directLink.safeDirectLinkUrl}
            safeDirectLinkUrls={directLink.safeDirectLinkUrls}
            homeAdDirectLinkUrl={directLink.homeAdDirectLinkUrl}
            directLinkVerificationPhase={directLink.verificationPhase}
            directLinkCountdownSec={directLink.countdownSec}
            directLinkCountdownProgress={directLink.countdownProgress}
            directLinkNoUrlNotice={directLink.noUrlNotice}
            directLinkAwaitingFallbackReady={directLink.awaitingFallbackReady}
            isParkAccessUnlocked={isParkAccessUnlocked}
            onDirectLinkClick={directLink.handleDirectLinkClick}
            onTriggerDirectLinkVerification={directLink.triggerReturnVerification}
            onCancelPendingDirectLink={directLink.cancelPendingStep}
            onLockedParkAttempt={() => showActivityToast(t('directLinkGateBlockedNotice'), 3800)}
            onOpenMovieTheater={handleOpenMovieTheater}
            onOpenVoiceNote={() => setIsVoiceNoteOpen(true)}
            onCopyBookmark={() => handleCopySceneBookmark('home')}
            onSecretEasterEggTrigger={handleTriggerRetroEasterEgg}
            onRefreshApp={handleRefreshExperience}
          />
        )}

        {!isBootLoading && viewStage === 'countdown' && (
          <CountdownLockScreen
            config={countdownConfig}
            adminAccessCode={adminAccessCode}
            greeting={greeting}
            song={song}
            showPreviewReturn={isAdminMode && isPreviewingCountdown}
            onUnlockVipAccess={handleUnlockVipAccess}
            onUnlockSpecialAccess={handleAdminLogin}
            onCountdownReached={handleCountdownReached}
            onExitPreview={handleExitCountdownPreview}
          />
        )}

        {!isBootLoading && viewStage === 'login' && (
          <VisitorLoginStep
            visitorName={visitorName}
            visitorPhone={visitorPhone}
            initialHatScarfColor={persona.hatScarfColor}
            greeting={greeting}
            song={song}
            adminAccessCode={adminAccessCode}
            onLoginSuccess={handleLoginSuccess}
            onContinueAsGuest={handleLoginContinueAsGuest}
            onAdminLogin={handleAdminLogin}
          />
        )}

        <AdminPanelModal
          isOpen={isAdminPanelOpen}
          isInPark={viewStage === 'park'}
          visitorName={visitorName}
          lastSavedAt={adminLastSavedAt}
          visitorRecords={visitorRecords}
          santaLetterSlots={santaLetterSlots}
          sleighRideStage={sleighRideStage}
          qualityMode={qualityMode}
          resolvedQuality={resolvedQuality}
          diagnostics={diagnostics}
          skyAmbience={skyAmbience}
          ambiencePreset={ambiencePreset}
          snowIntensity={snowIntensity}
          festiveLightingBoost={festiveLightingBoost}
          luckyChestEnabled={luckyChestEnabled}
          coinDropMultiplier={coinDropMultiplier}
          creatorGreeting={creatorGreeting}
          wishes={wishes}
          mysteryState={mysteryState}
          sfxEnabled={sfxEnabled}
          audioZones={audioZones}
          song={song}
          onClose={() => setIsAdminPanelOpen(false)}
          onEnterParkAsAdmin={handleEnterParkAsAdmin}
          onExportVisitors={handleExportVisitors}
          onClearVisitors={handleClearVisitors}
          onToggleSantaLetter={handleToggleSantaLetter}
          onUnlockAllLetters={handleUnlockAllLetters}
          onResetSantaPuzzle={handleReplayCastleMystery}
          onJumpToScene={handleJumpToScene}
          onSelectQualityMode={handleSelectQualityMode}
          onChangeSnowIntensity={handleChangeSnowIntensity}
          onToggleSkyAmbience={handleToggleSkyAmbience}
          onSelectSkyAmbience={handleSelectSkyAmbience}
          resolvedSkyMood={telemetry.resolvedSkyMood}
          onSelectAmbiencePreset={handleSelectAmbiencePreset}
          onLaunchFireworks={() => setFireworksTrigger((c) => c + 1)}
          onToggleFestiveLightingBoost={handleToggleFestiveLightingBoost}
          onSwirlSnow={handleSnowSwirl}
          onRetryWebgl={handleRetryWebgl}
          onSaveCreatorGreeting={handleSaveCreatorGreeting}
          onResetCreatorGreeting={handleResetCreatorGreeting}
          onDeleteWish={handleDeleteWish}
          onClearWishes={handleClearWishes}
          onResetMysteryCooldown={handleResetMysteryCooldown}
          onToggleSfx={handleToggleSfx}
          onPlayTestCue={handlePlayTestCue}
          vrGiftConfig={vrGiftConfig}
          vrGiftClaims={vrGiftClaims}
          onSaveVrGiftConfig={handleSaveVrGiftConfig}
          onResetVrGiftConfig={handleResetVrGiftConfig}
          onResetVrGiftClaims={handleResetVrGiftClaims}
          onOpenVrGiftTest={() => {
            setIsAdminPanelOpen(false);
            setIsVrGiftModalOpen(true);
          }}
          timeCapsuleEntry={timeCapsuleEntry}
          timeCapsulePreviewUnlock={adminCapsulePreviewUnlock}
          onToggleTimeCapsulePreview={() => setAdminCapsulePreviewUnlock((p) => !p)}
          onResetTimeCapsule={handleResetTimeCapsule}
          masterSantaHelper={masterSantaHelper}
          onResetMasterSantaHelper={handleResetMasterSantaHelper}
          coinsBalance={coinsBalance}
          movieTicket={movieTicket}
          cinemaConfig={cinemaConfig}
          onSaveCinemaConfig={handleSaveCinemaConfig}
          onResetCinemaConfig={handleResetCinemaConfig}
          onAddTestCoins={handleAddTestCoins}
          onSetExactCoins={handleSetExactCoins}
          onClearCoins={handleClearCoins}
          onTriggerCoinShower={handleTriggerCoinShower}
          onToggleLuckyChestEnabled={handleToggleLuckyChestEnabled}
          onResetLuckyChestCooldown={handleResetLuckyChestCooldown}
          onChangeCoinDropMultiplier={handleChangeCoinDropMultiplier}
          onGrantFreeTicket={handleGrantFreeTicket}
          onRevokeTicket={handleRevokeTicket}
          onRegenerateTicketSerial={handleRegenerateTicketSerial}
          onOpenTheaterPreview={() => handleOpenMovieTheater()}
          countdownConfig={countdownConfig}
          onSaveCountdownConfig={handleSaveCountdownConfig}
          onResetCountdownConfig={handleResetCountdownConfig}
          onPreviewCountdownScreen={handlePreviewCountdownScreen}
          directLinkConfig={directLinkConfig}
          directLinkProgress={directLink.progress}
          onSaveDirectLinkConfig={handleSaveDirectLinkConfig}
          onResetDirectLinkConfig={handleResetDirectLinkConfig}
          onResetAllVisitorDemoState={handleResetAllVisitorDemoState}
          adminAccessCode={adminAccessCode}
          onSaveAdminAccessCode={handleSaveAdminAccessCode}
          onResetAdminAccessCode={handleResetAdminAccessCode}
          onSaveAllAdminChanges={handleSaveAllAdminChanges}
          onImportAdminConfig={handleImportAdminConfig}
          onResetAllAdminConfig={handleResetAllAdminConfig}
          globalSyncStatusLabel={globalSyncStatusLabel}
          onApplyRemoteGlobalStore={(appliedStore) => {
            applySharedStoreState(appliedStore);
            setGlobalSyncStatusLabel('Pulled latest Global Config');
          }}
        />

        <TimeCapsuleModal
          isOpen={isTimeCapsuleOpen}
          entry={timeCapsuleEntry}
          visitorName={visitorName}
          adminPreviewUnlock={adminCapsulePreviewUnlock}
          onSealCapsule={handleSealTimeCapsule}
          onResetCapsule={handleResetTimeCapsule}
          onClose={() => setIsTimeCapsuleOpen(false)}
        />

        <VrGiftScannerModal
          isOpen={isVrGiftModalOpen}
          config={vrGiftConfig}
          sfxEnabled={sfxEnabled}
          visitorName={visitorName}
          isAdminMode={isAdminMode}
          existingClaim={vrGiftClaims[getVisitorVrClaimKey(visitorName, visitorPhone)] || null}
          clueProgress={clueProgress}
          onClaimRecorded={handleRecordVrGiftClaim}
          onClose={() => setIsVrGiftModalOpen(false)}
        />

        <TicketWalletModal
          isOpen={isTicketWalletOpen}
          source={ticketWalletSource}
          coinsBalance={coinsBalance}
          movieTicket={movieTicket}
          cinemaConfig={cinemaConfig}
          visitorName={visitorName}
          isAdminMode={isAdminMode}
          onRedeemTicket={handleRedeemMovieTicket}
          onOpenTheater={() => handleOpenMovieTheater()}
          onEnterParkToCollect={() => {
            setIsTicketWalletOpen(false);
            handleEnterFromLanding('enter');
          }}
          onSelectMovie={handleSelectActiveMovie}
          onClose={() => setIsTicketWalletOpen(false)}
        />

        <SettingsModal
          isOpen={isSettingsModalOpen}
          visitorName={visitorName}
          visitorPhone={visitorPhone}
          persona={persona}
          coinsBalance={coinsBalance}
          movieTicket={movieTicket}
          cinemaConfig={cinemaConfig}
          song={song}
          sfxEnabled={sfxEnabled}
          onToggleSfx={handleToggleSfx}
          onEnterMovieHall={() => {
            setIsSettingsModalOpen(false);
            handleOpenMovieTheater();
          }}
          onEditLogin={
            viewStage !== 'park'
              ? () => {
                  setIsSettingsModalOpen(false);
                  setViewStage('login');
                }
              : undefined
          }
          onOpenVoiceNote={() => setIsVoiceNoteOpen(true)}
          onRefreshApp={handleRefreshExperience}
          onClose={() => setIsSettingsModalOpen(false)}
        />

        <LocalVoiceNoteModal
          isOpen={isVoiceNoteOpen}
          voiceNoteUrl={voiceNoteUrl}
          voiceNoteDurationSec={voiceNoteDurationSec}
          onSaveVoiceNote={handleSaveVoiceNote}
          onDeleteVoiceNote={handleDeleteVoiceNote}
          onPauseBackgroundMusic={song.pauseForExternalMedia}
          onResumeBackgroundMusic={song.resumeAfterExternalMedia}
          onClose={() => setIsVoiceNoteOpen(false)}
        />

        <GlobalExperienceOverlays
          diagnostics={viewStage === 'park' ? diagnostics : null}
          viewStage={viewStage === 'loading' ? 'landing' : viewStage}
          isCinemaFullscreen={cinemaStage === 'watching'}
          isOnline={isOnline}
          networkSyncIssue={syncBannerDismissed ? null : networkSyncIssue}
          isRetryingSync={isRetryingSync}
          onRetrySync={() => void handleRetrySync()}
          onDismissSyncBanner={() => setSyncBannerDismissed(true)}
        />

        {viewStage === 'park' && (
          <CinemaTheaterOverlay
            cinemaStage={cinemaStage}
            cinemaConfig={cinemaConfig}
            movieTicket={movieTicket}
            hasActiveHallAdmission={hasActiveHallAdmission}
            coinsBalance={coinsBalance}
            visitorName={visitorName}
            isAdminMode={isAdminMode}
            songIsPlaying={song.isPlaying}
            songVolumePct={song.volumePct}
            gateDeniedOpen={ticketGateDeniedOpen}
            activeSeatIndex={activeCinemaSeatIndex}
            activeSeatLabel={activeCinemaSeatLabel}
            onDismissGateDenied={() => setTicketGateDeniedOpen(false)}
            onOpenTicketWallet={() => {
              setTicketGateDeniedOpen(false);
              setTicketWalletSource(viewStage === 'park' ? 'park-booth' : 'home');
              setIsTicketWalletOpen(true);
            }}
            onAdminGrantTicket={isAdminMode ? handleGrantFreeTicket : undefined}
            onStandUp={() => {
              song.resumeAfterExternalMedia();
              setStandUpSeatTrigger((c) => c + 1);
            }}
            onExitTheater={handleExitCinemaTheater}
            onPauseBackgroundSong={song.pauseForExternalMedia}
            onResumeBackgroundSong={song.resumeAfterExternalMedia}
            onSwitchSeat={handleSwitchCinemaSeat}
            onSendReaction={handleSendCinemaReaction}
            onEnjoySnack={handleEnjoyCinemaSnack}
            onSelectMovie={handleSelectActiveMovie}
            onBoardReturnTrain={handleBoardReturnTrain}
          />
        )}
      </main>
    </ParkErrorBoundary>
  );
}
