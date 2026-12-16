import * as THREE from 'three';
import type { ForestBossDifficulty, ForestBossPhase } from './types';

// Reusable module-scoped math temporaries (zero per-frame allocations)
const _tmpMat4 = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();

export interface ForestLandmark {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
}

export interface ForestColliderCircle {
  x: number;
  z: number;
  radius: number;
}

export interface MilkCrateState {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  amount: number;
  collected: boolean;
  respawnTimer: number;
  group: THREE.Group;
  bottlesGroup: THREE.Group;
  beaconMesh: THREE.Mesh;
  ring: THREE.Mesh;
}

export interface GreenCandyState {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseZ: number;
  collected: boolean;
  isEnemyDrop: boolean;
  group: THREE.Group;
  candyGroup: THREE.Group;
  ring: THREE.Mesh;
}

export interface BossProjectile {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  spin: number;
  life: number;
  damage: number;
  kind: 'candycane' | 'peppermint' | 'frostbolt';
  mesh: THREE.Group;
}

export interface BossShockwave {
  active: boolean;
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  speed: number;
  damage: number;
  hitPlayerThisWave: boolean;
  mesh: THREE.Mesh;
}

export interface ForestEnemyState {
  id: string;
  name: string;
  kind: 'prowler' | 'wraith' | 'minion';
  homeX: number;
  homeZ: number;
  pos: THREE.Vector3;
  knockVelX: number;
  knockVelZ: number;
  yaw: number;
  hp: number;
  maxHp: number;
  hitRadius: number;
  speed: number;
  attackCooldown: number;
  telegraphTimer: number;
  telegraphDuration: number;
  telegraphDirX: number;
  telegraphDirZ: number;
  flashTimer: number;
  wobblePhase: number;
  defeated: boolean;
  summonedOnly: boolean;
  active: boolean;
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  hpBarFill: THREE.Mesh;
  telegraphRing: THREE.Mesh;
}

export interface FrostTrapState {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  phase: number;
  cooldown: number;
  warned: boolean;
  group: THREE.Group;
  spikesGroup: THREE.Group;
  warnRing: THREE.Mesh;
}

export interface HeroAvatarHandle {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  scarfTail: THREE.Mesh;
  gunGroup: THREE.Group;
  gunMuzzleRef: THREE.Object3D;
  milkFillMesh: THREE.Mesh;
  dashRingMesh: THREE.Mesh;
  aimArrowMesh: THREE.Mesh;
  flashTimer: number;
}

export interface CrystalClusterState {
  x: number;
  y: number;
  z: number;
  radius: number;
  flashTimer: number;
  group: THREE.Group;
  mat: THREE.MeshStandardMaterial;
}

export interface ForestWorldCallbacks {
  onBossThrow?: (kind: 'candycane' | 'peppermint') => void;
  onBossShockwave?: () => void;
  onBossTelegraph?: (isShockwave: boolean) => void;
  onPlayerDamaged?: (amount: number, knockX: number, knockZ: number, source: 'boss' | 'enemy' | 'trap') => void;
  onBossSummonMinions?: () => void;
  onBossPhaseChange?: (phase: ForestBossPhase) => void;
}

export interface ForestWorldHandle {
  arenaRadius: number;
  landmarks: ForestLandmark[];
  colliders: ForestColliderCircle[];
  crates: MilkCrateState[];
  greenCandies: GreenCandyState[];
  enemies: ForestEnemyState[];
  traps: FrostTrapState[];
  crystalClusters: CrystalClusterState[];
  bossProjectiles: BossProjectile[];
  bossShockwaves: BossShockwave[];
  hero: HeroAvatarHandle;
  bossArenaCenter: THREE.Vector3;
  starAltarPos: THREE.Vector3;
  campfirePos: THREE.Vector3;
  bridgeCenter: THREE.Vector3;
  bridgeHalfWidth: number;
  groundHeightAt: (x: number, z: number) => number;
  riverCenterZ: (x: number) => number;
  isOnBridge: (x: number, z: number) => boolean;
  update: (
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    playerMoveMag: number,
    milkBottles: number,
    dashReady: boolean,
    isDashing: boolean,
    callbacks: ForestWorldCallbacks,
  ) => void;
  damageBoss: (
    amount: number,
    hitWorldPos?: THREE.Vector3,
  ) => {
    damaged: boolean;
    defeatedNow: boolean;
    enteredPhase2Now: boolean;
    enteredPhase3Now: boolean;
    staggeredNow: boolean;
    bossHp: number;
    bossMaxHp: number;
    phase: ForestBossPhase;
  };
  damageEnemy: (
    index: number,
    amount: number,
    hitDirX: number,
    hitDirZ: number,
  ) => {
    damaged: boolean;
    killedNow: boolean;
    enemyName: string;
    dropCandyPos: THREE.Vector3 | null;
  };
  spawnEnemyDropCandy: (x: number, z: number) => void;
  setHeroTransform: (x: number, y: number, z: number, yaw: number, recoil: number) => void;
  getMuzzleWorldPos: (out: THREE.Vector3) => void;
  getBossHp: () => number;
  getBossMaxHp: () => number;
  getBossPhase: () => ForestBossPhase;
  getBossDifficulty: () => ForestBossDifficulty;
  setBossDifficulty: (diff: ForestBossDifficulty) => void;
  getBossSoakPct: () => number;
  isBossStaggered: () => boolean;
  getMilkSoftenedSec: () => number;
  getBossTelegraphWarning: () => string | null;
  isBossEngaged: () => boolean;
  getBossRadius: () => number;
  bossHitTargetWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  enemyHitTargetWorldPos: (index: number, out: THREE.Vector3) => THREE.Vector3;
  isStarDescended: () => boolean;
  isStarCollected: () => boolean;
  starWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  collectStar: () => boolean;
  setBossHpPct: (pct: number) => void;
  resetWorld: () => void;
  dispose: () => void;
}

const DIFFICULTY_MAX_HP: Record<ForestBossDifficulty, number> = {
  standard: 140,
  arcade: 180,
  hardcore: 250,
};

export function riverCenterZ(x: number): number {
  return 12.5 + Math.sin(x * 0.09) * 1.45;
}

export function groundHeightAt(x: number, z: number): number {
  // Flat, snappy arena center with gentle rolling hills around the glade perimeter
  const distFromCenter = Math.hypot(x, z + 6);
  const flatArenaMask = THREE.MathUtils.smoothstep(distFromCenter, 22, 48);
  const gentleRoll =
    (Math.sin(x * 0.08) * Math.cos(z * 0.075) * 0.9 + Math.sin(x * 0.14 + z * 0.1) * 0.45) *
    flatArenaMask;

  // Shallow stream dip at z ≈ 12.5 (flat bridge deck covers |x| <= 2.9)
  const rz = riverCenterZ(x);
  const dRiver = Math.abs(z - rz);
  let riverDip = 0;
  if (Math.abs(x) > 2.9 && dRiver < 3.0) {
    const t = 1 - dRiver / 3.0;
    riverDip = -0.35 * t * t;
  }

  // Slight raised Star Altar terrace at (0, -25)
  const dAltar = Math.hypot(x, z + 25);
  const altarLift = dAltar < 6.5 ? (1 - dAltar / 6.5) * 0.42 : 0;

  // Outer perimeter natural snow ridge lift beyond 44m
  const outerLift = distFromCenter > 44 ? Math.min(9.5, Math.pow(distFromCenter - 44, 1.24) * 0.28) : 0;

  return gentleRoll + riverDip + altarLift + outerLift;
}

function createGingerbreadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#c26d35');
    grad.addColorStop(0.5, '#a85726');
    grad.addColorStop(1, '#8c4318');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 650; i++) {
      const gx = Math.random() * 256;
      const gy = Math.random() * 256;
      const r = 0.8 + Math.random() * 2.2;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,215,175,0.14)' : 'rgba(65,25,8,0.18)';
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255,248,240,0.68)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const y = 216 + Math.sin(x * 0.14) * 8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPeppermintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#e11d48';
    ctx.save();
    ctx.translate(128, 128);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 140, 0, Math.PI / 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#ddeafe');
    grad.addColorStop(0.5, '#eff6ff');
    grad.addColorStop(1, '#dbeafe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 2400; i++) {
      const sx = Math.random() * 512;
      const sy = Math.random() * 512;
      const r = 0.6 + Math.random() * 1.6;
      ctx.fillStyle = Math.random() > 0.35 ? 'rgba(255,255,255,0.65)' : 'rgba(147,197,253,0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function createSnowflakeAlphaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(224,242,254,0.75)');
    grad.addColorStop(1, 'rgba(224,242,254,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(3,9,24,0.65)');
    grad.addColorStop(0.65, 'rgba(3,9,24,0.22)');
    grad.addColorStop(1, 'rgba(3,9,24,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildForestWorld(
  scene: THREE.Scene,
  qualityTier: 'smooth' | 'high' | 'ultra',
): ForestWorldHandle {
  const root = new THREE.Group();
  root.name = 'FrostBlitzForestRoot';
  scene.add(root);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTexs.push(t);
    return t;
  };

  const snowTex = trackTex(createSnowGroundTexture());
  const gingerTex = trackTex(createGingerbreadTexture());
  const pepperTex = trackTex(createPeppermintTexture());
  const flakeTex = trackTex(createSnowflakeAlphaTexture());
  const shadowTex = trackTex(createContactShadowTexture());

  const colliders: ForestColliderCircle[] = [];
  const landmarks: ForestLandmark[] = [];
  const crates: MilkCrateState[] = [];
  const greenCandies: GreenCandyState[] = [];
  const enemies: ForestEnemyState[] = [];
  const traps: FrostTrapState[] = [];
  const crystalClusters: CrystalClusterState[] = [];

  const arenaRadius = 42;
  const bridgeCenter = new THREE.Vector3(0, groundHeightAt(0, 12.5), 12.5);
  const bridgeHalfWidth = 2.85;
  const bossArenaCenter = new THREE.Vector3(0, groundHeightAt(0, -16), -16);
  const starAltarPos = new THREE.Vector3(0, groundHeightAt(0, -25), -25);
  const campfirePos = new THREE.Vector3(15, groundHeightAt(15, 2), 2);

  // =========================================================================
  // 1. TERRAIN & FROZEN STREAM
  // =========================================================================
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(190, 190, 90, 90));
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const vx = tPos.getX(i);
    const vz = tPos.getZ(i);
    tPos.setY(i, groundHeightAt(vx, vz));
  }
  terrainGeo.computeVertexNormals();

  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: snowTex,
      color: 0xe6f0ff,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, snowMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // Frozen glistening ice stream
  const streamGeo = trackGeo(new THREE.PlaneGeometry(110, 4.4, 48, 4));
  streamGeo.rotateX(-Math.PI / 2);
  const sPos = streamGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const szLocal = sPos.getZ(i);
    sPos.setZ(i, riverCenterZ(sx) + szLocal);
    sPos.setY(i, 0.04);
  }
  streamGeo.computeVertexNormals();
  const iceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.34,
      roughness: 0.14,
      metalness: 0.42,
      transparent: true,
      opacity: 0.86,
    }),
  );
  const streamMesh = new THREE.Mesh(streamGeo, iceMat);
  streamMesh.receiveShadow = true;
  root.add(streamMesh);

  // Subtle glowing Boss Arena frost battle circle
  const arenaRingGeo = trackGeo(new THREE.RingGeometry(15.6, 16.4, 64));
  arenaRingGeo.rotateX(-Math.PI / 2);
  const arenaRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const arenaRingMesh = new THREE.Mesh(arenaRingGeo, arenaRingMat);
  arenaRingMesh.position.set(0, groundHeightAt(0, -16) + 0.05, -16);
  root.add(arenaRingMesh);

  // Shared materials
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.85 }));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.9 }));
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.78, flatShading: true }),
  );
  const snowCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, metalness: 0.05 }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.82,
    }),
  );
  const candyRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32, metalness: 0.12 }),
  );
  const candyGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.18,
    }),
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  const shadowCircleGeo = trackGeo(new THREE.PlaneGeometry(1.8, 1.8));
  shadowCircleGeo.rotateX(-Math.PI / 2);

  // =========================================================================
  // 2. INSTANCED OUTER SNOWY PINE RING (High Performance + Natural Barrier)
  // =========================================================================
  const pineCount = qualityTier === 'smooth' ? 85 : 130;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.48, 2.2, 6));
  const cone1Geo = trackGeo(new THREE.ConeGeometry(2.1, 3.6, 7));
  const cone2Geo = trackGeo(new THREE.ConeGeometry(1.5, 2.9, 7));

  const pineTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineCount);
  const pineBot = new THREE.InstancedMesh(cone1Geo, foliageMat, pineCount);
  const pineTop = new THREE.InstancedMesh(cone2Geo, snowCapMat, pineCount);

  for (let i = 0; i < pineCount; i++) {
    const angle = (i / pineCount) * Math.PI * 2 + (i % 3) * 0.11;
    const ringTier = i % 3;
    const rad = 43 + ringTier * 9 + ((i * 17) % 7);
    const px = Math.cos(angle) * rad;
    const pz = Math.sin(angle) * rad - 4;
    const py = groundHeightAt(px, pz);
    const sc = 0.85 + ((i * 13) % 10) * 0.055;

    _tmpEuler.set(0, angle, 0);
    _tmpQuat.setFromEuler(_tmpEuler);

    _tmpPos.set(px, py + 1.0 * sc, pz);
    _tmpScale.set(sc, sc, sc);
    _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
    pineTrunks.setMatrixAt(i, _tmpMat4);

    _tmpPos.set(px, py + 3.2 * sc, pz);
    _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
    pineBot.setMatrixAt(i, _tmpMat4);

    _tmpPos.set(px, py + 5.1 * sc, pz);
    _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
    pineTop.setMatrixAt(i, _tmpMat4);
  }
  pineTrunks.computeBoundingSphere();
  pineBot.computeBoundingSphere();
  pineTop.computeBoundingSphere();
  root.add(pineTrunks, pineBot, pineTop);

  // =========================================================================
  // 3. 24 DISTINCT 3D LANDMARKS & PROPS (All Grounded on Terrain)
  // =========================================================================
  function registerLandmark(
    id: string,
    label: string,
    x: number,
    z: number,
    radius = 6.5,
    colliderRadius = 0,
  ) {
    landmarks.push({ id, label, x, z, radius });
    if (colliderRadius > 0) {
      colliders.push({ x, z, radius: colliderRadius });
    }
  }

  function addLanternPost(x: number, z: number) {
    const g = new THREE.Group();
    const y = groundHeightAt(x, z);
    g.position.set(x, y, z);
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 2.8, 7)), woodMat);
    pole.position.y = 1.4;
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.1, 0.1)), woodMat);
    arm.position.set(0.28, 2.65, 0);
    const lamp = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), lanternGlowMat);
    lamp.position.set(0.54, 2.38, 0);
    g.add(pole, arm, lamp);
    root.add(g);
  }

  // (1) FrostBlitz Trailhead Arch (0, 24)
  {
    const g = new THREE.Group();
    const y = groundHeightAt(0, 24);
    g.position.set(0, y, 24);
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 3.8, 8));
    const pL = new THREE.Mesh(postGeo, woodMat);
    pL.position.set(-2.9, 1.9, 0);
    const pR = new THREE.Mesh(postGeo, woodMat);
    pR.position.set(2.9, 1.9, 0);
    const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.9, 0.22, 8, 24, Math.PI)), candyRedMat);
    arch.position.set(0, 3.6, 0);
    const starCrest = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.45, 0)), goldMat);
    starCrest.position.set(0, 6.6, 0);
    g.add(pL, pR, arch, starCrest);
    root.add(g);
    registerLandmark('spawn', 'FrostBlitz Trailhead Arch', 0, 24, 7);
  }

  // (2) Lantern Wooden Bridge (0, 12.5)
  {
    const g = new THREE.Group();
    const y = groundHeightAt(0, 12.5);
    g.position.set(0, y, 12.5);
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.28, 6.2)), woodMat);
    deck.position.y = 0.24;
    deck.receiveShadow = true;
    const railGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.65, 6.2));
    const rL = new THREE.Mesh(railGeo, woodMat);
    rL.position.set(-2.8, 0.7, 0);
    const rR = new THREE.Mesh(railGeo, woodMat);
    rR.position.set(2.8, 0.7, 0);
    const lampL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 8)), lanternGlowMat);
    lampL.position.set(-2.8, 1.25, -2.7);
    const lampR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 8)), lanternGlowMat);
    lampR.position.set(2.8, 1.25, -2.7);
    g.add(deck, rL, rR, lampL, lampR);
    root.add(g);
    registerLandmark('bridge', 'Lantern Wooden Bridge', 0, 12.5, 6.5);
  }

  // (3) Whispering Frozen Stream (-12, 12.5)
  registerLandmark('stream', 'Whispering Frozen Stream', -12, 12.5, 7);

  // (4) Frozen Waterfall Cascade (-29, 10)
  {
    const g = new THREE.Group();
    const y = groundHeightAt(-29, 10);
    g.position.set(-29, y, 10);
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
    const cliff = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(3.8, 0)), rockMat);
    cliff.scale.set(1.1, 1.85, 0.9);
    cliff.position.y = 3.2;
    const cascade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.65, 5.4, 8)), iceMat);
    cascade.position.set(1.3, 2.7, 0.4);
    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.1, 8, 6)), snowCapMat);
    cap.scale.set(1.2, 0.45, 1);
    cap.position.y = 6.2;
    g.add(cliff, cascade, cap);
    root.add(g);
    registerLandmark('waterfall', 'Frozen Waterfall Cascade', -29, 10, 7.5, 3.2);
  }

  // (5) Candy-Cane Wishing Arch (0, 2)
  {
    const g = new THREE.Group();
    const y = groundHeightAt(0, 2);
    g.position.set(0, y, 2);
    const cL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 3.4, 8)), candyRedMat);
    cL.position.set(-3.4, 1.7, 0);
    const cR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 3.4, 8)), snowCapMat);
    cR.position.set(3.4, 1.7, 0);
    const topArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.4, 0.22, 8, 24, Math.PI)), candyRedMat);
    topArch.position.y = 3.4;
    g.add(cL, cR, topArch);
    root.add(g);
    registerLandmark('candy-arch', 'Candy-Cane Wishing Arch', 0, 2, 6.5);
  }

  // (6) Glowing Mushroom Ring (-14, 1)
  {
    const g = new THREE.Group();
    const y = groundHeightAt(-14, 1);
    g.position.set(-14, y, 1);
    const mushGlow = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      }),
    );
    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const mx = Math.cos(a) * 2.1;
      const mz = Math.sin(a) * 2.1;
      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 7)), snowCapMat);
      stem.position.set(mx, 0.35, mz);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.55, 0.45, 8)), mushGlow);
      cap.position.set(mx, 0.8, mz);
      g.add(stem, cap);
    }
    root.add(g);
    registerLandmark('mushroom-ring', 'Glowing Mushroom Ring', -14, 1, 6);
  }

  // (7) Cozy Campfire Nook (15, 2)
  const fireFlameMesh = (() => {
    const g = new THREE.Group();
    g.position.set(campfirePos.x, campfirePos.y, campfirePos.z);
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), woodMat);
      stone.position.set(Math.cos(a) * 1.15, 0.16, Math.sin(a) * 1.15);
      g.add(stone);
    }
    const flameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xf97316,
        emissiveIntensity: 1.75,
        roughness: 0.25,
      }),
    );
    const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.52, 1.35, 7)), flameMat);
    flame.position.y = 0.72;
    const bench = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 2.2, 7)), woodMat);
    bench.rotation.z = Math.PI / 2;
    bench.position.set(0, 0.24, 2.2);
    g.add(flame, bench);
    root.add(g);
    registerLandmark('campfire', 'Cozy Campfire Nook', campfirePos.x, campfirePos.z, 6, 1.2);
    return flame;
  })();

  // (8) Jolly Snowman Sentry Trio (-20, -10)
  {
    const offsets = [
      [-1.4, 0.5, 1.0],
      [0.2, -0.8, 1.15],
      [1.7, 0.6, 0.92],
    ];
    offsets.forEach(([ox, oz, sc]) => {
      const gx = -20 + ox;
      const gz = -10 + oz;
      const g = new THREE.Group();
      g.position.set(gx, groundHeightAt(gx, gz), gz);
      g.scale.setScalar(sc);
      const b1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.75, 10, 8)), snowCapMat);
      b1.position.y = 0.65;
      const b2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.52, 10, 8)), snowCapMat);
      b2.position.y = 1.6;
      const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.1, 6, 12)), candyRedMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 1.98;
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 10, 8)), snowCapMat);
      head.position.y = 2.28;
      const hat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.45, 8)), woodMat);
      hat.position.y = 2.7;
      g.add(b1, b2, scarf, head, hat);
      root.add(g);
    });
    registerLandmark('snowmen', 'Jolly Snowman Sentry Trio', -20, -10, 6.5, 1.9);
  }

  // (9) Wrapped Holiday Gift Pile (21, -8)
  {
    const g = new THREE.Group();
    const gy = groundHeightAt(21, -8);
    g.position.set(21, gy, -8);
    const boxes = [
      { x: -0.7, z: 0.4, s: 1.25, mat: candyRedMat },
      { x: 0.8, z: 0.3, s: 1.05, mat: candyGreenMat },
      { x: 0.1, z: -0.7, s: 1.15, mat: goldMat },
    ];
    boxes.forEach((b) => {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.s, b.s, b.s)), b.mat);
      box.position.set(b.x, b.s * 0.5, b.z);
      const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.s + 0.08, 0.16, b.s + 0.08)), goldMat);
      rib.position.set(b.x, b.s * 0.6, b.z);
      g.add(box, rib);
    });
    root.add(g);
    registerLandmark('gifts', 'Wrapped Holiday Gift Pile', 21, -8, 6, 1.5);
  }

  // (10, 11, 12) 3 Ice-Crystal Ricochet Spires (shooting them deflects milk straight at Boss/Enemies!)
  const crystalPositions: [string, string, number, number][] = [
    ['crystal-west', 'Ice-Crystal Prism Spire (West)', -15, -18],
    ['crystal-east', 'Ice-Crystal Prism Spire (East)', 15, -18],
    ['crystal-north', 'Aurora Crystal Monolith', 0, -36],
  ];
  crystalPositions.forEach(([id, label, cx, cz]) => {
    const cg = new THREE.Group();
    const cy = groundHeightAt(cx, cz);
    cg.position.set(cx, cy, cz);
    const cMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
        roughness: 0.12,
        metalness: 0.65,
      }),
    );
    const spire = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.15, 0)), cMat);
    spire.scale.set(0.85, 2.35, 0.85);
    spire.position.y = 2.4;
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.45, 0.65, 6)), snowCapMat);
    base.position.y = 0.32;
    const halo = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.45, 1.75, 24)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide })),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.06;
    cg.add(base, spire, halo);
    root.add(cg);
    crystalClusters.push({ x: cx, y: cy + 2.2, z: cz, radius: 2.1, flashTimer: 0, group: cg, mat: cMat });
    registerLandmark(id, label, cx, cz, 6.5, 1.3);
  });

  // (13) Twin Peppermint Totems (9, -5) & (20) Candy Ribbon Garland (-9, -5)
  const peppermintMat = trackMat(new THREE.MeshStandardMaterial({ map: pepperTex, roughness: 0.35 }));
  [
    { id: 'peppermint-totems', label: 'Twin Peppermint Totems', x: 9, z: -5 },
    { id: 'ribbon-fence', label: 'Candy Ribbon Garland', x: -9, z: -5 },
  ].forEach((pt) => {
    const g = new THREE.Group();
    g.position.set(pt.x, groundHeightAt(pt.x, pt.z), pt.z);
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 2.4, 8)), woodMat);
    post.position.y = 1.2;
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 0.25, 16)), peppermintMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 2.35;
    g.add(post, disc);
    root.add(g);
    registerLandmark(pt.id, pt.label, pt.x, pt.z, 5.5, 0.8);
  });

  // (14, 15, 21) Hero Decorated Evergreen Pines
  [
    { id: 'choir-pine-west', label: 'Evergreen Choir Pine (West)', x: -27, z: -22 },
    { id: 'choir-pine-east', label: 'Evergreen Choir Pine (East)', x: 27, z: -22 },
    { id: 'northern-pine', label: 'Northern Crown Pine', x: 22, z: -33 },
  ].forEach((hp) => {
    const g = new THREE.Group();
    g.position.set(hp.x, groundHeightAt(hp.x, hp.z), hp.z);
    const tr = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 2.8, 7)), trunkMat);
    tr.position.y = 1.4;
    const c1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 4.2, 8)), foliageMat);
    c1.position.y = 4.2;
    const c2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.75, 3.2, 8)), snowCapMat);
    c2.position.y = 6.4;
    const topper = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.42, 0)), goldMat);
    topper.position.y = 8.2;
    g.add(tr, c1, c2, topper);
    root.add(g);
    registerLandmark(hp.id, hp.label, hp.x, hp.z, 7, 1.3);
  });

  // (16) Cocoa Barrel Depot (24, 18) & (17) Golden Reindeer Bell Post (-22, 22)
  addLanternPost(24, 18);
  {
    const bg = new THREE.Group();
    bg.position.set(24, groundHeightAt(24, 18), 18);
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.85, 1.4, 10)), woodMat);
    barrel.position.set(1.2, 0.7, 0.6);
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.36, 0.55, 10)), candyRedMat);
    cup.position.set(1.2, 1.65, 0.6);
    bg.add(barrel, cup);
    root.add(bg);
    registerLandmark('cocoa-depot', 'Cocoa Barrel Depot', 24, 18, 6.5, 1.2);
  }
  addLanternPost(-22, 22);
  registerLandmark('reindeer-post', 'Golden Reindeer Bell Post', -22, 22, 6.5);

  // (18) Moonlit Star Ice Rink (14, -30) & (19) Snowbell Lantern Arch (-14, -30)
  {
    const pool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.2, 24)), iceMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(14, groundHeightAt(14, -30) + 0.05, -30);
    root.add(pool);
    registerLandmark('ice-pool', 'Moonlit Star Ice Rink', 14, -30, 6.5);
  }
  addLanternPost(-14, -30);
  addLanternPost(-9, 19);
  addLanternPost(9, 19);
  registerLandmark('snowbell-arch', 'Snowbell Lantern Arch', -14, -30, 6.5);

  // (22, 23, 24) Starlight Shrine Gazebo, Boss Pedestal & Nattal Tharuva Altar
  {
    const sg = new THREE.Group();
    sg.position.set(starAltarPos.x, starAltarPos.y, starAltarPos.z);
    const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.8, 0.85, 12)), snowCapMat);
    ped.position.y = 0.42;
    const goldTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.25, 0.14, 8, 28)), goldMat);
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.position.y = 0.86;
    sg.add(ped, goldTrim);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 4.4, 8)), goldMat);
      pillar.position.set(Math.cos(a) * 3.1, 2.4, Math.sin(a) * 3.1);
      sg.add(pillar);
    }
    root.add(sg);
    registerLandmark('starlight-gazebo', 'Starlight Shrine Gazebo', 0, -25, 8);
    registerLandmark('boss-pedestal', 'Gingerbread Boss Arena Ring', 0, -16, 10);
    registerLandmark('star-altar', 'Nattal Tharuva Altar', 0, -25, 6);
  }

  // =========================================================================
  // 4. COMPOSITE HERO CHARACTER AVATAR WITH MILK BLASTER GUN
  // =========================================================================
  const heroGroup = new THREE.Group();
  const tunicMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.55 }));
  const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde2c8, roughness: 0.58 }));
  const scarfMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.45 }),
  );
  const gunBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.26, metalness: 0.58 }),
  );
  const milkChamberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.7,
      roughness: 0.14,
      transparent: true,
      opacity: 0.92,
    }),
  );

  const heroShadow = new THREE.Mesh(shadowCircleGeo, contactShadowMat);
  heroShadow.position.y = 0.03;

  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.13, 0.36, 4, 8));
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.18, 0.34, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.18, 0.34, 0);

  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 0.78, 10)), tunicMat);
  torso.position.y = 0.92;
  torso.castShadow = true;

  const belt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.35, 0.12, 10)), goldMat);
  belt.position.y = 0.74;

  const scarfNeck = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.08, 6, 12)), scarfMat);
  scarfNeck.rotation.x = Math.PI / 2;
  scarfNeck.position.y = 1.32;

  const scarfTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.55)), scarfMat);
  scarfTail.position.set(-0.1, 1.24, 0.34);

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.27, 12, 10)), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;

  const hatCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.29, 0.52, 10)), tunicMat);
  hatCone.position.set(0, 1.88, 0.04);
  hatCone.rotation.x = -0.15;
  const hatPom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 8, 8)), snowCapMat);
  hatPom.position.set(0, 2.13, 0.1);

  // Stylized Milk Blaster Gun in Right Hand
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0.42, 0.96, -0.22);
  const gunReceiver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.2, 0.55)), gunBodyMat);
  const gunBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 0.45, 8)), goldMat);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.03, -0.4);
  const milkFillMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 8)), milkChamberMat);
  milkFillMesh.position.set(0, 0.18, -0.05);
  const gunMuzzleRef = new THREE.Object3D();
  gunMuzzleRef.position.set(0, 0.03, -0.66);
  gunGroup.add(gunReceiver, gunBarrel, milkFillMesh, gunMuzzleRef);

  const dashRingMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.55, 0.72, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })),
  );
  dashRingMesh.rotation.x = -Math.PI / 2;
  dashRingMesh.position.y = 0.05;

  const aimArrowGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.42, 4));
  aimArrowGeo.rotateX(-Math.PI / 2);
  const aimArrowMesh = new THREE.Mesh(
    aimArrowGeo,
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.78 })),
  );
  aimArrowMesh.position.set(0, 0.1, -1.15);

  heroGroup.add(
    heroShadow,
    leftLeg,
    rightLeg,
    torso,
    belt,
    scarfNeck,
    scarfTail,
    head,
    hatCone,
    hatPom,
    gunGroup,
    dashRingMesh,
    aimArrowMesh,
  );
  root.add(heroGroup);

  const hero: HeroAvatarHandle = {
    group: heroGroup,
    leftLeg,
    rightLeg,
    scarfTail,
    gunGroup,
    gunMuzzleRef,
    milkFillMesh,
    dashRingMesh,
    aimArrowMesh,
    flashTimer: 0,
  };

  // =========================================================================
  // 5. AUTO-RESPAWNING MILK REFILL CRATES (6 Around Glade)
  // =========================================================================
  const crateCoords: [string, string, number, number, number][] = [
    ['crate-bridge', 'Bridge Milk Crate', 4.5, 16, 8],
    ['crate-west', 'West Trail Milk Crate', -12, 4, 8],
    ['crate-east', 'East Campfire Milk Crate', 13, 5, 8],
    ['crate-boss-w', 'Arena West Milk Crate', -12, -16, 8],
    ['crate-boss-e', 'Arena East Milk Crate', 12, -16, 8],
    ['crate-north', 'Altar Milk Crate', 0, -29, 8],
  ];
  const crateRingGeo = trackGeo(new THREE.RingGeometry(0.85, 1.12, 24));
  crateRingGeo.rotateX(-Math.PI / 2);
  const crateBeaconGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.52, 4.2, 10, 1, true));
  const crateBeaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  crateCoords.forEach(([id, label, cx, cz, amount]) => {
    const cg = new THREE.Group();
    const cy = groundHeightAt(cx, cz);
    cg.position.set(cx, cy, cz);

    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.55, 0.95)), woodMat);
    box.position.y = 0.28;
    const bottlesGroup = new THREE.Group();
    bottlesGroup.position.y = 0.78;
    for (let b = 0; b < 4; b++) {
      const bx = (b % 2 === 0 ? -0.18 : 0.18);
      const bz = (b < 2 ? -0.18 : 0.18);
      const bMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.44, 8)), milkChamberMat);
      bMesh.position.set(bx, 0, bz);
      bottlesGroup.add(bMesh);
    }
    const beaconMesh = new THREE.Mesh(crateBeaconGeo, crateBeaconMat);
    beaconMesh.position.y = 2.1;
    const ring = new THREE.Mesh(
      crateRingGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72, side: THREE.DoubleSide })),
    );
    ring.position.y = 0.05;
    cg.add(box, bottlesGroup, beaconMesh, ring);
    root.add(cg);

    crates.push({
      id,
      label,
      x: cx,
      y: cy,
      z: cz,
      amount,
      collected: false,
      respawnTimer: 0,
      group: cg,
      bottlesGroup,
      beaconMesh,
      ring,
    });
  });

  // =========================================================================
  // 6. GREEN CANDIES (+10 HP EACH, 14 Trail + 4 Pooled Enemy Drops)
  // =========================================================================
  const candyRingGeo = trackGeo(new THREE.RingGeometry(0.55, 0.78, 20));
  candyRingGeo.rotateX(-Math.PI / 2);
  const candyCoords: [string, string, number, number][] = [
    ['gc-1', 'Green Candy', -3.2, 20],
    ['gc-2', 'Green Candy', 3.4, 19],
    ['gc-3', 'Green Candy', -8.5, 8],
    ['gc-4', 'Green Candy', 8.5, 8],
    ['gc-5', 'Green Candy', -15, 0],
    ['gc-6', 'Green Candy', 14.5, 0],
    ['gc-7', 'Green Candy', -7, -8],
    ['gc-8', 'Green Candy', 7, -8],
    ['gc-9', 'Green Candy', -18, -15],
    ['gc-10', 'Green Candy', 18, -15],
    ['gc-11', 'Green Candy', -10, -24],
    ['gc-12', 'Green Candy', 10, -24],
    ['gc-13', 'Green Candy', -4, -31],
    ['gc-14', 'Green Candy', 4, -31],
  ];

  function createCandyEntity(
    id: string,
    label: string,
    x: number,
    z: number,
    isEnemyDrop: boolean,
    startsCollected: boolean,
  ): GreenCandyState {
    const g = new THREE.Group();
    const y = groundHeightAt(x, z);
    g.position.set(x, y, z);
    g.visible = !startsCollected;

    const candyGroup = new THREE.Group();
    candyGroup.position.y = 0.85;
    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.36, 1)), candyGreenMat);
    const wrapL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.34, 6)), snowCapMat);
    wrapL.rotation.z = Math.PI / 2;
    wrapL.position.x = -0.42;
    const wrapR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.34, 6)), snowCapMat);
    wrapR.rotation.z = -Math.PI / 2;
    wrapR.position.x = 0.42;
    candyGroup.add(core, wrapL, wrapR);

    const ring = new THREE.Mesh(
      candyRingGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72, side: THREE.DoubleSide })),
    );
    ring.position.y = 0.05;
    g.add(candyGroup, ring);
    root.add(g);

    const item: GreenCandyState = {
      id,
      label,
      x,
      y,
      z,
      baseX: x,
      baseZ: z,
      collected: startsCollected,
      isEnemyDrop,
      group: g,
      candyGroup,
      ring,
    };
    greenCandies.push(item);
    return item;
  }

  candyCoords.forEach(([id, label, cx, cz]) => createCandyEntity(id, label, cx, cz, false, false));
  const enemyDropPool: GreenCandyState[] = [];
  for (let d = 0; d < 4; d++) {
    enemyDropPool.push(createCandyEntity(`gc-drop-${d}`, 'Bonus Green Candy', 0, 0, true, true));
  }

  const spawnEnemyDropCandy = (x: number, z: number) => {
    const slot = enemyDropPool.find((c) => c.collected) || enemyDropPool[0];
    const y = groundHeightAt(x, z);
    slot.x = x;
    slot.z = z;
    slot.y = y;
    slot.collected = false;
    slot.group.position.set(x, y, z);
    slot.group.visible = true;
  };

  // =========================================================================
  // 7. ENEMY MINIONS WITH TELEGRAPH RINGS (8 Trail/Glade + 2 Boss Helpers)
  // =========================================================================
  const enemySpecs: {
    id: string;
    name: string;
    kind: 'prowler' | 'wraith' | 'minion';
    x: number;
    z: number;
    hp: number;
    speed: number;
    summonedOnly: boolean;
  }[] = [
    { id: 'en-1', name: 'Candy Prowler', kind: 'prowler', x: -6, z: 19, hp: 20, speed: 4.2, summonedOnly: false },
    { id: 'en-2', name: 'Candy Prowler', kind: 'prowler', x: 6, z: 18, hp: 20, speed: 4.2, summonedOnly: false },
    { id: 'en-3', name: 'Frost Wraith', kind: 'wraith', x: -10, z: 3, hp: 25, speed: 4.4, summonedOnly: false },
    { id: 'en-4', name: 'Frost Wraith', kind: 'wraith', x: 10, z: 3, hp: 25, speed: 4.4, summonedOnly: false },
    { id: 'en-5', name: 'Ginger Scout', kind: 'prowler', x: -16, z: -12, hp: 25, speed: 4.7, summonedOnly: false },
    { id: 'en-6', name: 'Ginger Scout', kind: 'prowler', x: 16, z: -12, hp: 25, speed: 4.7, summonedOnly: false },
    { id: 'en-7', name: 'Crystal Sentry', kind: 'wraith', x: -9, z: -26, hp: 30, speed: 4.8, summonedOnly: false },
    { id: 'en-8', name: 'Crystal Sentry', kind: 'wraith', x: 9, z: -26, hp: 30, speed: 4.8, summonedOnly: false },
    { id: 'en-m1', name: 'Ginger Helper', kind: 'minion', x: -8, z: -16, hp: 20, speed: 5.2, summonedOnly: true },
    { id: 'en-m2', name: 'Ginger Helper', kind: 'minion', x: 8, z: -16, hp: 20, speed: 5.2, summonedOnly: true },
  ];

  const hpBarBgGeo = trackGeo(new THREE.PlaneGeometry(1.1, 0.14));
  const enemyTeleRingGeo = trackGeo(new THREE.RingGeometry(0.95, 1.32, 20));
  enemyTeleRingGeo.rotateX(-Math.PI / 2);

  enemySpecs.forEach((spec, idx) => {
    const eg = new THREE.Group();
    const ey = groundHeightAt(spec.x, spec.z);
    eg.position.set(spec.x, ey, spec.z);

    const bodyColor = spec.kind === 'wraith' ? 0x38bdf8 : spec.kind === 'minion' ? 0xf59e0b : 0xf43f5e;
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: bodyColor,
        emissive: bodyColor,
        emissiveIntensity: 0.28,
        roughness: 0.35,
      }),
    );

    const shadow = new THREE.Mesh(shadowCircleGeo, contactShadowMat);
    shadow.position.y = 0.03;

    const torso = new THREE.Mesh(
      trackGeo(spec.kind === 'wraith' ? new THREE.OctahedronGeometry(0.62, 0) : new THREE.CapsuleGeometry(0.45, 0.65, 4, 8)),
      bodyMat,
    );
    torso.position.y = 0.95;

    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 8)), snowCapMat);
    head.position.y = 1.72;
    const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const eL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 6, 6)), eyeMat);
    eL.position.set(-0.11, 1.76, 0.28);
    const eR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 6, 6)), eyeMat);
    eR.position.set(0.11, 1.76, 0.28);

    const hpBg = new THREE.Mesh(
      hpBarBgGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })),
    );
    hpBg.position.y = 2.35;
    const hpBarFill = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.04, 0.09)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfb7185, side: THREE.DoubleSide })),
    );
    hpBarFill.position.set(0, 2.35, 0.01);

    const telegraphRing = new THREE.Mesh(
      enemyTeleRingGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85, side: THREE.DoubleSide })),
    );
    telegraphRing.position.y = 0.07;
    telegraphRing.visible = false;

    eg.add(shadow, torso, head, eL, eR, hpBg, hpBarFill, telegraphRing);
    eg.visible = !spec.summonedOnly;
    root.add(eg);

    enemies.push({
      id: spec.id,
      name: spec.name,
      kind: spec.kind,
      homeX: spec.x,
      homeZ: spec.z,
      pos: new THREE.Vector3(spec.x, ey, spec.z),
      knockVelX: 0,
      knockVelZ: 0,
      yaw: 0,
      hp: spec.hp,
      maxHp: spec.hp,
      hitRadius: 1.18,
      speed: spec.speed,
      attackCooldown: 1.4 + idx * 0.25,
      telegraphTimer: 0,
      telegraphDuration: 0.72,
      telegraphDirX: 0,
      telegraphDirZ: 1,
      flashTimer: 0,
      wobblePhase: idx * 0.9,
      defeated: false,
      summonedOnly: spec.summonedOnly,
      active: !spec.summonedOnly,
      group: eg,
      bodyMat,
      hpBarFill,
      telegraphRing,
    });
  });

  // =========================================================================
  // 8. FROST SPIKE TRAPS (6 Telegraphed Pads)
  // =========================================================================
  const trapPositions: [string, number, number][] = [
    ['trap-1', -4.5, 16],
    ['trap-2', 4.5, 10],
    ['trap-3', -12, -3],
    ['trap-4', 12, -3],
    ['trap-5', -8, -18],
    ['trap-6', 8, -18],
  ];
  const trapWarnGeo = trackGeo(new THREE.RingGeometry(1.15, 1.45, 20));
  trapWarnGeo.rotateX(-Math.PI / 2);

  trapPositions.forEach(([id, tx, tz], idx) => {
    const tg = new THREE.Group();
    const ty = groundHeightAt(tx, tz);
    tg.position.set(tx, ty, tz);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.25, 1.35, 0.12, 12)), iceMat);
    base.position.y = 0.06;
    const spikesGroup = new THREE.Group();
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 1.05, 6)), candyRedMat);
      spike.position.set(Math.cos(a) * 0.55, 0.52, Math.sin(a) * 0.55);
      spikesGroup.add(spike);
    }
    spikesGroup.scale.y = 0.15;
    const warnRing = new THREE.Mesh(
      trapWarnGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.78, side: THREE.DoubleSide })),
    );
    warnRing.position.y = 0.09;
    warnRing.visible = false;
    tg.add(base, spikesGroup, warnRing);
    root.add(tg);

    traps.push({
      id,
      x: tx,
      y: ty,
      z: tz,
      radius: 1.45,
      phase: idx * 0.8,
      cooldown: 0,
      warned: false,
      group: tg,
      spikesGroup,
      warnRing,
    });
  });

  // =========================================================================
  // 9. GIANT GINGERBREAD BOY BOSS ("ලොකු ඉඟුරුපාන් මල්ලි") + TELEGRAPHS
  // =========================================================================
  const bossGroup = new THREE.Group();
  bossGroup.position.copy(bossArenaCenter);
  root.add(bossGroup);

  const bossBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: gingerTex,
      roughness: 0.55,
      metalness: 0.06,
    }),
  );
  const icingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }));
  const bossEyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.25 }),
  );

  const bossShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 5.6)), contactShadowMat);
  bossShadow.rotation.x = -Math.PI / 2;
  bossShadow.position.y = 0.04;

  const bossLegGeo = trackGeo(new THREE.CapsuleGeometry(0.54, 1.2, 6, 10));
  const bossLegL = new THREE.Mesh(bossLegGeo, bossBodyMat);
  bossLegL.position.set(-0.78, 1.0, 0);
  const bossLegR = new THREE.Mesh(bossLegGeo, bossBodyMat);
  bossLegR.position.set(0.78, 1.0, 0);

  const bossTorso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(1.38, 1.85, 8, 14)), bossBodyMat);
  bossTorso.scale.set(1.05, 1.0, 0.72);
  bossTorso.position.y = 2.65;
  bossTorso.castShadow = true;

  const bossArmGeo = trackGeo(new THREE.CapsuleGeometry(0.42, 1.35, 6, 10));
  const bossArmL = new THREE.Mesh(bossArmGeo, bossBodyMat);
  bossArmL.position.set(-1.75, 2.95, 0.1);
  bossArmL.rotation.z = 0.45;
  const bossArmR = new THREE.Mesh(bossArmGeo, bossBodyMat);
  bossArmR.position.set(1.75, 2.95, 0.1);
  bossArmR.rotation.z = -0.45;

  const bossHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.18, 14, 12)), bossBodyMat);
  bossHead.scale.set(1.02, 0.96, 0.85);
  bossHead.position.y = 4.68;

  const bEyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), bossEyeMat);
  bEyeL.position.set(-0.42, 4.78, 0.88);
  const bEyeR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), bossEyeMat);
  bEyeR.position.set(0.42, 4.78, 0.88);

  const btn1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10)), candyRedMat);
  btn1.rotation.x = Math.PI / 2;
  btn1.position.set(0, 3.05, 0.98);
  const btn2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10)), candyGreenMat);
  btn2.rotation.x = Math.PI / 2;
  btn2.position.set(0, 2.35, 0.98);
  const bow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.34, 0.22)), icingMat);
  bow.position.set(0, 3.68, 0.96);

  const milkCoatPuddle = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.6, 20)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72, depthWrite: false })),
  );
  milkCoatPuddle.rotation.x = -Math.PI / 2;
  milkCoatPuddle.position.y = 0.05;
  milkCoatPuddle.scale.setScalar(0.01);

  bossGroup.add(
    bossShadow,
    bossLegL,
    bossLegR,
    bossTorso,
    bossArmL,
    bossArmR,
    bossHead,
    bEyeL,
    bEyeR,
    btn1,
    btn2,
    bow,
    milkCoatPuddle,
  );

  // Boss Telegraph Visuals on the Snow Ground
  const bossSlamTeleMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.6, 2.3, 32)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })),
  );
  bossSlamTeleMesh.rotation.x = -Math.PI / 2;
  bossSlamTeleMesh.visible = false;
  root.add(bossSlamTeleMesh);

  const bossChargeLaneMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.4, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })),
  );
  bossChargeLaneMesh.rotation.x = -Math.PI / 2;
  bossChargeLaneMesh.visible = false;
  root.add(bossChargeLaneMesh);

  // =========================================================================
  // 10. BOSS PROJECTILES & SHOCKWAVES POOLS
  // =========================================================================
  const bossProjectiles: BossProjectile[] = [];
  for (let i = 0; i < 16; i++) {
    const pg = new THREE.Group();
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 12)), peppermintMat);
    disc.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.07, 6, 14)), candyRedMat);
    pg.add(disc, rim);
    pg.visible = false;
    root.add(pg);
    bossProjectiles.push({
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      spin: 0,
      life: 0,
      damage: 14,
      kind: 'peppermint',
      mesh: pg,
    });
  }

  const bossShockwaves: BossShockwave[] = [];
  const swGeo = trackGeo(new THREE.RingGeometry(0.78, 1.0, 32));
  swGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const swMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const swMesh = new THREE.Mesh(swGeo, swMat);
    swMesh.visible = false;
    root.add(swMesh);
    bossShockwaves.push({
      active: false,
      x: 0,
      z: 0,
      radius: 1,
      maxRadius: 17,
      speed: 13.5,
      damage: 18,
      hitPlayerThisWave: false,
      mesh: swMesh,
    });
  }

  // =========================================================================
  // 11. CHRISTMAS STAR ("Nattal Tharuva") + AMBIENT SNOWFLAKES
  // =========================================================================
  const starGroup = new THREE.Group();
  const starInitialPos = new THREE.Vector3(0, groundHeightAt(0, -16) + 8.5, -16);
  starGroup.position.copy(starInitialPos);
  const starCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.05, 0)), goldMat);
  const starHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.45, 0.08, 8, 28)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72 })),
  );
  starGroup.add(starCore, starHalo);
  root.add(starGroup);

  const snowCount = qualityTier === 'smooth' ? 420 : qualityTier === 'high' ? 680 : 900;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 95;
    snowPositions[i * 3 + 1] = Math.random() * 24 + 1;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 95 - 5;
  }
  const snowGeo = trackGeo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowPointsMat = trackMat(
    new THREE.PointsMaterial({
      map: flakeTex,
      size: 0.42,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      color: 0xe0f2fe,
    }),
  );
  const snowPoints = new THREE.Points(snowGeo, snowPointsMat);
  root.add(snowPoints);

  // =========================================================================
  // 12. BOSS & COMBAT STATE MACHINE
  // =========================================================================
  let bossDifficulty: ForestBossDifficulty = 'arcade';
  let bossMaxHp = DIFFICULTY_MAX_HP[bossDifficulty];
  let bossHp = bossMaxHp;
  let bossPhase: ForestBossPhase = 'idle';
  let bossEngaged = false;
  let bossSoak = 0;
  let bossStaggerTimer = 0;
  let milkSoftenedTimer = 0;
  let bossHitFlashTimer = 0;
  let bossWobblePhase = 0;
  let bossAttackTimer = 1.6;
  let bossTelegraphType: 'none' | 'slam' | 'charge' | 'throw' = 'none';
  let bossTelegraphTimer = 0;
  let bossChargeDirX = 0;
  let bossChargeDirZ = 1;
  let bossLungeTimer = 0;
  let phase2Summoned = false;
  let starDescended = false;
  let starCollected = false;

  const bossPos = new THREE.Vector3().copy(bossArenaCenter);
  let bossYaw = 0;

  function spawnBossProjectile(
    originX: number,
    originY: number,
    originZ: number,
    dirX: number,
    dirZ: number,
    speed: number,
    damage: number,
    kind: 'candycane' | 'peppermint' | 'frostbolt',
  ) {
    const slot = bossProjectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.pos.set(originX, originY, originZ);
    slot.vel.set(dirX * speed, 1.4, dirZ * speed);
    slot.spin = 0;
    slot.life = 3.6;
    slot.damage = damage;
    slot.kind = kind;
    slot.mesh.position.copy(slot.pos);
    slot.mesh.visible = true;
  }

  function spawnShockwave(x: number, z: number, speed: number, damage: number) {
    const sw = bossShockwaves.find((w) => !w.active);
    if (!sw) return;
    sw.active = true;
    sw.x = x;
    sw.z = z;
    sw.radius = 1.8;
    sw.maxRadius = 17.5;
    sw.speed = speed;
    sw.damage = damage;
    sw.hitPlayerThisWave = false;
    sw.mesh.position.set(x, groundHeightAt(x, z) + 0.12, z);
    sw.mesh.scale.setScalar(sw.radius);
    sw.mesh.visible = true;
  }

  const update = (
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    _playerYaw: number,
    playerMoveMag: number,
    milkBottles: number,
    dashReady: boolean,
    isDashing: boolean,
    callbacks: ForestWorldCallbacks,
  ) => {
    // Animate snow
    const sAttr = snowGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < snowCount; i++) {
      let sy = sAttr.getY(i) - dt * (1.8 + (i % 5) * 0.35);
      if (sy < 0.2) sy = 23;
      sAttr.setY(i, sy);
    }
    sAttr.needsUpdate = true;

    // Campfire flicker
    fireFlameMesh.scale.set(
      1 + Math.sin(elapsed * 14) * 0.14,
      1 + Math.cos(elapsed * 19) * 0.2,
      1 + Math.sin(elapsed * 12) * 0.14,
    );

    // Hero stride, scarf & Milk Blaster fill gauge
    const stride = playerMoveMag > 0.08 ? Math.sin(elapsed * 13) * 0.45 : 0;
    hero.leftLeg.rotation.x = stride;
    hero.rightLeg.rotation.x = -stride;
    hero.scarfTail.rotation.x = 0.22 + playerMoveMag * 0.55 + Math.sin(elapsed * 9) * 0.14;
    const fillRatio = THREE.MathUtils.clamp(milkBottles / 20, 0.08, 1);
    hero.milkFillMesh.scale.y = fillRatio;
    hero.dashRingMesh.visible = dashReady || isDashing;
    (hero.dashRingMesh.material as THREE.MeshBasicMaterial).color.setHex(
      isDashing ? 0xfef08a : 0x38bdf8,
    );
    hero.dashRingMesh.scale.setScalar(isDashing ? 1.45 : 1.0);

    // Animate Milk Crates (and 10s respawn!)
    for (let i = 0; i < crates.length; i++) {
      const c = crates[i];
      if (c.collected) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.collected = false;
          c.group.visible = true;
        }
      } else {
        c.bottlesGroup.rotation.y += dt * 1.6;
        c.bottlesGroup.position.y = 0.78 + Math.sin(elapsed * 3.2 + i) * 0.1;
        c.ring.scale.setScalar(1 + Math.sin(elapsed * 4 + i) * 0.08);
      }
    }

    // Animate Green Candies (+10 HP)
    for (let i = 0; i < greenCandies.length; i++) {
      const gc = greenCandies[i];
      if (gc.collected) continue;
      gc.candyGroup.rotation.y += dt * 2.4;
      gc.candyGroup.position.y = 0.82 + Math.sin(elapsed * 3.8 + i) * 0.12;
      gc.ring.scale.setScalar(1 + Math.sin(elapsed * 4.5 + i) * 0.1);
    }

    // Animate Ricochet Crystals
    for (let i = 0; i < crystalClusters.length; i++) {
      const cl = crystalClusters[i];
      if (cl.flashTimer > 0) {
        cl.flashTimer = Math.max(0, cl.flashTimer - dt);
        cl.mat.emissiveIntensity = 2.4;
      } else {
        cl.mat.emissiveIntensity = 0.75 + Math.sin(elapsed * 2.5 + i) * 0.15;
      }
    }

    // Update Frost Spike Traps
    for (let i = 0; i < traps.length; i++) {
      const tr = traps[i];
      tr.phase += dt;
      if (tr.cooldown > 0) tr.cooldown = Math.max(0, tr.cooldown - dt);
      const cycle = tr.phase % 4.2;
      const telegraphActive = cycle > 2.4 && cycle <= 3.1;
      const snapActive = cycle > 3.1 && cycle <= 3.7;
      tr.warnRing.visible = telegraphActive;
      if (telegraphActive) {
        tr.warnRing.scale.setScalar(0.88 + Math.sin(elapsed * 18) * 0.12);
      }
      tr.spikesGroup.scale.y = THREE.MathUtils.lerp(tr.spikesGroup.scale.y, snapActive ? 1.1 : 0.12, Math.min(1, dt * 14));
      if (snapActive && tr.cooldown <= 0) {
        const dp = Math.hypot(playerPos.x - tr.x, playerPos.z - tr.z);
        if (dp < tr.radius && playerPos.y - tr.y < 1.15) {
          tr.cooldown = 1.4;
          const nx = dp > 0.01 ? (playerPos.x - tr.x) / dp : 0;
          const nz = dp > 0.01 ? (playerPos.z - tr.z) / dp : 1;
          callbacks.onPlayerDamaged?.(12, nx, nz, 'trap');
        }
      }
    }

    // Update Enemy Minions (Telegraphed Frost Bolts & Lunges)
    for (let i = 0; i < enemies.length; i++) {
      const en = enemies[i];
      if (!en.active || en.defeated) continue;

      if (en.flashTimer > 0) {
        en.flashTimer = Math.max(0, en.flashTimer - dt);
        en.bodyMat.emissive.setHex(0xffffff);
        en.bodyMat.emissiveIntensity = 1.6;
      } else {
        const baseHex = en.kind === 'wraith' ? 0x38bdf8 : en.kind === 'minion' ? 0xf59e0b : 0xf43f5e;
        en.bodyMat.emissive.setHex(baseHex);
        en.bodyMat.emissiveIntensity = 0.28;
      }

      // Knockback decay
      if (Math.abs(en.knockVelX) > 0.05 || Math.abs(en.knockVelZ) > 0.05) {
        en.pos.x += en.knockVelX * dt;
        en.pos.z += en.knockVelZ * dt;
        en.knockVelX *= Math.pow(0.06, dt);
        en.knockVelZ *= Math.pow(0.06, dt);
      }

      const dx = playerPos.x - en.pos.x;
      const dz = playerPos.z - en.pos.z;
      const dist = Math.hypot(dx, dz);
      const aggroRange = en.summonedOnly ? 32 : 16;

      if (en.telegraphTimer > 0) {
        en.telegraphTimer -= dt;
        en.telegraphRing.visible = true;
        en.telegraphRing.scale.setScalar(1 + Math.sin(elapsed * 22) * 0.16);
        if (en.telegraphTimer <= 0) {
          en.telegraphRing.visible = false;
          if (en.kind === 'wraith') {
            spawnBossProjectile(
              en.pos.x,
              en.pos.y + 1.25,
              en.pos.z,
              en.telegraphDirX,
              en.telegraphDirZ,
              15.5,
              10,
              'frostbolt',
            );
          } else {
            en.knockVelX = en.telegraphDirX * 14;
            en.knockVelZ = en.telegraphDirZ * 14;
          }
          en.attackCooldown = 2.4;
        }
      } else if (dist < aggroRange) {
        en.attackCooldown -= dt;
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 1;
        en.yaw = Math.atan2(dirX, dirZ);

        const desiredDist = en.kind === 'wraith' ? 7.5 : 1.7;
        if (dist > desiredDist) {
          en.pos.x += dirX * en.speed * dt;
          en.pos.z += dirZ * en.speed * dt;
        }

        if (en.attackCooldown <= 0 && dist < 13.5) {
          en.telegraphDirX = dirX;
          en.telegraphDirZ = dirZ;
          en.telegraphTimer = en.telegraphDuration;
        }
      } else {
        // Gentle patrol around home spot
        en.wobblePhase += dt * 1.4;
        const tx = en.homeX + Math.cos(en.wobblePhase) * 2.2;
        const tz = en.homeZ + Math.sin(en.wobblePhase) * 2.2;
        en.pos.x = THREE.MathUtils.lerp(en.pos.x, tx, Math.min(1, dt * 1.6));
        en.pos.z = THREE.MathUtils.lerp(en.pos.z, tz, Math.min(1, dt * 1.6));
      }

      // Clamp inside arena
      const rLen = Math.hypot(en.pos.x, en.pos.z + 4);
      if (rLen > arenaRadius - 2) {
        const s = (arenaRadius - 2) / rLen;
        en.pos.x *= s;
        en.pos.z = -4 + (en.pos.z + 4) * s;
      }
      en.pos.y = groundHeightAt(en.pos.x, en.pos.z);
      en.group.position.copy(en.pos);
      en.group.rotation.y = en.yaw;

      // Contact hit
      if (dist < 1.38 && en.flashTimer <= 0) {
        const kx = dist > 0.01 ? dx / dist : 0;
        const kz = dist > 0.01 ? dz / dist : 1;
        callbacks.onPlayerDamaged?.(11, kx, kz, 'enemy');
      }
    }

    // Update Giant Gingerbread Boy Boss
    if (bossPhase !== 'defeated') {
      const distBoss = Math.hypot(playerPos.x - bossPos.x, playerPos.z - bossPos.z);
      if (!bossEngaged && (playerPos.z < 10.5 || distBoss < 24)) {
        bossEngaged = true;
        if (bossPhase === 'idle') {
          bossPhase = 'phase1';
          callbacks.onBossPhaseChange?.('phase1');
        }
      }

      if (bossHitFlashTimer > 0) {
        bossHitFlashTimer = Math.max(0, bossHitFlashTimer - dt);
        bossBodyMat.emissive.setHex(0xffffff);
        bossBodyMat.emissiveIntensity = 1.25;
      } else if (bossPhase === 'phase3') {
        bossBodyMat.emissive.setHex(0x9333ea);
        bossBodyMat.emissiveIntensity = 0.42;
      } else if (bossPhase === 'phase2') {
        bossBodyMat.emissive.setHex(0xe11d48);
        bossBodyMat.emissiveIntensity = 0.28;
      } else {
        bossBodyMat.emissive.setHex(0x000000);
        bossBodyMat.emissiveIntensity = 0;
      }

      if (milkSoftenedTimer > 0) milkSoftenedTimer = Math.max(0, milkSoftenedTimer - dt);
      if (bossStaggerTimer > 0) {
        bossStaggerTimer = Math.max(0, bossStaggerTimer - dt);
        bossGroup.rotation.z = Math.sin(elapsed * 20) * 0.12;
        milkCoatPuddle.scale.setScalar(1.1);
        bossSlamTeleMesh.visible = false;
        bossChargeLaneMesh.visible = false;
      } else if (bossEngaged) {
        bossGroup.rotation.z = THREE.MathUtils.lerp(bossGroup.rotation.z, 0, Math.min(1, dt * 8));
        milkCoatPuddle.scale.setScalar(Math.max(0.01, (bossSoak / 100) * 0.9));

        const toPx = playerPos.x - bossPos.x;
        const toPz = playerPos.z - bossPos.z;
        const dP = Math.hypot(toPx, toPz);
        const dirX = dP > 0.01 ? toPx / dP : 0;
        const dirZ = dP > 0.01 ? toPz / dP : 1;

        if (bossLungeTimer > 0) {
          bossLungeTimer -= dt;
          bossPos.x += bossChargeDirX * 16.5 * dt;
          bossPos.z += bossChargeDirZ * 16.5 * dt;
          if (Math.hypot(playerPos.x - bossPos.x, playerPos.z - bossPos.z) < 2.8) {
            callbacks.onPlayerDamaged?.(20, bossChargeDirX, bossChargeDirZ, 'boss');
          }
        } else if (bossTelegraphTimer > 0) {
          bossTelegraphTimer -= dt;
          if (bossTelegraphType === 'slam') {
            bossSlamTeleMesh.visible = true;
            bossSlamTeleMesh.position.set(bossPos.x, groundHeightAt(bossPos.x, bossPos.z) + 0.1, bossPos.z);
            const pulse = 1.2 + Math.sin(elapsed * 20) * 0.25;
            bossSlamTeleMesh.scale.setScalar(pulse);
            bossArmL.rotation.z = 2.4;
            bossArmR.rotation.z = -2.4;
          } else if (bossTelegraphType === 'charge') {
            bossChargeLaneMesh.visible = true;
            bossChargeLaneMesh.position.set(
              bossPos.x + bossChargeDirX * 8,
              groundHeightAt(bossPos.x, bossPos.z) + 0.11,
              bossPos.z + bossChargeDirZ * 8,
            );
            bossChargeLaneMesh.rotation.y = Math.atan2(bossChargeDirX, bossChargeDirZ);
          }

          if (bossTelegraphTimer <= 0) {
            bossSlamTeleMesh.visible = false;
            bossChargeLaneMesh.visible = false;
            bossArmL.rotation.z = 0.45;
            bossArmR.rotation.z = -0.45;

            if (bossTelegraphType === 'slam') {
              const swSpeed = bossPhase === 'phase3' ? 16 : 13;
              spawnShockwave(bossPos.x, bossPos.z, swSpeed, bossPhase === 'phase3' ? 20 : 16);
              callbacks.onBossShockwave?.();
            } else if (bossTelegraphType === 'charge') {
              bossLungeTimer = 0.72;
              callbacks.onBossThrow?.('peppermint');
            } else if (bossTelegraphType === 'throw') {
              const count = bossPhase === 'phase3' ? 3 : bossPhase === 'phase2' ? 2 : 1;
              const baseAng = Math.atan2(dirX, dirZ);
              for (let c = 0; c < count; c++) {
                const offset = count === 1 ? 0 : (c - (count - 1) * 0.5) * 0.24;
                const ax = Math.sin(baseAng + offset);
                const az = Math.cos(baseAng + offset);
                spawnBossProjectile(bossPos.x, bossPos.y + 2.6, bossPos.z, ax, az, 19, 14, 'peppermint');
              }
              callbacks.onBossThrow?.('peppermint');
            }
            bossTelegraphType = 'none';
            bossAttackTimer = bossPhase === 'phase3' ? 1.45 : bossPhase === 'phase2' ? 1.85 : 2.35;
          }
        } else {
          // Move toward player slowly while fighting
          bossYaw = Math.atan2(dirX, dirZ);
          const slowMul = milkSoftenedTimer > 0 ? 0.55 : 1.0;
          const moveSpeed = (bossPhase === 'phase3' ? 4.3 : bossPhase === 'phase2' ? 3.6 : 2.7) * slowMul;
          if (dP > 5.5) {
            bossPos.x += dirX * moveSpeed * dt;
            bossPos.z += dirZ * moveSpeed * dt;
          }
          bossWobblePhase += dt * 4.5;
          bossLegL.rotation.x = Math.sin(bossWobblePhase) * 0.35;
          bossLegR.rotation.x = -Math.sin(bossWobblePhase) * 0.35;

          bossAttackTimer -= dt;
          if (bossAttackTimer <= 0) {
            const roll = Math.random();
            if (dP < 12 && roll < 0.38) {
              bossTelegraphType = 'slam';
              bossTelegraphTimer = 0.95;
              callbacks.onBossTelegraph?.(true);
            } else if ((bossPhase === 'phase2' || bossPhase === 'phase3') && roll < 0.7) {
              bossTelegraphType = 'charge';
              bossChargeDirX = dirX;
              bossChargeDirZ = dirZ;
              bossTelegraphTimer = 0.9;
              callbacks.onBossTelegraph?.(true);
            } else {
              bossTelegraphType = 'throw';
              bossTelegraphTimer = 0.5;
              callbacks.onBossTelegraph?.(false);
            }
          }
        }

        // Keep boss inside arena ring
        const br = Math.hypot(bossPos.x, bossPos.z + 16);
        if (br > 18) {
          bossPos.x *= 18 / br;
          bossPos.z = -16 + ((bossPos.z + 16) * 18) / br;
        }
        bossPos.y = groundHeightAt(bossPos.x, bossPos.z);
        bossGroup.position.copy(bossPos);
        bossGroup.rotation.y = bossYaw;

        if (Math.hypot(playerPos.x - bossPos.x, playerPos.z - bossPos.z) < 2.65) {
          callbacks.onPlayerDamaged?.(16, dirX, dirZ, 'boss');
        }
      }
    }

    // Update Boss Projectiles
    for (let i = 0; i < bossProjectiles.length; i++) {
      const bp = bossProjectiles[i];
      if (!bp.active) continue;
      bp.life -= dt;
      bp.vel.y -= 3.8 * dt;
      bp.pos.addScaledVector(bp.vel, dt);
      bp.spin += dt * 9;
      bp.mesh.position.copy(bp.pos);
      bp.mesh.rotation.y = bp.spin;
      const gy = groundHeightAt(bp.pos.x, bp.pos.z);
      if (bp.life <= 0 || bp.pos.y < gy + 0.1) {
        bp.active = false;
        bp.mesh.visible = false;
        continue;
      }
      if (Math.hypot(bp.pos.x - playerPos.x, bp.pos.z - playerPos.z) < 1.15 && Math.abs(bp.pos.y - (playerPos.y + 0.9)) < 1.4) {
        bp.active = false;
        bp.mesh.visible = false;
        const speedLen = Math.hypot(bp.vel.x, bp.vel.z) || 1;
        callbacks.onPlayerDamaged?.(bp.damage, bp.vel.x / speedLen, bp.vel.z / speedLen, 'boss');
      }
    }

    // Update Boss Shockwaves (Player can Dash through or Jump over!)
    for (let i = 0; i < bossShockwaves.length; i++) {
      const sw = bossShockwaves[i];
      if (!sw.active) continue;
      sw.radius += sw.speed * dt;
      sw.mesh.scale.setScalar(sw.radius);
      const swMat = sw.mesh.material as THREE.MeshBasicMaterial;
      swMat.opacity = Math.max(0, 0.9 * (1 - sw.radius / sw.maxRadius));

      if (!sw.hitPlayerThisWave) {
        const dp = Math.hypot(playerPos.x - sw.x, playerPos.z - sw.z);
        const playerAirborne = playerPos.y - groundHeightAt(playerPos.x, playerPos.z) > 0.72;
        if (Math.abs(dp - sw.radius) < 1.05 && !playerAirborne && !isDashing) {
          sw.hitPlayerThisWave = true;
          const kx = dp > 0.01 ? (playerPos.x - sw.x) / dp : 0;
          const kz = dp > 0.01 ? (playerPos.z - sw.z) / dp : 1;
          callbacks.onPlayerDamaged?.(sw.damage, kx, kz, 'boss');
        }
      }

      if (sw.radius >= sw.maxRadius) {
        sw.active = false;
        sw.mesh.visible = false;
      }
    }

    // Animate Christmas Star
    if (!starCollected) {
      starCore.rotation.y += dt * 1.8;
      starHalo.rotation.z += dt * 1.3;
      if (starDescended) {
        const targetY = starAltarPos.y + 1.9 + Math.sin(elapsed * 3.2) * 0.25;
        starGroup.position.x = THREE.MathUtils.lerp(starGroup.position.x, starAltarPos.x, Math.min(1, dt * 4));
        starGroup.position.z = THREE.MathUtils.lerp(starGroup.position.z, starAltarPos.z, Math.min(1, dt * 4));
        starGroup.position.y = THREE.MathUtils.lerp(starGroup.position.y, targetY, Math.min(1, dt * 4));
      } else {
        starGroup.position.set(
          bossPos.x,
          bossPos.y + 7.2 + Math.sin(elapsed * 2.2) * 0.35,
          bossPos.z,
        );
      }
    }
  };

  const damageBoss = (amount: number) => {
    if (bossPhase === 'defeated') {
      return {
        damaged: false,
        defeatedNow: false,
        enteredPhase2Now: false,
        enteredPhase3Now: false,
        staggeredNow: false,
        bossHp,
        bossMaxHp,
        phase: bossPhase,
      };
    }

    if (!bossEngaged) {
      bossEngaged = true;
      bossPhase = 'phase1';
    }

    const mult = bossStaggerTimer > 0 ? 1.35 : 1.0;
    const dmg = Math.max(1, Math.round(amount * mult));
    bossHp = Math.max(0, bossHp - dmg);
    bossHitFlashTimer = 0.14;
    milkSoftenedTimer = 4.0;

    let staggeredNow = false;
    if (bossStaggerTimer <= 0 && bossHp > 0) {
      bossSoak = Math.min(100, bossSoak + Math.round(amount * 1.7));
      if (bossSoak >= 100) {
        bossSoak = 0;
        bossStaggerTimer = 3.2;
        staggeredNow = true;
      }
    }

    let defeatedNow = false;
    let enteredPhase2Now = false;
    let enteredPhase3Now = false;
    const ratio = bossHp / Math.max(1, bossMaxHp);

    if (bossHp <= 0) {
      bossPhase = 'defeated';
      defeatedNow = true;
      starDescended = true;
      bossSlamTeleMesh.visible = false;
      bossChargeLaneMesh.visible = false;
      bossGroup.scale.set(1.15, 0.28, 1.15);
      bossGroup.position.y = groundHeightAt(bossPos.x, bossPos.z) - 0.1;
    } else if (ratio <= 0.3 && bossPhase !== 'phase3') {
      bossPhase = 'phase3';
      enteredPhase3Now = true;
    } else if (ratio <= 0.65 && bossPhase === 'phase1') {
      bossPhase = 'phase2';
      enteredPhase2Now = true;
      if (!phase2Summoned) {
        phase2Summoned = true;
        enemies.forEach((en) => {
          if (en.summonedOnly && !en.defeated) {
            en.active = true;
            en.group.visible = true;
          }
        });
      }
    }

    return {
      damaged: true,
      defeatedNow,
      enteredPhase2Now,
      enteredPhase3Now,
      staggeredNow,
      bossHp,
      bossMaxHp,
      phase: bossPhase,
    };
  };

  const damageEnemy = (index: number, amount: number, hitDirX: number, hitDirZ: number) => {
    const en = enemies[index];
    if (!en || !en.active || en.defeated) {
      return { damaged: false, killedNow: false, enemyName: '', dropCandyPos: null };
    }
    en.hp = Math.max(0, en.hp - amount);
    en.flashTimer = 0.16;
    en.knockVelX = hitDirX * 8.5;
    en.knockVelZ = hitDirZ * 8.5;
    en.hpBarFill.scale.x = Math.max(0.01, en.hp / en.maxHp);

    if (en.hp <= 0) {
      en.defeated = true;
      en.active = false;
      en.telegraphRing.visible = false;
      en.group.visible = false;
      const dropPos = en.pos.clone();
      spawnEnemyDropCandy(dropPos.x, dropPos.z);
      return {
        damaged: true,
        killedNow: true,
        enemyName: en.name,
        dropCandyPos: dropPos,
      };
    }
    return { damaged: true, killedNow: false, enemyName: en.name, dropCandyPos: null };
  };

  const setBossDifficulty = (diff: ForestBossDifficulty) => {
    const ratio = bossHp / Math.max(1, bossMaxHp);
    bossDifficulty = diff;
    bossMaxHp = DIFFICULTY_MAX_HP[diff];
    bossHp = bossPhase === 'defeated' ? 0 : Math.max(1, Math.round(bossMaxHp * ratio));
  };

  const setBossHpPct = (pct: number) => {
    const clamped = THREE.MathUtils.clamp(pct, 0, 100);
    bossHp = Math.round((clamped / 100) * bossMaxHp);
    if (clamped <= 0) {
      bossPhase = 'defeated';
      starDescended = true;
      bossSlamTeleMesh.visible = false;
      bossChargeLaneMesh.visible = false;
      bossGroup.scale.set(1.15, 0.28, 1.15);
    } else {
      bossEngaged = true;
      starDescended = false;
      starCollected = false;
      starGroup.visible = true;
      bossGroup.scale.set(1, 1, 1);
      bossPhase = clamped <= 30 ? 'phase3' : clamped <= 65 ? 'phase2' : 'phase1';
    }
  };

  const resetWorld = () => {
    bossMaxHp = DIFFICULTY_MAX_HP[bossDifficulty];
    bossHp = bossMaxHp;
    bossPhase = 'idle';
    bossEngaged = false;
    bossSoak = 0;
    bossStaggerTimer = 0;
    milkSoftenedTimer = 0;
    bossHitFlashTimer = 0;
    bossAttackTimer = 1.6;
    bossTelegraphType = 'none';
    bossTelegraphTimer = 0;
    bossLungeTimer = 0;
    phase2Summoned = false;
    starDescended = false;
    starCollected = false;
    bossPos.copy(bossArenaCenter);
    bossGroup.position.copy(bossPos);
    bossGroup.scale.set(1, 1, 1);
    bossGroup.rotation.set(0, 0, 0);
    bossSlamTeleMesh.visible = false;
    bossChargeLaneMesh.visible = false;
    starGroup.visible = true;
    starGroup.position.copy(starInitialPos);

    crates.forEach((c) => {
      c.collected = false;
      c.respawnTimer = 0;
      c.group.visible = true;
    });

    greenCandies.forEach((gc) => {
      if (gc.isEnemyDrop) {
        gc.collected = true;
        gc.group.visible = false;
      } else {
        gc.x = gc.baseX;
        gc.z = gc.baseZ;
        gc.y = groundHeightAt(gc.baseX, gc.baseZ);
        gc.collected = false;
        gc.group.position.set(gc.x, gc.y, gc.z);
        gc.group.visible = true;
      }
    });

    enemies.forEach((en) => {
      en.defeated = false;
      en.hp = en.maxHp;
      en.hpBarFill.scale.x = 1;
      en.pos.set(en.homeX, groundHeightAt(en.homeX, en.homeZ), en.homeZ);
      en.knockVelX = 0;
      en.knockVelZ = 0;
      en.telegraphTimer = 0;
      en.telegraphRing.visible = false;
      en.active = !en.summonedOnly;
      en.group.visible = en.active;
      en.group.position.copy(en.pos);
    });

    bossProjectiles.forEach((bp) => {
      bp.active = false;
      bp.mesh.visible = false;
    });
    bossShockwaves.forEach((sw) => {
      sw.active = false;
      sw.mesh.visible = false;
    });
  };

  return {
    arenaRadius,
    landmarks,
    colliders,
    crates,
    greenCandies,
    enemies,
    traps,
    crystalClusters,
    bossProjectiles,
    bossShockwaves,
    hero,
    bossArenaCenter,
    starAltarPos,
    campfirePos,
    bridgeCenter,
    bridgeHalfWidth,
    groundHeightAt,
    riverCenterZ,
    isOnBridge: (x, z) => Math.abs(x) <= bridgeHalfWidth && Math.abs(z - 12.5) <= 3.3,
    update,
    damageBoss,
    damageEnemy,
    spawnEnemyDropCandy,
    setHeroTransform: (x, y, z, yaw, recoil) => {
      hero.group.position.set(x, y, z);
      hero.group.rotation.y = yaw;
      hero.gunGroup.position.z = -0.22 + recoil * 0.14;
    },
    getMuzzleWorldPos: (out) => {
      hero.gunMuzzleRef.getWorldPosition(out);
    },
    getBossHp: () => bossHp,
    getBossMaxHp: () => bossMaxHp,
    getBossPhase: () => bossPhase,
    getBossDifficulty: () => bossDifficulty,
    setBossDifficulty,
    getBossSoakPct: () => Math.round(bossSoak),
    isBossStaggered: () => bossStaggerTimer > 0,
    getMilkSoftenedSec: () => milkSoftenedTimer,
    getBossTelegraphWarning: () => {
      if (bossTelegraphTimer <= 0) return null;
      if (bossTelegraphType === 'slam') return 'INCOMING SHOCKWAVE — DASH OR JUMP!';
      if (bossTelegraphType === 'charge') return 'SUGAR RUSH CHARGE — SIDESTEP!';
      if (bossTelegraphType === 'throw') return 'CANDY BARRAGE INCOMING!';
      return null;
    },
    isBossEngaged: () => bossEngaged,
    getBossRadius: () => 2.55,
    bossHitTargetWorldPos: (out) => out.set(bossPos.x, bossPos.y + 2.6, bossPos.z),
    enemyHitTargetWorldPos: (idx, out) => {
      const en = enemies[idx];
      if (!en) return out.set(0, 1, 0);
      return out.set(en.pos.x, en.pos.y + 1.05, en.pos.z);
    },
    isStarDescended: () => starDescended,
    isStarCollected: () => starCollected,
    starWorldPos: (out) => out.copy(starGroup.position),
    collectStar: () => {
      if (!starDescended || starCollected) return false;
      starCollected = true;
      starGroup.visible = false;
      return true;
    },
    setBossHpPct,
    resetWorld,
    dispose: () => {
      scene.remove(root);
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTexs.forEach((t) => t.dispose());
    },
  };
}
