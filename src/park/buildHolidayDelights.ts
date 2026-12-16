import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import { TOTAL_CANDY_CANES, type ColliderCircle, type ResolvedQualityTier } from './types';

export interface SteppingStoneTrigger {
  stepIndex: number;
  pos: THREE.Vector3;
  melodyComplete: boolean;
}

export interface CandyCollectResult {
  id: string;
  count: number;
  total: number;
  complete: boolean;
  pos: THREE.Vector3;
}

export interface CarillonTriggerResult {
  noteIndex: number;
  matchedCount: number;
  goldenTriggered: boolean;
  pos: THREE.Vector3;
}

export interface HolidayDelightsHandle {
  isPlayerNearPostOffice: (pos: THREE.Vector3) => boolean;
  isPlayerNearFireplace: (pos: THREE.Vector3) => boolean;
  isPlayerNearTelescope: (pos: THREE.Vector3) => boolean;
  isPlayerNearClockTower: (pos: THREE.Vector3) => boolean;
  isPlayerNearCocoaStall: (pos: THREE.Vector3) => boolean;
  isPlayerNearSleighPortal: (pos: THREE.Vector3) => boolean;
  getTelescopeEyepiecePos: (out: THREE.Vector3) => THREE.Vector3;
  collectCandyCaneById: (id: string) => CandyCollectResult | null;
  checkCandyCaneProximity: (pos: THREE.Vector3) => CandyCollectResult | null;
  getCandyCanesCollectedCount: () => number;
  resetCandyCanes: () => void;
  triggerNiceScan: () => { pos: THREE.Vector3 } | null;
  triggerSteppingStoneByIndex: (idx: number) => SteppingStoneTrigger | null;
  triggerClockCelebration: () => { triggered: boolean; pos: THREE.Vector3 };
  triggerCarillonNote: (noteIndex: number) => CarillonTriggerResult;
  getCarillonMatchedCount: () => number;
  isClockCelebrating: () => boolean;
  triggerCocoaWarmth: () => { pos: THREE.Vector3 };
  isCocoaWarmthActive: () => boolean;
  setSleighPortalUnlocked: (unlocked: boolean) => void;
  emitWandSparkle: (pos: THREE.Vector3, isGold?: boolean) => void;
  setSnowGlobeActive: (active: boolean) => void;
  setPostalBoardConfig: (enabled: boolean, imageUrl: string, directLinkUrl: string) => void;
  getPostalBoardWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    playerPos?: THREE.Vector3,
    santaWorldPos?: THREE.Vector3,
    insideRoom?: boolean,
    qualityTier?: ResolvedQualityTier,
    exploring?: boolean,
  ) => {
    niceScannedPos: THREE.Vector3 | null;
    steppedNote: SteppingStoneTrigger | null;
    candyCollected: CandyCollectResult | null;
    clockSparklePos: THREE.Vector3 | null;
  };
  dispose: () => void;
}

export const POST_OFFICE_POS = new THREE.Vector3(-4.85, 0, -21.5);
export const POSTAL_BOARD_POS = new THREE.Vector3(-8.35, 0, -22.4);
export const NICE_ARCH_POS = new THREE.Vector3(0, 0, -15.6);
export const CLOCK_TOWER_POS = new THREE.Vector3(7.6, 0, -10.8);
export const FIREPLACE_POS = new THREE.Vector3(-8.8, 0, -35.8);
export const TELESCOPE_POS = new THREE.Vector3(-7.4, 0, -29.6);
export const COCOA_STALL_POS = new THREE.Vector3(15.8, 0, -5.0);
export const SLEIGH_PORTAL_POS = new THREE.Vector3(-2.6, 0, 10.6);

const STEPPING_STONE_COORDS: ReadonlyArray<[number, number, number]> = [
  [-4.2, 8.2, 0x7dd3fc],
  [-2.0, 9.2, 0xfbbf24],
  [0.4, 9.5, 0x34d399],
  [2.8, 8.9, 0xff5a5f],
  [5.1, 7.6, 0xc4b5fd],
  [7.1, 5.8, 0x7dd3fc],
  [8.8, 3.6, 0xfde047],
];

const CANDY_CANE_SPOTS: ReadonlyArray<{ id: string; x: number; z: number; label: string }> = [
  { id: 'cane-promenade', x: 3.8, z: 18.2, label: 'Promenade Lantern' },
  { id: 'cane-pond', x: -18.8, z: 9.5, label: 'Skating Overlook' },
  { id: 'cane-snowball', x: -19.5, z: -11.8, label: 'Snowball Edge' },
  { id: 'cane-ferris', x: 17.8, z: -14.2, label: 'Ferris View' },
  { id: 'cane-post', x: -3.4, z: -19.2, label: 'Post Office Path' },
  { id: 'cane-courtyard', x: 8.4, z: -38.5, label: 'Castle Courtyard' },
  { id: 'cane-hearth', x: -6.2, z: -39.8, label: 'Royal Hearth' },
];

function formatCountdown(msRemaining: number, fallbackBanner: string): string {
  if (msRemaining <= 0) return fallbackBanner;
  const totalSec = Math.floor(msRemaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(days).padStart(2, '0')}d ${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function buildHolidayDelights(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
  maxAnisotropy: number,
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
  groundHeightAt: (x: number, z: number) => number = () => 0,
  isOnIceRink: (x: number, z: number) => boolean = () => false,
): HolidayDelightsHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x78350f,
    emissiveIntensity: 0.2,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x162138,
    roughness: 0.38,
    metalness: 0.82,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x4c2b18,
    roughness: 0.82,
  });
  const snowTrimMat = new THREE.MeshStandardMaterial({
    map: textures.snowAlbedo,
    color: 0xf1f7ff,
    roughness: 0.72,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.34,
    metalness: 0.18,
  });
  const warmGlowHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfef08a,
    transparent: true,
    opacity: 0.76,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(brassMat, ironMat, woodMat, snowTrimMat, crimsonMat, warmGlowHaloMat);

  // =========================================================================
  // 1. North Pole Post Office Kiosk & Express Mailbox (-4.85, 0, -21.5)
  // =========================================================================
  const postOfficeGroup = new THREE.Group();
  postOfficeGroup.position.copy(POST_OFFICE_POS);
  postOfficeGroup.rotation.y = Math.PI * 0.42;

  const postBaseGeo = new THREE.BoxGeometry(1.75, 0.22, 1.35);
  const postPillarGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.35, 10);
  const postRoofGeo = new THREE.ConeGeometry(1.45, 0.95, 4);
  postRoofGeo.rotateY(Math.PI / 4);
  const mailboxBodyGeo = new THREE.BoxGeometry(0.68, 0.88, 0.54);
  const mailboxArchGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.68, 12);
  mailboxArchGeo.rotateZ(Math.PI / 2);
  const postSlotGeo = new THREE.BoxGeometry(0.42, 0.08, 0.08);
  const postSignGeo = new THREE.PlaneGeometry(1.45, 0.44);
  geometries.push(
    postBaseGeo,
    postPillarGeo,
    postRoofGeo,
    mailboxBodyGeo,
    mailboxArchGeo,
    postSlotGeo,
    postSignGeo,
  );

  const postBase = new THREE.Mesh(postBaseGeo, woodMat);
  postBase.position.y = 0.11;
  postBase.receiveShadow = true;

  for (const sx of [-0.65, 0.65]) {
    const p = new THREE.Mesh(postPillarGeo, woodMat);
    p.position.set(sx, 1.25, -0.35);
    p.castShadow = true;
    postOfficeGroup.add(p);
  }

  const postRoof = new THREE.Mesh(postRoofGeo, crimsonMat);
  postRoof.position.set(0, 2.75, -0.1);
  const postRoofSnow = new THREE.Mesh(postRoofGeo, snowTrimMat);
  postRoofSnow.position.set(0, 2.83, -0.1);
  postRoofSnow.scale.set(0.95, 0.88, 0.95);

  const mailBox = new THREE.Mesh(mailboxBodyGeo, crimsonMat);
  mailBox.position.set(0, 0.88, 0.12);
  mailBox.castShadow = true;

  const mailArch = new THREE.Mesh(mailboxArchGeo, crimsonMat);
  mailArch.position.set(0, 1.32, 0.12);

  const mailPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.45, 10), ironMat);
  geometries.push(mailPedestal.geometry);
  mailPedestal.position.set(0, 0.34, 0.12);

  const mailSlot = new THREE.Mesh(postSlotGeo, brassMat);
  mailSlot.position.set(0, 1.15, 0.41);

  // North Pole Post Signboard
  const postSignCanvas = document.createElement('canvas');
  postSignCanvas.width = 512;
  postSignCanvas.height = 160;
  const pCtx = postSignCanvas.getContext('2d')!;
  const pGrad = pCtx.createLinearGradient(0, 0, 512, 160);
  pGrad.addColorStop(0, '#09152c');
  pGrad.addColorStop(1, '#182b4d');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 512, 160);
  pCtx.strokeStyle = '#fbbf24';
  pCtx.lineWidth = 6;
  pCtx.strokeRect(8, 8, 496, 144);
  pCtx.fillStyle = '#fde68a';
  pCtx.font = 'bold 34px Georgia, serif';
  pCtx.textAlign = 'center';
  pCtx.textBaseline = 'middle';
  pCtx.fillText('NORTH POLE POST', 256, 62);
  pCtx.fillStyle = '#7dd3fc';
  pCtx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  pCtx.fillText('WRITE & STAMP HOLIDAY CARD', 256, 110);

  const postSignTex = new THREE.CanvasTexture(postSignCanvas);
  postSignTex.colorSpace = THREE.SRGBColorSpace;
  postSignTex.anisotropy = maxAnisotropy;
  const postSignMat = new THREE.MeshStandardMaterial({
    map: postSignTex,
    emissive: 0x1e3a8a,
    emissiveMap: postSignTex,
    emissiveIntensity: 0.72,
    roughness: 0.3,
  });
  materials.push(postSignMat);

  const postSign = new THREE.Mesh(postSignGeo, postSignMat);
  postSign.position.set(0, 2.08, 0.16);

  const postHalo = new THREE.Sprite(warmGlowHaloMat);
  postHalo.position.set(0, 1.48, 0.36);
  postHalo.scale.set(1.75, 1.75, 1);

  const postHitGeo = new THREE.BoxGeometry(1.5, 2.2, 1.2);
  const invisibleHitMat = new THREE.MeshBasicMaterial({ visible: false });
  geometries.push(postHitGeo);
  materials.push(invisibleHitMat);
  const postHit = new THREE.Mesh(postHitGeo, invisibleHitMat);
  postHit.position.set(0, 1.1, 0.1);
  postHit.userData = { interactiveType: 'post-office' };
  interactiveObjects.push(postHit);

  postOfficeGroup.add(
    postBase,
    postRoof,
    postRoofSnow,
    mailPedestal,
    mailBox,
    mailArch,
    mailSlot,
    postSign,
    postHalo,
    postHit,
  );
  scene.add(postOfficeGroup);
  colliders.push({ x: POST_OFFICE_POS.x, z: POST_OFFICE_POS.z, radius: 1.05 });

  // =========================================================================
  // 1B. Large North Pole Postal Spot Billboard (Directly Behind Post Office, Facing Christmas Tree)
  // =========================================================================
  const postalBoardRotY = Math.atan2(0 - POSTAL_BOARD_POS.x, 0 - POSTAL_BOARD_POS.z);
  const postalBoardGroup = new THREE.Group();
  postalBoardGroup.position.copy(POSTAL_BOARD_POS);
  postalBoardGroup.rotation.y = postalBoardRotY;

  const pbPlinthGeo = new THREE.BoxGeometry(0.76, 0.44, 0.76);
  const pbPlinthSnowGeo = new THREE.BoxGeometry(0.84, 0.12, 0.84);
  const pbPostGeo = new THREE.CylinderGeometry(0.16, 0.2, 6.72, 10);
  const pbCollarGeo = new THREE.TorusGeometry(0.22, 0.045, 8, 16);
  pbCollarGeo.rotateX(Math.PI / 2);
  const pbBraceGeo = new THREE.BoxGeometry(0.15, 1.32, 0.15);
  const pbRearStrutGeo = new THREE.BoxGeometry(0.14, 2.05, 0.14);
  const pbBackingGeo = new THREE.BoxGeometry(5.86, 3.44, 0.26);
  const pbCorniceGeo = new THREE.BoxGeometry(6.18, 0.24, 0.52);
  const pbCorniceSnowGeo = new THREE.BoxGeometry(6.24, 0.15, 0.56);
  const pbTrimHGeo = new THREE.BoxGeometry(5.68, 0.12, 0.08);
  const pbTrimVGeo = new THREE.BoxGeometry(0.12, 3.12, 0.08);
  const pbFinialGeo = new THREE.SphereGeometry(0.13, 10, 10);
  const pbCrestGeo = new THREE.BoxGeometry(2.3, 0.34, 0.14);
  const pbLampArmGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.48, 8);
  pbLampArmGeo.rotateX(Math.PI / 2);
  const pbLampHoodGeo = new THREE.CylinderGeometry(0.12, 0.19, 0.24, 10);
  const pbScreenGeo = new THREE.PlaneGeometry(5.4, 3.04);
  const pbHitGeo = new THREE.BoxGeometry(5.76, 3.36, 0.44);

  geometries.push(
    pbPlinthGeo,
    pbPlinthSnowGeo,
    pbPostGeo,
    pbCollarGeo,
    pbBraceGeo,
    pbRearStrutGeo,
    pbBackingGeo,
    pbCorniceGeo,
    pbCorniceSnowGeo,
    pbTrimHGeo,
    pbTrimVGeo,
    pbFinialGeo,
    pbCrestGeo,
    pbLampArmGeo,
    pbLampHoodGeo,
    pbScreenGeo,
    pbHitGeo,
  );

  const pbStoneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.14,
  });
  const pbGelGlassTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.38,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 0.9,
  });
  const pbSpotHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(pbStoneMat, pbGelGlassTrimMat, pbSpotHaloMat);

  for (const side of [-1, 1]) {
    const px = side * 2.42;
    const plinth = new THREE.Mesh(pbPlinthGeo, pbStoneMat);
    plinth.position.set(px, 0.22, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const plinthSnow = new THREE.Mesh(pbPlinthSnowGeo, snowTrimMat);
    plinthSnow.position.set(px, 0.46, 0);

    const col = new THREE.Mesh(pbPostGeo, woodMat);
    col.position.set(px, 3.36, 0);
    col.castShadow = true;

    const collarLow = new THREE.Mesh(pbCollarGeo, brassMat);
    collarLow.position.set(px, 0.62, 0);
    const collarMid = new THREE.Mesh(pbCollarGeo, brassMat);
    collarMid.position.set(px, 3.22, 0);

    const brace = new THREE.Mesh(pbBraceGeo, ironMat);
    brace.position.set(side * 2.02, 2.94, 0);
    brace.rotation.z = side * 0.56;

    const rearStrut = new THREE.Mesh(pbRearStrutGeo, ironMat);
    rearStrut.position.set(px, 0.94, -0.52);
    rearStrut.rotation.x = -0.48;

    postalBoardGroup.add(plinth, plinthSnow, col, collarLow, collarMid, brace, rearStrut);
  }

  const pbBacking = new THREE.Mesh(pbBackingGeo, woodMat);
  pbBacking.position.set(0, 4.98, -0.1);
  pbBacking.castShadow = true;

  const pbCornice = new THREE.Mesh(pbCorniceGeo, ironMat);
  pbCornice.position.set(0, 6.78, 0.02);
  const pbCorniceSnow = new THREE.Mesh(pbCorniceSnowGeo, snowTrimMat);
  pbCorniceSnow.position.set(0, 6.94, 0.02);

  const pbTrimTop = new THREE.Mesh(pbTrimHGeo, pbGelGlassTrimMat);
  pbTrimTop.position.set(0, 6.54, 0.05);
  const pbTrimBot = new THREE.Mesh(pbTrimHGeo, pbGelGlassTrimMat);
  pbTrimBot.position.set(0, 3.42, 0.05);
  const pbTrimLeft = new THREE.Mesh(pbTrimVGeo, pbGelGlassTrimMat);
  pbTrimLeft.position.set(-2.78, 4.98, 0.05);
  const pbTrimRight = new THREE.Mesh(pbTrimVGeo, pbGelGlassTrimMat);
  pbTrimRight.position.set(2.78, 4.98, 0.05);

  const pbBoardHalos: THREE.Sprite[] = [];
  for (const cx of [-2.78, 2.78]) {
    for (const cy of [3.42, 6.54]) {
      const finial = new THREE.Mesh(pbFinialGeo, brassMat);
      finial.position.set(cx, cy, 0.11);
      postalBoardGroup.add(finial);
    }
  }

  const pbCrest = new THREE.Mesh(pbCrestGeo, brassMat);
  pbCrest.position.set(0, 7.16, 0.06);
  const pbCrestOrb = new THREE.Mesh(pbFinialGeo, brassMat);
  pbCrestOrb.position.set(0, 7.42, 0.06);

  for (const lx of [-1.55, 1.55]) {
    const arm = new THREE.Mesh(pbLampArmGeo, ironMat);
    arm.position.set(lx, 6.82, 0.28);
    const hood = new THREE.Mesh(pbLampHoodGeo, brassMat);
    hood.position.set(lx, 6.72, 0.5);
    hood.rotation.x = 0.45;
    const lampHalo = new THREE.Sprite(pbSpotHaloMat);
    lampHalo.position.set(lx, 6.58, 0.52);
    lampHalo.scale.set(1.45, 1.45, 1);
    pbBoardHalos.push(lampHalo);
    postalBoardGroup.add(arm, hood, lampHalo);
  }

  const postalBoardCanvas = document.createElement('canvas');
  postalBoardCanvas.width = 1024;
  postalBoardCanvas.height = 576;
  const pbCtx = postalBoardCanvas.getContext('2d')!;
  const postalBoardTex = new THREE.CanvasTexture(postalBoardCanvas);
  postalBoardTex.colorSpace = THREE.SRGBColorSpace;
  postalBoardTex.anisotropy = maxAnisotropy;

  const postalBoardMat = new THREE.MeshStandardMaterial({
    map: postalBoardTex,
    emissive: 0xffffff,
    emissiveMap: postalBoardTex,
    emissiveIntensity: 0.86,
    roughness: 0.26,
    metalness: 0.04,
  });
  materials.push(postalBoardMat);

  const postalBoardScreen = new THREE.Mesh(pbScreenGeo, postalBoardMat);
  postalBoardScreen.position.set(0, 4.98, 0.055);

  const postalBoardHit = new THREE.Mesh(pbHitGeo, invisibleHitMat);
  postalBoardHit.position.set(0, 4.98, 0.1);
  postalBoardHit.userData = { interactiveType: 'postal-board' };
  interactiveObjects.push(postalBoardHit);

  postalBoardGroup.add(
    pbBacking,
    pbCornice,
    pbCorniceSnow,
    pbTrimTop,
    pbTrimBot,
    pbTrimLeft,
    pbTrimRight,
    pbCrest,
    pbCrestOrb,
    postalBoardScreen,
    postalBoardHit,
  );
  scene.add(postalBoardGroup);

  const cosBoard = Math.cos(postalBoardRotY);
  const sinBoard = Math.sin(postalBoardRotY);
  const pbLeftCollider: ColliderCircle = {
    x: POSTAL_BOARD_POS.x + -2.42 * cosBoard,
    z: POSTAL_BOARD_POS.z - -2.42 * sinBoard,
    radius: 0.46,
  };
  const pbRightCollider: ColliderCircle = {
    x: POSTAL_BOARD_POS.x + 2.42 * cosBoard,
    z: POSTAL_BOARD_POS.z - 2.42 * sinBoard,
    radius: 0.46,
  };
  colliders.push(pbLeftCollider, pbRightCollider);

  let boardDisposed = false;
  let boardLoadToken = 0;
  let activeBoardEnabled = true;
  let activeBoardImageUrl = '';
  let activeBoardDirectLinkUrl = '';

  function drawPostalBoardFallback(hasLink: boolean) {
    const w = postalBoardCanvas.width;
    const h = postalBoardCanvas.height;
    const bg = pbCtx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#071127');
    bg.addColorStop(0.52, '#0f1f42');
    bg.addColorStop(1, '#081022');
    pbCtx.fillStyle = bg;
    pbCtx.fillRect(0, 0, w, h);

    // Soft aurora & icy Gel Glass highlights
    const glowA = pbCtx.createRadialGradient(w * 0.25, h * 0.22, 16, w * 0.25, h * 0.22, w * 0.5);
    glowA.addColorStop(0, 'rgba(103, 232, 249, 0.24)');
    glowA.addColorStop(1, 'rgba(103, 232, 249, 0)');
    pbCtx.fillStyle = glowA;
    pbCtx.fillRect(0, 0, w, h);

    const glowB = pbCtx.createRadialGradient(w * 0.82, h * 0.78, 16, w * 0.82, h * 0.78, w * 0.42);
    glowB.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    glowB.addColorStop(1, 'rgba(251, 191, 36, 0)');
    pbCtx.fillStyle = glowB;
    pbCtx.fillRect(0, 0, w, h);

    // Gel Glass card container
    pbCtx.fillStyle = 'rgba(12, 24, 52, 0.76)';
    pbCtx.strokeStyle = 'rgba(125, 211, 252, 0.46)';
    pbCtx.lineWidth = 4;
    pbCtx.beginPath();
    pbCtx.roundRect(38, 36, w - 76, h - 72, 28);
    pbCtx.fill();
    pbCtx.stroke();

    // Inner golden pinstripe
    pbCtx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    pbCtx.lineWidth = 2;
    pbCtx.beginPath();
    pbCtx.roundRect(52, 50, w - 104, h - 100, 20);
    pbCtx.stroke();

    pbCtx.textAlign = 'center';
    pbCtx.textBaseline = 'middle';

    pbCtx.fillStyle = '#7dd3fc';
    pbCtx.font = '700 22px "JetBrains Mono", monospace';
    pbCtx.fillText('NORTH POLE POSTAL SPOT · SPONSOR BOARD', w * 0.5, 118);

    pbCtx.fillStyle = '#f8fafc';
    pbCtx.font = '700 58px Georgia, serif';
    pbCtx.fillText('xCHAMi-WinterVerse', w * 0.5, 214);

    pbCtx.fillStyle = '#fde68a';
    pbCtx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    pbCtx.fillText('Christmas Park VR · North Pole Express & Midnight Cinema', w * 0.5, 290);

    pbCtx.fillStyle = '#cbd5e1';
    pbCtx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    pbCtx.fillText(
      hasLink
        ? 'Featured Winter Partner Spotlight · 100% Client-Side 3D Experience'
        : 'Seasonal Sponsor Showcase · Greeting & Post Office Plaza',
      w * 0.5,
      354,
    );

    // Bottom Gel CTA pill
    const pillW = hasLink ? 520 : 470;
    const pillH = 66;
    const pillX = (w - pillW) * 0.5;
    const pillY = 418;
    const pillGrad = pbCtx.createLinearGradient(pillX, pillY, pillX + pillW, pillY);
    if (hasLink) {
      pillGrad.addColorStop(0, '#fbbf24');
      pillGrad.addColorStop(1, '#67e8f9');
    } else {
      pillGrad.addColorStop(0, 'rgba(125, 211, 252, 0.2)');
      pillGrad.addColorStop(1, 'rgba(52, 211, 153, 0.2)');
    }
    pbCtx.fillStyle = pillGrad;
    pbCtx.beginPath();
    pbCtx.roundRect(pillX, pillY, pillW, pillH, 33);
    pbCtx.fill();

    if (!hasLink) {
      pbCtx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      pbCtx.lineWidth = 2;
      pbCtx.stroke();
    }

    pbCtx.fillStyle = hasLink ? '#050814' : '#e0f2fe';
    pbCtx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    pbCtx.fillText(
      hasLink ? 'CLICK OR TAP BOARD TO OPEN PARTNER LINK' : 'SPONSOR SPOTLIGHT · NORTH POLE POST',
      w * 0.5,
      pillY + pillH * 0.5 + 1,
    );

    postalBoardTex.needsUpdate = true;
  }

  function drawPostalBoardImage(img: HTMLImageElement, hasLink: boolean) {
    const w = postalBoardCanvas.width;
    const h = postalBoardCanvas.height;
    pbCtx.fillStyle = '#060b18';
    pbCtx.fillRect(0, 0, w, h);

    const iw = img.naturalWidth || img.width || w;
    const ih = img.naturalHeight || img.height || h;
    const scale = Math.max((w - 20) / iw, (h - 20) / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const drawX = (w - drawW) * 0.5;
    const drawY = (h - drawH) * 0.5;
    pbCtx.drawImage(img, drawX, drawY, drawW, drawH);

    // Subtle festive frame border around custom banner image
    pbCtx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    pbCtx.lineWidth = 8;
    pbCtx.strokeRect(8, 8, w - 16, h - 16);

    if (hasLink) {
      const badgeW = 286;
      const badgeH = 44;
      const bx = w - badgeW - 24;
      const by = h - badgeH - 22;
      pbCtx.fillStyle = 'rgba(5, 10, 24, 0.82)';
      pbCtx.strokeStyle = 'rgba(125, 211, 252, 0.7)';
      pbCtx.lineWidth = 2;
      pbCtx.beginPath();
      pbCtx.roundRect(bx, by, badgeW, badgeH, 22);
      pbCtx.fill();
      pbCtx.stroke();

      pbCtx.textAlign = 'center';
      pbCtx.textBaseline = 'middle';
      pbCtx.fillStyle = '#fde68a';
      pbCtx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      pbCtx.fillText('OPEN PARTNER LINK ↗', bx + badgeW * 0.5, by + badgeH * 0.5 + 1);
    }

    postalBoardTex.needsUpdate = true;
  }

  function setPostalBoardConfig(enabled: boolean, imageUrl: string, directLinkUrl: string) {
    const cleanImg = (imageUrl || '').trim();
    const cleanLink = (directLinkUrl || '').trim();
    const sameVisual =
      activeBoardEnabled === enabled &&
      activeBoardImageUrl === cleanImg &&
      activeBoardDirectLinkUrl === cleanLink;

    activeBoardEnabled = enabled;
    activeBoardImageUrl = cleanImg;
    activeBoardDirectLinkUrl = cleanLink;

    postalBoardGroup.visible = enabled;
    postalBoardHit.visible = enabled;
    pbLeftCollider.radius = enabled ? 0.46 : 0;
    pbRightCollider.radius = enabled ? 0.46 : 0;

    if (!enabled || sameVisual) return;

    const hasLink = cleanLink.length > 0;
    drawPostalBoardFallback(hasLink);

    if (!cleanImg) {
      boardLoadToken += 1;
      return;
    }

    const token = ++boardLoadToken;
    const img = new Image();
    if (/^https?:\/\//i.test(cleanImg)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (boardDisposed || boardLoadToken !== token) return;
      try {
        drawPostalBoardImage(img, hasLink);
      } catch {
        drawPostalBoardFallback(hasLink);
      }
    };
    img.onerror = () => {
      if (boardDisposed || boardLoadToken !== token) return;
      drawPostalBoardFallback(hasLink);
    };
    img.src = cleanImg;
  }

  function getPostalBoardWorldPos(out: THREE.Vector3): THREE.Vector3 {
    return out.set(POSTAL_BOARD_POS.x, 4.98, POSTAL_BOARD_POS.z);
  }

  drawPostalBoardFallback(false);

  // =========================================================================
  // 2. Naughty-or-Nice Magic Scanner Arch (0, 0, -15.6)
  // =========================================================================
  const archGroup = new THREE.Group();
  archGroup.position.copy(NICE_ARCH_POS);

  const archPostGeo = new THREE.CylinderGeometry(0.16, 0.2, 3.6, 12);
  const archStripeGeo = new THREE.TorusGeometry(0.18, 0.04, 8, 16);
  archStripeGeo.rotateX(Math.PI / 2);
  const archSpanGeo = new THREE.TorusGeometry(2.15, 0.14, 10, 28, Math.PI);
  const archOrbGeo = new THREE.SphereGeometry(0.24, 12, 12);
  const curtainGeo = new THREE.PlaneGeometry(3.9, 3.4);
  geometries.push(archPostGeo, archStripeGeo, archSpanGeo, archOrbGeo, curtainGeo);

  const curtainMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const archGlowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  materials.push(curtainMat, archGlowMat);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(archPostGeo, crimsonMat);
    post.position.set(side * 2.15, 1.8, 0);
    post.castShadow = true;
    archGroup.add(post);

    for (let s = 0; s < 5; s++) {
      const stripe = new THREE.Mesh(archStripeGeo, snowTrimMat);
      stripe.position.set(side * 2.15, 0.55 + s * 0.65, 0);
      archGroup.add(stripe);
    }

    const orb = new THREE.Mesh(archOrbGeo, archGlowMat);
    orb.position.set(side * 2.15, 3.72, 0);
    archGroup.add(orb);

    const orbHalo = new THREE.Sprite(warmGlowHaloMat);
    orbHalo.position.set(side * 2.15, 3.72, 0);
    orbHalo.scale.set(1.5, 1.5, 1);
    archGroup.add(orbHalo);

    colliders.push({ x: NICE_ARCH_POS.x + side * 2.15, z: NICE_ARCH_POS.z, radius: 0.36 });
  }

  const archSpan = new THREE.Mesh(archSpanGeo, brassMat);
  archSpan.position.set(0, 3.6, 0);
  archGroup.add(archSpan);

  const scanCurtain = new THREE.Mesh(curtainGeo, curtainMat);
  scanCurtain.position.set(0, 1.8, 0);
  archGroup.add(scanCurtain);

  const niceBannerCanvas = document.createElement('canvas');
  niceBannerCanvas.width = 512;
  niceBannerCanvas.height = 128;
  const nCtx = niceBannerCanvas.getContext('2d')!;
  const niceTex = new THREE.CanvasTexture(niceBannerCanvas);
  niceTex.colorSpace = THREE.SRGBColorSpace;
  niceTex.anisotropy = maxAnisotropy;

  function redrawNiceBanner(scanned: boolean) {
    nCtx.fillStyle = scanned ? '#064e3b' : '#0b1833';
    nCtx.fillRect(0, 0, 512, 128);
    nCtx.strokeStyle = scanned ? '#34d399' : '#fbbf24';
    nCtx.lineWidth = 6;
    nCtx.strokeRect(6, 6, 500, 116);
    nCtx.fillStyle = scanned ? '#a7f3d0' : '#fde68a';
    nCtx.font = 'bold 30px Georgia, serif';
    nCtx.textAlign = 'center';
    nCtx.textBaseline = 'middle';
    nCtx.fillText(scanned ? '100% NICE LIST!' : 'NICE-O-METER ARCH', 256, 48);
    nCtx.fillStyle = scanned ? '#fef08a' : '#7dd3fc';
    nCtx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    nCtx.fillText(scanned ? 'VERIFIED HOLIDAY SPIRIT' : 'WALK THROUGH TO SCAN', 256, 92);
    niceTex.needsUpdate = true;
  }
  redrawNiceBanner(false);

  const niceBannerMat = new THREE.MeshStandardMaterial({
    map: niceTex,
    emissive: 0x0f172a,
    emissiveMap: niceTex,
    emissiveIntensity: 0.78,
    roughness: 0.25,
  });
  materials.push(niceBannerMat);

  const niceBannerGeo = new THREE.BoxGeometry(2.5, 0.64, 0.14);
  geometries.push(niceBannerGeo);
  const niceBanner = new THREE.Mesh(niceBannerGeo, niceBannerMat);
  niceBanner.position.set(0, 4.35, 0);
  niceBanner.userData = { interactiveType: 'nice-scanner' };
  interactiveObjects.push(niceBanner);
  archGroup.add(niceBanner);
  scene.add(archGroup);

  let niceCooldown = 0;
  let niceFlashTimer = 0;
  let niceCertified = false;
  const _scanLeftBurst = new THREE.Vector3(NICE_ARCH_POS.x - 1.85, 2.2, NICE_ARCH_POS.z);
  const _scanRightBurst = new THREE.Vector3(NICE_ARCH_POS.x + 1.85, 2.2, NICE_ARCH_POS.z);
  const _scanCenterBurst = new THREE.Vector3(NICE_ARCH_POS.x, 2.4, NICE_ARCH_POS.z);

  function triggerNiceScan(): { pos: THREE.Vector3 } | null {
    niceCooldown = 7.0;
    niceFlashTimer = 2.6;
    if (!niceCertified) {
      niceCertified = true;
      redrawNiceBanner(true);
    }
    spawnSparkleBurst(_scanLeftBurst, 0x34d399);
    spawnSparkleBurst(_scanRightBurst, 0xfbbf24);
    return { pos: _scanCenterBurst };
  }

  // =========================================================================
  // 3. Musical Stepping Stones (7 Stones along SE Plaza Walk)
  // =========================================================================
  interface StoneEntry {
    idx: number;
    x: number;
    z: number;
    mesh: THREE.Mesh;
    ringMat: THREE.MeshStandardMaterial;
    pulse: number;
    wasInside: boolean;
    posVec: THREE.Vector3;
  }
  const stones: StoneEntry[] = [];
  const stoneDiskGeo = new THREE.CylinderGeometry(0.68, 0.74, 0.07, 8);
  const stoneRingGeo = new THREE.TorusGeometry(0.46, 0.045, 8, 20);
  stoneRingGeo.rotateX(Math.PI / 2);
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.55,
    metalness: 0.12,
  });
  geometries.push(stoneDiskGeo, stoneRingGeo);
  materials.push(stoneMat);

  let stoneStreakMask = 0;

  STEPPING_STONE_COORDS.forEach(([sx, sz, colorHex], idx) => {
    const ringMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    materials.push(ringMat);

    const disk = new THREE.Mesh(stoneDiskGeo, stoneMat);
    disk.position.set(sx, 0.03, sz);
    disk.receiveShadow = true;
    disk.userData = { interactiveType: 'stepping-stone', stepIndex: idx };

    const ring = new THREE.Mesh(stoneRingGeo, ringMat);
    ring.position.y = 0.045;
    ring.userData = { interactiveType: 'stepping-stone', stepIndex: idx };
    disk.add(ring);

    interactiveObjects.push(disk, ring);
    scene.add(disk);

    stones.push({
      idx,
      x: sx,
      z: sz,
      mesh: disk,
      ringMat,
      pulse: 0,
      wasInside: false,
      posVec: new THREE.Vector3(sx, 0.4, sz),
    });
  });

  function triggerSteppingStoneByIndex(idx: number): SteppingStoneTrigger | null {
    const entry = stones[idx];
    if (!entry) return null;
    entry.pulse = 1.0;
    stoneStreakMask |= 1 << idx;
    const allSevenMask = (1 << stones.length) - 1;
    let melodyComplete = false;
    if (stoneStreakMask === allSevenMask) {
      melodyComplete = true;
      stoneStreakMask = 0;
    }
    spawnSparkleBurst(entry.posVec, entry.ringMat.color.getHex());
    return { stepIndex: idx, pos: entry.posVec, melodyComplete };
  }

  // =========================================================================
  // 4. Hidden Golden Candy Canes Side-Quest (7 Collectibles)
  // =========================================================================
  interface CandyEntry {
    id: string;
    x: number;
    z: number;
    group: THREE.Group;
    collected: boolean;
    baseY: number;
    posVec: THREE.Vector3;
  }
  const candyCanes: CandyEntry[] = [];
  const candyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(0, 0.28, 0),
    new THREE.Vector3(0.06, 0.42, 0),
    new THREE.Vector3(0.2, 0.42, 0),
    new THREE.Vector3(0.25, 0.29, 0),
  ]);
  const candyTubeGeo = new THREE.TubeGeometry(candyCurve, 22, 0.055, 8, false);
  const candyHitGeo = new THREE.SphereGeometry(0.55, 8, 8);
  const candyGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xd97706,
    emissiveIntensity: 0.48,
    roughness: 0.16,
    metalness: 0.92,
  });
  const candyStripeRingGeo = new THREE.TorusGeometry(0.062, 0.015, 6, 12);
  candyStripeRingGeo.rotateX(Math.PI / 2);
  geometries.push(candyTubeGeo, candyHitGeo, candyStripeRingGeo);
  materials.push(candyGoldMat);

  CANDY_CANE_SPOTS.forEach((spot, i) => {
    const grp = new THREE.Group();
    grp.position.set(spot.x, 1.05, spot.z);

    const caneMesh = new THREE.Mesh(candyTubeGeo, candyGoldMat);
    caneMesh.position.x = -0.1;
    grp.add(caneMesh);

    for (let s = 0; s < 3; s++) {
      const band = new THREE.Mesh(candyStripeRingGeo, crimsonMat);
      band.position.set(-0.1, -0.18 + s * 0.19, 0);
      grp.add(band);
    }

    const halo = new THREE.Sprite(warmGlowHaloMat);
    halo.position.y = 0.08;
    halo.scale.set(1.25, 1.25, 1);
    grp.add(halo);

    const hit = new THREE.Mesh(candyHitGeo, invisibleHitMat);
    hit.userData = { interactiveType: 'candy-cane', candyId: spot.id };
    grp.add(hit);
    interactiveObjects.push(hit);

    grp.rotation.y = i * 0.8;
    scene.add(grp);

    candyCanes.push({
      id: spot.id,
      x: spot.x,
      z: spot.z,
      group: grp,
      collected: false,
      baseY: 1.05,
      posVec: new THREE.Vector3(spot.x, 1.15, spot.z),
    });
  });

  function collectCandyCaneById(id: string): CandyCollectResult | null {
    const entry = candyCanes.find((c) => c.id === id);
    if (!entry || entry.collected) return null;
    entry.collected = true;
    entry.group.visible = false;
    const count = candyCanes.filter((c) => c.collected).length;
    spawnSparkleBurst(entry.posVec, 0xfde047);
    return {
      id: entry.id,
      count,
      total: TOTAL_CANDY_CANES,
      complete: count >= TOTAL_CANDY_CANES,
      pos: entry.posVec,
    };
  }

  function checkCandyCaneProximity(pos: THREE.Vector3): CandyCollectResult | null {
    for (let i = 0; i < candyCanes.length; i++) {
      const c = candyCanes[i];
      if (c.collected) continue;
      if (Math.hypot(pos.x - c.x, pos.z - c.z) <= 2.1) {
        return collectCandyCaneById(c.id);
      }
    }
    return null;
  }

  function getCandyCanesCollectedCount(): number {
    return candyCanes.filter((c) => c.collected).length;
  }

  function resetCandyCanes(): void {
    for (const c of candyCanes) {
      c.collected = false;
      c.group.visible = true;
    }
  }

  // =========================================================================
  // 5. Live Holiday Countdown Clock Tower (7.6, 0, -10.8)
  // =========================================================================
  const clockGroup = new THREE.Group();
  clockGroup.position.copy(CLOCK_TOWER_POS);
  clockGroup.lookAt(0, 0, 0);

  const towerBaseGeo = new THREE.BoxGeometry(1.75, 1.1, 1.75);
  const towerShaftGeo = new THREE.BoxGeometry(1.3, 4.0, 1.3);
  const towerCrownGeo = new THREE.BoxGeometry(1.65, 1.45, 1.65);
  const towerRoofGeo = new THREE.ConeGeometry(1.35, 1.85, 4);
  towerRoofGeo.rotateY(Math.PI / 4);
  const clockDialGeo = new THREE.CircleGeometry(0.64, 24);
  const clockBezelGeo = new THREE.TorusGeometry(0.65, 0.055, 8, 24);
  geometries.push(
    towerBaseGeo,
    towerShaftGeo,
    towerCrownGeo,
    towerRoofGeo,
    clockDialGeo,
    clockBezelGeo,
  );

  const towerBase = new THREE.Mesh(towerBaseGeo, ironMat);
  towerBase.position.y = 0.55;
  towerBase.castShadow = true;
  const towerShaft = new THREE.Mesh(towerShaftGeo, woodMat);
  towerShaft.position.y = 3.1;
  towerShaft.castShadow = true;
  const towerCrown = new THREE.Mesh(towerCrownGeo, ironMat);
  towerCrown.position.y = 5.45;
  const towerRoof = new THREE.Mesh(towerRoofGeo, crimsonMat);
  towerRoof.position.y = 7.1;
  const towerRoofSnow = new THREE.Mesh(towerRoofGeo, snowTrimMat);
  towerRoofSnow.position.y = 7.18;
  towerRoofSnow.scale.set(0.92, 0.88, 0.92);

  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 512;
  clockCanvas.height = 512;
  const cCtx = clockCanvas.getContext('2d')!;
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  clockTex.anisotropy = maxAnisotropy;

  let lastClockSecond = -1;
  let clockCelebrateTimer = 0;
  let clockSparkleCooldown = 0;
  let clockBannerLastState = false;
  const clockCelebrationPos = new THREE.Vector3(CLOCK_TOWER_POS.x, 8.6, CLOCK_TOWER_POS.z);

  function redrawCountdownClock(nowMs: number, force = false) {
    const secBucket = Math.floor(nowMs / 1000);
    const celebratingNow = clockCelebrateTimer > 0;
    if (!force && secBucket === lastClockSecond && celebratingNow === clockBannerLastState) return;
    lastClockSecond = secBucket;
    clockBannerLastState = celebratingNow;

    const now = new Date(nowMs);
    const yr = now.getFullYear();
    const xmasTarget = new Date(yr, 11, 25, 0, 0, 0).getTime();
    const xmasMs =
      now.getMonth() === 11 && now.getDate() === 25
        ? 0
        : nowMs > xmasTarget
          ? new Date(yr + 1, 11, 25, 0, 0, 0).getTime() - nowMs
          : xmasTarget - nowMs;
    const ny2027Target = new Date(2027, 0, 1, 0, 0, 0).getTime();
    const ny2027Ms = Math.max(0, ny2027Target - nowMs);

    cCtx.fillStyle = celebratingNow ? '#131d3b' : '#071226';
    cCtx.beginPath();
    cCtx.arc(256, 256, 250, 0, Math.PI * 2);
    cCtx.fill();

    cCtx.strokeStyle = celebratingNow ? '#fde047' : '#fbbf24';
    cCtx.lineWidth = celebratingNow ? 14 : 10;
    cCtx.beginPath();
    cCtx.arc(256, 256, 240, 0, Math.PI * 2);
    cCtx.stroke();

    // Subtle tick marks
    cCtx.strokeStyle = celebratingNow ? 'rgba(253, 224, 71, 0.72)' : 'rgba(224, 242, 254, 0.45)';
    cCtx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      cCtx.beginPath();
      cCtx.moveTo(256 + Math.cos(a) * 204, 256 + Math.sin(a) * 204);
      cCtx.lineTo(256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224);
      cCtx.stroke();
    }

    // Analog hour/minute hands behind crisp digital countdown
    const hrAngle = (((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const minAngle = ((now.getMinutes() + now.getSeconds() / 60) / 60) * Math.PI * 2 - Math.PI / 2;
    cCtx.strokeStyle = celebratingNow ? 'rgba(251, 191, 36, 0.42)' : 'rgba(125, 211, 252, 0.28)';
    cCtx.lineWidth = 8;
    cCtx.beginPath();
    cCtx.moveTo(256, 256);
    cCtx.lineTo(256 + Math.cos(hrAngle) * 110, 256 + Math.sin(hrAngle) * 110);
    cCtx.stroke();
    cCtx.lineWidth = 5;
    cCtx.beginPath();
    cCtx.moveTo(256, 256);
    cCtx.lineTo(256 + Math.cos(minAngle) * 155, 256 + Math.sin(minAngle) * 155);
    cCtx.stroke();

    cCtx.textAlign = 'center';
    cCtx.textBaseline = 'middle';
    if (celebratingNow) {
      cCtx.fillStyle = '#fde047';
      cCtx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
      cCtx.fillText('★ MIDNIGHT 2027 ★', 256, 152);
      cCtx.fillStyle = '#ffffff';
      cCtx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
      cCtx.fillText('CELEBRATION!', 256, 206);
      cCtx.fillStyle = '#7dd3fc';
      cCtx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
      cCtx.fillText('TO NEW YEAR 2027', 256, 272);
      cCtx.fillStyle = '#a7f3d0';
      cCtx.font = 'bold 32px "JetBrains Mono", monospace';
      cCtx.fillText(formatCountdown(ny2027Ms, 'WELCOME 2027!'), 256, 318);
    } else {
      cCtx.fillStyle = '#fde68a';
      cCtx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
      cCtx.fillText('CHRISTMAS COUNTDOWN', 256, 152);

      cCtx.fillStyle = '#ffffff';
      cCtx.font = 'bold 34px "JetBrains Mono", monospace';
      cCtx.fillText(formatCountdown(xmasMs, 'MERRY CHRISTMAS!'), 256, 198);

      cCtx.fillStyle = '#7dd3fc';
      cCtx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
      cCtx.fillText('TO NEW YEAR 2027', 256, 272);

      cCtx.fillStyle = '#a7f3d0';
      cCtx.font = 'bold 32px "JetBrains Mono", monospace';
      cCtx.fillText(formatCountdown(ny2027Ms, 'WELCOME 2027!'), 256, 318);
    }

    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    cCtx.fillStyle = celebratingNow ? '#fde68a' : '#94a3b8';
    cCtx.font = '600 20px "JetBrains Mono", monospace';
    cCtx.fillText(timeStr, 256, 382);

    clockTex.needsUpdate = true;
  }
  redrawCountdownClock(Date.now());

  const clockDialMat = new THREE.MeshStandardMaterial({
    map: clockTex,
    emissive: 0x0f172a,
    emissiveMap: clockTex,
    emissiveIntensity: 0.84,
    roughness: 0.25,
  });
  const clockCelebrateRingGeo = new THREE.TorusGeometry(1.35, 0.055, 8, 32);
  clockCelebrateRingGeo.rotateX(Math.PI / 2);
  const clockCelebrateRingMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const clockHitGeo = new THREE.CylinderGeometry(1.18, 1.18, 6.2, 8);
  geometries.push(clockCelebrateRingGeo, clockHitGeo);
  materials.push(clockDialMat, clockCelebrateRingMat);

  for (const side of [1, -1]) {
    const dial = new THREE.Mesh(clockDialGeo, clockDialMat);
    dial.position.set(0, 5.45, side * 0.84);
    if (side < 0) dial.rotation.y = Math.PI;
    dial.userData = { interactiveType: 'clock-tower' };
    interactiveObjects.push(dial);
    const bezel = new THREE.Mesh(clockBezelGeo, brassMat);
    bezel.position.set(0, 5.45, side * 0.85);
    clockGroup.add(dial, bezel);
  }
  const clockCrownRing = new THREE.Mesh(clockCelebrateRingGeo, clockCelebrateRingMat);
  clockCrownRing.position.y = 6.25;
  clockCrownRing.visible = false;
  const clockHalo = new THREE.Sprite(warmGlowHaloMat);
  clockHalo.position.set(0, 7.6, 0);
  clockHalo.scale.set(2.4, 2.4, 1);
  const clockHitMesh = new THREE.Mesh(clockHitGeo, invisibleHitMat);
  clockHitMesh.position.y = 3.1;
  clockHitMesh.userData = { interactiveType: 'clock-tower' };
  interactiveObjects.push(clockHitMesh);

  clockGroup.add(
    towerBase,
    towerShaft,
    towerCrown,
    towerRoof,
    towerRoofSnow,
    clockCrownRing,
    clockHalo,
    clockHitMesh,
  );

  // Interactive Carillon Chime Bar Rack mounted on front of Clock Tower
  const CARILLON_SECRET_SEQ = [0, 2, 3, 4] as const; // C - E - G - A
  const carillonKeyMats: THREE.MeshStandardMaterial[] = [];
  const carillonMeshes: THREE.Mesh[] = [];
  const carillonPulse = new Float32Array(5);
  const carillonRackGeo = new THREE.BoxGeometry(1.22, 0.08, 0.14);
  geometries.push(carillonRackGeo);
  const carillonRack = new THREE.Mesh(carillonRackGeo, brassMat);
  carillonRack.position.set(0, 1.82, 0.72);
  clockGroup.add(carillonRack);

  for (let k = 0; k < 5; k++) {
    const keyGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.46 - k * 0.045, 10);
    const keyMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0x92400e,
      emissiveIntensity: 0.45,
      metalness: 0.9,
      roughness: 0.2,
    });
    geometries.push(keyGeo);
    materials.push(keyMat);
    const keyMesh = new THREE.Mesh(keyGeo, keyMat);
    keyMesh.position.set(-0.44 + k * 0.22, 1.54 + k * 0.02, 0.74);
    keyMesh.userData = { interactiveType: 'carillon-key', noteIndex: k };
    interactiveObjects.push(keyMesh);
    clockGroup.add(keyMesh);
    carillonKeyMats.push(keyMat);
    carillonMeshes.push(keyMesh);
  }

  // Golden Snowfall Particle Burst Pool around Clock Tower
  const GOLD_SNOW_COUNT = 220;
  const goldSnowPos = new Float32Array(GOLD_SNOW_COUNT * 3);
  const goldSnowVel = new Float32Array(GOLD_SNOW_COUNT * 3);
  for (let i = 0; i < GOLD_SNOW_COUNT; i++) {
    goldSnowPos[i * 3 + 1] = -30;
  }
  const goldSnowGeo = new THREE.BufferGeometry();
  goldSnowGeo.setAttribute('position', new THREE.BufferAttribute(goldSnowPos, 3));
  const goldSnowMat = new THREE.PointsMaterial({
    size: 0.34,
    color: 0xfde047,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(goldSnowGeo);
  materials.push(goldSnowMat);
  const goldSnowPoints = new THREE.Points(goldSnowGeo, goldSnowMat);
  goldSnowPoints.visible = false;
  goldSnowPoints.frustumCulled = false;
  scene.add(goldSnowPoints);

  let goldSnowTimer = 0;
  let carillonMatchStep = 0;

  function triggerGoldenSnowfall() {
    goldSnowTimer = 9.5;
    goldSnowPoints.visible = true;
    goldSnowMat.opacity = 0.95;
    for (let i = 0; i < GOLD_SNOW_COUNT; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.8 + Math.random() * 7.8;
      goldSnowPos[i * 3] = CLOCK_TOWER_POS.x + Math.cos(ang) * rad;
      goldSnowPos[i * 3 + 1] = 4.2 + Math.random() * 8.5;
      goldSnowPos[i * 3 + 2] = CLOCK_TOWER_POS.z + Math.sin(ang) * rad;
      goldSnowVel[i * 3] = (Math.random() - 0.5) * 0.7;
      goldSnowVel[i * 3 + 1] = -(0.85 + Math.random() * 1.15);
      goldSnowVel[i * 3 + 2] = (Math.random() - 0.5) * 0.7;
    }
    (goldSnowGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  scene.add(clockGroup);
  colliders.push({ x: CLOCK_TOWER_POS.x, z: CLOCK_TOWER_POS.z, radius: 1.15 });

  function triggerClockCelebration(): { triggered: boolean; pos: THREE.Vector3 } {
    clockCelebrateTimer = 10.0;
    clockSparkleCooldown = 0;
    redrawCountdownClock(Date.now(), true);
    spawnSparkleBurst(clockCelebrationPos, 0xfde047);
    return { triggered: true, pos: clockCelebrationPos };
  }

  function triggerCarillonNote(noteIndex: number): CarillonTriggerResult {
    const cleanIdx = ((noteIndex % 5) + 5) % 5;
    carillonPulse[cleanIdx] = 1.0;

    if (cleanIdx === CARILLON_SECRET_SEQ[carillonMatchStep]) {
      carillonMatchStep += 1;
    } else if (cleanIdx === CARILLON_SECRET_SEQ[0]) {
      carillonMatchStep = 1;
    } else {
      carillonMatchStep = 0;
    }

    const keyWorldPos = new THREE.Vector3();
    carillonMeshes[cleanIdx]?.getWorldPosition(keyWorldPos);
    spawnSparkleBurst(keyWorldPos, 0xfde047);

    let goldenTriggered = false;
    if (carillonMatchStep >= CARILLON_SECRET_SEQ.length) {
      carillonMatchStep = 0;
      goldenTriggered = true;
      clockCelebrateTimer = 10.0;
      clockSparkleCooldown = 0;
      redrawCountdownClock(Date.now(), true);
      triggerGoldenSnowfall();
      spawnSparkleBurst(clockCelebrationPos, 0xfde047);
    }

    return {
      noteIndex: cleanIdx,
      matchedCount: goldenTriggered ? CARILLON_SECRET_SEQ.length : carillonMatchStep,
      goldenTriggered,
      pos: keyWorldPos,
    };
  }

  function getCarillonMatchedCount(): number {
    return carillonMatchStep;
  }

  function isClockCelebrating(): boolean {
    return clockCelebrateTimer > 0;
  }

  function isPlayerNearClockTower(pos: THREE.Vector3): boolean {
    return Math.hypot(pos.x - CLOCK_TOWER_POS.x, pos.z - CLOCK_TOWER_POS.z) <= 4.9;
  }

  // =========================================================================
  // 6. Royal Fireplace Lounge Spot in Castle West Wing (-8.8, 0, -35.8)
  // =========================================================================
  const fireplaceGroup = new THREE.Group();
  fireplaceGroup.position.copy(FIREPLACE_POS);
  fireplaceGroup.rotation.y = Math.PI / 2;

  const hearthStoneMat = new THREE.MeshStandardMaterial({
    map: textures.castleStoneAlbedo,
    color: 0xb6cbe4,
    roughness: 0.72,
  });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff5a1f,
    transparent: true,
    opacity: 0.88,
  });
  const flameInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.94,
  });
  const rugMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.9,
  });
  materials.push(hearthStoneMat, flameOuterMat, flameInnerMat, rugMat);

  const fpBaseGeo = new THREE.BoxGeometry(2.6, 0.3, 1.3);
  const fpBackGeo = new THREE.BoxGeometry(2.3, 2.35, 0.55);
  const fpColumnGeo = new THREE.BoxGeometry(0.45, 1.85, 0.95);
  const fpMantelGeo = new THREE.BoxGeometry(2.6, 0.22, 1.15);
  const fpChimneyGeo = new THREE.BoxGeometry(1.3, 2.6, 0.72);
  const fpFlameOuterGeo = new THREE.ConeGeometry(0.32, 0.85, 8);
  const fpFlameInnerGeo = new THREE.ConeGeometry(0.18, 0.52, 8);
  const fpRugGeo = new THREE.BoxGeometry(3.1, 0.03, 2.2);
  const fpBenchGeo = new THREE.BoxGeometry(1.5, 0.42, 0.52);
  const fpStockingGeo = new THREE.BoxGeometry(0.18, 0.38, 0.08);
  geometries.push(
    fpBaseGeo,
    fpBackGeo,
    fpColumnGeo,
    fpMantelGeo,
    fpChimneyGeo,
    fpFlameOuterGeo,
    fpFlameInnerGeo,
    fpRugGeo,
    fpBenchGeo,
    fpStockingGeo,
  );

  const fpBase = new THREE.Mesh(fpBaseGeo, hearthStoneMat);
  fpBase.position.y = 0.15;
  const fpBack = new THREE.Mesh(fpBackGeo, hearthStoneMat);
  fpBack.position.set(0, 1.45, -0.35);
  const fpColL = new THREE.Mesh(fpColumnGeo, hearthStoneMat);
  fpColL.position.set(-0.9, 1.2, -0.05);
  const fpColR = new THREE.Mesh(fpColumnGeo, hearthStoneMat);
  fpColR.position.set(0.9, 1.2, -0.05);
  const fpMantel = new THREE.Mesh(fpMantelGeo, woodMat);
  fpMantel.position.set(0, 2.18, 0);
  const fpChimney = new THREE.Mesh(fpChimneyGeo, hearthStoneMat);
  fpChimney.position.set(0, 3.55, -0.28);

  const fpFlameOuter = new THREE.Mesh(fpFlameOuterGeo, flameOuterMat);
  fpFlameOuter.position.set(0, 0.68, 0.02);
  const fpFlameInner = new THREE.Mesh(fpFlameInnerGeo, flameInnerMat);
  fpFlameInner.position.set(0, 0.56, 0.05);

  const fpHalo = new THREE.Sprite(warmGlowHaloMat);
  fpHalo.position.set(0, 0.9, 0.3);
  fpHalo.scale.set(2.8, 2.6, 1);

  const fpRug = new THREE.Mesh(fpRugGeo, rugMat);
  fpRug.position.set(0, 0.02, 1.55);

  const fpBench = new THREE.Mesh(fpBenchGeo, woodMat);
  fpBench.position.set(0, 0.22, 2.25);

  const stL = new THREE.Mesh(fpStockingGeo, crimsonMat);
  stL.position.set(-0.55, 1.88, 0.56);
  const stR = new THREE.Mesh(fpStockingGeo, crimsonMat);
  stR.position.set(0.55, 1.88, 0.56);

  fireplaceGroup.add(
    fpBase,
    fpBack,
    fpColL,
    fpColR,
    fpMantel,
    fpChimney,
    fpFlameOuter,
    fpFlameInner,
    fpHalo,
    fpRug,
    fpBench,
    stL,
    stR,
  );
  scene.add(fireplaceGroup);
  colliders.push({ x: FIREPLACE_POS.x, z: FIREPLACE_POS.z, radius: 1.25 });

  // =========================================================================
  // 7. Castle Balcony Brass Telescope (-7.4, 0, -29.6)
  // =========================================================================
  const telescopeGroup = new THREE.Group();
  telescopeGroup.position.copy(TELESCOPE_POS);

  const telePedestalGeo = new THREE.CylinderGeometry(0.95, 1.15, 0.36, 12);
  const teleLegGeo = new THREE.CylinderGeometry(0.032, 0.024, 1.38, 6);
  const telePivotGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const teleTubeGeo = new THREE.CylinderGeometry(0.11, 0.065, 1.35, 12);
  teleTubeGeo.rotateX(Math.PI / 2);
  const teleLensGeo = new THREE.SphereGeometry(0.095, 10, 10);
  const teleHitGeo = new THREE.SphereGeometry(0.75, 8, 8);
  geometries.push(
    telePedestalGeo,
    teleLegGeo,
    telePivotGeo,
    teleTubeGeo,
    teleLensGeo,
    teleHitGeo,
  );

  const telePedestal = new THREE.Mesh(telePedestalGeo, hearthStoneMat);
  telePedestal.position.y = 0.18;
  telescopeGroup.add(telePedestal);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(teleLegGeo, woodMat);
    leg.position.set(Math.cos(a) * 0.24, 0.96, Math.sin(a) * 0.24);
    leg.rotation.z = Math.cos(a) * 0.26;
    leg.rotation.x = -Math.sin(a) * 0.26;
    telescopeGroup.add(leg);
  }

  const teleHead = new THREE.Group();
  teleHead.position.set(0, 1.62, 0);
  const telePivot = new THREE.Mesh(telePivotGeo, brassMat);
  const teleTube = new THREE.Mesh(teleTubeGeo, brassMat);
  teleTube.position.z = 0.2;
  const teleLensMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });
  materials.push(teleLensMat);
  const teleLens = new THREE.Mesh(teleLensGeo, teleLensMat);
  teleLens.position.z = 0.86;
  teleLens.scale.set(1, 1, 0.25);

  const teleHit = new THREE.Mesh(teleHitGeo, invisibleHitMat);
  teleHit.userData = { interactiveType: 'telescope' };
  interactiveObjects.push(teleHit);

  teleHead.add(telePivot, teleTube, teleLens, teleHit);
  telescopeGroup.add(teleHead);
  scene.add(telescopeGroup);
  colliders.push({ x: TELESCOPE_POS.x, z: TELESCOPE_POS.z, radius: 0.88 });

  // =========================================================================
  // 8. 3D Snow Globe "Pocket View" Enclosure (visible only when toggled on)
  // =========================================================================
  const snowGlobeGroup = new THREE.Group();
  snowGlobeGroup.position.set(0, -1.5, -11);
  snowGlobeGroup.visible = false;

  const globeShellGeo = new THREE.SphereGeometry(41, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const globeBaseGeo = new THREE.CylinderGeometry(39.8, 42.6, 5.2, 42);
  const globeRimGeo = new THREE.TorusGeometry(40.1, 0.82, 10, 56);
  globeRimGeo.rotateX(Math.PI / 2);

  const globeGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const globePedestalMat = new THREE.MeshStandardMaterial({
    color: 0x3b1b12,
    roughness: 0.42,
    metalness: 0.22,
  });
  geometries.push(globeShellGeo, globeBaseGeo, globeRimGeo);
  materials.push(globeGlassMat, globePedestalMat);

  const globeShell = new THREE.Mesh(globeShellGeo, globeGlassMat);
  const globeBase = new THREE.Mesh(globeBaseGeo, globePedestalMat);
  globeBase.position.y = -2.2;
  const globeRim = new THREE.Mesh(globeRimGeo, brassMat);
  globeRim.position.y = 0.4;

  snowGlobeGroup.add(globeShell, globeBase, globeRim);
  scene.add(snowGlobeGroup);

  // =========================================================================
  // 9. Dynamic Snow Footprint Trails (Zero-GC Pooled InstancedMesh)
  // =========================================================================
  const fpCanvas = document.createElement('canvas');
  fpCanvas.width = 64;
  fpCanvas.height = 64;
  const fpCtx = fpCanvas.getContext('2d')!;
  const fpGrad = fpCtx.createRadialGradient(32, 32, 4, 32, 32, 28);
  fpGrad.addColorStop(0, 'rgba(65, 96, 138, 0.72)');
  fpGrad.addColorStop(0.55, 'rgba(90, 125, 170, 0.42)');
  fpGrad.addColorStop(1, 'rgba(120, 160, 210, 0)');
  fpCtx.fillStyle = fpGrad;
  fpCtx.beginPath();
  fpCtx.ellipse(32, 32, 16, 25, 0, 0, Math.PI * 2);
  fpCtx.fill();
  const fpTex = new THREE.CanvasTexture(fpCanvas);
  fpTex.colorSpace = THREE.SRGBColorSpace;

  const MAX_FOOTPRINTS = 48;
  const fpGeo = new THREE.PlaneGeometry(0.24, 0.36);
  fpGeo.rotateX(-Math.PI / 2);
  const fpMat = new THREE.MeshBasicMaterial({
    map: fpTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  geometries.push(fpGeo);
  materials.push(fpMat);

  const fpInst = new THREE.InstancedMesh(fpGeo, fpMat, MAX_FOOTPRINTS);
  fpInst.frustumCulled = false;
  const fpBorn = new Float32Array(MAX_FOOTPRINTS);
  const fpPosX = new Float32Array(MAX_FOOTPRINTS);
  const fpPosY = new Float32Array(MAX_FOOTPRINTS);
  const fpPosZ = new Float32Array(MAX_FOOTPRINTS);
  const fpYaw = new Float32Array(MAX_FOOTPRINTS);
  const _fpDummy = new THREE.Object3D();
  for (let i = 0; i < MAX_FOOTPRINTS; i++) {
    fpBorn[i] = -999;
    _fpDummy.position.set(0, -30, 0);
    _fpDummy.scale.set(0, 0, 0);
    _fpDummy.updateMatrix();
    fpInst.setMatrixAt(i, _fpDummy.matrix);
  }
  fpInst.instanceMatrix.needsUpdate = true;
  scene.add(fpInst);

  let fpCursor = 0;
  let fpLastX = 0;
  let fpLastZ = 14.5;
  let fpDistAccum = 0;
  let fpSide = 1;
  let fpInitPos = false;

  // =========================================================================
  // 10. Frozen Pond Dissolving Ice-Ribbon Trails (Pre-allocated Ribbon Strip)
  // =========================================================================
  const RIBBON_COUNT = 56;
  const ribX = new Float32Array(RIBBON_COUNT);
  const ribZ = new Float32Array(RIBBON_COUNT);
  const ribNx = new Float32Array(RIBBON_COUNT);
  const ribNz = new Float32Array(RIBBON_COUNT);
  const ribBorn = new Float32Array(RIBBON_COUNT);
  const ribGap = new Uint8Array(RIBBON_COUNT);
  for (let i = 0; i < RIBBON_COUNT; i++) {
    ribBorn[i] = -999;
    ribGap[i] = 1;
  }

  const ribVertPos = new Float32Array(RIBBON_COUNT * 2 * 3);
  const ribVertCol = new Float32Array(RIBBON_COUNT * 2 * 3);
  const ribIndices: number[] = [];
  for (let i = 0; i < RIBBON_COUNT - 1; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    ribIndices.push(a, b, c, b, d, c);
  }
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.BufferAttribute(ribVertPos, 3));
  ribGeo.setAttribute('color', new THREE.BufferAttribute(ribVertCol, 3));
  ribGeo.setIndex(ribIndices);
  const ribMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  geometries.push(ribGeo);
  materials.push(ribMat);
  const ribMesh = new THREE.Mesh(ribGeo, ribMat);
  ribMesh.frustumCulled = false;
  scene.add(ribMesh);

  let ribDistAccum = 0;
  let ribLastX = -14.5;
  let ribLastZ = 5.5;
  let ribWasOnIce = false;

  // =========================================================================
  // 11. Magic Snow-Wand / Starlight Pointer Stardust Pool
  // =========================================================================
  const WAND_POOL = 72;
  const wandPos = new Float32Array(WAND_POOL * 3);
  const wandCol = new Float32Array(WAND_POOL * 3);
  const wandVel = new Float32Array(WAND_POOL * 3);
  const wandAge = new Float32Array(WAND_POOL);
  for (let i = 0; i < WAND_POOL; i++) {
    wandAge[i] = 99;
    wandPos[i * 3 + 1] = -40;
  }
  const wandGeo = new THREE.BufferGeometry();
  wandGeo.setAttribute('position', new THREE.BufferAttribute(wandPos, 3));
  wandGeo.setAttribute('color', new THREE.BufferAttribute(wandCol, 3));
  const wandMat = new THREE.PointsMaterial({
    size: 0.24,
    map: textures.snowflakeSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  geometries.push(wandGeo);
  materials.push(wandMat);
  const wandPoints = new THREE.Points(wandGeo, wandMat);
  wandPoints.frustumCulled = false;
  scene.add(wandPoints);
  let wandCursor = 0;
  let wandToggle = false;
  const _wandColor = new THREE.Color();

  function emitWandSparkle(pos: THREE.Vector3, isGold?: boolean) {
    const idx = wandCursor;
    wandCursor = (wandCursor + 1) % WAND_POOL;
    wandToggle = !wandToggle;
    const useGold = isGold !== undefined ? isGold : wandToggle;
    wandAge[idx] = 0;
    wandPos[idx * 3] = pos.x + (Math.random() - 0.5) * 0.14;
    wandPos[idx * 3 + 1] = pos.y + (Math.random() - 0.5) * 0.14;
    wandPos[idx * 3 + 2] = pos.z + (Math.random() - 0.5) * 0.14;
    wandVel[idx * 3] = (Math.random() - 0.5) * 0.45;
    wandVel[idx * 3 + 1] = 0.28 + Math.random() * 0.35;
    wandVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.45;
    _wandColor.setHex(useGold ? 0xfde047 : 0x7dd3fc);
    wandCol[idx * 3] = _wandColor.r;
    wandCol[idx * 3 + 1] = _wandColor.g;
    wandCol[idx * 3 + 2] = _wandColor.b;
    (wandGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (wandGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  // =========================================================================
  // 12. Hot Cocoa Stall Hit Target + Rising Steam Wisps Pool (Cocoa & Hearth)
  // =========================================================================
  const cocoaHitGeo = new THREE.BoxGeometry(3.5, 2.6, 1.9);
  geometries.push(cocoaHitGeo);
  const cocoaHitMesh = new THREE.Mesh(cocoaHitGeo, invisibleHitMat);
  cocoaHitMesh.position.set(COCOA_STALL_POS.x, 1.35, COCOA_STALL_POS.z);
  cocoaHitMesh.userData = { interactiveType: 'cocoa-stall' };
  interactiveObjects.push(cocoaHitMesh);
  scene.add(cocoaHitMesh);

  let cocoaWarmthTimer = 0;
  const cocoaToastPos = new THREE.Vector3(COCOA_STALL_POS.x - 1.2, 1.65, COCOA_STALL_POS.z + 0.4);

  function isPlayerNearCocoaStall(pos: THREE.Vector3): boolean {
    return Math.hypot(pos.x - (COCOA_STALL_POS.x - 1.4), pos.z - COCOA_STALL_POS.z) <= 4.6;
  }

  function triggerCocoaWarmth(): { pos: THREE.Vector3 } {
    cocoaWarmthTimer = 10.0;
    for (let i = 0; i < 6; i++) {
      spawnSteamWisp(
        COCOA_STALL_POS.x - 0.4 + (Math.random() - 0.5) * 0.6,
        1.32,
        COCOA_STALL_POS.z + 0.25,
      );
    }
    return { pos: cocoaToastPos };
  }

  function isCocoaWarmthActive(): boolean {
    return cocoaWarmthTimer > 0;
  }

  const STEAM_POOL = 36;
  const steamPos = new Float32Array(STEAM_POOL * 3);
  const steamVel = new Float32Array(STEAM_POOL * 3);
  const steamAge = new Float32Array(STEAM_POOL);
  for (let i = 0; i < STEAM_POOL; i++) {
    steamAge[i] = 99;
    steamPos[i * 3 + 1] = -40;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = new THREE.PointsMaterial({
    size: 0.42,
    color: 0xfff3e0,
    map: textures.glowHaloSprite,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  geometries.push(steamGeo);
  materials.push(steamMat);
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  steamPoints.frustumCulled = false;
  scene.add(steamPoints);
  let steamCursor = 0;
  let steamEmitAccum = 0;

  function spawnSteamWisp(x: number, y: number, z: number) {
    const idx = steamCursor;
    steamCursor = (steamCursor + 1) % STEAM_POOL;
    steamAge[idx] = 0;
    steamPos[idx * 3] = x + (Math.random() - 0.5) * 0.22;
    steamPos[idx * 3 + 1] = y;
    steamPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.22;
    steamVel[idx * 3] = (Math.random() - 0.5) * 0.12;
    steamVel[idx * 3 + 1] = 0.48 + Math.random() * 0.24;
    steamVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.12;
  }

  // =========================================================================
  // 13. Replay Santa's Sleigh Ride Portal (Post-Completion Perk at Plaza)
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.position.copy(SLEIGH_PORTAL_POS);
  portalGroup.lookAt(0, 0, 14.5);
  portalGroup.visible = false;

  const portalPadGeo = new THREE.CylinderGeometry(1.12, 1.24, 0.16, 24);
  const portalRingOuterGeo = new THREE.TorusGeometry(1.08, 0.07, 10, 32);
  const portalRingInnerGeo = new THREE.TorusGeometry(0.84, 0.038, 8, 28);
  const portalDiscGeo = new THREE.CircleGeometry(0.92, 24);
  const portalHitGeo = new THREE.CylinderGeometry(1.18, 1.18, 2.8, 10);

  const portalMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const portalRingMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.85,
  });
  geometries.push(portalPadGeo, portalRingOuterGeo, portalRingInnerGeo, portalDiscGeo, portalHitGeo);
  materials.push(portalMat, portalRingMat);

  const pPad = new THREE.Mesh(portalPadGeo, ironMat);
  pPad.position.y = 0.08;
  const pOuterRing = new THREE.Mesh(portalRingOuterGeo, brassMat);
  pOuterRing.position.y = 1.48;
  const pInnerRing = new THREE.Mesh(portalRingInnerGeo, portalRingMat);
  pInnerRing.position.y = 1.48;
  const pDisc = new THREE.Mesh(portalDiscGeo, portalMat);
  pDisc.position.y = 1.48;
  const pHalo = new THREE.Sprite(warmGlowHaloMat);
  pHalo.position.y = 1.48;
  pHalo.scale.set(2.9, 2.9, 1);

  const pSignCanvas = document.createElement('canvas');
  pSignCanvas.width = 512;
  pSignCanvas.height = 128;
  const psCtx = pSignCanvas.getContext('2d')!;
  psCtx.fillStyle = '#071226';
  psCtx.fillRect(0, 0, 512, 128);
  psCtx.strokeStyle = '#7dd3fc';
  psCtx.lineWidth = 6;
  psCtx.strokeRect(8, 8, 496, 112);
  psCtx.textAlign = 'center';
  psCtx.fillStyle = '#fde047';
  psCtx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  psCtx.fillText('SLEIGH RIDE PORTAL', 256, 56);
  psCtx.fillStyle = '#bae6fd';
  psCtx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  psCtx.fillText('Tap to Fly to 2027 Aurora Again', 256, 94);
  const portalSignTex = new THREE.CanvasTexture(pSignCanvas);
  portalSignTex.colorSpace = THREE.SRGBColorSpace;
  portalSignTex.anisotropy = maxAnisotropy;
  const portalSignMat = new THREE.MeshBasicMaterial({ map: portalSignTex });
  const portalSignGeo = new THREE.PlaneGeometry(1.75, 0.44);
  geometries.push(portalSignGeo);
  materials.push(portalSignMat);
  const pSign = new THREE.Mesh(portalSignGeo, portalSignMat);
  pSign.position.set(0, 2.86, 0.04);

  const pHit = new THREE.Mesh(portalHitGeo, invisibleHitMat);
  pHit.position.y = 1.4;
  pHit.userData = { interactiveType: 'sleigh-replay-portal' };
  interactiveObjects.push(pHit);

  portalGroup.add(pPad, pOuterRing, pInnerRing, pDisc, pHalo, pSign, pHit);
  scene.add(portalGroup);

  let sleighPortalUnlocked = false;
  function setSleighPortalUnlocked(unlocked: boolean) {
    sleighPortalUnlocked = unlocked;
    portalGroup.visible = unlocked;
  }

  function isPlayerNearSleighPortal(pos: THREE.Vector3): boolean {
    if (!sleighPortalUnlocked) return false;
    return Math.hypot(pos.x - SLEIGH_PORTAL_POS.x, pos.z - SLEIGH_PORTAL_POS.z) <= 3.2;
  }

  function setSnowGlobeActive(active: boolean) {
    snowGlobeGroup.visible = active;
  }

  function isPlayerNearPostOffice(pos: THREE.Vector3): boolean {
    return Math.hypot(pos.x - POST_OFFICE_POS.x, pos.z - POST_OFFICE_POS.z) <= 3.7;
  }

  function isPlayerNearFireplace(pos: THREE.Vector3): boolean {
    return Math.hypot(pos.x - FIREPLACE_POS.x, pos.z - FIREPLACE_POS.z) <= 4.5;
  }

  function isPlayerNearTelescope(pos: THREE.Vector3): boolean {
    return Math.hypot(pos.x - TELESCOPE_POS.x, pos.z - TELESCOPE_POS.z) <= 3.3;
  }

  function getTelescopeEyepiecePos(out: THREE.Vector3): THREE.Vector3 {
    out.set(TELESCOPE_POS.x, 1.92, TELESCOPE_POS.z);
    return out;
  }

  const _teleTarget = new THREE.Vector3();

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    playerPos?: THREE.Vector3,
    santaWorldPos?: THREE.Vector3,
    insideRoom = false,
    _qualityTier: ResolvedQualityTier = 'high',
    exploring = true,
  ) {
    const dt = Math.min(delta, 0.05);
    let niceScannedPos: THREE.Vector3 | null = null;
    let steppedNote: SteppingStoneTrigger | null = null;
    let candyCollected: CandyCollectResult | null = null;
    let clockSparklePos: THREE.Vector3 | null = null;

    // 1. Live Countdown Clock 1 Hz tick + 10s Celebration Easter Egg
    if (clockCelebrateTimer > 0) {
      clockCelebrateTimer = Math.max(0, clockCelebrateTimer - dt);
      clockSparkleCooldown -= dt;
      if (clockSparkleCooldown <= 0 && !insideRoom) {
        clockSparkleCooldown = 1.35;
        clockSparklePos = clockCelebrationPos;
        spawnSparkleBurst(clockCelebrationPos, Math.random() > 0.5 ? 0xfde047 : 0x7dd3fc);
      }
      clockCrownRing.visible = !insideRoom;
      clockCrownRing.rotation.z = elapsed * 2.4;
      clockCrownRing.scale.setScalar(1.0 + Math.sin(elapsed * 8) * 0.14);
      clockCelebrateRingMat.opacity = 0.55 + Math.sin(elapsed * 10) * 0.35;
      clockDialMat.emissiveIntensity = 1.18 + Math.sin(elapsed * 9) * 0.28;
      clockHalo.scale.setScalar(3.6 + Math.sin(elapsed * 7) * 0.6);
    } else {
      clockCrownRing.visible = false;
      clockDialMat.emissiveIntensity = 0.84;
      clockHalo.scale.setScalar(2.4);
    }
    if (!insideRoom) {
      redrawCountdownClock(Date.now());
    }

    // 1B. Carillon Key Glow Decay & Golden Snowfall Pool Update
    for (let k = 0; k < carillonKeyMats.length; k++) {
      if (carillonPulse[k] > 0) {
        carillonPulse[k] = Math.max(0, carillonPulse[k] - dt * 1.8);
      }
      carillonKeyMats[k].emissiveIntensity = 0.42 + carillonPulse[k] * 1.6;
      carillonMeshes[k].rotation.z =
        carillonPulse[k] > 0 && !reducedMotion
          ? Math.sin(elapsed * 24) * 0.12 * carillonPulse[k]
          : 0;
    }

    if (goldSnowTimer > 0) {
      goldSnowTimer = Math.max(0, goldSnowTimer - dt);
      goldSnowPoints.visible = !insideRoom;
      goldSnowMat.opacity = Math.min(0.95, goldSnowTimer * 0.35);
      if (!insideRoom) {
        for (let i = 0; i < GOLD_SNOW_COUNT; i++) {
          const ix = i * 3;
          goldSnowPos[ix] += (goldSnowVel[ix] + Math.sin(elapsed * 2.1 + i) * 0.38) * dt;
          goldSnowPos[ix + 1] += goldSnowVel[ix + 1] * dt;
          goldSnowPos[ix + 2] += (goldSnowVel[ix + 2] + Math.cos(elapsed * 1.9 + i) * 0.38) * dt;
          if (goldSnowPos[ix + 1] < 0.08 && goldSnowTimer > 1.5) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 0.6 + Math.random() * 7.6;
            goldSnowPos[ix] = CLOCK_TOWER_POS.x + Math.cos(ang) * rad;
            goldSnowPos[ix + 1] = 8.5 + Math.random() * 3.5;
            goldSnowPos[ix + 2] = CLOCK_TOWER_POS.z + Math.sin(ang) * rad;
          }
        }
        (goldSnowGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    } else {
      goldSnowPoints.visible = false;
    }

    // 2. Nice-or-Nice Scanner Arch animation & auto pass-through
    if (niceCooldown > 0) niceCooldown = Math.max(0, niceCooldown - dt);
    if (niceFlashTimer > 0) niceFlashTimer = Math.max(0, niceFlashTimer - dt);

    if (!insideRoom) {
      curtainMat.opacity =
        niceFlashTimer > 0
          ? 0.24 + Math.sin(elapsed * 18) * 0.12
          : 0.07 + Math.sin(elapsed * 2.6) * 0.03;
      archGlowMat.emissiveIntensity = niceFlashTimer > 0 ? 1.45 : 0.75;

      if (exploring && playerPos && niceCooldown <= 0) {
        if (
          Math.abs(playerPos.x - NICE_ARCH_POS.x) <= 1.8 &&
          Math.abs(playerPos.z - NICE_ARCH_POS.z) <= 1.0
        ) {
          const res = triggerNiceScan();
          if (res) niceScannedPos = res.pos;
        }
      }
    }

    // 3. Musical Stepping Stones glow decay & player step trigger
    for (let i = 0; i < stones.length; i++) {
      const s = stones[i];
      if (s.pulse > 0) {
        s.pulse = Math.max(0, s.pulse - dt * 1.4);
      }
      s.ringMat.emissiveIntensity = 0.42 + s.pulse * 1.35;
      s.mesh.position.y = 0.03 + s.pulse * 0.04;

      if (exploring && playerPos && !insideRoom) {
        const inside = Math.hypot(playerPos.x - s.x, playerPos.z - s.z) <= 0.85;
        if (inside && !s.wasInside && !steppedNote) {
          steppedNote = triggerSteppingStoneByIndex(s.idx);
        }
        s.wasInside = inside;
      } else {
        s.wasInside = false;
      }
    }

    // 4. Golden Candy Canes gentle levitation & proximity pickup
    for (let i = 0; i < candyCanes.length; i++) {
      const c = candyCanes[i];
      if (c.collected) continue;
      if (!reducedMotion && !insideRoom) {
        c.group.position.y = c.baseY + Math.sin(elapsed * 2.5 + i * 0.9) * 0.09;
        c.group.rotation.y += dt * 1.05;
      }
    }
    if (exploring && playerPos && !insideRoom) {
      candyCollected = checkCandyCaneProximity(playerPos);
    }

    // 5. Royal Fireplace Lounge flame flicker
    if (!insideRoom && !reducedMotion) {
      const flick = 0.9 + Math.sin(elapsed * 15) * 0.09 + Math.cos(elapsed * 21) * 0.06;
      fpFlameOuter.scale.set(0.96 + Math.sin(elapsed * 12) * 0.07, flick, 0.96);
      fpFlameInner.scale.set(0.92 + Math.cos(elapsed * 16) * 0.08, flick * 1.05, 0.92);
    }

    // 6. Castle Balcony Telescope aims gently toward Santa's live sleigh
    if (santaWorldPos && !insideRoom) {
      _teleTarget.copy(santaWorldPos);
      teleHead.lookAt(_teleTarget);
    }

    // 7. Replay Sleigh Portal animation
    if (sleighPortalUnlocked) {
      portalGroup.visible = !insideRoom;
      if (!insideRoom && !reducedMotion) {
        pInnerRing.rotation.z = elapsed * 1.4;
        pHalo.scale.setScalar(2.75 + Math.sin(elapsed * 3.1) * 0.25);
        portalMat.opacity = 0.22 + Math.sin(elapsed * 3.6) * 0.08;
      }
    }

    // 8. Dynamic Snow Footprint Trails
    const onIce = playerPos ? isOnIceRink(playerPos.x, playerPos.z) : false;
    if (exploring && playerPos && !insideRoom && !onIce) {
      if (!fpInitPos) {
        fpInitPos = true;
        fpLastX = playerPos.x;
        fpLastZ = playerPos.z;
      } else {
        const dx = playerPos.x - fpLastX;
        const dz = playerPos.z - fpLastZ;
        const stepDist = Math.hypot(dx, dz);
        if (stepDist > 4.0) {
          // Teleport jump — reset step origin cleanly
          fpLastX = playerPos.x;
          fpLastZ = playerPos.z;
          fpDistAccum = 0;
        } else {
          fpDistAccum += stepDist;
          if (fpDistAccum >= 0.56) {
            fpDistAccum = 0;
            const inv = 1 / Math.max(0.001, stepDist);
            const fwdX = dx * inv;
            const fwdZ = dz * inv;
            const rightX = -fwdZ;
            const rightZ = fwdX;
            fpSide = -fpSide;
            const fx = playerPos.x + rightX * (fpSide * 0.14);
            const fz = playerPos.z + rightZ * (fpSide * 0.14);
            const fy = groundHeightAt(fx, fz) + 0.024;
            const slot = fpCursor;
            fpCursor = (fpCursor + 1) % MAX_FOOTPRINTS;
            fpBorn[slot] = elapsed;
            fpPosX[slot] = fx;
            fpPosY[slot] = fy;
            fpPosZ[slot] = fz;
            fpYaw[slot] = Math.atan2(fwdX, fwdZ);
          }
          fpLastX = playerPos.x;
          fpLastZ = playerPos.z;
        }
      }
    } else if (playerPos) {
      fpLastX = playerPos.x;
      fpLastZ = playerPos.z;
    }

    let anyFootprintUpdated = false;
    for (let i = 0; i < MAX_FOOTPRINTS; i++) {
      const age = elapsed - fpBorn[i];
      if (age >= 0 && age < 5.5 && !insideRoom) {
        const fade = age < 3.2 ? 1.0 : Math.max(0, 1 - (age - 3.2) / 2.3);
        _fpDummy.position.set(fpPosX[i], fpPosY[i], fpPosZ[i]);
        _fpDummy.rotation.set(0, fpYaw[i], 0);
        _fpDummy.scale.set(fade, 1, fade);
        _fpDummy.updateMatrix();
        fpInst.setMatrixAt(i, _fpDummy.matrix);
        anyFootprintUpdated = true;
      } else if (fpBorn[i] > -100) {
        fpBorn[i] = -999;
        _fpDummy.position.set(0, -30, 0);
        _fpDummy.scale.set(0, 0, 0);
        _fpDummy.updateMatrix();
        fpInst.setMatrixAt(i, _fpDummy.matrix);
        anyFootprintUpdated = true;
      }
    }
    if (anyFootprintUpdated) {
      fpInst.instanceMatrix.needsUpdate = true;
    }

    // 9. Frozen Pond Dissolving Ice-Ribbon Trails
    if (exploring && playerPos && !insideRoom && onIce) {
      const dx = playerPos.x - ribLastX;
      const dz = playerPos.z - ribLastZ;
      const dist = Math.hypot(dx, dz);
      if (!ribWasOnIce || dist > 2.5) {
        ribLastX = playerPos.x;
        ribLastZ = playerPos.z;
        ribDistAccum = 0;
        ribWasOnIce = true;
      } else {
        ribDistAccum += dist;
        if (ribDistAccum >= 0.24) {
          ribDistAccum = 0;
          const inv = 1 / Math.max(0.001, dist);
          const nx = -dz * inv;
          const nz = dx * inv;
          // Shift ribbon history (56 slots)
          for (let i = RIBBON_COUNT - 1; i > 0; i--) {
            ribX[i] = ribX[i - 1];
            ribZ[i] = ribZ[i - 1];
            ribNx[i] = ribNx[i - 1];
            ribNz[i] = ribNz[i - 1];
            ribBorn[i] = ribBorn[i - 1];
            ribGap[i] = ribGap[i - 1];
          }
          ribX[0] = playerPos.x;
          ribZ[0] = playerPos.z;
          ribNx[0] = nx;
          ribNz[0] = nz;
          ribBorn[0] = elapsed;
          ribGap[0] = Math.hypot(ribX[0] - ribX[1], ribZ[0] - ribZ[1]) > 1.3 ? 1 : 0;
        }
        ribLastX = playerPos.x;
        ribLastZ = playerPos.z;
      }
    } else {
      ribWasOnIce = false;
    }

    let anyRibbonActive = false;
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const age = elapsed - ribBorn[i];
      const alive = age >= 0 && age < 3.2 && !insideRoom;
      const fade = alive ? Math.max(0, 1 - age / 3.2) : 0;
      if (alive) anyRibbonActive = true;
      const halfW = ribGap[i] ? 0 : fade * 0.14;
      const ox = ribNx[i] * halfW;
      const oz = ribNz[i] * halfW;
      const v0 = i * 2 * 3;
      const v1 = (i * 2 + 1) * 3;
      const yPos = alive ? 0.044 : -25;
      ribVertPos[v0] = ribX[i] - ox;
      ribVertPos[v0 + 1] = yPos;
      ribVertPos[v0 + 2] = ribZ[i] - oz;
      ribVertPos[v1] = ribX[i] + ox;
      ribVertPos[v1 + 1] = yPos;
      ribVertPos[v1 + 2] = ribZ[i] + oz;

      const rCol = 0.52 * fade;
      const gCol = 0.89 * fade;
      const bCol = 1.0 * fade;
      ribVertCol[v0] = rCol;
      ribVertCol[v0 + 1] = gCol;
      ribVertCol[v0 + 2] = bCol;
      ribVertCol[v1] = rCol;
      ribVertCol[v1 + 1] = gCol;
      ribVertCol[v1 + 2] = bCol;
    }
    ribMesh.visible = anyRibbonActive && !insideRoom;
    if (anyRibbonActive) {
      (ribGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (ribGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }

    // 10. Magic Snow-Wand Pointer Stardust Pool
    let wandUpdated = false;
    for (let i = 0; i < WAND_POOL; i++) {
      if (wandAge[i] < 0.9) {
        wandAge[i] += dt;
        if (wandAge[i] >= 0.9) {
          wandPos[i * 3 + 1] = -40;
        } else {
          wandPos[i * 3] += wandVel[i * 3] * dt;
          wandPos[i * 3 + 1] += wandVel[i * 3 + 1] * dt;
          wandPos[i * 3 + 2] += wandVel[i * 3 + 2] * dt;
          const fade = Math.max(0, 1 - wandAge[i] / 0.9);
          wandCol[i * 3] *= 1 - dt * 1.1;
          wandCol[i * 3 + 1] *= 1 - dt * 1.1;
          wandCol[i * 3 + 2] *= 1 - dt * 1.1;
          if (fade < 0.05) wandPos[i * 3 + 1] = -40;
        }
        wandUpdated = true;
      }
    }
    if (wandUpdated) {
      (wandGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (wandGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }

    // 11. Hot Cocoa & Royal Fireplace Steam Wisps Pool
    if (cocoaWarmthTimer > 0) {
      cocoaWarmthTimer = Math.max(0, cocoaWarmthTimer - dt);
    }
    steamEmitAccum += dt;
    const steamRate = cocoaWarmthTimer > 0 ? 0.14 : 0.28;
    if (!insideRoom && !reducedMotion && steamEmitAccum >= steamRate) {
      steamEmitAccum = 0;
      // Cocoa urn & mugs
      spawnSteamWisp(
        COCOA_STALL_POS.x - 0.55 + Math.random() * 0.7,
        1.32,
        COCOA_STALL_POS.z + 0.15,
      );
      // Royal Fireplace gentle hearth warmth wisps
      spawnSteamWisp(
        FIREPLACE_POS.x + 0.35,
        1.18 + Math.random() * 0.2,
        FIREPLACE_POS.z + (Math.random() - 0.5) * 0.4,
      );
    }
    let steamUpdated = false;
    for (let i = 0; i < STEAM_POOL; i++) {
      if (steamAge[i] < 2.2) {
        steamAge[i] += dt;
        if (steamAge[i] >= 2.2) {
          steamPos[i * 3 + 1] = -40;
        } else {
          steamPos[i * 3] += (steamVel[i * 3] + Math.sin(elapsed * 2.2 + i) * 0.08) * dt;
          steamPos[i * 3 + 1] += steamVel[i * 3 + 1] * dt;
          steamPos[i * 3 + 2] += steamVel[i * 3 + 2] * dt;
        }
        steamUpdated = true;
      }
    }
    steamPoints.visible = !insideRoom;
    if (steamUpdated) {
      (steamGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // 12. Subtle Postal Billboard Spotlight Shimmer
    if (postalBoardGroup.visible && !insideRoom && !reducedMotion) {
      pbSpotHaloMat.opacity = 0.56 + Math.sin(elapsed * 2.1) * 0.08;
    }

    return { niceScannedPos, steppedNote, candyCollected, clockSparklePos };
  }

  function dispose() {
    boardDisposed = true;
    boardLoadToken += 1;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    postSignTex.dispose();
    postalBoardTex.dispose();
    niceTex.dispose();
    clockTex.dispose();
    fpTex.dispose();
    portalSignTex.dispose();
  }

  return {
    isPlayerNearPostOffice,
    isPlayerNearFireplace,
    isPlayerNearTelescope,
    isPlayerNearClockTower,
    isPlayerNearCocoaStall,
    isPlayerNearSleighPortal,
    getTelescopeEyepiecePos,
    collectCandyCaneById,
    checkCandyCaneProximity,
    getCandyCanesCollectedCount,
    resetCandyCanes,
    triggerNiceScan,
    triggerSteppingStoneByIndex,
    triggerClockCelebration,
    triggerCarillonNote,
    getCarillonMatchedCount,
    isClockCelebrating,
    triggerCocoaWarmth,
    isCocoaWarmthActive,
    setSleighPortalUnlocked,
    emitWandSparkle,
    setSnowGlobeActive,
    setPostalBoardConfig,
    getPostalBoardWorldPos,
    update,
    dispose,
  };
}
