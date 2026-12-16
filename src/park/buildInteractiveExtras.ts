import * as THREE from 'three';
import { drawRoundedRectPath, type ProceduralTextures } from './materials';
import type { ColliderCircle, ParkWish } from './types';

export const MYSTERY_GIFT_POS = { x: 2.45, z: 3.85 };
export const SNOWBALL_STATION_POS = { x: -14.5, z: -9.5 };
export const SNOWBALL_RACK_POS = { x: -17.8, z: -13.8 };
export const WISH_WALL_POS = { x: 4.85, z: -21.5 };

const SNOWMAN_TARGETS: ReadonlyArray<readonly [number, number]> = [
  [-11.3, -3.7],
  [8.2, -7.5],
  [-8.4, 8.1],
];

export interface VipInviteWish {
  sender: string;
  wish: string;
  accent?: string;
}

export interface InteractiveExtrasHandle {
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    playerPos?: THREE.Vector3,
    perkActive?: boolean,
    insideRoom?: boolean,
  ) => void;
  setMysteryOpenedToday: (opened: boolean) => void;
  openMysteryGiftVisual: () => void;
  isPlayerNearMysteryGift: (pos: THREE.Vector3) => boolean;
  isPlayerNearSnowballGame: (pos: THREE.Vector3) => boolean;
  isPlayerNearWishWall: (pos: THREE.Vector3) => boolean;
  throwSnowball: (origin: THREE.Vector3, direction: THREE.Vector3) => void;
  emitFootSparkle: (x: number, y: number, z: number, colorHex: number) => void;
  updateWishes: (wishes: ParkWish[]) => void;
  setVipInviteWish: (invite: VipInviteWish | null) => void;
  dispose: () => void;
}

export function buildInteractiveExtras(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
  maxAnisotropy: number,
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
  onSnowballTargetHit: (targetLabel: string, hitPos: THREE.Vector3) => void,
): InteractiveExtrasHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const root = new THREE.Group();
  scene.add(root);

  const warmHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfef08a,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const iceHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(warmHaloMat, iceHaloMat);

  // =========================================================================
  // 1. Festive Daily Mystery Gift Box under the Central Christmas Tree
  // =========================================================================
  const mysteryGroup = new THREE.Group();
  mysteryGroup.position.set(MYSTERY_GIFT_POS.x, 0.08, MYSTERY_GIFT_POS.z);

  const mBoxGeo = new THREE.BoxGeometry(0.86, 0.62, 0.86);
  const mLidGeo = new THREE.BoxGeometry(0.94, 0.16, 0.94);
  const mRibbonGeo = new THREE.BoxGeometry(0.9, 0.64, 0.14);
  const mRibbonCrossGeo = new THREE.BoxGeometry(0.14, 0.64, 0.9);
  const mBowGeo = new THREE.TorusGeometry(0.16, 0.045, 8, 16);
  const mRingGeo = new THREE.TorusGeometry(0.68, 0.035, 8, 28);
  mRingGeo.rotateX(Math.PI / 2);
  geometries.push(mBoxGeo, mLidGeo, mRibbonGeo, mRibbonCrossGeo, mBowGeo, mRingGeo);

  const mBodyMat = new THREE.MeshStandardMaterial({
    color: 0x5b21b6,
    emissive: 0x3b0764,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.42,
  });
  const mGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.9,
  });
  const mRingMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.82,
  });
  materials.push(mBodyMat, mGoldMat, mRingMat);

  const mBody = new THREE.Mesh(mBoxGeo, mBodyMat);
  mBody.position.y = 0.31;
  mBody.castShadow = true;
  const mRibA = new THREE.Mesh(mRibbonGeo, mGoldMat);
  mRibA.position.y = 0.31;
  const mRibB = new THREE.Mesh(mRibbonCrossGeo, mGoldMat);
  mRibB.position.y = 0.31;

  const mLidPivot = new THREE.Group();
  mLidPivot.position.set(0, 0.62, -0.45);
  const mLid = new THREE.Mesh(mLidGeo, mBodyMat);
  mLid.position.set(0, 0.06, 0.45);
  const mBowL = new THREE.Mesh(mBowGeo, mGoldMat);
  mBowL.position.set(-0.14, 0.2, 0.45);
  mBowL.rotation.y = 0.5;
  const mBowR = new THREE.Mesh(mBowGeo, mGoldMat);
  mBowR.position.set(0.14, 0.2, 0.45);
  mBowR.rotation.y = -0.5;
  mLidPivot.add(mLid, mBowL, mBowR);

  const mRing = new THREE.Mesh(mRingGeo, mRingMat);
  mRing.position.y = 0.06;
  const mHalo = new THREE.Sprite(warmHaloMat);
  mHalo.position.y = 0.65;
  mHalo.scale.set(2.2, 2.2, 1);

  mysteryGroup.add(mBody, mRibA, mRibB, mLidPivot, mRing, mHalo);
  mysteryGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData = { interactiveType: 'daily-mystery-gift' };
      interactiveObjects.push(child);
    }
  });
  root.add(mysteryGroup);
  colliders.push({ x: MYSTERY_GIFT_POS.x, z: MYSTERY_GIFT_POS.z, radius: 0.65 });

  let mysteryOpenedToday = false;
  let lidOpenTarget = 0;

  // Player Golden Aura Ring + Pooled Snow-Boot/Skate Sparkle Trail
  const auraRingGeo = new THREE.TorusGeometry(0.55, 0.032, 8, 28);
  auraRingGeo.rotateX(Math.PI / 2);
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  geometries.push(auraRingGeo);
  materials.push(auraRingMat);
  const playerAuraRing = new THREE.Mesh(auraRingGeo, auraRingMat);
  playerAuraRing.visible = false;
  root.add(playerAuraRing);

  const trailMax = 84;
  const trailPositions = new Float32Array(trailMax * 3);
  const trailColors = new Float32Array(trailMax * 3);
  const trailAges = new Float32Array(trailMax);
  const trailColorTmp = new THREE.Color();
  for (let i = 0; i < trailMax; i++) {
    trailAges[i] = 99;
    trailPositions[i * 3 + 1] = -20;
  }
  const footTrailGeo = new THREE.BufferGeometry();
  footTrailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  footTrailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  const footTrailMat = new THREE.PointsMaterial({
    size: 0.28,
    map: textures.snowflakeSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(footTrailGeo);
  materials.push(footTrailMat);
  const footTrailPoints = new THREE.Points(footTrailGeo, footTrailMat);
  footTrailPoints.frustumCulled = false;
  root.add(footTrailPoints);
  let footCursor = 0;

  function emitFootSparkle(x: number, y: number, z: number, colorHex: number) {
    const i = footCursor;
    footCursor = (footCursor + 1) % trailMax;
    trailAges[i] = 0;
    trailPositions[i * 3] = x + (Math.random() - 0.5) * 0.24;
    trailPositions[i * 3 + 1] = y + 0.08 + Math.random() * 0.08;
    trailPositions[i * 3 + 2] = z + (Math.random() - 0.5) * 0.24;
    trailColorTmp.setHex(colorHex);
    trailColors[i * 3] = trailColorTmp.r;
    trailColors[i * 3 + 1] = trailColorTmp.g;
    trailColors[i * 3 + 2] = trailColorTmp.b;
    (footTrailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (footTrailGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  // =========================================================================
  // 2. Interactive Snowball Toss Station & Festive Bell Targets
  // =========================================================================
  const stationGroup = new THREE.Group();
  stationGroup.position.set(SNOWBALL_STATION_POS.x, 0, SNOWBALL_STATION_POS.z);
  const rackDirAngle = Math.atan2(
    SNOWBALL_RACK_POS.x - SNOWBALL_STATION_POS.x,
    SNOWBALL_RACK_POS.z - SNOWBALL_STATION_POS.z,
  );
  stationGroup.rotation.y = rackDirAngle;

  const crateWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0x7c4a2d,
    roughness: 0.78,
  });
  const snowBallMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.16,
    roughness: 0.85,
  });
  const targetBellMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });
  const bullseyeRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.35,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.32,
  });
  const candyPostMat = new THREE.MeshStandardMaterial({
    map: textures.candyStripeAlbedo,
    roughness: 0.3,
  });
  materials.push(crateWoodMat, snowBallMat, targetBellMat, bullseyeRedMat, candyPostMat);

  const crateGeo = new THREE.BoxGeometry(1.15, 0.56, 0.8);
  const ballAmmoGeo = new THREE.SphereGeometry(0.14, 10, 10);
  const rackPostGeo = new THREE.CylinderGeometry(0.09, 0.11, 3.2, 8);
  const rackBarGeo = new THREE.CylinderGeometry(0.06, 0.06, 5.2, 8);
  rackBarGeo.rotateZ(Math.PI / 2);
  const targetDiscGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16);
  targetDiscGeo.rotateX(Math.PI / 2);
  const targetRingGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14);
  targetRingGeo.rotateX(Math.PI / 2);
  const flyBallGeo = new THREE.SphereGeometry(0.13, 10, 10);
  geometries.push(crateGeo, ballAmmoGeo, rackPostGeo, rackBarGeo, targetDiscGeo, targetRingGeo, flyBallGeo);

  const crateMesh = new THREE.Mesh(crateGeo, crateWoodMat);
  crateMesh.position.y = 0.28;
  crateMesh.castShadow = true;
  stationGroup.add(crateMesh);

  const pileOffsets: [number, number, number][] = [
    [-0.25, 0.65, -0.1],
    [0.05, 0.65, 0.1],
    [0.3, 0.65, -0.05],
    [-0.1, 0.65, 0.22],
    [0.18, 0.85, 0.02],
    [-0.08, 0.85, -0.02],
  ];
  pileOffsets.forEach(([ox, oy, oz]) => {
    const sb = new THREE.Mesh(ballAmmoGeo, snowBallMat);
    sb.position.set(ox, oy, oz);
    sb.userData = { interactiveType: 'snowball-station' };
    interactiveObjects.push(sb);
    stationGroup.add(sb);
  });
  crateMesh.userData = { interactiveType: 'snowball-station' };
  interactiveObjects.push(crateMesh);
  root.add(stationGroup);
  colliders.push({ x: SNOWBALL_STATION_POS.x, z: SNOWBALL_STATION_POS.z, radius: 0.72 });

  // Target Archway Rack facing player
  const rackGroup = new THREE.Group();
  rackGroup.position.set(SNOWBALL_RACK_POS.x, 0, SNOWBALL_RACK_POS.z);
  rackGroup.rotation.y = rackDirAngle;

  for (const rx of [-2.4, 2.4]) {
    const p = new THREE.Mesh(rackPostGeo, candyPostMat);
    p.position.set(rx, 1.6, 0);
    rackGroup.add(p);
    colliders.push({
      x: SNOWBALL_RACK_POS.x + Math.cos(rackDirAngle) * rx,
      z: SNOWBALL_RACK_POS.z - Math.sin(rackDirAngle) * rx,
      radius: 0.35,
    });
  }
  const crossBar = new THREE.Mesh(rackBarGeo, mGoldMat);
  crossBar.position.set(0, 3.05, 0);
  rackGroup.add(crossBar);

  interface SnowballTargetSlot {
    pivot: THREE.Group;
    hitMesh: THREE.Mesh;
    label: string;
    baseX: number;
    baseY: number;
    phase: number;
    hitSpin: number;
    worldPos: THREE.Vector3;
  }
  const targets: SnowballTargetSlot[] = [];
  const targetConfigs: { x: number; y: number; label: string; phase: number }[] = [
    { x: -1.4, y: 2.05, label: 'Left Holiday Bell', phase: 0.2 },
    { x: 0, y: 2.32, label: 'Golden Star Bell', phase: 1.4 },
    { x: 1.4, y: 2.05, label: 'Right Holiday Bell', phase: 2.6 },
  ];

  targetConfigs.forEach((cfg) => {
    const pivot = new THREE.Group();
    pivot.position.set(cfg.x, 3.05, 0);
    const tether = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 3.05 - cfg.y, 6),
      mGoldMat,
    );
    geometries.push(tether.geometry);
    tether.position.y = -(3.05 - cfg.y) * 0.5;

    const hitMesh = new THREE.Mesh(targetDiscGeo, bullseyeRedMat);
    hitMesh.position.y = -(3.05 - cfg.y);
    const innerRing = new THREE.Mesh(targetRingGeo, targetBellMat);
    hitMesh.add(innerRing);
    const tSprite = new THREE.Sprite(warmHaloMat);
    tSprite.scale.set(1.25, 1.25, 1);
    hitMesh.add(tSprite);

    hitMesh.userData = { interactiveType: 'snowball-station' };
    interactiveObjects.push(hitMesh);

    pivot.add(tether, hitMesh);
    rackGroup.add(pivot);
    targets.push({
      pivot,
      hitMesh,
      label: cfg.label,
      baseX: cfg.x,
      baseY: cfg.y,
      phase: cfg.phase,
      hitSpin: 0,
      worldPos: new THREE.Vector3(),
    });
  });
  root.add(rackGroup);

  // Pooled Flying Snowballs (Zero GC)
  interface FlyingSnowball {
    active: boolean;
    age: number;
    mesh: THREE.Mesh;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
  }
  const snowballPool: FlyingSnowball[] = [];
  for (let i = 0; i < 5; i++) {
    const mesh = new THREE.Mesh(flyBallGeo, snowBallMat);
    mesh.visible = false;
    root.add(mesh);
    snowballPool.push({
      active: false,
      age: 0,
      mesh,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    });
  }
  let nextSnowballIdx = 0;

  function throwSnowball(origin: THREE.Vector3, direction: THREE.Vector3) {
    const slot = snowballPool[nextSnowballIdx];
    nextSnowballIdx = (nextSnowballIdx + 1) % snowballPool.length;
    slot.active = true;
    slot.age = 0;
    slot.pos.copy(origin).addScaledVector(direction, 0.55);
    slot.pos.y -= 0.14;
    slot.vel.copy(direction).normalize().multiplyScalar(15.5);
    slot.vel.y += 2.35;
    slot.mesh.position.copy(slot.pos);
    slot.mesh.visible = true;
  }

  // =========================================================================
  // 3. Glowing 3D Frosted Glass Wish Wall along the Castle Path
  // =========================================================================
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 1024;
  wallCanvas.height = 576;
  const wallCtx = wallCanvas.getContext('2d');
  const wallTexture = new THREE.CanvasTexture(wallCanvas);
  wallTexture.colorSpace = THREE.SRGBColorSpace;
  wallTexture.anisotropy = maxAnisotropy;

  let cachedWishes: ParkWish[] = [];
  let vipInviteWish: VipInviteWish | null = null;

  function redrawWishWallTexture(wishes: ParkWish[]) {
    cachedWishes = wishes;
    if (!wallCtx) return;
    const w = wallCanvas.width;
    const h = wallCanvas.height;

    wallCtx.clearRect(0, 0, w, h);
    const bg = wallCtx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0b1838');
    bg.addColorStop(0.55, '#0f234c');
    bg.addColorStop(1, '#08122b');
    wallCtx.fillStyle = bg;
    wallCtx.fillRect(0, 0, w, h);

    // Subtle frosted specular diagonal bands
    wallCtx.fillStyle = 'rgba(125, 211, 252, 0.08)';
    wallCtx.beginPath();
    wallCtx.moveTo(0, 120);
    wallCtx.lineTo(w, 0);
    wallCtx.lineTo(w, 160);
    wallCtx.lineTo(0, 290);
    wallCtx.closePath();
    wallCtx.fill();

    // Header
    wallCtx.textAlign = 'center';
    wallCtx.fillStyle = '#fbbf24';
    wallCtx.font = 'bold 34px Georgia, serif';
    wallCtx.fillText('✦  Holiday Glass Wish Wall  ✦', w / 2, 54);
    wallCtx.fillStyle = '#bae6fd';
    wallCtx.font = '18px system-ui, sans-serif';
    wallCtx.fillText('Tap wall or open Wish Lanterns to engrave your winter wish', w / 2, 86);

    const hasVip = Boolean(vipInviteWish && (vipInviteWish.wish || vipInviteWish.sender));
    let listStartY = 116;

    if (hasVip && vipInviteWish) {
      const accentColor = vipInviteWish.accent || '#ffd166';
      const vipX = 52;
      const vipY = 108;
      const vipW = w - 104;
      const vipH = 112;

      const vipGrad = wallCtx.createLinearGradient(vipX, vipY, vipX + vipW, vipY + vipH);
      vipGrad.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
      vipGrad.addColorStop(1, 'rgba(30, 41, 59, 0.88)');
      wallCtx.fillStyle = vipGrad;
      wallCtx.strokeStyle = accentColor;
      wallCtx.lineWidth = 4;
      drawRoundedRectPath(wallCtx, vipX, vipY, vipW, vipH, 20);
      wallCtx.fill();
      wallCtx.stroke();

      wallCtx.textAlign = 'left';
      wallCtx.fillStyle = accentColor;
      wallCtx.font = 'bold 16px system-ui, sans-serif';
      wallCtx.fillText(
        `★ VIP INVITE WISH · FROM ${(vipInviteWish.sender || 'FRIEND').toUpperCase()}`,
        vipX + 22,
        vipY + 34,
      );

      wallCtx.fillStyle = '#ffffff';
      wallCtx.font = 'bold 23px Georgia, serif';
      const vipSnippet =
        vipInviteWish.wish.length > 62
          ? `${vipInviteWish.wish.slice(0, 60)}…`
          : vipInviteWish.wish || 'Wishing you magic & starlight in 2027!';
      wallCtx.fillText(`"${vipSnippet}"`, vipX + 22, vipY + 76);

      listStartY = 236;
    }

    const maxCards = hasVip ? 4 : 6;
    const visible = wishes.slice(0, maxCards);
    if (visible.length === 0 && !hasVip) {
      wallCtx.fillStyle = 'rgba(255,255,255,0.08)';
      wallCtx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      wallCtx.lineWidth = 2;
      drawRoundedRectPath(wallCtx, 140, 145, w - 280, 320, 24);
      wallCtx.fill();
      wallCtx.stroke();

      wallCtx.fillStyle = '#f8fafc';
      wallCtx.font = 'bold 28px Georgia, serif';
      wallCtx.fillText('Be the first to place a glowing holiday wish', w / 2, 285);
      wallCtx.fillStyle = '#fde68a';
      wallCtx.font = '20px system-ui, sans-serif';
      wallCtx.fillText('Your wish illuminates the path to the Winter Castle', w / 2, 330);
    } else if (visible.length > 0) {
      const cols = 2;
      const cardW = 445;
      const cardH = hasVip ? 122 : 128;
      const gapX = 28;
      const gapY = 18;
      const startX = (w - (cols * cardW + gapX)) / 2;

      visible.forEach((wish, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = startX + col * (cardW + gapX);
        const cy = listStartY + row * (cardH + gapY);

        wallCtx.fillStyle = 'rgba(15, 23, 42, 0.65)';
        wallCtx.strokeStyle = idx % 2 === 0 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(125, 211, 252, 0.55)';
        wallCtx.lineWidth = 2;
        drawRoundedRectPath(wallCtx, cx, cy, cardW, cardH, 16);
        wallCtx.fill();
        wallCtx.stroke();

        const authorLabel = wish.author?.trim() ? `— ${wish.author.trim()}` : '— Park Visitor';
        wallCtx.textAlign = 'left';
        wallCtx.fillStyle = '#f8fafc';
        wallCtx.font = '20px Georgia, serif';
        const snippet = wish.text.length > 44 ? `${wish.text.slice(0, 42)}…` : wish.text;
        wallCtx.fillText(`"${snippet}"`, cx + 20, cy + 52);

        wallCtx.fillStyle = idx % 2 === 0 ? '#fde68a' : '#7dd3fc';
        wallCtx.font = 'bold 16px system-ui, sans-serif';
        wallCtx.fillText(authorLabel, cx + 20, cy + 94);
      });
    } else if (hasVip) {
      wallCtx.textAlign = 'center';
      wallCtx.fillStyle = '#cbd5e1';
      wallCtx.font = '20px system-ui, sans-serif';
      wallCtx.fillText('Release a Sky Lantern to add your own wish below this VIP card!', w / 2, 340);
    }
    wallTexture.needsUpdate = true;
  }

  function setVipInviteWish(invite: VipInviteWish | null) {
    vipInviteWish = invite;
    redrawWishWallTexture(cachedWishes);
  }

  redrawWishWallTexture([]);

  const wishWallGroup = new THREE.Group();
  wishWallGroup.position.set(WISH_WALL_POS.x, 0, WISH_WALL_POS.z);
  wishWallGroup.rotation.y = -Math.PI * 0.42;

  const wallFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.78,
  });
  const wallBoardMat = new THREE.MeshStandardMaterial({
    map: wallTexture,
    emissive: 0x1e3a8a,
    emissiveMap: wallTexture,
    emissiveIntensity: 0.52,
    roughness: 0.16,
    metalness: 0.12,
  });
  const wallFrostMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.18,
    metalness: 0.25,
    transparent: true,
    opacity: 0.22,
  });
  materials.push(wallFrameMat, wallBoardMat, wallFrostMat);

  const wallPlinthGeo = new THREE.BoxGeometry(4.5, 0.34, 0.62);
  const wallPillarGeo = new THREE.CylinderGeometry(0.11, 0.13, 3.05, 10);
  const wallPanelGeo = new THREE.BoxGeometry(4.05, 2.3, 0.14);
  const wallTopBeamGeo = new THREE.BoxGeometry(4.45, 0.18, 0.3);
  const wallBulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  geometries.push(wallPlinthGeo, wallPillarGeo, wallPanelGeo, wallTopBeamGeo, wallBulbGeo);

  const wPlinth = new THREE.Mesh(wallPlinthGeo, wallFrameMat);
  wPlinth.position.y = 0.17;
  const wPanel = new THREE.Mesh(wallPanelGeo, wallBoardMat);
  wPanel.position.y = 1.62;
  const wFrost = new THREE.Mesh(wallPanelGeo, wallFrostMat);
  wFrost.position.y = 1.62;
  wFrost.scale.set(1.015, 1.015, 1.08);
  const wTopBeam = new THREE.Mesh(wallTopBeamGeo, mGoldMat);
  wTopBeam.position.y = 2.86;

  for (const px of [-2.08, 2.08]) {
    const pillar = new THREE.Mesh(wallPillarGeo, wallFrameMat);
    pillar.position.set(px, 1.525, 0);
    wishWallGroup.add(pillar);
  }
  for (let i = -4; i <= 4; i++) {
    const bulb = new THREE.Mesh(wallBulbGeo, mRingMat);
    bulb.position.set(i * 0.48, 2.98, 0.1);
    wishWallGroup.add(bulb);
  }
  const wHalo = new THREE.Sprite(iceHaloMat);
  wHalo.position.set(0, 1.8, 0.35);
  wHalo.scale.set(4.5, 3.0, 1);

  wishWallGroup.add(wPlinth, wPanel, wFrost, wTopBeam, wHalo);
  wishWallGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData = { interactiveType: 'wish-wall' };
      interactiveObjects.push(child);
    }
  });
  root.add(wishWallGroup);
  colliders.push({ x: WISH_WALL_POS.x, z: WISH_WALL_POS.z, radius: 1.15 });

  // =========================================================================
  // Helpers & Update Loop (Zero GC)
  // =========================================================================
  function setMysteryOpenedToday(opened: boolean) {
    mysteryOpenedToday = opened;
    lidOpenTarget = opened ? -1.18 : 0;
  }

  function openMysteryGiftVisual() {
    mysteryOpenedToday = true;
    lidOpenTarget = -1.18;
    const burstOrigin = new THREE.Vector3(MYSTERY_GIFT_POS.x, 0.72, MYSTERY_GIFT_POS.z);
    spawnSparkleBurst(burstOrigin, 0xfbbf24);
  }

  function isPlayerNearMysteryGift(pos: THREE.Vector3): boolean {
    return Math.hypot(pos.x - MYSTERY_GIFT_POS.x, pos.z - MYSTERY_GIFT_POS.z) <= 3.1;
  }

  function isPlayerNearSnowballGame(pos: THREE.Vector3): boolean {
    return (
      Math.hypot(pos.x - SNOWBALL_STATION_POS.x, pos.z - SNOWBALL_STATION_POS.z) <= 4.4 ||
      Math.hypot(pos.x - SNOWBALL_RACK_POS.x, pos.z - SNOWBALL_RACK_POS.z) <= 5.2
    );
  }

  function isPlayerNearWishWall(pos: THREE.Vector3): boolean {
    return Math.hypot(pos.x - WISH_WALL_POS.x, pos.z - WISH_WALL_POS.z) <= 4.3;
  }

  let footSparkleDistAccum = 0;
  let lastFootX = 0;
  let lastFootZ = 14.5;

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    playerPos?: THREE.Vector3,
    perkActive = false,
    insideRoom = false,
  ) {
    root.visible = !insideRoom;
    if (insideRoom) return;

    const dt = Math.min(delta, 0.05);

    // 1. Mystery gift idle bob / lid spring
    mLidPivot.rotation.x = THREE.MathUtils.damp(mLidPivot.rotation.x, lidOpenTarget, 6.5, dt);
    if (!reducedMotion) {
      mRing.rotation.z = elapsed * 1.1;
      mysteryGroup.position.y = mysteryOpenedToday ? 0.08 : 0.08 + Math.sin(elapsed * 2.4) * 0.045;
      mHalo.scale.setScalar(mysteryOpenedToday ? 1.55 : 2.15 + Math.sin(elapsed * 3.0) * 0.25);
    }

    // 2. Active perk Golden Aura + Snow-boot Sparkle Trail
    if (perkActive && playerPos) {
      playerAuraRing.visible = true;
      playerAuraRing.position.set(playerPos.x, Math.max(0.08, playerPos.y - 1.48), playerPos.z);
      if (!reducedMotion) {
        playerAuraRing.rotation.z = elapsed * 1.6;
      }
      const stepD = Math.hypot(playerPos.x - lastFootX, playerPos.z - lastFootZ);
      lastFootX = playerPos.x;
      lastFootZ = playerPos.z;
      footSparkleDistAccum += stepD;
      if (footSparkleDistAccum >= 0.22) {
        footSparkleDistAccum = 0;
        emitFootSparkle(playerPos.x, 0.05, playerPos.z, 0xfbbf24);
      }
    } else {
      playerAuraRing.visible = false;
      if (playerPos) {
        lastFootX = playerPos.x;
        lastFootZ = playerPos.z;
      }
    }

    // 3. Age out pooled foot trail points cleanly
    let anyTrailMoved = false;
    for (let i = 0; i < trailMax; i++) {
      if (trailAges[i] < 1.2) {
        trailAges[i] += dt;
        trailPositions[i * 3 + 1] += dt * 0.26;
        if (trailAges[i] >= 1.2) {
          trailPositions[i * 3 + 1] = -20;
        }
        anyTrailMoved = true;
      }
    }
    if (anyTrailMoved) {
      (footTrailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // 4. Target swing + flying snowballs collision
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      if (!reducedMotion) {
        tgt.pivot.rotation.z = Math.sin(elapsed * 1.45 + tgt.phase) * 0.14;
      }
      if (tgt.hitSpin > 0) {
        tgt.hitSpin = Math.max(0, tgt.hitSpin - dt);
        tgt.hitMesh.rotation.x += dt * 13 * tgt.hitSpin;
      } else {
        tgt.hitMesh.rotation.x = THREE.MathUtils.damp(tgt.hitMesh.rotation.x, 0, 6, dt);
      }
      tgt.hitMesh.getWorldPosition(tgt.worldPos);
    }

    for (let i = 0; i < snowballPool.length; i++) {
      const sb = snowballPool[i];
      if (!sb.active) continue;
      sb.age += dt;
      sb.vel.y -= 9.8 * dt;
      sb.pos.addScaledVector(sb.vel, dt);
      sb.mesh.position.copy(sb.pos);

      // Check hanging bells for dual ice-blue + golden shimmer bursts
      let hit = false;
      for (let t = 0; t < targets.length; t++) {
        const tgt = targets[t];
        if (sb.pos.distanceToSquared(tgt.worldPos) <= 0.42) {
          tgt.hitSpin = 1.65;
          spawnSparkleBurst(tgt.worldPos, 0xffd166);
          spawnSparkleBurst(sb.pos, 0x67e8f9);
          onSnowballTargetHit(tgt.label, tgt.worldPos);
          hit = true;
          break;
        }
      }
      // Check snowmen for crisp ice-blue sparkle puff
      if (!hit) {
        for (let s = 0; s < SNOWMAN_TARGETS.length; s++) {
          const [sx, sz] = SNOWMAN_TARGETS[s];
          const dx = sb.pos.x - sx;
          const dz = sb.pos.z - sz;
          if (dx * dx + dz * dz <= 0.56 && sb.pos.y >= 0.25 && sb.pos.y <= 1.85) {
            spawnSparkleBurst(sb.pos, 0x7dd3fc);
            spawnSparkleBurst(sb.pos, 0xffd166);
            onSnowballTargetHit('Park Snowman', sb.pos);
            hit = true;
            break;
          }
        }
      }

      if (hit || sb.pos.y <= 0.08 || sb.age > 3.2) {
        if (!hit && sb.pos.y <= 0.08) {
          spawnSparkleBurst(sb.pos, 0xe0f2fe);
        }
        sb.active = false;
        sb.mesh.visible = false;
      }
    }
  }

  function dispose() {
    wallTexture.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    update,
    setMysteryOpenedToday,
    openMysteryGiftVisual,
    isPlayerNearMysteryGift,
    isPlayerNearSnowballGame,
    isPlayerNearWishWall,
    throwSnowball,
    emitFootSparkle,
    updateWishes: redrawWishWallTexture,
    setVipInviteWish,
    dispose,
  };
}
