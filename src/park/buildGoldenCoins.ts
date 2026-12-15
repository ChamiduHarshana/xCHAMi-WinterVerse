import * as THREE from 'three';
import type { ColliderCircle, ResolvedQualityTier } from './types';

export const LUCKY_CHEST_POS = new THREE.Vector3(8.6, 0, 10.2);

export interface GoldenCoinsController {
  setQualityTier: (tier: ResolvedQualityTier) => void;
  collectByIndex: (index: number) => THREE.Vector3 | null;
  checkProximity: (playerPos: THREE.Vector3) => THREE.Vector3 | null;
  triggerCoinShower: (centerPos?: THREE.Vector3) => void;
  isPlayerNearChest: (playerPos: THREE.Vector3) => boolean;
  setChestReady: (ready: boolean) => void;
  setChestEnabled: (enabled: boolean) => void;
  setCoinDropMultiplier: (multiplier: number) => void;
  triggerChestOpenVisual: () => THREE.Vector3;
  getChestWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    exploring: boolean,
    insideRoom: boolean,
    ridingInSky: boolean,
  ) => void;
  dispose: () => void;
}

interface CoinSlot {
  active: boolean;
  landed: boolean;
  age: number;
  maxAge: number;
  x: number;
  y: number;
  z: number;
  groundY: number;
  fallSpeed: number;
  driftPhase: number;
  spinSpeed: number;
  group: THREE.Group;
  coinMesh: THREE.Mesh;
  halo: THREE.Sprite;
}

const MAX_COIN_POOL = 14;

export function buildGoldenCoins(
  scene: THREE.Scene,
  snowflakeSprite: THREE.Texture,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
  groundHeightAt: (x: number, z: number) => number,
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex?: number) => void,
): GoldenCoinsController {
  const root = new THREE.Group();
  root.name = 'SkyFallingGoldenCoins';
  scene.add(root);

  // Shared geometries & materials (zero per-coin or per-frame allocation overhead)
  const coinBodyGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.07, 18);
  coinBodyGeo.rotateX(Math.PI / 2);
  const coinRimGeo = new THREE.TorusGeometry(0.32, 0.042, 8, 20);
  const starGeo = new THREE.OctahedronGeometry(0.12, 0);
  const hitGeo = new THREE.SphereGeometry(0.74, 8, 8);

  const coinFaceMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.9,
  });
  const coinRimMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.92,
  });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const haloMat = new THREE.SpriteMaterial({
    map: snowflakeSprite,
    color: 0xfde047,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const slots: CoinSlot[] = [];
  for (let i = 0; i < MAX_COIN_POOL; i++) {
    const group = new THREE.Group();
    group.visible = false;

    const coinMesh = new THREE.Group();
    const disc = new THREE.Mesh(coinBodyGeo, coinFaceMat);
    const rim = new THREE.Mesh(coinRimGeo, coinRimMat);
    const emblem = new THREE.Mesh(starGeo, coinRimMat);
    emblem.scale.set(1, 1, 0.45);
    coinMesh.add(disc, rim, emblem);

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData = {
      interactiveType: 'golden-coin',
      coinIndex: i,
    };
    interactiveObjects.push(hitMesh);

    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.45, 1.45, 1);

    group.add(coinMesh, halo, hitMesh);
    root.add(group);

    slots.push({
      active: false,
      landed: false,
      age: 0,
      maxAge: 38,
      x: 0,
      y: 18,
      z: 0,
      groundY: 0,
      fallSpeed: 2.3,
      driftPhase: i * 1.1,
      spinSpeed: 2.6,
      group,
      coinMesh: disc,
      halo,
    });
  }

  // =========================================================================
  // Festive 3D Lucky Coin Chest (Plaza Bonus Stash, zero extra PointLights)
  // =========================================================================
  const chestGroup = new THREE.Group();
  chestGroup.name = 'FestiveLuckyCoinChest';
  const chestGroundY = groundHeightAt(LUCKY_CHEST_POS.x, LUCKY_CHEST_POS.z);
  chestGroup.position.set(LUCKY_CHEST_POS.x, chestGroundY, LUCKY_CHEST_POS.z);
  chestGroup.rotation.y = -0.68;
  root.add(chestGroup);

  colliders.push({ x: LUCKY_CHEST_POS.x, z: LUCKY_CHEST_POS.z, radius: 1.05 });

  const chestSnowBaseGeo = new THREE.CylinderGeometry(0.95, 1.18, 0.24, 16);
  const chestWoodGeo = new THREE.BoxGeometry(1.12, 0.56, 0.74);
  const chestBandGeo = new THREE.BoxGeometry(0.11, 0.58, 0.78);
  const chestLidGeo = new THREE.CylinderGeometry(0.37, 0.37, 1.12, 12, 1, false, 0, Math.PI);
  chestLidGeo.rotateZ(Math.PI / 2);
  const chestLidBandGeo = new THREE.TorusGeometry(0.375, 0.042, 8, 16, Math.PI);
  chestLidBandGeo.rotateY(Math.PI / 2);
  const chestLatchGeo = new THREE.BoxGeometry(0.18, 0.22, 0.08);
  const chestPileCoinGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10);
  const chestCrownGeo = new THREE.OctahedronGeometry(0.24, 0);
  const chestHitGeo = new THREE.BoxGeometry(1.5, 1.4, 1.2);

  const chestSnowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.9,
    metalness: 0.04,
  });
  const chestWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b1d2f,
    roughness: 0.45,
    metalness: 0.18,
  });
  const chestGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.52,
    roughness: 0.24,
    metalness: 0.88,
  });
  const chestCrownMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.05,
    roughness: 0.16,
    metalness: 0.9,
  });
  const chestAuraMat = new THREE.SpriteMaterial({
    map: snowflakeSprite,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const snowPedestal = new THREE.Mesh(chestSnowBaseGeo, chestSnowMat);
  snowPedestal.position.y = 0.12;
  chestGroup.add(snowPedestal);

  const trunkBody = new THREE.Mesh(chestWoodGeo, chestWoodMat);
  trunkBody.position.y = 0.5;
  chestGroup.add(trunkBody);

  for (const bx of [-0.42, 0, 0.42]) {
    const band = new THREE.Mesh(chestBandGeo, chestGoldMat);
    band.position.set(bx, 0.5, 0);
    chestGroup.add(band);
  }

  // Overflowing coin treasure visible inside trunk when lid swings open
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(chestPileCoinGeo, coinFaceMat);
    c.position.set(
      ((i % 3) - 1) * 0.26 + Math.sin(i * 1.9) * 0.05,
      0.79 + (i % 2) * 0.035,
      (Math.floor(i / 3) - 1) * 0.16,
    );
    c.rotation.set(Math.sin(i) * 0.22, i * 0.7, Math.cos(i) * 0.2);
    chestGroup.add(c);
  }

  // Hinged Lid Pivot along back edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.78, -0.37);
  chestGroup.add(lidPivot);

  const lidMesh = new THREE.Mesh(chestLidGeo, chestWoodMat);
  lidMesh.position.set(0, 0, 0.37);
  lidPivot.add(lidMesh);

  for (const bx of [-0.42, 0, 0.42]) {
    const lidBand = new THREE.Mesh(chestLidBandGeo, chestGoldMat);
    lidBand.position.set(bx, 0, 0.37);
    lidPivot.add(lidBand);
  }

  const latch = new THREE.Mesh(chestLatchGeo, chestCrownMat);
  latch.position.set(0, -0.02, 0.75);
  lidPivot.add(latch);

  const chestCrown = new THREE.Mesh(chestCrownGeo, chestCrownMat);
  chestCrown.position.set(0, 1.56, 0);
  chestGroup.add(chestCrown);

  const chestAura = new THREE.Sprite(chestAuraMat);
  chestAura.position.set(0, 1.25, 0);
  chestAura.scale.set(2.4, 2.4, 1);
  chestGroup.add(chestAura);

  const chestHitbox = new THREE.Mesh(chestHitGeo, hitMat);
  chestHitbox.position.set(0, 0.72, 0);
  chestHitbox.userData = {
    interactiveType: 'lucky-coin-chest',
  };
  interactiveObjects.push(chestHitbox);
  chestGroup.add(chestHitbox);

  let maxActiveLimit = 8;
  let spawnTimer = 0.6;
  let showerBoostTimer = 0;
  let chestEnabled = true;
  let coinDropMultiplier = 1;
  let chestReady = true;
  let chestOpenTimer = 0;
  let lidProgress = 0;
  const _outPos = new THREE.Vector3();
  const _chestSparklePos = new THREE.Vector3();

  function isPointClearOfColliders(x: number, z: number): boolean {
    for (let c = 0; c < colliders.length; c++) {
      const col = colliders[c];
      const minR = col.radius + 1.05;
      const dx = x - col.x;
      const dz = z - col.z;
      if (dx * dx + dz * dz < minR * minR) {
        return false;
      }
    }
    return true;
  }

  function pickSpawnCoords(centerPos?: THREE.Vector3): { x: number; z: number } {
    for (let attempt = 0; attempt < 18; attempt++) {
      let x = 0;
      let z = 0;
      if (centerPos) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 2.4 + Math.random() * 6.8;
        x = THREE.MathUtils.clamp(centerPos.x + Math.cos(angle) * radius, -22, 22);
        z = THREE.MathUtils.clamp(centerPos.z + Math.sin(angle) * radius, -38, 22);
      } else if (Math.random() < 0.78) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 4.6 + Math.random() * 16.5;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
      } else {
        x = (Math.random() - 0.5) * 14.5;
        z = -28.5 - Math.random() * 10.0;
      }
      if (isPointClearOfColliders(x, z)) return { x, z };
    }
    return { x: (Math.random() - 0.5) * 8, z: 9 + Math.random() * 5 };
  }

  function spawnCoinInSlot(
    slot: CoinSlot,
    startHeightOverride?: number,
    centerPos?: THREE.Vector3,
    fallSpeedOverride?: number,
  ) {
    const { x, z } = pickSpawnCoords(centerPos);
    slot.active = true;
    slot.landed = false;
    slot.age = 0;
    slot.maxAge = 34 + Math.random() * 12;
    slot.x = x;
    slot.z = z;
    slot.groundY = groundHeightAt(x, z);
    slot.y = startHeightOverride ?? 16.5 + Math.random() * 5.5;
    slot.fallSpeed = fallSpeedOverride ?? 2.0 + Math.random() * 0.9;
    slot.driftPhase = Math.random() * Math.PI * 2;
    slot.spinSpeed = 2.2 + Math.random() * 1.1;
    slot.group.position.set(x, slot.y, z);
    slot.group.visible = true;
  }

  // Seed 3 initial coins at staggered sky heights so visitors spot them right away
  spawnCoinInSlot(slots[0], 3.8);
  spawnCoinInSlot(slots[1], 8.5);
  spawnCoinInSlot(slots[2], 14.0);

  function triggerCoinShower(centerPos?: THREE.Vector3) {
    showerBoostTimer = 9.0;
    let spawned = 0;
    const targetCount = 7;

    // Fill inactive slots first
    for (let i = 0; i < slots.length && spawned < targetCount; i++) {
      if (!slots[i].active) {
        const startH = 5.6 + spawned * 1.15;
        spawnCoinInSlot(slots[i], startH, centerPos, 2.9 + Math.random() * 0.85);
        _outPos.set(slots[i].x, startH, slots[i].z);
        spawnSparkleBurst(_outPos, 0xfef08a);
        spawned += 1;
      }
    }

    // Recycle oldest slots if pool was already close to full
    if (spawned < targetCount) {
      for (let i = 0; i < slots.length && spawned < targetCount; i++) {
        const startH = 5.6 + spawned * 1.15;
        spawnCoinInSlot(slots[i], startH, centerPos, 2.9 + Math.random() * 0.85);
        _outPos.set(slots[i].x, startH, slots[i].z);
        spawnSparkleBurst(_outPos, 0xfef08a);
        spawned += 1;
      }
    }
  }

  function isPlayerNearChest(playerPos: THREE.Vector3): boolean {
    if (!chestEnabled) return false;
    const dx = playerPos.x - LUCKY_CHEST_POS.x;
    const dz = playerPos.z - LUCKY_CHEST_POS.z;
    return dx * dx + dz * dz <= 3.15 * 3.15;
  }

  function setChestReady(ready: boolean) {
    chestReady = ready;
    chestCrown.visible = chestEnabled && ready;
    chestCrownMat.emissiveIntensity = ready ? 1.1 : 0.25;
  }

  function setChestEnabled(enabled: boolean) {
    chestEnabled = enabled;
    chestGroup.visible = enabled;
    chestHitbox.visible = enabled;
  }

  function setCoinDropMultiplier(multiplier: number) {
    coinDropMultiplier = Math.max(1, Math.min(5, Math.round(multiplier || 1)));
  }

  function triggerChestOpenVisual(): THREE.Vector3 {
    chestOpenTimer = 4.5;
    _chestSparklePos.set(LUCKY_CHEST_POS.x, chestGroundY + 1.05, LUCKY_CHEST_POS.z);
    spawnSparkleBurst(_chestSparklePos, 0xfbbf24);
    _chestSparklePos.set(LUCKY_CHEST_POS.x + 0.35, chestGroundY + 1.35, LUCKY_CHEST_POS.z - 0.25);
    spawnSparkleBurst(_chestSparklePos, 0x34d399);
    _chestSparklePos.set(LUCKY_CHEST_POS.x, chestGroundY + 1.0, LUCKY_CHEST_POS.z);
    return _chestSparklePos;
  }

  function getChestWorldPos(out: THREE.Vector3): THREE.Vector3 {
    return out.set(LUCKY_CHEST_POS.x, chestGroundY + 1.0, LUCKY_CHEST_POS.z);
  }

  function collectSlot(slot: CoinSlot): THREE.Vector3 | null {
    if (!slot.active) return null;
    slot.active = false;
    slot.group.visible = false;
    _outPos.set(slot.x, slot.group.position.y, slot.z);
    spawnSparkleBurst(_outPos, 0xfbbf24);
    return _outPos;
  }

  function collectByIndex(index: number): THREE.Vector3 | null {
    const slot = slots[index];
    if (!slot) return null;
    return collectSlot(slot);
  }

  function checkProximity(playerPos: THREE.Vector3): THREE.Vector3 | null {
    const pickupRadiusSq = 1.85 * 1.85;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (!s.active) continue;
      if (s.group.position.y > s.groundY + 2.55) continue;
      const dx = playerPos.x - s.x;
      const dz = playerPos.z - s.z;
      if (dx * dx + dz * dz <= pickupRadiusSq) {
        return collectSlot(s);
      }
    }
    return null;
  }

  function setQualityTier(tier: ResolvedQualityTier) {
    maxActiveLimit = tier === 'smooth' ? 5 : 8;
  }

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    exploring: boolean,
    insideRoom: boolean,
    ridingInSky: boolean,
  ) {
    const hideAll = insideRoom || ridingInSky;
    root.visible = !hideAll;
    if (hideAll) return;

    const dt = Math.min(delta, 0.05);
    if (showerBoostTimer > 0) {
      showerBoostTimer = Math.max(0, showerBoostTimer - dt);
    }

    // Animate Festive Lucky Coin Chest lid & aura halo
    if (chestOpenTimer > 0) {
      chestOpenTimer = Math.max(0, chestOpenTimer - dt);
    }
    const targetLid = chestOpenTimer > 0 ? 1 : 0;
    lidProgress = THREE.MathUtils.damp(lidProgress, targetLid, 6.5, dt);
    lidPivot.rotation.x = -lidProgress * (Math.PI * 0.56);

    chestCrown.visible = chestReady && chestOpenTimer <= 0;
    if (chestCrown.visible && !reducedMotion) {
      chestCrown.position.y = 1.54 + Math.sin(elapsed * 2.8) * 0.12;
      chestCrown.rotation.y = elapsed * 1.8;
    }
    const auraBase = chestReady ? 2.45 : 1.35;
    const auraPulse = reducedMotion ? auraBase : auraBase + Math.sin(elapsed * 3.2) * 0.25;
    chestAura.scale.set(auraPulse, auraPulse, 1);
    chestAuraMat.opacity = chestReady ? 0.65 : 0.22;

    const effectiveCap =
      showerBoostTimer > 0
        ? MAX_COIN_POOL
        : Math.min(MAX_COIN_POOL, maxActiveLimit + (coinDropMultiplier - 1) * 2);
    let activeCount = 0;
    for (let i = 0; i < slots.length; i++) {
      if (slots[i].active) activeCount += 1;
    }

    if (exploring && activeCount < effectiveCap) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const baseInterval = (4.2 + Math.random() * 2.8) / coinDropMultiplier;
        spawnTimer = showerBoostTimer > 0 ? 0.55 : Math.max(0.85, baseInterval);
        for (let i = 0; i < slots.length; i++) {
          if (!slots[i].active) {
            spawnCoinInSlot(slots[i]);
            break;
          }
        }
      }
    }

    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (!s.active) continue;

      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        s.group.visible = false;
        continue;
      }

      const hoverTargetY = s.groundY + 0.62;
      if (!s.landed) {
        s.y -= s.fallSpeed * dt;
        if (!reducedMotion) {
          s.x += Math.sin(elapsed * 1.8 + s.driftPhase) * 0.28 * dt;
          s.z += Math.cos(elapsed * 1.5 + s.driftPhase) * 0.24 * dt;
        }
        if (s.y <= hoverTargetY) {
          s.y = hoverTargetY;
          s.landed = true;
          _outPos.set(s.x, hoverTargetY + 0.12, s.z);
          spawnSparkleBurst(_outPos, 0xfef08a);
        }
      }

      const bob =
        s.landed && !reducedMotion ? Math.sin(elapsed * 3.1 + s.driftPhase) * 0.1 : 0;
      s.group.position.set(s.x, s.y + bob, s.z);

      if (!reducedMotion) {
        s.group.children[0].rotation.y += s.spinSpeed * dt;
        const pulse = 1.32 + Math.sin(elapsed * 4.2 + s.driftPhase) * 0.18;
        s.halo.scale.set(pulse, pulse, 1);
      }
    }
  }

  function dispose() {
    coinBodyGeo.dispose();
    coinRimGeo.dispose();
    starGeo.dispose();
    hitGeo.dispose();
    coinFaceMat.dispose();
    coinRimMat.dispose();
    hitMat.dispose();
    haloMat.dispose();
    chestSnowBaseGeo.dispose();
    chestWoodGeo.dispose();
    chestBandGeo.dispose();
    chestLidGeo.dispose();
    chestLidBandGeo.dispose();
    chestLatchGeo.dispose();
    chestPileCoinGeo.dispose();
    chestCrownGeo.dispose();
    chestHitGeo.dispose();
    chestSnowMat.dispose();
    chestWoodMat.dispose();
    chestGoldMat.dispose();
    chestCrownMat.dispose();
    chestAuraMat.dispose();
  }

  return {
    setQualityTier,
    collectByIndex,
    checkProximity,
    triggerCoinShower,
    isPlayerNearChest,
    setChestReady,
    setChestEnabled,
    setCoinDropMultiplier,
    triggerChestOpenVisual,
    getChestWorldPos,
    update,
    dispose,
  };
}

