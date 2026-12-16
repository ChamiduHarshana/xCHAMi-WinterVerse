import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Coins, Film, RotateCcw, Sparkles, Ticket } from 'lucide-react';
import { createProceduralTextures, drawRoundedRectPath } from './materials';
import { createResilientWebGLRenderer } from './webglHelpers';
import { buildChristmasParkWorld } from './buildParkWorld';
import { buildSantaSleigh } from './buildSantaSleigh';
import { buildFireworksSystem } from './buildFireworks';
import type { CarillonTriggerResult } from './buildHolidayDelights';
import type { SleighDropHitResult } from './buildSleighDropChallenge';
import { generateQrMatrix } from './qrCode';
import { SoundEffectsEngine } from './soundEffects';
import {
  isMysteryOpenedToday,
  loadLuckyChestRemainingMs,
  markDailyMysteryOpened,
  sanitizeDirectLinkAdUrl,
} from './visitorStorage';
import type {
  AcousticZoneType,
  AdminSceneJumpTarget,
  CameraHeightMode,
  CharacterPersona,
  CinemaExperienceStage,
  CinemaMovieSlot,
  CinemaReactionKind,
  CreatorGreetingConfig,
  GhostWaypoint,
  GraphicsQualityMode,
  MoodLightingState,
  ParkAmbiencePreset,
  ParkAudioZoneLevels,
  ParkDiagnostics,
  ParkGreeting,
  ParkRadarSnapshot,
  ParkTelemetry,
  ParkWeatherMode,
  ParkWish,
  RadarGiftMarker,
  RadarLetterMarker,
  ResolvedQualityTier,
  ResolvedSkyMood,
  SkyAmbience,
  SleighRideStage,
  TeleportSpot,
  TheaterCrowdLevel,
  TheaterHallAmbience,
  TrainPalaceStage,
  TrainWindowLookMode,
  WalkInputState,
} from './types';
import { CINEMA_THEATER_WORLD_Z } from './buildCinemaTheaterHall';
import {
  DEFAULT_CINEMA_MOVIES,
  DEFAULT_CREATOR_GREETING,
  DEFAULT_VR_GIFT_CONFIG,
} from './types';

interface ParkVRCanvasProps {
  persona: CharacterPersona;
  isExploring: boolean;
  isPaused?: boolean;
  skyAmbience: SkyAmbience;
  ambiencePreset: ParkAmbiencePreset;
  weatherMode?: ParkWeatherMode;
  qualityMode?: GraphicsQualityMode;
  sfxEnabled: boolean;
  sfxVolume?: number;
  greeting: ParkGreeting | null;
  visitorName?: string;
  wishes?: ParkWish[];
  walkInputRef: React.MutableRefObject<WalkInputState>;
  spotSantaTrigger: number;
  watchSantaArrivalTrigger: number;
  resetViewTrigger: number;
  pointerLockTrigger: number;
  fireworksTrigger: number;
  resetHuntTrigger: number;
  captureRequestCounter: number;
  wishReleaseRequest: { id: number; text: string } | null;
  santaDropTrigger: number;
  teleportRequest: { id: number; spot: TeleportSpot } | null;
  collectedGiftIds: string[];
  santaLetterSlots: boolean[];
  openDoorTrigger: number;
  enterRoomTrigger: number;
  exitRoomTrigger: number;
  openGiantGiftTrigger: number;
  letterHintTrigger: number;
  resetCastlePuzzleTrigger: number;
  startSleighRideTrigger?: number;
  ascendUpperTrigger?: number;
  ascendStarSummitTrigger?: number;
  collectSkyStarTrigger?: number;
  placeTreeStarTrigger?: number;
  returnFromAuroraTrigger?: number;
  openMysteryGiftTrigger?: number;
  throwSnowballTrigger?: number;
  feedReindeerTrigger?: number;
  contextInteractTrigger?: number;
  snowGlobeActive?: boolean;
  snowSwirlTrigger?: number;
  toggleTelescopeTrigger?: number;
  captureSelfieTrigger?: number;
  candyMastered?: boolean;
  sleighSwoopTrigger?: number;
  sleighPortalUnlocked?: boolean;
  gyroEnabled: boolean;
  onSceneReady?: () => void;
  onSceneError?: (msg: string) => void;
  onQualityResolved?: (tier: ResolvedQualityTier, fps: number) => void;
  onGyroFallback: (msg: string) => void;
  onPointerLockChange: (locked: boolean) => void;
  onTelemetry: (telemetry: ParkTelemetry) => void;
  onRadarUpdate?: (radar: ParkRadarSnapshot) => void;
  onGiftCollected: (giftId: string, giftLabel: string) => void;
  onLetterCollected: (letter: string, letterId: string) => void;
  onSecretDoorOpened: () => void;
  onSecretDoorLockedNotice: () => void;
  onGiantGiftOpened: () => void;
  onLetterHint: (message: string) => void;
  onBellChimed: (bellIndex: number, label?: string) => void;
  onPostcardCaptured: (dataUrl: string, isSelfie?: boolean) => void;
  onSantaDropOpened: (message: string) => void;
  onSantaDropLaunched?: (message: string) => void;
  onSantaPhaseNotice?: (message: string) => void;
  onSleighRideStageChange?: (stage: SleighRideStage) => void;
  onSleighRideCompleted?: () => void;
  onSkyStarCollected?: () => void;
  onTreeStarCrowned?: () => void;
  onMysteryGiftOpened?: (firstTimeToday: boolean) => void;
  onSnowballBurst?: (targetLabel: string) => void;
  onReindeerFed?: (count: number) => void;
  onWishWallSelected?: () => void;
  onPostOfficeSelected?: () => void;
  onNiceScanned?: () => void;
  onCandyCollected?: (result: { id: string; count: number; total: number; complete: boolean }) => void;
  onSteppingStoneChimed?: (stepIndex: number, melodyComplete: boolean) => void;
  onTelescopeChange?: (active: boolean) => void;
  onClockCelebrated?: () => void;
  onCocoaWarmth?: () => void;
  // Admin control hooks
  snowIntensity?: number;
  festiveLightingBoost?: boolean;
  creatorGreeting?: CreatorGreetingConfig;
  adminSceneJump?: { id: number; target: AdminSceneJumpTarget } | null;
  resetMysteryCooldownTrigger?: number;
  testSfxCue?: { id: number; cue: 'bells' | 'chime' | 'fireworks' | 'fanfare' } | null;
  onDiagnostics?: (diag: ParkDiagnostics) => void;
  onAudioZonesUpdate?: (zones: ParkAudioZoneLevels) => void;
  initialGhostTrail?: GhostWaypoint[];
  onGhostTrailSnapshot?: (points: GhostWaypoint[]) => void;
  onWorkshopTerminalSelected?: () => void;
  onConstellationStarTapped?: (res: {
    count: number;
    total: number;
    complete: boolean;
    justCompleted: boolean;
  }) => void;
  passportStampTrigger?: number;
  summonTrainTrigger?: number;
  boardTrainTrigger?: number;
  disembarkTrainTrigger?: number;
  boardReturnTrainTrigger?: number;
  disembarkParkTrigger?: number;
  resetTrainPalaceTrigger?: number;
  trainLookRequest?: { id: number; mode: 'left' | 'ahead' | 'right' } | null;
  onTrainPalaceStageChange?: (stage: TrainPalaceStage) => void;
  onTrainLookModeChange?: (mode: TrainWindowLookMode) => void;
  vrGiftSecretWord?: string;
  onSecretClueSelected?: (word: string) => void;
  shareUrl?: string;
  timeCapsuleSealed?: boolean;
  timeCapsuleUnlocked?: boolean;
  micBreathLevelRef?: React.MutableRefObject<number>;
  carillonNoteTrigger?: { id: number; noteIndex: number } | null;
  dropSleighGiftTrigger?: number;
  replaySleighDropTrigger?: number;
  onCarillonNoteResult?: (res: CarillonTriggerResult) => void;
  onTimeCapsuleSelected?: () => void;
  onSleighDropHit?: (hit: SleighDropHitResult) => void;
  cinemaVenueName?: string;
  cinemaMovieTitle?: string;
  cinemaShowtimeDate?: string;
  cinemaSeatLabel?: string;
  cinemaEditionBadge?: string;
  cinemaCoinCost?: number;
  cinemaMiniLoadingEnabled?: boolean;
  cinemaMiniLoadingDurationSec?: number;
  cinemaCrowdLevel?: TheaterCrowdLevel;
  cinemaHallAmbience?: TheaterHallAmbience;
  cinemaMovies?: CinemaMovieSlot[];
  movieTicketOwned?: boolean;
  hasCinemaHallAccess?: boolean;
  isAdminMode?: boolean;
  coinsBalance?: number;
  cinemaStageProp?: CinemaExperienceStage;
  enterCinemaTheaterTrigger?: number;
  exitCinemaTheaterTrigger?: number;
  verifyTicketGateTrigger?: number;
  sitAssignedSeatTrigger?: number;
  standUpSeatTrigger?: number;
  switchCinemaSeatTrigger?: number;
  cinemaReactionRequest?: { id: number; emoji: CinemaReactionKind } | null;
  cinemaSnackTrigger?: { id: number; kind: 'cocoa' | 'popcorn' } | null;
  coinShowerTrigger?: number;
  luckyChestReady?: boolean;
  luckyChestEnabled?: boolean;
  coinDropMultiplier?: number;
  retryWebglTrigger?: number;
  onCoinCollected?: () => void;
  onLuckyChestOpened?: (bonusCoins: number) => void;
  onLuckyChestCooldownNotice?: (remainingSec: number) => void;
  onCinemaBoothSelected?: () => void;
  onOpenTicketWalletFallback?: () => void;
  onCinemaStageChange?: (stage: CinemaExperienceStage) => void;
  onCinemaSeatChange?: (info: { index: number; label: string }) => void;
  onCinemaSnackTapped?: () => void;
  onTicketGateDenied?: () => void;
  retroWireframe?: boolean;
  quietMode?: boolean;
  postalBoardEnabled?: boolean;
  postalBoardImageUrl?: string;
  postalBoardDirectLinkUrl?: string;
  onPostalBoardSelected?: (info: { hasUrl: boolean; url: string }) => void;
  cameraHeightMode?: CameraHeightMode;
}

function isObjectVisibleInHierarchy(obj: THREE.Object3D): boolean {
  let current: THREE.Object3D | null = obj;
  while (current) {
    if (!current.visible) return false;
    current = current.parent;
  }
  return true;
}

export const ParkVRCanvas: React.FC<ParkVRCanvasProps> = ({
  persona,
  isExploring,
  isPaused = false,
  retroWireframe = false,
  quietMode = false,
  postalBoardEnabled = true,
  postalBoardImageUrl = '',
  postalBoardDirectLinkUrl = '',
  onPostalBoardSelected,
  cameraHeightMode = 'walk',
  skyAmbience,
  ambiencePreset,
  weatherMode = 'light_snow',
  qualityMode = 'auto',
  sfxEnabled,
  sfxVolume = 0.5,
  greeting,
  visitorName = '',
  wishes = [],
  walkInputRef,
  spotSantaTrigger,
  watchSantaArrivalTrigger,
  resetViewTrigger,
  pointerLockTrigger,
  fireworksTrigger,
  resetHuntTrigger,
  captureRequestCounter,
  wishReleaseRequest,
  santaDropTrigger,
  teleportRequest,
  collectedGiftIds,
  santaLetterSlots,
  openDoorTrigger,
  enterRoomTrigger,
  exitRoomTrigger,
  openGiantGiftTrigger,
  letterHintTrigger,
  resetCastlePuzzleTrigger,
  startSleighRideTrigger = 0,
  ascendUpperTrigger = 0,
  ascendStarSummitTrigger = 0,
  collectSkyStarTrigger = 0,
  placeTreeStarTrigger = 0,
  returnFromAuroraTrigger = 0,
  openMysteryGiftTrigger = 0,
  throwSnowballTrigger = 0,
  feedReindeerTrigger = 0,
  contextInteractTrigger = 0,
  snowGlobeActive = false,
  snowSwirlTrigger = 0,
  toggleTelescopeTrigger = 0,
  captureSelfieTrigger = 0,
  candyMastered = false,
  sleighSwoopTrigger = 0,
  sleighPortalUnlocked = false,
  gyroEnabled,
  onSceneReady,
  onSceneError,
  onQualityResolved,
  onGyroFallback,
  onPointerLockChange,
  onTelemetry,
  onRadarUpdate,
  onGiftCollected,
  onLetterCollected,
  onSecretDoorOpened,
  onSecretDoorLockedNotice,
  onGiantGiftOpened,
  onLetterHint,
  onBellChimed,
  onPostcardCaptured,
  onSantaDropOpened,
  onSantaDropLaunched,
  onSantaPhaseNotice,
  onSleighRideStageChange,
  onSleighRideCompleted,
  onSkyStarCollected,
  onTreeStarCrowned,
  onMysteryGiftOpened,
  onSnowballBurst,
  onReindeerFed,
  onWishWallSelected,
  onPostOfficeSelected,
  onNiceScanned,
  onCandyCollected,
  onSteppingStoneChimed,
  onTelescopeChange,
  onClockCelebrated,
  onCocoaWarmth,
  snowIntensity = 1,
  festiveLightingBoost = false,
  creatorGreeting = DEFAULT_CREATOR_GREETING,
  adminSceneJump = null,
  resetMysteryCooldownTrigger = 0,
  testSfxCue = null,
  onDiagnostics,
  onAudioZonesUpdate,
  initialGhostTrail = [],
  onGhostTrailSnapshot,
  onWorkshopTerminalSelected,
  onConstellationStarTapped,
  passportStampTrigger = 0,
  summonTrainTrigger = 0,
  boardTrainTrigger = 0,
  disembarkTrainTrigger = 0,
  boardReturnTrainTrigger = 0,
  disembarkParkTrigger = 0,
  resetTrainPalaceTrigger = 0,
  trainLookRequest = null,
  onTrainPalaceStageChange,
  onTrainLookModeChange,
  vrGiftSecretWord = DEFAULT_VR_GIFT_CONFIG.secretWord,
  onSecretClueSelected,
  shareUrl = '',
  timeCapsuleSealed = false,
  timeCapsuleUnlocked = false,
  micBreathLevelRef,
  carillonNoteTrigger = null,
  dropSleighGiftTrigger = 0,
  replaySleighDropTrigger = 0,
  onCarillonNoteResult,
  onTimeCapsuleSelected,
  onSleighDropHit,
  cinemaVenueName = 'North Pole Midnight Cinema',
  cinemaMovieTitle = 'A Starlight Winter Evening',
  cinemaShowtimeDate = 'Dec 24 · 8:30 PM',
  cinemaSeatLabel = 'Royal Box · Row A, Seat 07',
  cinemaEditionBadge = '2027 HOLIDAY EDITION',
  cinemaCoinCost = 5,
  cinemaMiniLoadingEnabled = true,
  cinemaMiniLoadingDurationSec = 1.5,
  cinemaCrowdLevel = 'full',
  cinemaHallAmbience = 'classic',
  cinemaMovies = DEFAULT_CINEMA_MOVIES,
  movieTicketOwned = false,
  hasCinemaHallAccess,
  isAdminMode = false,
  coinsBalance = 0,
  cinemaStageProp = 'inactive',
  enterCinemaTheaterTrigger = 0,
  exitCinemaTheaterTrigger = 0,
  verifyTicketGateTrigger = 0,
  sitAssignedSeatTrigger = 0,
  standUpSeatTrigger = 0,
  switchCinemaSeatTrigger = 0,
  cinemaReactionRequest = null,
  cinemaSnackTrigger = null,
  coinShowerTrigger = 0,
  luckyChestReady = true,
  luckyChestEnabled = true,
  coinDropMultiplier = 1,
  retryWebglTrigger = 0,
  onCoinCollected,
  onLuckyChestOpened,
  onLuckyChestCooldownNotice,
  onCinemaBoothSelected,
  onOpenTicketWalletFallback,
  onCinemaStageChange,
  onCinemaSeatChange,
  onCinemaSnackTapped,
  onTicketGateDenied,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const isWebglReadyRef = useRef(false);
  const fallbackCinemaTimerRef = useRef<number | null>(null);
  const retryWebglTriggerRef = useRef(retryWebglTrigger);

  // Reactive refs so WebGL scene stays mounted smoothly across UI updates
  const personaRef = useRef(persona);
  personaRef.current = persona;
  const exploringRef = useRef(isExploring);
  exploringRef.current = isExploring;
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const gyroEnabledRef = useRef(gyroEnabled);
  gyroEnabledRef.current = gyroEnabled;
  const skyAmbienceRef = useRef(skyAmbience);
  skyAmbienceRef.current = skyAmbience;
  const ambiencePresetRef = useRef(ambiencePreset);
  ambiencePresetRef.current = ambiencePreset;
  const weatherModeRef = useRef<ParkWeatherMode>(weatherMode);
  weatherModeRef.current = weatherMode;
  const cameraHeightModeRef = useRef<CameraHeightMode>(cameraHeightMode);
  cameraHeightModeRef.current = cameraHeightMode;
  const qualityModeRef = useRef<GraphicsQualityMode>(qualityMode);
  qualityModeRef.current = qualityMode;
  const sfxEnabledRef = useRef(sfxEnabled);
  sfxEnabledRef.current = sfxEnabled;
  const greetingRef = useRef(greeting);
  greetingRef.current = greeting;
  const visitorNameRef = useRef(visitorName);
  visitorNameRef.current = visitorName;
  const wishesRef = useRef(wishes);
  wishesRef.current = wishes;
  const collectedGiftIdsRef = useRef(collectedGiftIds);
  collectedGiftIdsRef.current = collectedGiftIds;
  const santaLetterSlotsRef = useRef(santaLetterSlots);
  santaLetterSlotsRef.current = santaLetterSlots;

  const snowGlobeActiveRef = useRef(snowGlobeActive);
  snowGlobeActiveRef.current = snowGlobeActive;
  const candyMasteredRef = useRef(candyMastered);
  candyMasteredRef.current = candyMastered;
  const sleighPortalUnlockedRef = useRef(sleighPortalUnlocked);
  sleighPortalUnlockedRef.current = sleighPortalUnlocked;

  const spotTriggerRef = useRef(spotSantaTrigger);
  const arrivalTriggerRef = useRef(watchSantaArrivalTrigger);
  const resetTriggerRef = useRef(resetViewTrigger);
  const pointerLockTriggerRef = useRef(pointerLockTrigger);
  const fireworksTriggerRef = useRef(fireworksTrigger);
  const resetHuntTriggerRef = useRef(resetHuntTrigger);
  const captureTriggerRef = useRef(captureRequestCounter);
  const captureSelfieTriggerRef = useRef(captureSelfieTrigger);
  const snowSwirlTriggerRef = useRef(snowSwirlTrigger);
  const toggleTelescopeTriggerRef = useRef(toggleTelescopeTrigger);
  const wishReleaseRef = useRef<number | null>(null);
  const santaDropTriggerRef = useRef(santaDropTrigger);
  const teleportTriggerRef = useRef<number | null>(null);
  const openDoorTriggerRef = useRef(openDoorTrigger);
  const enterRoomTriggerRef = useRef(enterRoomTrigger);
  const exitRoomTriggerRef = useRef(exitRoomTrigger);
  const openGiantGiftTriggerRef = useRef(openGiantGiftTrigger);
  const letterHintTriggerRef = useRef(letterHintTrigger);
  const resetCastlePuzzleTriggerRef = useRef(resetCastlePuzzleTrigger);
  const startSleighRideTriggerRef = useRef(startSleighRideTrigger);
  const ascendUpperTriggerRef = useRef(ascendUpperTrigger);
  const ascendStarSummitTriggerRef = useRef(ascendStarSummitTrigger);
  const collectSkyStarTriggerRef = useRef(collectSkyStarTrigger);
  const placeTreeStarTriggerRef = useRef(placeTreeStarTrigger);
  const returnFromAuroraTriggerRef = useRef(returnFromAuroraTrigger);
  const sleighSwoopTriggerRef = useRef(sleighSwoopTrigger);
  const openMysteryGiftTriggerRef = useRef(openMysteryGiftTrigger);
  const throwSnowballTriggerRef = useRef(throwSnowballTrigger);
  const feedReindeerTriggerRef = useRef(feedReindeerTrigger);
  const contextInteractTriggerRef = useRef(contextInteractTrigger);
  const snowIntensityRef = useRef(snowIntensity);
  snowIntensityRef.current = snowIntensity;
  const festiveLightingBoostRef = useRef(festiveLightingBoost);
  festiveLightingBoostRef.current = festiveLightingBoost;
  const creatorGreetingRef = useRef(creatorGreeting);
  creatorGreetingRef.current = creatorGreeting;
  const vrGiftSecretWordRef = useRef(vrGiftSecretWord);
  vrGiftSecretWordRef.current = vrGiftSecretWord;
  const adminSceneJumpRef = useRef<number | null>(null);
  const latestAdminJumpPropRef = useRef(adminSceneJump);
  latestAdminJumpPropRef.current = adminSceneJump;
  const resetMysteryTriggerRef = useRef(resetMysteryCooldownTrigger);
  const testSfxCueRef = useRef<number | null>(null);
  const passportStampTriggerRef = useRef(passportStampTrigger);

  const summonTrainTriggerRef = useRef(summonTrainTrigger);
  const boardTrainTriggerRef = useRef(boardTrainTrigger);
  const disembarkTrainTriggerRef = useRef(disembarkTrainTrigger);
  const boardReturnTrainTriggerRef = useRef(boardReturnTrainTrigger);
  const disembarkParkTriggerRef = useRef(disembarkParkTrigger);
  const resetTrainPalaceTriggerRef = useRef(resetTrainPalaceTrigger);
  const trainLookReqIdRef = useRef<number | null>(null);

  const shareUrlRef = useRef(shareUrl);
  shareUrlRef.current = shareUrl;
  const timeCapsuleSealedRef = useRef(timeCapsuleSealed);
  timeCapsuleSealedRef.current = timeCapsuleSealed;
  const timeCapsuleUnlockedRef = useRef(timeCapsuleUnlocked);
  timeCapsuleUnlockedRef.current = timeCapsuleUnlocked;
  const fallbackMicBreathRef = useRef(0);
  const activeMicBreathRef = micBreathLevelRef ?? fallbackMicBreathRef;
  const carillonNoteTriggerIdRef = useRef<number | null>(null);
  const dropSleighGiftTriggerRef = useRef(dropSleighGiftTrigger);
  const replaySleighDropTriggerRef = useRef(replaySleighDropTrigger);

  const cinemaVenueRef = useRef(cinemaVenueName);
  cinemaVenueRef.current = cinemaVenueName;
  const cinemaMovieRef = useRef(cinemaMovieTitle);
  cinemaMovieRef.current = cinemaMovieTitle;
  const cinemaShowtimeRef = useRef(cinemaShowtimeDate);
  cinemaShowtimeRef.current = cinemaShowtimeDate;
  const cinemaSeatRef = useRef(cinemaSeatLabel);
  cinemaSeatRef.current = cinemaSeatLabel;
  const cinemaEditionBadgeRef = useRef(cinemaEditionBadge);
  cinemaEditionBadgeRef.current = cinemaEditionBadge;
  const cinemaCoinCostRef = useRef(cinemaCoinCost);
  cinemaCoinCostRef.current = cinemaCoinCost;
  const cinemaMiniLoadingEnabledRef = useRef(cinemaMiniLoadingEnabled);
  cinemaMiniLoadingEnabledRef.current = cinemaMiniLoadingEnabled;
  const cinemaMiniLoadingDurationRef = useRef(cinemaMiniLoadingDurationSec);
  cinemaMiniLoadingDurationRef.current = cinemaMiniLoadingDurationSec;
  const cinemaCrowdLevelRef = useRef(cinemaCrowdLevel);
  cinemaCrowdLevelRef.current = cinemaCrowdLevel;
  const cinemaHallAmbienceRef = useRef(cinemaHallAmbience);
  cinemaHallAmbienceRef.current = cinemaHallAmbience;
  const cinemaMoviesRef = useRef(cinemaMovies);
  cinemaMoviesRef.current = cinemaMovies;
  const movieTicketOwnedRef = useRef(movieTicketOwned);
  movieTicketOwnedRef.current = movieTicketOwned;
  const hasCinemaHallAccessRef = useRef(hasCinemaHallAccess ?? movieTicketOwned);
  hasCinemaHallAccessRef.current = hasCinemaHallAccess ?? movieTicketOwned;
  const isAdminModeRef = useRef(isAdminMode);
  isAdminModeRef.current = isAdminMode;
  const cinemaStagePropRef = useRef(cinemaStageProp);
  cinemaStagePropRef.current = cinemaStageProp;
  const luckyChestReadyRef = useRef(luckyChestReady);
  luckyChestReadyRef.current = luckyChestReady;
  const luckyChestEnabledRef = useRef(luckyChestEnabled);
  luckyChestEnabledRef.current = luckyChestEnabled;
  const coinDropMultiplierRef = useRef(coinDropMultiplier);
  coinDropMultiplierRef.current = coinDropMultiplier;

  const handledCinemaEnterRef = useRef(0);
  const latestCinemaEnterRef = useRef(enterCinemaTheaterTrigger);
  latestCinemaEnterRef.current = enterCinemaTheaterTrigger;
  const exitCinemaTriggerRef = useRef(exitCinemaTheaterTrigger);
  const verifyGateTriggerRef = useRef(verifyTicketGateTrigger);
  const sitSeatTriggerRef = useRef(sitAssignedSeatTrigger);
  const standUpSeatTriggerRef = useRef(standUpSeatTrigger);
  const switchCinemaSeatTriggerRef = useRef(switchCinemaSeatTrigger);
  const cinemaReactionIdRef = useRef<number | null>(null);
  const cinemaSnackIdRef = useRef<number | null>(null);
  const coinShowerTriggerRef = useRef(coinShowerTrigger);

  const initialGhostTrailRef = useRef<GhostWaypoint[]>(initialGhostTrail);
  const retroWireframeRef = useRef(retroWireframe);
  retroWireframeRef.current = retroWireframe;
  const quietModeRef = useRef(quietMode);
  quietModeRef.current = quietMode;
  const postalBoardEnabledRef = useRef(postalBoardEnabled);
  postalBoardEnabledRef.current = postalBoardEnabled;
  const postalBoardImageUrlRef = useRef(postalBoardImageUrl);
  postalBoardImageUrlRef.current = postalBoardImageUrl;
  const postalBoardDirectLinkUrlRef = useRef(postalBoardDirectLinkUrl);
  postalBoardDirectLinkUrlRef.current = postalBoardDirectLinkUrl;

  const callbacksRef = useRef({
    onSceneReady,
    onSceneError,
    onQualityResolved,
    onGyroFallback,
    onPointerLockChange,
    onTelemetry,
    onRadarUpdate,
    onGiftCollected,
    onLetterCollected,
    onSecretDoorOpened,
    onSecretDoorLockedNotice,
    onGiantGiftOpened,
    onLetterHint,
    onBellChimed,
    onPostcardCaptured,
    onSantaDropOpened,
    onSantaDropLaunched,
    onSantaPhaseNotice,
    onSleighRideStageChange,
    onSleighRideCompleted,
    onSkyStarCollected,
    onTreeStarCrowned,
    onMysteryGiftOpened,
    onSnowballBurst,
    onReindeerFed,
    onWishWallSelected,
    onPostOfficeSelected,
    onPostalBoardSelected,
    onNiceScanned,
    onCandyCollected,
    onSteppingStoneChimed,
    onTelescopeChange,
    onClockCelebrated,
    onCocoaWarmth,
    onDiagnostics,
    onAudioZonesUpdate,
    onGhostTrailSnapshot,
    onWorkshopTerminalSelected,
    onConstellationStarTapped,
    onTrainPalaceStageChange,
    onTrainLookModeChange,
    onSecretClueSelected,
    onCarillonNoteResult,
    onTimeCapsuleSelected,
    onSleighDropHit,
    onCoinCollected,
    onLuckyChestOpened,
    onLuckyChestCooldownNotice,
    onCinemaBoothSelected,
    onCinemaStageChange,
    onCinemaSeatChange,
    onCinemaSnackTapped,
    onTicketGateDenied,
  });
  callbacksRef.current = {
    onSceneReady,
    onSceneError,
    onQualityResolved,
    onGyroFallback,
    onPointerLockChange,
    onTelemetry,
    onRadarUpdate,
    onGiftCollected,
    onLetterCollected,
    onSecretDoorOpened,
    onSecretDoorLockedNotice,
    onGiantGiftOpened,
    onLetterHint,
    onBellChimed,
    onPostcardCaptured,
    onSantaDropOpened,
    onSantaDropLaunched,
    onSantaPhaseNotice,
    onSleighRideStageChange,
    onSleighRideCompleted,
    onSkyStarCollected,
    onTreeStarCrowned,
    onMysteryGiftOpened,
    onSnowballBurst,
    onReindeerFed,
    onWishWallSelected,
    onPostOfficeSelected,
    onPostalBoardSelected,
    onNiceScanned,
    onCandyCollected,
    onSteppingStoneChimed,
    onTelescopeChange,
    onClockCelebrated,
    onCocoaWarmth,
    onDiagnostics,
    onAudioZonesUpdate,
    onGhostTrailSnapshot,
    onWorkshopTerminalSelected,
    onConstellationStarTapped,
    onTrainPalaceStageChange,
    onTrainLookModeChange,
    onSecretClueSelected,
    onCarillonNoteResult,
    onTimeCapsuleSelected,
    onSleighDropHit,
    onCoinCollected,
    onLuckyChestOpened,
    onLuckyChestCooldownNotice,
    onCinemaBoothSelected,
    onCinemaStageChange,
    onCinemaSeatChange,
    onCinemaSnackTapped,
    onTicketGateDenied,
  };

  const controlActionRef = useRef<{
    triggerSpotSanta: () => void;
    triggerWatchSantaArrival: () => void;
    triggerResetView: () => void;
    triggerPointerLock: () => void;
    triggerFireworks: () => void;
    triggerResetHunt: () => void;
    triggerCapturePostcard: (selfie?: boolean) => void;
    triggerWishLantern: () => void;
    triggerSantaDrop: () => void;
    triggerOpenDoor: () => void;
    triggerEnterRoom: () => void;
    triggerExitRoom: () => void;
    triggerOpenGiantGift: () => void;
    triggerLetterHint: () => void;
    triggerResetCastlePuzzle: () => void;
    triggerStartSleighRide: () => void;
    triggerAscendUpper: () => void;
    triggerAscendStarSummit: () => void;
    triggerCollectSkyStar: () => void;
    triggerPlaceTreeStar: () => void;
    triggerReturnFromAurora: () => void;
    triggerSleighSwoop: () => void;
    triggerOpenMysteryGift: () => void;
    triggerThrowSnowball: () => void;
    triggerFeedReindeer: () => void;
    triggerContextInteract: () => void;
    triggerToggleTelescope: () => void;
    triggerSnowSwirl: () => void;
    setSnowGlobeMode: (active: boolean) => void;
    setWishes: (w: ParkWish[]) => void;
    setLetterCollectedSlots: (slots: boolean[]) => void;
    teleportTo: (spot: TeleportSpot) => void;
    setGreeting: (g: ParkGreeting | null) => void;
    setVisitorName: (name: string) => void;
    setSkyAmbience: (mode: SkyAmbience) => void;
    setAmbiencePreset: (preset: ParkAmbiencePreset) => void;
    setWeatherMode: (mode: ParkWeatherMode) => void;
    setQualityMode: (mode: GraphicsQualityMode) => void;
    setSfxEnabled: (enabled: boolean) => void;
    setSfxVolume: (vol01: number) => void;
    setPaused: (paused: boolean) => void;
    setRetroWireframe: (active: boolean) => void;
    updateLanternColor: (hex: number) => void;
    updateScarfColor: (hex: number) => void;
    setSnowIntensity: (mult: number) => void;
    setFestiveLightingBoost: (boost: boolean) => void;
    setCreatorGreeting: (cfg: CreatorGreetingConfig) => void;
    jumpToAdminTarget: (target: AdminSceneJumpTarget) => void;
    resetMysteryCooldown: () => void;
    playTestSfxCue: (cue: 'bells' | 'chime' | 'fireworks' | 'fanfare') => void;
    playPassportStampCue: () => void;
    triggerSummonTrain: () => void;
    triggerBoardTrain: () => void;
    triggerTrainLook: (mode: 'left' | 'ahead' | 'right') => void;
    triggerDisembarkMovieHall: () => void;
    triggerBoardReturnTrain: () => void;
    triggerDisembarkPark: () => void;
    triggerResetTrainPalace: () => void;
    setVrGiftSecretWord: (word: string) => void;
    setTimeCapsuleState: (sealed: boolean, unlocked: boolean) => void;
    triggerCarillonNote: (noteIndex: number) => void;
    triggerDropSleighGift: () => void;
    triggerReplaySleighDrop: () => void;
    setCinemaMoviesShowcase: (
      movies: CinemaMovieSlot[],
      coinCost: number,
      owned: boolean,
    ) => void;
    setCinemaTheaterConfig: (
      venueName: string,
      movieTitle: string,
      showtimeDate: string,
      seatLabel: string,
      editionBadge?: string,
    ) => void;
    triggerEnterCinemaTheater: () => void;
    triggerExitCinemaTheater: () => void;
    triggerVerifyTicketGate: () => void;
    triggerSitAssignedSeat: () => void;
    triggerStandUpSeat: () => void;
    triggerSwitchCinemaSeat: (targetIndex?: number) => void;
    triggerCinemaReaction: (emoji: CinemaReactionKind) => void;
    triggerCinemaSnack: (kind: 'cocoa' | 'popcorn') => void;
    triggerCoinShower: () => void;
    setLuckyChestReady: (ready: boolean) => void;
    setLuckyChestEnabled: (enabled: boolean) => void;
    setCoinDropMultiplier: (mult: number) => void;
    setCinemaTheaterOptions: (opts: {
      miniLoadingEnabled?: boolean;
      miniLoadingDurationSec?: number;
      crowdLevel?: TheaterCrowdLevel;
      hallAmbience?: TheaterHallAmbience;
    }) => void;
    setPostalBoardConfig: (enabled: boolean, imageUrl: string, directLinkUrl: string) => void;
  } | null>(null);

  useEffect(() => {
    if (spotSantaTrigger !== spotTriggerRef.current) {
      spotTriggerRef.current = spotSantaTrigger;
      controlActionRef.current?.triggerSpotSanta();
    }
  }, [spotSantaTrigger]);

  useEffect(() => {
    if (watchSantaArrivalTrigger !== arrivalTriggerRef.current) {
      arrivalTriggerRef.current = watchSantaArrivalTrigger;
      controlActionRef.current?.triggerWatchSantaArrival();
    }
  }, [watchSantaArrivalTrigger]);

  useEffect(() => {
    if (resetViewTrigger !== resetTriggerRef.current) {
      resetTriggerRef.current = resetViewTrigger;
      controlActionRef.current?.triggerResetView();
    }
  }, [resetViewTrigger]);

  useEffect(() => {
    if (pointerLockTrigger !== pointerLockTriggerRef.current) {
      pointerLockTriggerRef.current = pointerLockTrigger;
      controlActionRef.current?.triggerPointerLock();
    }
  }, [pointerLockTrigger]);

  useEffect(() => {
    if (fireworksTrigger !== fireworksTriggerRef.current) {
      fireworksTriggerRef.current = fireworksTrigger;
      controlActionRef.current?.triggerFireworks();
    }
  }, [fireworksTrigger]);

  useEffect(() => {
    if (resetHuntTrigger !== resetHuntTriggerRef.current) {
      resetHuntTriggerRef.current = resetHuntTrigger;
      controlActionRef.current?.triggerResetHunt();
    }
  }, [resetHuntTrigger]);

  useEffect(() => {
    if (captureRequestCounter !== captureTriggerRef.current) {
      captureTriggerRef.current = captureRequestCounter;
      controlActionRef.current?.triggerCapturePostcard(false);
    }
  }, [captureRequestCounter]);

  useEffect(() => {
    if (captureSelfieTrigger !== captureSelfieTriggerRef.current) {
      captureSelfieTriggerRef.current = captureSelfieTrigger;
      controlActionRef.current?.triggerCapturePostcard(true);
    }
  }, [captureSelfieTrigger]);

  useEffect(() => {
    if (snowSwirlTrigger !== snowSwirlTriggerRef.current) {
      snowSwirlTriggerRef.current = snowSwirlTrigger;
      controlActionRef.current?.triggerSnowSwirl();
    }
  }, [snowSwirlTrigger]);

  useEffect(() => {
    if (toggleTelescopeTrigger !== toggleTelescopeTriggerRef.current) {
      toggleTelescopeTriggerRef.current = toggleTelescopeTrigger;
      controlActionRef.current?.triggerToggleTelescope();
    }
  }, [toggleTelescopeTrigger]);

  useEffect(() => {
    controlActionRef.current?.setSnowGlobeMode(snowGlobeActive);
  }, [snowGlobeActive]);

  useEffect(() => {
    if (wishReleaseRequest && wishReleaseRequest.id !== wishReleaseRef.current) {
      wishReleaseRef.current = wishReleaseRequest.id;
      controlActionRef.current?.triggerWishLantern();
    }
  }, [wishReleaseRequest]);

  useEffect(() => {
    if (santaDropTrigger !== santaDropTriggerRef.current) {
      santaDropTriggerRef.current = santaDropTrigger;
      controlActionRef.current?.triggerSantaDrop();
    }
  }, [santaDropTrigger]);

  useEffect(() => {
    if (teleportRequest && teleportRequest.id !== teleportTriggerRef.current) {
      teleportTriggerRef.current = teleportRequest.id;
      controlActionRef.current?.teleportTo(teleportRequest.spot);
    }
  }, [teleportRequest]);

  useEffect(() => {
    controlActionRef.current?.setLetterCollectedSlots(santaLetterSlots);
  }, [santaLetterSlots]);

  useEffect(() => {
    if (openDoorTrigger !== openDoorTriggerRef.current) {
      openDoorTriggerRef.current = openDoorTrigger;
      controlActionRef.current?.triggerOpenDoor();
    }
  }, [openDoorTrigger]);

  useEffect(() => {
    if (enterRoomTrigger !== enterRoomTriggerRef.current) {
      enterRoomTriggerRef.current = enterRoomTrigger;
      controlActionRef.current?.triggerEnterRoom();
    }
  }, [enterRoomTrigger]);

  useEffect(() => {
    if (exitRoomTrigger !== exitRoomTriggerRef.current) {
      exitRoomTriggerRef.current = exitRoomTrigger;
      controlActionRef.current?.triggerExitRoom();
    }
  }, [exitRoomTrigger]);

  useEffect(() => {
    if (openGiantGiftTrigger !== openGiantGiftTriggerRef.current) {
      openGiantGiftTriggerRef.current = openGiantGiftTrigger;
      controlActionRef.current?.triggerOpenGiantGift();
    }
  }, [openGiantGiftTrigger]);

  useEffect(() => {
    if (letterHintTrigger !== letterHintTriggerRef.current) {
      letterHintTriggerRef.current = letterHintTrigger;
      controlActionRef.current?.triggerLetterHint();
    }
  }, [letterHintTrigger]);

  useEffect(() => {
    if (resetCastlePuzzleTrigger !== resetCastlePuzzleTriggerRef.current) {
      resetCastlePuzzleTriggerRef.current = resetCastlePuzzleTrigger;
      controlActionRef.current?.triggerResetCastlePuzzle();
    }
  }, [resetCastlePuzzleTrigger]);

  useEffect(() => {
    if (startSleighRideTrigger !== startSleighRideTriggerRef.current) {
      startSleighRideTriggerRef.current = startSleighRideTrigger;
      controlActionRef.current?.triggerStartSleighRide();
    }
  }, [startSleighRideTrigger]);

  useEffect(() => {
    if (ascendUpperTrigger !== ascendUpperTriggerRef.current) {
      ascendUpperTriggerRef.current = ascendUpperTrigger;
      controlActionRef.current?.triggerAscendUpper();
    }
  }, [ascendUpperTrigger]);

  useEffect(() => {
    if (ascendStarSummitTrigger !== ascendStarSummitTriggerRef.current) {
      ascendStarSummitTriggerRef.current = ascendStarSummitTrigger;
      controlActionRef.current?.triggerAscendStarSummit();
    }
  }, [ascendStarSummitTrigger]);

  useEffect(() => {
    if (collectSkyStarTrigger !== collectSkyStarTriggerRef.current) {
      collectSkyStarTriggerRef.current = collectSkyStarTrigger;
      controlActionRef.current?.triggerCollectSkyStar();
    }
  }, [collectSkyStarTrigger]);

  useEffect(() => {
    if (placeTreeStarTrigger !== placeTreeStarTriggerRef.current) {
      placeTreeStarTriggerRef.current = placeTreeStarTrigger;
      controlActionRef.current?.triggerPlaceTreeStar();
    }
  }, [placeTreeStarTrigger]);

  useEffect(() => {
    if (returnFromAuroraTrigger !== returnFromAuroraTriggerRef.current) {
      returnFromAuroraTriggerRef.current = returnFromAuroraTrigger;
      controlActionRef.current?.triggerReturnFromAurora();
    }
  }, [returnFromAuroraTrigger]);

  useEffect(() => {
    if (sleighSwoopTrigger !== sleighSwoopTriggerRef.current) {
      sleighSwoopTriggerRef.current = sleighSwoopTrigger;
      controlActionRef.current?.triggerSleighSwoop();
    }
  }, [sleighSwoopTrigger]);

  useEffect(() => {
    if (openMysteryGiftTrigger !== openMysteryGiftTriggerRef.current) {
      openMysteryGiftTriggerRef.current = openMysteryGiftTrigger;
      controlActionRef.current?.triggerOpenMysteryGift();
    }
  }, [openMysteryGiftTrigger]);

  useEffect(() => {
    if (throwSnowballTrigger !== throwSnowballTriggerRef.current) {
      throwSnowballTriggerRef.current = throwSnowballTrigger;
      controlActionRef.current?.triggerThrowSnowball();
    }
  }, [throwSnowballTrigger]);

  useEffect(() => {
    if (feedReindeerTrigger !== feedReindeerTriggerRef.current) {
      feedReindeerTriggerRef.current = feedReindeerTrigger;
      controlActionRef.current?.triggerFeedReindeer();
    }
  }, [feedReindeerTrigger]);

  useEffect(() => {
    if (contextInteractTrigger !== contextInteractTriggerRef.current) {
      contextInteractTriggerRef.current = contextInteractTrigger;
      controlActionRef.current?.triggerContextInteract();
    }
  }, [contextInteractTrigger]);

  useEffect(() => {
    controlActionRef.current?.setWishes(wishes);
  }, [wishes]);

  useEffect(() => {
    controlActionRef.current?.setGreeting(greeting);
  }, [greeting]);

  useEffect(() => {
    const resolved = visitorName.trim() || greeting?.recipient?.trim() || '';
    controlActionRef.current?.setVisitorName(resolved);
  }, [visitorName, greeting]);

  useEffect(() => {
    controlActionRef.current?.setSkyAmbience(skyAmbience);
  }, [skyAmbience]);

  useEffect(() => {
    controlActionRef.current?.setAmbiencePreset(ambiencePreset);
  }, [ambiencePreset]);

  useEffect(() => {
    controlActionRef.current?.setWeatherMode(weatherMode);
  }, [weatherMode]);

  useEffect(() => {
    controlActionRef.current?.setQualityMode(qualityMode);
  }, [qualityMode]);

  useEffect(() => {
    controlActionRef.current?.setSfxEnabled(sfxEnabled && !quietMode);
  }, [sfxEnabled, quietMode]);

  useEffect(() => {
    controlActionRef.current?.setRetroWireframe(retroWireframe);
  }, [retroWireframe]);

  useEffect(() => {
    controlActionRef.current?.setSfxVolume(sfxVolume);
  }, [sfxVolume]);

  useEffect(() => {
    controlActionRef.current?.updateLanternColor(persona.accentHex);
  }, [persona.accentHex]);

  useEffect(() => {
    controlActionRef.current?.updateScarfColor(persona.hatScarfHex);
  }, [persona.hatScarfHex]);

  useEffect(() => {
    controlActionRef.current?.setPaused(isPaused);
  }, [isPaused]);

  useEffect(() => {
    controlActionRef.current?.setSnowIntensity(snowIntensity);
  }, [snowIntensity]);

  useEffect(() => {
    controlActionRef.current?.setFestiveLightingBoost(festiveLightingBoost);
  }, [festiveLightingBoost]);

  useEffect(() => {
    controlActionRef.current?.setCreatorGreeting(creatorGreeting);
  }, [creatorGreeting]);

  useEffect(() => {
    controlActionRef.current?.setVrGiftSecretWord(vrGiftSecretWord);
  }, [vrGiftSecretWord]);

  useEffect(() => {
    if (adminSceneJump && adminSceneJump.id !== adminSceneJumpRef.current) {
      adminSceneJumpRef.current = adminSceneJump.id;
      controlActionRef.current?.jumpToAdminTarget(adminSceneJump.target);
    }
  }, [adminSceneJump]);

  useEffect(() => {
    if (resetMysteryCooldownTrigger !== resetMysteryTriggerRef.current) {
      resetMysteryTriggerRef.current = resetMysteryCooldownTrigger;
      controlActionRef.current?.resetMysteryCooldown();
    }
  }, [resetMysteryCooldownTrigger]);

  useEffect(() => {
    if (testSfxCue && testSfxCue.id !== testSfxCueRef.current) {
      testSfxCueRef.current = testSfxCue.id;
      controlActionRef.current?.playTestSfxCue(testSfxCue.cue);
    }
  }, [testSfxCue]);

  useEffect(() => {
    if (passportStampTrigger !== passportStampTriggerRef.current) {
      passportStampTriggerRef.current = passportStampTrigger;
      controlActionRef.current?.playPassportStampCue();
    }
  }, [passportStampTrigger]);

  useEffect(() => {
    if (summonTrainTrigger !== summonTrainTriggerRef.current) {
      summonTrainTriggerRef.current = summonTrainTrigger;
      controlActionRef.current?.triggerSummonTrain();
    }
  }, [summonTrainTrigger]);

  useEffect(() => {
    if (boardTrainTrigger !== boardTrainTriggerRef.current) {
      boardTrainTriggerRef.current = boardTrainTrigger;
      controlActionRef.current?.triggerBoardTrain();
    }
  }, [boardTrainTrigger]);

  useEffect(() => {
    if (disembarkTrainTrigger !== disembarkTrainTriggerRef.current) {
      disembarkTrainTriggerRef.current = disembarkTrainTrigger;
      controlActionRef.current?.triggerDisembarkMovieHall();
    }
  }, [disembarkTrainTrigger]);

  useEffect(() => {
    if (boardReturnTrainTrigger !== boardReturnTrainTriggerRef.current) {
      boardReturnTrainTriggerRef.current = boardReturnTrainTrigger;
      controlActionRef.current?.triggerBoardReturnTrain();
    }
  }, [boardReturnTrainTrigger]);

  useEffect(() => {
    if (disembarkParkTrigger !== disembarkParkTriggerRef.current) {
      disembarkParkTriggerRef.current = disembarkParkTrigger;
      controlActionRef.current?.triggerDisembarkPark();
    }
  }, [disembarkParkTrigger]);

  useEffect(() => {
    if (resetTrainPalaceTrigger !== resetTrainPalaceTriggerRef.current) {
      resetTrainPalaceTriggerRef.current = resetTrainPalaceTrigger;
      controlActionRef.current?.triggerResetTrainPalace();
    }
  }, [resetTrainPalaceTrigger]);

  useEffect(() => {
    if (trainLookRequest && trainLookRequest.id !== trainLookReqIdRef.current) {
      trainLookReqIdRef.current = trainLookRequest.id;
      controlActionRef.current?.triggerTrainLook(trainLookRequest.mode);
    }
  }, [trainLookRequest]);

  useEffect(() => {
    controlActionRef.current?.setTimeCapsuleState(timeCapsuleSealed, timeCapsuleUnlocked);
  }, [timeCapsuleSealed, timeCapsuleUnlocked]);

  useEffect(() => {
    if (carillonNoteTrigger && carillonNoteTrigger.id !== carillonNoteTriggerIdRef.current) {
      carillonNoteTriggerIdRef.current = carillonNoteTrigger.id;
      controlActionRef.current?.triggerCarillonNote(carillonNoteTrigger.noteIndex);
    }
  }, [carillonNoteTrigger]);

  useEffect(() => {
    if (dropSleighGiftTrigger !== dropSleighGiftTriggerRef.current) {
      dropSleighGiftTriggerRef.current = dropSleighGiftTrigger;
      controlActionRef.current?.triggerDropSleighGift();
    }
  }, [dropSleighGiftTrigger]);

  useEffect(() => {
    if (replaySleighDropTrigger !== replaySleighDropTriggerRef.current) {
      replaySleighDropTriggerRef.current = replaySleighDropTrigger;
      controlActionRef.current?.triggerReplaySleighDrop();
    }
  }, [replaySleighDropTrigger]);

  useEffect(() => {
    controlActionRef.current?.setCinemaMoviesShowcase(
      cinemaMovies,
      cinemaCoinCost,
      movieTicketOwned,
    );
  }, [cinemaMovies, cinemaCoinCost, movieTicketOwned]);

  useEffect(() => {
    controlActionRef.current?.setCinemaTheaterConfig(
      cinemaVenueName,
      cinemaMovieTitle,
      cinemaShowtimeDate,
      cinemaSeatLabel,
      cinemaEditionBadge,
    );
  }, [cinemaVenueName, cinemaMovieTitle, cinemaShowtimeDate, cinemaSeatLabel, cinemaEditionBadge]);

  useEffect(() => {
    if (enterCinemaTheaterTrigger > handledCinemaEnterRef.current) {
      if (controlActionRef.current && isWebglReadyRef.current) {
        handledCinemaEnterRef.current = enterCinemaTheaterTrigger;
        controlActionRef.current.triggerEnterCinemaTheater();
      } else if (webglFailed) {
        handledCinemaEnterRef.current = enterCinemaTheaterTrigger;
        if (fallbackCinemaTimerRef.current !== null) {
          window.clearTimeout(fallbackCinemaTimerRef.current);
          fallbackCinemaTimerRef.current = null;
        }
        callbacksRef.current.onCinemaStageChange?.('outside_gate');
      }
    }
  }, [enterCinemaTheaterTrigger, webglFailed]);

  useEffect(() => {
    if (exitCinemaTheaterTrigger !== exitCinemaTriggerRef.current) {
      exitCinemaTriggerRef.current = exitCinemaTheaterTrigger;
      if (fallbackCinemaTimerRef.current !== null) {
        window.clearTimeout(fallbackCinemaTimerRef.current);
        fallbackCinemaTimerRef.current = null;
      }
      if (controlActionRef.current && isWebglReadyRef.current) {
        controlActionRef.current.triggerExitCinemaTheater();
      } else if (webglFailed) {
        callbacksRef.current.onCinemaStageChange?.('inactive');
      }
    }
  }, [exitCinemaTheaterTrigger, webglFailed]);

  useEffect(() => {
    if (verifyTicketGateTrigger !== verifyGateTriggerRef.current) {
      verifyGateTriggerRef.current = verifyTicketGateTrigger;
      if (controlActionRef.current && isWebglReadyRef.current) {
        controlActionRef.current.triggerVerifyTicketGate();
      } else if (webglFailed) {
        if (movieTicketOwnedRef.current) {
          callbacksRef.current.onCinemaStageChange?.('foyer_open');
        } else {
          callbacksRef.current.onTicketGateDenied?.();
        }
      }
    }
  }, [verifyTicketGateTrigger, webglFailed]);

  useEffect(() => {
    if (sitAssignedSeatTrigger !== sitSeatTriggerRef.current) {
      sitSeatTriggerRef.current = sitAssignedSeatTrigger;
      if (controlActionRef.current && isWebglReadyRef.current) {
        controlActionRef.current.triggerSitAssignedSeat();
      } else if (webglFailed) {
        if (!hasCinemaHallAccessRef.current && !movieTicketOwnedRef.current) {
          callbacksRef.current.onCinemaStageChange?.('outside_gate');
          callbacksRef.current.onTicketGateDenied?.();
          return;
        }
        if (fallbackCinemaTimerRef.current !== null) {
          window.clearTimeout(fallbackCinemaTimerRef.current);
        }
        const delayMs = cinemaMiniLoadingEnabledRef.current
          ? Math.round(cinemaMiniLoadingDurationRef.current * 1000)
          : 50;
        callbacksRef.current.onCinemaStageChange?.('seated_loading');
        fallbackCinemaTimerRef.current = window.setTimeout(() => {
          fallbackCinemaTimerRef.current = null;
          callbacksRef.current.onCinemaStageChange?.('watching');
        }, delayMs);
      }
    }
  }, [sitAssignedSeatTrigger, webglFailed]);

  useEffect(() => {
    if (standUpSeatTrigger !== standUpSeatTriggerRef.current) {
      standUpSeatTriggerRef.current = standUpSeatTrigger;
      if (fallbackCinemaTimerRef.current !== null) {
        window.clearTimeout(fallbackCinemaTimerRef.current);
        fallbackCinemaTimerRef.current = null;
      }
      if (controlActionRef.current && isWebglReadyRef.current) {
        controlActionRef.current.triggerStandUpSeat();
      } else if (webglFailed) {
        callbacksRef.current.onCinemaStageChange?.('foyer_open');
      }
    }
  }, [standUpSeatTrigger, webglFailed]);

  useEffect(() => {
    if (switchCinemaSeatTrigger !== switchCinemaSeatTriggerRef.current) {
      switchCinemaSeatTriggerRef.current = switchCinemaSeatTrigger;
      controlActionRef.current?.triggerSwitchCinemaSeat();
    }
  }, [switchCinemaSeatTrigger]);

  useEffect(() => {
    if (cinemaReactionRequest && cinemaReactionRequest.id !== cinemaReactionIdRef.current) {
      cinemaReactionIdRef.current = cinemaReactionRequest.id;
      controlActionRef.current?.triggerCinemaReaction(cinemaReactionRequest.emoji);
    }
  }, [cinemaReactionRequest]);

  useEffect(() => {
    if (cinemaSnackTrigger && cinemaSnackTrigger.id !== cinemaSnackIdRef.current) {
      cinemaSnackIdRef.current = cinemaSnackTrigger.id;
      controlActionRef.current?.triggerCinemaSnack(cinemaSnackTrigger.kind);
    }
  }, [cinemaSnackTrigger]);

  useEffect(() => {
    if (coinShowerTrigger !== coinShowerTriggerRef.current) {
      coinShowerTriggerRef.current = coinShowerTrigger;
      controlActionRef.current?.triggerCoinShower();
    }
  }, [coinShowerTrigger]);

  useEffect(() => {
    controlActionRef.current?.setLuckyChestReady(luckyChestReady);
  }, [luckyChestReady]);

  useEffect(() => {
    controlActionRef.current?.setLuckyChestEnabled(luckyChestEnabled);
  }, [luckyChestEnabled]);

  useEffect(() => {
    controlActionRef.current?.setCoinDropMultiplier(coinDropMultiplier);
  }, [coinDropMultiplier]);

  useEffect(() => {
    controlActionRef.current?.setCinemaTheaterOptions({
      miniLoadingEnabled: cinemaMiniLoadingEnabled,
      miniLoadingDurationSec: cinemaMiniLoadingDurationSec,
      crowdLevel: cinemaCrowdLevel,
      hallAmbience: cinemaHallAmbience,
    });
  }, [
    cinemaMiniLoadingEnabled,
    cinemaMiniLoadingDurationSec,
    cinemaCrowdLevel,
    cinemaHallAmbience,
  ]);

  useEffect(() => {
    controlActionRef.current?.setPostalBoardConfig(
      postalBoardEnabled,
      postalBoardImageUrl,
      postalBoardDirectLinkUrl,
    );
  }, [postalBoardEnabled, postalBoardImageUrl, postalBoardDirectLinkUrl]);

  useEffect(() => {
    if (retryWebglTrigger !== retryWebglTriggerRef.current) {
      retryWebglTriggerRef.current = retryWebglTrigger;
      setWebglFailed(false);
      setContextLost(false);
      setRetryCount((c) => c + 1);
    }
  }, [retryWebglTrigger]);

  useEffect(() => {
    return () => {
      if (fallbackCinemaTimerRef.current !== null) {
        window.clearTimeout(fallbackCinemaTimerRef.current);
        fallbackCinemaTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setWebglFailed(false);
    setContextLost(false);
    isWebglReadyRef.current = false;

    let disposed = false;
    let frameId = 0;

    let renderer: THREE.WebGLRenderer;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let textures: ReturnType<typeof createProceduralTextures> | null = null;
    let world: ReturnType<typeof buildChristmasParkWorld> | null = null;
    let santa: ReturnType<typeof buildSantaSleigh> | null = null;
    let fireworks: ReturnType<typeof buildFireworksSystem> | null = null;
    const sfx = new SoundEffectsEngine();

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;
    const onReducedChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedMotionQuery.addEventListener('change', onReducedChange);

    const isCoarsePointer =
      window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;

    let activeQualityMode: GraphicsQualityMode = qualityModeRef.current;
    let isSoftwareGl = false;
    let isContextCurrentlyLost = false;
    let currentQualityTier: ResolvedQualityTier =
      activeQualityMode !== 'auto' ? activeQualityMode : 'high';

    const resolvePixelRatioForTier = (tier: ResolvedQualityTier): number => {
      if (isSoftwareGl || tier === 'smooth') return 1.0;
      const dpr = window.devicePixelRatio || 1;
      const maxDpr = isCoarsePointer ? 1.25 : 2;
      return tier === 'high' ? Math.min(dpr, isCoarsePointer ? 1.25 : 1.5) : Math.min(dpr, maxDpr);
    };

    try {
      // 1. Resilient Renderer Setup (mobile/iframe safe, capped <= 1.25x mobile / 2x desktop)
      const created = createResilientWebGLRenderer({
        alpha: false,
        preferAntialias: true,
        isMobile: isCoarsePointer,
        label: 'ParkVRCanvas',
      });
      renderer = created.renderer;
      isSoftwareGl = created.isSoftwareGl;
      if (activeQualityMode === 'auto' && isSoftwareGl) {
        currentQualityTier = 'smooth';
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.14;
      renderer.setPixelRatio(resolvePixelRatioForTier(currentQualityTier));
      const initialW = Math.max(
        1,
        Math.round(container.clientWidth || container.getBoundingClientRect().width || window.innerWidth),
      );
      const initialH = Math.max(
        1,
        Math.round(container.clientHeight || container.getBoundingClientRect().height || window.innerHeight),
      );
      renderer.setSize(initialW, initialH);
      renderer.shadowMap.enabled = !isSoftwareGl && currentQualityTier !== 'smooth';
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.position = 'absolute';
      renderer.domElement.style.inset = '0';
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.zIndex = '0';
      renderer.domElement.style.touchAction = 'none';
      renderer.domElement.style.cursor = 'grab';
      container.appendChild(renderer.domElement);
    } catch (initErr) {
      console.warn('[ParkVRCanvas] Falling back to Cozy Fallback View:', initErr);
      setWebglFailed(true);
      reducedMotionQuery.removeEventListener('change', onReducedChange);
      callbacksRef.current.onSceneError?.(
        '3D WebGL context could not start here — using cozy fallback view.',
      );
      callbacksRef.current.onSceneReady?.();
      return;
    }

    const canvasEl = renderer.domElement;

    let resumeLoopOnRestore: (() => void) | null = null;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      console.warn('[ParkVRCanvas] webglcontextlost — pausing render loop until restore.');
      isContextCurrentlyLost = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      setContextLost(true);
    };
    const onContextRestored = () => {
      console.info('[ParkVRCanvas] webglcontextrestored — rebinding textures and resuming.');
      isContextCurrentlyLost = false;
      resumeLoopOnRestore?.();
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    // Prevent pinch/multi-touch browser zoom inside 3D viewport
    const onCanvasTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };
    const onCanvasTouchMove = (e: TouchEvent) => {
      if (exploringRef.current || e.touches.length > 1) {
        e.preventDefault();
      }
    };
    const onGestureStart = (e: Event) => {
      e.preventDefault();
    };
    canvasEl.addEventListener('touchstart', onCanvasTouchStart, { passive: false });
    canvasEl.addEventListener('touchmove', onCanvasTouchMove, { passive: false });
    canvasEl.addEventListener('gesturestart', onGestureStart);

    // 2. Scene, Midnight Navy Fog & Studio Environment Reflections
    const scene = new THREE.Scene();
    const skyColor = 0x060b16;
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(skyColor, 0.0132);

    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envTarget.texture;
      pmremGenerator.dispose();
    } catch {
      // Proceed cleanly even if PMREM generation fails on low-capability GPUs
    }

    // 3. Camera & First-Person POV Lantern Rig (far plane 550m for upper sky + mountain palace vista)
    const camInitW = Math.max(
      1,
      container.clientWidth || container.getBoundingClientRect().width || window.innerWidth,
    );
    const camInitH = Math.max(
      1,
      container.clientHeight || container.getBoundingClientRect().height || window.innerHeight,
    );
    const camera = new THREE.PerspectiveCamera(68, camInitW / camInitH, 0.1, 550);
    camera.rotation.order = 'YXZ';

    const lanternGroup = new THREE.Group();
    const lanternFrameGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.14, 6);
    const lanternFrameMat = new THREE.MeshStandardMaterial({
      color: 0x162138,
      roughness: 0.35,
      metalness: 0.85,
    });
    const lanternCoreGeo = new THREE.SphereGeometry(0.038, 10, 10);
    const lanternCoreMat = new THREE.MeshBasicMaterial({ color: personaRef.current.accentHex });
    const lanternCapGeo = new THREE.ConeGeometry(0.075, 0.055, 6);

    const lFrame = new THREE.Mesh(lanternFrameGeo, lanternFrameMat);
    const lCore = new THREE.Mesh(lanternCoreGeo, lanternCoreMat);
    const lCap = new THREE.Mesh(lanternCapGeo, lanternFrameMat);
    lCap.position.y = 0.095;
    const povLight = new THREE.PointLight(personaRef.current.accentHex, 3.2, 7.5, 1.8);
    lanternGroup.add(lFrame, lCore, lCap, povLight);
    lanternGroup.position.set(0.36, -0.32, -0.52);
    camera.add(lanternGroup);
    scene.add(camera);

    // 4. Three-Point Winter Night Lighting
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0b162e, 0.85);
    scene.add(hemiLight);

    const moonKeyLight = new THREE.DirectionalLight(0xe0f2fe, 1.15);
    moonKeyLight.position.set(22, 34, -22);
    moonKeyLight.castShadow = !isSoftwareGl;
    moonKeyLight.shadow.mapSize.width = 1024;
    moonKeyLight.shadow.mapSize.height = 1024;
    moonKeyLight.shadow.camera.near = 2;
    moonKeyLight.shadow.camera.far = 115;
    moonKeyLight.shadow.camera.left = -36;
    moonKeyLight.shadow.camera.right = 36;
    moonKeyLight.shadow.camera.top = 52;
    moonKeyLight.shadow.camera.bottom = -32;
    moonKeyLight.shadow.bias = -0.0005;
    moonKeyLight.shadow.normalBias = 0.02;
    scene.add(moonKeyLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.35);
    rimLight.position.set(-18, 12, 18);
    scene.add(rimLight);

    // 5. World, Santa Sleigh, Fireworks & Sound Effects (guarded)
    let mysteryOpenedToday = isMysteryOpenedToday();
    let mysteryPerkActive = mysteryOpenedToday;
    let snowballHitCounter = 0;
    let treatsFedCount = 0;
    let niceCertified = false;
    let telescopeActive = false;

    try {
      textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
      world = buildChristmasParkWorld(
        scene,
        textures,
        isSoftwareGl,
        (targetLabel) => {
          snowballHitCounter += 1;
          sfx.playTargetHit(1 + (snowballHitCounter % 4));
          callbacksRef.current.onSnowballBurst?.(targetLabel);
        },
        () => {
          niceCertified = true;
          sfx.playNiceScanJingle();
          callbacksRef.current.onNiceScanned?.();
        },
        (trig) => {
          sfx.playSteppingNote(trig.stepIndex);
          callbacksRef.current.onSteppingStoneChimed?.(trig.stepIndex, trig.melodyComplete);
        },
        (res) => {
          sfx.playCandyCanePickup(res.count, res.complete);
          if (res.complete) {
            activeFireworks.launchSalvo(4, 0, playerPos.z < -18 ? -32 : 0);
            sfx.playFireworkBurst();
          }
          callbacksRef.current.onCandyCollected?.({
            id: res.id,
            count: res.count,
            total: res.total,
            complete: res.complete,
          });
        },
        initialGhostTrailRef.current,
        () => {
          activeFireworks.launchSalvo(6, 0, 0);
          sfx.playGrandRevealFanfare();
          sfx.playFireworkBurst();
          callbacksRef.current.onTreeStarCrowned?.();
        },
        (hit) => {
          activeFireworks.launchSalvo(hit.newlyMastered ? 5 : 2, hit.hitPos.x, hit.hitPos.z);
          sfx.playFireworkBurst();
          callbacksRef.current.onSleighDropHit?.(hit);
        },
      );
      world.setSkyAmbience(skyAmbienceRef.current);
      world.setAmbiencePreset(ambiencePresetRef.current);
      world.setSnowIntensityMultiplier(snowIntensityRef.current);
      world.setFestiveLightingBoost(festiveLightingBoostRef.current);
      world.setGreeting(greetingRef.current);
      world.setLuckyChestReady(luckyChestReadyRef.current);
      world.setLuckyChestEnabled(luckyChestEnabledRef.current);
      world.setCoinDropMultiplier(coinDropMultiplierRef.current);
      if (
        greetingRef.current &&
        (greetingRef.current.sender.trim().length > 0 ||
          Boolean(greetingRef.current.wish && greetingRef.current.wish.trim().length > 0))
      ) {
        world.setVipInviteWish({
          sender: greetingRef.current.sender.trim() || 'A Friend',
          wish:
            greetingRef.current.wish?.trim() ||
            greetingRef.current.note?.trim() ||
            'Wishing you a joyful Christmas & bright 2027!',
          accent: greetingRef.current.accent || '#fbbf24',
        });
      } else {
        world.setVipInviteWish(null);
      }
      world.setCreatorGreeting(creatorGreetingRef.current);
      world.setSecretWordClue(vrGiftSecretWordRef.current);
      world.setVisitorName(visitorNameRef.current.trim() || greetingRef.current?.recipient?.trim() || '');
      world.setLetterCollectedSlots(santaLetterSlotsRef.current);
      world.setMysteryOpenedToday(mysteryOpenedToday);
      world.setTimeCapsuleState(timeCapsuleSealedRef.current, timeCapsuleUnlockedRef.current);
      world.cinemaTheater.updateConfigDisplay(
        cinemaVenueRef.current,
        cinemaMovieRef.current,
        cinemaShowtimeRef.current,
        cinemaSeatRef.current,
        cinemaEditionBadgeRef.current,
      );
      world.cinemaTheater.updateMoviesShowcase(
        cinemaMoviesRef.current,
        cinemaCoinCostRef.current,
        movieTicketOwnedRef.current,
      );
      world.cinemaTheater.setTheaterOptions({
        miniLoadingEnabled: cinemaMiniLoadingEnabledRef.current,
        miniLoadingDurationSec: cinemaMiniLoadingDurationRef.current,
        crowdLevel: cinemaCrowdLevelRef.current,
        hallAmbience: cinemaHallAmbienceRef.current,
      });
      world.updateWishes(wishesRef.current);
      world.setPostalBoardConfig(
        postalBoardEnabledRef.current,
        postalBoardImageUrlRef.current,
        postalBoardDirectLinkUrlRef.current,
      );
      santa = buildSantaSleigh(scene, textures, world.colliders);
      santa.setScarfAccent(personaRef.current.hatScarfHex);
      fireworks = buildFireworksSystem(scene, textures.snowflakeSprite);
      sfx.setEnabled(sfxEnabledRef.current);

      if (!isSoftwareGl) {
        try {
          renderer.compile(scene, camera);
        } catch (compileErr) {
          console.warn('[ParkVRCanvas] Non-fatal shader pre-compile warning:', compileErr);
        }
      }
    } catch (worldErr) {
      console.error('[ParkVRCanvas] 3D world initialization failed:', worldErr);
      setWebglFailed(true);
      callbacksRef.current.onSceneError?.(
        '3D park scene hit a shader issue — switched to cozy fallback.',
      );
      callbacksRef.current.onSceneReady?.();
      try {
        world?.dispose();
        santa?.dispose();
        fireworks?.dispose();
        textures?.dispose();
        envTarget?.dispose();
        renderer.dispose();
        if (canvasEl.parentNode === container) {
          container.removeChild(canvasEl);
        }
      } catch {
        // Ignore teardown errors
      }
      reducedMotionQuery.removeEventListener('change', onReducedChange);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      canvasEl.removeEventListener('touchstart', onCanvasTouchStart);
      canvasEl.removeEventListener('touchmove', onCanvasTouchMove);
      canvasEl.removeEventListener('gesturestart', onGestureStart);
      return;
    }

    const activeWorld = world;
    const activeSanta = santa;
    const activeFireworks = fireworks;
    activeWorld.setQualityTier(currentQualityTier);
    activeWorld.setWeatherMode(weatherModeRef.current);
    callbacksRef.current.onQualityResolved?.(currentQualityTier, 60);

    // 6. First-Person POV & Smooth Inertia State
    const playerPos = new THREE.Vector3(0, personaRef.current.eyeHeight, 14.5);
    let yaw = 0; // 0 = looking -Z toward the Giant Centerpiece Tree
    let pitch = 0.14;
    let targetYaw: number | null = null;
    let targetPitch: number | null = null;
    let yawVel = 0;
    let pitchVel = 0;
    let velX = 0;
    let velZ = 0;
    let walkBobPhase = 0;
    let currentEyeHeight = personaRef.current.eyeHeight;
    let stepSoundAccumulator = 0.25;
    let footprintAccumDist = 0;

    let targetExposure =
      ambiencePresetRef.current === 'festive'
        ? 1.18
        : ambiencePresetRef.current === 'quiet'
          ? 1.02
          : 1.14;

    // Keyboard state (+ 'E' contextual interact, 'F' throw snowball, 'T' feed reindeer)
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      keys[e.code] = true;
      sfx.unlock();
      if (e.code === 'Space' && exploringRef.current && activeSanta.getRideStage() !== 'idle') {
        e.preventDefault();
        if (activeSanta.getRideStage() === 'park_tour') {
          controlActionRef.current?.triggerDropSleighGift();
        } else {
          controlActionRef.current?.triggerSleighSwoop();
        }
      } else if (e.code === 'KeyE' && exploringRef.current) {
        const tStageKey = activeWorld.northPoleTrainPalace.getStage();
        if (tStageKey === 'movie_hall_stop') {
          controlActionRef.current?.triggerDisembarkMovieHall();
          return;
        }
        if (tStageKey === 'park_return_stop') {
          controlActionRef.current?.triggerDisembarkPark();
          return;
        }
        if (activeWorld.cinemaTheater.isActive()) {
          if (activeWorld.cinemaTheater.isPlayerNearGate(playerPos)) {
            controlActionRef.current?.triggerVerifyTicketGate();
          } else if (activeWorld.cinemaTheater.isPlayerNearTicketKiosk(playerPos)) {
            sfx.playSparkleTap(true);
            callbacksRef.current.onCinemaBoothSelected?.();
          } else if (activeWorld.cinemaTheater.isPlayerNearAssignedSeat(playerPos)) {
            controlActionRef.current?.triggerSitAssignedSeat();
          } else if (activeWorld.northPoleTrainPalace.isPlayerNearReturnTrain(playerPos)) {
            controlActionRef.current?.triggerBoardReturnTrain();
          }
          return;
        }
        if (activeWorld.northPoleTrainPalace.isPlayerNearTrainBoard(playerPos)) {
          controlActionRef.current?.triggerBoardTrain();
          return;
        }
        if (activeWorld.isPlayerNearGiantGift(playerPos)) {
          if (!activeWorld.isGiantGiftOpened()) {
            controlActionRef.current?.triggerOpenGiantGift();
          } else if (activeSanta.getRideStage() === 'idle') {
            controlActionRef.current?.triggerStartSleighRide();
          }
        } else if (activeWorld.isPlayerNearDoor(playerPos)) {
          if (activeWorld.isDoorOpen()) {
            controlActionRef.current?.triggerEnterRoom();
          } else {
            controlActionRef.current?.triggerOpenDoor();
          }
        } else if (sleighPortalUnlockedRef.current && activeWorld.isPlayerNearSleighPortal(playerPos)) {
          controlActionRef.current?.triggerStartSleighRide();
        } else if (activeWorld.isPlayerNearCocoaStall(playerPos)) {
          activeWorld.triggerCocoaWarmth();
          sfx.playCocoaSipWarmth();
          callbacksRef.current.onCocoaWarmth?.();
        } else if (activeWorld.isPlayerNearClockTower(playerPos)) {
          const res = activeWorld.triggerClockCelebration();
          sfx.playClockTowerChimes();
          activeFireworks.launchSalvo(3, 7.6, -10.8);
          if (res.triggered) {
            callbacksRef.current.onClockCelebrated?.();
          }
        } else if (activeWorld.isPlayerNearMysteryGift(playerPos)) {
          controlActionRef.current?.triggerOpenMysteryGift();
        } else if (activeWorld.isPlayerNearWishWall(playerPos)) {
          callbacksRef.current.onWishWallSelected?.();
        } else if (activeWorld.isPlayerNearPostOffice(playerPos)) {
          callbacksRef.current.onPostOfficeSelected?.();
        } else if (activeWorld.isPlayerNearTelescope(playerPos)) {
          controlActionRef.current?.triggerToggleTelescope();
        } else if (activeWorld.isPlayerNearWorkshopTerminal(playerPos)) {
          sfx.playSparkleTap(false);
          callbacksRef.current.onWorkshopTerminalSelected?.();
        } else if (activeWorld.isPlayerNearSecretClue(playerPos)) {
          activeWorld.getSecretClueWorldPos(_tapPoint);
          activeWorld.triggerSparkleAt(_tapPoint, 0xfbbf24);
          sfx.playBellChime(1.18);
          callbacksRef.current.onSecretClueSelected?.(activeWorld.getSecretWordClue());
        } else if (activeWorld.isPlayerNearTimeCapsule(playerPos)) {
          activeWorld.getTimeCapsuleWorldPos(_tapPoint);
          activeWorld.triggerSparkleAt(_tapPoint, 0x7dd3fc);
          sfx.playSparkleTap(false);
          callbacksRef.current.onTimeCapsuleSelected?.();
        }
      } else if (e.code === 'KeyF' && exploringRef.current) {
        if (activeWorld.isPlayerNearSnowballGame(playerPos)) {
          controlActionRef.current?.triggerThrowSnowball();
        } else {
          controlActionRef.current?.triggerFireworks();
        }
      } else if (e.code === 'KeyT' && exploringRef.current) {
        controlActionRef.current?.triggerFeedReindeer();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Raycaster for Interactive Tree Bells, Golden Gifts, Santa Drops & Tap Sparkles
    const raycaster = new THREE.Raycaster();
    raycaster.far = 42;
    const constellationRaycaster = new THREE.Raycaster();
    constellationRaycaster.far = 140;
    const pointerNdc = new THREE.Vector2();
    const _tapPoint = new THREE.Vector3();
    const _tapOffset = new THREE.Vector3();
    const _wandSpawnPos = new THREE.Vector3();
    const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);
    let lastEmptyTapTime = 0;
    let lastWandEmitTime = 0;

    const handleSceneTapAt = (ndcX: number, ndcY: number) => {
      if (!exploringRef.current) return;
      pointerNdc.set(ndcX, ndcY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(activeWorld.interactiveObjects, false);
      const validHit = hits.find((h) => isObjectVisibleInHierarchy(h.object));

      if (!validHit) {
        // Check long-range Interactive Sky Constellation Stars when looking skyward
        constellationRaycaster.setFromCamera(pointerNdc, camera);
        const starHits = constellationRaycaster.intersectObjects(
          activeWorld.constellationTargets,
          false,
        );
        const starHit = starHits.find((h) => isObjectVisibleInHierarchy(h.object));
        if (starHit) {
          const starRes = activeWorld.tapConstellationStar(starHit.object);
          if (starRes) {
            sfx.playConstellationStar(starRes.activatedCount, starRes.justCompleted);
            if (starRes.justCompleted) {
              activeFireworks.launchSalvo(4, 0, -34);
              sfx.playFireworkBurst();
            }
            callbacksRef.current.onConstellationStarTapped?.({
              count: starRes.activatedCount,
              total: starRes.totalStars,
              complete: starRes.activatedCount >= starRes.totalStars,
              justCompleted: starRes.justCompleted,
            });
            return;
          }
        }

        const now = performance.now();
        const isDoubleTap = now - lastEmptyTapTime < 340;
        lastEmptyTapTime = now;

        let hasPoint = false;
        if (raycaster.ray.direction.y < -0.05) {
          const hitGround = raycaster.ray.intersectPlane(_groundPlane, _tapPoint);
          if (hitGround && _tapPoint.distanceTo(camera.position) <= 24) {
            hasPoint = true;
          }
        }
        if (!hasPoint) {
          _tapPoint
            .copy(raycaster.ray.origin)
            .addScaledVector(raycaster.ray.direction, 13.5);
          if (_tapPoint.y < 0.45) _tapPoint.y = 0.45;
        }

        activeWorld.triggerSparkleAt(_tapPoint, isDoubleTap ? 0xfbbf24 : 0x7dd3fc);
        if (isDoubleTap) {
          _tapOffset.set(_tapPoint.x + 0.45, _tapPoint.y + 0.35, _tapPoint.z - 0.35);
          activeWorld.triggerSparkleAt(_tapOffset, 0xff5a5f);
        }
        sfx.playSparkleTap(isDoubleTap);
        return;
      }

      const meta = validHit.object.userData as {
        interactiveType?:
          | 'golden-gift'
          | 'tree-bell'
          | 'music-chime'
          | 'santa-drop'
          | 'letter-gift'
          | 'secret-door'
          | 'giant-castle-gift'
          | 'daily-mystery-gift'
          | 'snowball-station'
          | 'wish-wall'
          | 'reindeer-feed'
          | 'post-office'
          | 'postal-board'
          | 'nice-scanner'
          | 'stepping-stone'
          | 'candy-cane'
          | 'telescope'
          | 'clock-tower'
          | 'carillon-key'
          | 'cocoa-stall'
          | 'sleigh-replay-portal'
          | 'workshop-terminal'
          | 'north-pole-train'
          | 'collectible-sky-star'
          | 'giant-tree-star-target'
          | 'secret-word-clue'
          | 'time-capsule'
          | 'golden-coin'
          | 'lucky-coin-chest'
          | 'cinema-hall-ticket-kiosk'
          | 'cinema-gate'
          | 'cinema-assigned-seat'
          | 'cinema-snack';
        giftId?: string;
        giftLabel?: string;
        letterDropId?: string;
        letter?: string;
        bellIndex?: number;
        chimeLabel?: string;
        stepIndex?: number;
        candyId?: string;
        noteIndex?: number;
        coinIndex?: number;
        seatIndex?: number;
      };

      if (meta.interactiveType === 'letter-gift' && meta.letterDropId && meta.letter) {
        const picked = activeWorld.collectLetterDrop(meta.letterDropId);
        if (picked) {
          const prevFound = santaLetterSlotsRef.current.filter(Boolean).length;
          sfx.playGiftFound(prevFound + 1, prevFound + 1 >= 5);
          callbacksRef.current.onLetterCollected(picked.letter, picked.id);
          emitRadarNow();
        }
      } else if (meta.interactiveType === 'clock-tower') {
        const res = activeWorld.triggerClockCelebration();
        sfx.playClockTowerChimes();
        activeFireworks.launchSalvo(3, 7.6, -10.8);
        if (res.triggered) {
          callbacksRef.current.onClockCelebrated?.();
        }
      } else if (meta.interactiveType === 'cocoa-stall') {
        activeWorld.triggerCocoaWarmth();
        sfx.playCocoaSipWarmth();
        callbacksRef.current.onCocoaWarmth?.();
      } else if (meta.interactiveType === 'sleigh-replay-portal') {
        if (sleighPortalUnlockedRef.current && activeSanta.getRideStage() === 'idle') {
          controlActionRef.current?.triggerStartSleighRide();
        }
      } else if (meta.interactiveType === 'post-office') {
        sfx.playSparkleTap(false);
        callbacksRef.current.onPostOfficeSelected?.();
      } else if (meta.interactiveType === 'postal-board') {
        sfx.playSparkleTap(true);
        activeWorld.triggerSparkleAt(validHit.point, 0x7dd3fc);
        if (document.pointerLockElement === canvasEl) {
          try {
            document.exitPointerLock?.();
          } catch {
            // Ignore exitPointerLock error
          }
        }
        const safeUrl = sanitizeDirectLinkAdUrl(postalBoardDirectLinkUrlRef.current);
        if (safeUrl) {
          const anchor = document.createElement('a');
          anchor.href = safeUrl;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          anchor.style.display = 'none';
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          callbacksRef.current.onPostalBoardSelected?.({ hasUrl: true, url: safeUrl });
        } else {
          callbacksRef.current.onPostalBoardSelected?.({ hasUrl: false, url: '' });
        }
      } else if (meta.interactiveType === 'nice-scanner') {
        const res = activeWorld.triggerNiceScan();
        if (res) {
          niceCertified = true;
          sfx.playNiceScanJingle();
          callbacksRef.current.onNiceScanned?.();
        }
      } else if (
        meta.interactiveType === 'stepping-stone' &&
        typeof meta.stepIndex === 'number'
      ) {
        const trig = activeWorld.triggerSteppingStoneByIndex(meta.stepIndex);
        if (trig) {
          sfx.playSteppingNote(trig.stepIndex);
          callbacksRef.current.onSteppingStoneChimed?.(trig.stepIndex, trig.melodyComplete);
        }
      } else if (meta.interactiveType === 'candy-cane' && meta.candyId) {
        const res = activeWorld.collectCandyCaneById(meta.candyId);
        if (res) {
          sfx.playCandyCanePickup(res.count, res.complete);
          if (res.complete) {
            activeFireworks.launchSalvo(4, 0, playerPos.z < -18 ? -32 : 0);
            sfx.playFireworkBurst();
          }
          callbacksRef.current.onCandyCollected?.({
            id: res.id,
            count: res.count,
            total: res.total,
            complete: res.complete,
          });
        }
      } else if (meta.interactiveType === 'telescope') {
        controlActionRef.current?.triggerToggleTelescope();
      } else if (meta.interactiveType === 'daily-mystery-gift') {
        controlActionRef.current?.triggerOpenMysteryGift();
      } else if (meta.interactiveType === 'snowball-station') {
        controlActionRef.current?.triggerThrowSnowball();
      } else if (meta.interactiveType === 'wish-wall') {
        sfx.playSparkleTap(true);
        callbacksRef.current.onWishWallSelected?.();
      } else if (meta.interactiveType === 'reindeer-feed') {
        controlActionRef.current?.triggerFeedReindeer();
      } else if (meta.interactiveType === 'secret-door') {
        controlActionRef.current?.triggerOpenDoor();
      } else if (meta.interactiveType === 'giant-castle-gift') {
        controlActionRef.current?.triggerOpenGiantGift();
      } else if (meta.interactiveType === 'santa-drop') {
        const bonus = activeWorld.collectSantaDrop();
        if (bonus) {
          activeFireworks.launchSalvo(3, playerPos.x * 0.4, playerPos.z < -18 ? -32 : 0);
          sfx.playGiftFound(5, false);
          sfx.playFireworkBurst();
          callbacksRef.current.onSantaDropOpened(bonus.message);
        }
      } else if (meta.interactiveType === 'golden-gift' && meta.giftId) {
        const collectedPos = activeWorld.collectGift(meta.giftId);
        if (collectedPos) {
          const nextCount = collectedGiftIdsRef.current.includes(meta.giftId)
            ? collectedGiftIdsRef.current.length
            : collectedGiftIdsRef.current.length + 1;
          const isComplete = nextCount >= 5;
          sfx.playGiftFound(nextCount, isComplete);
          if (isComplete) {
            activeWorld.startTreeCelebration();
            activeFireworks.launchSalvo(5, 0, playerPos.z < -18 ? -32 : 0);
            sfx.playFireworkBurst();
          }
          callbacksRef.current.onGiftCollected(meta.giftId, meta.giftLabel || 'Golden Gift');
        }
      } else if (meta.interactiveType === 'workshop-terminal') {
        sfx.playSparkleTap(false);
        callbacksRef.current.onWorkshopTerminalSelected?.();
      } else if (meta.interactiveType === 'north-pole-train') {
        const tStageTap = activeWorld.northPoleTrainPalace.getStage();
        if (tStageTap === 'movie_hall_stop') {
          controlActionRef.current?.triggerDisembarkMovieHall();
        } else if (tStageTap === 'park_return_stop') {
          controlActionRef.current?.triggerDisembarkPark();
        } else if (tStageTap === 'movie_hall_docked') {
          controlActionRef.current?.triggerBoardReturnTrain();
        } else {
          controlActionRef.current?.triggerBoardTrain();
        }
      } else if (meta.interactiveType === 'collectible-sky-star') {
        controlActionRef.current?.triggerCollectSkyStar();
      } else if (meta.interactiveType === 'giant-tree-star-target') {
        if (
          activeWorld.isSkyStarCollected() &&
          !activeWorld.isTreeStarPlaced() &&
          !activeWorld.isTreeStarLevitating() &&
          activeSanta.getRideStage() === 'idle'
        ) {
          controlActionRef.current?.triggerPlaceTreeStar();
        } else {
          activeWorld.triggerSparkleAt(validHit.point, 0xfbbf24);
          sfx.playSparkleTap(true);
        }
      } else if (meta.interactiveType === 'tree-bell' || meta.interactiveType === 'music-chime') {
        const idx = meta.bellIndex ?? 0;
        activeWorld.triggerBellSparkle(validHit.object, validHit.point);
        sfx.playBellChime(0.84 + (idx % 6) * 0.11);
        callbacksRef.current.onBellChimed(idx, meta.chimeLabel);
      } else if (meta.interactiveType === 'secret-word-clue') {
        activeWorld.triggerSparkleAt(validHit.point, 0xfbbf24);
        sfx.playBellChime(1.18);
        callbacksRef.current.onSecretClueSelected?.(activeWorld.getSecretWordClue());
      } else if (meta.interactiveType === 'carillon-key' && typeof meta.noteIndex === 'number') {
        controlActionRef.current?.triggerCarillonNote(meta.noteIndex);
      } else if (meta.interactiveType === 'time-capsule') {
        activeWorld.triggerSparkleAt(validHit.point, 0x7dd3fc);
        sfx.playSparkleTap(false);
        callbacksRef.current.onTimeCapsuleSelected?.();
      } else if (meta.interactiveType === 'golden-coin' && typeof meta.coinIndex === 'number') {
        if (activeWorld.collectGoldenCoinByIndex(meta.coinIndex)) {
          sfx.playCoinCollect();
          callbacksRef.current.onCoinCollected?.();
        }
      } else if (meta.interactiveType === 'lucky-coin-chest') {
        const remaining = loadLuckyChestRemainingMs();
        if (remaining <= 0) {
          const chestPos = activeWorld.triggerLuckyChestOpenVisual();
          sfx.playLuckyChestOpen();
          activeFireworks.launchSalvo(2, chestPos.x, chestPos.z);
          callbacksRef.current.onLuckyChestOpened?.(3);
        } else {
          activeWorld.triggerSparkleAt(validHit.point, 0xfbbf24);
          sfx.playSparkleTap(false);
          callbacksRef.current.onLuckyChestCooldownNotice?.(Math.ceil(remaining / 1000));
        }
      } else if (meta.interactiveType === 'cinema-hall-ticket-kiosk') {
        if (activeWorld.cinemaTheater.isActive()) {
          activeWorld.triggerSparkleAt(validHit.point, 0xfbbf24);
          sfx.playSparkleTap(true);
          callbacksRef.current.onCinemaBoothSelected?.();
        }
      } else if (meta.interactiveType === 'cinema-gate') {
        controlActionRef.current?.triggerVerifyTicketGate();
      } else if (meta.interactiveType === 'cinema-assigned-seat') {
        const cStage = activeWorld.cinemaTheater.getStage();
        if (typeof meta.seatIndex === 'number') {
          const seatInfo = activeWorld.cinemaTheater.switchSeat(meta.seatIndex);
          callbacksRef.current.onCinemaSeatChange?.(seatInfo);
        }
        if (cStage === 'seated_loading' || cStage === 'watching') {
          const pose = activeWorld.cinemaTheater.getSeatCameraPose(_seatPos);
          targetYaw = pose.yaw;
          targetPitch = pose.pitch;
          sfx.playSeatSitDown();
        } else {
          controlActionRef.current?.triggerSitAssignedSeat();
        }
      } else if (meta.interactiveType === 'cinema-snack') {
        activeWorld.cinemaTheater.triggerSnackSip('cocoa');
        sfx.playSnackWarmth();
        callbacksRef.current.onCinemaSnackTapped?.();
      }
    };

    // Pointer / Drag Look with Smooth Inertia + Tap Raycast + PointerLock Look
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastDragTime = performance.now();
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let lastHoverCheck = 0;

    const cancelAssist = () => {
      targetYaw = null;
      targetPitch = null;
    };

    const onPointerDown = (e: PointerEvent) => {
      sfx.unlock();
      if (document.pointerLockElement === canvasEl) {
        if (e.button === 0) {
          handleSceneTapAt(0, 0);
        }
        return;
      }
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      lastDragTime = performance.now();
      downX = e.clientX;
      downY = e.clientY;
      downTime = lastDragTime;
      yawVel = 0;
      pitchVel = 0;
      cancelAssist();
      canvasEl.style.cursor = 'grabbing';
      try {
        canvasEl.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointer events
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === canvasEl) {
        cancelAssist();
        const tStageLock = activeWorld.northPoleTrainPalace.getStage();
        const isTrainRidingLock =
          tStageLock === 'train_ride' ||
          tStageLock === 'movie_hall_stop' ||
          tStageLock === 'train_return_ride' ||
          tStageLock === 'park_return_stop';
        if (activeSanta.getRideStage() !== 'idle' || isTrainRidingLock) {
          userLookedDuringRide = true;
          if (isTrainRidingLock && trainWindowLookMode !== 'free') {
            trainWindowLookMode = 'free';
            callbacksRef.current.onTrainLookModeChange?.('free');
          }
        }
        yaw -= e.movementX * 0.0024;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0024, -1.32, 1.38);
        return;
      }

      if (isDragging) {
        const now = performance.now();
        const dtMove = Math.max(0.008, (now - lastDragTime) * 0.001);
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        const tStage = activeWorld.northPoleTrainPalace.getStage();
        const isTrainRiding =
          tStage === 'train_ride' ||
          tStage === 'movie_hall_stop' ||
          tStage === 'train_return_ride' ||
          tStage === 'park_return_stop';
        if (
          (activeSanta.getRideStage() !== 'idle' || isTrainRiding) &&
          (Math.abs(dx) > 1 || Math.abs(dy) > 1)
        ) {
          userLookedDuringRide = true;
          if (isTrainRiding && trainWindowLookMode !== 'free') {
            trainWindowLookMode = 'free';
            callbacksRef.current.onTrainLookModeChange?.('free');
          }
        }
        lastX = e.clientX;
        lastY = e.clientY;
        lastDragTime = now;
        const dYaw = dx * 0.0042;
        const dPitch = dy * 0.0042;
        yaw += dYaw;
        pitch = THREE.MathUtils.clamp(pitch + dPitch, -1.32, 1.38);
        yawVel = THREE.MathUtils.lerp(yawVel, THREE.MathUtils.clamp(dYaw / dtMove, -3.2, 3.2), 0.45);
        pitchVel = THREE.MathUtils.lerp(pitchVel, THREE.MathUtils.clamp(dPitch / dtMove, -2.4, 2.4), 0.45);

        if (exploringRef.current && !reducedMotion && now - lastWandEmitTime >= 38) {
          lastWandEmitTime = now;
          const rect = canvasEl.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            pointerNdc.set(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1,
            );
            raycaster.setFromCamera(pointerNdc, camera);
            _wandSpawnPos
              .copy(raycaster.ray.origin)
              .addScaledVector(raycaster.ray.direction, snowGlobeActiveRef.current ? 30 : 4.2);
            activeWorld.emitWandSparkle(_wandSpawnPos, Math.random() > 0.42);
          }
        }
        return;
      }

      // Subtle hover cursor cue when hovering interactive gifts or bells
      if (exploringRef.current && e.target === canvasEl) {
        const now = performance.now();
        if (now - lastHoverCheck > 70) {
          lastHoverCheck = now;
          const rect = canvasEl.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            pointerNdc.set(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1,
            );
            raycaster.setFromCamera(pointerNdc, camera);
            const hits = raycaster.intersectObjects(activeWorld.interactiveObjects, false);
            let hasVisibleHit = hits.some((h) => isObjectVisibleInHierarchy(h.object));
            if (!hasVisibleHit) {
              constellationRaycaster.setFromCamera(pointerNdc, camera);
              const sHits = constellationRaycaster.intersectObjects(
                activeWorld.constellationTargets,
                false,
              );
              hasVisibleHit = sHits.some((h) => isObjectVisibleInHierarchy(h.object));
            }
            canvasEl.style.cursor = hasVisibleHit ? 'pointer' : 'grab';
          }
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDragging = isDragging;
      isDragging = false;
      canvasEl.style.cursor = 'grab';
      try {
        if (canvasEl.hasPointerCapture?.(e.pointerId)) {
          canvasEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release error
      }

      if (wasDragging && document.pointerLockElement !== canvasEl) {
        const distMoved = Math.hypot(e.clientX - downX, e.clientY - downY);
        const elapsedMs = performance.now() - downTime;
        if (distMoved < 8 && elapsedMs < 450) {
          const rect = canvasEl.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            handleSceneTapAt(ndcX, ndcY);
          }
        }
      }
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const onLockChange = () => {
      callbacksRef.current.onPointerLockChange(document.pointerLockElement === canvasEl);
    };
    document.addEventListener('pointerlockchange', onLockChange);

    // Optional VR / DeviceOrientation Magic Window Gyro Look (wrap-safe shortest arc + baseline calibration)
    let gyroBaseAlpha: number | null = null;
    let gyroLastAlpha: number | null = null;
    let gyroLastBeta: number | null = null;
    const onDeviceOrientation = (ev: DeviceOrientationEvent) => {
      try {
        if (!gyroEnabledRef.current || ev.alpha == null || ev.beta == null) return;
        if (gyroBaseAlpha === null || gyroLastAlpha === null || gyroLastBeta === null) {
          gyroBaseAlpha = ev.alpha;
          gyroLastAlpha = ev.alpha;
          gyroLastBeta = ev.beta;
          targetYaw = null;
          targetPitch = null;
          return;
        }
        let dAlpha = ev.alpha - gyroLastAlpha;
        if (dAlpha > 180) dAlpha -= 360;
        if (dAlpha < -180) dAlpha += 360;
        let dBeta = ev.beta - gyroLastBeta;
        if (dBeta > 180) dBeta -= 360;
        if (dBeta < -180) dBeta += 360;
        gyroLastAlpha = ev.alpha;
        gyroLastBeta = ev.beta;

        if (Math.abs(dAlpha) > 0.04 || Math.abs(dBeta) > 0.04) {
          targetYaw = null;
          targetPitch = null;
          const tStage = activeWorld.northPoleTrainPalace.getStage();
          const isTrainRidingGyro =
            tStage === 'train_ride' ||
            tStage === 'movie_hall_stop' ||
            tStage === 'train_return_ride' ||
            tStage === 'park_return_stop';
          if (activeSanta.getRideStage() !== 'idle' || isTrainRidingGyro) {
            userLookedDuringRide = true;
            if (isTrainRidingGyro && trainWindowLookMode !== 'free') {
              trainWindowLookMode = 'free';
              callbacksRef.current.onTrainLookModeChange?.('free');
            }
          }
        }
        yaw += THREE.MathUtils.degToRad(dAlpha);
        pitch = THREE.MathUtils.clamp(
          pitch + THREE.MathUtils.degToRad(dBeta * 0.85),
          -1.28,
          1.34,
        );
      } catch {
        // Guard against unusual sensor values
      }
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);

    // Pre-allocated math helpers for zero-GC animation loop
    const clock = new THREE.Clock();
    const _forward = new THREE.Vector3();
    const _right = new THREE.Vector3();
    const _moveVec = new THREE.Vector3();
    const _wishVel = new THREE.Vector3();
    const _upAxis = new THREE.Vector3(0, 1, 0);
    const _camFwd = new THREE.Vector3();
    const _santaPos = new THREE.Vector3();
    const _toSanta = new THREE.Vector3();
    const _lanternFwd = new THREE.Vector3();
    const _teleportSparkPos = new THREE.Vector3();
    const _seatPos = new THREE.Vector3();
    const _roomWaitPos = new THREE.Vector3(0, 2.05, -49.2);
    const pickupStartPos = new THREE.Vector3();
    const _pickupBlendTarget = new THREE.Vector3();
    const _trainPos = new THREE.Vector3();
    const _sleighDeerPos = new THREE.Vector3();
    const _throwDir = new THREE.Vector3();
    const _teleEyePos = new THREE.Vector3();
    const _globeCamPos = new THREE.Vector3();
    const _globeCenter = new THREE.Vector3(0, 3.2, -11);
    const _fwdYawPitch = { yaw: 0, pitch: 0 };
    const _audioZonesBuf: ParkAudioZoneLevels = {
      fireProximity: 0,
      castleProximity: 0,
      trainProximity: 0,
      iceGlideSpeed: 0,
    };
    const rideCameraPos = new THREE.Vector3();
    const radarGiftsBuf: RadarGiftMarker[] = [];
    const radarLettersBuf: RadarLetterMarker[] = [];
    const radarDropBuf = { active: false, x: 0, z: 0 };

    let telemetryAccumulator = 0;
    let skateSparkleDist = 0;
    let autoDropTimer = 0;
    let nextAutoDropAt = 14;
    let renderFailureCount = 0;
    let prevSantaPhase = activeSanta.getPhase();
    let prevRideStage: SleighRideStage = activeSanta.getRideStage();
    let prevCinemaStage: CinemaExperienceStage = activeWorld.cinemaTheater.getStage();
    let finaleIntensity = 0;
    let pickupGlideElapsed = 0;
    let pickupStartInRoom = false;
    let userLookedDuringRide = false;
    let trainWindowLookMode: TrainWindowLookMode = 'ahead';
    let autoReturnAfterStarTimer: number | null = null;
    const _disembarkStartPos = new THREE.Vector3();
    let disembarkGlideElapsed = -1;
    const disembarkGlideDuration = 0.85;

    // Pre-allocated Mood Lighting, Sky Mood Palette & Ghost Trail / Cold Frost state (Zero-GC)
    const _hemiDefault = new THREE.Color(0x7dd3fc);
    const _hemiEnergetic = new THREE.Color(0x93c5fd);
    const _hemiCalm = new THREE.Color(0xfdba74);
    const _hemiDusk = new THREE.Color(0xfdba74);
    const _hemiAuroraSky = new THREE.Color(0x6ee7b7);
    const _hemiStorm = new THREE.Color(0xbae6fd);
    const _keyDefault = new THREE.Color(0xe0f2fe);
    const _keyEnergetic = new THREE.Color(0xfef08a);
    const _keyCalm = new THREE.Color(0xfed7aa);
    const _keyDusk = new THREE.Color(0xfde68a);
    const _keyAuroraSky = new THREE.Color(0xa7f3d0);
    const _keyStorm = new THREE.Color(0xe0f2fe);
    const _rimDefault = new THREE.Color(0xfbbf24);
    const _rimEnergetic = new THREE.Color(0x38bdf8);
    const _rimCalm = new THREE.Color(0xfb923c);
    const _rimDusk = new THREE.Color(0xfb7185);
    const _rimAuroraSky = new THREE.Color(0x34d399);
    const _rimStorm = new THREE.Color(0x7dd3fc);
    const _fogDefault = new THREE.Color(0x060b16);
    const _fogEnergetic = new THREE.Color(0x081327);
    const _fogCalm = new THREE.Color(0x100c18);
    const _bgStarry = new THREE.Color(0x060b16);
    const _bgDusk = new THREE.Color(0x1b152b);
    const _bgAurora = new THREE.Color(0x05141e);
    const _bgStorm = new THREE.Color(0x0d1a2e);
    const _targetHemi = new THREE.Color(0x7dd3fc);
    const _targetKey = new THREE.Color(0xe0f2fe);
    const _targetRim = new THREE.Color(0xfbbf24);
    const _targetFog = new THREE.Color(0x060b16);
    const _targetBg = new THREE.Color(0x060b16);
    let coldFrostLevel = 0;
    let currentAcousticZone: AcousticZoneType = 'plaza';
    let currentMoodState: MoodLightingState = 'default';
    let lookSwirlX = 0;
    let lookSwirlY = 0;
    let prevCamYaw = yaw;
    let prevCamPitch = pitch;
    const sessionGhostWaypoints: GhostWaypoint[] = [];
    let ghostSampleTimer = 0;
    let ghostLastSaveCount = 0;

    // Zero-GC Adaptive FPS Monitor state (steps DPR + particle density gently)
    let fpsFrames = 0;
    let fpsElapsed = 0;
    let emaFps = isSoftwareGl ? 30 : 60;
    let lowFpsTimer = 0;
    let highFpsTimer = 0;
    let tierCooldown = 0;
    let warmupTimer = 0;
    let adaptiveParticleScale = 1.0;

    const applyQualityTier = (tier: ResolvedQualityTier) => {
      if (tier === currentQualityTier) return;
      currentQualityTier = tier;
      renderer.setPixelRatio(resolvePixelRatioForTier(tier));
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      renderer.setSize(w, h);
      const shadowsOn = !isSoftwareGl && tier !== 'smooth';
      renderer.shadowMap.enabled = shadowsOn;
      moonKeyLight.castShadow = shadowsOn;
      activeWorld.setQualityTier(tier);
      callbacksRef.current.onQualityResolved?.(tier, Math.round(emaFps));
    };

    const resolveCollisions = (pos: THREE.Vector3) => {
      if (activeWorld.cinemaTheater.isActive()) {
        activeWorld.clampPlayerPosition(pos);
        return;
      }
      const playerRadius = 0.45;
      for (const col of activeWorld.colliders) {
        const dx = pos.x - col.x;
        const dz = pos.z - col.z;
        const minD = col.radius + playerRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD) {
          const dist = Math.max(0.001, Math.sqrt(distSq));
          const push = (minD - dist) / dist;
          pos.x += dx * push;
          pos.z += dz * push;
        }
      }
      activeWorld.clampPlayerPosition(pos);
    };

    const emitRadarNow = () => {
      if (!callbacksRef.current.onRadarUpdate) return;
      activeWorld.fillRadarData(radarGiftsBuf, radarLettersBuf, radarDropBuf);
      activeSanta.getWorldPosition(_santaPos);
      const deg = Math.round(((THREE.MathUtils.radToDeg(-yaw) % 360) + 360) % 360);
      callbacksRef.current.onRadarUpdate({
        playerX: playerPos.x,
        playerZ: playerPos.z,
        headingDeg: deg,
        gifts: radarGiftsBuf.map((g) => ({ ...g })),
        letterDrops: radarLettersBuf.map((l) => ({ ...l })),
        secretDoorUnlocked: activeWorld.isDoorUnlocked(),
        inGiftRoom: activeWorld.isPlayerInsideRoom(playerPos),
        santaDrop: { ...radarDropBuf },
        santa: {
          x: _santaPos.x,
          z: _santaPos.z,
          phase: activeSanta.getPhase(),
        },
      });
    };

    const originalWireframes = new WeakMap<THREE.Material, boolean>();
    const applyRetroWireframeMode = (enabled: boolean) => {
      scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (!mat || !('wireframe' in mat)) continue;
          if (mat.side === THREE.BackSide) continue;
          const wireMat = mat as THREE.Material & { wireframe: boolean };
          if (!originalWireframes.has(mat)) {
            originalWireframes.set(mat, Boolean(wireMat.wireframe));
          }
          wireMat.wireframe = enabled ? true : Boolean(originalWireframes.get(mat));
          wireMat.needsUpdate = true;
        }
      });
    };

    // Expose imperative triggers
    controlActionRef.current = {
      triggerSpotSanta: () => {
        sfx.unlock();
        sfx.playSleighBells();
        activeSanta.getWorldPosition(_santaPos);
        _toSanta.subVectors(_santaPos, playerPos);
        const horizDist = Math.max(0.01, Math.hypot(_toSanta.x, _toSanta.z));
        targetYaw = Math.atan2(-_toSanta.x, -_toSanta.z);
        targetPitch = THREE.MathUtils.clamp(Math.atan2(_toSanta.y, horizDist), -1.32, 1.38);
      },
      triggerWatchSantaArrival: () => {
        sfx.unlock();
        sfx.playSleighBells();
        const started = activeSanta.triggerLandingSequence();
        activeSanta.getWorldPosition(_santaPos);
        _toSanta.subVectors(_santaPos, playerPos);
        const horizDist = Math.max(0.01, Math.hypot(_toSanta.x, _toSanta.z));
        targetYaw = Math.atan2(-_toSanta.x, -_toSanta.z);
        targetPitch = THREE.MathUtils.clamp(Math.atan2(_toSanta.y, horizDist), -1.32, 1.38);
        if (started) {
          callbacksRef.current.onSantaPhaseNotice?.(
            'Santa is descending toward the Castle Courtyard Landing Pad!',
          );
        } else {
          callbacksRef.current.onSantaPhaseNotice?.(
            'Santa is waiting on the Castle Courtyard Landing Pad right now!',
          );
        }
      },
      triggerResetView: () => {
        playerPos.set(0, personaRef.current.eyeHeight, 14.5);
        targetYaw = 0;
        targetPitch = 0.14;
        emitRadarNow();
      },
      teleportTo: (spot: TeleportSpot) => {
        sfx.unlock();
        const groundY = activeWorld.groundHeightAt(spot.x, spot.z);
        playerPos.set(spot.x, groundY + currentEyeHeight, spot.z);
        resolveCollisions(playerPos);
        const dx = spot.lookX - playerPos.x;
        const dz = spot.lookZ - playerPos.z;
        const lookYaw = Math.atan2(-dx, -dz);
        yaw = lookYaw;
        pitch = 0.08;
        velX = 0;
        velZ = 0;
        yawVel = 0;
        pitchVel = 0;
        targetYaw = null;
        targetPitch = null;
        gyroBaseAlpha = null;
        _teleportSparkPos.set(
          playerPos.x - Math.sin(lookYaw) * 2.2,
          groundY + 1.35,
          playerPos.z - Math.cos(lookYaw) * 2.2,
        );
        activeWorld.triggerSparkleAt(_teleportSparkPos, 0xfbbf24);
        sfx.playSparkleTap(false);
        emitRadarNow();
      },
      triggerPointerLock: () => {
        sfx.unlock();
        if (document.pointerLockElement === canvasEl) {
          document.exitPointerLock?.();
        } else if (canvasEl.requestPointerLock) {
          Promise.resolve(canvasEl.requestPointerLock()).catch(() => {});
        }
      },
      triggerFireworks: () => {
        sfx.unlock();
        const isCastleZone = playerPos.z < -18;
        activeFireworks.launchSalvo(4, 0, isCastleZone ? -32 : 0);
        sfx.playFireworkBurst();
      },
      triggerOpenMysteryGift: () => {
        sfx.unlock();
        const firstTime = !mysteryOpenedToday;
        mysteryOpenedToday = true;
        mysteryPerkActive = true;
        markDailyMysteryOpened();
        activeWorld.openMysteryGiftVisual();
        sfx.playMysteryUnlock();
        activeFireworks.launchSalvo(3, 0, 0);
        callbacksRef.current.onMysteryGiftOpened?.(firstTime);
      },
      triggerThrowSnowball: () => {
        sfx.unlock();
        camera.getWorldDirection(_throwDir);
        activeWorld.throwSnowball(camera.position, _throwDir);
        sfx.playSnowballThrow();
      },
      triggerFeedReindeer: () => {
        sfx.unlock();
        const nearPen = Math.hypot(playerPos.x - 12.5, playerPos.z - 11.5) <= 6.2;
        let nearSleighDeer = false;
        if (activeSanta.getPhase() === 'landed' && activeSanta.getRideStage() === 'idle') {
          activeSanta.getLeadReindeerWorldPos(_sleighDeerPos);
          nearSleighDeer =
            Math.hypot(playerPos.x - _sleighDeerPos.x, playerPos.z - _sleighDeerPos.z) <= 6.2;
        }
        if (nearSleighDeer) {
          const burstPos = activeSanta.triggerReindeerHop();
          activeWorld.triggerSparkleAt(burstPos, 0xfbbf24);
          treatsFedCount += 1;
          sfx.playReindeerTreat();
          callbacksRef.current.onReindeerFed?.(treatsFedCount);
        } else if (nearPen) {
          const burstPos = activeWorld.triggerCompanionReindeerFeed();
          activeWorld.triggerSparkleAt(burstPos, 0xfbbf24);
          treatsFedCount += 1;
          sfx.playReindeerTreat();
          callbacksRef.current.onReindeerFed?.(treatsFedCount);
        }
      },
      triggerToggleTelescope: () => {
        sfx.unlock();
        if (activeSanta.getRideStage() !== 'idle' || snowGlobeActiveRef.current) return;
        telescopeActive = !telescopeActive;
        sfx.playTelescopeClick(telescopeActive);
        if (telescopeActive) {
          activeSanta.getWorldPosition(_santaPos);
          activeWorld.getTelescopeEyepiecePos(_teleEyePos);
          _toSanta.subVectors(_santaPos, _teleEyePos);
          const horiz = Math.max(0.01, Math.hypot(_toSanta.x, _toSanta.z));
          targetYaw = Math.atan2(-_toSanta.x, -_toSanta.z);
          targetPitch = THREE.MathUtils.clamp(Math.atan2(_toSanta.y, horiz), -0.6, 1.25);
        } else {
          targetYaw = null;
          targetPitch = null;
        }
        callbacksRef.current.onTelescopeChange?.(telescopeActive);
      },
      triggerSnowSwirl: () => {
        sfx.unlock();
        activeWorld.triggerSnowSwirl();
        sfx.playSparkleTap(true);
      },
      setSnowGlobeMode: (active: boolean) => {
        if (active && telescopeActive) {
          telescopeActive = false;
          callbacksRef.current.onTelescopeChange?.(false);
        }
        activeWorld.setSnowGlobeActive(active && activeSanta.getRideStage() === 'idle');
      },
      triggerContextInteract: () => {
        sfx.unlock();
        if (activeWorld.cinemaTheater.isActive()) {
          const cStage = activeWorld.cinemaTheater.getStage();
          if (cStage === 'outside_gate' && activeWorld.cinemaTheater.isPlayerNearGate(playerPos)) {
            controlActionRef.current?.triggerVerifyTicketGate();
          } else if (
            cStage === 'foyer_open' &&
            activeWorld.cinemaTheater.isPlayerNearAssignedSeat(playerPos)
          ) {
            controlActionRef.current?.triggerSitAssignedSeat();
          }
          return;
        }
        const tStageNow = activeWorld.northPoleTrainPalace.getStage();
        if (tStageNow === 'movie_hall_stop') {
          controlActionRef.current?.triggerDisembarkMovieHall();
          return;
        }
        if (tStageNow === 'park_return_stop') {
          controlActionRef.current?.triggerDisembarkPark();
          return;
        }
        if (tStageNow === 'movie_hall_docked') {
          if (activeWorld.northPoleTrainPalace.isPlayerNearReturnTrain(playerPos)) {
            controlActionRef.current?.triggerBoardReturnTrain();
            return;
          }
        }
        if (
          tStageNow === 'train_waiting' ||
          tStageNow === 'train_arriving' ||
          tStageNow === 'park_docked'
        ) {
          if (activeWorld.northPoleTrainPalace.isPlayerNearTrainBoard(playerPos)) {
            controlActionRef.current?.triggerBoardTrain();
            return;
          }
        }
        if (activeSanta.getRideStage() !== 'idle') return;
        if (
          activeWorld.isSkyStarCollected() &&
          !activeWorld.isTreeStarPlaced() &&
          !activeWorld.isTreeStarLevitating() &&
          Math.hypot(playerPos.x, playerPos.z) <= 22
        ) {
          controlActionRef.current?.triggerPlaceTreeStar();
          return;
        }
        if (snowGlobeActiveRef.current) {
          activeWorld.triggerSnowSwirl();
          sfx.playSparkleTap(true);
          return;
        }
        if (telescopeActive) {
          controlActionRef.current?.triggerToggleTelescope();
          return;
        }
        const nearGiant = activeWorld.isPlayerNearGiantGift(playerPos);
        if (nearGiant) {
          if (!activeWorld.isGiantGiftOpened()) {
            controlActionRef.current?.triggerOpenGiantGift();
          } else {
            controlActionRef.current?.triggerStartSleighRide();
          }
          return;
        }
        const inside = activeWorld.isPlayerInsideRoom(playerPos);
        if (!inside && activeWorld.isPlayerNearDoor(playerPos)) {
          if (activeWorld.isDoorOpen()) {
            controlActionRef.current?.triggerEnterRoom();
          } else {
            controlActionRef.current?.triggerOpenDoor();
          }
          return;
        }
        if (inside) {
          controlActionRef.current?.triggerExitRoom();
          return;
        }
        if (sleighPortalUnlockedRef.current && activeWorld.isPlayerNearSleighPortal(playerPos)) {
          controlActionRef.current?.triggerStartSleighRide();
          return;
        }
        if (activeWorld.isPlayerNearCocoaStall(playerPos)) {
          activeWorld.triggerCocoaWarmth();
          sfx.playCocoaSipWarmth();
          callbacksRef.current.onCocoaWarmth?.();
          return;
        }
        if (activeWorld.isPlayerNearClockTower(playerPos)) {
          const res = activeWorld.triggerClockCelebration();
          sfx.playClockTowerChimes();
          activeFireworks.launchSalvo(3, 7.6, -10.8);
          if (res.triggered) {
            callbacksRef.current.onClockCelebrated?.();
          }
          return;
        }
        if (activeWorld.isPlayerNearPostOffice(playerPos)) {
          sfx.playSparkleTap(false);
          callbacksRef.current.onPostOfficeSelected?.();
          return;
        }
        if (activeWorld.isPlayerNearTelescope(playerPos)) {
          controlActionRef.current?.triggerToggleTelescope();
          return;
        }
        if (activeWorld.isPlayerNearMysteryGift(playerPos) && !mysteryOpenedToday) {
          controlActionRef.current?.triggerOpenMysteryGift();
          return;
        }
        if (activeWorld.isPlayerNearSnowballGame(playerPos)) {
          controlActionRef.current?.triggerThrowSnowball();
          return;
        }
        if (activeWorld.isPlayerNearWishWall(playerPos)) {
          sfx.playSparkleTap(true);
          callbacksRef.current.onWishWallSelected?.();
          return;
        }
        if (activeWorld.isPlayerNearWorkshopTerminal(playerPos)) {
          sfx.playSparkleTap(false);
          callbacksRef.current.onWorkshopTerminalSelected?.();
          return;
        }
        if (activeWorld.isPlayerNearSecretClue(playerPos)) {
          activeWorld.getSecretClueWorldPos(_tapPoint);
          activeWorld.triggerSparkleAt(_tapPoint, 0xfbbf24);
          sfx.playBellChime(1.18);
          callbacksRef.current.onSecretClueSelected?.(activeWorld.getSecretWordClue());
          return;
        }
        if (activeWorld.isPlayerNearTimeCapsule(playerPos)) {
          activeWorld.getTimeCapsuleWorldPos(_tapPoint);
          activeWorld.triggerSparkleAt(_tapPoint, 0x7dd3fc);
          sfx.playSparkleTap(false);
          callbacksRef.current.onTimeCapsuleSelected?.();
          return;
        }
        if (activeWorld.isPlayerNearLuckyChest(playerPos)) {
          const remaining = loadLuckyChestRemainingMs();
          if (remaining <= 0) {
            const chestPos = activeWorld.triggerLuckyChestOpenVisual();
            sfx.playLuckyChestOpen();
            activeFireworks.launchSalvo(2, chestPos.x, chestPos.z);
            callbacksRef.current.onLuckyChestOpened?.(3);
          } else {
            activeWorld.getLuckyChestWorldPos(_tapPoint);
            activeWorld.triggerSparkleAt(_tapPoint, 0xfbbf24);
            sfx.playSparkleTap(false);
            callbacksRef.current.onLuckyChestCooldownNotice?.(Math.ceil(remaining / 1000));
          }
          return;
        }
        if (
          activeWorld.cinemaTheater.isActive() &&
          activeWorld.cinemaTheater.isPlayerNearTicketKiosk(playerPos)
        ) {
          _tapPoint.set(playerPos.x, 1.4, playerPos.z - 1.2);
          activeWorld.triggerSparkleAt(_tapPoint, 0xfbbf24);
          sfx.playSparkleTap(true);
          callbacksRef.current.onCinemaBoothSelected?.();
          return;
        }
        if (activeWorld.isPlayerNearFireplace(playerPos)) {
          _tapPoint.set(-8.3, 0.9, -35.8);
          activeWorld.triggerSparkleAt(_tapPoint, 0xfb923c);
          sfx.playCocoaSipWarmth();
          return;
        }
        const nearPen = Math.hypot(playerPos.x - 12.5, playerPos.z - 11.5) <= 6.2;
        let nearSleighDeer = false;
        if (activeSanta.getPhase() === 'landed') {
          activeSanta.getLeadReindeerWorldPos(_sleighDeerPos);
          nearSleighDeer =
            Math.hypot(playerPos.x - _sleighDeerPos.x, playerPos.z - _sleighDeerPos.z) <= 6.2;
        }
        if (nearPen || nearSleighDeer) {
          controlActionRef.current?.triggerFeedReindeer();
          return;
        }
        const nearGift = activeWorld.findNearestUncollectedGift(playerPos, 4.4);
        if (nearGift) {
          const collectedPos = activeWorld.collectGift(nearGift.id);
          if (collectedPos) {
            const nextCount = collectedGiftIdsRef.current.includes(nearGift.id)
              ? collectedGiftIdsRef.current.length
              : collectedGiftIdsRef.current.length + 1;
            const isComplete = nextCount >= 5;
            sfx.playGiftFound(nextCount, isComplete);
            if (isComplete) {
              activeWorld.startTreeCelebration();
              activeFireworks.launchSalvo(5, 0, playerPos.z < -18 ? -32 : 0);
              sfx.playFireworkBurst();
            }
            callbacksRef.current.onGiftCollected(nearGift.id, nearGift.label);
            emitRadarNow();
          }
          return;
        }
        if (activeWorld.isNearTreeBell(playerPos, 7.4)) {
          const rung = activeWorld.ringNearestBell(playerPos);
          if (rung) {
            sfx.playBellChime(0.84 + (rung.bellIndex % 6) * 0.11);
            callbacksRef.current.onBellChimed(rung.bellIndex, 'Centerpiece Tree bell chimed!');
          }
          return;
        }
        camera.getWorldDirection(_camFwd);
        _tapPoint.copy(camera.position).addScaledVector(_camFwd, 4.5);
        if (_tapPoint.y < 0.8) _tapPoint.y = 0.8;
        activeWorld.triggerSparkleAt(_tapPoint, 0xfbbf24);
        sfx.playSparkleTap(true);
      },
      setWishes: (nextWishes: ParkWish[]) => {
        activeWorld.updateWishes(nextWishes);
      },
      triggerResetHunt: () => {
        activeWorld.resetGiftHunt();
        emitRadarNow();
      },
      triggerWishLantern: () => {
        sfx.unlock();
        _lanternFwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
        activeWorld.releaseWishLantern(playerPos, _lanternFwd);
        sfx.playSparkleTap(true);
      },
      triggerSantaDrop: () => {
        sfx.unlock();
        activeSanta.getWorldPosition(_santaPos);
        // Drop next shuffled SANTA letter gift if any remain in the queue; otherwise drop bonus cheer gift
        if (activeWorld.hasPendingLetterDrops()) {
          const letter = activeWorld.triggerNextLetterFromSanta(_santaPos);
          if (letter) {
            sfx.playSleighBells();
            emitRadarNow();
            callbacksRef.current.onSantaDropLaunched?.(
              `Santa dropped letter "${letter}" by parachute! Find all letters for S-A-N-T-A!`,
            );
            return;
          }
        }
        const started = activeWorld.triggerSantaDrop(_santaPos, playerPos);
        if (started) {
          sfx.playSleighBells();
          emitRadarNow();
          callbacksRef.current.onSantaDropLaunched?.(
            'Santa dropped a glowing parachute gift from the sky!',
          );
        } else {
          callbacksRef.current.onSantaDropLaunched?.(
            'A parachute gift from Santa is already waiting in the park!',
          );
        }
      },
      triggerOpenDoor: () => {
        sfx.unlock();
        if (activeWorld.isDoorOpen()) {
          controlActionRef.current?.triggerEnterRoom();
          return;
        }
        if (activeWorld.openSecretDoor()) {
          sfx.playSecretDoorOpen();
          callbacksRef.current.onSecretDoorOpened();
          emitRadarNow();
        } else {
          callbacksRef.current.onSecretDoorLockedNotice();
        }
      },
      triggerEnterRoom: () => {
        sfx.unlock();
        if (!activeWorld.isDoorUnlocked()) {
          callbacksRef.current.onSecretDoorLockedNotice();
          return;
        }
        if (!activeWorld.isDoorOpen()) {
          activeWorld.openSecretDoor();
          sfx.playSecretDoorOpen();
        }
        const entry = activeWorld.getRoomEntryTarget();
        playerPos.set(entry.x, currentEyeHeight, entry.z);
        yaw = Math.atan2(-(entry.lookX - entry.x), -(entry.lookZ - entry.z));
        pitch = 0.08;
        targetYaw = null;
        targetPitch = null;
        gyroBaseAlpha = null;
        emitRadarNow();
      },
      triggerExitRoom: () => {
        sfx.unlock();
        const exit = activeWorld.getCourtyardExitTarget();
        playerPos.set(exit.x, currentEyeHeight, exit.z);
        yaw = Math.atan2(-(exit.lookX - exit.x), -(exit.lookZ - exit.z));
        pitch = 0.06;
        targetYaw = null;
        targetPitch = null;
        gyroBaseAlpha = null;
        emitRadarNow();
      },
      triggerOpenGiantGift: () => {
        sfx.unlock();
        if (activeWorld.openGiantGift()) {
          sfx.playRoofSlideOpen();
          sfx.playGrandRevealFanfare();
          activeFireworks.launchSalvo(6);
          sfx.playFireworkBurst();
          callbacksRef.current.onGiantGiftOpened();
        } else if (activeWorld.isGiantGiftOpened() && activeSanta.getRideStage() === 'idle') {
          _tapPoint.set(0, 2.4, -56.0);
          activeWorld.triggerSparkleAt(_tapPoint, 0xfbbf24);
          sfx.playSparkleTap(true);
          callbacksRef.current.onGiantGiftOpened();
        }
      },
      triggerLetterHint: () => {
        const hint = activeWorld.getNearestLetterHint(playerPos);
        if (hint) {
          const dx = hint.x - playerPos.x;
          const dz = hint.z - playerPos.z;
          const cardDir =
            Math.abs(dz) > Math.abs(dx) * 1.4
              ? dz < 0
                ? 'North toward the Castle'
                : 'South Plaza'
              : dx > 0
                ? 'East'
                : 'West';
          targetYaw = Math.atan2(-dx, -dz);
          targetPitch = 0.04;
          callbacksRef.current.onLetterHint(
            `Letter "${hint.letter}" gift is ${Math.round(hint.dist)}m ${cardDir}!`,
          );
          return;
        }
        if (!activeWorld.isDoorUnlocked()) {
          callbacksRef.current.onLetterHint(
            'Santa is parachuting the next letter gift now — watch the sky & Park Map!',
          );
          return;
        }
        const door = activeWorld.getDoorWorldPos();
        if (!activeWorld.isPlayerInsideRoom(playerPos)) {
          targetYaw = Math.atan2(-(door.x - playerPos.x), -(door.z - playerPos.z));
          targetPitch = 0.08;
          callbacksRef.current.onLetterHint(
            'SANTA spelled! Head to the Secret Castle Door at the back of the Castle Courtyard!',
          );
        } else if (!activeWorld.isGiantGiftOpened()) {
          callbacksRef.current.onLetterHint(
            'Walk up to the Giant Centerpiece Gift Box and tap it to open!',
          );
        }
      },
      triggerResetCastlePuzzle: () => {
        if (activeWorld.isPlayerInsideRoom(playerPos)) {
          const exit = activeWorld.getCourtyardExitTarget();
          playerPos.set(exit.x, currentEyeHeight, exit.z);
          yaw = Math.atan2(-(exit.lookX - exit.x), -(exit.lookZ - exit.z));
        }
        activeWorld.resetCastlePuzzle();
        activeWorld.resetSkyStar();
        activeWorld.resetTreeStar();
        emitRadarNow();
      },
      triggerStartSleighRide: () => {
        sfx.unlock();
        if (activeSanta.getRideStage() !== 'idle') return;
        if (autoReturnAfterStarTimer !== null) {
          window.clearTimeout(autoReturnAfterStarTimer);
          autoReturnAfterStarTimer = null;
        }
        if (telescopeActive) {
          telescopeActive = false;
          callbacksRef.current.onTelescopeChange?.(false);
        }
        pickupStartInRoom = playerPos.z < -45.5;
        if (!activeWorld.isDoorOpen()) {
          activeWorld.openSecretDoor();
        }
        if (!activeWorld.isRoofOpen()) {
          activeWorld.openGiantGift();
          sfx.playRoofSlideOpen();
        }
        pickupStartPos.copy(camera.position);
        rideCameraPos.copy(camera.position);
        pickupGlideElapsed = 0;
        userLookedDuringRide = false;
        activeSanta.startFinalePickup();
        sfx.playSleighBells();
        if (pickupStartInRoom) {
          targetYaw = 0;
          targetPitch = 0.56;
        } else {
          activeSanta.getWorldPosition(_santaPos);
          _toSanta.subVectors(_santaPos, camera.position);
          const horiz = Math.max(0.01, Math.hypot(_toSanta.x, _toSanta.z));
          targetYaw = Math.atan2(-_toSanta.x, -_toSanta.z);
          targetPitch = THREE.MathUtils.clamp(Math.atan2(_toSanta.y, horiz), -0.45, 0.85);
        }
        gyroBaseAlpha = null;
        prevRideStage = activeSanta.getRideStage();
        callbacksRef.current.onSleighRideStageChange?.(prevRideStage);
      },
      triggerAscendUpper: () => {
        sfx.unlock();
        if (activeSanta.ascendToUpperGreeting()) {
          userLookedDuringRide = false;
          sfx.playSleighBells();
          targetYaw = 0;
          targetPitch = 0.22;
          prevRideStage = activeSanta.getRideStage();
          callbacksRef.current.onSleighRideStageChange?.(prevRideStage);
        }
      },
      triggerAscendStarSummit: () => {
        sfx.unlock();
        if (activeSanta.ascendToStarSummit()) {
          userLookedDuringRide = false;
          sfx.playSleighBells();
          targetYaw = 0;
          targetPitch = 0.2;
          prevRideStage = activeSanta.getRideStage();
          callbacksRef.current.onSleighRideStageChange?.(prevRideStage);
        }
      },
      triggerCollectSkyStar: () => {
        sfx.unlock();
        const collectedPos = activeWorld.collectSkyStar();
        if (!collectedPos) return;
        sfx.playSkyStarCollect();
        activeFireworks.launchSalvo(4, collectedPos.x, collectedPos.z);
        callbacksRef.current.onSkyStarCollected?.();
        if (autoReturnAfterStarTimer !== null) {
          window.clearTimeout(autoReturnAfterStarTimer);
        }
        autoReturnAfterStarTimer = window.setTimeout(() => {
          autoReturnAfterStarTimer = null;
          controlActionRef.current?.triggerReturnFromAurora();
        }, 950);
      },
      triggerPlaceTreeStar: () => {
        sfx.unlock();
        if (activeSanta.getRideStage() !== 'idle') return;
        if (activeWorld.triggerPlaceStarOnTree(playerPos)) {
          sfx.playStarLevitateAscent();
          targetYaw = Math.atan2(playerPos.x, playerPos.z);
          targetPitch = 0.34;
          gyroBaseAlpha = null;
        }
      },
      triggerReturnFromAurora: () => {
        sfx.unlock();
        if (autoReturnAfterStarTimer !== null) {
          window.clearTimeout(autoReturnAfterStarTimer);
          autoReturnAfterStarTimer = null;
        }
        if (activeSanta.triggerReturnToPark()) {
          userLookedDuringRide = false;
          sfx.playSleighBells();
          activeSanta.getForwardYawPitch(_fwdYawPitch);
          targetYaw = _fwdYawPitch.yaw;
          targetPitch = -0.18;
          prevRideStage = activeSanta.getRideStage();
          callbacksRef.current.onSleighRideStageChange?.(prevRideStage);
        }
      },
      triggerSleighSwoop: () => {
        sfx.unlock();
        if (activeSanta.getRideStage() === 'idle') return;
        activeSanta.triggerMagicSwoop();
        sfx.playSleighMagicSwoop();
        activeSanta.getWorldPosition(_santaPos);
        _santaPos.y += 1.6;
        activeWorld.triggerSparkleAt(_santaPos, 0xfde047);
      },
      setLetterCollectedSlots: (slots: boolean[]) => {
        activeWorld.setLetterCollectedSlots(slots);
      },
      setGreeting: (g: ParkGreeting | null) => {
        activeWorld.setGreeting(g);
        if (
          g &&
          (g.sender.trim().length > 0 || Boolean(g.wish && g.wish.trim().length > 0))
        ) {
          activeWorld.setVipInviteWish({
            sender: g.sender.trim() || 'A Friend',
            wish:
              g.wish?.trim() ||
              g.note?.trim() ||
              'Wishing you a joyful Christmas & bright 2027!',
            accent: g.accent || '#fbbf24',
          });
        } else {
          activeWorld.setVipInviteWish(null);
        }
      },
      setVisitorName: (name: string) => {
        activeWorld.setVisitorName(name);
      },
      triggerCapturePostcard: (selfie = false) => {
        try {
          // Render synchronously right before reading canvas so the buffer is populated
          renderer.render(scene, camera);
          const srcW = renderer.domElement.width || 1280;
          const srcH = renderer.domElement.height || 720;
          const maxW = 1440;
          const scale = srcW > maxW ? maxW / srcW : 1;
          const photoW = Math.round(srcW * scale);
          const photoH = Math.round(srcH * scale);

          // Polaroid Studio outer dark-glass frame dimensions
          const padSide = Math.max(22, Math.round(photoW * 0.022));
          const padTop = padSide;
          const footerH = Math.max(118, Math.round(photoH * 0.16));
          const cardW = photoW + padSide * 2;
          const cardH = padTop + photoH + footerH;

          const offscreen = document.createElement('canvas');
          offscreen.width = cardW;
          offscreen.height = cardH;
          const ctx = offscreen.getContext('2d');
          if (ctx) {
            // Outer Midnight Polaroid Studio Card
            const cardBg = ctx.createLinearGradient(0, 0, cardW, cardH);
            cardBg.addColorStop(0, '#091122');
            cardBg.addColorStop(0.55, '#0c162b');
            cardBg.addColorStop(1, '#070c18');
            ctx.fillStyle = cardBg;
            ctx.fillRect(0, 0, cardW, cardH);

            // Subtle gold/cyan specular frame border
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
            ctx.lineWidth = 2;
            ctx.strokeRect(5, 5, cardW - 10, cardH - 10);

            // Inner 3D Photo Region
            ctx.save();
            drawRoundedRectPath(ctx, padSide, padTop, photoW, photoH, 14);
            ctx.clip();
            ctx.drawImage(renderer.domElement, padSide, padTop, photoW, photoH);

            if (selfie) {
              // Character Selfie Frame inside photo area
              const unit = Math.min(photoW, photoH) * 0.42;
              const cx = padSide + photoW - unit * 0.62;
              const cy = padTop + photoH - unit * 0.44;
              const hatCol = personaRef.current.hatScarfColor;
              const lanternCol = personaRef.current.lanternColor;

              const glow = ctx.createRadialGradient(
                cx - unit * 0.25,
                cy - unit * 0.1,
                unit * 0.05,
                cx,
                cy,
                unit * 0.9,
              );
              glow.addColorStop(0, `${lanternCol}55`);
              glow.addColorStop(1, 'rgba(6, 11, 22, 0)');
              ctx.fillStyle = glow;
              ctx.fillRect(cx - unit, cy - unit, unit * 2, unit * 2);

              ctx.save();
              ctx.translate(cx, cy);

              ctx.fillStyle = '#1e3a5f';
              ctx.beginPath();
              ctx.ellipse(0, unit * 0.36, unit * 0.42, unit * 0.34, 0, Math.PI, 0);
              ctx.lineTo(unit * 0.42, unit * 0.62);
              ctx.lineTo(-unit * 0.42, unit * 0.62);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = hatCol;
              drawRoundedRectPath(ctx, -unit * 0.22, unit * 0.12, unit * 0.44, unit * 0.14, unit * 0.07);
              ctx.fill();
              drawRoundedRectPath(ctx, unit * 0.04, unit * 0.2, unit * 0.12, unit * 0.28, unit * 0.05);
              ctx.fill();

              ctx.fillStyle = '#f8d5b8';
              ctx.beginPath();
              ctx.arc(0, -unit * 0.04, unit * 0.21, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = 'rgba(255, 90, 95, 0.32)';
              ctx.beginPath();
              ctx.arc(-unit * 0.1, unit * 0.01, unit * 0.04, 0, Math.PI * 2);
              ctx.arc(unit * 0.1, unit * 0.01, unit * 0.04, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#0f172a';
              ctx.beginPath();
              ctx.arc(-unit * 0.07, -unit * 0.05, unit * 0.02, 0, Math.PI * 2);
              ctx.arc(unit * 0.07, -unit * 0.05, unit * 0.02, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = '#9a3412';
              ctx.lineWidth = Math.max(2, unit * 0.018);
              ctx.beginPath();
              ctx.arc(0, 0, unit * 0.065, 0.2, Math.PI - 0.2);
              ctx.stroke();

              ctx.fillStyle = hatCol;
              ctx.beginPath();
              ctx.arc(0, -unit * 0.1, unit * 0.22, Math.PI, 0);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#f8fafc';
              drawRoundedRectPath(ctx, -unit * 0.23, -unit * 0.15, unit * 0.46, unit * 0.075, unit * 0.035);
              ctx.fill();
              ctx.beginPath();
              ctx.arc(0, -unit * 0.34, unit * 0.06, 0, Math.PI * 2);
              ctx.fill();

              const lx = -unit * 0.33;
              const ly = unit * 0.16;
              ctx.fillStyle = lanternCol;
              ctx.beginPath();
              ctx.arc(lx, ly, unit * 0.06, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = Math.max(2, unit * 0.015);
              ctx.strokeRect(lx - unit * 0.055, ly - unit * 0.075, unit * 0.11, unit * 0.15);

              ctx.restore();
            }

            // Inner border highlight on photo
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.lineWidth = 2;
            ctx.strokeRect(padSide + 1, padTop + 1, photoW - 2, photoH - 2);
            ctx.restore();

            // Polaroid Studio Lower Caption Panel
            const footerTop = padTop + photoH;
            const displayVisitor = visitorNameRef.current.trim() || personaRef.current.displayName;
            const qrTargetUrl =
              shareUrlRef.current ||
              (typeof window !== 'undefined' ? window.location.href : 'https://christmaspark.vr');

            // QR Code box on bottom-right
            const qrBoxSize = Math.min(footerH - 22, 92);
            const qrX = cardW - padSide - qrBoxSize;
            const qrY = footerTop + Math.round((footerH - qrBoxSize) * 0.5);
            try {
              const qrMatrix = generateQrMatrix(qrTargetUrl);
              const qDim = qrMatrix.length;
              const quiet = 2;
              const cell = qrBoxSize / (qDim + quiet * 2);
              ctx.fillStyle = '#ffffff';
              drawRoundedRectPath(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 8);
              ctx.fill();
              ctx.fillStyle = '#050814';
              for (let r = 0; r < qDim; r++) {
                const row = qrMatrix[r];
                for (let c = 0; c < qDim; c++) {
                  if (row[c]) {
                    ctx.fillRect(
                      qrX + (c + quiet) * cell,
                      qrY + (r + quiet) * cell,
                      Math.ceil(cell),
                      Math.ceil(cell),
                    );
                  }
                }
              }
            } catch {
              // Skip QR render only if payload exceeds QR bounds
            }

            // Golden 2027 Wax / Foil Seal beside QR code
            const stampR = Math.round(qrBoxSize * 0.41);
            const stampCx = qrX - stampR - 20;
            const stampCy = footerTop + footerH * 0.5;
            ctx.save();
            ctx.translate(stampCx, stampCy);
            ctx.beginPath();
            ctx.arc(0, 0, stampR, 0, Math.PI * 2);
            const stampGrad = ctx.createRadialGradient(-stampR * 0.3, -stampR * 0.3, 2, 0, 0, stampR);
            stampGrad.addColorStop(0, '#fef08a');
            stampGrad.addColorStop(0.55, '#f59e0b');
            stampGrad.addColorStop(1, '#b45309');
            ctx.fillStyle = stampGrad;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, 0, stampR * 0.82, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#050814';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = `700 ${Math.max(10, Math.round(stampR * 0.36))}px "JetBrains Mono", monospace`;
            ctx.fillText('2027', 0, -stampR * 0.13);
            ctx.font = `700 ${Math.max(7, Math.round(stampR * 0.21))}px "Plus Jakarta Sans", sans-serif`;
            ctx.fillText('NORTH POLE', 0, stampR * 0.27);
            ctx.restore();

            // Left Polaroid Title, Greeting & Stats
            const titleSize = Math.max(18, Math.round(footerH * 0.22));
            const subSize = Math.max(12, Math.round(footerH * 0.13));
            const leftX = padSide + 4;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#f8fafc';
            ctx.font = `700 ${titleSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
            ctx.fillText(
              selfie
                ? `Winter Selfie · ${displayVisitor}`
                : `${creatorGreetingRef.current.christmasTitle} · ${displayVisitor}`,
              leftX,
              footerTop + footerH * 0.34,
            );

            const candyCount = activeWorld.getCandyCanesCollectedCount();
            const niceBadge = niceCertified ? ' · NICE CERTIFIED' : '';
            const skyLabel = activeWorld.getResolvedSkyMood().toUpperCase();
            ctx.fillStyle = '#fbbf24';
            ctx.font = `600 ${subSize}px "JetBrains Mono", monospace`;
            ctx.fillText(
              `${personaRef.current.displayName} · Gifts ${collectedGiftIdsRef.current.length}/5 · Canes ${candyCount}/7 · ${skyLabel}${niceBadge}`,
              leftX,
              footerTop + footerH * 0.65,
            );

            // Hat/Scarf accent pill + scan label
            ctx.fillStyle = '#7dd3fc';
            ctx.font = `500 ${Math.max(10, Math.round(subSize * 0.88))}px "Plus Jakarta Sans", sans-serif`;
            ctx.fillText(
              `${creatorGreetingRef.current.studioName} · Scan QR to visit Christmas Park VR 2027`,
              leftX + 18,
              footerTop + footerH * 0.85,
            );

            ctx.beginPath();
            ctx.arc(leftX + 6, footerTop + footerH * 0.85, 5, 0, Math.PI * 2);
            ctx.fillStyle = personaRef.current.hatScarfColor;
            ctx.fill();

            callbacksRef.current.onPostcardCaptured(offscreen.toDataURL('image/png'), selfie);
            return;
          }
          callbacksRef.current.onPostcardCaptured(renderer.domElement.toDataURL('image/png'), selfie);
        } catch {
          callbacksRef.current.onPostcardCaptured('', selfie);
        }
      },
      setSkyAmbience: (mode: SkyAmbience) => {
        activeWorld.setSkyAmbience(mode);
      },
      setAmbiencePreset: (preset: ParkAmbiencePreset) => {
        activeWorld.setAmbiencePreset(preset);
        targetExposure = preset === 'festive' ? 1.18 : preset === 'quiet' ? 1.02 : 1.14;
      },
      setWeatherMode: (mode: ParkWeatherMode) => {
        activeWorld.setWeatherMode(mode);
      },
      setQualityMode: (mode: GraphicsQualityMode) => {
        activeQualityMode = mode;
        lowFpsTimer = 0;
        highFpsTimer = 0;
        if (mode !== 'auto') {
          adaptiveParticleScale = 1.0;
          activeWorld.setParticleDensityScale(1.0);
          applyQualityTier(mode);
        } else {
          callbacksRef.current.onQualityResolved?.(currentQualityTier, Math.round(emaFps));
        }
      },
      setSfxEnabled: (enabled: boolean) => {
        sfx.setEnabled(enabled);
      },
      setSfxVolume: (vol01: number) => {
        sfx.setVolume(vol01);
      },
      setRetroWireframe: (active: boolean) => {
        applyRetroWireframeMode(active);
      },
      setPaused: (paused: boolean) => {
        if (paused) {
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
          if (document.pointerLockElement === canvasEl) {
            document.exitPointerLock?.();
          }
          return;
        }
        clock.getDelta();
        if (!disposed) {
          if (isSoftwareGl) {
            try {
              renderer.render(scene, camera);
            } catch {
              // Ignore transient frame failure
            }
            afterDraw(tick);
          } else {
            cancelAnimationFrame(frameId);
            frameId = requestAnimationFrame(tick);
          }
        }
      },
      updateLanternColor: (hex: number) => {
        lanternCoreMat.color.setHex(hex);
        povLight.color.setHex(hex);
      },
      updateScarfColor: (hex: number) => {
        activeSanta.setScarfAccent(hex);
      },
      setSnowIntensity: (mult: number) => {
        activeWorld.setSnowIntensityMultiplier(mult);
      },
      setFestiveLightingBoost: (boost: boolean) => {
        activeWorld.setFestiveLightingBoost(boost);
      },
      setCreatorGreeting: (cfg: CreatorGreetingConfig) => {
        activeWorld.setCreatorGreeting(cfg);
      },
      setVrGiftSecretWord: (word: string) => {
        activeWorld.setSecretWordClue(word);
      },
      jumpToAdminTarget: (target: AdminSceneJumpTarget) => {
        sfx.unlock();
        if (telescopeActive) {
          telescopeActive = false;
          callbacksRef.current.onTelescopeChange?.(false);
        }
        if (target !== 'north-pole-train-palace') {
          activeWorld.northPoleTrainPalace.resetToInactive();
          callbacksRef.current.onTrainPalaceStageChange?.('inactive');
        }
        if (target !== 'movie-theater' && activeWorld.cinemaTheater.isActive()) {
          activeWorld.cinemaTheater.resetToInactive();
          prevCinemaStage = 'inactive';
          callbacksRef.current.onCinemaStageChange?.('inactive');
        }
        disembarkGlideElapsed = -1;
        if (target === 'park-start') {
          activeSanta.jumpToRideStage('idle');
          prevRideStage = 'idle';
          finaleIntensity = 0;
          callbacksRef.current.onSleighRideStageChange?.('idle');
          const gy = activeWorld.groundHeightAt(0, 14.5);
          playerPos.set(0, gy + currentEyeHeight, 14.5);
          yaw = 0;
          pitch = 0.14;
          targetYaw = null;
          targetPitch = null;
          emitRadarNow();
        } else if (target === 'cinema-booth') {
          controlActionRef.current?.triggerEnterCinemaTheater();
        } else if (target === 'grand-castle') {
          activeSanta.jumpToRideStage('idle');
          prevRideStage = 'idle';
          finaleIntensity = 0;
          callbacksRef.current.onSleighRideStageChange?.('idle');
          const gy = activeWorld.groundHeightAt(0, -24.2);
          playerPos.set(0, gy + currentEyeHeight, -24.2);
          yaw = 0;
          pitch = 0.08;
          targetYaw = null;
          targetPitch = null;
          emitRadarNow();
        } else if (target === 'secret-gift-room') {
          activeSanta.jumpToRideStage('idle');
          prevRideStage = 'idle';
          finaleIntensity = 0;
          callbacksRef.current.onSleighRideStageChange?.('idle');
          activeWorld.setLetterCollectedSlots([true, true, true, true, true]);
          if (!activeWorld.isDoorOpen()) {
            activeWorld.openSecretDoor();
          }
          const entry = activeWorld.getRoomEntryTarget();
          playerPos.set(entry.x, currentEyeHeight, entry.z);
          yaw = Math.atan2(-(entry.lookX - entry.x), -(entry.lookZ - entry.z));
          pitch = 0.08;
          targetYaw = null;
          targetPitch = null;
          emitRadarNow();
        } else if (target === 'sleigh-finale') {
          activeSanta.jumpToRideStage('idle');
          prevRideStage = 'idle';
          activeWorld.setLetterCollectedSlots([true, true, true, true, true]);
          if (!activeWorld.isDoorOpen()) {
            activeWorld.openSecretDoor();
          }
          if (!activeWorld.isGiantGiftOpened()) {
            activeWorld.openGiantGift();
          }
          activeWorld.resetSkyStar();
          activeWorld.resetTreeStar();
          playerPos.set(0, currentEyeHeight, -49.2);
          yaw = 0;
          pitch = 0.42;
          controlActionRef.current?.triggerStartSleighRide();
        } else if (target === 'aurora-2027') {
          activeSanta.jumpToRideStage('aurora_2027');
          finaleIntensity = 1;
          activeSanta.getPassengerCameraPos(_seatPos);
          rideCameraPos.copy(_seatPos);
          playerPos.copy(_seatPos);
          camera.position.copy(_seatPos);
          yaw = 0;
          pitch = 0.16;
          targetYaw = 0;
          targetPitch = 0.16;
          prevRideStage = 'aurora_2027';
          sfx.playAuroraArrivalShimmer();
          activeFireworks.launchSalvo(4);
          callbacksRef.current.onSleighRideStageChange?.('aurora_2027');
        } else if (target === 'upper-wishes') {
          activeSanta.jumpToRideStage('upper_greeting');
          finaleIntensity = 1;
          activeSanta.getPassengerCameraPos(_seatPos);
          rideCameraPos.copy(_seatPos);
          playerPos.copy(_seatPos);
          camera.position.copy(_seatPos);
          yaw = 0;
          pitch = 0.12;
          targetYaw = 0;
          targetPitch = 0.12;
          prevRideStage = 'upper_greeting';
          sfx.playAuroraArrivalShimmer();
          activeFireworks.launchSalvo(4);
          callbacksRef.current.onSleighRideStageChange?.('upper_greeting');
        } else if (target === 'star-summit') {
          activeWorld.resetSkyStar();
          activeSanta.jumpToRideStage('star_summit');
          finaleIntensity = 1;
          activeSanta.getPassengerCameraPos(_seatPos);
          rideCameraPos.copy(_seatPos);
          playerPos.copy(_seatPos);
          camera.position.copy(_seatPos);
          yaw = 0;
          pitch = 0.16;
          targetYaw = 0;
          targetPitch = 0.16;
          prevRideStage = 'star_summit';
          sfx.playAuroraArrivalShimmer();
          activeFireworks.launchSalvo(4);
          callbacksRef.current.onSleighRideStageChange?.('star_summit');
        } else if (target === 'north-pole-train-palace') {
          activeSanta.jumpToRideStage('idle');
          prevRideStage = 'idle';
          finaleIntensity = 0;
          callbacksRef.current.onSleighRideStageChange?.('idle');
          const gy = activeWorld.groundHeightAt(0, 14.5);
          playerPos.set(0, gy + currentEyeHeight, 14.5);
          yaw = Math.PI;
          pitch = 0.04;
          controlActionRef.current?.triggerSummonTrain();
          emitRadarNow();
        } else if (target === 'movie-theater') {
          controlActionRef.current?.triggerEnterCinemaTheater();
        }
      },
      resetMysteryCooldown: () => {
        mysteryOpenedToday = false;
        mysteryPerkActive = false;
        activeWorld.setMysteryOpenedToday(false);
      },
      playTestSfxCue: (cue: 'bells' | 'chime' | 'fireworks' | 'fanfare') => {
        sfx.unlock();
        if (cue === 'bells') sfx.playSleighBells();
        else if (cue === 'chime') sfx.playBellChime(1.0);
        else if (cue === 'fireworks') {
          activeFireworks.launchSalvo(4, 0, playerPos.z < -18 ? -32 : 0);
          sfx.playFireworkBurst();
        } else {
          sfx.playGrandRevealFanfare();
        }
      },
      playPassportStampCue: () => {
        sfx.unlock();
        sfx.playPassportStamp();
      },
      triggerSummonTrain: () => {
        sfx.unlock();
        activeWorld.northPoleTrainPalace.startTrainArrival();
        sfx.playTrainWhistle();
        targetYaw = Math.PI;
        targetPitch = 0.04;
        gyroBaseAlpha = null;
        callbacksRef.current.onTrainPalaceStageChange?.('train_arriving');
      },
      triggerBoardTrain: () => {
        sfx.unlock();
        if (activeWorld.northPoleTrainPalace.boardTrain()) {
          if (activeWorld.cinemaTheater.isActive()) {
            activeWorld.cinemaTheater.resetToInactive();
            prevCinemaStage = 'inactive';
            callbacksRef.current.onCinemaStageChange?.('inactive');
          }
          userLookedDuringRide = false;
          trainWindowLookMode = 'ahead';
          activeWorld.northPoleTrainPalace.getCameraPos(_seatPos);
          camera.position.copy(_seatPos);
          playerPos.copy(_seatPos);
          activeWorld.northPoleTrainPalace.getForwardYawPitch(_fwdYawPitch);
          targetYaw = _fwdYawPitch.yaw;
          targetPitch = _fwdYawPitch.pitch;
          yawVel = 0;
          pitchVel = 0;
          sfx.playTrainWhistle();
          callbacksRef.current.onTrainLookModeChange?.('ahead');
          callbacksRef.current.onTrainPalaceStageChange?.('train_ride');
        }
      },
      triggerTrainLook: (mode: 'left' | 'ahead' | 'right') => {
        const tStage = activeWorld.northPoleTrainPalace.getStage();
        if (
          tStage !== 'train_ride' &&
          tStage !== 'movie_hall_stop' &&
          tStage !== 'train_return_ride' &&
          tStage !== 'park_return_stop'
        ) {
          return;
        }
        trainWindowLookMode = mode;
        userLookedDuringRide = mode !== 'ahead';
        yawVel = 0;
        pitchVel = 0;
        activeWorld.northPoleTrainPalace.getForwardYawPitch(_fwdYawPitch);
        const leftYawOffset =
          tStage === 'movie_hall_stop'
            ? Math.PI * 0.35
            : tStage === 'park_return_stop'
              ? Math.PI * 0.38
              : Math.PI * 0.46;
        const yawOffset =
          mode === 'left' ? leftYawOffset : mode === 'right' ? -Math.PI * 0.46 : 0;
        targetYaw = _fwdYawPitch.yaw + yawOffset;
        targetPitch =
          mode === 'ahead'
            ? _fwdYawPitch.pitch
            : tStage === 'movie_hall_stop' && mode === 'left'
              ? 0.04
              : -0.04;
        callbacksRef.current.onTrainLookModeChange?.(mode);
      },
      triggerDisembarkMovieHall: () => {
        sfx.unlock();
        if (!activeWorld.northPoleTrainPalace.disembarkAtMovieHall()) return;
        userLookedDuringRide = false;
        trainWindowLookMode = 'ahead';
        callbacksRef.current.onTrainLookModeChange?.('ahead');
        activeWorld.northPoleTrainPalace.getDisembarkDoorPos(_disembarkStartPos);
        disembarkGlideElapsed = 0;

        activeWorld.cinemaTheater.setStationBackdropVisible(false);
        activeWorld.cinemaTheater.enterTheaterExterior(
          cinemaVenueRef.current,
          cinemaMovieRef.current,
          cinemaShowtimeRef.current,
          cinemaSeatRef.current,
          cinemaEditionBadgeRef.current,
          { arrivalFromTrain: true },
        );
        activeWorld.cinemaTheater.updateMoviesShowcase(
          cinemaMoviesRef.current,
          cinemaCoinCostRef.current,
          movieTicketOwnedRef.current,
        );
        const pose = activeWorld.cinemaTheater.getPlatformSpawn(_seatPos);
        playerPos.copy(_seatPos);
        camera.position.copy(_disembarkStartPos);
        velX = 0;
        velZ = 0;
        yawVel = 0;
        pitchVel = 0;
        targetYaw = pose.yaw;
        targetPitch = pose.pitch;
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.density = 0.0045;
        }
        gyroBaseAlpha = null;
        prevCinemaStage = 'outside_gate';
        sfx.playTheaterDoorOpen();
        activeWorld.triggerSparkleAt(_seatPos, 0xfbbf24);
        callbacksRef.current.onTrainPalaceStageChange?.('movie_hall_docked');
        callbacksRef.current.onCinemaStageChange?.('outside_gate');
      },
      triggerBoardReturnTrain: () => {
        sfx.unlock();
        const fromCinema = activeWorld.cinemaTheater.isActive();
        if (!activeWorld.northPoleTrainPalace.boardReturnTrain({ forceFromMovieHall: fromCinema })) {
          return;
        }
        disembarkGlideElapsed = -1;
        if (fromCinema) {
          activeWorld.cinemaTheater.resetToInactive();
          prevCinemaStage = 'inactive';
          callbacksRef.current.onCinemaStageChange?.('inactive');
        }
        userLookedDuringRide = false;
        trainWindowLookMode = 'ahead';
        activeWorld.northPoleTrainPalace.getCameraPos(_seatPos);
        camera.position.copy(_seatPos);
        playerPos.copy(_seatPos);
        activeWorld.northPoleTrainPalace.getForwardYawPitch(_fwdYawPitch);
        targetYaw = _fwdYawPitch.yaw;
        targetPitch = _fwdYawPitch.pitch;
        yawVel = 0;
        pitchVel = 0;
        sfx.playTrainWhistle();
        callbacksRef.current.onTrainLookModeChange?.('ahead');
        callbacksRef.current.onTrainPalaceStageChange?.('train_return_ride');
      },
      triggerDisembarkPark: () => {
        sfx.unlock();
        if (!activeWorld.northPoleTrainPalace.disembarkAtPark()) return;
        userLookedDuringRide = false;
        trainWindowLookMode = 'ahead';
        callbacksRef.current.onTrainLookModeChange?.('ahead');
        activeWorld.northPoleTrainPalace.getDisembarkDoorPos(_disembarkStartPos);
        disembarkGlideElapsed = 0;

        activeWorld.cinemaTheater.setStationBackdropVisible(false);
        if (activeWorld.cinemaTheater.isActive()) {
          activeWorld.cinemaTheater.resetToInactive();
          prevCinemaStage = 'inactive';
          callbacksRef.current.onCinemaStageChange?.('inactive');
        }
        activeWorld.northPoleTrainPalace.getParkDisembarkPos(_seatPos);
        const gy = activeWorld.groundHeightAt(_seatPos.x, _seatPos.z);
        playerPos.set(_seatPos.x, gy + currentEyeHeight, _seatPos.z);
        camera.position.copy(_disembarkStartPos);
        velX = 0;
        velZ = 0;
        yawVel = 0;
        pitchVel = 0;
        targetYaw = 0;
        targetPitch = 0.08;
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.density = 0.0132;
        }
        gyroBaseAlpha = null;
        sfx.playTheaterDoorOpen();
        activeWorld.triggerSparkleAt(playerPos, 0xfbbf24);
        callbacksRef.current.onTrainPalaceStageChange?.('park_docked');
        emitRadarNow();
      },
      triggerResetTrainPalace: () => {
        disembarkGlideElapsed = -1;
        activeWorld.northPoleTrainPalace.resetToInactive();
        activeWorld.cinemaTheater.setStationBackdropVisible(false);
        trainWindowLookMode = 'ahead';
        callbacksRef.current.onTrainLookModeChange?.('ahead');
        callbacksRef.current.onTrainPalaceStageChange?.('inactive');
      },
      setTimeCapsuleState: (sealed: boolean, unlocked: boolean) => {
        activeWorld.setTimeCapsuleState(sealed, unlocked);
      },
      triggerCarillonNote: (noteIndex: number) => {
        sfx.unlock();
        const res = activeWorld.triggerCarillonNote(noteIndex);
        sfx.playCarillonNote(noteIndex);
        if (res.goldenTriggered) {
          sfx.playCarillonGoldenCascade();
          activeFireworks.launchSalvo(4, 7.6, -10.8);
        }
        callbacksRef.current.onCarillonNoteResult?.(res);
      },
      triggerDropSleighGift: () => {
        sfx.unlock();
        if (activeSanta.getRideStage() !== 'park_tour') return;
        activeSanta.getWorldPosition(_santaPos);
        _santaPos.y -= 0.35;
        camera.getWorldDirection(_throwDir);
        if (activeWorld.dropSleighGift(_santaPos, _throwDir)) {
          sfx.playSleighDropLaunch();
        }
      },
      triggerReplaySleighDrop: () => {
        sfx.unlock();
        if (telescopeActive) {
          telescopeActive = false;
          callbacksRef.current.onTelescopeChange?.(false);
        }
        if (snowGlobeActiveRef.current) {
          activeWorld.setSnowGlobeActive(false);
        }
        activeWorld.northPoleTrainPalace.resetToInactive();
        callbacksRef.current.onTrainPalaceStageChange?.('inactive');
        activeWorld.resetSleighDropRun();
        activeWorld.setSleighDropActive(true);
        pickupStartInRoom = false;
        userLookedDuringRide = false;
        activeSanta.startGiftDropTour();
        activeSanta.getPassengerCameraPos(_seatPos);
        rideCameraPos.copy(_seatPos);
        playerPos.copy(_seatPos);
        camera.position.copy(_seatPos);
        activeSanta.getForwardYawPitch(_fwdYawPitch);
        targetYaw = _fwdYawPitch.yaw;
        targetPitch = -0.26;
        gyroBaseAlpha = null;
        gyroLastAlpha = null;
        gyroLastBeta = null;
        prevRideStage = 'park_tour';
        sfx.playSleighBells();
        callbacksRef.current.onSleighRideStageChange?.('park_tour');
      },
      setCinemaMoviesShowcase: (
        movies: CinemaMovieSlot[],
        coinCost: number,
        owned: boolean,
      ) => {
        activeWorld.cinemaTheater.updateMoviesShowcase(movies, coinCost, owned);
      },
      setCinemaTheaterConfig: (
        venueName: string,
        movieTitle: string,
        showtimeDate: string,
        seatLabel: string,
        editionBadge?: string,
      ) => {
        activeWorld.cinemaTheater.updateConfigDisplay(
          venueName,
          movieTitle,
          showtimeDate,
          seatLabel,
          editionBadge,
        );
      },
      triggerEnterCinemaTheater: () => {
        sfx.unlock();
        disembarkGlideElapsed = -1;
        if (telescopeActive) {
          telescopeActive = false;
          callbacksRef.current.onTelescopeChange?.(false);
        }
        if (snowGlobeActiveRef.current) {
          activeWorld.setSnowGlobeActive(false);
        }
        activeSanta.jumpToRideStage('idle');
        prevRideStage = 'idle';
        finaleIntensity = 0;
        callbacksRef.current.onSleighRideStageChange?.('idle');
        activeWorld.northPoleTrainPalace.resetToInactive();
        activeWorld.cinemaTheater.setStationBackdropVisible(false);
        callbacksRef.current.onTrainPalaceStageChange?.('inactive');

        activeWorld.cinemaTheater.enterTheaterExterior(
          cinemaVenueRef.current,
          cinemaMovieRef.current,
          cinemaShowtimeRef.current,
          cinemaSeatRef.current,
          cinemaEditionBadgeRef.current,
          { arrivalFromTrain: false },
        );
        activeWorld.cinemaTheater.updateMoviesShowcase(
          cinemaMoviesRef.current,
          cinemaCoinCostRef.current,
          movieTicketOwnedRef.current,
        );
        const pose = activeWorld.cinemaTheater.getArrivalSpawn(_seatPos);
        playerPos.copy(_seatPos);
        camera.position.copy(_seatPos);
        velX = 0;
        velZ = 0;
        yawVel = 0;
        pitchVel = 0;
        yaw = pose.yaw;
        pitch = pose.pitch;
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.density = 0.0045;
        }
        targetYaw = null;
        targetPitch = null;
        gyroBaseAlpha = null;
        prevCinemaStage = 'outside_gate';
        callbacksRef.current.onCinemaStageChange?.('outside_gate');
      },
      triggerExitCinemaTheater: () => {
        if (!activeWorld.cinemaTheater.isActive()) return;
        disembarkGlideElapsed = -1;
        activeWorld.cinemaTheater.resetToInactive();
        if (activeWorld.northPoleTrainPalace.getStage() !== 'inactive') {
          activeWorld.northPoleTrainPalace.resetToInactive();
          callbacksRef.current.onTrainPalaceStageChange?.('inactive');
        }
        prevCinemaStage = 'inactive';
        const gy = activeWorld.groundHeightAt(0, 14.5);
        playerPos.set(0, gy + currentEyeHeight, 14.5);
        camera.position.copy(playerPos);
        velX = 0;
        velZ = 0;
        yawVel = 0;
        pitchVel = 0;
        yaw = 0;
        pitch = 0.14;
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.density = 0.0132;
        }
        targetYaw = null;
        targetPitch = null;
        gyroBaseAlpha = null;
        callbacksRef.current.onCinemaStageChange?.('inactive');
        emitRadarNow();
      },
      triggerVerifyTicketGate: () => {
        sfx.unlock();
        if (!activeWorld.cinemaTheater.isActive()) return;
        if (activeWorld.cinemaTheater.getStage() !== 'outside_gate') return;
        if (movieTicketOwnedRef.current) {
          activeWorld.cinemaTheater.openGateAndDoors();
          prevCinemaStage = 'foyer_open';
          sfx.playTicketGateScan();
          sfx.playTheaterDoorOpen();
          callbacksRef.current.onCinemaStageChange?.('foyer_open');
        } else {
          sfx.playTicketGateDenied();
          callbacksRef.current.onTicketGateDenied?.();
        }
      },
      triggerSitAssignedSeat: () => {
        sfx.unlock();
        const cStage = activeWorld.cinemaTheater.getStage();
        if (cStage !== 'foyer_open') {
          if (cStage === 'outside_gate') {
            controlActionRef.current?.triggerVerifyTicketGate();
          }
          return;
        }
        if (!hasCinemaHallAccessRef.current && !movieTicketOwnedRef.current) {
          activeWorld.cinemaTheater.setStage('outside_gate');
          prevCinemaStage = 'outside_gate';
          sfx.playTicketGateDenied();
          callbacksRef.current.onCinemaStageChange?.('outside_gate');
          callbacksRef.current.onTicketGateDenied?.();
          return;
        }
        activeWorld.cinemaTheater.setStage('seated_loading');
        prevCinemaStage = 'seated_loading';
        const pose = activeWorld.cinemaTheater.getSeatCameraPose(_seatPos);
        velX = 0;
        velZ = 0;
        yawVel = 0;
        pitchVel = 0;
        targetYaw = pose.yaw;
        targetPitch = pose.pitch;
        sfx.playSeatSitDown();
        callbacksRef.current.onCinemaStageChange?.('seated_loading');
      },
      triggerStandUpSeat: () => {
        sfx.unlock();
        const cStage = activeWorld.cinemaTheater.getStage();
        if (cStage !== 'seated_loading' && cStage !== 'watching') return;
        activeWorld.cinemaTheater.setStage('foyer_open');
        prevCinemaStage = 'foyer_open';
        const pose = activeWorld.cinemaTheater.getStandUpPose(_seatPos);
        playerPos.copy(_seatPos);
        yaw = pose.yaw;
        pitch = pose.pitch;
        targetYaw = null;
        targetPitch = null;
        callbacksRef.current.onCinemaStageChange?.('foyer_open');
      },
      triggerSwitchCinemaSeat: (targetIndex?: number) => {
        sfx.unlock();
        if (!activeWorld.cinemaTheater.isActive()) return;
        const seatInfo = activeWorld.cinemaTheater.switchSeat(targetIndex);
        callbacksRef.current.onCinemaSeatChange?.(seatInfo);
        const cStage = activeWorld.cinemaTheater.getStage();
        if (cStage === 'seated_loading' || cStage === 'watching') {
          const pose = activeWorld.cinemaTheater.getSeatCameraPose(_seatPos);
          velX = 0;
          velZ = 0;
          yawVel = 0;
          pitchVel = 0;
          targetYaw = pose.yaw;
          targetPitch = pose.pitch;
          sfx.playSeatSitDown();
        } else {
          sfx.playSparkleTap(false);
        }
      },
      triggerCinemaReaction: (emoji: CinemaReactionKind) => {
        sfx.unlock();
        if (!activeWorld.cinemaTheater.isActive()) return;
        activeWorld.cinemaTheater.emitReaction(emoji);
        sfx.playReactionPop();
      },
      triggerCinemaSnack: (kind: 'cocoa' | 'popcorn') => {
        sfx.unlock();
        if (!activeWorld.cinemaTheater.isActive()) return;
        activeWorld.cinemaTheater.triggerSnackSip(kind);
        sfx.playSnackWarmth();
      },
      triggerCoinShower: () => {
        sfx.unlock();
        const inCinema = activeWorld.cinemaTheater.isActive();
        const insideRoom = activeWorld.isPlayerInsideRoom(playerPos);
        const center = !inCinema && !insideRoom ? playerPos : undefined;
        activeWorld.triggerCoinShower(center);
        sfx.playCoinCollect();
        if (center) {
          activeFireworks.launchSalvo(2, playerPos.x, playerPos.z);
        }
      },
      setLuckyChestReady: (ready: boolean) => {
        activeWorld.setLuckyChestReady(ready);
      },
      setLuckyChestEnabled: (enabled: boolean) => {
        activeWorld.setLuckyChestEnabled(enabled);
      },
      setCoinDropMultiplier: (mult: number) => {
        activeWorld.setCoinDropMultiplier(mult);
      },
      setCinemaTheaterOptions: (opts) => {
        activeWorld.cinemaTheater.setTheaterOptions(opts);
      },
      setPostalBoardConfig: (enabled, imageUrl, directLinkUrl) => {
        activeWorld.setPostalBoardConfig(enabled, imageUrl, directLinkUrl);
      },
    };

    // Resize handling (mobile orientation, visualViewport & embedded iframe ResizeObserver)
    const onResize = () => {
      if (disposed) return;
      try {
        const rect = container.getBoundingClientRect();
        const w = Math.max(1, Math.round(container.clientWidth || rect.width || window.innerWidth));
        const h = Math.max(1, Math.round(container.clientHeight || rect.height || window.innerHeight));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(resolvePixelRatioForTier(currentQualityTier));
        renderer.setSize(w, h);
        if (pausedRef.current && !isContextCurrentlyLost) {
          renderer.render(scene, camera);
        }
      } catch {
        // Ignore transient resize error
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);
    const initResizeRaf = requestAnimationFrame(onResize);

    const onPageHide = () => {
      if (sessionGhostWaypoints.length >= 2) {
        ghostLastSaveCount = sessionGhostWaypoints.length;
        callbacksRef.current.onGhostTrailSnapshot?.([...sessionGhostWaypoints]);
      }
    };
    window.addEventListener('pagehide', onPageHide);

    let isDocumentHidden = typeof document !== 'undefined' ? document.hidden : false;

    const afterDraw = (cb: () => void) => {
      if (disposed || isContextCurrentlyLost) return;
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext | null;
        if (gl && !gl.isContextLost?.() && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          let pollCount = 0;
          const poll = () => {
            if (disposed || isContextCurrentlyLost) return;
            pollCount += 1;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED && pollCount < 35) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 32);
            }
          };
          frameId = window.setTimeout(poll, 5);
          return;
        }
      } catch {
        // Fallback to timer if fenceSync unavailable
      }
      frameId = window.setTimeout(cb, 32);
    };

    const tick = () => {
      if (disposed || pausedRef.current || isContextCurrentlyLost || isDocumentHidden) return;
      try {
        const rawDelta = clock.getDelta();
        const delta = Math.min(rawDelta, 0.08);
        const elapsed = clock.elapsedTime;

        if (!gyroEnabledRef.current) {
          gyroBaseAlpha = null;
          gyroLastAlpha = null;
          gyroLastBeta = null;
        }

        // Adaptive FPS measurement & Auto quality scaling
        warmupTimer += delta;
        if (tierCooldown > 0) tierCooldown = Math.max(0, tierCooldown - delta);
        if (rawDelta > 0 && rawDelta < 0.25) {
          fpsFrames += 1;
          fpsElapsed += rawDelta;
          if (fpsElapsed >= 0.55) {
            const sampleFps = fpsFrames / fpsElapsed;
            emaFps = emaFps * 0.6 + sampleFps * 0.4;
            fpsFrames = 0;
            fpsElapsed = 0;
            callbacksRef.current.onQualityResolved?.(currentQualityTier, Math.round(emaFps));
            if (callbacksRef.current.onDiagnostics) {
              const perfMem = (
                performance as Performance & {
                  memory?: { usedJSHeapSize?: number };
                }
              ).memory;
              const heapMb =
                perfMem && typeof perfMem.usedJSHeapSize === 'number'
                  ? Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10
                  : null;
              callbacksRef.current.onDiagnostics({
                fps: Math.round(emaFps),
                qualityTier: currentQualityTier,
                pixelRatio: Math.round(renderer.getPixelRatio() * 100) / 100,
                drawCalls: renderer.info.render.calls,
                triangles: renderer.info.render.triangles,
                geometries: renderer.info.memory.geometries,
                textures: renderer.info.memory.textures,
                jsHeapMB: heapMb,
              });
            }
          }
          if (!isSoftwareGl && activeQualityMode === 'auto' && warmupTimer > 2.5) {
            if (emaFps < 46) {
              lowFpsTimer += delta;
              highFpsTimer = 0;
            } else if (emaFps >= 57) {
              highFpsTimer += delta;
              lowFpsTimer = Math.max(0, lowFpsTimer - delta * 0.5);
            } else {
              lowFpsTimer = Math.max(0, lowFpsTimer - delta * 0.4);
              highFpsTimer = 0;
            }
            if (tierCooldown <= 0 && lowFpsTimer >= 1.5) {
              lowFpsTimer = 0;
              tierCooldown = 5.5;
              if (adaptiveParticleScale > 0.78) {
                adaptiveParticleScale = 0.72;
                activeWorld.setParticleDensityScale(adaptiveParticleScale);
              } else if (currentQualityTier === 'ultra') {
                applyQualityTier('high');
              } else if (currentQualityTier === 'high') {
                applyQualityTier('smooth');
              } else if (adaptiveParticleScale > 0.52) {
                adaptiveParticleScale = 0.48;
                activeWorld.setParticleDensityScale(adaptiveParticleScale);
              }
            } else if (tierCooldown <= 0 && highFpsTimer >= 6.5) {
              highFpsTimer = 0;
              tierCooldown = 9.5;
              if (currentQualityTier === 'smooth') {
                applyQualityTier('high');
              } else if (adaptiveParticleScale < 0.95) {
                adaptiveParticleScale = Math.min(1.0, adaptiveParticleScale + 0.28);
                activeWorld.setParticleDensityScale(adaptiveParticleScale);
              } else if (currentQualityTier === 'high' && !isCoarsePointer) {
                applyQualityTier('ultra');
              }
            }
          }
        }

        renderer.toneMappingExposure = THREE.MathUtils.damp(
          renderer.toneMappingExposure,
          targetExposure,
          3.2,
          delta,
        );

        const rideStageBeforeWalk = activeSanta.getRideStage();
        const cinemaStageBeforeWalk = activeWorld.cinemaTheater.getStage();
        const inCinemaNow = cinemaStageBeforeWalk !== 'inactive';
        const isCinemaSeatedBeforeWalk =
          cinemaStageBeforeWalk === 'seated_loading' || cinemaStageBeforeWalk === 'watching';
        const trainStageBeforeWalk = activeWorld.northPoleTrainPalace.getStage();
        const inTrainViewBeforeWalk =
          trainStageBeforeWalk === 'train_ride' ||
          trainStageBeforeWalk === 'movie_hall_stop' ||
          trainStageBeforeWalk === 'train_return_ride' ||
          trainStageBeforeWalk === 'park_return_stop';
        const inSnowGlobeNow =
          snowGlobeActiveRef.current && rideStageBeforeWalk === 'idle' && !inCinemaNow;
        const insideRoomBeforeWalk =
          rideStageBeforeWalk === 'idle' &&
          !inCinemaNow &&
          !inTrainViewBeforeWalk &&
          activeWorld.isPlayerInsideRoom(playerPos);
        const onIceNow =
          rideStageBeforeWalk === 'idle' &&
          !inCinemaNow &&
          !inSnowGlobeNow &&
          !inTrainViewBeforeWalk &&
          activeWorld.isOnIceRink(playerPos.x, playerPos.z);

        const desiredEyeHeight =
          personaRef.current.eyeHeight +
          (cameraHeightModeRef.current === 'float' &&
          !insideRoomBeforeWalk &&
          !inCinemaNow &&
          !inTrainViewBeforeWalk &&
          !inSnowGlobeNow &&
          rideStageBeforeWalk === 'idle'
            ? 4.8
            : 0);
        currentEyeHeight = THREE.MathUtils.damp(
          currentEyeHeight,
          desiredEyeHeight,
          4.5,
          delta,
        );
        let isMoving = false;
        let currentSpeed = 0;
        if (
          exploringRef.current &&
          rideStageBeforeWalk === 'idle' &&
          !inSnowGlobeNow &&
          !inTrainViewBeforeWalk &&
          !isCinemaSeatedBeforeWalk
        ) {
          const wi = walkInputRef.current;
          const digitalFwd =
            (keys['KeyW'] || keys['ArrowUp'] || wi.forward ? 1 : 0) -
            (keys['KeyS'] || keys['ArrowDown'] || wi.backward ? 1 : 0);
          const digitalStrafe =
            (keys['KeyD'] || keys['ArrowRight'] || wi.right ? 1 : 0) -
            (keys['KeyA'] || keys['ArrowLeft'] || wi.left ? 1 : 0);
          const fwdInput = THREE.MathUtils.clamp(digitalFwd + wi.moveY, -1, 1);
          const strafeInput = THREE.MathUtils.clamp(digitalStrafe + wi.moveX, -1, 1);

          _wishVel.set(0, 0, 0);
          if (Math.abs(fwdInput) > 0.01 || Math.abs(strafeInput) > 0.01) {
            cancelAssist();
            if (telescopeActive) {
              telescopeActive = false;
              callbacksRef.current.onTelescopeChange?.(false);
            }
            _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
            _right.crossVectors(_forward, _upAxis).normalize();
            _moveVec
              .set(0, 0, 0)
              .addScaledVector(_forward, fwdInput)
              .addScaledVector(_right, strafeInput);
            const mag = _moveVec.length();
            if (mag > 1) _moveVec.divideScalar(mag);
            const sprint = keys['ShiftLeft'] || keys['ShiftRight'] || wi.sprint ? 1.45 : 1.0;
            const skateBoost = onIceNow ? 1.24 : 1.0;
            _wishVel.copy(_moveVec).multiplyScalar(personaRef.current.walkSpeed * sprint * skateBoost);
          }

          // Smooth low-friction ice skating glide vs crisp snow footwork damping
          const moveDamp = onIceNow ? 2.1 : 12.0;
          velX = THREE.MathUtils.damp(velX, _wishVel.x, moveDamp, delta);
          velZ = THREE.MathUtils.damp(velZ, _wishVel.z, moveDamp, delta);
          const speedSq = velX * velX + velZ * velZ;
          if (speedSq > 0.0025) {
            const stepDx = velX * delta;
            const stepDz = velZ * delta;
            playerPos.x += stepDx;
            playerPos.z += stepDz;
            resolveCollisions(playerPos);
            currentSpeed = Math.sqrt(speedSq);
            isMoving = speedSq > 0.16;
            if (onIceNow && isMoving) {
              skateSparkleDist += Math.hypot(stepDx, stepDz);
              if (skateSparkleDist >= 0.22) {
                skateSparkleDist = 0;
                activeWorld.emitFootSparkle(playerPos.x, 0.05, playerPos.z, 0xbae6fd);
              }
            } else if (
              !onIceNow &&
              isMoving &&
              cameraHeightModeRef.current === 'walk' &&
              !inCinemaNow &&
              !insideRoomBeforeWalk
            ) {
              footprintAccumDist += Math.hypot(stepDx, stepDz);
              if (footprintAccumDist >= 0.68) {
                footprintAccumDist = 0;
                activeWorld.spawnFootprint(playerPos.x, playerPos.z, Math.atan2(-stepDx, -stepDz));
              }
            }
          } else {
            velX = 0;
            velZ = 0;
          }
        } else {
          velX = 0;
          velZ = 0;
        }

        // Smooth camera look inertia after pointer drag release (works both on ground and on Santa's sleigh)
        if (exploringRef.current && !isDragging && document.pointerLockElement !== canvasEl && targetYaw === null) {
          if (Math.abs(yawVel) > 0.002 || Math.abs(pitchVel) > 0.002) {
            yaw += yawVel * delta;
            pitch = THREE.MathUtils.clamp(pitch + pitchVel * delta, -1.32, 1.38);
            yawVel = THREE.MathUtils.damp(yawVel, 0, 12, delta);
            pitchVel = THREE.MathUtils.damp(pitchVel, 0, 12, delta);
          } else {
            yawVel = 0;
            pitchVel = 0;
          }
        }

        // Advance Santa & world (including moving train, castle pad, letter drops, secret room & Aurora 2027 sky)
        activeSanta.update(elapsed, delta, reducedMotion);
        const santaPhase = activeSanta.getPhase();
        const rideStageNow = activeSanta.getRideStage();

        if (rideStageNow !== prevRideStage) {
          userLookedDuringRide = false;
          activeWorld.setSleighDropActive(rideStageNow === 'park_tour');
          if (rideStageNow === 'park_tour') {
            sfx.playSleighBells();
            if (!isDragging && document.pointerLockElement !== canvasEl && !gyroEnabledRef.current) {
              activeSanta.getForwardYawPitch(_fwdYawPitch);
              targetYaw = _fwdYawPitch.yaw;
              targetPitch = THREE.MathUtils.clamp(_fwdYawPitch.pitch - 0.14, -0.45, 0.45);
            }
          } else if (rideStageNow === 'ascending') {
            sfx.playSleighBells();
            activeFireworks.launchSalvo(4);
            if (!isDragging && document.pointerLockElement !== canvasEl && !gyroEnabledRef.current) {
              activeSanta.getForwardYawPitch(_fwdYawPitch);
              targetYaw = _fwdYawPitch.yaw;
              targetPitch = 0.22;
            }
          } else if (rideStageNow === 'aurora_2027') {
            sfx.playAuroraArrivalShimmer();
            activeFireworks.launchSalvo(5);
            sfx.playFireworkBurst();
            if (!isDragging && document.pointerLockElement !== canvasEl && !gyroEnabledRef.current) {
              targetYaw = 0;
              targetPitch = 0.16;
            }
          } else if (rideStageNow === 'ascending_upper') {
            sfx.playSleighBells();
            if (!isDragging && document.pointerLockElement !== canvasEl && !gyroEnabledRef.current) {
              targetYaw = 0;
              targetPitch = 0.22;
            }
          } else if (rideStageNow === 'upper_greeting') {
            sfx.playAuroraArrivalShimmer();
            activeFireworks.launchSalvo(4);
            if (!isDragging && document.pointerLockElement !== canvasEl && !gyroEnabledRef.current) {
              targetYaw = 0;
              targetPitch = 0.12;
            }
          } else if (rideStageNow === 'ascending_star') {
            sfx.playSleighBells();
            if (!isDragging && document.pointerLockElement !== canvasEl && !gyroEnabledRef.current) {
              targetYaw = 0;
              targetPitch = 0.24;
            }
          } else if (rideStageNow === 'star_summit') {
            sfx.playAuroraArrivalShimmer();
            activeFireworks.launchSalvo(4);
            if (!isDragging && document.pointerLockElement !== canvasEl && !gyroEnabledRef.current) {
              targetYaw = 0;
              targetPitch = 0.16;
            }
          } else if (prevRideStage === 'descending' && rideStageNow === 'idle') {
            const landY = activeWorld.groundHeightAt(0, 14.5);
            playerPos.set(0, Math.max(landY + currentEyeHeight, rideCameraPos.y), 14.5);
            resolveCollisions(playerPos);
            rideCameraPos.copy(playerPos);
            velX = 0;
            velZ = 0;
            yawVel = 0;
            pitchVel = 0;
            yaw = 0;
            pitch = 0.14;
            targetYaw = null;
            targetPitch = null;
            gyroBaseAlpha = null;
            gyroLastAlpha = null;
            gyroLastBeta = null;
            sfx.playGiftFound(5, false);
            emitRadarNow();
            callbacksRef.current.onSleighRideCompleted?.();
          }
          prevRideStage = rideStageNow;
          callbacksRef.current.onSleighRideStageChange?.(rideStageNow);
        }

        const targetFinale =
          rideStageNow === 'park_tour' ||
          rideStageNow === 'ascending' ||
          rideStageNow === 'aurora_2027' ||
          rideStageNow === 'ascending_upper' ||
          rideStageNow === 'upper_greeting' ||
          rideStageNow === 'ascending_star' ||
          rideStageNow === 'star_summit' ||
          rideStageNow === 'descending'
            ? 1
            : 0;
        finaleIntensity = THREE.MathUtils.damp(finaleIntensity, targetFinale, 2.5, delta);

        // Compute camera-look snow swirl inertia from frame-to-frame angular velocity
        if (delta > 0.001) {
          let dYaw = yaw - prevCamYaw;
          if (dYaw > Math.PI) dYaw -= Math.PI * 2;
          if (dYaw < -Math.PI) dYaw += Math.PI * 2;
          const instX = THREE.MathUtils.clamp(dYaw / delta, -4.5, 4.5);
          const instY = THREE.MathUtils.clamp((pitch - prevCamPitch) / delta, -3.5, 3.5);
          lookSwirlX = THREE.MathUtils.damp(lookSwirlX, instX, 7.5, delta);
          lookSwirlY = THREE.MathUtils.damp(lookSwirlY, instY, 7.5, delta);
        }
        prevCamYaw = yaw;
        prevCamPitch = pitch;

        activeSanta.getWorldPosition(_santaPos);
        const perkActive =
          mysteryPerkActive ||
          candyMasteredRef.current ||
          activeWorld.getCandyCanesCollectedCount() >= 7;
        activeWorld.setSleighPortalUnlocked(sleighPortalUnlockedRef.current && rideStageNow === 'idle');
        activeWorld.setSnowGlobeActive(snowGlobeActiveRef.current && rideStageNow === 'idle');
        activeWorld.update(
          elapsed,
          delta,
          reducedMotion,
          santaPhase,
          exploringRef.current && !inSnowGlobeNow,
          playerPos,
          finaleIntensity,
          camera.position,
          perkActive,
          _santaPos,
          lookSwirlX,
          lookSwirlY,
          activeMicBreathRef.current,
        );
        activeWorld.northPoleTrainPalace.update(
          elapsed,
          delta,
          reducedMotion,
          currentQualityTier,
          camera.position,
          (intensity) => sfx.playTrainChug(intensity),
          (nextStage) => {
            if (nextStage === 'train_waiting') {
              sfx.playTrainWhistle();
            } else if (nextStage === 'movie_hall_stop') {
              sfx.playBoardingPassReady();
              userLookedDuringRide = false;
              trainWindowLookMode = 'left';
              callbacksRef.current.onTrainLookModeChange?.('left');
              activeFireworks.launchSalvo(3, 4, CINEMA_THEATER_WORLD_Z + 12);
            } else if (nextStage === 'park_return_stop') {
              sfx.playBoardingPassReady();
              sfx.playTrainWhistle();
              userLookedDuringRide = false;
              trainWindowLookMode = 'ahead';
              callbacksRef.current.onTrainLookModeChange?.('ahead');
              activeFireworks.launchSalvo(3, 0, 14);
            }
            callbacksRef.current.onTrainPalaceStageChange?.(nextStage);
          },
          () => sfx.playTrainWhistle(),
        );
        const trainStageNow = activeWorld.northPoleTrainPalace.getStage();
        const inTrainViewNow =
          trainStageNow === 'train_ride' ||
          trainStageNow === 'movie_hall_stop' ||
          trainStageNow === 'train_return_ride' ||
          trainStageNow === 'park_return_stop';
        activeWorld.cinemaTheater.setStationBackdropVisible(inTrainViewNow);
        const cinemaStageNow = activeWorld.cinemaTheater.getStage();
        if (cinemaStageNow !== prevCinemaStage) {
          prevCinemaStage = cinemaStageNow;
          callbacksRef.current.onCinemaStageChange?.(cinemaStageNow);
        }
        const inCinemaActiveNow = cinemaStageNow !== 'inactive';
        const insideCinemaHallNow =
          inCinemaActiveNow &&
          (cinemaStageNow === 'seated_loading' ||
            cinemaStageNow === 'watching' ||
            playerPos.z < CINEMA_THEATER_WORLD_Z + 4.2);
        activeFireworks.update(delta, reducedMotion);

        // Smoothly thin exponential fog & shift Dynamic Ambient Mood Lighting (Energetic / Calm / Default)
        const ridingInSkyNow = finaleIntensity > 0.05 && camera.position.y > 4.0;
        const insideRoomNow =
          !ridingInSkyNow && !inCinemaActiveNow && activeWorld.isPlayerInsideRoom(playerPos);
        const nearWarmZoneNow =
          !ridingInSkyNow &&
          (insideRoomNow ||
            activeWorld.isCocoaWarmthActive() ||
            activeWorld.isPlayerNearFireplace(playerPos) ||
            activeWorld.isPlayerNearCocoaStall(playerPos) ||
            Math.hypot(playerPos.x + 9.5, playerPos.z + 5.5) <= 6.2);
        const nearSnowballZoneNow =
          rideStageNow === 'idle' && !insideRoomNow && activeWorld.isPlayerNearSnowballGame(playerPos);
        const nearWishZoneNow =
          rideStageNow === 'idle' && !insideRoomNow && activeWorld.isPlayerNearWishWall(playerPos);

        currentMoodState =
          rideStageNow !== 'idle' || nearSnowballZoneNow
            ? 'energetic'
            : nearWarmZoneNow || nearWishZoneNow
              ? 'calm'
              : 'default';

        // Frost Edge Condensation (builds in Ice Rink / heavy snow, melts in warm zones)
        const chillRate = onIceNow
          ? 0.24
          : snowIntensityRef.current >= 1.35 && !insideRoomNow
            ? 0.14
            : Math.hypot(playerPos.x + 14.5, playerPos.z - 5.5) <= 7.5
              ? 0.09
              : -0.14;
        const frostTargetDelta = nearWarmZoneNow || ridingInSkyNow ? -0.45 : chillRate;
        coldFrostLevel = THREE.MathUtils.clamp(coldFrostLevel + frostTargetDelta * delta, 0, 1);

        // Spatial Acoustic Zone Feel
        if (ridingInSkyNow) {
          currentAcousticZone = 'plaza';
        } else if (nearWarmZoneNow) {
          currentAcousticZone = 'cozy';
        } else if (playerPos.z < -20.0) {
          currentAcousticZone = 'castle';
        } else if (Math.hypot(playerPos.x, playerPos.z) > 21.5 && playerPos.z > -18.0) {
          currentAcousticZone = 'pine';
        } else {
          currentAcousticZone = 'plaza';
        }
        sfx.setAcousticZone(currentAcousticZone);

        // Visitor Memory "Time-Capsule" Ghost Trail waypoint sampling
        if (exploringRef.current && rideStageNow === 'idle' && !insideRoomNow && !inSnowGlobeNow) {
          ghostSampleTimer += delta;
          if (ghostSampleTimer >= 0.9) {
            ghostSampleTimer = 0;
            const prevPt = sessionGhostWaypoints[sessionGhostWaypoints.length - 1];
            const distFromLast = prevPt
              ? Math.hypot(playerPos.x - prevPt.x, playerPos.z - prevPt.z)
              : 999;
            if (distFromLast >= 1.0 && sessionGhostWaypoints.length < 120) {
              sessionGhostWaypoints.push({
                x: playerPos.x,
                y: playerPos.y - 0.12,
                z: playerPos.z,
              });
              if (sessionGhostWaypoints.length - ghostLastSaveCount >= 3) {
                ghostLastSaveCount = sessionGhostWaypoints.length;
                callbacksRef.current.onGhostTrailSnapshot?.([...sessionGhostWaypoints]);
              }
            }
          }
        }

        const resolvedSkyMoodNow: ResolvedSkyMood = activeWorld.getResolvedSkyMood();
        const colorRate = 1 - Math.exp(-2.8 * delta);

        // Base sky palette driven by Smart Sky & Weather Mood Sync, then blended by local mood zone
        if (resolvedSkyMoodNow === 'dusk') {
          _targetHemi.copy(_hemiDusk);
          _targetKey.copy(_keyDusk);
          _targetRim.copy(_rimDusk);
          _targetBg.copy(_bgDusk);
          _targetFog.copy(_bgDusk);
        } else if (resolvedSkyMoodNow === 'aurora') {
          _targetHemi.copy(_hemiAuroraSky);
          _targetKey.copy(_keyAuroraSky);
          _targetRim.copy(_rimAuroraSky);
          _targetBg.copy(_bgAurora);
          _targetFog.copy(_bgAurora);
        } else if (resolvedSkyMoodNow === 'storm') {
          _targetHemi.copy(_hemiStorm);
          _targetKey.copy(_keyStorm);
          _targetRim.copy(_rimStorm);
          _targetBg.copy(_bgStorm);
          _targetFog.copy(_bgStorm);
        } else {
          _targetHemi.copy(_hemiDefault);
          _targetKey.copy(_keyDefault);
          _targetRim.copy(_rimDefault);
          _targetBg.copy(_bgStarry);
          _targetFog.copy(_fogDefault);
        }

        if (currentMoodState === 'energetic') {
          _targetHemi.lerp(_hemiEnergetic, 0.35);
          _targetKey.lerp(_keyEnergetic, 0.35);
          _targetRim.lerp(_rimEnergetic, 0.35);
          _targetFog.lerp(_fogEnergetic, 0.3);
        } else if (currentMoodState === 'calm') {
          _targetHemi.lerp(_hemiCalm, 0.42);
          _targetKey.lerp(_keyCalm, 0.42);
          _targetRim.lerp(_rimCalm, 0.42);
          _targetFog.lerp(_fogCalm, 0.35);
        }

        hemiLight.color.lerp(_targetHemi, colorRate);
        moonKeyLight.color.lerp(_targetKey, colorRate);
        rimLight.color.lerp(_targetRim, colorRate);
        if (scene.background instanceof THREE.Color) {
          scene.background.lerp(_targetBg, colorRate);
        }

        const fogExp = scene.fog as THREE.FogExp2 | null;
        if (fogExp) {
          fogExp.color.lerp(_targetFog, colorRate);
          let desiredFog = insideRoomNow || insideCinemaHallNow
            ? 0.0038
            : inCinemaActiveNow
              ? 0.0045
              : (resolvedSkyMoodNow === 'storm'
                  ? 0.0172
                  : resolvedSkyMoodNow === 'dusk'
                    ? 0.0118
                    : 0.0132) * activeWorld.getWeatherFogMultiplier();
          if (inTrainViewNow) {
            desiredFog = 0.0044;
          } else if (rideStageNow !== 'idle' && camera.position.y > 4.0) {
            desiredFog =
              camera.position.y >= 38 && camera.position.y <= 48 ? 0.0068 : 0.0018;
          }
          fogExp.density = THREE.MathUtils.damp(fogExp.density, desiredFog, 4.5, delta);
        }
        moonKeyLight.intensity = THREE.MathUtils.damp(
          moonKeyLight.intensity,
          insideRoomNow || insideCinemaHallNow
            ? 0.1
            : inCinemaActiveNow
              ? 0.65
              : currentMoodState === 'energetic'
                ? 1.24
                : 1.15,
          5,
          delta,
        );
        rimLight.intensity = THREE.MathUtils.damp(
          rimLight.intensity,
          insideRoomNow || insideCinemaHallNow
            ? 0.04
            : currentMoodState === 'calm'
              ? 0.48
              : 0.35,
          5,
          delta,
        );
        hemiLight.intensity = THREE.MathUtils.damp(
          hemiLight.intensity,
          insideCinemaHallNow ? 0.24 : insideRoomNow ? 0.38 : 0.85,
          5,
          delta,
        );
        const wantCastShadow =
          !isSoftwareGl &&
          currentQualityTier !== 'smooth' &&
          !insideRoomNow &&
          !insideCinemaHallNow;
        if (moonKeyLight.castShadow !== wantCastShadow) {
          moonKeyLight.castShadow = wantCastShadow;
        }

        if (rideStageNow === 'idle' && santaPhase === 'landed' && prevSantaPhase !== 'landed') {
          sfx.playSleighBells();
          if (exploringRef.current) {
            callbacksRef.current.onSantaPhaseNotice?.(
              'Santa landed in the Castle Courtyard! Walk up beside the Giant Tree to greet him!',
            );
          }
        }
        prevSantaPhase = santaPhase;

        if (exploringRef.current && rideStageNow === 'idle') {
          resolveCollisions(playerPos);

          // Proximity pickup for SANTA letter gift drops
          const letterPicked = activeWorld.checkLetterDropProximity(playerPos);
          if (letterPicked) {
            const prevFound = santaLetterSlotsRef.current.filter(Boolean).length;
            sfx.playGiftFound(prevFound + 1, prevFound + 1 >= 5);
            callbacksRef.current.onLetterCollected(letterPicked.letter, letterPicked.id);
            emitRadarNow();
          }

          // Occasional Santa parachute gift drop & proximity pickup
          autoDropTimer += delta;
          if (autoDropTimer >= nextAutoDropAt) {
            nextAutoDropAt = autoDropTimer + 36;
            if (!activeWorld.hasActiveSantaDrop()) {
              activeSanta.getWorldPosition(_santaPos);
              if (activeWorld.triggerSantaDrop(_santaPos, playerPos)) {
                sfx.playSleighBells();
                callbacksRef.current.onSantaDropLaunched?.(
                  'Santa dropped a glowing parachute gift from the sky!',
                );
              }
            }
          }

          const dropBonus = activeWorld.checkSantaDropProximity(playerPos);
          if (dropBonus) {
            activeFireworks.launchSalvo(3);
            sfx.playGiftFound(5, false);
            sfx.playFireworkBurst();
            callbacksRef.current.onSantaDropOpened(dropBonus.message);
          }

          if (
            !insideRoomNow &&
            !inSnowGlobeNow &&
            !inCinemaActiveNow &&
            activeWorld.checkGoldenCoinProximity(playerPos)
          ) {
            sfx.playCoinCollect();
            callbacksRef.current.onCoinCollected?.();
          }
        }

        if (rideStageNow === 'idle' && inTrainViewNow) {
          lanternGroup.visible = false;
          povLight.intensity = 0;
          activeWorld.northPoleTrainPalace.getCameraPos(_seatPos);
          camera.position.lerp(_seatPos, 1 - Math.exp(-16 * delta));
          playerPos.copy(camera.position);
          if (
            !isDragging &&
            document.pointerLockElement !== canvasEl &&
            !gyroEnabledRef.current
          ) {
            if (trainWindowLookMode !== 'free') {
              activeWorld.northPoleTrainPalace.getForwardYawPitch(_fwdYawPitch);
              const leftYawOffset =
                trainStageNow === 'movie_hall_stop'
                  ? Math.PI * 0.35
                  : trainStageNow === 'park_return_stop'
                    ? Math.PI * 0.38
                    : Math.PI * 0.46;
              const yawOffset =
                trainWindowLookMode === 'left'
                  ? leftYawOffset
                  : trainWindowLookMode === 'right'
                    ? -Math.PI * 0.46
                    : 0;
              targetYaw = _fwdYawPitch.yaw + yawOffset;
              targetPitch =
                trainWindowLookMode === 'ahead'
                  ? _fwdYawPitch.pitch
                  : trainStageNow === 'movie_hall_stop' && trainWindowLookMode === 'left'
                    ? 0.04
                    : -0.04;
            }
          }
        } else if (rideStageNow === 'idle' && inSnowGlobeNow) {
          lanternGroup.visible = false;
          povLight.intensity = 0;
          const globePitch = THREE.MathUtils.clamp(0.46 - pitch * 0.55, 0.22, 1.05);
          const globeDist = 54;
          _globeCamPos.set(
            Math.sin(yaw) * Math.cos(globePitch) * globeDist,
            3.2 + Math.sin(globePitch) * globeDist,
            -11 + Math.cos(yaw) * Math.cos(globePitch) * globeDist,
          );
          camera.position.lerp(_globeCamPos, 1 - Math.exp(-6.5 * delta));
        } else if (rideStageNow === 'idle' && telescopeActive) {
          lanternGroup.visible = false;
          povLight.intensity = 0;
          activeWorld.getTelescopeEyepiecePos(_teleEyePos);
          camera.position.lerp(_teleEyePos, 1 - Math.exp(-9 * delta));
          if (!isDragging && document.pointerLockElement !== canvasEl) {
            _toSanta.subVectors(_santaPos, _teleEyePos);
            const horiz = Math.max(0.01, Math.hypot(_toSanta.x, _toSanta.z));
            targetYaw = Math.atan2(-_toSanta.x, -_toSanta.z);
            targetPitch = THREE.MathUtils.clamp(Math.atan2(_toSanta.y, horiz), -0.6, 1.25);
          }
        } else if (
          rideStageNow === 'idle' &&
          (cinemaStageNow === 'seated_loading' || cinemaStageNow === 'watching')
        ) {
          lanternGroup.visible = false;
          povLight.intensity = 0;
          activeWorld.cinemaTheater.getSeatCameraPose(_seatPos);
          camera.position.lerp(_seatPos, 1 - Math.exp(-8 * delta));
          playerPos.copy(camera.position);
        } else if (rideStageNow === 'idle') {
          lanternGroup.visible = !inCinemaActiveNow;
          povLight.intensity = inCinemaActiveNow
            ? 1.35
            : mysteryPerkActive
              ? 4.1
              : 3.2;

          // Smooth ground elevation across arched wooden bridge + walking head-bob (smooth glide on ice)
          const baseGroundY = activeWorld.groundHeightAt(playerPos.x, playerPos.z);

          if (isMoving) {
            if (!onIceNow) {
              stepSoundAccumulator += delta;
              if (stepSoundAccumulator >= 0.44) {
                stepSoundAccumulator = 0;
                sfx.playSnowStep();
              }
            }
          } else {
            stepSoundAccumulator = 0.25;
          }

          if (isMoving && !reducedMotion && !onIceNow) {
            walkBobPhase += delta * 9.5;
            playerPos.y = baseGroundY + currentEyeHeight + Math.sin(walkBobPhase) * 0.032;
            lanternGroup.position.x = 0.36 + Math.cos(walkBobPhase * 0.5) * 0.015;
            lanternGroup.position.y = -0.32 + Math.abs(Math.sin(walkBobPhase * 0.5)) * 0.02;
          } else {
            const glideSway =
              onIceNow && isMoving && !reducedMotion ? Math.sin(elapsed * 4.5) * 0.014 : 0;
            playerPos.y = THREE.MathUtils.damp(
              playerPos.y,
              baseGroundY + currentEyeHeight + glideSway,
              8,
              delta,
            );
            lanternGroup.position.x = THREE.MathUtils.damp(lanternGroup.position.x, 0.36, 8, delta);
            lanternGroup.position.y = THREE.MathUtils.damp(lanternGroup.position.y, -0.32, 8, delta);
          }

          // Proximity 3D Audio Zones (Campfire crackle, Castle shimmer, Toy Train chug, Ice Rink glide)
          if (exploringRef.current && !insideRoomNow) {
            const fireDist = Math.hypot(playerPos.x - -9.5, playerPos.z - -5.5);
            const fireProximity = THREE.MathUtils.clamp(1 - fireDist / 9.5, 0, 1);
            const castleDist = Math.hypot(playerPos.x - 1.5, playerPos.z - -28.0);
            const castleProximity = THREE.MathUtils.clamp(1 - castleDist / 14.0, 0, 1);
            activeWorld.getTrainWorldPos(_trainPos);
            const trainDist = Math.hypot(playerPos.x - _trainPos.x, playerPos.z - _trainPos.z);
            const trainProximity = THREE.MathUtils.clamp(1 - trainDist / 8.5, 0, 1);
            _audioZonesBuf.fireProximity = fireProximity;
            _audioZonesBuf.castleProximity = castleProximity;
            _audioZonesBuf.trainProximity = trainProximity;
            _audioZonesBuf.iceGlideSpeed = onIceNow ? currentSpeed : 0;
            sfx.updateProximityZones(elapsed, _audioZonesBuf);
          } else {
            _audioZonesBuf.fireProximity = 0;
            _audioZonesBuf.castleProximity = 0;
            _audioZonesBuf.trainProximity = 0;
            _audioZonesBuf.iceGlideSpeed = 0;
          }

          if (disembarkGlideElapsed >= 0) {
            disembarkGlideElapsed += delta;
            const u = THREE.MathUtils.clamp(disembarkGlideElapsed / disembarkGlideDuration, 0, 1);
            const smoothU = u * u * (3 - 2 * u);
            camera.position.lerpVectors(_disembarkStartPos, playerPos, smoothU);
            camera.position.y += Math.sin(smoothU * Math.PI) * 0.14;
            if (u >= 1) {
              disembarkGlideElapsed = -1;
              camera.position.copy(playerPos);
            }
          } else {
            camera.position.copy(playerPos);
          }
        } else {
          lanternGroup.visible = false;
          povLight.intensity = 0;
          activeSanta.getPassengerCameraPos(_seatPos);

          if (rideStageNow === 'pickup') {
            pickupGlideElapsed += delta;
            const totalU = THREE.MathUtils.clamp(pickupGlideElapsed / 5.2, 0, 1);

            if (pickupStartInRoom) {
              // Wait inside the Secret Gift Room watching Santa drop through the open roof, then board the sleigh
              if (totalU < 0.54) {
                const t1 = totalU / 0.54;
                const sm1 = t1 * t1 * (3 - 2 * t1);
                _pickupBlendTarget.lerpVectors(pickupStartPos, _roomWaitPos, sm1);
                rideCameraPos.lerp(_pickupBlendTarget, 1 - Math.exp(-8 * delta));
              } else {
                const t2 = (totalU - 0.54) / 0.46;
                const sm2 = t2 * t2 * (3 - 2 * t2);
                _pickupBlendTarget.lerpVectors(_roomWaitPos, _seatPos, sm2);
                _pickupBlendTarget.y += Math.sin(sm2 * Math.PI) * 0.65;
                rideCameraPos.lerp(_pickupBlendTarget, 1 - Math.exp(-10 * delta));
              }
            } else {
              const smOut = totalU * totalU * (3 - 2 * totalU);
              _pickupBlendTarget.lerpVectors(pickupStartPos, _seatPos, smOut);
              _pickupBlendTarget.y += Math.sin(smOut * Math.PI) * 1.1;
              rideCameraPos.lerp(_pickupBlendTarget, 1 - Math.exp(-9 * delta));
            }

            if (
              !userLookedDuringRide &&
              !isDragging &&
              document.pointerLockElement !== canvasEl &&
              !gyroEnabledRef.current
            ) {
              if (totalU < 0.78) {
                activeSanta.getWorldPosition(_santaPos);
                _toSanta.subVectors(_santaPos, rideCameraPos);
                const horiz = Math.max(0.01, Math.hypot(_toSanta.x, _toSanta.z));
                targetYaw = Math.atan2(-_toSanta.x, -_toSanta.z);
                targetPitch = THREE.MathUtils.clamp(Math.atan2(_toSanta.y + 0.55, horiz), -0.45, 0.92);
              } else {
                targetYaw = 0;
                targetPitch = 0.28;
              }
            }
          } else {
            rideCameraPos.x = THREE.MathUtils.damp(rideCameraPos.x, _seatPos.x, 12, delta);
            rideCameraPos.y = THREE.MathUtils.damp(rideCameraPos.y, _seatPos.y, 12, delta);
            rideCameraPos.z = THREE.MathUtils.damp(rideCameraPos.z, _seatPos.z, 12, delta);

            if (
              !userLookedDuringRide &&
              !isDragging &&
              document.pointerLockElement !== canvasEl &&
              !gyroEnabledRef.current &&
              (rideStageNow === 'park_tour' ||
                rideStageNow === 'ascending' ||
                rideStageNow === 'ascending_upper' ||
                rideStageNow === 'ascending_star' ||
                rideStageNow === 'descending')
            ) {
              activeSanta.getForwardYawPitch(_fwdYawPitch);
              targetYaw = _fwdYawPitch.yaw;
              const climbingOutRoof =
                rideStageNow === 'park_tour' &&
                camera.position.z < -47.0 &&
                camera.position.y < 14.5;
              targetPitch = climbingOutRoof
                ? 0.34
                : rideStageNow === 'park_tour'
                  ? THREE.MathUtils.clamp(_fwdYawPitch.pitch - 0.1, -0.42, 0.35)
                  : rideStageNow === 'ascending' || rideStageNow === 'ascending_star'
                    ? THREE.MathUtils.clamp(_fwdYawPitch.pitch + 0.08, 0.05, 0.42)
                    : rideStageNow === 'ascending_upper'
                      ? THREE.MathUtils.clamp(_fwdYawPitch.pitch + 0.06, 0.08, 0.42)
                      : THREE.MathUtils.clamp(_fwdYawPitch.pitch - 0.08, -0.48, 0.2);
            }
          }

          playerPos.copy(rideCameraPos);
          camera.position.copy(rideCameraPos);
        }

        // Dynamic FOV thrill cue during scenic flight, Express Train & Telescope zoom
        const portraitSkyBoost =
          (rideStageNow !== 'idle' || inTrainViewNow) && camera.aspect < 0.85
            ? THREE.MathUtils.clamp((0.85 - camera.aspect) * 20, 0, 8)
            : 0;
        const desiredFov = inSnowGlobeNow
          ? 56
          : telescopeActive
            ? 24
            : trainStageNow === 'train_ride' || trainStageNow === 'train_return_ride'
              ? 73 + portraitSkyBoost
              : rideStageNow === 'park_tour' ||
                    rideStageNow === 'ascending' ||
                    rideStageNow === 'ascending_upper' ||
                    rideStageNow === 'ascending_star'
                  ? 73 + portraitSkyBoost
                  : rideStageNow === 'aurora_2027' ||
                      rideStageNow === 'upper_greeting' ||
                      rideStageNow === 'star_summit' ||
                      rideStageNow === 'descending'
                    ? 70 + portraitSkyBoost
                    : 68;
        const nextFov = THREE.MathUtils.damp(camera.fov, desiredFov, telescopeActive ? 6.5 : 3.0, delta);
        if (Math.abs(nextFov - camera.fov) > 0.02) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }

        if (targetYaw !== null && targetPitch !== null) {
          let diff = ((targetYaw - yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (diff < -Math.PI) diff += Math.PI * 2;
          const smoothYawTarget = yaw + diff;
          yaw = THREE.MathUtils.damp(yaw, smoothYawTarget, 5.2, delta);
          pitch = THREE.MathUtils.damp(pitch, targetPitch, 5.2, delta);

          if (Math.abs(diff) < 0.015 && Math.abs(targetPitch - pitch) < 0.015) {
            targetYaw = null;
            targetPitch = null;
          }
        }

        if (!exploringRef.current && !reducedMotion && !quietModeRef.current && rideStageNow === 'idle') {
          yaw = Math.sin(elapsed * 0.14) * 0.25;
        }

        if (inSnowGlobeNow) {
          camera.lookAt(_globeCenter);
        } else {
          camera.rotation.set(pitch, yaw, 0, 'YXZ');
        }

        telemetryAccumulator += delta;
        if (telemetryAccumulator >= 0.16) {
          telemetryAccumulator = 0;
          callbacksRef.current.onAudioZonesUpdate?.({ ..._audioZonesBuf });
          const deg = Math.round(((THREE.MathUtils.radToDeg(-yaw) % 360) + 360) % 360);
          const dist = Math.round(Math.hypot(playerPos.x, playerPos.z) * 10) / 10;
          activeSanta.getWorldPosition(_santaPos);
          _toSanta.subVectors(_santaPos, playerPos).normalize();
          camera.getWorldDirection(_camFwd);
          const santaVisibleOverhead = _camFwd.dot(_toSanta) > 0.72;
          const santaPhaseNow = activeSanta.getPhase();
          const nearDoorNow = rideStageNow === 'idle' && activeWorld.isPlayerNearDoor(playerPos);
          const nearGiantNow = rideStageNow === 'idle' && activeWorld.isPlayerNearGiantGift(playerPos);
          const doorOpenNow = activeWorld.isDoorOpen();
          const giantOpenedNow = activeWorld.isGiantGiftOpened();
          const nearMysteryNow =
            rideStageNow === 'idle' && activeWorld.isPlayerNearMysteryGift(playerPos);
          const nearSnowballNow =
            rideStageNow === 'idle' && activeWorld.isPlayerNearSnowballGame(playerPos);
          const nearWishWallNow =
            rideStageNow === 'idle' && activeWorld.isPlayerNearWishWall(playerPos);
          let nearReindeerNow =
            rideStageNow === 'idle' &&
            Math.hypot(playerPos.x - 12.5, playerPos.z - 11.5) <= 5.8;
          if (!nearReindeerNow && rideStageNow === 'idle' && santaPhaseNow === 'landed') {
            activeSanta.getLeadReindeerWorldPos(_sleighDeerPos);
            nearReindeerNow =
              Math.hypot(playerPos.x - _sleighDeerPos.x, playerPos.z - _sleighDeerPos.z) <= 6.0;
          }

          const nearGoldenGift =
            rideStageNow === 'idle' ? activeWorld.findNearestUncollectedGift(playerPos, 4.4) : null;
          const nearBellNow =
            rideStageNow === 'idle' && !insideRoomNow && activeWorld.isNearTreeBell(playerPos, 7.4);
          const nearPostOfficeNow =
            rideStageNow === 'idle' && !inSnowGlobeNow && activeWorld.isPlayerNearPostOffice(playerPos);
          const nearTelescopeNow =
            rideStageNow === 'idle' && !inSnowGlobeNow && activeWorld.isPlayerNearTelescope(playerPos);
          const nearFireplaceNow =
            rideStageNow === 'idle' && !inSnowGlobeNow && activeWorld.isPlayerNearFireplace(playerPos);
          const nearClockTowerNow =
            rideStageNow === 'idle' && !inSnowGlobeNow && activeWorld.isPlayerNearClockTower(playerPos);
          const nearCocoaStallNow =
            rideStageNow === 'idle' && !inSnowGlobeNow && activeWorld.isPlayerNearCocoaStall(playerPos);
          const nearSleighPortalNow =
            rideStageNow === 'idle' &&
            !inSnowGlobeNow &&
            sleighPortalUnlockedRef.current &&
            activeWorld.isPlayerNearSleighPortal(playerPos);
          const nearWorkshopTerminalNow =
            rideStageNow === 'idle' &&
            !inSnowGlobeNow &&
            activeWorld.isPlayerNearWorkshopTerminal(playerPos);
          const constellationProg = activeWorld.getConstellationProgress();
          const candyCountNow = activeWorld.getCandyCanesCollectedCount();

          callbacksRef.current.onTelemetry({
            headingDeg: deg,
            distanceFromTree: dist,
            santaVisibleOverhead,
            santaPhase: santaPhaseNow,
            inGiftRoom: insideRoomNow,
            nearSecretDoor: nearDoorNow,
            secretDoorOpen: doorOpenNow,
            nearGiantGift: nearGiantNow,
            giantGiftOpened: giantOpenedNow,
            sleighRideStage: rideStageNow,
            onIceRink: onIceNow,
            nearMysteryGift: nearMysteryNow,
            mysteryGiftOpenedToday: mysteryOpenedToday,
            mysteryPerkActive,
            nearSnowballGame: nearSnowballNow,
            nearWishWall: nearWishWallNow,
            nearReindeerFeed: nearReindeerNow,
            treatsFedCount,
            nearGoldenGiftLabel: nearGoldenGift?.label,
            nearTreeBell: nearBellNow,
            nearPostOffice: nearPostOfficeNow,
            nearTelescope: nearTelescopeNow,
            nearFireplace: nearFireplaceNow,
            nearClockTower: nearClockTowerNow,
            clockCelebrating: activeWorld.isClockCelebrating(),
            nearCocoaStall: nearCocoaStallNow,
            cocoaWarmthActive: activeWorld.isCocoaWarmthActive(),
            nearSleighPortal: nearSleighPortalNow,
            sleighPortalUnlocked: sleighPortalUnlockedRef.current,
            nearWorkshopTerminal: nearWorkshopTerminalNow,
            coldFrostLevel: Math.round(coldFrostLevel * 100) / 100,
            acousticZone: currentAcousticZone,
            moodState: currentMoodState,
            constellationProgress: constellationProg.count,
            constellationComplete: constellationProg.complete,
            telescopeActive,
            snowGlobeActive: inSnowGlobeNow,
            niceCertified,
            candyCanesCollected: candyCountNow,
            totalCandyCanes: 7,
            candyMastered: candyMasteredRef.current || candyCountNow >= 7,
            trainPalaceStage: trainStageNow,
            nearTrainBoard:
              rideStageNow === 'idle' &&
              activeWorld.northPoleTrainPalace.isPlayerNearTrainBoard(playerPos),
            nearTrainReturn:
              rideStageNow === 'idle' &&
              (activeWorld.northPoleTrainPalace.isPlayerNearReturnTrain(playerPos) ||
                cinemaStageNow === 'outside_gate' ||
                cinemaStageNow === 'foyer_open'),
            nearMovieHallPlatform:
              trainStageNow === 'movie_hall_stop' || trainStageNow === 'movie_hall_docked',
            starCollected: activeWorld.isSkyStarCollected(),
            treeStarPlaced: activeWorld.isTreeStarPlaced(),
            giftRoomRoofOpen: activeWorld.isRoofOpen(),
            nearSecretClue:
              rideStageNow === 'idle' &&
              !inSnowGlobeNow &&
              !insideRoomNow &&
              activeWorld.isPlayerNearSecretClue(playerPos),
            nearTimeCapsule:
              rideStageNow === 'idle' &&
              !inSnowGlobeNow &&
              !insideRoomNow &&
              activeWorld.isPlayerNearTimeCapsule(playerPos),
            timeCapsuleSealed: timeCapsuleSealedRef.current,
            timeCapsuleUnlocked: timeCapsuleUnlockedRef.current,
            sleighDropActive: activeWorld.getSleighDropState().active,
            sleighDropHits: activeWorld.getSleighDropState().hits,
            sleighDropGoal: activeWorld.getSleighDropState().goal,
            carillonMatchedCount: activeWorld.getCarillonMatchedCount(),
            resolvedSkyMood: resolvedSkyMoodNow,
            nearCinemaTicketKiosk:
              inCinemaActiveNow && activeWorld.cinemaTheater.isPlayerNearTicketKiosk(playerPos),
            cinemaStage: cinemaStageNow,
            nearCinemaGate:
              inCinemaActiveNow && activeWorld.cinemaTheater.isPlayerNearGate(playerPos),
            cinemaDoorOpen:
              inCinemaActiveNow && activeWorld.cinemaTheater.isDoorOpen(),
            nearAssignedSeat:
              inCinemaActiveNow && activeWorld.cinemaTheater.isPlayerNearAssignedSeat(playerPos),
            activeCinemaSeatIndex: activeWorld.cinemaTheater.getActiveSeatInfo().index,
            activeCinemaSeatLabel: activeWorld.cinemaTheater.getActiveSeatInfo().label,
            nearLuckyChest:
              rideStageNow === 'idle' &&
              !inSnowGlobeNow &&
              !insideRoomNow &&
              !inCinemaActiveNow &&
              activeWorld.isPlayerNearLuckyChest(playerPos),
            luckyChestReady: luckyChestReadyRef.current,
            cameraHeightMode: cameraHeightModeRef.current,
          });
          if (exploringRef.current && callbacksRef.current.onRadarUpdate) {
            activeWorld.fillRadarData(radarGiftsBuf, radarLettersBuf, radarDropBuf);
            callbacksRef.current.onRadarUpdate({
              playerX: playerPos.x,
              playerZ: playerPos.z,
              headingDeg: deg,
              gifts: radarGiftsBuf.map((g) => ({ ...g })),
              letterDrops: radarLettersBuf.map((l) => ({ ...l })),
              secretDoorUnlocked: activeWorld.isDoorUnlocked(),
              inGiftRoom: insideRoomNow,
              santaDrop: { ...radarDropBuf },
              santa: {
                x: _santaPos.x,
                z: _santaPos.z,
                phase: santaPhaseNow,
              },
            });
          }
        }

        renderer.render(scene, camera);

        renderFailureCount = 0;
      } catch (renderErr) {
        if (renderer.getContext()?.isContextLost?.()) {
          isContextCurrentlyLost = true;
          setContextLost(true);
          return;
        }
        renderFailureCount += 1;
        console.warn('[ParkVRCanvas] Frame render warning:', renderErr);
        if (renderFailureCount >= 3) {
          setWebglFailed(true);
          callbacksRef.current.onSceneError?.(
            '3D renderer paused after a graphics error — tap Retry 3D.',
          );
          return;
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    resumeLoopOnRestore = () => {
      renderFailureCount = 0;
      try {
        const w = Math.max(1, container.clientWidth || window.innerWidth);
        const h = Math.max(1, container.clientHeight || window.innerHeight);
        renderer.setPixelRatio(resolvePixelRatioForTier(currentQualityTier));
        renderer.setSize(w, h);
        textures?.refreshTextures();
        activeWorld.cinemaTheater.refreshTextures();
        try {
          envTarget?.dispose();
          const pmrem = new THREE.PMREMGenerator(renderer);
          envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
          scene.environment = envTarget.texture;
          pmrem.dispose();
        } catch {
          // Optional environment map refresh
        }
      } catch (restoreErr) {
        console.warn('[ParkVRCanvas] Context restore rebind warning:', restoreErr);
      }
      setContextLost(false);
      setWebglFailed(false);
      clock.getDelta();
      if (!disposed && !pausedRef.current) {
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          cancelAnimationFrame(frameId);
          frameId = requestAnimationFrame(tick);
        }
      }
    };

    if (gyroEnabled && typeof DeviceOrientationEvent === 'undefined') {
      callbacksRef.current.onGyroFallback('Device orientation sensor unavailable on this browser.');
    }

    // Position camera cleanly before any initial render
    camera.position.copy(playerPos);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');

    if (
      latestAdminJumpPropRef.current &&
      latestAdminJumpPropRef.current.id !== adminSceneJumpRef.current
    ) {
      adminSceneJumpRef.current = latestAdminJumpPropRef.current.id;
      controlActionRef.current.jumpToAdminTarget(latestAdminJumpPropRef.current.target);
    }

    const restoreCinemaStage = cinemaStagePropRef.current;
    if (
      latestCinemaEnterRef.current > handledCinemaEnterRef.current ||
      restoreCinemaStage !== 'inactive'
    ) {
      handledCinemaEnterRef.current = latestCinemaEnterRef.current;
      controlActionRef.current.triggerEnterCinemaTheater();
      const canRestoreInsideHall =
        hasCinemaHallAccessRef.current || movieTicketOwnedRef.current;
      if (restoreCinemaStage === 'foyer_open' && canRestoreInsideHall) {
        activeWorld.cinemaTheater.openGateAndDoors();
        prevCinemaStage = 'foyer_open';
        const standPose = activeWorld.cinemaTheater.getStandUpPose(_seatPos);
        playerPos.copy(_seatPos);
        camera.position.copy(_seatPos);
        yaw = standPose.yaw;
        pitch = standPose.pitch;
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        callbacksRef.current.onCinemaStageChange?.('foyer_open');
      } else if (
        (restoreCinemaStage === 'seated_loading' || restoreCinemaStage === 'watching') &&
        canRestoreInsideHall
      ) {
        activeWorld.cinemaTheater.openGateAndDoors();
        activeWorld.cinemaTheater.setStage(restoreCinemaStage);
        prevCinemaStage = restoreCinemaStage;
        const seatPose = activeWorld.cinemaTheater.getSeatCameraPose(_seatPos);
        playerPos.copy(_seatPos);
        camera.position.copy(_seatPos);
        yaw = seatPose.yaw;
        pitch = seatPose.pitch;
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        callbacksRef.current.onCinemaStageChange?.(restoreCinemaStage);
      } else if (restoreCinemaStage !== 'outside_gate') {
        callbacksRef.current.onCinemaStageChange?.('outside_gate');
      }
    }

    // Run one world update & initial render with finalized camera/scene state
    camera.position.copy(playerPos);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    try {
      activeWorld.update(
        0,
        0.016,
        reducedMotion,
        activeSanta.getPhase(),
        exploringRef.current,
        playerPos,
        finaleIntensity,
        camera.position,
        mysteryPerkActive,
        _santaPos,
        0,
        0,
        0,
      );
      renderer.render(scene, camera);
    } catch {
      // Allow loop or fallback handler to take over gracefully
    }
    isWebglReadyRef.current = true;
    sfx.setEnabled(Boolean(sfxEnabledRef.current && !quietModeRef.current));
    if (retroWireframeRef.current) {
      applyRetroWireframeMode(true);
    }
    emitRadarNow();
    callbacksRef.current.onSceneReady?.();

    const onVisibilityChange = () => {
      isDocumentHidden = document.hidden;
      if (isDocumentHidden) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      } else if (!disposed && !pausedRef.current && !isContextCurrentlyLost) {
        clock.getDelta();
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          cancelAnimationFrame(frameId);
          frameId = requestAnimationFrame(tick);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (!pausedRef.current && !isContextCurrentlyLost && !isDocumentHidden) {
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      isWebglReadyRef.current = false;
      controlActionRef.current = null;
      if (autoReturnAfterStarTimer !== null) {
        window.clearTimeout(autoReturnAfterStarTimer);
        autoReturnAfterStarTimer = null;
      }
      cancelAnimationFrame(initResizeRaf);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      reducedMotionQuery.removeEventListener('change', onReducedChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('pointerlockchange', onLockChange);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      canvasEl.removeEventListener('touchstart', onCanvasTouchStart);
      canvasEl.removeEventListener('touchmove', onCanvasTouchMove);
      canvasEl.removeEventListener('gesturestart', onGestureStart);

      if (document.pointerLockElement === canvasEl) {
        try {
          document.exitPointerLock?.();
        } catch {
          // Ignore exitPointerLock error
        }
      }

      if (sessionGhostWaypoints.length >= 2) {
        callbacksRef.current.onGhostTrailSnapshot?.([...sessionGhostWaypoints]);
      }
      activeWorld.dispose();
      activeSanta.dispose();
      activeFireworks.dispose();
      sfx.dispose();
      textures?.dispose();
      lanternFrameGeo.dispose();
      lanternCoreGeo.dispose();
      lanternCapGeo.dispose();
      lanternFrameMat.dispose();
      lanternCoreMat.dispose();
      envTarget?.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [walkInputRef, retryCount]);

  return (
    <div className="relative w-full h-full bg-[#060b16] touch-none select-none overflow-hidden">
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-0 touch-none" />

      {(contextLost || webglFailed) && (
        <div
          role="status"
          className="absolute inset-0 flex flex-col items-center justify-center px-4 pt-16 pb-32 sm:px-6 sm:pt-20 sm:pb-32 text-center bg-[radial-gradient(circle_at_50%_26%,rgba(251,191,36,0.2),transparent_50%),radial-gradient(circle_at_80%_75%,rgba(125,211,252,0.12),transparent_48%),#060b16] text-[#f8fafc] z-10 overflow-y-auto"
        >
          <div className="rf-glass-panel rf-spatial-card rf-modal-enter my-auto w-full max-w-md rounded-[28px] border-[#fbbf24]/28 p-5 sm:p-7 space-y-4">
            <div className="rf-gel-orb mx-auto flex h-13 w-13 items-center justify-center rounded-full border-[#fbbf24]/45">
              {cinemaStageProp === 'outside_gate' || cinemaStageProp === 'foyer_open' ? (
                <Film className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
              ) : (
                <Sparkles className="h-5 w-5 text-[#7dd3fc]" aria-hidden="true" />
              )}
            </div>

            {webglFailed && cinemaStageProp === 'outside_gate' ? (
              <>
                <div className="space-y-1.5">
                  <p className="font-display text-xl sm:text-2xl font-bold">
                    {cinemaVenueName} · Gate
                  </p>
                  <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                    Now Featuring <span className="font-semibold text-[#fde68a]">{cinemaMovieTitle}</span>.
                    Scan your Movie Ticket at the entrance gate to open the theater doors.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (movieTicketOwned) {
                        callbacksRef.current.onCinemaStageChange?.('foyer_open');
                      } else {
                        callbacksRef.current.onTicketGateDenied?.();
                      }
                    }}
                    className="rf-cta-luminous inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] via-[#f59e0b] to-[#34d399] px-5 py-2 text-xs sm:text-sm font-bold text-[#050814]"
                  >
                    <Ticket className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {movieTicketOwned
                        ? 'Scan Ticket & Open Theater Doors'
                        : 'Scan Movie Ticket at Gate'}
                    </span>
                  </button>
                  {(onOpenTicketWalletFallback || onCinemaBoothSelected) && (
                    <button
                      type="button"
                      onClick={onOpenTicketWalletFallback || onCinemaBoothSelected}
                      className="rf-control-btn inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/15 px-4 py-2 text-xs font-semibold text-[#fde68a]"
                    >
                      <Ticket className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                      <span>
                        {movieTicketOwned
                          ? 'View Active Movie Ticket'
                          : 'Movie Hall Box Office · Buy Ticket'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => callbacksRef.current.onCinemaStageChange?.('inactive')}
                    className="rf-control-btn inline-flex min-h-[40px] w-full items-center justify-center rounded-full px-4 py-2 text-xs font-medium text-[#cbd5e1]"
                  >
                    Back to Park View
                  </button>
                </div>
              </>
            ) : webglFailed && cinemaStageProp === 'foyer_open' ? (
              <>
                <div className="space-y-1.5">
                  <p className="font-display text-xl sm:text-2xl font-bold text-[#a7f3d0]">
                    Theater Doors Open · VIP Hall
                  </p>
                  <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                    Reserved seat <span className="font-semibold text-[#fde68a]">{cinemaSeatLabel}</span> is ready.
                    Sit down to dim the lights and start your screening.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!hasCinemaHallAccessRef.current && !movieTicketOwnedRef.current) {
                        callbacksRef.current.onCinemaStageChange?.('outside_gate');
                        callbacksRef.current.onTicketGateDenied?.();
                        return;
                      }
                      if (fallbackCinemaTimerRef.current !== null) {
                        window.clearTimeout(fallbackCinemaTimerRef.current);
                      }
                      const delayMs = cinemaMiniLoadingEnabledRef.current
                        ? Math.round(cinemaMiniLoadingDurationRef.current * 1000)
                        : 50;
                      callbacksRef.current.onCinemaStageChange?.('seated_loading');
                      fallbackCinemaTimerRef.current = window.setTimeout(() => {
                        fallbackCinemaTimerRef.current = null;
                        callbacksRef.current.onCinemaStageChange?.('watching');
                      }, delayMs);
                    }}
                    className="rf-cta-luminous inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#34d399] via-[#7dd3fc] to-[#fbbf24] px-5 py-2 text-xs sm:text-sm font-bold text-[#050814]"
                  >
                    <Film className="h-4 w-4" aria-hidden="true" />
                    <span>Take VIP Seat &amp; Start Movie</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => callbacksRef.current.onCinemaStageChange?.('inactive')}
                    className="rf-control-btn inline-flex min-h-[40px] w-full items-center justify-center rounded-full px-4 py-2 text-xs font-medium text-[#cbd5e1]"
                  >
                    Exit Theater
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <p className="font-display text-xl sm:text-2xl font-bold">
                    {webglFailed ? 'Cozy Fallback Park View' : '3D Graphics Context Paused'}
                  </p>
                  <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                    {webglFailed
                      ? 'WebGL 3D acceleration is restricted in this browser view. Collect falling Golden Coins, redeem your Movie Ticket, enter the Theater, or retry 3D.'
                      : 'Your browser temporarily paused the WebGL canvas. Tap Retry 3D or restore the tab to resume exploring.'}
                  </p>
                </div>

                {webglFailed && (
                  <div className="rf-gel-well rounded-[22px] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#fde68a]">
                        <Coins className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                        <span>Sky Golden Coins</span>
                      </span>
                      <span className="font-mono-num font-bold text-[#a7f3d0]">
                        {coinsBalance} / {cinemaCoinCost}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {onCoinCollected && (
                        <button
                          type="button"
                          onClick={onCoinCollected}
                          className="rf-control-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/16 px-3.5 text-xs font-semibold text-[#fde68a]"
                        >
                          <Coins className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                          <span>Catch Coin (+1)</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => callbacksRef.current.onCinemaStageChange?.('outside_gate')}
                      className="rf-control-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border-[#7dd3fc]/45 bg-[#7dd3fc]/14 px-4 text-xs font-semibold text-[#bae6fd]"
                    >
                      <Film className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Enter Movie Theater Hall</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setWebglFailed(false);
                    setContextLost(false);
                    setRetryCount((c) => c + 1);
                  }}
                  className="rf-cta-luminous inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Retry 3D View</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
