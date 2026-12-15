import * as THREE from 'three';
import type { ProceduralTextures } from './materials';

export const SLEIGH_DROP_GOAL = 3;

export interface SleighDropHitResult {
  targetLabel: string;
  hitPos: THREE.Vector3;
  hits: number;
  goal: number;
  newlyMastered: boolean;
}

export interface SleighDropChallengeHandle {
  setActive: (active: boolean) => void;
  resetRun: () => void;
  dropPackage: (origin: THREE.Vector3, forwardDir: THREE.Vector3) => boolean;
  getState: () => { active: boolean; hits: number; goal: number };
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    insideRoom: boolean,
  ) => SleighDropHitResult | null;
  dispose: () => void;
}

interface DropCabinTarget {
  label: string;
  x: number;
  z: number;
  chimneyX: number;
  chimneyY: number;
  chimneyZ: number;
  hit: boolean;
  beaconRing: THREE.Mesh;
  beaconBeam: THREE.Mesh;
  beaconHalo: THREE.Sprite;
}

interface DropPackageSlot {
  active: boolean;
  group: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
}

const CABIN_LAYOUT: { label: string; x: number; z: number; rotY: number }[] = [
  { label: 'North Pine Cabin', x: -16.5, z: -22.5, rotY: 0.45 },
  { label: 'West Frost Cottage', x: -20.5, z: -4.5, rotY: 1.15 },
  { label: 'East Cedar Lodge', x: 18.8, z: -17.5, rotY: -0.55 },
  { label: 'South Cocoa Chalet', x: 16.5, z: 9.2, rotY: -1.1 },
  { label: 'Castle Ridge Cabin', x: 11.4, z: -33.5, rotY: -0.35 },
];

export function buildSleighDropChallenge(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
): SleighDropChallengeHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0x7c4a2b,
    roughness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x881337,
    roughness: 0.65,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe2eefc,
    roughness: 0.85,
  });
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 });

  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const hitBeaconMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const haloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfde047,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  materials.push(
    woodMat,
    roofMat,
    snowMat,
    windowMat,
    brickMat,
    beaconMat,
    beamMat,
    hitBeaconMat,
    haloMat,
  );

  const cabinBodyGeo = new THREE.BoxGeometry(2.3, 1.55, 2.0);
  const cabinRoofGeo = new THREE.ConeGeometry(1.9, 1.15, 4);
  cabinRoofGeo.rotateY(Math.PI / 4);
  const chimneyGeo = new THREE.BoxGeometry(0.42, 0.9, 0.42);
  const winGeo = new THREE.PlaneGeometry(0.48, 0.48);
  const beaconRingGeo = new THREE.TorusGeometry(1.45, 0.08, 8, 28);
  beaconRingGeo.rotateX(Math.PI / 2);
  const beamGeo = new THREE.CylinderGeometry(0.65, 1.3, 18.0, 12, 1, true);
  geometries.push(cabinBodyGeo, cabinRoofGeo, chimneyGeo, winGeo, beaconRingGeo, beamGeo);

  const targets: DropCabinTarget[] = [];

  for (const spec of CABIN_LAYOUT) {
    const cabin = new THREE.Group();
    cabin.position.set(spec.x, 0, spec.z);
    cabin.rotation.y = spec.rotY;

    const body = new THREE.Mesh(cabinBodyGeo, woodMat);
    body.position.y = 0.775;
    body.castShadow = true;
    body.receiveShadow = true;

    const roof = new THREE.Mesh(cabinRoofGeo, roofMat);
    roof.position.y = 2.05;
    roof.castShadow = true;

    const snowRoof = new THREE.Mesh(cabinRoofGeo, snowMat);
    snowRoof.position.y = 2.13;
    snowRoof.scale.set(0.92, 0.88, 0.92);

    const chimney = new THREE.Mesh(chimneyGeo, brickMat);
    chimney.position.set(0.52, 2.35, -0.35);

    const winFront = new THREE.Mesh(winGeo, windowMat);
    winFront.position.set(0, 0.85, 1.01);
    const winSide = new THREE.Mesh(winGeo, windowMat);
    winSide.position.set(1.16, 0.85, 0);
    winSide.rotation.y = Math.PI / 2;

    const ring = new THREE.Mesh(beaconRingGeo, beaconMat);
    ring.position.set(0.52, 3.05, -0.35);
    ring.visible = false;

    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(0.52, 11.8, -0.35);
    beam.visible = false;

    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.52, 3.15, -0.35);
    halo.scale.set(2.8, 2.8, 1);
    halo.visible = false;

    cabin.add(body, roof, snowRoof, chimney, winFront, winSide, ring, beam, halo);
    rootGroup.add(cabin);

    // Compute world chimney position once
    cabin.updateMatrixWorld(true);
    const worldChimney = new THREE.Vector3(0.52, 2.85, -0.35).applyMatrix4(cabin.matrixWorld);
    targets.push({
      label: spec.label,
      x: spec.x,
      z: spec.z,
      chimneyX: worldChimney.x,
      chimneyY: worldChimney.y,
      chimneyZ: worldChimney.z,
      hit: false,
      beaconRing: ring,
      beaconBeam: beam,
      beaconHalo: halo,
    });
  }

  // Pooled Parachute Gift Packages (4 reusable slots, zero runtime allocations)
  const pkgBoxGeo = new THREE.BoxGeometry(0.75, 0.68, 0.75);
  const pkgRibbonGeo = new THREE.BoxGeometry(0.8, 0.72, 0.16);
  const chuteGeo = new THREE.SphereGeometry(0.85, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const cordGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.1, 4);
  const pkgBoxMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const pkgGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.45,
    metalness: 0.8,
    roughness: 0.25,
  });
  const chuteMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.5,
  });
  geometries.push(pkgBoxGeo, pkgRibbonGeo, chuteGeo, cordGeo);
  materials.push(pkgBoxMat, pkgGoldMat, chuteMat);

  const packagePool: DropPackageSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const pkg = new THREE.Group();
    pkg.visible = false;
    const box = new THREE.Mesh(pkgBoxGeo, pkgBoxMat);
    const ribA = new THREE.Mesh(pkgRibbonGeo, pkgGoldMat);
    const ribB = new THREE.Mesh(pkgRibbonGeo, pkgGoldMat);
    ribB.rotation.y = Math.PI / 2;
    const chute = new THREE.Mesh(chuteGeo, chuteMat);
    chute.position.y = 1.28;
    const glow = new THREE.Sprite(haloMat);
    glow.scale.set(2.4, 2.4, 1);
    pkg.add(box, ribA, ribB, chute, glow);
    for (const [cx, cz] of [
      [-0.32, -0.32],
      [0.32, -0.32],
      [-0.32, 0.32],
      [0.32, 0.32],
    ]) {
      const cord = new THREE.Mesh(cordGeo, pkgGoldMat);
      cord.position.set(cx * 0.7, 0.78, cz * 0.7);
      cord.rotation.z = -cx * 0.42;
      cord.rotation.x = cz * 0.42;
      pkg.add(cord);
    }
    rootGroup.add(pkg);
    packagePool.push({
      active: false,
      group: pkg,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      age: 0,
    });
  }

  let challengeActive = false;
  let hits = 0;
  let nextSlotIdx = 0;
  const _hitPos = new THREE.Vector3();

  function refreshBeacons() {
    for (const t of targets) {
      t.beaconRing.visible = challengeActive;
      t.beaconBeam.visible = challengeActive && !t.hit;
      t.beaconHalo.visible = challengeActive;
      t.beaconRing.material = t.hit ? hitBeaconMat : beaconMat;
    }
  }

  function setActive(active: boolean) {
    challengeActive = active;
    refreshBeacons();
  }

  function resetRun() {
    hits = 0;
    for (const t of targets) {
      t.hit = false;
    }
    for (const slot of packagePool) {
      slot.active = false;
      slot.group.visible = false;
    }
    refreshBeacons();
  }

  function dropPackage(origin: THREE.Vector3, forwardDir: THREE.Vector3): boolean {
    if (!challengeActive) return false;
    const slot = packagePool[nextSlotIdx];
    nextSlotIdx = (nextSlotIdx + 1) % packagePool.length;
    slot.active = true;
    slot.age = 0;
    slot.pos.copy(origin);
    slot.pos.y -= 0.45;
    let vx = forwardDir.x * 5.2;
    let vz = forwardDir.z * 5.2;

    // Gentle magnetic assist toward nearest unhit cabin chimney within 14m so timing drops from the moving sleigh feels rewarding
    let bestDist = 14.0;
    let bestTarget: DropCabinTarget | null = null;
    for (let i = 0; i < targets.length; i++) {
      const tgt = targets[i];
      if (tgt.hit) continue;
      const d = Math.hypot(tgt.chimneyX - origin.x, tgt.chimneyZ - origin.z);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = tgt;
      }
    }
    if (bestTarget) {
      const flightSec = Math.max(1.2, (origin.y - bestTarget.chimneyY) / 6.2);
      const aimVx = (bestTarget.chimneyX - origin.x) / flightSec;
      const aimVz = (bestTarget.chimneyZ - origin.z) / flightSec;
      vx = THREE.MathUtils.lerp(vx, aimVx, 0.72);
      vz = THREE.MathUtils.lerp(vz, aimVz, 0.72);
    }

    slot.vel.set(vx, -3.6, vz);
    slot.group.position.copy(slot.pos);
    slot.group.rotation.set(0, 0, 0);
    slot.group.visible = true;
    return true;
  }

  function getState() {
    return { active: challengeActive, hits, goal: SLEIGH_DROP_GOAL };
  }

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    insideRoom: boolean,
  ): SleighDropHitResult | null {
    rootGroup.visible = !insideRoom;
    if (insideRoom) return null;

    const dt = Math.min(delta, 0.05);
    let hitResult: SleighDropHitResult | null = null;

    if (challengeActive && !reducedMotion) {
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        t.beaconRing.rotation.z = elapsed * 1.4 + i;
        const sc = 1 + Math.sin(elapsed * 3.6 + i) * 0.1;
        t.beaconRing.scale.setScalar(sc);
      }
    }

    for (let i = 0; i < packagePool.length; i++) {
      const slot = packagePool[i];
      if (!slot.active) continue;
      slot.age += dt;
      slot.vel.x *= Math.exp(-0.75 * dt);
      slot.vel.z *= Math.exp(-0.75 * dt);
      slot.vel.y = Math.max(-7.8, slot.vel.y - 4.2 * dt);

      slot.pos.x += slot.vel.x * dt;
      slot.pos.y += slot.vel.y * dt;
      slot.pos.z += slot.vel.z * dt;
      slot.group.position.copy(slot.pos);
      if (!reducedMotion) {
        slot.group.rotation.z = Math.sin(elapsed * 4.5 + i) * 0.14;
        slot.group.rotation.y += dt * 1.2;
      }

      // Check delivery hit against unhit cabin targets
      for (let tIdx = 0; tIdx < targets.length; tIdx++) {
        const tgt = targets[tIdx];
        if (tgt.hit) continue;
        const dx = slot.pos.x - tgt.chimneyX;
        const dz = slot.pos.z - tgt.chimneyZ;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist <= 5.2 && slot.pos.y <= tgt.chimneyY + 2.1 && slot.pos.y >= 0.4) {
          tgt.hit = true;
          hits += 1;
          slot.active = false;
          slot.group.visible = false;
          _hitPos.set(tgt.chimneyX, tgt.chimneyY + 0.6, tgt.chimneyZ);
          spawnSparkleBurst(_hitPos, 0xfde047);
          refreshBeacons();
          hitResult = {
            targetLabel: tgt.label,
            hitPos: _hitPos.clone(),
            hits,
            goal: SLEIGH_DROP_GOAL,
            newlyMastered: hits === SLEIGH_DROP_GOAL,
          };
          break;
        }
      }

      if (slot.active && (slot.pos.y <= 0.4 || slot.age > 6.5)) {
        _hitPos.set(slot.pos.x, Math.max(0.6, slot.pos.y), slot.pos.z);
        spawnSparkleBurst(_hitPos, 0x7dd3fc);
        slot.active = false;
        slot.group.visible = false;
      }
    }

    return hitResult;
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    setActive,
    resetRun,
    dropPackage,
    getState,
    update,
    dispose,
  };
}
