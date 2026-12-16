import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  BookOpen,
  Camera,
  Check,
  Clock,
  Coffee,
  Coins,
  Compass,
  Copy,
  Cpu,
  Crosshair,
  DoorOpen,
  Download,
  Eye,
  EyeOff,
  Film,
  Flame,
  Gauge,
  Gift,
  Globe,
  Headphones,
  HeartHandshake,
  Home,
  KeyRound,
  Lightbulb,
  Lock,
  LogOut,
  Mail,
  Map,
  MessageCircle,
  Mic,
  MicOff,
  MoonStar,
  MoreHorizontal,
  Music,
  Package,
  Palette,
  PlaneLanding,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Snowflake,
  Sparkles,
  Star,
  Ticket,
  TrainFront,
  Trash2,
  User,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  CHARACTER_PRESETS,
  DEFAULT_CREATOR_GREETING,
  HAT_SCARF_SWATCHES,
  PARK_CREATOR_INFO,
  PASSPORT_STAMPS,
  SANTA_WORD,
  SKY_MOOD_OPTIONS,
  TELEPORT_SPOTS,
  TOTAL_CANDY_CANES,
  VIGNETTE_TINT_OPTIONS,
  WEATHER_MODE_OPTIONS,
  type ActivityToast,
  type CameraHeightMode,
  type CharacterPersona,
  type CreatorGreetingConfig,
  type GraphicsQualityMode,
  type MovieTicketRecord,
  type ParkAmbiencePreset,
  type ParkGreeting,
  type ParkRadarSnapshot,
  type ParkTelemetry,
  type ParkWeatherMode,
  type ParkWish,
  type PassportState,
  type ResolvedQualityTier,
  type ScreenVignetteTint,
  type SkyAmbience,
  type SleighRideStage,
  type TeleportSpot,
  type TrainPalaceStage,
  type TrainWindowLookMode,
  type WalkInputState,
  type ExperienceMode,
} from '../park/types';
import {
  ACCENT_COLOR_PRESETS,
  GEL_GLASS_THEMES,
  useWinterversePreferences,
} from '../context/WinterversePreferencesContext';
import type { LocalSongState } from '../park/useLocalSong';
import { BoardingPassModal } from './BoardingPassModal';
import { HolidayPassportModal } from './HolidayPassportModal';
import { NorthPolePostOfficeModal } from './NorthPolePostOfficeModal';
import { ParkRadarWidget } from './ParkRadarWidget';
import { PWAInstallButton } from './PWAInstallButton';
import { QrInviteCard } from './QrInviteCard';
import { ReturnChoiceModal } from './ReturnChoiceModal';
import { WorkshopBlueprintModal } from './WorkshopBlueprintModal';

interface ParkHUDProps {
  persona: CharacterPersona;
  isCharacterModalOpen: boolean;
  isExploring: boolean;
  isCapturing: boolean;
  telemetry: ParkTelemetry;
  radarData: ParkRadarSnapshot;
  skyAmbience: SkyAmbience;
  ambiencePreset: ParkAmbiencePreset;
  weatherMode?: ParkWeatherMode;
  qualityMode: GraphicsQualityMode;
  resolvedQuality: ResolvedQualityTier;
  fps: number;
  sfxEnabled: boolean;
  collectedCount: number;
  totalGifts: number;
  santaLetterSlots: boolean[];
  isGiantGiftRevealOpen: boolean;
  sleighRideStage: SleighRideStage;
  activityToast: ActivityToast | null;
  recoveryNotice: string | null;
  postcardUrl: string | null;
  greeting: ParkGreeting | null;
  visitorName?: string;
  visitorCount?: number;
  wishes: ParkWish[];
  isInviteModalOpen: boolean;
  isWishModalOpen: boolean;
  isGreetingCardOpen: boolean;
  gyroEnabled: boolean;
  pointerLocked: boolean;
  gyroNotice: string | null;
  song: LocalSongState;
  walkInputRef: React.MutableRefObject<WalkInputState>;
  onSelectPersona: (persona: CharacterPersona) => void;
  onEnterPark: () => void;
  onOpenCharacterModal: () => void;
  onSpotSanta: () => void;
  onWatchSantaArrival: () => void;
  onLaunchFireworks: () => void;
  onTriggerSantaDrop: () => void;
  onToggleSkyAmbience?: () => void;
  onSelectSkyAmbience: (mode: SkyAmbience) => void;
  onSelectAmbiencePreset: (preset: ParkAmbiencePreset) => void;
  onSelectWeatherMode?: (mode: ParkWeatherMode) => void;
  onSelectQualityMode: (mode: GraphicsQualityMode) => void;
  onTeleport: (spot: TeleportSpot) => void;
  onOpenSecretDoor: () => void;
  onEnterGiftRoom: () => void;
  onExitGiftRoom: () => void;
  onOpenGiantGift: () => void;
  onLetterHint: () => void;
  onCloseGiantGiftReveal: () => void;
  onReplayCastleMystery: () => void;
  onBoardSleighRide: () => void;
  onAscendUpper: () => void;
  onReturnFromAurora: () => void;
  onDismissRecovery: () => void;
  onToggleSfx: () => void;
  onCapturePostcard: () => void;
  onClosePostcard: () => void;
  onResetHunt: () => void;
  onResetView: () => void;
  onToggleGyro: () => void;
  onTogglePointerLock: () => void;
  onOpenInviteModal: () => void;
  onCloseInviteModal: () => void;
  onApplyGreeting: (greeting: ParkGreeting | null) => void;
  onOpenWishModal: () => void;
  onCloseWishModal: () => void;
  onReleaseWish: (text: string, author?: string) => void;
  onClearWishes: () => void;
  onOpenGreetingCard: () => void;
  onCloseGreetingCard: () => void;
  onOpenDailyMysteryGift: () => void;
  onThrowSnowball: () => void;
  onFeedReindeer: () => void;
  onContextInteract: () => void;
  snowGlobeActive: boolean;
  onToggleSnowGlobe: () => void;
  onSnowSwirl: () => void;
  onToggleTelescope: () => void;
  onCaptureSelfie: () => void;
  postcardIsSelfie?: boolean;
  isPostOfficeOpen: boolean;
  onOpenPostOffice: () => void;
  onClosePostOffice: () => void;
  showOnboardingTip: boolean;
  onboardingStep: number;
  onAdvanceOnboarding: () => void;
  onDismissOnboarding: () => void;
  onExportVisitors?: () => void;
  onSleighSwoop: () => void;
  sleighPortalUnlocked?: boolean;
  onEnterSleighPortal?: () => void;
  isAdminMode?: boolean;
  onOpenAdminPanel?: () => void;
  creatorGreeting?: CreatorGreetingConfig;
  passportState: PassportState;
  isPassportModalOpen: boolean;
  onOpenPassportModal: () => void;
  onClosePassportModal: () => void;
  onResetPassport: () => void;
  isWorkshopBlueprintOpen: boolean;
  onOpenWorkshopBlueprint: () => void;
  onCloseWorkshopBlueprint: () => void;
  isBoardingPassOpen: boolean;
  onLaunchFromBoardingPass: () => void;
  onCancelBoardingPass: () => void;
  trainPalaceStage: TrainPalaceStage;
  trainWindowLookMode?: TrainWindowLookMode;
  isReturnChoiceOpen: boolean;
  canPlaceTreeStar?: boolean;
  treeStarPlaced?: boolean;
  onSummonTrain: () => void;
  onBoardTrain: () => void;
  onTrainLook?: (mode: 'left' | 'ahead' | 'right') => void;
  onDisembarkTrain: () => void;
  onBoardReturnTrain?: () => void;
  onDisembarkParkTrain?: () => void;
  onExitFromPalace: () => void;
  onReturnHome: () => void;
  onAscendStarSummit: () => void;
  onCollectSkyStar: () => void;
  onPlaceStarOnTree: () => void;
  micBreathEnabled?: boolean;
  micBreathSupported?: boolean;
  micBreathLevel?: number;
  micBreathError?: string | null;
  onToggleMicBreath?: () => void;
  onRingCarillonNote?: (noteIndex: number) => void;
  onDropSleighGift?: () => void;
  onReplaySleighDrop?: () => void;
  onOpenTimeCapsule?: () => void;
  masterSantaHelper?: boolean;
  coinsBalance?: number;
  coinStreak?: number;
  movieTicket?: MovieTicketRecord | null;
  cinemaCoinCost?: number;
  isCinemaBoothModalOpen?: boolean;
  onOpenCinemaBoothModal?: () => void;
  onCloseCinemaBoothModal?: () => void;
  onVerifyTicketGate?: () => void;
  onSitAssignedSeat?: () => void;
  onExitCinemaTheater?: () => void;
  isSettingsModalOpen?: boolean;
  onOpenSettings?: () => void;
  onSwitchMode?: (mode: ExperienceMode) => void;
  onOpenVoiceNote?: () => void;
  onCopySceneBookmark?: (spotId?: string) => void;
  onRefreshApp?: () => void;
  cameraHeightMode?: CameraHeightMode;
  onToggleCameraHeightMode?: () => void;
  vignetteTint?: ScreenVignetteTint;
  onSelectVignetteTint?: (tint: ScreenVignetteTint) => void;
}

const LANTERN_SWATCHES = [
  { label: 'Holly Red', color: '#ff5a5f', hex: 0xff5a5f },
  { label: 'Ice Blue', color: '#7dd3fc', hex: 0x7dd3fc },
  { label: 'Golden Lights', color: '#fbbf24', hex: 0xfbbf24 },
  { label: 'Snow White', color: '#e0f2fe', hex: 0xe0f2fe },
  { label: 'Pine Evergreen', color: '#34d399', hex: 0x34d399 },
];

const INVITE_ACCENTS = [
  { label: 'Fairy Gold', color: '#fbbf24' },
  { label: 'Aurora Emerald', color: '#34d399' },
  { label: 'Glacier Cyan', color: '#7dd3fc' },
  { label: 'Holly Ruby', color: '#ff5a5f' },
];

const CARILLON_KEYS = ['C', 'D', 'E', 'G', 'A'] as const;

function headingToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export const ParkHUD: React.FC<ParkHUDProps> = ({
  persona,
  isCharacterModalOpen,
  isExploring,
  isCapturing,
  telemetry,
  radarData,
  skyAmbience,
  ambiencePreset,
  weatherMode = 'light_snow',
  qualityMode,
  resolvedQuality,
  fps,
  sfxEnabled,
  collectedCount,
  totalGifts,
  santaLetterSlots,
  isGiantGiftRevealOpen,
  sleighRideStage,
  activityToast,
  recoveryNotice,
  postcardUrl,
  greeting,
  visitorName = '',
  visitorCount = 0,
  wishes,
  isInviteModalOpen,
  isWishModalOpen,
  isGreetingCardOpen,
  gyroEnabled,
  pointerLocked,
  gyroNotice,
  song,
  walkInputRef,
  onSelectPersona,
  onEnterPark,
  onOpenCharacterModal,
  onSpotSanta,
  onWatchSantaArrival,
  onLaunchFireworks,
  onTriggerSantaDrop,
  onToggleSkyAmbience,
  onSelectSkyAmbience,
  onSelectAmbiencePreset,
  onSelectWeatherMode,
  onSelectQualityMode,
  onTeleport,
  onOpenSecretDoor,
  onEnterGiftRoom,
  onExitGiftRoom,
  onOpenGiantGift,
  onLetterHint,
  onCloseGiantGiftReveal,
  onReplayCastleMystery,
  onBoardSleighRide,
  onAscendUpper,
  onReturnFromAurora,
  onDismissRecovery,
  onToggleSfx,
  onCapturePostcard,
  onClosePostcard,
  onResetHunt,
  onResetView,
  onToggleGyro,
  onTogglePointerLock,
  onOpenInviteModal,
  onCloseInviteModal,
  onApplyGreeting,
  onOpenWishModal,
  onCloseWishModal,
  onReleaseWish,
  onClearWishes,
  onOpenGreetingCard,
  onCloseGreetingCard,
  onOpenDailyMysteryGift,
  onThrowSnowball,
  onFeedReindeer,
  onContextInteract,
  snowGlobeActive,
  onToggleSnowGlobe,
  onSnowSwirl,
  onToggleTelescope,
  onCaptureSelfie,
  postcardIsSelfie = false,
  isPostOfficeOpen,
  onOpenPostOffice,
  onClosePostOffice,
  showOnboardingTip,
  onboardingStep,
  onAdvanceOnboarding,
  onDismissOnboarding,
  onExportVisitors,
  onSleighSwoop,
  sleighPortalUnlocked = false,
  onEnterSleighPortal,
  isAdminMode = false,
  onOpenAdminPanel,
  creatorGreeting = DEFAULT_CREATOR_GREETING,
  passportState,
  isPassportModalOpen,
  onOpenPassportModal,
  onClosePassportModal,
  onResetPassport,
  isWorkshopBlueprintOpen,
  onOpenWorkshopBlueprint,
  onCloseWorkshopBlueprint,
  isBoardingPassOpen,
  onLaunchFromBoardingPass,
  onCancelBoardingPass,
  trainPalaceStage,
  trainWindowLookMode = 'ahead',
  isReturnChoiceOpen,
  canPlaceTreeStar = false,
  treeStarPlaced = false,
  onSummonTrain,
  onBoardTrain,
  onTrainLook,
  onDisembarkTrain,
  onBoardReturnTrain,
  onDisembarkParkTrain,
  onExitFromPalace,
  onReturnHome,
  onAscendStarSummit,
  onCollectSkyStar,
  onPlaceStarOnTree,
  micBreathEnabled = false,
  micBreathSupported = false,
  micBreathLevel = 0,
  micBreathError = null,
  onToggleMicBreath,
  onRingCarillonNote,
  onDropSleighGift,
  onReplaySleighDrop,
  onOpenTimeCapsule,
  masterSantaHelper = false,
  coinsBalance = 0,
  coinStreak = 0,
  movieTicket = null,
  cinemaCoinCost = 5,
  isCinemaBoothModalOpen = false,
  onOpenCinemaBoothModal,
  onCloseCinemaBoothModal,
  onVerifyTicketGate,
  onSitAssignedSeat,
  onExitCinemaTheater,
  isSettingsModalOpen = false,
  onOpenSettings,
  onSwitchMode,
  onOpenVoiceNote,
  onCopySceneBookmark,
  onRefreshApp,
  cameraHeightMode = 'walk',
  onToggleCameraHeightMode,
  vignetteTint = 'auto',
  onSelectVignetteTint,
}) => {
  const {
    language,
    toggleLanguage,
    t,
    accentId,
    setAccentId,
    glassThemeId,
    setGlassThemeId,
    showTelemetryPill,
    toggleTelemetryPill,
    quietMode,
    toggleQuietMode,
  } = useWinterversePreferences();
  const [pureView, setPureView] = useState(false);
  const [showCompassTape, setShowCompassTape] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024,
  );
  const [radarOpen, setRadarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024,
  );
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [moodDrawerOpen, setMoodDrawerOpen] = useState(false);
  const [sprintActive, setSprintActive] = useState(false);

  const [draftName, setDraftName] = useState(persona.displayName);
  const [selectedPresetId, setSelectedPresetId] = useState(persona.id);
  const [draftSwatch, setDraftSwatch] = useState({
    color: persona.lanternColor,
    hex: persona.accentHex,
  });
  const [draftHatScarf, setDraftHatScarf] = useState({
    color: persona.hatScarfColor,
    hex: persona.hatScarfHex,
  });

  // Invite / Greeting Card modal state
  const [inviteRecipient, setInviteRecipient] = useState(greeting?.recipient ?? '');
  const [inviteSender, setInviteSender] = useState(greeting?.sender ?? '');
  const [inviteNote, setInviteNote] = useState(greeting?.note ?? '');
  const [inviteWish, setInviteWish] = useState(greeting?.wish ?? greeting?.note ?? '');
  const [inviteAccent, setInviteAccent] = useState(greeting?.accent ?? '#fbbf24');
  const [copiedLink, setCopiedLink] = useState(false);

  // Send a Wish Sky Lantern & 3D Wish Wall modal state
  const [wishDraft, setWishDraft] = useState('');
  const [wishAuthor, setWishAuthor] = useState(visitorName);

  // Smooth Virtual Analog Thumb-Stick state
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  useEffect(() => {
    setDraftName(persona.displayName);
    setSelectedPresetId(persona.id);
    setDraftSwatch({ color: persona.lanternColor, hex: persona.accentHex });
    setDraftHatScarf({ color: persona.hatScarfColor, hex: persona.hatScarfHex });
  }, [persona]);

  useEffect(() => {
    if (isWishModalOpen) {
      setWishAuthor((prev) => prev || visitorName);
    }
  }, [isWishModalOpen, visitorName]);

  useEffect(() => {
    if (isInviteModalOpen) {
      setInviteRecipient(greeting?.recipient ?? '');
      setInviteSender(greeting?.sender ?? '');
      setInviteNote(greeting?.note ?? '');
      setInviteWish(greeting?.wish ?? greeting?.note ?? '');
      setInviteAccent(greeting?.accent ?? '#fbbf24');
      setCopiedLink(false);
    }
  }, [isInviteModalOpen, greeting]);

  // Keep walkInputRef.current.sprint synced cleanly
  useEffect(() => {
    walkInputRef.current.sprint = sprintActive;
  }, [sprintActive, walkInputRef]);

  // Auto-close floating drawers if cinematic sleigh ride starts
  useEffect(() => {
    if (sleighRideStage !== 'idle') {
      setMoreMenuOpen(false);
      setRadarOpen(false);
    }
  }, [sleighRideStage]);

  // Keyboard shortcut 'H' to toggle Pure View, 'Escape' to close active drawers/modals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isCinemaBoothModalOpen && onCloseCinemaBoothModal) {
          onCloseCinemaBoothModal();
          return;
        }
        if (isBoardingPassOpen) {
          onCancelBoardingPass();
          return;
        }
        if (isWorkshopBlueprintOpen) {
          onCloseWorkshopBlueprint();
          return;
        }
        if (isPassportModalOpen) {
          onClosePassportModal();
          return;
        }
        if (isPostOfficeOpen) {
          onClosePostOffice();
          return;
        }
        if (telemetry.telescopeActive) {
          onToggleTelescope();
          return;
        }
        if (snowGlobeActive) {
          onToggleSnowGlobe();
          return;
        }
        if (isGiantGiftRevealOpen) {
          onCloseGiantGiftReveal();
          return;
        }
        if (isInviteModalOpen) {
          onCloseInviteModal();
          return;
        }
        if (isWishModalOpen) {
          onCloseWishModal();
          return;
        }
        if (isGreetingCardOpen) {
          onCloseGreetingCard();
          return;
        }
        if (postcardUrl) {
          onClosePostcard();
          return;
        }
        if (isCharacterModalOpen) {
          onEnterPark();
          return;
        }
        if (moodDrawerOpen) {
          setMoodDrawerOpen(false);
          return;
        }
        if (moreMenuOpen) {
          setMoreMenuOpen(false);
          return;
        }
        if (radarOpen) {
          setRadarOpen(false);
          return;
        }
        if (pureView) {
          setPureView(false);
          return;
        }
      }
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'h' || e.key === 'H') {
        setPureView((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isPostOfficeOpen,
    telemetry.telescopeActive,
    snowGlobeActive,
    isGiantGiftRevealOpen,
    isInviteModalOpen,
    isWishModalOpen,
    isGreetingCardOpen,
    postcardUrl,
    isCharacterModalOpen,
    moodDrawerOpen,
    moreMenuOpen,
    radarOpen,
    pureView,
    isBoardingPassOpen,
    isWorkshopBlueprintOpen,
    isPassportModalOpen,
    isCinemaBoothModalOpen,
    onCloseCinemaBoothModal,
    onCancelBoardingPass,
    onCloseWorkshopBlueprint,
    onClosePassportModal,
    onClosePostOffice,
    onToggleTelescope,
    onToggleSnowGlobe,
    onCloseGiantGiftReveal,
    onCloseInviteModal,
    onCloseWishModal,
    onCloseGreetingCard,
    onClosePostcard,
    onEnterPark,
  ]);

  const resetStick = useCallback(() => {
    stickPointerIdRef.current = null;
    walkInputRef.current.moveX = 0;
    walkInputRef.current.moveY = 0;
    setStickOffset({ x: 0, y: 0 });
    setStickActive(false);
  }, [walkInputRef]);

  useEffect(() => {
    const onBlur = () => {
      resetStick();
      setSprintActive(false);
      walkInputRef.current.sprint = false;
    };
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      walkInputRef.current.moveX = 0;
      walkInputRef.current.moveY = 0;
      walkInputRef.current.sprint = false;
    };
  }, [resetStick, walkInputRef]);

  // Brief celebratory beat after "Merry Christmas, [Name]!" before Santa arrives for pickup
  useEffect(() => {
    if (!isGiantGiftRevealOpen || isCharacterModalOpen || sleighRideStage !== 'idle') return;
    const timer = window.setTimeout(() => {
      onBoardSleighRide();
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [isGiantGiftRevealOpen, isCharacterModalOpen, sleighRideStage, onBoardSleighRide]);

  // Nearest landmark for subtle top-bar spatial awareness
  const nearestLandmark = useMemo(() => {
    if (telemetry.cinemaStage === 'foyer_open') return 'Cinema Hall';
    if (telemetry.cinemaStage === 'outside_gate') return 'Cinema Gate';
    if (trainPalaceStage === 'train_ride') return 'Express Train';
    if (trainPalaceStage === 'train_return_ride') return 'Return Express';
    if (trainPalaceStage === 'movie_hall_stop') return 'Movie Hall Stop';
    if (trainPalaceStage === 'movie_hall_docked') return 'Movie Hall';
    if (trainPalaceStage === 'park_return_stop') return 'Park Station';
    if (trainPalaceStage === 'park_docked') return 'Plaza Station';
    if (telemetry.inGiftRoom) return 'Gift Room';
    let bestLabel = 'Tree';
    let bestDist = Infinity;
    for (const spot of TELEPORT_SPOTS) {
      const d = Math.hypot(radarData.playerX - spot.x, radarData.playerZ - spot.z);
      if (d < bestDist) {
        bestDist = d;
        bestLabel = spot.shortLabel;
      }
    }
    return bestDist <= 14 ? bestLabel : `${Math.round(telemetry.distanceFromTree)}m Tree`;
  }, [
    telemetry.cinemaStage,
    trainPalaceStage,
    telemetry.inGiftRoom,
    telemetry.distanceFromTree,
    radarData.playerX,
    radarData.playerZ,
  ]);

  const passportEarnedCount = useMemo(
    () => PASSPORT_STAMPS.filter((s) => Boolean(passportState.stamps[s.id])).length,
    [passportState],
  );

  if (
    isCapturing ||
    telemetry.cinemaStage === 'seated_loading' ||
    telemetry.cinemaStage === 'watching'
  ) {
    return null;
  }

  const anyModalOpen =
    isCharacterModalOpen ||
    Boolean(postcardUrl) ||
    isInviteModalOpen ||
    isWishModalOpen ||
    isGreetingCardOpen ||
    isGiantGiftRevealOpen ||
    isPostOfficeOpen ||
    isBoardingPassOpen ||
    isReturnChoiceOpen ||
    isWorkshopBlueprintOpen ||
    isPassportModalOpen ||
    isCinemaBoothModalOpen ||
    isSettingsModalOpen;

  const buildShareUrl = (
    rec: string,
    snd: string,
    note: string,
    wish: string,
    accent: string,
  ) => {
    if (typeof window === 'undefined') return '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('to');
      url.searchParams.delete('from');
      url.searchParams.delete('note');
      url.searchParams.delete('wish');
      url.searchParams.delete('accent');
      const cleanRec = rec.trim();
      const cleanSnd = snd.trim();
      const cleanNote = note.trim();
      const cleanWish = wish.trim();
      if (cleanRec) url.searchParams.set('to', cleanRec);
      if (cleanSnd) url.searchParams.set('from', cleanSnd);
      if (cleanNote) url.searchParams.set('note', cleanNote);
      if (cleanWish) url.searchParams.set('wish', cleanWish);
      if (accent && (cleanSnd || cleanWish)) url.searchParams.set('accent', accent);
      return url.toString();
    } catch {
      return '';
    }
  };

  const shareUrl = buildShareUrl(inviteRecipient, inviteSender, inviteNote, inviteWish, inviteAccent);
  const whatsappText = [
    inviteRecipient.trim()
      ? `Merry Christmas, ${inviteRecipient.trim()}!`
      : 'Merry Christmas!',
    inviteSender.trim() ? `Invited by ${inviteSender.trim()} ✨` : '',
    (inviteWish.trim() || inviteNote.trim()) ? `"${inviteWish.trim() || inviteNote.trim()}"` : '',
    shareUrl ? `Open your 3D Christmas Park card: ${shareUrl}` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const handleCopyInviteLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleApplyBanner = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRec = inviteRecipient.trim();
    const cleanSnd = inviteSender.trim();
    const cleanNote = inviteNote.trim();
    const cleanWish = inviteWish.trim();
    if (!cleanRec && !cleanSnd && !cleanNote && !cleanWish) {
      onApplyGreeting(null);
    } else {
      onApplyGreeting({
        recipient: cleanRec,
        sender: cleanSnd,
        note: cleanNote || undefined,
        wish: cleanWish || undefined,
        accent: inviteAccent || undefined,
      });
    }
    onCloseInviteModal();
  };

  const handleWishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = wishDraft.trim();
    if (!clean) return;
    onReleaseWish(clean, wishAuthor.trim() || undefined);
    setWishDraft('');
    onCloseWishModal();
  };

  const applyPreset = (preset: CharacterPersona) => {
    setSelectedPresetId(preset.id);
    setDraftName(preset.displayName);
    setDraftSwatch({ color: preset.lanternColor, hex: preset.accentHex });
    setDraftHatScarf({ color: preset.hatScarfColor, hex: preset.hatScarfHex });
    onSelectPersona(preset);
  };

  const handleConfirmEnter = (e: React.FormEvent) => {
    e.preventDefault();
    const basePreset =
      CHARACTER_PRESETS.find((p) => p.id === selectedPresetId) || CHARACTER_PRESETS[0];
    const trimmed = draftName.trim();
    const isCustomName = trimmed.length > 0 && trimmed !== basePreset.displayName;
    onSelectPersona({
      ...basePreset,
      id: isCustomName ? 'custom' : basePreset.id,
      displayName: trimmed.length > 0 ? trimmed : basePreset.displayName,
      lanternColor: draftSwatch.color,
      accentHex: draftSwatch.hex,
      hatScarfColor: draftHatScarf.color,
      hatScarfHex: draftHatScarf.hex,
    });
    onEnterPark();
  };

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxRadius = Math.max(22, rect.width * 0.35);
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxRadius, dist);
    const scale = dist > 0.001 ? clampedDist / dist : 0;
    const ox = dx * scale;
    const oy = dy * scale;
    const nx = ox / maxRadius;
    const ny = oy / maxRadius;
    walkInputRef.current.moveX = Math.abs(nx) < 0.08 ? 0 : nx;
    walkInputRef.current.moveY = Math.abs(ny) < 0.08 ? 0 : -ny;
    setStickOffset({ x: ox, y: oy });
  };

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    stickPointerIdRef.current = e.pointerId;
    setStickActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic event capture errors
    }
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    resetStick();
  };

  const handleSharePostcard = async () => {
    if (!postcardUrl || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      const res = await fetch(postcardUrl);
      const blob = await res.blob();
      const file = new File(
        [blob],
        postcardIsSelfie ? 'christmas-park-selfie.png' : 'christmas-park-postcard.png',
        { type: 'image/png' },
      );
      await navigator.share({
        title: postcardIsSelfie
          ? 'RainyFocus · Winter Explorer Selfie'
          : 'RainyFocus · Christmas Park VR Postcard',
        text: `Exploring Christmas Park VR as ${persona.displayName}!`,
        files: [file],
      });
    } catch {
      // User dismissed share sheet or file share unsupported; download button remains available
    }
  };

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const huntComplete = collectedCount >= totalGifts;
  const letterCount = santaLetterSlots.filter(Boolean).length;
  const allLettersFound = letterCount >= SANTA_WORD.length;
  const cardinal = headingToCardinal(telemetry.headingDeg);

  const computeSignedDeltaDeg = (tx: number, tz: number) => {
    const dx = tx - radarData.playerX;
    const dz = tz - radarData.playerZ;
    const bearingDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    return ((bearingDeg - telemetry.headingDeg + 540) % 360) - 180;
  };

  const compassCardinals = [
    { deg: 0, label: 'N', major: true },
    { deg: 45, label: 'NE', major: false },
    { deg: 90, label: 'E', major: true },
    { deg: 135, label: 'SE', major: false },
    { deg: 180, label: 'S', major: true },
    { deg: 225, label: 'SW', major: false },
    { deg: 270, label: 'W', major: true },
    { deg: 315, label: 'NW', major: false },
  ];

  const compassMarkers = [
    { id: 'castle', label: 'Castle', x: 0, z: -35.4, color: '#7dd3fc' },
    { id: 'door', label: 'Door', x: 0, z: -42.65, color: '#34d399' },
    { id: 'tree', label: 'Tree', x: 0, z: 0, color: '#fbbf24' },
    { id: 'rink', label: 'Rink', x: -14.5, z: 5.5, color: '#38bdf8' },
    { id: 'board', label: 'Board', x: -8.35, z: -22.4, color: '#fde047' },
    { id: 'bakery', label: 'Bakery', x: 19.5, z: 12.5, color: '#fb923c' },
    { id: 'igloo', label: 'Igloo', x: -24.5, z: 14.5, color: '#67e8f9' },
    { id: 'falls', label: 'Falls', x: -28.5, z: -4.5, color: '#38bdf8' },
    { id: 'santa', label: 'Santa', x: radarData.santa.x, z: radarData.santa.z, color: '#ff5a5f' },
  ];

  // Context-sensitive Primary Action button descriptor for Bottom-Right Thumb Dock
  const primaryAction = (() => {
    if (trainPalaceStage === 'park_return_stop') {
      return {
        label: 'Step Off into 3D Park',
        icon: Sparkles,
        highlighted: true,
        tone: 'from-[#34d399] via-[#7dd3fc] to-[#fbbf24] text-[#050814] shadow-[0_10px_28px_rgba(52,211,153,0.46)]',
        onClick: onDisembarkParkTrain || onContextInteract,
      };
    }
    if (trainPalaceStage === 'train_waiting' || trainPalaceStage === 'train_arriving') {
      return {
        label: 'Sit by Window · Board Train',
        icon: TrainFront,
        highlighted: true,
        tone: 'from-[#ff5a5f] via-[#fbbf24] to-[#34d399] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.45)]',
        onClick: onBoardTrain,
      };
    }
    if (trainPalaceStage === 'movie_hall_stop') {
      return {
        label: 'Get Off at Movie Hall',
        icon: Film,
        highlighted: true,
        tone: 'from-[#34d399] via-[#7dd3fc] to-[#fbbf24] text-[#050814] shadow-[0_10px_28px_rgba(52,211,153,0.45)]',
        onClick: onDisembarkTrain,
      };
    }
    if (telemetry.cinemaStage === 'outside_gate') {
      if (telemetry.nearCinemaTicketKiosk && onOpenCinemaBoothModal) {
        return {
          label:
            movieTicket?.status === 'unused'
              ? 'View Active Movie Ticket'
              : `Buy Movie Ticket (${coinsBalance}/${cinemaCoinCost})`,
          icon: Ticket,
          highlighted: true,
          tone: 'from-[#fbbf24] via-[#f59e0b] to-[#34d399] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.46)]',
          onClick: onOpenCinemaBoothModal,
        };
      }
      if (
        telemetry.nearTrainReturn &&
        !telemetry.nearCinemaGate &&
        !telemetry.nearCinemaTicketKiosk &&
        onBoardReturnTrain
      ) {
        return {
          label: 'Take Train Back to Park',
          icon: TrainFront,
          highlighted: true,
          tone: 'from-[#34d399] via-[#7dd3fc] to-[#fbbf24] text-[#050814] shadow-[0_10px_28px_rgba(52,211,153,0.46)]',
          onClick: onBoardReturnTrain,
        };
      }
      if (movieTicket?.status !== 'unused' && !telemetry.nearCinemaGate && onOpenCinemaBoothModal) {
        return {
          label: `Hall Box Office · ${coinsBalance}/${cinemaCoinCost}`,
          icon: Ticket,
          highlighted: true,
          tone: 'from-[#fbbf24] via-[#f59e0b] to-[#34d399] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.46)]',
          onClick: onOpenCinemaBoothModal,
        };
      }
      return {
        label: telemetry.nearCinemaGate
          ? 'Scan Ticket & Open Gate'
          : 'Scan Ticket at Gate',
        icon: Ticket,
        highlighted: true,
        tone: 'from-[#fbbf24] via-[#f59e0b] to-[#34d399] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.46)]',
        onClick: onVerifyTicketGate || onContextInteract,
      };
    }
    if (telemetry.cinemaStage === 'foyer_open') {
      if (telemetry.nearAssignedSeat) {
        return {
          label: 'Sit in VIP Seat',
          icon: Film,
          highlighted: true,
          tone: 'from-[#34d399] via-[#7dd3fc] to-[#fbbf24] text-[#050814] shadow-[0_10px_28px_rgba(52,211,153,0.46)]',
          onClick: onSitAssignedSeat || onContextInteract,
        };
      }
      return {
        label: 'Walk to VIP Seat',
        icon: Sparkles,
        highlighted: false,
        tone: '',
        onClick: onSitAssignedSeat || onContextInteract,
      };
    }
    if (trainPalaceStage === 'movie_hall_docked' && onBoardReturnTrain) {
      return {
        label: 'Board Return Train · 3D Park',
        icon: TrainFront,
        highlighted: true,
        tone: 'from-[#34d399] via-[#7dd3fc] to-[#fbbf24] text-[#050814] shadow-[0_10px_28px_rgba(52,211,153,0.45)]',
        onClick: onBoardReturnTrain,
      };
    }
    if (trainPalaceStage === 'park_docked' && telemetry.nearTrainBoard) {
      return {
        label: 'Board Express Train · Movie Hall',
        icon: TrainFront,
        highlighted: true,
        tone: 'from-[#ff5a5f] via-[#fbbf24] to-[#34d399] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.45)]',
        onClick: onBoardTrain,
      };
    }
    if (telemetry.snowGlobeActive) {
      return {
        label: 'Swirl Snow',
        icon: Snowflake,
        highlighted: true,
        tone: 'from-[#7dd3fc] via-[#e0f2fe] to-[#fbbf24] text-[#050814] shadow-[0_10px_26px_rgba(125,211,252,0.42)]',
        onClick: onSnowSwirl,
      };
    }
    if (telemetry.telescopeActive) {
      return {
        label: 'Exit Telescope',
        icon: X,
        highlighted: true,
        tone: 'from-[#fbbf24] to-[#f59e0b] text-[#050814] shadow-[0_10px_24px_rgba(251,191,36,0.38)]',
        onClick: onToggleTelescope,
      };
    }
    if (telemetry.nearGiantGift && !telemetry.giantGiftOpened) {
      return {
        label: 'Open Giant Gift',
        icon: Gift,
        highlighted: true,
        tone: 'from-[#ff5a5f] via-[#fbbf24] to-[#f59e0b] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.42)]',
        onClick: onOpenGiantGift,
      };
    }
    if (telemetry.inGiftRoom && telemetry.giantGiftOpened) {
      return {
        label: "Board Santa's Sleigh",
        icon: Sparkles,
        highlighted: true,
        tone: 'from-[#ff5a5f] via-[#fbbf24] to-[#34d399] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.46)]',
        onClick: onBoardSleighRide,
      };
    }
    if (!telemetry.inGiftRoom && telemetry.nearSecretDoor) {
      return {
        label: telemetry.secretDoorOpen ? 'Enter Gift Room' : 'Open Door',
        icon: telemetry.secretDoorOpen ? DoorOpen : KeyRound,
        highlighted: true,
        tone: 'from-[#fbbf24] to-[#34d399] text-[#050814] shadow-[0_10px_26px_rgba(52,211,153,0.34)]',
        onClick: telemetry.secretDoorOpen ? onEnterGiftRoom : onOpenSecretDoor,
      };
    }
    if (
      (trainPalaceStage === 'inactive' || trainPalaceStage === 'park_docked') &&
      !telemetry.inGiftRoom &&
      !telemetry.nearSecretDoor &&
      (telemetry.starCollected || canPlaceTreeStar) &&
      !(telemetry.treeStarPlaced || treeStarPlaced)
    ) {
      return {
        label: 'Place Star on Giant Tree',
        icon: Star,
        highlighted: true,
        tone: 'from-[#fde047] via-[#fbbf24] to-[#f59e0b] text-[#050814] shadow-[0_10px_30px_rgba(253,224,71,0.48)]',
        onClick: onPlaceStarOnTree,
      };
    }
    if (telemetry.inGiftRoom) {
      return {
        label: 'Exit Room',
        icon: LogOut,
        highlighted: true,
        tone: 'from-[#7dd3fc] to-[#38bdf8] text-[#050814] shadow-[0_8px_22px_rgba(125,211,252,0.32)]',
        onClick: onExitGiftRoom,
      };
    }
    if (telemetry.nearSleighPortal) {
      return {
        label: 'Enter Sleigh Portal',
        icon: Sparkles,
        highlighted: true,
        tone: 'from-[#34d399] via-[#7dd3fc] to-[#fbbf24] text-[#050814] shadow-[0_10px_28px_rgba(52,211,153,0.42)]',
        onClick: onEnterSleighPortal || onBoardSleighRide,
      };
    }
    if (telemetry.nearCocoaStall) {
      return {
        label: telemetry.cocoaWarmthActive ? 'Warming Cocoa' : 'Sip Hot Cocoa',
        icon: Coffee,
        highlighted: true,
        tone: 'from-[#fb923c] to-[#fbbf24] text-[#050814] shadow-[0_10px_26px_rgba(251,146,60,0.42)]',
        onClick: onContextInteract,
      };
    }
    if (telemetry.nearLuckyChest) {
      const chestReady = telemetry.luckyChestReady !== false;
      return {
        label: chestReady ? 'Open Lucky Chest (+3)' : 'Lucky Chest Recharging',
        icon: Sparkles,
        highlighted: chestReady,
        tone: 'from-[#fbbf24] via-[#f59e0b] to-[#34d399] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.48)]',
        onClick: onContextInteract,
      };
    }
    if (telemetry.nearClockTower) {
      return {
        label: telemetry.clockCelebrating ? '2027 Celebrating!' : 'Celebrate 2027',
        icon: Clock,
        highlighted: true,
        tone: 'from-[#fde047] via-[#fbbf24] to-[#7dd3fc] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.45)]',
        onClick: onContextInteract,
      };
    }
    if (telemetry.nearTimeCapsule) {
      return {
        label: telemetry.timeCapsuleUnlocked
          ? 'Open 2027 Capsule'
          : telemetry.timeCapsuleSealed
            ? 'View 2027 Capsule'
            : 'Seal 2027 Capsule',
        icon: telemetry.timeCapsuleUnlocked ? Sparkles : Lock,
        highlighted: true,
        tone: telemetry.timeCapsuleUnlocked
          ? 'from-[#fbbf24] via-[#34d399] to-[#7dd3fc] text-[#050814] shadow-[0_10px_28px_rgba(251,191,36,0.45)]'
          : 'from-[#7dd3fc] via-[#c4b5fd] to-[#34d399] text-[#050814] shadow-[0_10px_26px_rgba(125,211,252,0.42)]',
        onClick: onOpenTimeCapsule || onContextInteract,
      };
    }
    if (telemetry.nearPostOffice) {
      return {
        label: 'Post Office',
        icon: Mail,
        highlighted: true,
        tone: 'from-[#ff5a5f] to-[#fbbf24] text-[#050814] shadow-[0_10px_26px_rgba(255,90,95,0.38)]',
        onClick: onOpenPostOffice,
      };
    }
    if (telemetry.nearTelescope) {
      return {
        label: 'Use Telescope',
        icon: Crosshair,
        highlighted: true,
        tone: 'from-[#fbbf24] to-[#7dd3fc] text-[#050814] shadow-[0_10px_26px_rgba(125,211,252,0.36)]',
        onClick: onToggleTelescope,
      };
    }
    if (telemetry.nearMysteryGift && !telemetry.mysteryGiftOpenedToday) {
      return {
        label: 'Mystery Gift',
        icon: Gift,
        highlighted: true,
        tone: 'from-[#fbbf24] to-[#f97316] text-[#050814] shadow-[0_10px_26px_rgba(251,191,36,0.38)]',
        onClick: onOpenDailyMysteryGift,
      };
    }
    if (telemetry.nearSnowballGame) {
      return {
        label: t('snowballTossCta'),
        icon: Snowflake,
        highlighted: true,
        tone: 'from-[#7dd3fc] to-[#38bdf8] text-[#050814] shadow-[0_10px_24px_rgba(56,189,248,0.36)]',
        onClick: onThrowSnowball,
      };
    }
    if (telemetry.nearWishWall) {
      return {
        label: 'Write Wish',
        icon: Send,
        highlighted: true,
        tone: 'from-[#c4b5fd] to-[#7dd3fc] text-[#050814] shadow-[0_10px_24px_rgba(196,181,253,0.34)]',
        onClick: onOpenWishModal,
      };
    }
    if (telemetry.nearWorkshopTerminal) {
      return {
        label: 'Workshop Blueprint',
        icon: Cpu,
        highlighted: true,
        tone: 'from-[#38bdf8] via-[#7dd3fc] to-[#fbbf24] text-[#050814] shadow-[0_10px_24px_rgba(56,189,248,0.36)]',
        onClick: onOpenWorkshopBlueprint,
      };
    }
    if (telemetry.nearSecretClue) {
      return {
        label: 'Read Secret Book',
        icon: BookOpen,
        highlighted: true,
        tone: 'from-[#ffd166] via-[#f59e0b] to-[#67e8f9] text-[#050814] shadow-[0_10px_26px_rgba(255,209,102,0.42)]',
        onClick: onContextInteract,
      };
    }
    if (telemetry.nearFireplace) {
      return {
        label: 'Warm by Hearth',
        icon: Flame,
        highlighted: true,
        tone: 'from-[#fb923c] to-[#fbbf24] text-[#050814] shadow-[0_10px_24px_rgba(251,146,60,0.34)]',
        onClick: onContextInteract,
      };
    }
    if (telemetry.nearReindeerFeed) {
      return {
        label:
          (telemetry.treatsFedCount ?? 0) > 0
            ? `Feed Carrot · ${telemetry.treatsFedCount}`
            : 'Feed Carrot',
        icon: HeartHandshake,
        highlighted: true,
        tone: 'from-[#fbbf24] to-[#34d399] text-[#050814] shadow-[0_10px_24px_rgba(52,211,153,0.34)]',
        onClick: onFeedReindeer,
      };
    }
    if (telemetry.nearGoldenGiftLabel) {
      return {
        label: 'Collect Gift',
        icon: Gift,
        highlighted: true,
        tone: 'from-[#fde047] to-[#f59e0b] text-[#050814] shadow-[0_10px_26px_rgba(251,191,36,0.42)]',
        onClick: onContextInteract,
      };
    }
    if (telemetry.nearTreeBell) {
      return {
        label: 'Ring Bell',
        icon: Bell,
        highlighted: true,
        tone: 'from-[#fbbf24] to-[#fde68a] text-[#050814] shadow-[0_8px_22px_rgba(251,191,36,0.34)]',
        onClick: onContextInteract,
      };
    }
    return {
      label: 'Sparkle',
      icon: Sparkles,
      highlighted: false,
      tone: '',
      onClick: onContextInteract,
    };
  })();

  const resolvedVignetteTint: Exclude<ScreenVignetteTint, 'auto'> = (() => {
    if (vignetteTint !== 'auto') return vignetteTint;
    const mood = telemetry.resolvedSkyMood ?? 'starry';
    if (mood === 'aurora') return 'aurora';
    if (mood === 'dusk') return 'amber';
    if (mood === 'storm') return 'frost';
    return 'gel';
  })();

  const vignetteGradient =
    resolvedVignetteTint === 'aurora'
      ? 'radial-gradient(circle at center, transparent 60%, rgba(52, 211, 153, 0.13) 86%, rgba(16, 185, 129, 0.27) 100%)'
      : resolvedVignetteTint === 'amber'
        ? 'radial-gradient(circle at center, transparent 60%, rgba(251, 146, 60, 0.12) 86%, rgba(234, 88, 12, 0.24) 100%)'
        : resolvedVignetteTint === 'frost'
          ? 'radial-gradient(circle at center, transparent 60%, rgba(125, 211, 252, 0.13) 86%, rgba(56, 189, 248, 0.26) 100%)'
          : resolvedVignetteTint === 'gel'
            ? 'radial-gradient(circle at center, transparent 62%, rgba(103, 232, 249, 0.09) 86%, rgba(30, 58, 138, 0.25) 100%)'
            : null;

  const PrimaryIcon = primaryAction.icon;

  return (
    <div className="rf-hud-safe pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Screen Edge Vignette / Mood Tint Overlay (center 100% clear, zero backdrop-filter) */}
      {vignetteGradient &&
        !pureView &&
        !anyModalOpen &&
        !telemetry.telescopeActive && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-500"
            style={{ background: vignetteGradient }}
          />
        )}
      {/* Subtle Frost Edge Condensation in Cold Zones (Ice Rink / Intense Snowfall; center 100% clear) */}
      {!pureView &&
        !anyModalOpen &&
        sleighRideStage === 'idle' &&
        !telemetry.snowGlobeActive &&
        !telemetry.telescopeActive &&
        (telemetry.coldFrostLevel ?? 0) > 0.03 && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-500"
            style={{
              opacity: Math.min(1, telemetry.coldFrostLevel ?? 0),
              background:
                'radial-gradient(circle at center, transparent 60%, rgba(186, 230, 253, 0.14) 84%, rgba(224, 242, 254, 0.36) 100%)',
              boxShadow: 'inset 0 0 46px rgba(186, 230, 253, 0.3)',
            }}
          >
            <Snowflake className="absolute left-3 top-3 h-5 w-5 text-[#e0f2fe]/45" />
            <Snowflake className="absolute right-3 top-3 h-5 w-5 text-[#e0f2fe]/45" />
            <Snowflake className="absolute bottom-3 left-3 h-5 w-5 text-[#e0f2fe]/45" />
            <Snowflake className="absolute bottom-3 right-3 h-5 w-5 text-[#e0f2fe]/45" />
          </div>
        )}

      {/* Optional Mic Breath Frost Edge Vignette (center 100% clear) */}
      {!pureView &&
        !anyModalOpen &&
        !telemetry.snowGlobeActive &&
        !telemetry.telescopeActive &&
        micBreathEnabled &&
        micBreathLevel > 0.04 && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-150"
            style={{
              opacity: Math.min(0.95, 0.25 + micBreathLevel * 0.75),
              background:
                'radial-gradient(circle at center, transparent 58%, rgba(165, 243, 252, 0.16) 84%, rgba(224, 242, 254, 0.42) 100%)',
              boxShadow: 'inset 0 0 60px rgba(125, 211, 252, 0.34)',
            }}
          />
        )}

      {/* Subtle Warm Amber Hearth / Hot Cocoa Edge Vignette (center 100% clear) */}
      {!pureView &&
        !anyModalOpen &&
        sleighRideStage === 'idle' &&
        !telemetry.snowGlobeActive &&
        !telemetry.telescopeActive && (
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-700 ${
              telemetry.cocoaWarmthActive || telemetry.nearFireplace || telemetry.nearCocoaStall
                ? 'opacity-100'
                : 'opacity-0'
            }`}
            style={{
              background:
                'radial-gradient(circle at center, transparent 62%, rgba(251, 146, 60, 0.16) 86%, rgba(234, 88, 12, 0.28) 100%)',
            }}
          />
        )}

      {/* Telescope Brass Eyepiece Outer Vignette (center stays crystal clear) */}
      {telemetry.telescopeActive && !pureView && !anyModalOpen && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at center, transparent 36%, rgba(4, 7, 17, 0.72) 52%, rgba(2, 4, 10, 0.96) 72%)',
          }}
        >
          <div className="relative h-[68vmin] w-[68vmin] rounded-full border-2 border-[#fbbf24]/55 shadow-[0_0_40px_rgba(251,191,36,0.2)]">
            <span className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#030610]/85 px-2.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#fde68a] border border-[#fbbf24]/35">
              CASTLE TELESCOPE · SANTA TRACKING
            </span>
          </div>
        </div>
      )}

      {/* 1. Slim Top HUD Bar + Optional Compact Bearing Tape & Collapsible Drawers */}
      {!pureView && !anyModalOpen ? (
        <div className="relative flex flex-col gap-1.5">
          {/* Single-Row Top Bar */}
          <header className="flex items-center justify-between gap-2">
            {/* Top-Left Pill: Compact S-A-N-T-A Progress + Subtle Landmark / Compass */}
            <div className="pointer-events-auto rf-glass-pill rf-fairy-strand flex h-10 sm:h-11 min-w-0 items-center gap-1.5 sm:gap-2 rounded-full px-1.5 sm:px-2.5">
              <button
                type="button"
                onClick={onLetterHint}
                aria-label={`SANTA letters collected ${letterCount} of ${SANTA_WORD.length}. Tap for hint`}
                title={
                  allLettersFound
                    ? 'S-A-N-T-A complete! Tap for Secret Door direction'
                    : 'Tap for nearest S-A-N-T-A letter hint'
                }
                className="flex min-h-[34px] items-center gap-1 rounded-full transition-transform active:scale-95 focus-visible:outline-none"
              >
                {SANTA_WORD.map((ch, idx) => {
                  const collected = Boolean(santaLetterSlots[idx]);
                  return (
                    <span
                      key={`${ch}-${idx}`}
                      className={`rf-gel-orb flex h-[20px] w-[20px] sm:h-[22px] sm:w-[22px] items-center justify-center rounded-full font-mono-num text-[9.5px] sm:text-[10px] font-bold ${
                        collected
                          ? allLettersFound
                            ? '!border-[#34d399]/80 !bg-[#34d399]/28 text-[#a7f3d0] shadow-[0_0_12px_rgba(52,211,153,0.35)]'
                            : '!border-[#fbbf24]/80 !bg-[#fbbf24]/28 text-[#fde68a] shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                          : 'text-[#94a3b8]'
                      }`}
                    >
                      {ch}
                    </span>
                  );
                })}
              </button>

              <span className="h-4 w-px bg-white/15 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onClick={() => setShowCompassTape((prev) => !prev)}
                aria-pressed={showCompassTape}
                aria-label={`Heading ${telemetry.headingDeg} degrees ${cardinal}, near ${nearestLandmark}. Toggle compass bar`}
                title="Toggle top bearing compass strip"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-1.5 sm:px-2 font-mono-num text-[10.5px] sm:text-[11px] text-[#e0f2fe] hover:bg-white/[0.08] whitespace-nowrap transition-colors"
              >
                <Compass
                  className={`h-3.5 w-3.5 shrink-0 ${
                    telemetry.santaPhase === 'landed'
                      ? 'text-[#34d399]'
                      : showCompassTape
                        ? 'text-[#fbbf24]'
                        : 'text-[#7dd3fc]'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-semibold">
                  {telemetry.headingDeg}°{cardinal}
                </span>
                <span className="hidden sm:inline text-[#94a3b8] font-sans">
                  · {nearestLandmark}
                </span>
              </button>
            </div>

            {/* Top-Right Pill: Audio (./song.mp3), Quick Map / Fast-Travel, Collapsible Menu (⋯) */}
            <div className="pointer-events-auto rf-glass-pill rf-fairy-strand flex h-10 sm:h-11 shrink-0 items-center gap-1 sm:gap-1.5 rounded-full p-0.5 sm:p-1">
              {/* Local ./song.mp3 Audio Control */}
              <div
                className={`rf-gel-well flex items-center gap-1.5 rounded-full p-0.5 md:pr-2.5 ${
                  song.isPlaying ? 'rf-is-playing' : ''
                }`}
                role="region"
                aria-label="Audio controls for local song"
              >
                <button
                  type="button"
                  id="audio-mute-btn"
                  onClick={song.togglePlay}
                  aria-pressed={song.isPlaying}
                  aria-label={song.isPlaying ? 'Pause background song' : 'Play background song'}
                  title="Play / Pause ./song.mp3"
                  className="rf-control-btn flex h-7.5 w-7.5 sm:h-8 sm:w-8 items-center justify-center rounded-full"
                >
                  {song.isPlaying ? (
                    <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                      <span className="rf-eq-bar rf-eq-1" />
                      <span className="rf-eq-bar rf-eq-2" />
                      <span className="rf-eq-bar rf-eq-3" />
                      <span className="rf-eq-bar rf-eq-4" />
                    </span>
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[#cbd5e1]" aria-hidden="true" />
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  value={song.volumePct}
                  onChange={(e) => song.setVolumePct(Number(e.target.value))}
                  aria-label="Music volume"
                  className="rf-slider hidden md:block w-14 lg:w-16"
                  style={{ '--vol-fill': `${song.volumePct}%` } as React.CSSProperties}
                />

                <button
                  type="button"
                  onClick={song.toggleChillMode}
                  aria-pressed={song.chillMode}
                  aria-label="Toggle Lo-Fi Silent Night Chill music filter"
                  title={song.chillMode ? 'Lo-Fi Chill Filter: ON' : 'Lo-Fi Chill Filter: OFF'}
                  className={`rf-control-btn hidden sm:inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                    song.chillMode
                      ? 'border-[#34d399]/60 bg-[#34d399]/22 text-[#a7f3d0]'
                      : 'text-[#94a3b8] hover:text-[#e0f2fe]'
                  }`}
                >
                  <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {onOpenCinemaBoothModal &&
              telemetry.cinemaStage &&
              telemetry.cinemaStage !== 'inactive' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setRadarOpen(false);
                    onOpenCinemaBoothModal();
                  }}
                  aria-label={`Golden Coins ${coinsBalance}. Open Movie Hall Box Office`}
                  title={
                    movieTicket?.status === 'unused'
                      ? `1 Active Movie Pass Ready · ${coinsBalance} Coins`
                      : `Movie Hall Box Office · ${coinsBalance}/${cinemaCoinCost} Coins`
                  }
                  className={`rf-control-btn inline-flex h-8 sm:h-9 items-center justify-center gap-1 rounded-full px-2 sm:px-2.5 text-[10.5px] sm:text-xs font-bold whitespace-nowrap ${
                    movieTicket?.status === 'unused'
                      ? 'border-[#34d399]/55 bg-[#34d399]/16 text-[#a7f3d0]'
                      : 'border-[#fbbf24]/50 bg-[#fbbf24]/15 text-[#fde68a]'
                  }`}
                >
                  <Coins className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                  <span className="font-mono-num">{coinsBalance}</span>
                  {coinStreak >= 2 && (
                    <span className="font-mono-num text-[10px] font-extrabold text-[#fde047]">
                      · x{coinStreak}
                    </span>
                  )}
                </button>
              ) : (
                <div
                  title={`Golden Coins: ${coinsBalance}/${cinemaCoinCost} (Redeem tickets inside the 3D Movie Theater Hall)`}
                  aria-label={`Golden Coins ${coinsBalance}`}
                  className="inline-flex h-8 sm:h-9 items-center justify-center gap-1 rounded-full border border-[#fbbf24]/35 bg-[#fbbf24]/10 px-2 sm:px-2.5 text-[10.5px] sm:text-xs font-bold text-[#fde68a] whitespace-nowrap"
                >
                  <Coins className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                  <span className="font-mono-num">{coinsBalance}</span>
                  {coinStreak >= 2 && (
                    <span className="font-mono-num text-[10px] font-extrabold text-[#fde047]">
                      · x{coinStreak}
                    </span>
                  )}
                </div>
              )}

              {isAdminMode && onOpenAdminPanel && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setRadarOpen(false);
                    onOpenAdminPanel();
                  }}
                  aria-label="Open Admin Panel"
                  title="Open Admin Panel"
                  className="rf-control-btn inline-flex h-8.5 w-8.5 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-full border-[#fbbf24]/50 bg-[#fbbf24]/15 text-xs font-semibold text-[#fde68a] whitespace-nowrap"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span className="hidden md:inline">Admin</span>
                </button>
              )}

              {sleighRideStage === 'idle' &&
                (!telemetry.cinemaStage || telemetry.cinemaStage === 'inactive') && (
                <button
                  type="button"
                  onClick={() => {
                    setRadarOpen((prev) => !prev);
                    setMoreMenuOpen(false);
                  }}
                  aria-pressed={radarOpen}
                  aria-expanded={radarOpen}
                  aria-label="Toggle Quick Map and Fast Travel"
                  title="Quick Map & Fast-Travel Drawer"
                  className={`rf-control-btn inline-flex h-8.5 w-8.5 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                    radarOpen
                      ? 'border-[#7dd3fc]/65 bg-[#7dd3fc]/18 text-[#e0f2fe]'
                      : 'text-[#cbd5e1]'
                  }`}
                >
                  <Map className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span className="hidden md:inline">Map</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setRadarOpen(false);
                  setMoodDrawerOpen(false);
                  setPureView(true);
                }}
                aria-label={t('photoModeLabel')}
                title={`${t('photoModeLabel')} (H)`}
                className="rf-control-btn hidden sm:inline-flex h-8.5 w-8.5 lg:w-auto lg:px-2.5 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span className="hidden xl:inline">{t('photoModeLabel')}</span>
              </button>

              {onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setRadarOpen(false);
                    setMoodDrawerOpen(false);
                    onOpenSettings();
                  }}
                  aria-label="Open Settings and Account"
                  title="Settings · Account & Volume"
                  className="rf-control-btn inline-flex h-8.5 w-8.5 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                >
                  <Settings className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span className="hidden lg:inline">Settings</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen((prev) => !prev);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setRadarOpen(false);
                  }
                }}
                aria-expanded={moreMenuOpen}
                aria-label="Open Park Menu and Secondary Tools"
                title="Menu & Secondary Tools"
                className={`rf-control-btn inline-flex h-8.5 w-8.5 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                  moreMenuOpen
                    ? 'border-[#fbbf24]/60 bg-[#fbbf24]/18 text-[#fde68a]'
                    : 'text-[#e0f2fe]'
                }`}
              >
                {moreMenuOpen ? (
                  <X className="h-4 w-4 text-[#fde68a]" aria-hidden="true" />
                ) : (
                  <MoreHorizontal className="h-4 w-4 text-[#e0f2fe]" aria-hidden="true" />
                )}
                <span className="hidden md:inline">Menu</span>
              </button>
            </div>
          </header>

          {/* Optional Minimalist Top Bearing Compass Tape (desktop default, toggleable on mobile via compass pill) */}
          {sleighRideStage === 'idle' &&
            (!telemetry.cinemaStage || telemetry.cinemaStage === 'inactive') &&
            showCompassTape &&
            !moreMenuOpen && (
            <div className="pointer-events-none flex justify-center px-2">
              <div
                className="rf-glass-pill relative h-7 w-[236px] sm:w-[320px] overflow-hidden rounded-full"
                aria-label={`Compass heading ${telemetry.headingDeg} degrees`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-[#fbbf24]/70"
                />
                <span className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 bg-[#040814]/85 px-1.5 font-mono-num text-[9px] font-semibold text-[#fde68a]">
                  {telemetry.headingDeg}°
                </span>

                {compassCardinals.map((c) => {
                  const delta = ((c.deg - telemetry.headingDeg + 540) % 360) - 180;
                  if (Math.abs(delta) > 74) return null;
                  const leftPct = 50 + (delta / 74) * 45;
                  return (
                    <span
                      key={c.label}
                      style={{ left: `${leftPct}%` }}
                      className={`pointer-events-none absolute bottom-0.5 -translate-x-1/2 font-mono-num leading-none ${
                        c.major
                          ? 'text-[9.5px] font-bold text-[#e0f2fe]'
                          : 'text-[8.5px] font-medium text-[#94a3b8]'
                      }`}
                    >
                      {c.label}
                    </span>
                  );
                })}

                {compassMarkers.map((lm) => {
                  const delta = computeSignedDeltaDeg(lm.x, lm.z);
                  if (Math.abs(delta) > 74) return null;
                  const leftPct = 50 + (delta / 74) * 45;
                  return (
                    <span
                      key={lm.id}
                      style={{ left: `${leftPct}%` }}
                      className="pointer-events-none absolute top-0.5 -translate-x-1/2 inline-flex items-center gap-0.5 whitespace-nowrap"
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: lm.color }}
                      />
                      <span className="text-[8.5px] font-semibold text-[#cbd5e1] hidden sm:inline">
                        {lm.label}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collapsible Quick Map & Fast-Travel Drawer (Top-Right under Top Bar) */}
          {sleighRideStage === 'idle' && radarOpen && !moreMenuOpen && (
            <div className="pointer-events-none flex justify-end">
              <div className="pointer-events-auto max-h-[62dvh] overflow-y-auto rounded-[24px]">
                <ParkRadarWidget
                  radar={radarData}
                  lanternColor={persona.lanternColor}
                  onTeleport={(spot) => {
                    onTeleport(spot);
                    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                      setRadarOpen(false);
                    }
                  }}
                  onClose={() => setRadarOpen(false)}
                />
              </div>
            </div>
          )}

          {/* Collapsible Menu / More (⋯) Drawer — Quality, Fireworks, Wish Wall, Snapshot, Visitor Export, Audio, Sky */}
          {moreMenuOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMoreMenuOpen(false)}
                className="pointer-events-auto fixed inset-0 z-10"
              />
              <div className="pointer-events-auto relative z-20 ml-auto w-full max-w-[356px] rf-glass-panel rf-spatial-card rf-modal-enter rounded-[26px] p-4 text-[#f8fafc] max-h-[74dvh] overflow-y-auto touch-pan-y">
              <div className="mb-3 flex items-center justify-between gap-2 pb-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#f8fafc] truncate">
                    {persona.displayName}
                  </p>
                  <p className="font-mono-num text-[11px] text-[#94a3b8]">
                    Gifts {collectedCount}/{totalGifts} · Canes {telemetry.candyCanesCollected ?? 0}/{TOTAL_CANDY_CANES} · {fps} FPS
                  </p>
                  {(telemetry.niceCertified || masterSantaHelper || telemetry.masterSantaHelper) && (
                    <p className="mt-1 font-mono-num text-[10px] font-semibold uppercase tracking-[0.12em]">
                      {telemetry.niceCertified && (
                        <span className="text-[#a7f3d0]">100% Nice List</span>
                      )}
                      {telemetry.niceCertified && (masterSantaHelper || telemetry.masterSantaHelper) && (
                        <span className="text-white/30"> · </span>
                      )}
                      {(masterSantaHelper || telemetry.masterSantaHelper) && (
                        <span className="text-[#fde68a]">Master Helper</span>
                      )}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onOpenSettings();
                      }}
                      title="Account & Volume Settings"
                      aria-label="Open Settings and Account"
                      className="rf-control-btn inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#e0f2fe]"
                    >
                      <Settings className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Settings</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onReturnHome();
                    }}
                    title="Return to Welcome & Park Info"
                    className="rf-control-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#e0f2fe]"
                  >
                    <Home className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen(false)}
                    aria-label="Close Menu"
                    className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full text-[#cbd5e1]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="rf-gel-divider mb-3" aria-hidden="true" />

              {/* Section 0: Smooth 3D Mode Switcher */}
              {onSwitchMode && (
                <div className="space-y-1.5 pb-3">
                  <p className="text-[11px] font-medium text-[#94a3b8]">Switch 3D Mode</p>
                  <div className="rf-gel-well grid grid-cols-2 gap-1.5 rounded-2xl p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onSwitchMode('park');
                      }}
                      className={`rf-gel-chip inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-semibold whitespace-nowrap ${
                        !telemetry.cinemaStage || telemetry.cinemaStage === 'inactive'
                          ? '!border-[#fbbf24]/70 !bg-[#fbbf24]/22 text-[#fde68a]'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Park</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onSwitchMode('cinema');
                      }}
                      className={`rf-gel-chip inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-semibold whitespace-nowrap ${
                        telemetry.cinemaStage && telemetry.cinemaStage !== 'inactive'
                          ? '!border-[#fbbf24]/70 !bg-[#fbbf24]/22 text-[#fde68a]'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      <Film className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Cinema</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="rf-gel-divider" aria-hidden="true" />

              {/* Section 1: Quick Park Actions */}
              <div className="space-y-2 py-3">
                <p className="text-[11px] font-medium text-[#94a3b8]">Park Experiences</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleSnowGlobe();
                      setMoreMenuOpen(false);
                    }}
                    aria-pressed={snowGlobeActive}
                    className={`rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium ${
                      snowGlobeActive
                        ? 'border-[#7dd3fc]/65 bg-[#7dd3fc]/20 text-[#e0f2fe]'
                        : 'text-[#bae6fd]'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                    <span>{snowGlobeActive ? 'Exit Globe' : 'Snow Globe'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenPostOffice();
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#fecaca]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#ff5a5f] shrink-0" aria-hidden="true" />
                    <span>Post Office</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onLaunchFireworks();
                      setMoreMenuOpen(false);
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#fecaca]"
                  >
                    <Flame className="h-3.5 w-3.5 text-[#ff5a5f] shrink-0" aria-hidden="true" />
                    <span>Fireworks</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenWishModal();
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#fde68a]"
                  >
                    <Send className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                    <span>Wish Wall</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onCapturePostcard();
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#e0f2fe]"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                    <span>Postcard</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onCaptureSelfie();
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#fde68a]"
                  >
                    <Smile className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                    <span>Char Selfie</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenInviteModal();
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#e0f2fe]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                    <span>3D Invite</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSpotSanta();
                      setMoreMenuOpen(false);
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#fbbf24]"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Spot Santa</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onWatchSantaArrival();
                      setMoreMenuOpen(false);
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#a7f3d0]"
                  >
                    <PlaneLanding className="h-3.5 w-3.5 text-[#34d399] shrink-0" aria-hidden="true" />
                    <span>
                      {telemetry.santaPhase === 'landed' ? 'Santa Landed' : 'Land Sleigh'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onTriggerSantaDrop();
                      setMoreMenuOpen(false);
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#fca5a5]"
                  >
                    <Package className="h-3.5 w-3.5 text-[#ff5a5f] shrink-0" aria-hidden="true" />
                    <span>Gift Drop</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenCharacterModal();
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-start gap-2 rounded-xl px-3 text-xs font-medium text-[#e0f2fe]"
                  >
                    <User className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                    <span>Character</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenPassportModal();
                    }}
                    className="rf-control-btn inline-flex min-h-[40px] items-center justify-between gap-1.5 rounded-xl px-3 text-xs font-medium text-[#fde68a]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                      <span>Passport</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-[#a7f3d0]">
                      {passportEarnedCount}/8
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onOpenWorkshopBlueprint();
                  }}
                  className="rf-control-btn flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border-[#38bdf8]/40 bg-[#38bdf8]/12 px-3 text-xs font-medium text-[#bae6fd]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Workshop Blueprint Status</span>
                  </span>
                  <span className="font-mono-num text-[10px] text-[#fde68a]">
                    {letterCount}/{SANTA_WORD.length} SANTA
                  </span>
                </button>

                {onOpenTimeCapsule && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenTimeCapsule();
                    }}
                    className="rf-control-btn flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border-[#c4b5fd]/40 bg-[#c4b5fd]/12 px-3 text-xs font-medium text-[#e0f2fe]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-[#c4b5fd]" aria-hidden="true" />
                      <span>2027 Crystal Time Capsule</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-[#fde68a]">
                      {telemetry.timeCapsuleUnlocked
                        ? 'Unlocked'
                        : telemetry.timeCapsuleSealed
                          ? 'Sealed'
                          : 'Write'}
                    </span>
                  </button>
                )}

                {onReplaySleighDrop &&
                  sleighRideStage === 'idle' &&
                  (trainPalaceStage === 'inactive' || trainPalaceStage === 'park_docked') && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onReplaySleighDrop();
                    }}
                    className="rf-control-btn flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border-[#fbbf24]/45 bg-[#fbbf24]/14 px-3 text-xs font-semibold text-[#fde68a]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                      <span>Play Sleigh Gift-Drop</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-[#a7f3d0]">
                      {masterSantaHelper || telemetry.masterSantaHelper ? 'Mastered' : 'Drop 3'}
                    </span>
                  </button>
                )}

                {sleighRideStage === 'idle' &&
                  (trainPalaceStage === 'inactive' || trainPalaceStage === 'park_docked') &&
                  (!telemetry.cinemaStage || telemetry.cinemaStage === 'inactive') && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        if (trainPalaceStage === 'park_docked') {
                          onBoardTrain();
                        } else {
                          onSummonTrain();
                        }
                      }}
                      className="rf-control-btn flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border-[#fbbf24]/45 bg-[#fbbf24]/14 px-3 text-xs font-semibold text-[#fde68a]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <TrainFront className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                        <span>Ride Express Train</span>
                      </span>
                      <span className="font-mono-num text-[10px] text-[#7dd3fc]">
                        Movie Hall
                      </span>
                    </button>
                  )}

                {onBoardReturnTrain &&
                  (trainPalaceStage === 'movie_hall_docked' ||
                    telemetry.cinemaStage === 'outside_gate' ||
                    telemetry.cinemaStage === 'foyer_open') && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onBoardReturnTrain();
                      }}
                      className="rf-control-btn flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border-[#34d399]/50 bg-[#34d399]/16 px-3 text-xs font-semibold text-[#a7f3d0]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <TrainFront className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                        <span>Take Train Back to Park</span>
                      </span>
                      <span className="font-mono-num text-[10px] text-[#7dd3fc]">
                        3D Park
                      </span>
                    </button>
                  )}

                {sleighPortalUnlocked && sleighRideStage === 'idle' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      (onEnterSleighPortal || onBoardSleighRide)();
                    }}
                    className="rf-control-btn flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border-[#34d399]/45 bg-[#34d399]/14 px-3 text-xs font-semibold text-[#a7f3d0]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                    <span>Replay Santa&apos;s Sleigh Ride</span>
                  </button>
                )}

                {greeting && (greeting.recipient || greeting.sender || greeting.note || greeting.wish) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenGreetingCard();
                    }}
                    className="rf-control-btn flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border-[#fbbf24]/40 bg-[#fbbf24]/12 px-3 text-xs font-medium text-[#fde68a]"
                  >
                    <HeartHandshake className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>Open Holiday Card</span>
                  </button>
                )}
              </div>

              {/* Section 2: Audio, Mic Breath & Smart Sky Mood Sync */}
              <div className="space-y-2.5 py-3 border-b border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#94a3b8]">
                    Music Volume (./song.mp3)
                  </span>
                  <span className="font-mono-num text-[11px] text-[#e0f2fe]">
                    {song.isPlaying ? `${song.volumePct}%` : 'Paused'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={song.volumePct}
                    onChange={(e) => song.setVolumePct(Number(e.target.value))}
                    aria-label="Song volume"
                    className="rf-slider flex-1"
                    style={{ '--vol-fill': `${song.volumePct}%` } as React.CSSProperties}
                  />
                  <button
                    type="button"
                    onClick={onToggleSfx}
                    aria-pressed={sfxEnabled}
                    className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                      sfxEnabled ? 'text-[#e0f2fe]' : 'text-[#94a3b8]'
                    }`}
                  >
                    {sfxEnabled ? (
                      <Volume2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
                    )}
                    <span>SFX</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={song.toggleChillMode}
                    aria-pressed={song.chillMode}
                    className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                      song.chillMode
                        ? 'border-[#34d399]/60 bg-[#34d399]/18 text-[#a7f3d0]'
                        : 'text-[#cbd5e1]'
                    }`}
                  >
                    <Headphones className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                    <span>Lo-Fi Chill: {song.chillMode ? 'ON' : 'OFF'}</span>
                  </button>
                  {telemetry.acousticZone && (
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#94a3b8]">
                      Acoustics · {telemetry.acousticZone}
                    </span>
                  )}
                </div>

                {onToggleMicBreath && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={!micBreathSupported}
                        onClick={onToggleMicBreath}
                        aria-pressed={micBreathEnabled}
                        className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium disabled:opacity-45 ${
                          micBreathEnabled
                            ? 'border-[#7dd3fc]/65 bg-[#7dd3fc]/20 text-[#e0f2fe]'
                            : 'text-[#cbd5e1]'
                        }`}
                      >
                        {micBreathEnabled ? (
                          <Mic className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                        ) : (
                          <MicOff className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
                        )}
                        <span>
                          {micBreathEnabled ? 'Mic Breath & Ember: ON' : 'Mic Breath Frost'}
                        </span>
                      </button>

                      {micBreathEnabled && (
                        <div className="flex flex-1 items-center gap-1.5 pl-1">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#7dd3fc] to-[#fbbf24] transition-all duration-75"
                              style={{ width: `${Math.min(100, Math.round(micBreathLevel * 100))}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                    {micBreathError && (
                      <p className="text-[10px] text-[#fca5a5]">{micBreathError}</p>
                    )}
                  </div>
                )}

                {/* Smart 5-Mode Sky & Weather Sync */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94a3b8]">
                      <MoonStar className="h-3 w-3 text-[#34d399]" aria-hidden="true" />
                      <span>Sky &amp; Weather Mood</span>
                    </span>
                    {skyAmbience === 'auto' && telemetry.resolvedSkyMood && (
                      <span className="font-mono-num text-[10px] uppercase text-[#67e8f9]">
                        Live: {telemetry.resolvedSkyMood}
                      </span>
                    )}
                  </div>
                  <div
                    className="rf-gel-well grid grid-cols-5 gap-1 rounded-2xl p-1"
                    role="group"
                    aria-label="Sky and weather mood"
                  >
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
                          title={opt.label}
                          className={`rounded-xl py-1.5 text-[10px] font-semibold transition-all truncate px-1 ${
                            active
                              ? 'rf-gel-chip border-white/35 bg-white/15 text-[#f8fafc]'
                              : 'border border-transparent text-[#94a3b8] hover:text-[#e0f2fe]'
                          }`}
                          style={active ? { color: opt.accent } : undefined}
                        >
                          {opt.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-medium text-[#94a3b8]">Park Lighting</span>
                  <div
                    className="rf-gel-well inline-flex items-center gap-1 rounded-full p-1"
                    role="group"
                    aria-label="Park ambience mood"
                  >
                    {(
                      [
                        { id: 'cozy', label: 'Cozy' },
                        { id: 'festive', label: 'Festive' },
                        { id: 'quiet', label: 'Quiet' },
                      ] as const
                    ).map((preset) => {
                      const active = ambiencePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onSelectAmbiencePreset(preset.id)}
                          aria-pressed={active}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                            active
                              ? 'rf-gel-chip border-[#fbbf24]/55 bg-[#fbbf24]/24 text-[#fde68a]'
                              : 'text-[#cbd5e1] hover:text-[#f8fafc]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Snowfall / Weather Intensity */}
                {onSelectWeatherMode && (
                  <div className="space-y-1.5 pt-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94a3b8]">
                      <Snowflake className="h-3 w-3 text-[#67e8f9]" aria-hidden="true" />
                      <span>{t('weatherControlLabel')}</span>
                    </span>
                    <div
                      className="rf-gel-well grid grid-cols-3 gap-1 rounded-2xl p-1"
                      role="group"
                      aria-label={t('weatherControlLabel')}
                    >
                      {WEATHER_MODE_OPTIONS.map((wOpt) => {
                        const active = weatherMode === wOpt.id;
                        const label =
                          wOpt.id === 'light_snow'
                            ? t('weatherLightSnow')
                            : wOpt.id === 'blizzard'
                              ? t('weatherBlizzard')
                              : t('weatherCalmNight');
                        return (
                          <button
                            key={wOpt.id}
                            type="button"
                            onClick={() => onSelectWeatherMode(wOpt.id)}
                            aria-pressed={active}
                            className={`rounded-xl py-1.5 px-1.5 text-[10.5px] font-semibold transition-all truncate ${
                              active
                                ? 'rf-gel-chip border-[#67e8f9]/65 bg-[#67e8f9]/20 text-[#e0f2fe]'
                                : 'border border-transparent text-[#94a3b8] hover:text-[#e0f2fe]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Gel Glass Theme Presets */}
                <div className="space-y-1.5 pt-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94a3b8]">
                    <Palette className="h-3 w-3 text-[#c4b5fd]" aria-hidden="true" />
                    <span>{t('glassThemeLabel')}</span>
                  </span>
                  <div
                    className="rf-gel-well grid grid-cols-2 gap-1 rounded-2xl p-1"
                    role="group"
                    aria-label={t('glassThemeLabel')}
                  >
                    {GEL_GLASS_THEMES.map((theme) => {
                      const active = glassThemeId === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setGlassThemeId(theme.id)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[10.5px] font-semibold transition-all ${
                            active
                              ? 'rf-gel-chip border-white/45 bg-white/16 text-[#f8fafc]'
                              : 'border border-transparent text-[#cbd5e1] hover:text-[#f8fafc]'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/60"
                            style={{
                              backgroundImage: `linear-gradient(135deg, ${theme.swatchTop}, ${theme.swatchBot})`,
                            }}
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {language === 'si' ? theme.labelSi : theme.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rf-gel-divider" aria-hidden="true" />

              {/* Section 3: Graphics Quality & Camera Controls */}
              <div className="space-y-2.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94a3b8]">
                    <Gauge className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Graphics Quality</span>
                  </span>
                  <span className="font-mono-num text-[11px] text-[#7dd3fc]">
                    {resolvedQuality.toUpperCase()} · {fps} FPS
                  </span>
                </div>

                <div
                  className="rf-gel-well grid grid-cols-4 gap-1 rounded-full p-1"
                  role="group"
                  aria-label="Graphics quality mode"
                >
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'smooth', label: 'Smooth' },
                      { id: 'high', label: 'High' },
                      { id: 'ultra', label: 'Ultra' },
                    ] as const
                  ).map((modeOpt) => {
                    const active = qualityMode === modeOpt.id;
                    return (
                      <button
                        key={modeOpt.id}
                        type="button"
                        onClick={() => onSelectQualityMode(modeOpt.id)}
                        aria-pressed={active}
                        className={`rounded-full py-1.5 text-[11px] font-semibold transition-all ${
                          active
                            ? 'rf-gel-chip bg-[#7dd3fc]/24 text-[#e0f2fe] !border-[#7dd3fc]/60'
                            : 'text-[#cbd5e1] hover:text-[#f8fafc] border border-transparent'
                        }`}
                      >
                        {modeOpt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={onToggleGyro}
                    aria-pressed={gyroEnabled}
                    className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                      gyroEnabled
                        ? 'border-[#7dd3fc] bg-[#7dd3fc]/20 text-[#e0f2fe]'
                        : 'text-[#cbd5e1]'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Gyro VR</span>
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePointerLock}
                    aria-pressed={pointerLocked}
                    className={`rf-control-btn hidden lg:inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                      pointerLocked
                        ? 'border-[#34d399] bg-[#34d399]/20 text-[#e0f2fe]'
                        : 'text-[#cbd5e1]'
                    }`}
                  >
                    <Crosshair className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                    <span>FPS Look</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onResetView();
                      setMoreMenuOpen(false);
                    }}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#cbd5e1]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset View</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setMoodDrawerOpen(false);
                      setPureView(true);
                    }}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#cbd5e1]"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>{t('photoModeLabel')}</span>
                  </button>
                </div>
              </div>

              {/* Section 4: Hints, Hunt Reset & Visitor Export */}
              <div className="pt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onLetterHint();
                      setMoreMenuOpen(false);
                    }}
                    className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#fde68a]"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>SANTA Hint</span>
                  </button>

                  {huntComplete && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetHunt();
                        setMoreMenuOpen(false);
                      }}
                      className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#fde68a]"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                      <span>Replay Gift Hunt</span>
                    </button>
                  )}
                </div>

                {isAdminMode && onOpenAdminPanel && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenAdminPanel();
                    }}
                    className="rf-control-btn flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border-[#fbbf24]/50 bg-[#fbbf24]/15 px-3 text-xs font-semibold text-[#fde68a]"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                      <span className="truncate">Open Admin Panel</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-[#fde68a]/80 shrink-0">
                      10 Tools
                    </span>
                  </button>
                )}

                {onExportVisitors && (
                  <button
                    type="button"
                    onClick={onExportVisitors}
                    className="rf-control-btn flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-3 text-xs font-medium text-[#fde68a]"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Download className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                      <span className="truncate">Export Visitor Log</span>
                    </span>
                    <span className="font-mono-num text-[11px] text-[#94a3b8] shrink-0">
                      {visitorCount} saved
                    </span>
                  </button>
                )}

                <PWAInstallButton variant="menu" />

                {/* Personalize, Language, Telemetry, Voice Note & Scene Bookmark */}
                <div className="rf-gel-well space-y-2.5 rounded-2xl p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#94a3b8]">
                      {t('preferencesTitle')}
                    </span>
                    <button
                      type="button"
                      onClick={toggleLanguage}
                      className="rf-gel-chip rounded-full px-2.5 py-0.5 font-mono-num text-[10.5px] font-semibold text-[#e0f2fe]"
                    >
                      {language === 'en' ? 'EN / සිං' : 'සිං / EN'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {onOpenVoiceNote && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onOpenVoiceNote();
                        }}
                        className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium text-cyan-100"
                      >
                        <Mic className="h-3.5 w-3.5 text-[var(--rf-accent)] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t('voiceNote')}</span>
                      </button>
                    )}

                    {onCopySceneBookmark && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          if (telemetry.cinemaStage && telemetry.cinemaStage !== 'inactive') {
                            onCopySceneBookmark('movie-hall');
                            return;
                          }
                          let nearestSpotId = TELEPORT_SPOTS[0]?.id;
                          let bestDist = Infinity;
                          for (const sp of TELEPORT_SPOTS) {
                            const d = Math.hypot(radarData.playerX - sp.x, radarData.playerZ - sp.z);
                            if (d < bestDist) {
                              bestDist = d;
                              nearestSpotId = sp.id;
                            }
                          }
                          onCopySceneBookmark(nearestSpotId);
                        }}
                        className="rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium text-[#fde68a]"
                      >
                        <Bookmark className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t('bookmarkScene')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={toggleQuietMode}
                      aria-pressed={quietMode}
                      className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium ${
                        quietMode
                          ? 'border-emerald-300/55 bg-emerald-500/18 text-emerald-100'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      <VolumeX className="h-3.5 w-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t('quietMode')} (Q)</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleTelemetryPill}
                      aria-pressed={showTelemetryPill}
                      className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium ${
                        showTelemetryPill
                          ? 'border-cyan-300/55 bg-cyan-500/18 text-cyan-100'
                          : 'text-[#cbd5e1]'
                      }`}
                    >
                      <Activity className="h-3.5 w-3.5 text-[var(--rf-accent)] shrink-0" aria-hidden="true" />
                      <span className="truncate">FPS Pill</span>
                    </button>

                    {onToggleCameraHeightMode && (
                      <button
                        type="button"
                        onClick={onToggleCameraHeightMode}
                        aria-pressed={cameraHeightMode === 'float'}
                        className={`rf-control-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium ${
                          cameraHeightMode === 'float'
                            ? 'border-[#fbbf24]/60 bg-[#fbbf24]/18 text-[#fde68a]'
                            : 'text-[#cbd5e1]'
                        }`}
                      >
                        <Wind className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {cameraHeightMode === 'float' ? 'Float View' : 'Walk View'}
                        </span>
                      </button>
                    )}

                    {onRefreshApp && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onRefreshApp();
                        }}
                        title={t('refreshExperience')}
                        className="rf-control-btn col-span-2 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border-cyan-300/35 bg-cyan-500/10 px-2.5 text-[11px] font-medium text-[#bae6fd] hover:border-cyan-200/60 hover:bg-cyan-500/20"
                      >
                        <RefreshCw className="h-3.5 w-3.5 text-[var(--rf-accent)] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t('refreshExperience')}</span>
                      </button>
                    )}
                  </div>

                  {onSelectVignetteTint && (
                    <div className="space-y-1.5 pt-0.5">
                      <span className="block text-[11px] text-[#94a3b8]">Edge Vignette Tint</span>
                      <div className="grid grid-cols-3 gap-1">
                        {VIGNETTE_TINT_OPTIONS.map((vOpt) => {
                          const active = vignetteTint === vOpt.id;
                          return (
                            <button
                              key={vOpt.id}
                              type="button"
                              onClick={() => onSelectVignetteTint(vOpt.id)}
                              aria-pressed={active}
                              className={`min-h-[30px] rounded-lg px-1.5 text-[10px] font-semibold truncate ${
                                active
                                  ? 'rf-gel-chip border-[#7dd3fc]/65 bg-[#7dd3fc]/20 text-[#f8fafc]'
                                  : 'rf-control-btn text-[#cbd5e1]'
                              }`}
                            >
                              {vOpt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] text-[#94a3b8]">{t('accentColorLabel')}</span>
                    <div className="flex items-center gap-1.5">
                      {ACCENT_COLOR_PRESETS.map((preset) => {
                        const chosen = preset.id === accentId;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setAccentId(preset.id)}
                            aria-label={language === 'si' ? preset.labelSi : preset.label}
                            title={language === 'si' ? preset.labelSi : preset.label}
                            className={`h-5 w-5 rounded-full border-2 transition-transform ${
                              chosen
                                ? 'scale-115 border-white ring-2 ring-white/50'
                                : 'border-white/25 opacity-80 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: preset.color }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            </>
          )}

          {/* Quiet Magic Invite Top Banner (only when invited & not blocking center) */}
          {greeting?.sender && !moreMenuOpen && sleighRideStage === 'idle' && (
            <div className="pointer-events-none flex justify-center px-2">
              <button
                type="button"
                onClick={onOpenGreetingCard}
                className="pointer-events-auto rf-glass-pill inline-flex max-w-[92vw] items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] text-[#e0f2fe] hover:bg-white/[0.08]"
                style={greeting.accent ? { borderColor: `${greeting.accent}66` } : undefined}
              >
                <Sparkles
                  className="h-3 w-3 shrink-0"
                  style={{ color: greeting.accent || '#fbbf24' }}
                  aria-hidden="true"
                />
                <span className="font-semibold text-[#fde68a] whitespace-nowrap">
                  Invited by {greeting.sender} ✨
                </span>
                {(greeting.wish || greeting.note) && (
                  <span className="hidden sm:inline truncate text-[#cbd5e1] max-w-[220px]">
                    · &ldquo;{greeting.wish || greeting.note}&rdquo;
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Quiet Single-Line Top Notification Toast (stays near top bar, never blocks center) */}
          {(recoveryNotice || activityToast || gyroNotice || pointerLocked) && !moreMenuOpen && (
            <div className="pointer-events-none flex justify-center px-2">
              <div className="pointer-events-auto rf-glass-pill rf-modal-enter flex max-w-md items-center gap-2 rounded-full px-3.5 py-1 text-[11px] sm:text-xs text-[#e0f2fe]">
                {recoveryNotice && (
                  <ShieldAlert className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">
                  {recoveryNotice ||
                    activityToast?.message ||
                    gyroNotice ||
                    'FPS mouse look active — press Esc to release cursor'}
                </span>
                {recoveryNotice && (
                  <button
                    type="button"
                    onClick={onDismissRecovery}
                    aria-label="Dismiss notice"
                    className="rounded-full p-0.5 text-[#94a3b8] hover:text-[#f8fafc] shrink-0"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 3-Step Quick Onboarding Spotlight Tip (anchored compactly under Top Bar, never covers center park) */}
          {showOnboardingTip && !moreMenuOpen && !radarOpen && sleighRideStage === 'idle' && (
            <div className="pointer-events-none flex justify-center px-2 pt-0.5">
              <div
                role="region"
                aria-label="Quick Park Guide"
                className="pointer-events-auto rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-[336px] rounded-[24px] border border-[#fbbf24]/30 px-4 py-3 text-[#f8fafc]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#fbbf24]">
                    Quick Tip {onboardingStep + 1} / 3
                  </span>
                  <button
                    type="button"
                    onClick={onDismissOnboarding}
                    className="text-[11px] text-[#94a3b8] hover:text-[#f8fafc]"
                  >
                    Skip
                  </button>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#e0f2fe]">
                  {onboardingStep === 0
                    ? '1. Move & Look Around'
                    : onboardingStep === 1
                      ? '2. Collect S-A-N-T-A Letters'
                      : '3. Unlock the Castle Secret & Ride Sleigh'}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#cbd5e1]">
                  {onboardingStep === 0
                    ? 'Drag the open viewport to look around and use the bottom-left thumb-stick (or WASD) to walk.'
                    : onboardingStep === 1
                      ? 'Follow glowing parachute letters & the Map to spell S-A-N-T-A, plus find 7 golden Candy Canes!'
                      : 'Unlock the Secret Castle Door north of the Castle Tree, unwrap the Grand Gift, and board Santa’s Sleigh!'}
                </p>
                <div className="mt-2.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onAdvanceOnboarding}
                    className="rf-cta-luminous inline-flex min-h-[30px] items-center gap-1 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-3.5 py-1 text-[11px] font-bold text-[#030610]"
                  >
                    <span>{onboardingStep >= 2 ? 'Got it!' : 'Next'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div />
      )}

      {/* 2A. Character Selection / Assignment Modal */}
      {isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onEnterPark();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#030610]/78 backdrop-blur-md p-3 sm:p-4 overflow-y-auto touch-pan-y"
        >
          <form
            onSubmit={handleConfirmEnter}
            className="rf-glass-panel rf-spatial-card rf-modal-enter my-auto w-full max-w-xl rounded-[28px] p-5 sm:p-7 text-[#f8fafc]"
          >
            <div className="mb-3.5 flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">
                  First-Person Christmas Park VR
                </p>
                <h1 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
                  Choose Your Park Character
                </h1>
              </div>
              <button
                type="button"
                onClick={onEnterPark}
                aria-label="Close character modal"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mb-4 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Explore the snowy park through your character&apos;s eyes—cross the pond bridge by the campfire, ring bells on the centerpiece tree, collect 5 hidden golden gifts, and watch Santa fly overhead.
            </p>

            {/* Persona Preset Cards */}
            <div className="rf-gel-well mb-4 grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-[22px] p-1.5">
              {CHARACTER_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`rf-gel-chip flex flex-col items-start rounded-2xl p-3 text-left ${
                      active
                        ? '!border-[#7dd3fc]/75 !bg-[#7dd3fc]/18 shadow-[0_6px_18px_rgba(103,232,249,0.16)]'
                        : 'text-[#e0f2fe]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#f8fafc]">
                        {preset.roleTitle}
                      </span>
                      <span
                        className="h-3 w-3 rounded-full shrink-0 border border-white/55 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]"
                        style={{ backgroundColor: preset.lanternColor }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="mt-1 font-mono-num text-[11px] text-[#94a3b8]">
                      {preset.eyeHeight.toFixed(2)}m · {preset.walkSpeed.toFixed(1)} m/s
                    </span>
                    <span className="mt-1.5 text-xs leading-snug text-[#cbd5e1]">
                      {preset.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Character Name & Lantern Accent */}
            <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="character-name-input"
                  className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
                >
                  Character Name
                </label>
                <input
                  id="character-name-input"
                  type="text"
                  maxLength={24}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Enter character name"
                  className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                  Handheld Lantern Glow
                </span>
                <div className="flex items-center gap-2.5 pt-1">
                  {LANTERN_SWATCHES.map((sw) => {
                    const chosen = draftSwatch.hex === sw.hex;
                    return (
                      <button
                        key={sw.label}
                        type="button"
                        onClick={() => setDraftSwatch({ color: sw.color, hex: sw.hex })}
                        aria-label={sw.label}
                        title={sw.label}
                        className={`rf-gel-orb h-8 w-8 rounded-full border-2 transition-transform ${
                          chosen
                            ? 'scale-110 !border-white shadow-[0_0_14px_rgba(255,255,255,0.45)]'
                            : '!border-white/25 opacity-80 hover:opacity-100'
                        }`}
                        style={{
                          backgroundImage: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.65) 0%, ${sw.color} 58%, rgba(4,8,20,0.4) 100%)`,
                          backgroundColor: sw.color,
                        }}
                      />
                    );
                  })}
                </div>

                <span className="mt-3 mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                  Hat &amp; Sleigh Scarf Color
                </span>
                <div className="flex items-center gap-2.5">
                  {HAT_SCARF_SWATCHES.map((sw) => {
                    const chosen = draftHatScarf.hex === sw.hex;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setDraftHatScarf({ color: sw.color, hex: sw.hex })}
                        aria-label={`Set hat and scarf color to ${sw.label}`}
                        title={sw.label}
                        className={`rf-gel-orb h-7.5 w-7.5 rounded-full border-2 transition-transform ${
                          chosen
                            ? 'scale-110 !border-white shadow-[0_0_14px_rgba(255,255,255,0.45)]'
                            : '!border-white/25 opacity-80 hover:opacity-100'
                        }`}
                        style={{
                          backgroundImage: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.6) 0%, ${sw.color} 58%, rgba(4,8,20,0.4) 100%)`,
                          backgroundColor: sw.color,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {onExportVisitors && (
              <div className="rf-gel-well mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
                <div className="text-xs">
                  <span className="font-medium text-[#e0f2fe]">Local Visitor Log</span>
                  <span className="ml-2 font-mono-num text-[#94a3b8]">
                    {visitorCount} {visitorCount === 1 ? 'entry' : 'entries'} saved
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onExportVisitors}
                  className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-[#fde68a] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>Export christmas-park-visitors.json</span>
                </button>
              </div>
            )}

            <div className="rf-gel-divider mb-4" aria-hidden="true" />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#94a3b8]">
                Drag to look · Tap scene for sparkles · WASD or pad to walk
              </p>
              <button
                type="submit"
                className="rf-cta-luminous inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-[#ff5a5f] to-[#fbbf24] px-5 py-2 text-sm font-semibold text-[#050814] shadow-lg whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{isExploring ? 'Apply & Resume POV' : 'Enter Park POV'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2B. Postcard Snapshot Preview & Download Modal */}
      {postcardUrl && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onClosePostcard();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#030610]/82 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
          role="dialog"
          aria-modal="true"
          aria-label="Christmas Park Postcard Snapshot"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter my-auto w-full max-w-lg rounded-[28px] p-4 sm:p-6 text-[#f8fafc]">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">
                  {postcardIsSelfie
                    ? 'Polaroid Studio 2027 · Selfie & QR'
                    : 'Polaroid Studio 2027 · Scannable QR & Seal'}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                  {postcardIsSelfie ? 'Winter Explorer Selfie' : 'Christmas Park Postcard'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClosePostcard}
                aria-label="Close postcard preview"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rf-gel-well overflow-hidden rounded-[22px] p-1.5">
              <img
                src={postcardUrl}
                alt="Captured 3D snapshot of Christmas Park VR"
                className="block max-h-[58vh] w-full rounded-2xl object-contain"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <span className="font-mono-num text-xs text-[#94a3b8]">
                {persona.displayName} · Gifts {collectedCount}/{totalGifts}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClosePostcard();
                    if (postcardIsSelfie) {
                      onCapturePostcard();
                    } else {
                      onCaptureSelfie();
                    }
                  }}
                  className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#fde68a] whitespace-nowrap"
                >
                  <Smile className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>{postcardIsSelfie ? 'Park View' : 'Retake Selfie'}</span>
                </button>

                {canShareFiles && (
                  <button
                    type="button"
                    onClick={handleSharePostcard}
                    className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap"
                  >
                    <Share2 className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                )}

                <a
                  href={postcardUrl}
                  download={
                    postcardIsSelfie
                      ? 'christmas-park-selfie.png'
                      : 'christmas-park-postcard.png'
                  }
                  className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg whitespace-nowrap"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download PNG</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2B-2. North Pole Post Office Stamped Letter Card Modal */}
      {isPostOfficeOpen && !isCharacterModalOpen && (
        <NorthPolePostOfficeModal
          defaultSender={visitorName.trim() || persona.displayName}
          accentColor={persona.hatScarfColor}
          niceCertified={Boolean(telemetry.niceCertified)}
          onClose={onClosePostOffice}
        />
      )}

      {/* 2B-3. 8-Stamp Digital Holiday Passport Modal */}
      {isPassportModalOpen && !isCharacterModalOpen && (
        <HolidayPassportModal
          visitorName={visitorName}
          passportState={passportState}
          masterSantaHelper={Boolean(masterSantaHelper || telemetry.masterSantaHelper)}
          onResetPassport={onResetPassport}
          onClose={onClosePassportModal}
        />
      )}

      {/* 2B-4. Castle Workshop Blueprint Mini-Terminal Modal */}
      {isWorkshopBlueprintOpen && !isCharacterModalOpen && (
        <WorkshopBlueprintModal
          santaLetterSlots={santaLetterSlots}
          collectedGiftsCount={collectedCount}
          totalGifts={totalGifts}
          telemetry={telemetry}
          onRequestHint={onLetterHint}
          onClose={onCloseWorkshopBlueprint}
        />
      )}

      {/* 2B-5. Personalized NORTH POLE -> 2027 AURORA Golden Boarding Pass */}
      {isBoardingPassOpen && !isCharacterModalOpen && (
        <BoardingPassModal
          visitorName={visitorName}
          persona={persona}
          onLaunchNow={onLaunchFromBoardingPass}
          onCancel={onCancelBoardingPass}
        />
      )}

      {/* 2C. Custom Christmas Card / Secret Message & Shareable Invite Link Modal */}
      {isInviteModalOpen && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseInviteModal();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#030610]/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
          role="dialog"
          aria-modal="true"
          aria-label="Share Christmas Park Greeting"
        >
          <form
            onSubmit={handleApplyBanner}
            className="rf-glass-panel rf-spatial-card rf-modal-enter my-auto w-full max-w-lg rounded-[28px] p-5 sm:p-6 text-[#f8fafc]"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">
                  3D Holiday Card &amp; Banner
                </p>
                <h2 className="font-display mt-0.5 text-xl sm:text-2xl font-bold tracking-tight">
                  Create a Secret Holiday Card
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseInviteModal}
                aria-label="Close invite modal"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mb-4 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Personalize the glowing South Promenade 3D banner with a recipient, your signature, and a secret holiday note—then copy or share on WhatsApp.
            </p>

            <div className="mb-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="invite-recipient-input"
                  className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
                >
                  Friend / Recipient Name
                </label>
                <input
                  id="invite-recipient-input"
                  type="text"
                  maxLength={28}
                  value={inviteRecipient}
                  onChange={(e) => setInviteRecipient(e.target.value)}
                  placeholder="e.g. Maya"
                  className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-sender-input"
                  className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
                >
                  Your Name (Sender)
                </label>
                <input
                  id="invite-sender-input"
                  type="text"
                  maxLength={28}
                  value={inviteSender}
                  onChange={(e) => setInviteSender(e.target.value)}
                  placeholder="e.g. Alex"
                  className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                />
              </div>
            </div>

            <div className="mb-3">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="invite-wish-input" className="font-medium text-[#cbd5e1]">
                  2027 VIP Wish (Pinned to 3D Wish Wall)
                </label>
                <span className="font-mono-num text-[#94a3b8]">
                  {inviteWish.length}/120
                </span>
              </div>
              <input
                id="invite-wish-input"
                type="text"
                maxLength={120}
                value={inviteWish}
                onChange={(e) => setInviteWish(e.target.value)}
                placeholder="Wishing you peace, wonder & starlight in 2027!"
                className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
              />
            </div>

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#cbd5e1]">VIP Card Accent</span>
              <div className="flex items-center gap-2.5">
                {INVITE_ACCENTS.map((sw) => (
                  <button
                    key={sw.color}
                    type="button"
                    onClick={() => setInviteAccent(sw.color)}
                    aria-label={sw.label}
                    className={`rf-gel-orb h-7.5 w-7.5 rounded-full border-2 transition-transform ${
                      inviteAccent === sw.color
                        ? 'scale-110 !border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]'
                        : '!border-white/25 opacity-80 hover:opacity-100'
                    }`}
                    style={{
                      backgroundImage: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.6) 0%, ${sw.color} 58%, rgba(4,8,20,0.4) 100%)`,
                      backgroundColor: sw.color,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="invite-note-input" className="font-medium text-[#cbd5e1]">
                  Secret Holiday Wish / Note (Optional)
                </label>
                <span className="font-mono-num text-[#94a3b8]">
                  {inviteNote.length}/140
                </span>
              </div>
              <textarea
                id="invite-note-input"
                rows={2}
                maxLength={140}
                value={inviteNote}
                onChange={(e) => setInviteNote(e.target.value)}
                placeholder="May your winter nights sparkle with peace and warm cocoa..."
                className="rf-input w-full resize-none rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
              />
            </div>

            <div
              className="rf-gel-well mb-4 rounded-[22px] px-4 py-3.5 text-center"
              style={{ borderColor: `${inviteAccent}66` }}
            >
              <p className="font-display text-base sm:text-lg font-bold text-[#f8fafc]">
                {inviteRecipient.trim()
                  ? `Merry Christmas, ${inviteRecipient.trim()}!`
                  : 'Merry Christmas!'}
              </p>
              {(inviteWish.trim() || inviteNote.trim()) && (
                <p className="mt-1 text-xs italic text-[#e0f2fe]">
                  &ldquo;{inviteWish.trim() || inviteNote.trim()}&rdquo;
                </p>
              )}
              <p className="mt-1 text-xs text-[#fde68a]">
                {inviteSender.trim()
                  ? `Invited by ${inviteSender.trim()} ✨`
                  : 'Add your name to sign the VIP invite'}
              </p>
            </div>

            <div className="mb-5 space-y-3">
              <div>
                <label
                  htmlFor="invite-share-url"
                  className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
                >
                  Shareable Card Link
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="invite-share-url"
                    type="text"
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="rf-input min-w-[160px] flex-1 rounded-2xl border border-white/16 bg-[#050814]/75 px-3.5 py-2 font-mono-num text-xs text-[#7dd3fc]"
                  />
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap shrink-0"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                        <span className="text-[#a7f3d0]">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#34d399]/45 bg-[#34d399]/16 px-3.5 py-1.5 text-xs font-medium text-[#a7f3d0] whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              <QrInviteCard
                shareUrl={shareUrl}
                whatsappHref={whatsappHref}
                compact
                title="Scannable Invitation QR Code"
                subtitle="Download or let a friend scan directly from your screen."
              />
            </div>

            <div className="rf-gel-divider mb-4" aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {greeting ? (
                <button
                  type="button"
                  onClick={() => {
                    onApplyGreeting(null);
                    onCloseInviteModal();
                  }}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#cbd5e1] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                  <span>Clear Banner</span>
                </button>
              ) : (
                <span className="text-xs text-[#94a3b8]">Visible on South Promenade</span>
              )}

              <button
                type="submit"
                className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Apply 3D Card</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2D. Send a Wish — Sky Lantern Modal */}
      {isWishModalOpen && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseWishModal();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/72 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
          role="dialog"
          aria-modal="true"
          aria-label="Send a Holiday Wish Sky Lantern"
        >
          <form
            onSubmit={handleWishSubmit}
            className="rf-glass-panel rf-spatial-card rf-modal-enter my-auto w-full max-w-md rounded-[28px] p-5 sm:p-6 text-[#f8fafc]"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">Sky Lantern Wish</p>
                <h2 className="font-display mt-0.5 text-xl sm:text-2xl font-bold tracking-tight">
                  Send a Wish to the Sky
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseWishModal}
                aria-label="Close wish modal"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mb-4 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Write a short holiday wish to release a glowing paper lantern above the park and etch it onto the Castle 3D Glass Wish Wall.
            </p>

            <div className="mb-3">
              <label htmlFor="wish-author-input" className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                Your Name (Optional · Shown on Wish Wall)
              </label>
              <input
                id="wish-author-input"
                type="text"
                maxLength={28}
                value={wishAuthor}
                onChange={(e) => setWishAuthor(e.target.value)}
                placeholder="e.g. Chamidu"
                className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
              />
            </div>

            <div className="mb-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="wish-text-input" className="font-medium text-[#cbd5e1]">
                  Your Holiday Wish
                </label>
                <span className="font-mono-num text-[#94a3b8]">{wishDraft.length}/60</span>
              </div>
              <input
                id="wish-text-input"
                type="text"
                maxLength={60}
                value={wishDraft}
                onChange={(e) => setWishDraft(e.target.value)}
                placeholder="Peace, joy & cozy winter nights..."
                autoFocus
                className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2.5 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={!wishDraft.trim()}
                className="rf-cta-luminous inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f97316] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Release Lantern &amp; Post</span>
              </button>
            </div>

            {wishes.length > 0 && (
              <div className="mt-5 pt-3.5">
                <div className="rf-gel-divider mb-3.5" aria-hidden="true" />
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#cbd5e1]">Recent Park Wishes</span>
                  <button
                    type="button"
                    onClick={onClearWishes}
                    className="text-[11px] text-[#94a3b8] hover:text-[#ff5a5f]"
                  >
                    Clear
                  </button>
                </div>
                <ul className="rf-gel-well max-h-36 space-y-1.5 overflow-y-auto rounded-2xl p-2">
                  {wishes.map((w) => (
                    <li
                      key={w.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-1.5 text-xs text-[#e0f2fe]"
                    >
                      <span className="truncate">
                        {w.author ? (
                          <span className="font-semibold text-[#fde68a] mr-1.5">{w.author}:</span>
                        ) : null}
                        {w.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onReleaseWish(w.text, w.author);
                          onCloseWishModal();
                        }}
                        className="shrink-0 text-[11px] font-medium text-[#fbbf24] hover:underline whitespace-nowrap"
                      >
                        Re-release
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        </div>
      )}

      {/* 2E. Optional Glass Greeting Card View */}
      {isGreetingCardOpen && greeting && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseGreetingCard();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#030610]/80 backdrop-blur-md p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Christmas Greeting Card"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[28px] p-6 sm:p-7 text-center text-[#f8fafc]">
            <div className="rf-gel-orb mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border-[#fbbf24]/45">
              <HeartHandshake className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
            </div>
            <p className="font-mono-num text-[10.5px] uppercase tracking-[0.16em] text-[#fbbf24]">Christmas Park Invitation</p>
            <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
              {greeting.recipient ? `Merry Christmas, ${greeting.recipient}!` : 'Merry Christmas!'}
            </h2>
            {greeting.note && (
              <blockquote className="rf-gel-well mt-3 rounded-2xl px-4 py-3 text-sm italic leading-relaxed text-[#e0f2fe]">
                &ldquo;{greeting.note}&rdquo;
              </blockquote>
            )}
            {greeting.sender && (
              <p className="mt-2.5 text-sm text-[#fde68a]">With warm wishes from {greeting.sender}</p>
            )}
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Look toward the South Promenade to see your custom 3D greeting banner glowing beside the giant Christmas tree.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onCloseGreetingCard();
                  onOpenInviteModal();
                }}
                className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>Edit / Share</span>
              </button>
              <button
                type="button"
                onClick={onCloseGreetingCard}
                className="rf-cta-luminous inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-1.5 text-xs sm:text-sm font-semibold text-[#030610] shadow-lg whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Explore Park</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2F. Grand "Merry Christmas" Giant Castle Gift Celebration Modal */}
      {isGiantGiftRevealOpen && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseGiantGiftReveal();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#030610]/82 backdrop-blur-md p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Merry Christmas Celebration"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[28px] border-[#fbbf24]/35 p-6 sm:p-8 text-center text-[#f8fafc]">
            <div className="rf-gel-orb mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-full border-[#fbbf24]/55">
              <Gift className="h-7 w-7 text-[#fbbf24]" aria-hidden="true" />
            </div>

            <p className="font-mono-num text-xs uppercase tracking-wider text-[#fbbf24]">
              Secret Gift Room Unlocked
            </p>
            <h2 className="font-display mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-[#f8fafc]">
              {visitorName.trim() || greeting?.recipient
                ? `Merry Christmas, ${visitorName.trim() || greeting?.recipient}!`
                : 'Merry Christmas!'}
            </h2>
            {greeting?.sender && (
              <p className="mt-1.5 text-xs sm:text-sm text-[#fde68a]">
                With warm wishes from {greeting.sender}
              </p>
            )}
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              You collected every S-A-N-T-A letter, unlocked the hidden Castle Gift Room, and unwrapped the grand centerpiece holiday surprise!
            </p>
            <p className="mt-2 font-mono-num text-[11px] text-[#34d399]">
              Santa&apos;s sleigh arrives automatically in a moment — or tap Board Santa&apos;s Sleigh now!
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onReplayCastleMystery}
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-[#e0f2fe] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                <span>Replay</span>
              </button>

              <button
                type="button"
                onClick={onCloseGiantGiftReveal}
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-[#cbd5e1] whitespace-nowrap"
              >
                <span>Stay Inside</span>
              </button>

              <button
                type="button"
                onClick={onBoardSleighRide}
                className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff5a5f] via-[#fbbf24] to-[#34d399] px-5 py-2 text-xs sm:text-sm font-bold text-[#050814] shadow-lg whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Board Santa&apos;s Sleigh</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2G. Post-Sleigh Landing Return Choice & VIP North Pole Express Ticket */}
      <ReturnChoiceModal
        isOpen={isReturnChoiceOpen && !isCharacterModalOpen}
        visitorName={visitorName.trim() || greeting?.recipient?.trim() || ''}
        personaName={persona.displayName}
        canPlaceTreeStar={Boolean(
          (telemetry.starCollected || canPlaceTreeStar) &&
            !(telemetry.treeStarPlaced || treeStarPlaced),
        )}
        treeStarPlaced={Boolean(telemetry.treeStarPlaced || treeStarPlaced)}
        onPlaceStarOnTree={onPlaceStarOnTree}
        onExitPark={onExitFromPalace}
        onSummonTrain={onSummonTrain}
      />

      {/* 3. Ergonomic Bottom Thumb Dock (Zero Middle Viewport Clutter) */}
      {!anyModalOpen && (
        <div className="pointer-events-none flex flex-col items-center">
          {pureView ? (
            <div className="pointer-events-auto flex w-full items-center justify-end gap-2">
              <button
                type="button"
                onClick={onCapturePostcard}
                className="rf-control-btn rf-glass-pill rf-modal-enter inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/18 px-4 py-1.5 text-xs font-semibold text-[#fde68a]"
                aria-label={t('snapPhotoLabel')}
              >
                <Camera className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                <span>{t('snapPhotoLabel')}</span>
              </button>
              <button
                type="button"
                onClick={() => setPureView(false)}
                className="rf-glass-pill rf-modal-enter inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-[#e0f2fe] hover:border-white/30"
                aria-label={t('exitPhotoModeLabel')}
              >
                <Eye className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>{t('exitPhotoModeLabel')}</span>
              </button>
            </div>
          ) : sleighRideStage === 'upper_greeting' ? (
            <div className="pointer-events-auto rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[28px] border-[#fbbf24]/30 px-4 py-4 sm:px-6 sm:py-5 text-center text-[#f8fafc]">
              <p className="font-mono-num text-[10px] sm:text-[11px] uppercase tracking-wider text-[#fde68a]">
                Upper Sky Starlight Overlook
              </p>
              <h2 className="font-display mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc]">
                {creatorGreeting.christmasTitle} · {creatorGreeting.newYearMessage}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#e0f2fe]">
                {visitorName.trim() || greeting?.recipient?.trim()
                  ? `Warmest holiday blessings to you, ${visitorName.trim() || greeting?.recipient?.trim()} — ${creatorGreeting.footerNote}`
                  : `Warmest holiday blessings — ${creatorGreeting.footerNote}`}
              </p>

              <p className="mt-3 font-mono-num text-[11px] text-[#cbd5e1]">
                <span className="text-[#94a3b8]">Created by </span>
                <span className="font-semibold text-[#7dd3fc]">{creatorGreeting.creatorName}</span>
                <span className="text-white/30" aria-hidden="true"> · </span>
                <span className="font-semibold text-[#fbbf24]">
                  {creatorGreeting.studioName}
                </span>
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onAscendStarSummit}
                  aria-label="Go higher to collect the Christmas Star"
                  className="rf-cta-luminous inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#34d399] to-[#7dd3fc] px-7 py-2 text-sm font-bold text-[#050814] shadow-[0_6px_26px_rgba(52,211,153,0.45)] whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Go</span>
                </button>

                <button
                  type="button"
                  onClick={onSleighSwoop}
                  aria-label="Sleigh Magic Swoop and Bells"
                  title="Trigger Magic Sleigh Swoop & Bells (Space)"
                  className="rf-control-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/15 px-3.5 py-1.5 text-xs font-semibold text-[#fde68a] whitespace-nowrap"
                >
                  <Wind className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>Swoop</span>
                </button>

                <button
                  type="button"
                  onClick={onCapturePostcard}
                  aria-label="Capture Starlight Postcard"
                  title="Capture clean postcard PNG"
                  className="rf-control-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Snapshot</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPureView(true)}
                  aria-label="Hide HUD for Pure View"
                  title="Hide HUD / Pure View (H)"
                  className="rf-control-btn flex h-11 w-11 items-center justify-center rounded-full text-[#cbd5e1]"
                >
                  <EyeOff className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : sleighRideStage === 'star_summit' ? (
            <div className="pointer-events-auto rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[28px] border-[#fde047]/35 px-4 py-4 sm:px-6 sm:py-5 text-center text-[#f8fafc]">
              <p className="font-mono-num text-[10px] sm:text-[11px] uppercase tracking-wider text-[#fde047]">
                Celestial Starlight Summit · 148m
              </p>
              <h2 className="font-display mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc]">
                Collect the Christmas Star
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#e0f2fe]">
                {telemetry.starCollected || canPlaceTreeStar
                  ? 'Star captured! Santa is descending back to Giant Tree Plaza...'
                  : 'Tap the radiant 3D star in the sky or press below to bring it down to the Giant Christmas Tree.'}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(telemetry.starCollected || canPlaceTreeStar)}
                  onClick={onCollectSkyStar}
                  aria-label="Take Christmas Star"
                  className="rf-cta-luminous inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fde047] via-[#fbbf24] to-[#f59e0b] px-6 py-2 text-xs sm:text-sm font-bold text-[#050814] shadow-[0_8px_28px_rgba(253,224,71,0.45)] disabled:opacity-65 whitespace-nowrap"
                >
                  <Star className="h-4 w-4 shrink-0 fill-[#050814]/20" aria-hidden="true" />
                  <span>
                    {telemetry.starCollected || canPlaceTreeStar
                      ? 'Star Collected!'
                      : 'Take Christmas Star'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onSleighSwoop}
                  aria-label="Sleigh Magic Swoop and Bells"
                  title="Trigger Magic Sleigh Swoop & Bells (Space)"
                  className="rf-control-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/15 px-3.5 py-1.5 text-xs font-semibold text-[#fde68a] whitespace-nowrap"
                >
                  <Wind className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>Swoop</span>
                </button>

                <button
                  type="button"
                  onClick={onCapturePostcard}
                  aria-label="Capture Star Summit Postcard"
                  title="Capture clean postcard PNG"
                  className="rf-control-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Snapshot</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPureView(true)}
                  aria-label="Hide HUD for Pure View"
                  title="Hide HUD / Pure View (H)"
                  className="rf-control-btn flex h-11 w-11 items-center justify-center rounded-full text-[#cbd5e1]"
                >
                  <EyeOff className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : sleighRideStage !== 'idle' ? (
            <div className="pointer-events-auto rf-glass-pill rf-modal-enter flex flex-wrap items-center justify-center gap-2 rounded-2xl sm:rounded-full px-3.5 sm:px-4 py-2 text-[#f8fafc] shadow-2xl max-w-[94vw]">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#e0f2fe]">
                <Sparkles className="h-4 w-4 text-[#fbbf24] shrink-0" aria-hidden="true" />
                <span>
                  {sleighRideStage === 'pickup'
                    ? "Santa's sleigh is gliding in to pick you up..."
                    : sleighRideStage === 'park_tour'
                      ? 'Sleigh Gift-Drop · Aim over glowing cabins & press Drop!'
                      : sleighRideStage === 'ascending'
                        ? 'Climbing through the clouds into the Aurora Sky...'
                        : sleighRideStage === 'aurora_2027'
                          ? 'Welcome to 2027 · Look around freely, then press Go'
                          : sleighRideStage === 'ascending_upper'
                            ? 'Soaring higher into celestial starlight...'
                            : sleighRideStage === 'ascending_star'
                              ? 'Ascending higher to collect the Celestial Christmas Star...'
                              : 'Descending smoothly back to the park starting point...'}
                </span>
              </div>

              {sleighRideStage === 'park_tour' && onDropSleighGift && (
                <button
                  type="button"
                  onClick={onDropSleighGift}
                  aria-label="Drop Gift into glowing cabin chimney"
                  title="Drop Gift (Space)"
                  className="rf-cta-luminous inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff5a5f] via-[#fbbf24] to-[#34d399] px-4 py-1.5 text-xs font-bold text-[#050814] shadow-[0_6px_22px_rgba(251,191,36,0.45)] whitespace-nowrap"
                >
                  <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Drop Gift ({telemetry.sleighDropHits ?? 0}/{telemetry.sleighDropGoal ?? 3})
                  </span>
                </button>
              )}

              {sleighRideStage === 'aurora_2027' && (
                <button
                  type="button"
                  onClick={onAscendUpper}
                  aria-label="Go higher to upper sky wishes"
                  className="rf-cta-luminous inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#34d399] to-[#7dd3fc] px-6 py-1.5 text-sm font-bold text-[#050814] shadow-[0_6px_26px_rgba(52,211,153,0.45)] whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Go</span>
                </button>
              )}

              <button
                type="button"
                onClick={onSleighSwoop}
                aria-label="Sleigh Magic Swoop and Bells"
                title="Trigger Magic Sleigh Swoop & Bells"
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/15 px-3 text-xs font-semibold text-[#fde68a] whitespace-nowrap"
              >
                <Wind className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                <span>Swoop</span>
              </button>

              <button
                type="button"
                onClick={onCapturePostcard}
                aria-label="Capture Aurora Postcard"
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span className="hidden sm:inline">Snapshot</span>
              </button>

              <button
                type="button"
                onClick={() => setPureView(true)}
                aria-label="Hide HUD for Pure View"
                className="rf-control-btn flex h-10 w-10 items-center justify-center rounded-full text-[#cbd5e1]"
              >
                <EyeOff className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
              </button>
            </div>
          ) : trainPalaceStage === 'movie_hall_stop' ? (
            <div className="pointer-events-auto rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[28px] border-[#7dd3fc]/32 px-4 py-4 sm:px-6 sm:py-5 text-center text-[#f8fafc]">
              <p className="font-mono-num text-[10px] sm:text-[11px] uppercase tracking-wider text-[#7dd3fc]">
                North Pole Midnight Cinema Platform
              </p>
              <h2 className="font-display mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc]">
                Arrived at the Movie Hall!
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                The North Pole Express stopped right beside the Movie Hall entrance. Step out onto the station platform to claim your ticket and enter!
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onDisembarkTrain}
                  className="rf-cta-luminous inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gradient-to-r from-[#7dd3fc] via-[#e0f2fe] to-[#fbbf24] px-6 py-2 text-xs sm:text-sm font-bold text-[#050814] shadow-[0_8px_26px_rgba(125,211,252,0.45)] whitespace-nowrap"
                >
                  <Film className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Get Off at Movie Hall</span>
                </button>

                <button
                  type="button"
                  onClick={onCapturePostcard}
                  aria-label="Capture Train Arrival Postcard"
                  className="rf-control-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Snapshot</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPureView(true)}
                  aria-label="Hide HUD for Pure View"
                  className="rf-control-btn flex h-11 w-11 items-center justify-center rounded-full text-[#cbd5e1]"
                >
                  <EyeOff className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : trainPalaceStage === 'park_return_stop' ? (
            <div className="pointer-events-auto rf-glass-panel rf-spatial-card rf-modal-enter w-full max-w-md rounded-[28px] border-[#34d399]/35 px-4 py-4 sm:px-6 sm:py-5 text-center text-[#f8fafc]">
              <p className="font-mono-num text-[10px] sm:text-[11px] uppercase tracking-wider text-[#6ee7b7]">
                North Pole Express · 3D Park Station
              </p>
              <h2 className="font-display mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc]">
                Back at Christmas Park!
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                The express train pulled into Tree Plaza Station. Step off to explore the 3D Park, ice rink, castle, or board again anytime!
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onDisembarkParkTrain || onContextInteract}
                  className="rf-cta-luminous inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gradient-to-r from-[#34d399] via-[#7dd3fc] to-[#fbbf24] px-6 py-2 text-xs sm:text-sm font-bold text-[#050814] shadow-[0_8px_26px_rgba(52,211,153,0.45)] whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Step Off into 3D Park</span>
                </button>

                <button
                  type="button"
                  onClick={onCapturePostcard}
                  aria-label="Capture Park Arrival Postcard"
                  className="rf-control-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Snapshot</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPureView(true)}
                  aria-label="Hide HUD for Pure View"
                  className="rf-control-btn flex h-11 w-11 items-center justify-center rounded-full text-[#cbd5e1]"
                >
                  <EyeOff className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : trainPalaceStage === 'train_ride' || trainPalaceStage === 'train_return_ride' ? (
            <div className="pointer-events-auto rf-glass-pill rf-modal-enter flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-3xl sm:rounded-full px-3 sm:px-4 py-2 text-[#f8fafc] shadow-2xl max-w-[96vw]">
              <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-[#e0f2fe]">
                <TrainFront className="h-4 w-4 text-[#fbbf24] shrink-0" aria-hidden="true" />
                <span>
                  {trainPalaceStage === 'train_return_ride'
                    ? 'Returning to 3D Park · Cabins & Winter Forest'
                    : 'Cozy Window Seat · Cabins & Winter Forest'}
                </span>
              </div>

              {(trainPalaceStage === 'train_ride' || trainPalaceStage === 'train_return_ride') &&
                onTrainLook && (
                <div
                  className="rf-gel-well inline-flex items-center gap-1 rounded-full p-0.5"
                  role="group"
                  aria-label="Train window view controls"
                >
                  <button
                    type="button"
                    onClick={() => onTrainLook('left')}
                    aria-pressed={trainWindowLookMode === 'left'}
                    aria-label="Look out Left Window"
                    className={`rf-gel-chip inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${
                      trainWindowLookMode === 'left'
                        ? '!border-[#fbbf24]/80 !bg-[#fbbf24] !text-[#050814] shadow'
                        : 'text-[#e0f2fe]'
                    }`}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTrainLook('ahead')}
                    aria-pressed={trainWindowLookMode === 'ahead'}
                    aria-label="Look Ahead"
                    className={`rf-gel-chip inline-flex min-h-[34px] items-center rounded-full px-2.5 text-[11px] font-semibold ${
                      trainWindowLookMode === 'ahead'
                        ? '!border-[#7dd3fc]/80 !bg-[#7dd3fc] !text-[#050814] shadow'
                        : 'text-[#e0f2fe]'
                    }`}
                  >
                    <span>Ahead</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTrainLook('right')}
                    aria-pressed={trainWindowLookMode === 'right'}
                    aria-label="Look out Right Window"
                    className={`rf-gel-chip inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${
                      trainWindowLookMode === 'right'
                        ? '!border-[#fbbf24]/80 !bg-[#fbbf24] !text-[#050814] shadow'
                        : 'text-[#e0f2fe]'
                    }`}
                  >
                    <span>Right</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onCapturePostcard}
                aria-label="Capture Ride Postcard"
                className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span className="hidden sm:inline">Snapshot</span>
              </button>

              <button
                type="button"
                onClick={() => setPureView(true)}
                aria-label="Hide HUD for Pure View"
                className="rf-control-btn flex h-10 w-10 items-center justify-center rounded-full text-[#cbd5e1]"
              >
                <EyeOff className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
              </button>
            </div>
          ) : telemetry.snowGlobeActive ? (
            /* 3D Snow Globe Pocket View Bottom Dock */
            <div className="flex w-full max-w-6xl items-end justify-between gap-3">
              <div className="pointer-events-auto rf-glass-pill rounded-full px-3.5 py-2 text-[11px] sm:text-xs text-[#e0f2fe]">
                Snow Globe View · Drag anywhere to orbit
              </div>
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleSnowGlobe}
                  className="rf-control-btn rf-glass-pill inline-flex min-h-[46px] items-center gap-1.5 rounded-full px-4 text-xs sm:text-sm font-medium text-[#e0f2fe]"
                >
                  <X className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Exit Globe</span>
                </button>
                <button
                  type="button"
                  onClick={onSnowSwirl}
                  className="rf-cta-luminous inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-[#7dd3fc] via-[#e0f2fe] to-[#fbbf24] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#050814]"
                >
                  <Snowflake className="h-4 w-4" aria-hidden="true" />
                  <span>Swirl Snow</span>
                </button>
              </div>
            </div>
          ) : (
            /* Normal Park Exploration Bottom Dock: Contextual Carillon Strip + Left Analog Stick + Right Context Action & Helpers */
            <div className="flex w-full max-w-6xl flex-col items-center gap-2">
              {telemetry.nearClockTower && onRingCarillonNote && (
                <div
                  role="region"
                  aria-label="Clock Tower Carillon Bell Keys"
                  className="pointer-events-auto rf-glass-pill rf-modal-enter flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#fde047]/35 px-3 py-1.5 shadow-xl"
                >
                  <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-semibold text-[#fde68a]">
                    <Music className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span className="hidden sm:inline">Carillon</span>
                    <span className="font-mono-num text-[10px] text-[#a7f3d0]">
                      {telemetry.carillonMatchedCount ?? 0}/4
                    </span>
                  </span>
                  {CARILLON_KEYS.map((note, idx) => (
                    <button
                      key={note}
                      type="button"
                      onClick={() => onRingCarillonNote(idx)}
                      aria-label={`Ring bell note ${note}`}
                      className="rf-gel-orb flex h-9 w-9 items-center justify-center rounded-full !border-[#fbbf24]/55 !bg-[#fbbf24]/18 font-mono-num text-xs font-bold text-[#fde68a]"
                    >
                      {note}
                    </button>
                  ))}
                  <span className="hidden md:inline font-mono-num text-[10px] text-[#94a3b8] pl-1">
                    Try C·E·G·A
                  </span>
                </div>
              )}

              <div className="flex w-full items-end justify-between gap-3">
              {/* Bottom-Left: Mini Radar Corner Pill + Glossy Gel Virtual Movement Thumb-Stick */}
              <div className="flex flex-col items-start gap-2 shrink-0">
                {(!telemetry.cinemaStage || telemetry.cinemaStage === 'inactive') && (
                  <button
                    type="button"
                    onClick={() => {
                      setRadarOpen((prev) => !prev);
                      setMoreMenuOpen(false);
                    }}
                    aria-pressed={radarOpen}
                    aria-expanded={radarOpen}
                    aria-label="Toggle Park Mini Radar and Fast Travel"
                    title="Toggle Park Mini Radar & Landmarks"
                    className={`pointer-events-auto rf-control-btn rf-glass-pill inline-flex min-h-[36px] max-w-[164px] items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold ${
                      radarOpen
                        ? 'border-[#7dd3fc]/70 bg-[#7dd3fc]/20 text-[#e0f2fe]'
                        : 'text-[#e0f2fe]'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
                    <span className="font-mono-num truncate">
                      {telemetry.headingDeg}° {cardinal} · {nearestLandmark}
                    </span>
                  </button>
                )}

              <div
                ref={stickRef}
                onPointerDown={handleStickPointerDown}
                onPointerMove={handleStickPointerMove}
                onPointerUp={handleStickPointerUp}
                onPointerCancel={handleStickPointerUp}
                role="application"
                aria-label="Virtual movement thumb-stick (or use WASD / Arrow keys)"
                title="Drag to walk smoothly (or use WASD / Arrow keys)"
                className={`pointer-events-auto rf-gel-orb relative flex h-[88px] w-[88px] sm:h-[100px] sm:w-[100px] shrink-0 touch-none select-none items-center justify-center rounded-full transition-colors ${
                  stickActive
                    ? '!border-[#7dd3fc]/75 shadow-[0_0_24px_rgba(125,211,252,0.3)]'
                    : ''
                }`}
              >
                {/* Subtle cardinal direction ticks inside pad */}
                <span className="pointer-events-none absolute top-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-white/35" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-white/28" aria-hidden="true" />
                <span className="pointer-events-none absolute left-1.5 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-white/28" aria-hidden="true" />
                <span className="pointer-events-none absolute right-1.5 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-white/28" aria-hidden="true" />

                <div
                  className="pointer-events-none rf-gel-well h-11 w-11 rounded-full"
                  aria-hidden="true"
                />
                <div
                  className={`pointer-events-none absolute h-9.5 w-9.5 sm:h-10.5 sm:w-10.5 rounded-full border shadow-[0_6px_18px_rgba(0,0,0,0.52),inset_0_2px_2px_rgba(255,255,255,0.65)] transition-transform ${
                    stickActive
                      ? 'duration-0 border-[#fef08a]'
                      : 'duration-150 border-[#bae6fd]/75'
                  }`}
                  style={{
                    transform: `translate3d(${stickOffset.x}px, ${stickOffset.y}px, 0)`,
                    backgroundImage: stickActive
                      ? 'radial-gradient(circle at 34% 26%, #ffffff 0%, #fde68a 42%, #f59e0b 100%)'
                      : 'radial-gradient(circle at 34% 26%, rgba(255,255,255,0.72) 0%, rgba(125,211,252,0.58) 44%, rgba(30,58,138,0.88) 100%)',
                  }}
                  aria-hidden="true"
                />
              </div>
              </div>

              {/* Bottom-Right: Quick Mood Popover + Mobile One-Handed Dock + Helper Row + Context CTA */}
              <div className="pointer-events-auto relative flex flex-col items-end gap-2 shrink-0 max-w-[264px]">
                {moodDrawerOpen && (
                  <div
                    role="dialog"
                    aria-label={`${t('weatherControlLabel')} & ${t('glassThemeLabel')}`}
                    className="rf-glass-panel rf-spatial-card rf-modal-enter mb-1 w-[238px] rounded-[22px] p-3 text-[#f8fafc] shadow-2xl"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#e0f2fe]">
                        {t('weatherControlLabel')} &amp; {t('glassThemeLabel')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMoodDrawerOpen(false)}
                        aria-label="Close weather and theme controls"
                        className="rf-control-btn flex h-7 w-7 items-center justify-center rounded-full text-[#cbd5e1]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {onSelectWeatherMode && (
                      <div className="rf-gel-well mb-2 grid grid-cols-3 gap-1 rounded-xl p-1">
                        {WEATHER_MODE_OPTIONS.map((wOpt) => {
                          const active = weatherMode === wOpt.id;
                          const shortTxt =
                            wOpt.id === 'light_snow'
                              ? t('weatherLightSnow')
                              : wOpt.id === 'blizzard'
                                ? t('weatherBlizzard')
                                : t('weatherCalmNight');
                          return (
                            <button
                              key={wOpt.id}
                              type="button"
                              onClick={() => onSelectWeatherMode(wOpt.id)}
                              aria-pressed={active}
                              className={`min-h-[34px] rounded-lg px-1 text-[10px] font-semibold truncate ${
                                active
                                  ? 'rf-gel-chip border-[#67e8f9]/65 bg-[#67e8f9]/22 text-[#e0f2fe]'
                                  : 'text-[#cbd5e1]'
                              }`}
                            >
                              {shortTxt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="rf-gel-well grid grid-cols-2 gap-1 rounded-xl p-1">
                      {GEL_GLASS_THEMES.map((theme) => {
                        const active = glassThemeId === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => setGlassThemeId(theme.id)}
                            aria-pressed={active}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2 text-[10px] font-semibold ${
                              active
                                ? 'rf-gel-chip border-white/45 bg-white/18 text-[#f8fafc]'
                                : 'text-[#cbd5e1]'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/60"
                              style={{
                                backgroundImage: `linear-gradient(135deg, ${theme.swatchTop}, ${theme.swatchBot})`,
                              }}
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {language === 'si' ? theme.labelSi : theme.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {onSelectVignetteTint && (
                      <div className="mt-2 pt-2 border-t border-white/10">
                        <span className="mb-1 block text-[10px] font-medium text-[#94a3b8]">
                          Screen Edge Vignette Tint
                        </span>
                        <div className="grid grid-cols-3 gap-1">
                          {VIGNETTE_TINT_OPTIONS.map((vOpt) => {
                            const active = vignetteTint === vOpt.id;
                            return (
                              <button
                                key={vOpt.id}
                                type="button"
                                onClick={() => onSelectVignetteTint(vOpt.id)}
                                aria-pressed={active}
                                className={`min-h-[28px] rounded-lg px-1 text-[10px] font-semibold truncate ${
                                  active
                                    ? 'rf-gel-chip border-[#7dd3fc]/65 bg-[#7dd3fc]/20 text-[#f8fafc]'
                                    : 'rf-control-btn text-[#cbd5e1]'
                                }`}
                              >
                                {vOpt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* One-Handed Mobile Quick Dock (360px+ portrait phones, zero center overlap) */}
                <nav
                  aria-label="Mobile quick actions"
                  className="sm:hidden rf-glass-pill flex items-center gap-1 rounded-full p-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        telemetry.cinemaStage &&
                        telemetry.cinemaStage !== 'inactive' &&
                        onBoardReturnTrain
                      ) {
                        onBoardReturnTrain();
                      } else if (
                        trainPalaceStage === 'train_waiting' ||
                        trainPalaceStage === 'train_arriving' ||
                        (trainPalaceStage === 'park_docked' && telemetry.nearTrainBoard)
                      ) {
                        onBoardTrain();
                      } else {
                        onSummonTrain();
                      }
                    }}
                    aria-label={t('mobileDockTrain')}
                    className="rf-control-btn inline-flex h-11 min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-2 text-[9.5px] font-semibold text-[#fde68a]"
                  >
                    <TrainFront className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>{t('mobileDockTrain')}</span>
                  </button>

                  {onSwitchMode && (
                    <button
                      type="button"
                      onClick={() => {
                        if (telemetry.cinemaStage && telemetry.cinemaStage !== 'inactive') {
                          onSwitchMode('park');
                        } else {
                          onSwitchMode('cinema');
                        }
                      }}
                      aria-label={
                        telemetry.cinemaStage && telemetry.cinemaStage !== 'inactive'
                          ? '3D Park'
                          : t('mobileDockHall')
                      }
                      className="rf-control-btn inline-flex h-11 min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-2 text-[9.5px] font-semibold text-[#bae6fd]"
                    >
                      <Film className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>
                        {telemetry.cinemaStage && telemetry.cinemaStage !== 'inactive'
                          ? 'Park'
                          : t('mobileDockHall')}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setMoodDrawerOpen((prev) => !prev)}
                    aria-expanded={moodDrawerOpen}
                    aria-label={t('mobileDockMood')}
                    className={`rf-control-btn inline-flex h-11 min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-2 text-[9.5px] font-semibold ${
                      moodDrawerOpen
                        ? 'border-[#c4b5fd]/65 bg-[#c4b5fd]/20 text-[#f8fafc]'
                        : 'text-[#e0f2fe]'
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5 text-[#c4b5fd]" aria-hidden="true" />
                    <span>{t('mobileDockMood')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoodDrawerOpen(false);
                      setPureView(true);
                    }}
                    aria-label={t('photoModeLabel')}
                    className="rf-control-btn inline-flex h-11 min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-2 text-[9.5px] font-semibold text-[#cbd5e1]"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Photo</span>
                  </button>
                </nav>

                {/* Compact Ergonomic Helper Row (>= 44px touch targets) */}
                <div className="flex items-center gap-1.5">
                  {onToggleCameraHeightMode &&
                    !telemetry.inGiftRoom &&
                    (!telemetry.cinemaStage || telemetry.cinemaStage === 'inactive') && (
                      <button
                        type="button"
                        onClick={onToggleCameraHeightMode}
                        aria-pressed={cameraHeightMode === 'float'}
                        aria-label={
                          cameraHeightMode === 'float'
                            ? 'Switch to Walk camera height'
                            : 'Switch to Float aerial camera height'
                        }
                        title="Toggle Walk vs Elevated Float View"
                        className={`rf-control-btn rf-glass-pill inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap ${
                          cameraHeightMode === 'float'
                            ? 'border-[#fbbf24]/70 bg-[#fbbf24]/22 text-[#fde68a]'
                            : 'text-[#cbd5e1]'
                        }`}
                      >
                        <Wind
                          className={`h-4 w-4 ${cameraHeightMode === 'float' ? 'text-[#fbbf24]' : 'text-[#7dd3fc]'}`}
                          aria-hidden="true"
                        />
                        <span>{cameraHeightMode === 'float' ? 'Float' : 'Walk'}</span>
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={() => setSprintActive((prev) => !prev)}
                    aria-pressed={sprintActive}
                    aria-label={sprintActive ? 'Disable Sprint' : 'Enable Sprint'}
                    title="Toggle fast walk / sprint (Shift)"
                    className={`rf-control-btn rf-glass-pill inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap ${
                      sprintActive
                        ? 'border-[#fbbf24]/70 bg-[#fbbf24]/22 text-[#fde68a]'
                        : 'text-[#cbd5e1]'
                    }`}
                  >
                    <Zap
                      className={`h-4 w-4 ${sprintActive ? 'text-[#fbbf24]' : 'text-[#7dd3fc]'}`}
                      aria-hidden="true"
                    />
                    <span>{sprintActive ? 'Fast' : 'Run'}</span>
                  </button>

                  {onBoardReturnTrain &&
                    (telemetry.cinemaStage === 'outside_gate' ||
                      telemetry.cinemaStage === 'foyer_open' ||
                      trainPalaceStage === 'movie_hall_docked') && (
                      <button
                        type="button"
                        onClick={onBoardReturnTrain}
                        aria-label="Take Train Back to 3D Park"
                        title="Take Train Back to 3D Park"
                        className="rf-control-btn rf-glass-pill inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full border-[#34d399]/55 bg-[#34d399]/18 px-3 text-xs font-semibold text-[#a7f3d0] whitespace-nowrap"
                      >
                        <TrainFront className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                        <span className="sm:hidden">Park</span>
                        <span className="hidden sm:inline">Train · Park</span>
                      </button>
                    )}

                  {telemetry.cinemaStage === 'outside_gate' ||
                  telemetry.cinemaStage === 'foyer_open' ? (
                    <button
                      type="button"
                      onClick={onExitCinemaTheater}
                      aria-label="Exit Movie Theater"
                      title="Exit Movie Theater"
                      className="rf-control-btn rf-glass-pill inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full border-[#fbbf24]/50 bg-[#fbbf24]/16 px-3 text-xs font-semibold text-[#fde68a] whitespace-nowrap"
                    >
                      <LogOut className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                      <span>Exit</span>
                    </button>
                  ) : trainPalaceStage === 'movie_hall_docked' ? (
                    <button
                      type="button"
                      onClick={onExitFromPalace}
                      aria-label="Exit Movie Hall Platform to Home"
                      title="Exit Christmas Park VR"
                      className="rf-control-btn rf-glass-pill inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full border-[#34d399]/50 bg-[#34d399]/16 px-3 text-xs font-semibold text-[#a7f3d0] whitespace-nowrap"
                    >
                      <LogOut className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                      <span>Exit</span>
                    </button>
                  ) : telemetry.inGiftRoom ? (
                    <button
                      type="button"
                      onClick={onExitGiftRoom}
                      aria-label="Exit Secret Gift Room to Courtyard"
                      title="Exit back to Castle Courtyard"
                      className="rf-control-btn rf-glass-pill inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
                    >
                      <LogOut className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Exit</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSpotSanta}
                      aria-label="Look toward Santa in the sky"
                      title="Turn camera toward Santa's sleigh"
                      className="rf-control-btn rf-glass-pill inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#fde68a] whitespace-nowrap"
                    >
                      <Sparkles className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                      <span className="hidden sm:inline">Santa</span>
                    </button>
                  )}
                </div>

                {/* Primary Context-Sensitive Action / Interact Button */}
                <button
                  type="button"
                  onClick={primaryAction.onClick}
                  aria-label={primaryAction.label}
                  className={
                    primaryAction.highlighted
                      ? `rf-cta-luminous rf-modal-enter inline-flex min-h-[48px] sm:min-h-[52px] items-center justify-center gap-2 rounded-full bg-gradient-to-r ${primaryAction.tone} px-5 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap`
                      : 'rf-control-btn rf-glass-pill inline-flex min-h-[48px] sm:min-h-[52px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#e0f2fe] whitespace-nowrap'
                  }
                >
                  <PrimaryIcon
                    className={`h-4 w-4 shrink-0 ${
                      primaryAction.highlighted ? 'text-current' : 'text-[#fbbf24]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{primaryAction.label}</span>
                </button>
              </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
