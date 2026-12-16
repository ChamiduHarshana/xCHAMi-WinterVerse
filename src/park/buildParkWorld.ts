import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import { buildLivelyAttractions } from './buildLivelyAttractions';
import { buildMagicMoments } from './buildMagicMoments';
import { buildWinterCastle } from './buildWinterCastle';
import { buildLetterDrops, type LetterCollectResult } from './buildLetterDrops';
import { buildSecretGiftRoom } from './buildSecretGiftRoom';
import { buildAuroraFinale } from './buildAuroraFinale';
import { buildInteractiveExtras, type VipInviteWish } from './buildInteractiveExtras';
import {
  buildHolidayDelights,
  type CandyCollectResult,
  type CarillonTriggerResult,
  type SteppingStoneTrigger,
} from './buildHolidayDelights';
import { buildGhostTrail } from './buildGhostTrail';
import { buildStarConstellation, type StarTapResult } from './buildStarConstellation';
import { buildNorthPoleTrainPalace, type NorthPoleTrainPalaceController } from './buildNorthPoleTrainPalace';
import { buildSecretWordClue } from './buildSecretWordClue';
import { buildTimeCapsule } from './buildTimeCapsule';
import {
  buildSleighDropChallenge,
  type SleighDropHitResult,
} from './buildSleighDropChallenge';
import { buildGoldenCoins } from './buildGoldenCoins';
import { buildParkExpansion } from './buildParkExpansion';
import {
  buildCinemaTheaterHall,
  CINEMA_THEATER_WORLD_Z,
  type CinemaTheaterHandle,
} from './buildCinemaTheaterHall';
import {
  resolveAutoSkyMood,
  type ColliderCircle,
  type CreatorGreetingConfig,
  type GhostWaypoint,
  type ParkAmbiencePreset,
  type ParkGreeting,
  type ParkWeatherMode,
  type ParkWish,
  type RadarGiftMarker,
  type RadarLetterMarker,
  type ResolvedQualityTier,
  type ResolvedSkyMood,
  type SantaFlightPhase,
  type SkyAmbience,
} from './types';

export interface ParkWorldHandle {
  colliders: ColliderCircle[];
  interactiveObjects: THREE.Object3D[];
  constellationTargets: THREE.Object3D[];
  parkMaxRadius: number;
  groundHeightAt: (x: number, z: number) => number;
  isOnIceRink: (x: number, z: number) => boolean;
  clampPlayerPosition: (pos: THREE.Vector3) => void;
  collectGift: (giftId: string) => THREE.Vector3 | null;
  findNearestUncollectedGift: (pos: THREE.Vector3, maxDist?: number) => { id: string; label: string } | null;
  resetGiftHunt: () => void;
  triggerBellSparkle: (bellObject: THREE.Object3D, hitPos: THREE.Vector3) => void;
  isNearTreeBell: (pos: THREE.Vector3, maxDist?: number) => boolean;
  ringNearestBell: (pos: THREE.Vector3) => { bellIndex: number; pos: THREE.Vector3 } | null;
  setSkyAmbience: (mode: SkyAmbience) => void;
  setAmbiencePreset: (preset: ParkAmbiencePreset) => void;
  setWeatherMode: (mode: ParkWeatherMode) => void;
  setParticleDensityScale: (scale: number) => void;
  getWeatherFogMultiplier: () => number;
  setSnowIntensityMultiplier: (multiplier: number) => void;
  setFestiveLightingBoost: (boost: boolean) => void;
  setQualityTier: (tier: ResolvedQualityTier) => void;
  startTreeCelebration: () => void;
  setGreeting: (greeting: ParkGreeting | null) => void;
  setCreatorGreeting: (config: CreatorGreetingConfig) => void;
  releaseWishLantern: (origin: THREE.Vector3, forward: THREE.Vector3) => THREE.Vector3;
  triggerSantaDrop: (santaWorldPos: THREE.Vector3, playerPos: THREE.Vector3) => boolean;
  collectSantaDrop: () => { pos: THREE.Vector3; message: string } | null;
  checkSantaDropProximity: (playerPos: THREE.Vector3) => { pos: THREE.Vector3; message: string } | null;
  hasActiveSantaDrop: () => boolean;
  // SANTA Letter Drop & Castle Secret Gift Room methods
  collectLetterDrop: (id: string) => LetterCollectResult | null;
  checkLetterDropProximity: (playerPos: THREE.Vector3) => LetterCollectResult | null;
  triggerNextLetterFromSanta: (santaWorldPos: THREE.Vector3) => string | null;
  getNearestLetterHint: (playerPos: THREE.Vector3) => { letter: string; x: number; z: number; dist: number } | null;
  hasPendingLetterDrops: () => boolean;
  setLetterCollectedSlots: (slots: boolean[]) => void;
  setVisitorName: (name: string) => void;
  openSecretDoor: () => boolean;
  openGiantGift: () => boolean;
  isDoorUnlocked: () => boolean;
  isDoorOpen: () => boolean;
  isGiantGiftOpened: () => boolean;
  isRoofOpen: () => boolean;
  collectSkyStar: () => THREE.Vector3 | null;
  isSkyStarCollected: () => boolean;
  resetSkyStar: () => void;
  triggerPlaceStarOnTree: (fromPos: THREE.Vector3) => boolean;
  isTreeStarPlaced: () => boolean;
  isTreeStarLevitating: () => boolean;
  resetTreeStar: () => void;
  isPlayerInsideRoom: (pos: THREE.Vector3) => boolean;
  isPlayerNearDoor: (pos: THREE.Vector3) => boolean;
  isPlayerNearGiantGift: (pos: THREE.Vector3) => boolean;
  getDoorWorldPos: () => { x: number; z: number };
  getRoomEntryTarget: () => { x: number; z: number; lookX: number; lookZ: number };
  getCourtyardExitTarget: () => { x: number; z: number; lookX: number; lookZ: number };
  resetCastlePuzzle: () => void;
  // 10 New Interactive Extras
  setMysteryOpenedToday: (opened: boolean) => void;
  openMysteryGiftVisual: () => void;
  isPlayerNearMysteryGift: (pos: THREE.Vector3) => boolean;
  isPlayerNearSnowballGame: (pos: THREE.Vector3) => boolean;
  isPlayerNearWishWall: (pos: THREE.Vector3) => boolean;
  throwSnowball: (origin: THREE.Vector3, direction: THREE.Vector3) => void;
  emitFootSparkle: (x: number, y: number, z: number, colorHex: number) => void;
  updateWishes: (wishes: ParkWish[]) => void;
  triggerCompanionReindeerFeed: () => THREE.Vector3;
  getTrainWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  fillRadarData: (
    giftsOut: RadarGiftMarker[],
    lettersOut: RadarLetterMarker[],
    dropOut: { active: boolean; x: number; z: number },
  ) => void;
  triggerSparkleAt: (pos: THREE.Vector3, colorHex?: number) => void;
  // 10 Additional Polish & Mini-Quest Features
  isPlayerNearPostOffice: (pos: THREE.Vector3) => boolean;
  isPlayerNearFireplace: (pos: THREE.Vector3) => boolean;
  isPlayerNearTelescope: (pos: THREE.Vector3) => boolean;
  isPlayerNearClockTower: (pos: THREE.Vector3) => boolean;
  isPlayerNearCocoaStall: (pos: THREE.Vector3) => boolean;
  isPlayerNearSleighPortal: (pos: THREE.Vector3) => boolean;
  getTelescopeEyepiecePos: (out: THREE.Vector3) => THREE.Vector3;
  collectCandyCaneById: (id: string) => CandyCollectResult | null;
  getCandyCanesCollectedCount: () => number;
  resetCandyCanes: () => void;
  triggerNiceScan: () => { pos: THREE.Vector3 } | null;
  triggerSteppingStoneByIndex: (idx: number) => SteppingStoneTrigger | null;
  triggerClockCelebration: () => { triggered: boolean; pos: THREE.Vector3 };
  isClockCelebrating: () => boolean;
  triggerCocoaWarmth: () => { pos: THREE.Vector3 };
  isCocoaWarmthActive: () => boolean;
  setSleighPortalUnlocked: (unlocked: boolean) => void;
  emitWandSparkle: (pos: THREE.Vector3, isGold?: boolean) => void;
  setSnowGlobeActive: (active: boolean) => void;
  setPostalBoardConfig: (enabled: boolean, imageUrl: string, directLinkUrl: string) => void;
  getPostalBoardWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  triggerSnowSwirl: () => void;
  isPlayerNearWorkshopTerminal: (pos: THREE.Vector3) => boolean;
  tapConstellationStar: (obj: THREE.Object3D) => StarTapResult | null;
  getConstellationProgress: () => { count: number; total: number; complete: boolean };
  setGhostTrailWaypoints: (waypoints: GhostWaypoint[]) => void;
  setSecretWordClue: (word: string) => void;
  getSecretWordClue: () => string;
  isPlayerNearSecretClue: (pos: THREE.Vector3) => boolean;
  getSecretClueWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  // 8 Next-Level Features
  getResolvedSkyMood: () => ResolvedSkyMood;
  setVipInviteWish: (invite: VipInviteWish | null) => void;
  triggerCarillonNote: (noteIndex: number) => CarillonTriggerResult;
  getCarillonMatchedCount: () => number;
  setTimeCapsuleState: (sealed: boolean, unlocked: boolean) => void;
  isPlayerNearTimeCapsule: (pos: THREE.Vector3) => boolean;
  getTimeCapsuleWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  setSleighDropActive: (active: boolean) => void;
  resetSleighDropRun: () => void;
  dropSleighGift: (origin: THREE.Vector3, forwardDir: THREE.Vector3) => boolean;
  getSleighDropState: () => { active: boolean; hits: number; goal: number };
  collectGoldenCoinByIndex: (index: number) => boolean;
  checkGoldenCoinProximity: (playerPos: THREE.Vector3) => boolean;
  triggerCoinShower: (centerPos?: THREE.Vector3) => void;
  isPlayerNearLuckyChest: (playerPos: THREE.Vector3) => boolean;
  setLuckyChestReady: (ready: boolean) => void;
  setLuckyChestEnabled: (enabled: boolean) => void;
  setCoinDropMultiplier: (multiplier: number) => void;
  triggerLuckyChestOpenVisual: () => THREE.Vector3;
  getLuckyChestWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  northPoleTrainPalace: NorthPoleTrainPalaceController;
  cinemaTheater: CinemaTheaterHandle;
  spawnFootprint: (x: number, z: number, headingRad: number) => void;
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    santaPhase?: SantaFlightPhase,
    exploring?: boolean,
    playerPos?: THREE.Vector3,
    finaleIntensity?: number,
    cameraPos?: THREE.Vector3,
    mysteryPerkActive?: boolean,
    santaWorldPos?: THREE.Vector3,
    lookInertiaX?: number,
    lookInertiaY?: number,
    micBreathLevel?: number,
  ) => void;
  dispose: () => void;
}

const GIFT_COLORS = [0xff5a5f, 0x0f766e, 0x1d4ed8, 0xfbbf24, 0x7c3aed, 0x059669];
const RIBBON_COLORS = [0xfde68a, 0xffffff, 0xff5a5f, 0x7dd3fc];
const FAIRY_COLORS = [0xfbbf24, 0xff5a5f, 0x7dd3fc, 0x34d399, 0xe0f2fe];

function createStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function buildWrappedGift(
  w: number,
  h: number,
  d: number,
  boxColor: number,
  ribbonColor: number,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  emissiveHex = 0x000000,
  emissiveIntensity = 0,
  metalness = 0.08,
  roughness = 0.58,
): THREE.Group {
  const group = new THREE.Group();

  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness,
    metalness,
    emissive: emissiveHex,
    emissiveIntensity,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.24,
    metalness: 0.55,
  });
  materials.push(boxMat, ribMat);

  const boxGeo = new THREE.BoxGeometry(w, h, d);
  const lidGeo = new THREE.BoxGeometry(w * 1.05, h * 0.2, d * 1.05);
  const ribAGeo = new THREE.BoxGeometry(w * 1.07, h * 1.03, d * 0.16);
  const ribBGeo = new THREE.BoxGeometry(w * 0.16, h * 1.03, d * 1.07);
  const bowGeo = new THREE.TorusGeometry(Math.min(w, d) * 0.16, Math.min(w, d) * 0.045, 8, 16);
  geometries.push(boxGeo, lidGeo, ribAGeo, ribBGeo, bowGeo);

  const body = new THREE.Mesh(boxGeo, boxMat);
  body.position.y = h * 0.5;

  const lid = new THREE.Mesh(lidGeo, boxMat);
  lid.position.y = h * 0.94;

  const ribA = new THREE.Mesh(ribAGeo, ribMat);
  ribA.position.y = h * 0.52;
  const ribB = new THREE.Mesh(ribBGeo, ribMat);
  ribB.position.y = h * 0.52;

  const bowLeft = new THREE.Mesh(bowGeo, ribMat);
  bowLeft.position.set(-Math.min(w, d) * 0.12, h * 1.08, 0);
  bowLeft.rotation.set(Math.PI * 0.35, 0, Math.PI * 0.25);

  const bowRight = new THREE.Mesh(bowGeo, ribMat);
  bowRight.position.set(Math.min(w, d) * 0.12, h * 1.08, 0);
  bowRight.rotation.set(Math.PI * 0.35, 0, -Math.PI * 0.25);

  group.add(body, lid, ribA, ribB, bowLeft, bowRight);
  return group;
}

interface LampPostAssets {
  ironMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  wreathMat: THREE.MeshStandardMaterial;
  berryMat: THREE.MeshStandardMaterial;
  bulbMat: THREE.MeshBasicMaterial;
  haloMat: THREE.SpriteMaterial;
  baseGeo: THREE.BufferGeometry;
  poleGeo: THREE.BufferGeometry;
  collarGeo: THREE.BufferGeometry;
  armGeo: THREE.BufferGeometry;
  lanternCapGeo: THREE.BufferGeometry;
  lanternGlassGeo: THREE.BufferGeometry;
  bulbGeo: THREE.BufferGeometry;
  wreathGeo: THREE.BufferGeometry;
  bowGeo: THREE.BufferGeometry;
}

function createLampPostAssets(
  textures: ProceduralTextures,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): LampPostAssets {
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x162138,
    roughness: 0.38,
    metalness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.9,
  });
  // Shared non-transmissive warm glowing lantern glass (avoids double opaque-scene render pass!)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.92,
    roughness: 0.16,
    metalness: 0.08,
    transparent: true,
    opacity: 0.82,
  });
  const wreathMat = new THREE.MeshStandardMaterial({
    color: 0x115e46,
    roughness: 0.82,
    metalness: 0.04,
  });
  const berryMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.35,
    metalness: 0.12,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const haloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfef08a,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(ironMat, brassMat, glassMat, wreathMat, berryMat, bulbMat, haloMat);

  const baseGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.55, 10);
  const poleGeo = new THREE.CylinderGeometry(0.065, 0.1, 3.2, 10);
  const collarGeo = new THREE.TorusGeometry(0.12, 0.03, 6, 14);
  const armGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 6);
  const lanternCapGeo = new THREE.ConeGeometry(0.28, 0.26, 6);
  const lanternGlassGeo = new THREE.CylinderGeometry(0.22, 0.15, 0.44, 6);
  const bulbGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const wreathGeo = new THREE.TorusGeometry(0.22, 0.055, 6, 14);
  const bowGeo = new THREE.BoxGeometry(0.14, 0.08, 0.06);
  geometries.push(
    baseGeo,
    poleGeo,
    collarGeo,
    armGeo,
    lanternCapGeo,
    lanternGlassGeo,
    bulbGeo,
    wreathGeo,
    bowGeo,
  );
  return {
    ironMat,
    brassMat,
    glassMat,
    wreathMat,
    berryMat,
    bulbMat,
    haloMat,
    baseGeo,
    poleGeo,
    collarGeo,
    armGeo,
    lanternCapGeo,
    lanternGlassGeo,
    bulbGeo,
    wreathGeo,
    bowGeo,
  };
}

function buildHolidayLampPost(assets: LampPostAssets): THREE.Group {
  const group = new THREE.Group();

  const base = new THREE.Mesh(assets.baseGeo, assets.ironMat);
  base.position.y = 0.275;

  const pole = new THREE.Mesh(assets.poleGeo, assets.ironMat);
  pole.position.y = 2.05;

  const collar = new THREE.Mesh(assets.collarGeo, assets.brassMat);
  collar.position.y = 3.55;
  collar.rotation.x = Math.PI / 2;

  const arm = new THREE.Mesh(assets.armGeo, assets.ironMat);
  arm.position.y = 3.65;
  arm.rotation.z = Math.PI / 2;

  const cap = new THREE.Mesh(assets.lanternCapGeo, assets.ironMat);
  cap.position.y = 4.18;

  const glass = new THREE.Mesh(assets.lanternGlassGeo, assets.glassMat);
  glass.position.y = 3.84;

  const bulb = new THREE.Mesh(assets.bulbGeo, assets.bulbMat);
  bulb.position.y = 3.84;

  const glowHalo = new THREE.Sprite(assets.haloMat);
  glowHalo.position.y = 3.84;
  glowHalo.scale.set(2.55, 2.55, 1);

  const wreath = new THREE.Mesh(assets.wreathGeo, assets.wreathMat);
  wreath.position.set(0, 2.75, 0.11);

  const bow = new THREE.Mesh(assets.bowGeo, assets.berryMat);
  bow.position.set(0, 2.53, 0.16);

  group.add(base, pole, collar, arm, cap, glass, bulb, glowHalo, wreath, bow);
  return group;
}

interface SnowmanAssets {
  snowMat: THREE.MeshStandardMaterial;
  scarfMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
  carrotMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  lowerGeo: THREE.BufferGeometry;
  midGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  scarfGeo: THREE.BufferGeometry;
  tailGeo: THREE.BufferGeometry;
  brimGeo: THREE.BufferGeometry;
  crownGeo: THREE.BufferGeometry;
  hatBandGeo: THREE.BufferGeometry;
  noseGeo: THREE.BufferGeometry;
  coalGeo: THREE.BufferGeometry;
  armGeo: THREE.BufferGeometry;
}

function createSnowmanAssets(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): SnowmanAssets {
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe8f3ff,
    roughness: 0.78,
    metalness: 0.02,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.65,
    metalness: 0.05,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.2,
  });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x452b1a, roughness: 0.88 });
  materials.push(snowMat, scarfMat, hatMat, carrotMat, woodMat);

  const lowerGeo = new THREE.SphereGeometry(0.62, 16, 14);
  const midGeo = new THREE.SphereGeometry(0.45, 14, 12);
  const headGeo = new THREE.SphereGeometry(0.31, 14, 12);
  const scarfGeo = new THREE.TorusGeometry(0.32, 0.07, 8, 16);
  const tailGeo = new THREE.BoxGeometry(0.14, 0.48, 0.06);
  const brimGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14);
  const crownGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.34, 14);
  const hatBandGeo = new THREE.CylinderGeometry(0.245, 0.245, 0.07, 14);
  const noseGeo = new THREE.ConeGeometry(0.045, 0.22, 8);
  const coalGeo = new THREE.SphereGeometry(0.036, 6, 6);
  const armGeo = new THREE.CylinderGeometry(0.024, 0.03, 0.75, 6);
  geometries.push(
    lowerGeo,
    midGeo,
    headGeo,
    scarfGeo,
    tailGeo,
    brimGeo,
    crownGeo,
    hatBandGeo,
    noseGeo,
    coalGeo,
    armGeo,
  );
  return {
    snowMat,
    scarfMat,
    hatMat,
    carrotMat,
    woodMat,
    lowerGeo,
    midGeo,
    headGeo,
    scarfGeo,
    tailGeo,
    brimGeo,
    crownGeo,
    hatBandGeo,
    noseGeo,
    coalGeo,
    armGeo,
  };
}

function buildSnowman(assets: SnowmanAssets): THREE.Group {
  const group = new THREE.Group();

  const lower = new THREE.Mesh(assets.lowerGeo, assets.snowMat);
  lower.position.y = 0.56;
  lower.receiveShadow = true;

  const mid = new THREE.Mesh(assets.midGeo, assets.snowMat);
  mid.position.y = 1.38;

  const head = new THREE.Mesh(assets.headGeo, assets.snowMat);
  head.position.y = 2.02;

  const scarf = new THREE.Mesh(assets.scarfGeo, assets.scarfMat);
  scarf.position.y = 1.74;
  scarf.rotation.x = Math.PI / 2;

  const scarfTail = new THREE.Mesh(assets.tailGeo, assets.scarfMat);
  scarfTail.position.set(0.22, 1.5, 0.28);
  scarfTail.rotation.set(0.25, 0, -0.2);

  const brim = new THREE.Mesh(assets.brimGeo, assets.hatMat);
  brim.position.y = 2.28;
  const crown = new THREE.Mesh(assets.crownGeo, assets.hatMat);
  crown.position.y = 2.46;
  const band = new THREE.Mesh(assets.hatBandGeo, assets.scarfMat);
  band.position.y = 2.34;

  const nose = new THREE.Mesh(assets.noseGeo, assets.carrotMat);
  nose.position.set(0, 2.02, 0.36);
  nose.rotation.x = Math.PI / 2;

  const eyeL = new THREE.Mesh(assets.coalGeo, assets.hatMat);
  eyeL.position.set(-0.1, 2.1, 0.27);
  const eyeR = new THREE.Mesh(assets.coalGeo, assets.hatMat);
  eyeR.position.set(0.1, 2.1, 0.27);
  const btn1 = new THREE.Mesh(assets.coalGeo, assets.hatMat);
  btn1.position.set(0, 1.48, 0.44);
  const btn2 = new THREE.Mesh(assets.coalGeo, assets.hatMat);
  btn2.position.set(0, 1.28, 0.43);

  const armL = new THREE.Mesh(assets.armGeo, assets.woodMat);
  armL.position.set(-0.62, 1.52, 0);
  armL.rotation.z = Math.PI * 0.32;
  const armR = new THREE.Mesh(assets.armGeo, assets.woodMat);
  armR.position.set(0.62, 1.52, 0);
  armR.rotation.z = -Math.PI * 0.32;

  group.add(
    lower,
    mid,
    head,
    scarf,
    scarfTail,
    brim,
    crown,
    band,
    nose,
    eyeL,
    eyeR,
    btn1,
    btn2,
    armL,
    armR,
  );
  return group;
}

interface BenchAssets {
  woodMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  snowMat: THREE.MeshStandardMaterial;
  legGeo: THREE.BufferGeometry;
  seatGeo: THREE.BufferGeometry;
  backGeo: THREE.BufferGeometry;
  snowCapGeo: THREE.BufferGeometry;
}

function createBenchAssets(
  textures: ProceduralTextures,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): BenchAssets {
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0x8f5634,
    roughness: 0.72,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x162138,
    roughness: 0.38,
    metalness: 0.8,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.85 });
  materials.push(woodMat, ironMat, snowMat);

  const legGeo = new THREE.BoxGeometry(0.1, 0.55, 0.62);
  const seatGeo = new THREE.BoxGeometry(2.1, 0.08, 0.56);
  const backGeo = new THREE.BoxGeometry(2.1, 0.44, 0.08);
  const snowCapGeo = new THREE.BoxGeometry(2.06, 0.04, 0.14);
  geometries.push(legGeo, seatGeo, backGeo, snowCapGeo);
  return { woodMat, ironMat, snowMat, legGeo, seatGeo, backGeo, snowCapGeo };
}

function buildParkBench(assets: BenchAssets): THREE.Group {
  const group = new THREE.Group();

  const legL = new THREE.Mesh(assets.legGeo, assets.ironMat);
  legL.position.set(-0.85, 0.275, 0);
  const legR = new THREE.Mesh(assets.legGeo, assets.ironMat);
  legR.position.set(0.85, 0.275, 0);

  const seat = new THREE.Mesh(assets.seatGeo, assets.woodMat);
  seat.position.set(0, 0.52, 0.04);

  const back = new THREE.Mesh(assets.backGeo, assets.woodMat);
  back.position.set(0, 0.88, -0.22);
  back.rotation.x = -0.14;

  const snow = new THREE.Mesh(assets.snowCapGeo, assets.snowMat);
  snow.position.set(0, 1.11, -0.24);

  group.add(legL, legR, seat, back, snow);
  return group;
}

interface CandyCaneAssets {
  caneGeo: THREE.BufferGeometry;
  capBulbGeo: THREE.BufferGeometry;
  collarRingGeo: THREE.BufferGeometry;
}

function createCandyCaneAssets(geometries: THREE.BufferGeometry[]): CandyCaneAssets {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 1.25, 0),
    new THREE.Vector3(0.06, 1.56, 0),
    new THREE.Vector3(0.24, 1.66, 0),
    new THREE.Vector3(0.4, 1.54, 0),
    new THREE.Vector3(0.42, 1.32, 0),
  ]);
  const caneGeo = new THREE.TubeGeometry(curve, 20, 0.085, 8, false);
  const capBulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const collarRingGeo = new THREE.RingGeometry(0.12, 0.34, 16);
  collarRingGeo.rotateX(-Math.PI / 2);
  geometries.push(caneGeo, capBulbGeo, collarRingGeo);
  return { caneGeo, capBulbGeo, collarRingGeo };
}

function buildGlowingCandyCanePost(
  assets: CandyCaneAssets,
  candyMat: THREE.MeshStandardMaterial,
  glowCapMat: THREE.MeshStandardMaterial,
  glowBaseMat: THREE.MeshBasicMaterial,
  haloMat: THREE.SpriteMaterial,
): THREE.Group {
  const group = new THREE.Group();

  const cane = new THREE.Mesh(assets.caneGeo, candyMat);
  const tipGlow = new THREE.Mesh(assets.capBulbGeo, glowCapMat);
  tipGlow.position.set(0.42, 1.28, 0);

  const tipHalo = new THREE.Sprite(haloMat);
  tipHalo.position.set(0.42, 1.28, 0);
  tipHalo.scale.set(0.85, 0.85, 1);

  const baseHalo = new THREE.Mesh(assets.collarRingGeo, glowBaseMat);
  baseHalo.position.y = 0.035;

  group.add(cane, tipGlow, tipHalo, baseHalo);
  return group;
}

interface HolidayArchAssets {
  timberMat: THREE.MeshStandardMaterial;
  garlandMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  redMat: THREE.MeshStandardMaterial;
  bulbMat: THREE.MeshBasicMaterial;
  pillarGeo: THREE.BufferGeometry;
  plinthGeo: THREE.BufferGeometry;
  beamGeo: THREE.BufferGeometry;
  garlandGeo: THREE.BufferGeometry;
  starGeo: THREE.BufferGeometry;
  bulbGeo: THREE.BufferGeometry;
  ribbonGeo: THREE.BufferGeometry;
  archCurve: THREE.CatmullRomCurve3;
}

function createHolidayArchAssets(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): HolidayArchAssets {
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x3f2419,
    roughness: 0.72,
    metalness: 0.08,
  });
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0x0f513d,
    roughness: 0.82,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.25,
    metalness: 0.85,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.45,
    metalness: 0.15,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(timberMat, garlandMat, goldMat, redMat, bulbMat);

  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.24, 4.1, 10);
  const plinthGeo = new THREE.BoxGeometry(0.7, 0.42, 0.7);
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.6, 3.85, 0),
    new THREE.Vector3(-1.4, 4.85, 0),
    new THREE.Vector3(0, 5.2, 0),
    new THREE.Vector3(1.4, 4.85, 0),
    new THREE.Vector3(2.6, 3.85, 0),
  ]);
  const beamGeo = new THREE.TubeGeometry(archCurve, 24, 0.14, 8, false);
  const garlandGeo = new THREE.TubeGeometry(archCurve, 24, 0.22, 8, false);
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.45, 0.2), {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
  });
  starGeo.center();
  const bulbGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const ribbonGeo = new THREE.BoxGeometry(0.32, 0.24, 0.28);
  geometries.push(pillarGeo, plinthGeo, beamGeo, garlandGeo, starGeo, bulbGeo, ribbonGeo);

  return {
    timberMat,
    garlandMat,
    goldMat,
    redMat,
    bulbMat,
    pillarGeo,
    plinthGeo,
    beamGeo,
    garlandGeo,
    starGeo,
    bulbGeo,
    ribbonGeo,
    archCurve,
  };
}

function buildHolidayArch(assets: HolidayArchAssets, haloMat: THREE.SpriteMaterial): THREE.Group {
  const group = new THREE.Group();

  for (const sx of [-2.6, 2.6]) {
    const plinth = new THREE.Mesh(assets.plinthGeo, assets.timberMat);
    plinth.position.set(sx, 0.21, 0);
    const pillar = new THREE.Mesh(assets.pillarGeo, assets.timberMat);
    pillar.position.set(sx, 2.05, 0);
    pillar.castShadow = true;
    const bow = new THREE.Mesh(assets.ribbonGeo, assets.redMat);
    bow.position.set(sx, 3.65, 0.16);
    group.add(plinth, pillar, bow);
  }

  const beam = new THREE.Mesh(assets.beamGeo, assets.timberMat);
  const garland = new THREE.Mesh(assets.garlandGeo, assets.garlandMat);
  garland.position.y = -0.08;

  const star = new THREE.Mesh(assets.starGeo, assets.goldMat);
  star.position.set(0, 5.58, 0);
  const starHalo = new THREE.Sprite(haloMat);
  starHalo.position.set(0, 5.58, 0);
  starHalo.scale.set(2.2, 2.2, 1);

  group.add(beam, garland, star, starHalo);

  for (let i = 0; i <= 8; i++) {
    const pt = assets.archCurve.getPoint(i / 8);
    const bulb = new THREE.Mesh(assets.bulbGeo, assets.bulbMat);
    bulb.position.set(pt.x, pt.y - 0.26, 0.12);
    group.add(bulb);
  }

  return group;
}

function buildNorthPolePostbox(
  textures: ProceduralTextures,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();

  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.34,
    metalness: 0.48,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.85 });
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: textures.northPolePlaque,
    roughness: 0.35,
    metalness: 0.3,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(crimsonMat, goldMat, snowMat, plaqueMat, bulbMat);

  const plinthGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.35, 14);
  const bodyGeo = new THREE.CylinderGeometry(0.32, 0.34, 1.35, 16);
  const domeGeo = new THREE.SphereGeometry(0.33, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const collarGeo = new THREE.TorusGeometry(0.34, 0.04, 8, 20);
  const slotGeo = new THREE.BoxGeometry(0.34, 0.09, 0.12);
  const plaqueGeo = new THREE.PlaneGeometry(0.46, 0.18);
  const snowCapGeo = new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.36);
  const finialGeo = new THREE.SphereGeometry(0.08, 10, 10);
  geometries.push(
    plinthGeo,
    bodyGeo,
    domeGeo,
    collarGeo,
    slotGeo,
    plaqueGeo,
    snowCapGeo,
    finialGeo,
  );

  const plinth = new THREE.Mesh(plinthGeo, goldMat);
  plinth.position.y = 0.175;

  const body = new THREE.Mesh(bodyGeo, crimsonMat);
  body.position.y = 1.02;

  const dome = new THREE.Mesh(domeGeo, crimsonMat);
  dome.position.y = 1.69;

  const collar = new THREE.Mesh(collarGeo, goldMat);
  collar.position.y = 1.68;
  collar.rotation.x = Math.PI / 2;

  const slot = new THREE.Mesh(slotGeo, goldMat);
  slot.position.set(0, 1.4, 0.31);

  const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaque.position.set(0, 1.05, 0.345);

  const snow = new THREE.Mesh(snowCapGeo, snowMat);
  snow.position.y = 1.71;

  const finial = new THREE.Mesh(finialGeo, bulbMat);
  finial.position.y = 2.1;

  group.add(plinth, body, dome, collar, slot, plaque, snow, finial);
  return group;
}

function buildHolidayCocoaStall(
  textures: ProceduralTextures,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  haloMat: THREE.SpriteMaterial,
): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0x854f2f,
    roughness: 0.78,
    metalness: 0.05,
  });
  const counterMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0x9c603a,
    roughness: 0.65,
    metalness: 0.05,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    map: textures.awningAlbedo,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: textures.cocoaSignAlbedo,
    roughness: 0.38,
  });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x0f513d, roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.86 });
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
  });
  const cookieMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
  const frostingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(
    woodMat,
    counterMat,
    awningMat,
    signMat,
    pineMat,
    snowMat,
    mugMat,
    brassMat,
    cookieMat,
    frostingMat,
    bulbMat,
  );

  const baseGeo = new THREE.BoxGeometry(3.2, 1.05, 1.55);
  const topGeo = new THREE.BoxGeometry(3.45, 0.1, 1.78);
  const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.75, 8);
  const awningGeo = new THREE.BoxGeometry(3.55, 0.1, 2.05);
  const snowRoofGeo = new THREE.BoxGeometry(3.5, 0.08, 2.0);
  const signBoardGeo = new THREE.BoxGeometry(2.55, 0.74, 0.09);
  const garlandGeo = new THREE.CylinderGeometry(0.11, 0.11, 3.3, 8);
  garlandGeo.rotateZ(Math.PI / 2);
  const urnGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.42, 10);
  const trayGeo = new THREE.BoxGeometry(0.75, 0.04, 0.48);
  const cookieGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 8);
  const mugGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.16, 8);
  const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  geometries.push(
    baseGeo,
    topGeo,
    postGeo,
    awningGeo,
    snowRoofGeo,
    signBoardGeo,
    garlandGeo,
    urnGeo,
    trayGeo,
    cookieGeo,
    mugGeo,
    bulbGeo,
  );

  const base = new THREE.Mesh(baseGeo, woodMat);
  base.position.y = 0.525;
  base.castShadow = true;
  base.receiveShadow = true;

  const counter = new THREE.Mesh(topGeo, counterMat);
  counter.position.y = 1.08;

  for (const [px, pz] of [
    [-1.48, -0.66],
    [1.48, -0.66],
    [-1.48, 0.66],
    [1.48, 0.66],
  ]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 1.38, pz);
    group.add(post);
  }

  const awning = new THREE.Mesh(awningGeo, awningMat);
  awning.position.set(0, 2.74, 0.08);
  awning.rotation.x = 0.18;
  awning.castShadow = true;

  const roofSnow = new THREE.Mesh(snowRoofGeo, snowMat);
  roofSnow.position.set(0, 2.81, 0.08);
  roofSnow.rotation.x = 0.18;

  const signBoard = new THREE.Mesh(signBoardGeo, signMat);
  signBoard.position.set(0, 3.22, 0.32);

  const garland = new THREE.Mesh(garlandGeo, pineMat);
  garland.position.set(0, 2.52, 0.92);

  for (let i = -3; i <= 3; i++) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(i * 0.46, 2.45, 1.0);
    group.add(bulb);
    if (i % 2 === 0) {
      const bHalo = new THREE.Sprite(haloMat);
      bHalo.position.set(i * 0.46, 2.45, 1.02);
      bHalo.scale.set(0.85, 0.85, 1);
      group.add(bHalo);
    }
  }

  const urn = new THREE.Mesh(urnGeo, brassMat);
  urn.position.set(-1.05, 1.34, -0.1);
  group.add(urn);

  const tray = new THREE.Mesh(trayGeo, frostingMat);
  tray.position.set(0.75, 1.15, 0.15);
  group.add(tray);
  for (let c = 0; c < 4; c++) {
    const cookie = new THREE.Mesh(cookieGeo, c % 2 === 0 ? cookieMat : frostingMat);
    cookie.position.set(0.55 + (c % 2) * 0.35, 1.18, 0.05 + Math.floor(c / 2) * 0.2);
    group.add(cookie);
  }

  for (const mx of [-0.48, -0.22, 0.05]) {
    const mug = new THREE.Mesh(mugGeo, mugMat);
    mug.position.set(mx, 1.21, 0.35);
    group.add(mug);
  }

  const boothWarmHalo = new THREE.Sprite(haloMat);
  boothWarmHalo.position.set(0, 2.05, 1.05);
  boothWarmHalo.scale.set(3.2, 2.8, 1);
  group.add(base, counter, awning, roofSnow, signBoard, garland, boothWarmHalo);

  return group;
}

interface CocoaTableAssets {
  woodMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  mugMat: THREE.MeshStandardMaterial;
  lanternMat: THREE.MeshBasicMaterial;
  topGeo: THREE.BufferGeometry;
  legGeo: THREE.BufferGeometry;
  baseGeo: THREE.BufferGeometry;
  stoolTopGeo: THREE.BufferGeometry;
  stoolLegGeo: THREE.BufferGeometry;
  lanternGeo: THREE.BufferGeometry;
  mugGeo: THREE.BufferGeometry;
}

function createCocoaTableAssets(
  textures: ProceduralTextures,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): CocoaTableAssets {
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0x8f5634,
    roughness: 0.78,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x162138, roughness: 0.4, metalness: 0.78 });
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(woodMat, ironMat, mugMat, lanternMat);

  const topGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.07, 12);
  const legGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.78, 8);
  const baseGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.06, 10);
  const stoolTopGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10);
  const stoolLegGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.46, 6);
  const lanternGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.16, 6);
  const mugGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.12, 8);
  geometries.push(topGeo, legGeo, baseGeo, stoolTopGeo, stoolLegGeo, lanternGeo, mugGeo);
  return {
    woodMat,
    ironMat,
    mugMat,
    lanternMat,
    topGeo,
    legGeo,
    baseGeo,
    stoolTopGeo,
    stoolLegGeo,
    lanternGeo,
    mugGeo,
  };
}

function buildCocoaHangoutTable(
  assets: CocoaTableAssets,
  haloMat: THREE.SpriteMaterial,
): THREE.Group {
  const group = new THREE.Group();

  const top = new THREE.Mesh(assets.topGeo, assets.woodMat);
  top.position.y = 0.78;
  const leg = new THREE.Mesh(assets.legGeo, assets.ironMat);
  leg.position.y = 0.39;
  const base = new THREE.Mesh(assets.baseGeo, assets.ironMat);
  base.position.y = 0.03;
  const lantern = new THREE.Mesh(assets.lanternGeo, assets.lanternMat);
  lantern.position.set(0, 0.89, 0);
  const tHalo = new THREE.Sprite(haloMat);
  tHalo.position.set(0, 0.9, 0);
  tHalo.scale.set(0.85, 0.85, 1);
  const mugA = new THREE.Mesh(assets.mugGeo, assets.mugMat);
  mugA.position.set(0.24, 0.87, 0.16);
  const mugB = new THREE.Mesh(assets.mugGeo, assets.mugMat);
  mugB.position.set(-0.22, 0.87, -0.18);
  group.add(top, leg, base, lantern, tHalo, mugA, mugB);

  for (const [sx, sz] of [
    [-0.86, 0],
    [0.86, 0],
  ]) {
    const sTop = new THREE.Mesh(assets.stoolTopGeo, assets.woodMat);
    sTop.position.set(sx, 0.46, sz);
    const sLeg = new THREE.Mesh(assets.stoolLegGeo, assets.ironMat);
    sLeg.position.set(sx, 0.23, sz);
    group.add(sTop, sLeg);
  }

  return group;
}

function buildWoodenBridge(
  textures: ProceduralTextures,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  haloMat: THREE.SpriteMaterial,
): THREE.Group {
  const group = new THREE.Group();

  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0x8f5634,
    roughness: 0.76,
    metalness: 0.04,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x4c2b18,
    roughness: 0.72,
    metalness: 0.05,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.86 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(timberMat, railMat, snowMat, bulbMat);

  const plankGeo = new THREE.BoxGeometry(0.46, 0.09, 1.9);
  const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.92, 8);
  const lanternGeo = new THREE.SphereGeometry(0.08, 8, 8);
  geometries.push(plankGeo, postGeo, lanternGeo);

  const plankCount = 11;
  for (let i = 0; i < plankCount; i++) {
    const u = (i / (plankCount - 1)) * 2 - 1;
    const x = u * 2.55;
    const archY = 0.42 * (1 - u * u);
    const slopeAngle = Math.atan(-2 * 0.42 * u / 2.55);

    const plank = new THREE.Mesh(plankGeo, timberMat);
    plank.position.set(x, archY + 0.045, 0);
    plank.rotation.z = slopeAngle;
    plank.receiveShadow = true;
    group.add(plank);
  }

  for (const sz of [-0.88, 0.88]) {
    const railPts: THREE.Vector3[] = [];
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      const px = u * 2.45;
      const py = 0.42 * (1 - u * u);
      const post = new THREE.Mesh(postGeo, railMat);
      post.position.set(px, py + 0.46, sz);
      group.add(post);

      if (Math.abs(u) === 1) {
        const bulb = new THREE.Mesh(lanternGeo, bulbMat);
        bulb.position.set(px, py + 0.98, sz);
        const bHalo = new THREE.Sprite(haloMat);
        bHalo.position.set(px, py + 0.98, sz);
        bHalo.scale.set(0.95, 0.95, 1);
        group.add(bulb, bHalo);
      }
      railPts.push(new THREE.Vector3(px, py + 0.88, sz));
    }

    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railGeo = new THREE.TubeGeometry(railCurve, 18, 0.055, 6, false);
    const railSnowGeo = new THREE.TubeGeometry(railCurve, 14, 0.04, 6, false);
    geometries.push(railGeo, railSnowGeo);

    const rail = new THREE.Mesh(railGeo, railMat);
    const railSnow = new THREE.Mesh(railSnowGeo, snowMat);
    railSnow.position.y = 0.045;
    group.add(rail, railSnow);
  }

  return group;
}

export function buildChristmasParkWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  _isSoftwareGl: boolean,
  onSnowballTargetHit?: (targetLabel: string, hitPos: THREE.Vector3) => void,
  onNiceScanned?: (pos: THREE.Vector3) => void,
  onSteppingStone?: (trigger: SteppingStoneTrigger) => void,
  onCandyCollected?: (result: CandyCollectResult) => void,
  initialGhostTrail: GhostWaypoint[] = [],
  onTreeStarCrowned?: (peakPos: THREE.Vector3) => void,
  onSleighDropHit?: (hit: SleighDropHitResult) => void,
): ParkWorldHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const colliders: ColliderCircle[] = [];
  const interactiveObjects: THREE.Object3D[] = [];
  const parkMaxRadius = 36.0;

  const sharedWarmHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfef08a,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(sharedWarmHaloMat);

  // =========================================================================
  // 1. Night Sky Stars, Winter Moon & Toggleable Aurora Borealis Canopy
  // =========================================================================
  const starCount = 780;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * (Math.PI * 0.44);
    const r = 82 + Math.random() * 14;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = i % 5 === 0 ? 0xfef08a : i % 3 === 0 ? 0xbae6fd : 0xf8fafc;
    tmpColor.setHex(tint);
    starCol[i * 3] = tmpColor.r;
    starCol[i * 3 + 1] = tmpColor.g;
    starCol[i * 3 + 2] = tmpColor.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    fog: false,
  });
  geometries.push(starGeo);
  materials.push(starMat);
  const skyStarPoints = new THREE.Points(starGeo, starMat);
  scene.add(skyStarPoints);

  const moonGeo = new THREE.SphereGeometry(3.8, 24, 24);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, fog: false });
  const moonHaloGeo = new THREE.SphereGeometry(6.8, 20, 20);
  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    fog: false,
  });
  geometries.push(moonGeo, moonHaloGeo);
  materials.push(moonMat, moonHaloMat);
  const moonGroup = new THREE.Group();
  moonGroup.position.set(36, 44, -52);
  moonGroup.add(new THREE.Mesh(moonGeo, moonMat), new THREE.Mesh(moonHaloGeo, moonHaloMat));
  scene.add(moonGroup);

  // Aurora Borealis Shimmering Curtain Shader (Starry Night vs Aurora Sky)
  const auroraUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };
  let targetAuroraOpacity = 0;

  const auroraMat = new THREE.ShaderMaterial({
    uniforms: auroraUniforms,
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(uv.x * 9.0 + uTime * 0.6) * 2.4;
        pos.x += cos(uv.x * 6.0 - uTime * 0.45) * 1.6;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      void main() {
        float curtain = 0.5 + 0.5 * sin(vUv.x * 18.0 + uTime * 0.8 + sin(vUv.x * 7.0 - uTime * 0.35) * 2.0);
        float verticalFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        vec3 emerald = vec3(0.204, 0.827, 0.600);
        vec3 iceCyan = vec3(0.490, 0.827, 0.988);
        vec3 col = mix(emerald, iceCyan, smoothstep(0.25, 0.85, vUv.y));
        float alpha = verticalFade * edgeFade * (0.28 + 0.72 * curtain) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const auroraGeoA = new THREE.PlaneGeometry(78, 22, 48, 8);
  const auroraGeoB = new THREE.PlaneGeometry(68, 18, 40, 8);
  geometries.push(auroraGeoA, auroraGeoB);
  materials.push(auroraMat);

  const auroraA = new THREE.Mesh(auroraGeoA, auroraMat);
  auroraA.position.set(-6, 36, -42);
  auroraA.rotation.set(0.32, 0.18, 0.04);

  const auroraB = new THREE.Mesh(auroraGeoB, auroraMat);
  auroraB.position.set(16, 39, -36);
  auroraB.rotation.set(0.38, -0.35, -0.05);

  scene.add(auroraA, auroraB);

  // =========================================================================
  // 2. Snowy Terrain & Stone Walkways
  // =========================================================================
  const groundGeo = new THREE.CircleGeometry(105, 64);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.snowAlbedo,
    color: 0xcbe0f7,
    roughness: 0.88,
    metalness: 0.02,
  });
  geometries.push(groundGeo);
  materials.push(groundMat);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  const walkwayMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleAlbedo,
    color: 0x8ea7c7,
    roughness: 0.78,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.push(walkwayMat);

  const ringPathGeo = new THREE.RingGeometry(10.0, 13.2, 56);
  ringPathGeo.rotateX(-Math.PI / 2);
  const ringPath = new THREE.Mesh(ringPathGeo, walkwayMat);
  ringPath.position.y = 0.025;
  ringPath.receiveShadow = true;
  scene.add(ringPath);

  const plazaApronGeo = new THREE.RingGeometry(3.4, 5.4, 40);
  plazaApronGeo.rotateX(-Math.PI / 2);
  const plazaApron = new THREE.Mesh(plazaApronGeo, walkwayMat);
  plazaApron.position.y = 0.026;
  plazaApron.receiveShadow = true;
  scene.add(plazaApron);

  const nsPathGeo = new THREE.PlaneGeometry(3.0, 68);
  nsPathGeo.rotateX(-Math.PI / 2);
  const nsPath = new THREE.Mesh(nsPathGeo, walkwayMat);
  nsPath.position.y = 0.028;
  nsPath.receiveShadow = true;
  scene.add(nsPath);

  const ewPathGeo = new THREE.PlaneGeometry(68, 3.0);
  ewPathGeo.rotateX(-Math.PI / 2);
  const ewPath = new THREE.Mesh(ewPathGeo, walkwayMat);
  ewPath.position.y = 0.028;
  ewPath.receiveShadow = true;
  scene.add(ewPath);

  const outerRingPathGeo = new THREE.RingGeometry(24.2, 26.8, 72);
  outerRingPathGeo.rotateX(-Math.PI / 2);
  const outerRingPath = new THREE.Mesh(outerRingPathGeo, walkwayMat);
  outerRingPath.position.y = 0.025;
  outerRingPath.receiveShadow = true;
  scene.add(outerRingPath);

  geometries.push(ringPathGeo, plazaApronGeo, nsPathGeo, ewPathGeo, outerRingPathGeo);

  // =========================================================================
  // 3. Giant 14.5m Centerpiece Christmas Tree + Interactive Ornaments & Bells
  // =========================================================================
  const treeGroup = new THREE.Group();
  const stonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.12,
  });
  const plinthTrimMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.85 });
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.barkAlbedo,
    color: 0x5c3c28,
    roughness: 0.92,
    metalness: 0.02,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x0f513d,
    roughness: 0.84,
    metalness: 0.04,
  });
  const foliageTipMat = new THREE.MeshStandardMaterial({
    color: 0x156a4f,
    roughness: 0.78,
    metalness: 0.05,
  });
  const tinselMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });
  const starTopMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.4,
    roughness: 0.15,
    metalness: 0.9,
  });
  materials.push(
    stonePlinthMat,
    plinthTrimMat,
    trunkMat,
    foliageMat,
    foliageTipMat,
    tinselMat,
    starTopMat,
  );

  const treeShadowGeo = new THREE.PlaneGeometry(11, 11);
  treeShadowGeo.rotateX(-Math.PI / 2);
  const treeShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  geometries.push(treeShadowGeo);
  materials.push(treeShadowMat);
  const treeShadow = new THREE.Mesh(treeShadowGeo, treeShadowMat);
  treeShadow.position.y = 0.02;
  treeGroup.add(treeShadow);

  const plinthGeo = new THREE.CylinderGeometry(3.35, 3.6, 0.65, 12);
  const plinthRimGeo = new THREE.TorusGeometry(3.4, 0.14, 10, 24);
  const trunkGeo = new THREE.CylinderGeometry(0.45, 0.78, 3.6, 12);
  geometries.push(plinthGeo, plinthRimGeo, trunkGeo);

  const plinth = new THREE.Mesh(plinthGeo, stonePlinthMat);
  plinth.position.y = 0.325;
  plinth.receiveShadow = true;

  const plinthRim = new THREE.Mesh(plinthRimGeo, plinthTrimMat);
  plinthRim.position.y = 0.65;
  plinthRim.rotation.x = Math.PI / 2;

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 2.0;
  trunk.castShadow = true;
  treeGroup.add(plinth, plinthRim, trunk);

  const tiers = [
    { y: 2.3, h: 3.4, r: 4.55 },
    { y: 4.1, h: 3.1, r: 3.85 },
    { y: 5.8, h: 2.8, r: 3.15 },
    { y: 7.4, h: 2.5, r: 2.45 },
    { y: 8.9, h: 2.2, r: 1.78 },
    { y: 10.3, h: 2.0, r: 1.12 },
  ];
  tiers.forEach((t, idx) => {
    const coneGeo = new THREE.ConeGeometry(t.r, t.h, 14, 2);
    const snowRingGeo = new THREE.TorusGeometry(t.r * 0.92, 0.08, 6, 18);
    geometries.push(coneGeo, snowRingGeo);
    const cone = new THREE.Mesh(coneGeo, idx % 2 === 0 ? foliageMat : foliageTipMat);
    cone.position.y = t.y + t.h * 0.5;
    cone.rotation.y = idx * 0.32;
    cone.castShadow = true;
    cone.receiveShadow = true;

    const snowCollar = new THREE.Mesh(snowRingGeo, plinthTrimMat);
    snowCollar.position.y = t.y + 0.14;
    snowCollar.rotation.x = Math.PI / 2;

    treeGroup.add(cone, snowCollar);
  });

  const spiralPts: THREE.Vector3[] = [];
  const spiralSteps = 90;
  for (let i = 0; i <= spiralSteps; i++) {
    const p = i / spiralSteps;
    const angle = p * Math.PI * 2 * 5.2;
    const y = 2.5 + p * 9.3;
    const r = THREE.MathUtils.lerp(4.45, 0.55, p);
    spiralPts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(spiralPts);
  const treeGarlandGeo = new THREE.TubeGeometry(garlandCurve, 120, 0.075, 8, false);
  geometries.push(treeGarlandGeo);
  treeGroup.add(new THREE.Mesh(treeGarlandGeo, tinselMat));

  const topStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.88, 0.36), {
    depth: 0.22,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  topStarGeo.center();
  geometries.push(topStarGeo);
  const topStar = new THREE.Mesh(topStarGeo, starTopMat);
  topStar.position.y = 12.85;
  topStar.userData = { interactiveType: 'giant-tree-star-target' };
  const topStarHalo = new THREE.Sprite(sharedWarmHaloMat);
  topStarHalo.position.y = 12.9;
  topStarHalo.scale.set(4.8, 4.8, 1);

  const treeCrownHitGeo = new THREE.SphereGeometry(2.7, 10, 10);
  const treeCrownHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  geometries.push(treeCrownHitGeo);
  materials.push(treeCrownHitMat);
  const treeCrownHitMesh = new THREE.Mesh(treeCrownHitGeo, treeCrownHitMat);
  treeCrownHitMesh.position.y = 10.2;
  treeCrownHitMesh.userData = { interactiveType: 'giant-tree-star-target' };
  interactiveObjects.push(topStar, treeCrownHitMesh);
  treeGroup.add(topStar, topStarHalo, treeCrownHitMesh);

  // Levitating Glowing Christmas Star rising from player ground position to the Giant Tree peak
  const levitatingStarGroup = new THREE.Group();
  levitatingStarGroup.visible = false;
  const levStarMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.8,
    roughness: 0.14,
    metalness: 0.9,
  });
  materials.push(levStarMat);
  const levStarMesh = new THREE.Mesh(topStarGeo, levStarMat);
  const levStarHaloA = new THREE.Sprite(sharedWarmHaloMat);
  levStarHaloA.scale.set(4.6, 4.6, 1);
  const levStarHaloB = new THREE.Sprite(sharedWarmHaloMat);
  levStarHaloB.scale.set(2.4, 2.4, 1);
  levitatingStarGroup.add(levStarHaloA, levStarHaloB, levStarMesh);
  scene.add(levitatingStarGroup);

  const starLight = new THREE.PointLight(0xfbbf24, 52, 38, 1.6);
  starLight.position.set(0, 12.9, 0);
  treeGroup.add(starLight);

  // Instanced Fairy Lights
  const bulbCount = 135;
  const bulbGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  geometries.push(bulbGeo);
  materials.push(bulbMat);
  const fairyInstances = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
  const dummy = new THREE.Object3D();
  const bulbBaseColors: THREE.Color[] = [];
  for (let i = 0; i < bulbCount; i++) {
    const p = i / bulbCount;
    const angle = p * Math.PI * 2 * 6.5 + (i % 3) * 0.4;
    const y = 2.4 + p * 9.5;
    const r = THREE.MathUtils.lerp(4.45, 0.58, p) + 0.06;
    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummy.scale.setScalar(0.85 + (i % 4) * 0.15);
    dummy.updateMatrix();
    fairyInstances.setMatrixAt(i, dummy.matrix);
    const col = new THREE.Color(FAIRY_COLORS[i % FAIRY_COLORS.length]);
    bulbBaseColors.push(col);
    fairyInstances.setColorAt(i, col);
  }
  fairyInstances.instanceMatrix.needsUpdate = true;
  if (fairyInstances.instanceColor) fairyInstances.instanceColor.needsUpdate = true;
  fairyInstances.computeBoundingSphere();
  treeGroup.add(fairyInstances);

  // Instanced Metallic Baubles
  const ornamentCount = 86;
  const ornamentGeo = new THREE.SphereGeometry(0.18, 12, 12);
  const ornamentMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.88,
  });
  geometries.push(ornamentGeo);
  materials.push(ornamentMat);
  const ornamentInstances = new THREE.InstancedMesh(ornamentGeo, ornamentMat, ornamentCount);
  const ornamentPalette = [0xff5a5f, 0xfbbf24, 0x7dd3fc, 0xe0f2fe, 0x34d399];
  for (let i = 0; i < ornamentCount; i++) {
    const p = (i + 0.5) / ornamentCount;
    const angle = i * 2.39996;
    const y = 2.5 + p * 9.1;
    const r = THREE.MathUtils.lerp(4.32, 0.62, p);
    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.22);
    dummy.updateMatrix();
    ornamentInstances.setMatrixAt(i, dummy.matrix);
    ornamentInstances.setColorAt(i, tmpColor.setHex(ornamentPalette[i % ornamentPalette.length]));
  }
  ornamentInstances.instanceMatrix.needsUpdate = true;
  if (ornamentInstances.instanceColor) ornamentInstances.instanceColor.needsUpdate = true;
  ornamentInstances.computeBoundingSphere();
  treeGroup.add(ornamentInstances);

  // 12 Interactive Hanging Golden Bells & Large Ornaments around lower/mid boughs
  const bellGeo = new THREE.ConeGeometry(0.22, 0.34, 12, 1, true);
  const clapperGeo = new THREE.SphereGeometry(0.075, 10, 10);
  const bigOrnGeo = new THREE.SphereGeometry(0.27, 14, 14);
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.16,
    metalness: 0.92,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });
  const bigOrnRedMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.18,
    metalness: 0.82,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.28,
  });
  const bigOrnIceMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.16,
    metalness: 0.84,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.28,
  });
  geometries.push(bellGeo, clapperGeo, bigOrnGeo);
  materials.push(bellMat, bigOrnRedMat, bigOrnIceMat);

  interface BellSwingEntry {
    group: THREE.Group;
    swingTimer: number;
  }
  const treeBells: BellSwingEntry[] = [];

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const isUpper = i % 2 === 1;
    const y = isUpper ? 4.35 : 2.65;
    const r = isUpper ? 3.58 : 4.28;
    const bellGroup = new THREE.Group();
    bellGroup.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);

    if (i % 3 === 0) {
      const orb = new THREE.Mesh(bigOrnGeo, i % 6 === 0 ? bigOrnRedMat : bigOrnIceMat);
      orb.userData = { interactiveType: 'tree-bell', bellIndex: i, bellRoot: bellGroup };
      bellGroup.add(orb);
      interactiveObjects.push(orb);
    } else {
      const bell = new THREE.Mesh(bellGeo, bellMat);
      bell.userData = { interactiveType: 'tree-bell', bellIndex: i, bellRoot: bellGroup };
      const clapper = new THREE.Mesh(clapperGeo, starTopMat);
      clapper.position.y = -0.15;
      clapper.userData = { interactiveType: 'tree-bell', bellIndex: i, bellRoot: bellGroup };
      bellGroup.add(bell, clapper);
      interactiveObjects.push(bell, clapper);
    }

    treeGroup.add(bellGroup);
    treeBells.push({ group: bellGroup, swingTimer: 0 });
  }

  // 16 Wrapped Base Gifts (Instanced into 3 draw calls instead of 96!)
  const baseGiftGeo = new THREE.BoxGeometry(1, 1, 1);
  baseGiftGeo.translate(0, 0.5, 0);
  const baseRibAGeo = new THREE.BoxGeometry(1.06, 1.03, 0.16);
  baseRibAGeo.translate(0, 0.5, 0);
  const baseRibBGeo = new THREE.BoxGeometry(0.16, 1.03, 1.06);
  baseRibBGeo.translate(0, 0.5, 0);
  const baseGiftWrapMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0.08,
  });
  const baseGiftRibMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.24,
    metalness: 0.65,
  });
  geometries.push(baseGiftGeo, baseRibAGeo, baseRibBGeo);
  materials.push(baseGiftWrapMat, baseGiftRibMat);

  const baseGiftCount = 16;
  const baseGiftBoxInst = new THREE.InstancedMesh(baseGiftGeo, baseGiftWrapMat, baseGiftCount);
  const baseGiftRibAInst = new THREE.InstancedMesh(baseRibAGeo, baseGiftRibMat, baseGiftCount);
  const baseGiftRibBInst = new THREE.InstancedMesh(baseRibBGeo, baseGiftRibMat, baseGiftCount);
  for (let i = 0; i < baseGiftCount; i++) {
    const angle = (i / baseGiftCount) * Math.PI * 2 + (i % 2) * 0.12;
    const dist = i % 2 === 0 ? 2.55 : 3.25;
    const gw = 0.55 + (i % 3) * 0.18;
    const gh = 0.42 + (i % 4) * 0.14;
    const gd = 0.52 + ((i + 1) % 3) * 0.16;
    dummy.position.set(Math.cos(angle) * dist, i % 2 === 0 ? 0.65 : 0.0, Math.sin(angle) * dist);
    dummy.rotation.set(0, angle + 0.5, 0);
    dummy.scale.set(gw, gh, gd);
    dummy.updateMatrix();
    baseGiftBoxInst.setMatrixAt(i, dummy.matrix);
    baseGiftRibAInst.setMatrixAt(i, dummy.matrix);
    baseGiftRibBInst.setMatrixAt(i, dummy.matrix);
    baseGiftBoxInst.setColorAt(i, tmpColor.setHex(GIFT_COLORS[i % GIFT_COLORS.length]));
  }
  baseGiftBoxInst.instanceMatrix.needsUpdate = true;
  if (baseGiftBoxInst.instanceColor) baseGiftBoxInst.instanceColor.needsUpdate = true;
  baseGiftRibAInst.instanceMatrix.needsUpdate = true;
  baseGiftRibBInst.instanceMatrix.needsUpdate = true;
  treeGroup.add(baseGiftBoxInst, baseGiftRibAInst, baseGiftRibBInst);

  scene.add(treeGroup);
  colliders.push({ x: 0, z: 0, radius: 4.15 });

  // =========================================================================
  // 4. Holiday Archways, Lamp Posts, Benches, Snowmen, Glowing Candy Canes
  // =========================================================================
  const archAssets = createHolidayArchAssets(geometries, materials);
  for (const [az, rotY] of [
    [-16.5, 0],
    [16.5, Math.PI],
  ] as const) {
    const arch = buildHolidayArch(archAssets, sharedWarmHaloMat);
    arch.position.set(0, 0, az);
    arch.rotation.y = rotY;
    scene.add(arch);
    colliders.push({ x: -2.6, z: az, radius: 0.6 });
    colliders.push({ x: 2.6, z: az, radius: 0.6 });
  }

  const lampAssets = createLampPostAssets(textures, geometries, materials);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const dist = 13.7;
    const lx = Math.cos(angle) * dist;
    const lz = Math.sin(angle) * dist;
    const lamp = buildHolidayLampPost(lampAssets);
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = -angle + Math.PI / 2;
    scene.add(lamp);
    colliders.push({ x: lx, z: lz, radius: 0.55 });
  }

  const benchAssets = createBenchAssets(textures, geometries, materials);
  const benchAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  benchAngles.forEach((ang) => {
    const dist = 8.9;
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const bench = buildParkBench(benchAssets);
    bench.position.set(bx, 0, bz);
    bench.lookAt(0, 0, 0);
    scene.add(bench);
    colliders.push({ x: bx, z: bz, radius: 1.15 });
  });

  // 3 Cheerful Snowmen (paired geometry/material pool)
  const snowmanAssets = createSnowmanAssets(geometries, materials);
  const snowmanSpots: [number, number, number][] = [
    [-11.3, -3.7, 2.3],
    [8.2, -7.5, -0.6],
    [-8.4, 8.1, 2.4],
  ];
  snowmanSpots.forEach(([sx, sz, sRot]) => {
    const snowman = buildSnowman(snowmanAssets);
    snowman.position.set(sx, 0, sz);
    snowman.rotation.y = sRot;
    scene.add(snowman);
    colliders.push({ x: sx, z: sz, radius: 0.85 });
  });

  // Glowing Candy Cane Pathway Accents
  const candyMat = new THREE.MeshStandardMaterial({
    map: textures.candyStripeAlbedo,
    roughness: 0.25,
    metalness: 0.1,
  });
  const caneGlowCapMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const caneGlowBaseMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });
  materials.push(candyMat, caneGlowCapMat, caneGlowBaseMat);

  const candyAssets = createCandyCaneAssets(geometries);
  const caneSpots: [number, number, number][] = [
    [-2.0, -7.5, 0],
    [2.0, -7.5, Math.PI],
    [-2.0, 7.5, 0],
    [2.0, 7.5, Math.PI],
    [-7.5, -2.0, Math.PI / 2],
    [-7.5, 2.0, -Math.PI / 2],
    [7.5, -2.0, Math.PI / 2],
    [7.5, 2.0, -Math.PI / 2],
  ];
  caneSpots.forEach(([cx, cz, cRot]) => {
    const cane = buildGlowingCandyCanePost(
      candyAssets,
      candyMat,
      caneGlowCapMat,
      caneGlowBaseMat,
      sharedWarmHaloMat,
    );
    cane.position.set(cx, 0, cz);
    cane.rotation.y = cRot;
    scene.add(cane);
    colliders.push({ x: cx, z: cz, radius: 0.38 });
  });

  // =========================================================================
  // 5. NEW Landmarks: Cozy Campfire, Frozen Ice Pond + Wooden Bridge,
  //    North Pole Postbox & Holiday Cocoa Stall
  // =========================================================================
  const campfireGroup = new THREE.Group();
  campfireGroup.position.set(-9.5, 0, -5.5);

  const hearthStoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
  const emberBedMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff5a1f,
    transparent: true,
    opacity: 0.85,
  });
  const flameInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.92,
  });
  const fireHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfb923c,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(hearthStoneMat, emberBedMat, flameOuterMat, flameInnerMat, fireHaloMat);

  const stoneGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const logGeo = new THREE.CylinderGeometry(0.09, 0.11, 1.15, 8);
  const emberBedGeo = new THREE.CircleGeometry(0.55, 14);
  emberBedGeo.rotateX(-Math.PI / 2);
  const flameOuterGeo = new THREE.ConeGeometry(0.32, 0.95, 8);
  const flameInnerGeo = new THREE.ConeGeometry(0.18, 0.62, 8);
  geometries.push(stoneGeo, logGeo, emberBedGeo, flameOuterGeo, flameInnerGeo);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(stoneGeo, hearthStoneMat);
    st.position.set(Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72);
    st.rotation.set(i * 0.5, a, 0.3);
    campfireGroup.add(st);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    const log = new THREE.Mesh(logGeo, trunkMat);
    log.position.set(Math.cos(a) * 0.12, 0.18, Math.sin(a) * 0.12);
    log.rotation.set(Math.PI / 2 - 0.25, a, 0.2);
    campfireGroup.add(log);
  }
  const emberBed = new THREE.Mesh(emberBedGeo, emberBedMat);
  emberBed.position.y = 0.04;

  const flameOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
  flameOuter.position.y = 0.54;
  const flameInner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
  flameInner.position.y = 0.42;
  const fireHalo = new THREE.Sprite(fireHaloMat);
  fireHalo.position.y = 0.78;
  fireHalo.scale.set(2.9, 2.9, 1);

  const campfireLight = new THREE.PointLight(0xff7838, 22, 16, 1.7);
  campfireLight.position.set(0, 0.95, 0);

  // Rising Ember Particles
  const emberCount = 42;
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpeed = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = (Math.random() - 0.5) * 0.65;
    emberPos[i * 3 + 1] = 0.2 + Math.random() * 2.5;
    emberPos[i * 3 + 2] = (Math.random() - 0.5) * 0.65;
    emberSpeed[i] = 0.7 + Math.random() * 1.1;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    size: 0.14,
    color: 0xfbbf24,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(emberGeo);
  materials.push(emberMat);
  const emberPoints = new THREE.Points(emberGeo, emberMat);

  campfireGroup.add(emberBed, flameOuter, flameInner, fireHalo, campfireLight, emberPoints);
  scene.add(campfireGroup);
  colliders.push({ x: -9.5, z: -5.5, radius: 1.35 });

  // 5B. Shimmering Walkable Ice Skating Rink & Wooden Bridge (-14.5, 0, 5.5)
  const pondCenter = { x: -14.5, z: 5.5 };
  const pondGeo = new THREE.CircleGeometry(3.8, 32);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0e4770,
    emissiveIntensity: 0.34,
    roughness: 0.05,
    metalness: 0.38,
    envMapIntensity: 1.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const iceRimGeo = new THREE.TorusGeometry(3.8, 0.06, 8, 40);
  iceRimGeo.rotateX(Math.PI / 2);
  const iceRimMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.55,
  });
  geometries.push(pondGeo, iceRimGeo);
  materials.push(pondMat, iceRimMat);

  const icePond = new THREE.Mesh(pondGeo, pondMat);
  icePond.scale.set(0.95, 1, 1.48);
  icePond.position.set(pondCenter.x, 0.025, pondCenter.z);
  icePond.receiveShadow = true;
  scene.add(icePond);

  const iceRim = new THREE.Mesh(iceRimGeo, iceRimMat);
  iceRim.scale.set(0.95, 1.48, 1);
  iceRim.position.set(pondCenter.x, 0.04, pondCenter.z);
  scene.add(iceRim);

  // Outer stone curb rocks leaving entry points near the bridge and north/south ice ends open
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rx = Math.cos(a) * 3.72;
    const rz = Math.sin(a) * 5.65;
    if (Math.abs(rz) < 1.55 || Math.abs(rx) < 1.35) continue;
    const rock = new THREE.Mesh(stoneGeo, plinthTrimMat);
    rock.position.set(pondCenter.x + rx, 0.12, pondCenter.z + rz);
    rock.scale.set(1.2, 0.72, 1.2);
    scene.add(rock);
    colliders.push({ x: pondCenter.x + rx, z: pondCenter.z + rz, radius: 0.52 });
  }

  const woodenBridge = buildWoodenBridge(textures, geometries, materials, sharedWarmHaloMat);
  woodenBridge.position.set(pondCenter.x, 0, pondCenter.z);
  scene.add(woodenBridge);

  // 5C. North Pole Postbox (4.2, 0, 12.2)
  const postbox = buildNorthPolePostbox(textures, geometries, materials);
  postbox.position.set(4.2, 0, 12.2);
  postbox.rotation.y = -Math.PI * 0.28;
  scene.add(postbox);
  colliders.push({ x: 4.2, z: 12.2, radius: 0.72 });

  // 5D. Hot Cocoa & Treats Booth + Cozy Hangout Patio Tables (15.8, 0, -5.0)
  const stall = buildHolidayCocoaStall(textures, geometries, materials, sharedWarmHaloMat);
  stall.position.set(15.8, 0, -5.0);
  stall.rotation.y = -Math.PI * 0.52;
  scene.add(stall);
  colliders.push({ x: 15.8, z: -5.0, radius: 1.95 });

  const tableAssets = createCocoaTableAssets(textures, geometries, materials);
  for (const [tx, tz, trot] of [
    [14.6, -2.0, 0.3],
    [15.0, -8.2, -0.4],
  ] as const) {
    const table = buildCocoaHangoutTable(tableAssets, sharedWarmHaloMat);
    table.position.set(tx, 0, tz);
    table.rotation.y = trot;
    scene.add(table);
    colliders.push({ x: tx, z: tz, radius: 1.05 });
  }

  // 5E. Lively Park Attractions (Toy Train, Ferris Wheel, Visitors, Reindeer & Carol Corner)
  const livelyAttractions = buildLivelyAttractions(
    scene,
    textures,
    colliders,
    interactiveObjects,
  );

  // =========================================================================
  // 6. Golden Gift Hunt (5 Hidden Collectible Golden Gifts)
  // =========================================================================
  interface HiddenGiftEntry {
    id: string;
    label: string;
    group: THREE.Group;
    halo: THREE.Mesh;
    collected: boolean;
    baseY: number;
  }
  const hiddenGifts: HiddenGiftEntry[] = [];
  const giftHaloGeo = new THREE.TorusGeometry(0.45, 0.035, 8, 22);
  giftHaloGeo.rotateX(Math.PI / 2);
  const giftHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.78,
  });
  geometries.push(giftHaloGeo);
  materials.push(giftHaloMat);

  const goldenSpots: { id: string; label: string; x: number; z: number }[] = [
    { id: 'gift-arch', label: 'North Arch Gift', x: 2.0, z: -15.2 },
    { id: 'gift-campfire', label: 'Campfire Gift', x: -12.3, z: -5.2 },
    { id: 'gift-bridge', label: 'Pond Bridge Gift', x: -10.5, z: 7.4 },
    { id: 'gift-stall', label: 'Cocoa Stall Gift', x: 12.6, z: -2.8 },
    { id: 'gift-postbox', label: 'North Pole Gift', x: 5.0, z: 11.2 },
  ];

  goldenSpots.forEach((spot, idx) => {
    const gift = buildWrappedGift(
      0.66,
      0.58,
      0.66,
      0xfbbf24,
      0xe11d48,
      geometries,
      materials,
      0x92400e,
      0.48,
      0.88,
      0.18,
    );
    gift.position.set(spot.x, 0.14, spot.z);
    gift.rotation.y = idx * 0.75;

    const halo = new THREE.Mesh(giftHaloGeo, giftHaloMat);
    halo.position.y = 0.92;
    const gSprite = new THREE.Sprite(sharedWarmHaloMat);
    gSprite.position.y = 0.52;
    gSprite.scale.set(1.75, 1.75, 1);
    gift.add(halo, gSprite);

    gift.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData = {
          interactiveType: 'golden-gift',
          giftId: spot.id,
          giftLabel: spot.label,
        };
        interactiveObjects.push(child);
      }
    });

    scene.add(gift);
    hiddenGifts.push({
      id: spot.id,
      label: spot.label,
      group: gift,
      halo,
      collected: false,
      baseY: 0.14,
    });
  });

  // =========================================================================
  // 7. Pooled 3D Sparkle Burst Effect (for Golden Gifts & Tree Bells)
  // =========================================================================
  const sparkleCount = 40;
  const sparklePoolSize = 8;
  interface SparkleSlot {
    active: boolean;
    age: number;
    velocities: Float32Array;
    geometry: THREE.BufferGeometry;
    material: THREE.PointsMaterial;
    points: THREE.Points;
  }
  const sparklePool: SparkleSlot[] = [];
  for (let i = 0; i < sparklePoolSize; i++) {
    const sPos = new Float32Array(sparkleCount * 3);
    const sVel = new Float32Array(sparkleCount * 3);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.PointsMaterial({
      size: 0.36,
      map: textures.snowflakeSprite,
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(sGeo, sMat);
    pts.visible = false;
    pts.frustumCulled = false;
    scene.add(pts);
    sparklePool.push({ active: false, age: 0, velocities: sVel, geometry: sGeo, material: sMat, points: pts });
  }
  let nextSparkle = 0;

  function spawnSparkleBurst(pos: THREE.Vector3, colorHex: number) {
    const slot = sparklePool[nextSparkle];
    nextSparkle = (nextSparkle + 1) % sparklePoolSize;
    slot.active = true;
    slot.age = 0;
    slot.points.visible = true;
    slot.material.color.setHex(colorHex);
    slot.material.opacity = 1;

    const attr = slot.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < sparkleCount; i++) {
      arr[i * 3] = pos.x;
      arr[i * 3 + 1] = pos.y;
      arr[i * 3 + 2] = pos.z;

      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      slot.velocities[i * 3] = Math.cos(a) * spd;
      slot.velocities[i * 3 + 1] = 1.2 + Math.random() * 2.8;
      slot.velocities[i * 3 + 2] = Math.sin(a) * spd;
    }
    attr.needsUpdate = true;
  }

  const magicMoments = buildMagicMoments(
    scene,
    textures,
    colliders,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    spawnSparkleBurst,
  );

  const winterCastle = buildWinterCastle(
    scene,
    textures,
    colliders,
    interactiveObjects,
    spawnSparkleBurst,
  );

  const letterDrops = buildLetterDrops(
    scene,
    textures,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    spawnSparkleBurst,
  );

  const secretGiftRoom = buildSecretGiftRoom(
    scene,
    textures,
    colliders,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    spawnSparkleBurst,
  );
  const auroraFinale = buildAuroraFinale(
    scene,
    textures,
    textures.snowAlbedo.anisotropy || 1,
    interactiveObjects,
    spawnSparkleBurst,
  );

  const interactiveExtras = buildInteractiveExtras(
    scene,
    textures,
    colliders,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    spawnSparkleBurst,
    (targetLabel, hitPos) => {
      onSnowballTargetHit?.(targetLabel, hitPos);
    },
  );

  const northPoleTrainPalace = buildNorthPoleTrainPalace(
    scene,
    textures,
    interactiveObjects,
    spawnSparkleBurst,
  );
  const cinemaTheater = buildCinemaTheaterHall(scene, textures, _isSoftwareGl);
  interactiveObjects.push(...cinemaTheater.interactiveObjects);

  const holidayDelights = buildHolidayDelights(
    scene,
    textures,
    colliders,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    spawnSparkleBurst,
    (x, z) => groundHeightAt(x, z),
    (x, z) => isOnIceRink(x, z),
  );

  const ghostTrail = buildGhostTrail(scene, textures.snowflakeSprite, initialGhostTrail);
  const starConstellation = buildStarConstellation(scene, textures.snowflakeSprite);
  const secretWordClue = buildSecretWordClue(
    scene,
    textures,
    colliders,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    groundHeightAt,
  );
  const timeCapsule = buildTimeCapsule(
    scene,
    textures,
    _isSoftwareGl,
    colliders,
    interactiveObjects,
  );
  const sleighDropChallenge = buildSleighDropChallenge(
    scene,
    textures,
    spawnSparkleBurst,
  );
  const goldenCoins = buildGoldenCoins(
    scene,
    textures.snowflakeSprite,
    colliders,
    interactiveObjects,
    groundHeightAt,
    (pos, colorHex) => spawnSparkleBurst(pos, colorHex ?? 0xfbbf24),
  );
  const parkExpansion = buildParkExpansion(scene, textures, colliders);

  // =========================================================================
  // 8. Natural Perimeter Evergreen Pine Grove (Framing Castle & Park Grounds)
  // =========================================================================
  const pineCount = 96;
  const pineTrunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 2.2, 8);
  const pineLowGeo = new THREE.ConeGeometry(1.6, 3.2, 9);
  const pineMidGeo = new THREE.ConeGeometry(1.22, 2.7, 9);
  const pineTopGeo = new THREE.ConeGeometry(0.8, 2.1, 9);
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.92 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x0d4333, roughness: 0.85 });
  geometries.push(pineTrunkGeo, pineLowGeo, pineMidGeo, pineTopGeo);
  materials.push(pineTrunkMat, pineLeafMat);

  const trunkInst = new THREE.InstancedMesh(pineTrunkGeo, pineTrunkMat, pineCount);
  const lowInst = new THREE.InstancedMesh(pineLowGeo, pineLeafMat, pineCount);
  const midInst = new THREE.InstancedMesh(pineMidGeo, pineLeafMat, pineCount);
  const topInst = new THREE.InstancedMesh(pineTopGeo, pineLeafMat, pineCount);

  for (let i = 0; i < pineCount; i++) {
    const angle = (i / pineCount) * Math.PI * 2 + (i % 3) * 0.04;
    const dist = 37.5 + (i % 5) * 4.2 + Math.sin(i * 1.7) * 1.8;
    let px = Math.cos(angle) * dist;
    let pz = Math.sin(angle) * dist;
    // Keep North Castle Pathway, Courtyard & Gift Room clear of pine trees
    if (Math.abs(px) < 16.5 && pz < -16.0 && pz > -69.0) {
      if (Math.abs(px) < 10.5) {
        pz = -68.5 - (i % 4) * 3.2;
      } else {
        px = (px >= 0 ? 1 : -1) * (16.5 + (i % 4) * 2.4);
      }
    }
    // Keep South Plaza North Pole Express railway corridor clear of pine trees
    if (pz >= 17.5 && pz <= 28.5) {
      pz = pz >= 22.8 ? 29.0 + (i % 4) * 2.2 : 16.2 - (i % 3) * 1.8;
    }
    const sc = 0.85 + ((i * 19) % 35) / 100;

    dummy.scale.set(sc, sc, sc);
    dummy.rotation.y = i * 0.9;

    dummy.position.set(px, 1.1 * sc, pz);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 2.6 * sc, pz);
    dummy.updateMatrix();
    lowInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 4.1 * sc, pz);
    dummy.updateMatrix();
    midInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 5.4 * sc, pz);
    dummy.updateMatrix();
    topInst.setMatrixAt(i, dummy.matrix);

    const tint = i % 3 === 0 ? 0x0f513d : i % 3 === 1 ? 0x0a3d2f : 0x134e3e;
    tmpColor.setHex(tint);
    lowInst.setColorAt(i, tmpColor);
    midInst.setColorAt(i, tmpColor);
    topInst.setColorAt(i, tmpColor);
  }
  [trunkInst, lowInst, midInst, topInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
  });

  // =========================================================================
  // 9. 3D Falling Snowfall Particle System (Spanning Main Park + Castle)
  // =========================================================================
  const snowCount = 1350;
  const snowPos = new Float32Array(snowCount * 3);
  const snowMeta = new Float32Array(snowCount * 2);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 82;
    snowPos[i * 3 + 1] = Math.random() * 25;
    snowPos[i * 3 + 2] = -46 + Math.random() * 84;
    snowMeta[i * 2] = 0.85 + Math.random() * 1.35;
    snowMeta[i * 2 + 1] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    size: 0.24,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(snowGeo);
  materials.push(snowMat);
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  // State & Animation Helpers
  const _colorAnim = new THREE.Color();
  const _giftPosOut = new THREE.Vector3();
  const _levPos = new THREE.Vector3();
  const _treePeakPos = new THREE.Vector3(0, 12.85, 0);
  let treeCelebrationTimer = 0;
  let snowSwirlTimer = 0;
  let treeStarPlaced = false;
  let treeStarLevitating = false;
  let levitateElapsed = 0;
  let levitateTrailTimer = 0;
  const LEVITATE_DURATION = 3.2;
  let treeStarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.6, 12.5),
    new THREE.Vector3(0, 7.2, 6.2),
    new THREE.Vector3(0, 11.4, 2.0),
    _treePeakPos.clone(),
  ]);

  function triggerPlaceStarOnTree(fromPos: THREE.Vector3): boolean {
    if (treeStarLevitating || treeStarPlaced) return false;
    treeStarLevitating = true;
    levitateElapsed = 0;
    levitateTrailTimer = 0;

    const dirX = -fromPos.x;
    const dirZ = -fromPos.z;
    const dist = Math.max(0.001, Math.hypot(dirX, dirZ));
    const step = Math.min(1.4, dist * 0.35);
    const startX = fromPos.x + (dirX / dist) * step;
    const startZ = fromPos.z + (dirZ / dist) * step;
    const startY = Math.max(1.25, fromPos.y - 0.15);

    treeStarCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(startX, startY, startZ),
        new THREE.Vector3(startX * 0.56, startY + 4.4, startZ * 0.56),
        new THREE.Vector3(startX * 0.18, 11.4, startZ * 0.18),
        _treePeakPos.clone(),
      ],
      false,
      'catmullrom',
      0.45,
    );

    _levPos.set(startX, startY, startZ);
    levitatingStarGroup.position.copy(_levPos);
    levitatingStarGroup.scale.setScalar(0.68);
    levitatingStarGroup.visible = true;
    spawnSparkleBurst(_levPos, 0xfbbf24);
    return true;
  }

  function resetTreeStar() {
    treeStarPlaced = false;
    treeStarLevitating = false;
    levitateElapsed = 0;
    levitatingStarGroup.visible = false;
    topStar.scale.setScalar(1);
    topStarHalo.scale.set(4.8, 4.8, 1);
  }

  function triggerSnowSwirl() {
    snowSwirlTimer = 4.2;
  }

  // Live Ambience Preset targets & smooth current values
  let targetSnowCount = 960;
  let currentSnowCount = 960;
  let targetSnowSpeed = 0.95;
  let currentSnowSpeed = 0.95;
  let targetSnowOpacity = 0.8;
  let targetSnowSize = 0.23;
  let targetLampFactor = 1.15;
  let currentLampFactor = 1.15;
  let targetCampfireFactor = 1.18;
  let currentCampfireFactor = 1.18;
  let targetStarFactor = 1.0;
  let currentStarFactor = 1.0;
  let targetTwinkleMult = 0.95;
  let currentTwinkleMult = 0.95;
  let snowIntensityMultiplier = 1.0;
  let festiveLightingBoost = false;
  let weatherSnowCountMult = 1.0;
  let weatherSnowSpeedMult = 0.92;
  let weatherSnowOpacityMult = 1.0;
  let weatherSnowSizeMult = 1.0;
  let weatherWindX = 0.14;
  let weatherFogMult = 1.0;
  let particleDensityScale = 1.0;

  function setWeatherMode(mode: ParkWeatherMode) {
    if (mode === 'blizzard') {
      weatherSnowCountMult = 1.48;
      weatherSnowSpeedMult = 1.85;
      weatherSnowOpacityMult = 1.16;
      weatherSnowSizeMult = 1.24;
      weatherWindX = 2.4;
      weatherFogMult = 1.32;
    } else if (mode === 'calm_night') {
      weatherSnowCountMult = 0.34;
      weatherSnowSpeedMult = 0.48;
      weatherSnowOpacityMult = 0.65;
      weatherSnowSizeMult = 0.86;
      weatherWindX = 0.02;
      weatherFogMult = 0.82;
    } else {
      weatherSnowCountMult = 1.0;
      weatherSnowSpeedMult = 0.92;
      weatherSnowOpacityMult = 1.0;
      weatherSnowSizeMult = 1.0;
      weatherWindX = 0.14;
      weatherFogMult = 1.0;
    }
  }

  function setParticleDensityScale(scale: number) {
    particleDensityScale = THREE.MathUtils.clamp(scale, 0.35, 1.0);
  }

  function getWeatherFogMultiplier(): number {
    return weatherFogMult;
  }

  function setSnowIntensityMultiplier(multiplier: number) {
    snowIntensityMultiplier = THREE.MathUtils.clamp(multiplier, 0.15, 2.6);
  }

  function setFestiveLightingBoost(boost: boolean) {
    festiveLightingBoost = boost;
    if (boost) {
      treeCelebrationTimer = Math.max(treeCelebrationTimer, 6.0);
    }
  }

  function setAmbiencePreset(preset: ParkAmbiencePreset) {
    if (preset === 'cozy') {
      targetSnowCount = 950;
      targetSnowSpeed = 0.95;
      targetSnowOpacity = 0.78;
      targetSnowSize = 0.23;
      targetLampFactor = 1.22;
      targetCampfireFactor = 1.25;
      targetStarFactor = 0.96;
      targetTwinkleMult = 0.85;
    } else if (preset === 'festive') {
      targetSnowCount = snowCount;
      targetSnowSpeed = 1.28;
      targetSnowOpacity = 0.92;
      targetSnowSize = 0.26;
      targetLampFactor = 1.08;
      targetCampfireFactor = 1.0;
      targetStarFactor = 1.24;
      targetTwinkleMult = 1.38;
    } else {
      targetSnowCount = 520;
      targetSnowSpeed = 0.58;
      targetSnowOpacity = 0.52;
      targetSnowSize = 0.19;
      targetLampFactor = 0.68;
      targetCampfireFactor = 0.85;
      targetStarFactor = 0.72;
      targetTwinkleMult = 0.55;
    }
  }

  function groundHeightAt(x: number, z: number): number {
    if (cinemaTheater?.isActive()) {
      return cinemaTheater.groundHeightAt(x, z);
    }
    // Smooth arch height when standing on the Wooden Bridge across the Ice Skating Rink
    const dx = x - pondCenter.x;
    const dz = z - pondCenter.z;
    if (Math.abs(dx) <= 2.65 && Math.abs(dz) <= 0.95) {
      const u = THREE.MathUtils.clamp(dx / 2.65, -1, 1);
      return 0.44 * (1 - u * u);
    }
    if (isOnIceRink(x, z)) {
      return 0.03;
    }
    return 0;
  }

  function isOnIceRink(x: number, z: number): boolean {
    const dx = x - pondCenter.x;
    const dz = z - pondCenter.z;
    if (Math.abs(dx) <= 2.65 && Math.abs(dz) <= 0.95) {
      return false; // Standing on the wooden bridge above the ice
    }
    const nx = dx / 3.45;
    const nz = dz / 5.35;
    return nx * nx + nz * nz <= 1.0;
  }

  function collectGift(giftId: string): THREE.Vector3 | null {
    const entry = hiddenGifts.find((g) => g.id === giftId);
    if (!entry || entry.collected) return null;
    entry.collected = true;
    entry.group.visible = false;
    _giftPosOut.copy(entry.group.position);
    _giftPosOut.y += 0.45;
    spawnSparkleBurst(_giftPosOut, 0xfbbf24);
    return _giftPosOut.clone();
  }

  function resetGiftHunt() {
    for (const g of hiddenGifts) {
      g.collected = false;
      g.group.visible = true;
    }
    treeCelebrationTimer = 0;
  }

  function triggerBellSparkle(bellObject: THREE.Object3D, hitPos: THREE.Vector3) {
    const bellRoot = (bellObject.userData?.bellRoot as THREE.Group | undefined) ?? bellObject;
    const match = treeBells.find((b) => b.group === bellRoot);
    if (match) {
      match.swingTimer = 2.2;
    }
    spawnSparkleBurst(hitPos, 0x7dd3fc);
  }

  function findNearestUncollectedGift(
    pos: THREE.Vector3,
    maxDist = 4.4,
  ): { id: string; label: string } | null {
    let best: { id: string; label: string } | null = null;
    let bestDistSq = maxDist * maxDist;
    for (const hg of hiddenGifts) {
      if (hg.collected) continue;
      const dx = hg.group.position.x - pos.x;
      const dz = hg.group.position.z - pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        best = { id: hg.id, label: hg.label };
      }
    }
    return best;
  }

  function isNearTreeBell(pos: THREE.Vector3, maxDist = 7.4): boolean {
    const d = Math.hypot(pos.x, pos.z);
    return d <= maxDist;
  }

  function ringNearestBell(pos: THREE.Vector3): { bellIndex: number; pos: THREE.Vector3 } | null {
    if (treeBells.length === 0) return null;
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < treeBells.length; i++) {
      const b = treeBells[i].group;
      const dx = b.position.x - pos.x;
      const dz = b.position.z - pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    const chosen = treeBells[bestIdx];
    chosen.swingTimer = 2.4;
    _giftPosOut.copy(chosen.group.position);
    spawnSparkleBurst(_giftPosOut, 0x7dd3fc);
    return { bellIndex: bestIdx, pos: _giftPosOut.clone() };
  }

  let activeSkyAmbienceMode: SkyAmbience = 'starry';
  let resolvedSkyMood: ResolvedSkyMood = 'starry';
  let skyMoodSnowSpeedMult = 1.0;
  let skyMoodSnowCountMult = 1.0;
  let skyMoodWindX = 0;

  function applyResolvedSkyMood(mood: ResolvedSkyMood) {
    resolvedSkyMood = mood;
    if (mood === 'aurora') {
      targetAuroraOpacity = 0.88;
      skyMoodSnowSpeedMult = 1.0;
      skyMoodSnowCountMult = 1.04;
      skyMoodWindX = 0.08;
      starMat.opacity = 0.86;
      moonMat.color.setHex(0xe0f2fe);
      moonHaloMat.color.setHex(0x34d399);
    } else if (mood === 'dusk') {
      targetAuroraOpacity = 0.24;
      skyMoodSnowSpeedMult = 0.86;
      skyMoodSnowCountMult = 0.88;
      skyMoodWindX = 0.05;
      starMat.opacity = 0.56;
      moonMat.color.setHex(0xfef08a);
      moonHaloMat.color.setHex(0xfbbf24);
    } else if (mood === 'storm') {
      targetAuroraOpacity = 0.34;
      skyMoodSnowSpeedMult = 1.62;
      skyMoodSnowCountMult = 1.32;
      skyMoodWindX = 1.45;
      starMat.opacity = 0.42;
      moonMat.color.setHex(0xbae6fd);
      moonHaloMat.color.setHex(0x7dd3fc);
    } else {
      targetAuroraOpacity = 0;
      skyMoodSnowSpeedMult = 1.0;
      skyMoodSnowCountMult = 1.0;
      skyMoodWindX = 0;
      starMat.opacity = 0.9;
      moonMat.color.setHex(0xe0f2fe);
      moonHaloMat.color.setHex(0x7dd3fc);
    }
  }

  function setSkyAmbience(mode: SkyAmbience) {
    activeSkyAmbienceMode = mode;
    const nextResolved = mode === 'auto' ? resolveAutoSkyMood() : mode;
    applyResolvedSkyMood(nextResolved);
  }

  function getResolvedSkyMood(): ResolvedSkyMood {
    if (activeSkyAmbienceMode === 'auto') {
      return resolveAutoSkyMood();
    }
    return resolvedSkyMood;
  }

  function startTreeCelebration() {
    treeCelebrationTimer = 10.0;
    for (const b of treeBells) {
      b.swingTimer = 3.0;
    }
  }

  function triggerSparkleAt(pos: THREE.Vector3, colorHex = 0x7dd3fc) {
    spawnSparkleBurst(pos, colorHex);
  }

  function fillRadarData(
    giftsOut: RadarGiftMarker[],
    lettersOut: RadarLetterMarker[],
    dropOut: { active: boolean; x: number; z: number },
  ) {
    for (let i = 0; i < hiddenGifts.length; i++) {
      const hg = hiddenGifts[i];
      if (!giftsOut[i]) {
        giftsOut[i] = {
          id: hg.id,
          x: hg.group.position.x,
          z: hg.group.position.z,
          collected: hg.collected,
        };
      } else {
        giftsOut[i].id = hg.id;
        giftsOut[i].x = hg.group.position.x;
        giftsOut[i].z = hg.group.position.z;
        giftsOut[i].collected = hg.collected;
      }
    }
    giftsOut.length = hiddenGifts.length;
    letterDrops.fillRadarMarkers(lettersOut);
    magicMoments.getSantaDropRadarState(dropOut);
  }

  let activeQualityTier: ResolvedQualityTier = 'high';
  let frameTick = 0;

  function setQualityTier(tier: ResolvedQualityTier) {
    activeQualityTier = tier;
    goldenCoins.setQualityTier(tier);
    cinemaTheater.setQualityTier(tier);
  }

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    santaPhase: SantaFlightPhase = 'circling',
    exploring = true,
    playerPos?: THREE.Vector3,
    finaleIntensity = 0,
    cameraPos?: THREE.Vector3,
    mysteryPerkActive = false,
    santaWorldPos?: THREE.Vector3,
    lookInertiaX = 0,
    lookInertiaY = 0,
    micBreathLevel = 0,
  ) {
    frameTick += 1;
    const dt = Math.min(delta, 0.05);

    if (activeSkyAmbienceMode === 'auto' && frameTick % 120 === 0) {
      const hourMood = resolveAutoSkyMood();
      if (hourMood !== resolvedSkyMood) {
        applyResolvedSkyMood(hourMood);
      }
    }

    const camY = cameraPos ? cameraPos.y : playerPos ? playerPos.y : 1.7;
    const ridingInSky = finaleIntensity > 0.05 && camY > 4.0;
    const inCinema = cinemaTheater.isActive();
    const insideCinemaHall =
      inCinema &&
      (cinemaTheater.getStage() === 'seated_loading' ||
        cinemaTheater.getStage() === 'watching' ||
        (playerPos ? playerPos.z < CINEMA_THEATER_WORLD_Z + 4.2 : false));
    const insideRoom = !ridingInSky && !inCinema && (playerPos ? secretGiftRoom.isPlayerInsideRoom(playerPos) : false);
    const roofOpenNow = secretGiftRoom.isRoofOpen();
    const hideSkyForRoom = insideRoom && !roofOpenNow;
    const hideSkyAll = hideSkyForRoom || insideCinemaHall;

    // Cull exterior forest & snow when enclosed inside Gift Room or Movie Theater Hall
    skyStarPoints.visible = !hideSkyAll;
    moonGroup.visible = !hideSkyAll;
    auroraA.visible = !hideSkyAll && !inCinema && auroraUniforms.uOpacity.value > 0.01;
    auroraB.visible = !hideSkyAll && !inCinema && auroraUniforms.uOpacity.value > 0.01;
    trunkInst.visible = !insideRoom && !inCinema;
    lowInst.visible = !insideRoom && !inCinema;
    midInst.visible = !insideRoom && !inCinema;
    topInst.visible = !insideRoom && !inCinema;
    snowPoints.visible = !hideSkyForRoom && !inCinema;

    // Smoothly damp live ambience preset parameters + Weather Mode + Adaptive Density Scale
    const snowTierFactor =
      activeQualityTier === 'smooth' ? 0.38 : activeQualityTier === 'high' ? 0.72 : 1.0;
    const desiredSnowCount = Math.min(
      snowCount,
      targetSnowCount *
        snowTierFactor *
        particleDensityScale *
        snowIntensityMultiplier *
        skyMoodSnowCountMult *
        weatherSnowCountMult,
    );
    currentSnowCount = THREE.MathUtils.damp(
      currentSnowCount,
      desiredSnowCount,
      3.2,
      dt,
    );
    const speedFactor = (0.7 + snowIntensityMultiplier * 0.3) * skyMoodSnowSpeedMult * weatherSnowSpeedMult;
    const opacityBoost = THREE.MathUtils.clamp(
      targetSnowOpacity * weatherSnowOpacityMult * (0.85 + snowIntensityMultiplier * 0.15),
      0.2,
      1.0,
    );
    const boostMult = festiveLightingBoost ? 1.38 : 1.0;
    currentSnowSpeed = THREE.MathUtils.damp(currentSnowSpeed, targetSnowSpeed * speedFactor, 3.2, dt);
    snowMat.opacity = THREE.MathUtils.damp(snowMat.opacity, opacityBoost, 3.2, dt);
    snowMat.size = THREE.MathUtils.damp(snowMat.size, targetSnowSize * weatherSnowSizeMult, 3.2, dt);
    currentLampFactor = THREE.MathUtils.damp(currentLampFactor, targetLampFactor * boostMult, 3.2, dt);
    currentCampfireFactor = THREE.MathUtils.damp(currentCampfireFactor, targetCampfireFactor * (festiveLightingBoost ? 1.2 : 1.0), 3.2, dt);
    currentStarFactor = THREE.MathUtils.damp(currentStarFactor, targetStarFactor * boostMult, 3.2, dt);
    currentTwinkleMult = THREE.MathUtils.damp(currentTwinkleMult, targetTwinkleMult * (festiveLightingBoost ? 1.45 : 1.0), 3.2, dt);

    const activeSnowDrawCount = Math.max(80, Math.min(snowCount, Math.round(currentSnowCount)));
    snowGeo.setDrawRange(0, activeSnowDrawCount);

    lampAssets.glassMat.emissiveIntensity = 0.88 * currentLampFactor;
    sharedWarmHaloMat.opacity = THREE.MathUtils.clamp(0.68 * currentLampFactor, 0.35, 0.96);

    // Aurora smooth fade & shimmer
    auroraUniforms.uTime.value = reducedMotion ? 0 : elapsed;
    auroraUniforms.uOpacity.value = THREE.MathUtils.damp(
      auroraUniforms.uOpacity.value,
      targetAuroraOpacity,
      3.5,
      dt,
    );

    // Tree celebration mode countdown
    if (treeCelebrationTimer > 0) {
      treeCelebrationTimer = Math.max(0, treeCelebrationTimer - dt);
    }
    const celebrating = treeCelebrationTimer > 0;

    // Levitating Christmas Star soaring to Giant Tree peak
    if (treeStarLevitating) {
      levitateElapsed += dt;
      levitateTrailTimer += dt;
      const u = Math.min(1, levitateElapsed / LEVITATE_DURATION);
      const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      treeStarCurve.getPointAt(eased, _levPos);
      levitatingStarGroup.position.copy(_levPos);
      if (!reducedMotion) {
        levitatingStarGroup.rotation.y = elapsed * 4.4;
      }
      levitatingStarGroup.scale.setScalar(0.68 + 0.42 * Math.sin(u * Math.PI * 0.5));
      if (levitateTrailTimer >= 0.07) {
        levitateTrailTimer = 0;
        spawnSparkleBurst(_levPos, u > 0.7 ? 0xfef08a : 0xfbbf24);
      }
      if (u >= 1) {
        treeStarLevitating = false;
        levitatingStarGroup.visible = false;
        treeStarPlaced = true;
        startTreeCelebration();
        treeCelebrationTimer = 14.0;
        spawnSparkleBurst(_treePeakPos, 0xfef08a);
        onTreeStarCrowned?.(_treePeakPos);
      }
    }

    if (!insideRoom) {
      // Giant tree fairy bulb twinkle (throttled on Smooth/High tiers)
      const twinkleSkip =
        activeQualityTier === 'smooth' ? 3 : activeQualityTier === 'high' ? 2 : 1;
      if (frameTick % twinkleSkip === 0) {
        const twinkleFreq = reducedMotion ? 0.4 : (celebrating ? 6.5 : 2.2) * currentTwinkleMult;
        for (let i = 0; i < bulbCount; i++) {
          const wave = celebrating
            ? 0.5 + 0.5 * Math.sin(elapsed * twinkleFreq + i * 0.45)
            : 0.62 + 0.38 * Math.sin(elapsed * twinkleFreq + i * 0.7);
          _colorAnim.copy(bulbBaseColors[i]).multiplyScalar(
            (celebrating ? 0.7 + wave * 0.8 : wave) * (0.78 + currentStarFactor * 0.22),
          );
          fairyInstances.setColorAt(i, _colorAnim);
        }
        if (fairyInstances.instanceColor) {
          fairyInstances.instanceColor.needsUpdate = true;
        }
      }

      if (treeStarPlaced) {
        starLight.intensity =
          (celebrating ? 92 + Math.sin(elapsed * 8) * 20 : 72) * currentStarFactor;
        topStar.scale.setScalar(1.36 + (reducedMotion ? 0 : Math.sin(elapsed * 3.2) * 0.08));
        topStarHalo.scale.setScalar(6.8 + (reducedMotion ? 0 : Math.sin(elapsed * 2.6) * 0.55));
      } else {
        starLight.intensity =
          (celebrating ? 68 + Math.sin(elapsed * 8) * 18 : 50) * currentStarFactor;
      }
      if (!reducedMotion) {
        topStar.rotation.y = celebrating || treeStarPlaced ? elapsed * 2.2 : Math.sin(elapsed * 0.65) * 0.35;
      }

      // Tree Bell swinging
      for (let i = 0; i < treeBells.length; i++) {
        const entry = treeBells[i];
        if (entry.swingTimer > 0) {
          entry.swingTimer = Math.max(0, entry.swingTimer - dt);
          if (!reducedMotion) {
            entry.group.rotation.z = Math.sin(elapsed * 14) * 0.25 * (entry.swingTimer / 2.2);
          }
        } else {
          entry.group.rotation.z = THREE.MathUtils.damp(entry.group.rotation.z, 0, 8, dt);
        }
      }

      // Hidden Golden Gifts gentle levitation & halo spin
      for (let i = 0; i < hiddenGifts.length; i++) {
        const g = hiddenGifts[i];
        if (g.collected) continue;
        if (!reducedMotion) {
          g.group.position.y = g.baseY + Math.sin(elapsed * 2.4 + i) * 0.09;
          g.group.rotation.y += dt * 0.75;
          g.halo.rotation.z += dt * 1.4;
        }
      }

      // Campfire flicker & rising embers (responds dynamically to Mic Breath lift!)
      const clampedBreath = THREE.MathUtils.clamp(micBreathLevel, 0, 1);
      if (!reducedMotion) {
        const flick = 0.9 + Math.sin(elapsed * 16) * 0.08 + Math.cos(elapsed * 23) * 0.06 + clampedBreath * 0.25;
        campfireLight.intensity = 21 * flick * (currentCampfireFactor + clampedBreath * 0.75);
        flameOuter.scale.set(
          0.95 + Math.sin(elapsed * 13) * 0.08 + clampedBreath * 0.14,
          flick,
          0.95 + Math.cos(elapsed * 11) * 0.08 + clampedBreath * 0.14,
        );
        flameInner.scale.set(0.92 + Math.cos(elapsed * 17) * 0.08, flick * 1.04, 0.92);
        emberMat.size = 0.14 + clampedBreath * 0.14;

        const eAttr = emberGeo.attributes.position as THREE.BufferAttribute;
        const eArr = eAttr.array as Float32Array;
        const emberInertiaX = THREE.MathUtils.clamp(lookInertiaX * 0.28, -0.85, 0.85);
        const emberLiftMult = 1 + clampedBreath * 2.55;
        for (let i = 0; i < emberCount; i++) {
          eArr[i * 3 + 1] += emberSpeed[i] * emberLiftMult * dt;
          eArr[i * 3] += (Math.sin(elapsed * 3.5 + i) * (0.18 + clampedBreath * 0.55) + emberInertiaX) * dt;
          eArr[i * 3 + 2] += Math.cos(elapsed * 3.1 + i) * (0.18 + clampedBreath * 0.55) * dt;
          if (eArr[i * 3 + 1] > 2.9 + clampedBreath * 1.6) {
            eArr[i * 3] = (Math.random() - 0.5) * 0.55;
            eArr[i * 3 + 1] = 0.2;
            eArr[i * 3 + 2] = (Math.random() - 0.5) * 0.55;
          }
        }
        eAttr.needsUpdate = true;
      }
    }

    if (!hideSkyForRoom) {
      // Falling snow update (supports interactive Snow Globe vortex swirl + Sky Mood wind!)
      if (snowSwirlTimer > 0) {
        snowSwirlTimer = Math.max(0, snowSwirlTimer - dt);
      }
      const swirlActive = snowSwirlTimer > 0 && !reducedMotion;
      const posAttr = snowGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const speedMult = (reducedMotion ? 0.2 : swirlActive ? 1.85 : 1.0) * currentSnowSpeed;
      const breezeGustX = reducedMotion
        ? 0
        : Math.sin(elapsed * 0.24) * 0.42 + Math.cos(elapsed * 0.61) * 0.18;
      const inertiaDriftX = reducedMotion
        ? 0
        : THREE.MathUtils.clamp(lookInertiaX * 1.4, -3.5, 3.5) + skyMoodWindX + weatherWindX + breezeGustX;
      const inertiaLiftY = reducedMotion ? 0 : THREE.MathUtils.clamp(lookInertiaY * 0.75, -1.6, 1.6);
      for (let i = 0; i < activeSnowDrawCount; i++) {
        const idx = i * 3;
        const spd = snowMeta[i * 2];
        const ph = snowMeta[i * 2 + 1];
        arr[idx + 1] -= spd * speedMult * dt;
        if (!reducedMotion) {
          if (swirlActive) {
            const rx = arr[idx];
            const rz = arr[idx + 2] + 11;
            arr[idx] += (-rz * 0.48 + Math.sin(elapsed * 2.2 + ph) * 2.4) * dt;
            arr[idx + 2] += (rx * 0.48 + Math.cos(elapsed * 2.0 + ph) * 2.4) * dt;
            arr[idx + 1] += Math.sin(elapsed * 3.0 + ph) * 1.6 * dt;
          } else {
            arr[idx] += (Math.sin(elapsed * 0.9 + ph) * 0.22 + inertiaDriftX * (0.4 + (i % 5) * 0.14)) * dt;
            arr[idx + 2] += (Math.cos(elapsed * 0.7 + ph) * 0.16 + inertiaDriftX * 0.25) * dt;
            arr[idx + 1] += inertiaLiftY * 0.45 * dt;
          }
        }
        if (arr[idx + 1] < 0) {
          arr[idx + 1] = 25;
          arr[idx] = (Math.random() - 0.5) * 82;
          arr[idx + 2] = -46 + Math.random() * 84;
        }
      }
      posAttr.needsUpdate = true;
    }

    if (insideRoom || inCinema) {
      starLight.intensity = 0;
      campfireLight.intensity = 0;
    }
    starLight.visible = starLight.intensity > 0.05;
    campfireLight.visible = campfireLight.intensity > 0.05;

    // Sparkle bursts update
    for (let i = 0; i < sparklePool.length; i++) {
      const slot = sparklePool[i];
      if (!slot.active) continue;
      slot.age += dt;
      const t = slot.age / 1.1;
      if (t >= 1) {
        slot.active = false;
        slot.points.visible = false;
        continue;
      }
      const attr = slot.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let j = 0; j < sparkleCount; j++) {
        const idx = j * 3;
        slot.velocities[idx + 1] -= 3.8 * dt;
        arr[idx] += slot.velocities[idx] * dt;
        arr[idx + 1] += slot.velocities[idx + 1] * dt;
        arr[idx + 2] += slot.velocities[idx + 2] * dt;
      }
      attr.needsUpdate = true;
      slot.material.opacity = Math.max(0, 1 - t);
    }

    // Update continuous lively attractions, castle, letter drops, secret room & visitors
    livelyAttractions.update(elapsed, delta, reducedMotion, activeQualityTier, insideRoom);
    magicMoments.update(elapsed, delta, reducedMotion);
    winterCastle.update(
      elapsed,
      delta,
      reducedMotion,
      celebrating,
      santaPhase,
      activeQualityTier,
      insideRoom || inCinema,
    );
    letterDrops.update(elapsed, delta, reducedMotion, exploring);
    secretGiftRoom.update(elapsed, delta, reducedMotion, playerPos);
    auroraFinale.update(elapsed, delta, reducedMotion, finaleIntensity, camY);
    interactiveExtras.update(
      elapsed,
      delta,
      reducedMotion,
      playerPos,
      mysteryPerkActive && !ridingInSky,
      insideRoom,
    );
    const delightResult = holidayDelights.update(
      elapsed,
      delta,
      reducedMotion,
      playerPos,
      santaWorldPos,
      insideRoom,
      activeQualityTier,
      exploring,
    );
    ghostTrail.update(elapsed, delta, reducedMotion, insideRoom);
    starConstellation.update(elapsed, delta, reducedMotion, insideRoom);
    secretWordClue.update(elapsed, insideRoom);
    timeCapsule.update(elapsed, delta, reducedMotion, insideRoom);
    goldenCoins.update(elapsed, dt, reducedMotion, exploring, insideRoom || inCinema, ridingInSky);
    cinemaTheater.update(elapsed, dt, reducedMotion);
    parkExpansion.update(
      elapsed,
      dt,
      reducedMotion,
      getResolvedSkyMood(),
      !hideSkyAll,
      !insideRoom && !inCinema,
      activeQualityTier,
    );
    const sleighDropHit = sleighDropChallenge.update(elapsed, delta, reducedMotion, insideRoom || inCinema);
    if (sleighDropHit) {
      onSleighDropHit?.(sleighDropHit);
    }
    if (delightResult.niceScannedPos) {
      onNiceScanned?.(delightResult.niceScannedPos);
    }
    if (delightResult.steppedNote) {
      onSteppingStone?.(delightResult.steppedNote);
    }
    if (delightResult.candyCollected) {
      onCandyCollected?.(delightResult.candyCollected);
    }
  }

  function clampPlayerPosition(pos: THREE.Vector3) {
    if (cinemaTheater.isActive()) {
      cinemaTheater.clampPlayerPosition(pos);
      return;
    }
    secretGiftRoom.clampRoomAwarePosition(pos, winterCastle.clampPlayerPosition);
  }

  function resetCastlePuzzle() {
    letterDrops.reset();
    secretGiftRoom.resetPuzzle();
  }

  function dispose() {
    livelyAttractions.dispose();
    magicMoments.dispose();
    winterCastle.dispose();
    letterDrops.dispose();
    secretGiftRoom.dispose();
    auroraFinale.dispose();
    interactiveExtras.dispose();
    holidayDelights.dispose();
    ghostTrail.dispose();
    starConstellation.dispose();
    northPoleTrainPalace.dispose();
    secretWordClue.dispose();
    timeCapsule.dispose();
    sleighDropChallenge.dispose();
    goldenCoins.dispose();
    cinemaTheater.dispose();
    parkExpansion.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    sparklePool.forEach((s) => {
      s.geometry.dispose();
      s.material.dispose();
    });
  }

  function tapConstellationStar(obj: THREE.Object3D): StarTapResult | null {
    const res = starConstellation.tapStarObject(obj);
    if (res) {
      spawnSparkleBurst(res.worldPos, res.justCompleted ? 0xfbbf24 : 0x7dd3fc);
    }
    return res;
  }

  return {
    colliders,
    interactiveObjects,
    constellationTargets: starConstellation.constellationTargets,
    parkMaxRadius,
    groundHeightAt,
    isOnIceRink,
    clampPlayerPosition,
    collectGift,
    findNearestUncollectedGift,
    resetGiftHunt,
    triggerBellSparkle,
    isNearTreeBell,
    ringNearestBell,
    setSkyAmbience,
    setAmbiencePreset,
    setWeatherMode,
    setParticleDensityScale,
    getWeatherFogMultiplier,
    setSnowIntensityMultiplier,
    setFestiveLightingBoost,
    setQualityTier,
    startTreeCelebration,
    setGreeting: magicMoments.setGreeting,
    setCreatorGreeting: auroraFinale.setCreatorGreeting,
    releaseWishLantern: magicMoments.releaseWishLantern,
    triggerSantaDrop: magicMoments.triggerSantaDrop,
    collectSantaDrop: magicMoments.collectSantaDrop,
    checkSantaDropProximity: magicMoments.checkSantaDropProximity,
    hasActiveSantaDrop: magicMoments.hasActiveSantaDrop,
    collectLetterDrop: letterDrops.collectById,
    checkLetterDropProximity: letterDrops.checkProximity,
    triggerNextLetterFromSanta: letterDrops.triggerNextFromSanta,
    getNearestLetterHint: letterDrops.getNearestHint,
    hasPendingLetterDrops: letterDrops.hasPendingDrops,
    setLetterCollectedSlots: secretGiftRoom.setCollectedSlots,
    setVisitorName: (name: string) => {
      secretGiftRoom.setVisitorName(name);
      auroraFinale.setVisitorName(name);
      northPoleTrainPalace.setVisitorName(name);
    },
    openSecretDoor: secretGiftRoom.openDoor,
    openGiantGift: secretGiftRoom.openGiantGift,
    isDoorUnlocked: secretGiftRoom.isDoorUnlocked,
    isDoorOpen: secretGiftRoom.isDoorOpen,
    isGiantGiftOpened: secretGiftRoom.isGiantGiftOpened,
    isRoofOpen: secretGiftRoom.isRoofOpen,
    collectSkyStar: auroraFinale.collectSkyStar,
    isSkyStarCollected: auroraFinale.isSkyStarCollected,
    resetSkyStar: auroraFinale.resetSkyStar,
    triggerPlaceStarOnTree,
    isTreeStarPlaced: () => treeStarPlaced,
    isTreeStarLevitating: () => treeStarLevitating,
    resetTreeStar,
    isPlayerInsideRoom: secretGiftRoom.isPlayerInsideRoom,
    isPlayerNearDoor: secretGiftRoom.isPlayerNearDoor,
    isPlayerNearGiantGift: secretGiftRoom.isPlayerNearGiantGift,
    getDoorWorldPos: secretGiftRoom.getDoorWorldPos,
    getRoomEntryTarget: secretGiftRoom.getRoomEntryTarget,
    getCourtyardExitTarget: secretGiftRoom.getCourtyardExitTarget,
    resetCastlePuzzle,
    setMysteryOpenedToday: interactiveExtras.setMysteryOpenedToday,
    openMysteryGiftVisual: interactiveExtras.openMysteryGiftVisual,
    isPlayerNearMysteryGift: interactiveExtras.isPlayerNearMysteryGift,
    isPlayerNearSnowballGame: interactiveExtras.isPlayerNearSnowballGame,
    isPlayerNearWishWall: interactiveExtras.isPlayerNearWishWall,
    throwSnowball: interactiveExtras.throwSnowball,
    emitFootSparkle: interactiveExtras.emitFootSparkle,
    updateWishes: interactiveExtras.updateWishes,
    setVipInviteWish: interactiveExtras.setVipInviteWish,
    triggerCompanionReindeerFeed: livelyAttractions.triggerReindeerFeed,
    getTrainWorldPos: livelyAttractions.getTrainWorldPos,
    fillRadarData,
    triggerSparkleAt,
    isPlayerNearPostOffice: holidayDelights.isPlayerNearPostOffice,
    isPlayerNearFireplace: holidayDelights.isPlayerNearFireplace,
    isPlayerNearTelescope: holidayDelights.isPlayerNearTelescope,
    isPlayerNearClockTower: holidayDelights.isPlayerNearClockTower,
    isPlayerNearCocoaStall: holidayDelights.isPlayerNearCocoaStall,
    isPlayerNearSleighPortal: holidayDelights.isPlayerNearSleighPortal,
    getTelescopeEyepiecePos: holidayDelights.getTelescopeEyepiecePos,
    collectCandyCaneById: holidayDelights.collectCandyCaneById,
    getCandyCanesCollectedCount: holidayDelights.getCandyCanesCollectedCount,
    resetCandyCanes: holidayDelights.resetCandyCanes,
    triggerNiceScan: holidayDelights.triggerNiceScan,
    triggerSteppingStoneByIndex: holidayDelights.triggerSteppingStoneByIndex,
    triggerClockCelebration: holidayDelights.triggerClockCelebration,
    triggerCarillonNote: holidayDelights.triggerCarillonNote,
    getCarillonMatchedCount: holidayDelights.getCarillonMatchedCount,
    isClockCelebrating: holidayDelights.isClockCelebrating,
    triggerCocoaWarmth: holidayDelights.triggerCocoaWarmth,
    isCocoaWarmthActive: holidayDelights.isCocoaWarmthActive,
    setSleighPortalUnlocked: holidayDelights.setSleighPortalUnlocked,
    emitWandSparkle: holidayDelights.emitWandSparkle,
    setSnowGlobeActive: holidayDelights.setSnowGlobeActive,
    setPostalBoardConfig: holidayDelights.setPostalBoardConfig,
    getPostalBoardWorldPos: holidayDelights.getPostalBoardWorldPos,
    triggerSnowSwirl,
    isPlayerNearWorkshopTerminal: winterCastle.isPlayerNearWorkshopTerminal,
    tapConstellationStar,
    getConstellationProgress: starConstellation.getProgress,
    setGhostTrailWaypoints: ghostTrail.setWaypoints,
    setSecretWordClue: secretWordClue.setSecretWord,
    getSecretWordClue: secretWordClue.getSecretWord,
    isPlayerNearSecretClue: secretWordClue.isPlayerNear,
    getSecretClueWorldPos: secretWordClue.getWorldPos,
    getResolvedSkyMood,
    setTimeCapsuleState: timeCapsule.setState,
    isPlayerNearTimeCapsule: timeCapsule.isPlayerNear,
    getTimeCapsuleWorldPos: timeCapsule.getWorldPos,
    setSleighDropActive: sleighDropChallenge.setActive,
    resetSleighDropRun: sleighDropChallenge.resetRun,
    dropSleighGift: sleighDropChallenge.dropPackage,
    getSleighDropState: sleighDropChallenge.getState,
    collectGoldenCoinByIndex: (index: number) => Boolean(goldenCoins.collectByIndex(index)),
    checkGoldenCoinProximity: (pos: THREE.Vector3) => Boolean(goldenCoins.checkProximity(pos)),
    triggerCoinShower: goldenCoins.triggerCoinShower,
    isPlayerNearLuckyChest: goldenCoins.isPlayerNearChest,
    setLuckyChestReady: goldenCoins.setChestReady,
    setLuckyChestEnabled: goldenCoins.setChestEnabled,
    setCoinDropMultiplier: goldenCoins.setCoinDropMultiplier,
    triggerLuckyChestOpenVisual: goldenCoins.triggerChestOpenVisual,
    getLuckyChestWorldPos: goldenCoins.getChestWorldPos,
    northPoleTrainPalace,
    cinemaTheater,
    spawnFootprint: parkExpansion.spawnFootprint,
    update,
    dispose,
  };
}
