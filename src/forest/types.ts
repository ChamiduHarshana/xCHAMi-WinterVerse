import type React from 'react';
import type { ExperienceMode, WalkInputState } from '../park/types';

export type ForestBossPhase = 'idle' | 'phase1' | 'phase2' | 'phase3' | 'defeated';

export type ForestBossDifficulty = 'standard' | 'arcade' | 'hardcore';

export type ForestCompassTargetKind = 'star' | 'boss' | 'crate' | 'candy';

export interface ForestCompassMarker {
  id: string;
  label: string;
  kind: ForestCompassTargetKind;
  x: number;
  z: number;
  distanceM: number;
  signedDeltaDeg: number;
  color: string;
  active: boolean;
}

export interface ForestQuestTelemetry {
  playerX: number;
  playerZ: number;
  headingDeg: number;
  nearestLandmark: string;
  zoneName: string;
  discoveredCount: number;
  totalLandmarks: number;
  milkBottles: number;
  maxMilkBottles: number;
  unlimitedMilk: boolean;
  lowAmmoPulse: boolean;
  chargeRatio: number;
  dashReady: boolean;
  dashCooldownPct: number;
  isDashing: boolean;
  comboStreak: number;
  bestCombo: number;
  score: number;
  playerHp: number;
  maxPlayerHp: number;
  greenCandiesCollected: number;
  totalGreenCandies: number;
  enemiesDefeated: number;
  totalEnemies: number;
  isDefeated: boolean;
  lowHpWarning: boolean;
  damageFlashKey: number;
  healFlashKey: number;
  shotsFired: number;
  cratesCollected: number;
  totalCrates: number;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: ForestBossPhase;
  bossDifficulty: ForestBossDifficulty;
  bossEngaged: boolean;
  bossSoakPct: number;
  bossStaggered: boolean;
  milkSoftenedSec: number;
  bossTelegraphWarning: string | null;
  distanceToBossM: number;
  starDescended: boolean;
  starCollected: boolean;
  nearStarPickup: boolean;
  nearCampfireHeal: boolean;
  elapsedSec: number;
  compassMarkers: ForestCompassMarker[];
  activeObjectiveText: string;
}

export interface ForestVictorySummary {
  completionTimeSec: number;
  milkRemaining: number;
  shotsFired: number;
  cratesCollected: number;
  greenCandiesCollected: number;
  enemiesDefeated: number;
  bestCombo: number;
  score: number;
  landmarksDiscovered: number;
  totalLandmarks: number;
  coinsAwarded: number;
  newHeroBadge: boolean;
  bestTimeSec: number | null;
  bossDifficulty: ForestBossDifficulty;
}

export interface ForestQuestCanvasProps {
  isPaused?: boolean;
  qualityMode: 'auto' | 'smooth' | 'high' | 'ultra';
  sfxEnabled: boolean;
  sfxVolume: number;
  bossDifficulty?: ForestBossDifficulty;
  walkInputRef: React.MutableRefObject<WalkInputState>;
  chargeHoldRef: React.MutableRefObject<boolean>;
  shootTrigger: number;
  dashTrigger: number;
  jumpTrigger: number;
  collectStarTrigger: number;
  resetQuestTrigger: number;
  refillMilkTrigger: number;
  grantGreenCandyTrigger?: number;
  setPlayerHpRequest?: { id: number; hp: number } | null;
  teleportBossArenaTrigger: number;
  setBossHpRequest: { id: number; hpPct: number } | null;
  unlimitedMilk: boolean;
  retryWebglTrigger: number;
  pointerLockTrigger: number;
  onSceneReady: () => void;
  onSceneError: (msg: string) => void;
  onQualityResolved?: (tier: 'smooth' | 'high' | 'ultra') => void;
  onTelemetry: (t: ForestQuestTelemetry) => void;
  onFpsSample?: (fps: number) => void;
  onPointerLockChange?: (locked: boolean) => void;
  onEventToast?: (msg: string) => void;
  onDuckSong?: (durationMs?: number) => void;
  onVictory: (summary: ForestVictorySummary) => void;
  onExitToPark?: () => void;
  onReturnHome?: () => void;
}

export interface ForestQuestHUDProps {
  telemetry: ForestQuestTelemetry;
  fps: number;
  resolvedQuality: 'smooth' | 'high' | 'ultra';
  activeMode: ExperienceMode;
  coinsBalance: number;
  heroBadgeUnlocked: boolean;
  isAdminMode: boolean;
  isPaused: boolean;
  songIsPlaying: boolean;
  songVolumePct: number;
  victorySummary: ForestVictorySummary | null;
  pointerLocked: boolean;
  eventToast: string | null;
  walkInputRef: React.MutableRefObject<WalkInputState>;
  chargeHoldRef: React.MutableRefObject<boolean>;
  onSwitchMode: (mode: ExperienceMode) => void;
  onTogglePause: () => void;
  onShootMilk: () => void;
  onDash: () => void;
  onJump: () => void;
  onCollectStar: () => void;
  onCoinRefillMilk: () => void;
  onReplayQuest: () => void;
  onReturnParkWithStar: () => void;
  onReturnHome: () => void;
  onOpenSettings: () => void;
  onOpenAdminPanel?: () => void;
  onToggleSong: () => void;
  onTogglePointerLock: () => void;
}
