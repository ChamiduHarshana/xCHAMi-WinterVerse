import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import type { ColliderCircle, SantaFlightPhase, SleighRideStage } from './types';
import { CASTLE_LANDING_SPOT } from './buildWinterCastle';

export interface SantaSleighHandle {
  group: THREE.Group;
  getWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
  getPassengerCameraPos: (out: THREE.Vector3) => THREE.Vector3;
  getLeadReindeerWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  getForwardYawPitch: (out: { yaw: number; pitch: number }) => void;
  getPhase: () => SantaFlightPhase;
  getRideStage: () => SleighRideStage;
  setScarfAccent: (hex: number) => void;
  triggerReindeerHop: () => THREE.Vector3;
  triggerMagicSwoop: () => boolean;
  startFinalePickup: () => boolean;
  startGiftDropTour: () => boolean;
  ascendToUpperGreeting: () => boolean;
  ascendToStarSummit: () => boolean;
  triggerReturnToPark: () => boolean;
  jumpToRideStage: (target: 'aurora_2027' | 'upper_greeting' | 'star_summit' | 'idle') => void;
  triggerLandingSequence: () => boolean;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

interface ReindeerGeoPool {
  bodyGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  legGeo: THREE.BufferGeometry;
  antlerGeo: THREE.BufferGeometry;
  noseGeo: THREE.BufferGeometry;
  harnessGeo: THREE.BufferGeometry;
}

function createReindeerGeoPool(geometries: THREE.BufferGeometry[]): ReindeerGeoPool {
  const bodyGeo = new THREE.CapsuleGeometry(0.18, 0.56, 6, 10);
  bodyGeo.rotateX(Math.PI / 2);
  const neckGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.36, 8);
  const headGeo = new THREE.BoxGeometry(0.16, 0.15, 0.28);
  const legGeo = new THREE.CylinderGeometry(0.038, 0.03, 0.38, 6);
  const antlerGeo = new THREE.CylinderGeometry(0.015, 0.022, 0.28, 6);
  const noseGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const harnessGeo = new THREE.TorusGeometry(0.19, 0.025, 6, 12);
  geometries.push(bodyGeo, neckGeo, headGeo, legGeo, antlerGeo, noseGeo, harnessGeo);
  return { bodyGeo, neckGeo, headGeo, legGeo, antlerGeo, noseGeo, harnessGeo };
}

function buildReindeer(
  geo: ReindeerGeoPool,
  furMat: THREE.Material,
  antlerMat: THREE.Material,
  harnessMat: THREE.Material,
  noseMat: THREE.Material,
  noseHaloMat?: THREE.SpriteMaterial,
): THREE.Group {
  const deer = new THREE.Group();

  const body = new THREE.Mesh(geo.bodyGeo, furMat);
  const neck = new THREE.Mesh(geo.neckGeo, furMat);
  neck.position.set(0, 0.2, 0.3);
  neck.rotation.x = 0.45;

  const head = new THREE.Mesh(geo.headGeo, furMat);
  head.position.set(0, 0.36, 0.44);

  const nose = new THREE.Mesh(geo.noseGeo, noseMat);
  nose.position.set(0, 0.35, 0.6);

  if (noseHaloMat) {
    const noseGlow = new THREE.Sprite(noseHaloMat);
    noseGlow.position.set(0, 0.35, 0.62);
    noseGlow.scale.set(0.55, 0.55, 1);
    deer.add(noseGlow);
  }

  const harness = new THREE.Mesh(geo.harnessGeo, harnessMat);
  harness.position.set(0, 0.02, 0.15);

  const antL = new THREE.Mesh(geo.antlerGeo, antlerMat);
  antL.position.set(-0.08, 0.54, 0.38);
  antL.rotation.set(-0.2, 0, 0.35);
  const antR = new THREE.Mesh(geo.antlerGeo, antlerMat);
  antR.position.set(0.08, 0.54, 0.38);
  antR.rotation.set(-0.2, 0, -0.35);

  const legOffsets: [number, number, number][] = [
    [-0.1, -0.22, 0.22],
    [0.1, -0.22, 0.22],
    [-0.1, -0.22, -0.22],
    [0.1, -0.22, -0.22],
  ];
  for (let idx = 0; idx < legOffsets.length; idx++) {
    const [lx, ly, lz] = legOffsets[idx];
    const leg = new THREE.Mesh(geo.legGeo, furMat);
    leg.position.set(lx, ly, lz);
    leg.rotation.x = idx < 2 ? -0.45 : 0.45;
    deer.add(leg);
  }

  deer.add(body, neck, head, nose, harness, antL, antR);
  return deer;
}

export function buildSantaSleigh(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders?: ColliderCircle[],
): SantaSleighHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const rootGroup = new THREE.Group();

  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.28,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.18,
    metalness: 0.92,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfdba74,
    roughness: 0.65,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.25,
  });
  const sackMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.88,
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a28,
    roughness: 0.82,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xd6bfa2,
    roughness: 0.7,
  });
  const leadNoseMat = new THREE.MeshBasicMaterial({ color: 0xff3b3f });
  const darkNoseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  materials.push(
    crimsonMat,
    goldMat,
    whiteTrimMat,
    skinMat,
    bootMat,
    sackMat,
    furMat,
    antlerMat,
    leadNoseMat,
    darkNoseMat,
  );

  // Sleigh Hull & Curved Gold Runners
  const sleighMesh = new THREE.Group();
  const hullGeo = new THREE.BoxGeometry(1.35, 0.68, 2.25);
  const railGeo = new THREE.BoxGeometry(1.42, 0.14, 2.32);
  const dashGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.8, 12, 1, false, 0, Math.PI);
  dashGeo.rotateZ(Math.PI / 2);
  const seatGeo = new THREE.BoxGeometry(1.16, 0.24, 0.52);

  const runnerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -1.35),
    new THREE.Vector3(0, 0, 1.05),
    new THREE.Vector3(0, 0.24, 1.48),
    new THREE.Vector3(0, 0.58, 1.65),
  ]);
  const runnerGeo = new THREE.TubeGeometry(runnerCurve, 24, 0.055, 8, false);
  const sackGeo = new THREE.DodecahedronGeometry(0.56, 1);
  const giftGeo = new THREE.BoxGeometry(0.36, 0.34, 0.36);
  geometries.push(hullGeo, railGeo, dashGeo, seatGeo, runnerGeo, sackGeo, giftGeo);

  const hull = new THREE.Mesh(hullGeo, crimsonMat);
  hull.position.y = 0.56;
  const rail = new THREE.Mesh(railGeo, goldMat);
  rail.position.y = 0.92;
  const dash = new THREE.Mesh(dashGeo, crimsonMat);
  dash.position.set(0, 0.56, 1.12);
  const seat = new THREE.Mesh(seatGeo, bootMat);
  seat.position.set(0, 0.72, 0.12);

  for (const rx of [-0.62, 0.62]) {
    const runner = new THREE.Mesh(runnerGeo, goldMat);
    runner.position.set(rx, 0, 0);
    sleighMesh.add(runner);
  }

  const toySack = new THREE.Mesh(sackGeo, sackMat);
  toySack.position.set(-0.18, 1.08, -0.64);
  const sleighGift = new THREE.Mesh(giftGeo, goldMat);
  sleighGift.position.set(0.32, 1.04, -0.58);
  sleighGift.rotation.y = 0.4;

  // Santa Claus Figure
  const santa = new THREE.Group();
  const torsoGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.72, 12);
  const beltGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.1, 12);
  const collarGeo = new THREE.TorusGeometry(0.24, 0.075, 8, 14);
  const headGeo = new THREE.SphereGeometry(0.2, 12, 12);
  const beardGeo = new THREE.ConeGeometry(0.18, 0.32, 10);
  const capGeo = new THREE.ConeGeometry(0.2, 0.38, 10);
  const pomGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const armGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.48, 8);
  geometries.push(torsoGeo, beltGeo, collarGeo, headGeo, beardGeo, capGeo, pomGeo, armGeo);

  const torso = new THREE.Mesh(torsoGeo, crimsonMat);
  torso.position.y = 1.12;
  const belt = new THREE.Mesh(beltGeo, bootMat);
  belt.position.y = 0.98;
  const collar = new THREE.Mesh(collarGeo, whiteTrimMat);
  collar.position.y = 1.46;
  collar.rotation.x = Math.PI / 2;
  const sHead = new THREE.Mesh(headGeo, skinMat);
  sHead.position.y = 1.66;
  const beard = new THREE.Mesh(beardGeo, whiteTrimMat);
  beard.position.set(0, 1.5, 0.13);
  beard.rotation.x = Math.PI - 0.15;
  const cap = new THREE.Mesh(capGeo, crimsonMat);
  cap.position.set(0, 1.9, -0.05);
  cap.rotation.x = -0.25;
  const pom = new THREE.Mesh(pomGeo, whiteTrimMat);
  pom.position.set(0, 2.08, -0.14);

  const armL = new THREE.Mesh(armGeo, crimsonMat);
  armL.position.set(-0.3, 1.24, 0.22);
  armL.rotation.x = Math.PI * 0.35;
  const armR = new THREE.Mesh(armGeo, crimsonMat);
  armR.position.set(0.3, 1.24, 0.22);
  armR.rotation.x = Math.PI * 0.35;

  santa.add(torso, belt, collar, sHead, beard, cap, pom, armL, armR);
  santa.position.set(0, 0.05, 0.15);

  // Passenger Winter Scarf & Trim Accent (customized via Login / Character Hat-Scarf picker)
  const passengerScarfMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    emissive: 0x331111,
    emissiveIntensity: 0.28,
    roughness: 0.55,
  });
  materials.push(passengerScarfMat);
  const scarfDrapeGeo = new THREE.BoxGeometry(0.95, 0.14, 0.24);
  const scarfRibbonGeo = new THREE.BoxGeometry(0.16, 0.42, 0.08);
  geometries.push(scarfDrapeGeo, scarfRibbonGeo);
  const passengerScarf = new THREE.Mesh(scarfDrapeGeo, passengerScarfMat);
  passengerScarf.position.set(0, 0.9, -0.14);
  const scarfTailA = new THREE.Mesh(scarfRibbonGeo, passengerScarfMat);
  scarfTailA.position.set(0.38, 0.72, -0.04);
  scarfTailA.rotation.z = -0.22;
  const scarfTailB = new THREE.Mesh(scarfRibbonGeo, passengerScarfMat);
  scarfTailB.position.set(-0.38, 0.72, -0.04);
  scarfTailB.rotation.z = 0.22;

  sleighMesh.add(hull, rail, dash, seat, toySack, sleighGift, santa, passengerScarf, scarfTailA, scarfTailB);
  rootGroup.add(sleighMesh);

  // 4 Reindeer in Two Pairs + Harness Reins (shared geometry pool)
  const reindeerGeoPool = createReindeerGeoPool(geometries);
  const noseHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xff4d5a,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sleighBeaconMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(noseHaloMat, sleighBeaconMat);

  const reindeerPairs: THREE.Group[] = [];
  const reindeerConfigs: [number, number, number, boolean][] = [
    [-0.55, 0.35, 3.1, false],
    [0.55, 0.35, 3.1, false],
    [-0.55, 0.5, 4.9, true],
    [0.55, 0.5, 4.9, true],
  ];
  for (let i = 0; i < reindeerConfigs.length; i++) {
    const [rx, ry, rz, isLead] = reindeerConfigs[i];
    const deer = buildReindeer(
      reindeerGeoPool,
      furMat,
      antlerMat,
      goldMat,
      isLead ? leadNoseMat : darkNoseMat,
      isLead ? noseHaloMat : undefined,
    );
    deer.position.set(rx, ry, rz);
    rootGroup.add(deer);
    reindeerPairs.push(deer);
  }

  // Harness Reins connecting Sleigh to Reindeer
  const reinPts = [
    new THREE.Vector3(-0.35, 1.15, 1.0),
    new THREE.Vector3(-0.55, 0.55, 3.1),
    new THREE.Vector3(-0.55, 0.7, 4.9),
  ];
  const reinPtsR = [
    new THREE.Vector3(0.35, 1.15, 1.0),
    new THREE.Vector3(0.55, 0.55, 3.1),
    new THREE.Vector3(0.55, 0.7, 4.9),
  ];
  const reinLGeo = new THREE.BufferGeometry().setFromPoints(reinPts);
  const reinRGeo = new THREE.BufferGeometry().setFromPoints(reinPtsR);
  const reinMat = new THREE.LineBasicMaterial({ color: 0xfbbf24 });
  geometries.push(reinLGeo, reinRGeo);
  materials.push(reinMat);
  rootGroup.add(new THREE.Line(reinLGeo, reinMat), new THREE.Line(reinRGeo, reinMat));

  // Additive Golden Beacon Halo on Sleigh (zero PointLight fragment cost)
  const sleighBeacon = new THREE.Sprite(sleighBeaconMat);
  sleighBeacon.position.set(0, 1.5, 0.3);
  sleighBeacon.scale.set(4.4, 4.4, 1);
  rootGroup.add(sleighBeacon);

  scene.add(rootGroup);

  // Dynamic ground collider active only while Santa is descending near ground or landed
  const groundCollider: ColliderCircle = { x: 999, z: 999, radius: 1.9 };
  if (colliders) {
    colliders.push(groundCollider);
  }

  // Shimmering Golden + Cyan Stardust Ribbon Trail behind Santa's Sleigh
  const trailCount = 72;
  const trailPos = new Float32Array(trailCount * 3);
  const trailColors = new Float32Array(trailCount * 3);
  const goldTrailCol = new THREE.Color(0xffd166);
  const cyanTrailCol = new THREE.Color(0x67e8f9);
  for (let i = 0; i < trailCount; i++) {
    const fade = 1 - (i / trailCount) * 0.52;
    const mix = 0.5 + 0.5 * Math.sin(i * 0.42);
    const r = THREE.MathUtils.lerp(goldTrailCol.r, cyanTrailCol.r, mix) * fade;
    const g = THREE.MathUtils.lerp(goldTrailCol.g, cyanTrailCol.g, mix) * fade;
    const b = THREE.MathUtils.lerp(goldTrailCol.b, cyanTrailCol.b, mix) * fade;
    trailColors[i * 3] = r;
    trailColors[i * 3 + 1] = g;
    trailColors[i * 3 + 2] = b;
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  const trailMat = new THREE.PointsMaterial({
    size: 0.52,
    vertexColors: true,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(trailGeo);
  materials.push(trailMat);
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  scene.add(trailPoints);

  // =========================================================================
  // Circling Overhead -> Smooth Descent -> Castle Courtyard Landing -> Takeoff
  // =========================================================================
  let phase: SantaFlightPhase = 'circling';
  let phaseTimer = 0;
  let orbitAngle = 0;

  let rideStage: SleighRideStage = 'idle';
  let rideTimer = 0;
  let hoverElapsed = 0;

  const CIRCLE_DURATION = 16.0;
  const DESCEND_DURATION = 7.5;
  const LANDED_DURATION = 12.5;
  const TAKEOFF_DURATION = 6.5;

  const PICKUP_DURATION = 5.2;
  const TOUR_DURATION = 18.0;
  const ASCENT_DURATION = 8.5;
  const ASCENT_UPPER_DURATION = 6.2;
  const ASCENT_STAR_DURATION = 5.4;
  const RIDE_DESCEND_DURATION = 10.2;

  const LAND_POS = new THREE.Vector3(
    CASTLE_LANDING_SPOT.x,
    CASTLE_LANDING_SPOT.y,
    CASTLE_LANDING_SPOT.z,
  );
  // Face South-West toward the Giant Castle Tree & Gatehouse once landed
  const LAND_DIR = new THREE.Vector3(-0.74, 0, 0.67).normalize();
  const LAND_TANGENT = LAND_DIR.clone().multiplyScalar(14);

  // Inside Secret Gift Room (directly beneath the retractable skylight opening x∈[-5.6,5.6], z∈[-62.0,-49.8])
  const PICKUP_POS = new THREE.Vector3(0, 3.8, -54.2);
  const PICKUP_DIR = new THREE.Vector3(0, 0.14, -1).normalize();

  const PLAZA_DROPOFF_POS = new THREE.Vector3(0, 0.05, 14.5);
  const PLAZA_DROPOFF_DIR = new THREE.Vector3(0, 0, -1);

  let pickupCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 22.0, -44.0),
      new THREE.Vector3(0, 16.0, -54.8),
      new THREE.Vector3(0, 9.2, -54.6),
      PICKUP_POS.clone(),
    ],
    false,
    'catmullrom',
    0.45,
  );

  // Climb straight back up out through the open Gift Room roof, bank above the castle, then tour the park
  const parkTourCurve = new THREE.CatmullRomCurve3(
    [
      PICKUP_POS.clone(),
      new THREE.Vector3(0, 8.6, -55.0),
      new THREE.Vector3(0, 16.5, -55.8),
      new THREE.Vector3(-4.5, 21.5, -46.5),
      new THREE.Vector3(-16.0, 20.5, -20.0),
      new THREE.Vector3(-25.5, 20.5, 4.5),
      new THREE.Vector3(-14.0, 21.8, 22.0),
      new THREE.Vector3(1.5, 22.2, 24.5),
      new THREE.Vector3(19.5, 21.4, 15.0),
      new THREE.Vector3(24.5, 22.8, -5.0),
      new THREE.Vector3(14.5, 25.0, -23.5),
      new THREE.Vector3(0, 26.5, -18.0),
    ],
    false,
    'catmullrom',
    0.45,
  );

  const ascentCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 26.5, -18.0),
      new THREE.Vector3(-16.5, 34.5, 1.5),
      new THREE.Vector3(-12.5, 44.5, 15.0),
      new THREE.Vector3(6.5, 56.5, 11.0),
      new THREE.Vector3(4.5, 66.5, 0.0),
      new THREE.Vector3(0, 71.5, -7.5),
      new THREE.Vector3(0, 72.0, -10.0),
    ],
    false,
    'catmullrom',
    0.45,
  );

  let upperAscentCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 72.0, -10.0),
      new THREE.Vector3(-8.5, 84.0, -3.0),
      new THREE.Vector3(-4.5, 98.0, 2.0),
      new THREE.Vector3(2.5, 108.5, -4.0),
      new THREE.Vector3(0, 113.5, -7.2),
      new THREE.Vector3(0, 114.0, -8.0),
    ],
    false,
    'catmullrom',
    0.45,
  );

  let starAscentCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 114.0, -8.0),
      new THREE.Vector3(-6.5, 124.0, -3.5),
      new THREE.Vector3(-3.5, 134.0, -1.5),
      new THREE.Vector3(2.5, 143.0, -4.5),
      new THREE.Vector3(0, 147.6, -7.0),
      new THREE.Vector3(0, 148.0, -7.5),
    ],
    false,
    'catmullrom',
    0.45,
  );

  let dynamicDescentCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 148.0, -7.5),
      new THREE.Vector3(9.5, 116.0, -12.0),
      new THREE.Vector3(14.5, 86.0, -18.0),
      new THREE.Vector3(16.5, 60.0, -22.0),
      new THREE.Vector3(18.0, 41.0, -22.0),
      new THREE.Vector3(14.0, 24.0, -6.0),
      new THREE.Vector3(6.0, 10.5, 10.5),
      new THREE.Vector3(0, 2.8, 18.2),
      PLAZA_DROPOFF_POS.clone(),
    ],
    false,
    'catmullrom',
    0.45,
  );

  const hermiteP0 = new THREE.Vector3();
  const hermiteM0 = new THREE.Vector3();
  const hermiteP1 = new THREE.Vector3();
  const hermiteM1 = new THREE.Vector3();

  // Pre-allocated math helpers (zero GC in loop)
  const _pos = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  const _ahead = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _lookMatrix = new THREE.Matrix4();
  const _seatLocal = new THREE.Vector3(0, 2.02, -0.44);
  let trailWriteTimer = 0;

  function computeOrbitPoint(angle: number, outPos: THREE.Vector3, outTan?: THREE.Vector3) {
    // Wide oval sky loop spanning BOTH the main park and the Winter Castle
    const rx = 21.5;
    const rz = 23.0;
    const centerZ = -13.5;
    outPos.set(
      Math.cos(angle) * rx,
      19.0 + Math.sin(angle * 2) * 2.2,
      centerZ + Math.sin(angle) * rz + Math.sin(angle * 2) * 2.5,
    );
    if (outTan) {
      outTan.set(
        -Math.sin(angle) * rx,
        Math.cos(angle * 2) * 4.4,
        Math.cos(angle) * rz + Math.cos(angle * 2) * 5.0,
      );
    }
  }

  function evalHermite(
    p0: THREE.Vector3,
    m0: THREE.Vector3,
    p1: THREE.Vector3,
    m1: THREE.Vector3,
    u: number,
    outPos: THREE.Vector3,
    outTan: THREE.Vector3,
  ) {
    const u2 = u * u;
    const u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = u3 - 2 * u2 + u;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = u3 - u2;
    outPos
      .set(0, 0, 0)
      .addScaledVector(p0, h00)
      .addScaledVector(m0, h10)
      .addScaledVector(p1, h01)
      .addScaledVector(m1, h11);

    const dh00 = 6 * u2 - 6 * u;
    const dh10 = 3 * u2 - 4 * u + 1;
    const dh01 = -6 * u2 + 6 * u;
    const dh11 = 3 * u2 - 2 * u;
    outTan
      .set(0, 0, 0)
      .addScaledVector(p0, dh00)
      .addScaledVector(m0, dh10)
      .addScaledVector(p1, dh01)
      .addScaledVector(m1, dh11);
  }

  function startDescent() {
    phase = 'descending';
    phaseTimer = 0;
    hermiteP0.copy(_pos);
    // Use current forward direction scaled nicely for graceful gliding descent
    hermiteM0.copy(_tan);
    if (hermiteM0.lengthSq() < 0.001) {
      hermiteM0.set(0, 0, -1);
    }
    hermiteM0.normalize().multiplyScalar(22);
    hermiteP1.copy(LAND_POS);
    hermiteM1.copy(LAND_TANGENT);
  }

  function startTakeoff(fromPos?: THREE.Vector3, fromDir?: THREE.Vector3) {
    phase = 'takeoff';
    phaseTimer = 0;
    hermiteP0.copy(fromPos || LAND_POS);
    hermiteM0.copy(fromDir || LAND_DIR).multiplyScalar(16);
    orbitAngle += 1.45;
    computeOrbitPoint(orbitAngle, hermiteP1, _tan);
    hermiteM1.copy(_tan).normalize().multiplyScalar(24);
  }

  function triggerLandingSequence(): boolean {
    if (rideStage !== 'idle') return false;
    if (phase === 'landed') {
      phaseTimer = Math.min(phaseTimer, 2.0);
      return false;
    }
    if (phase === 'descending') {
      return true;
    }
    // From circling or takeoff, transition seamlessly into descending approach
    startDescent();
    return true;
  }

  function startFinalePickup(): boolean {
    if (rideStage !== 'idle') return false;
    rideStage = 'pickup';
    rideTimer = 0;
    hoverElapsed = 0;
    const startPos = _pos.y < 14 ? new THREE.Vector3(0, 21.5, -43.0) : _pos.clone();
    pickupCurve = new THREE.CatmullRomCurve3(
      [
        startPos,
        new THREE.Vector3(0, 21.0, -49.5),
        new THREE.Vector3(0, 15.2, -55.0),
        new THREE.Vector3(0, 8.8, -54.8),
        PICKUP_POS.clone(),
      ],
      false,
      'catmullrom',
      0.45,
    );
    return true;
  }

  function startGiftDropTour(): boolean {
    if (rideStage !== 'idle') return false;
    rideStage = 'park_tour';
    rideTimer = TOUR_DURATION * 0.15;
    hoverElapsed = 0;
    const u = Math.min(1, rideTimer / TOUR_DURATION);
    parkTourCurve.getPointAt(u, _pos);
    parkTourCurve.getTangentAt(u, _tan);
    rootGroup.position.copy(_pos);
    _ahead.copy(_pos).add(_tan);
    _lookMatrix.lookAt(_ahead, _pos, _up);
    rootGroup.quaternion.setFromRotationMatrix(_lookMatrix);
    return true;
  }

  function ascendToUpperGreeting(): boolean {
    if (rideStage !== 'aurora_2027') return false;
    rideStage = 'ascending_upper';
    rideTimer = 0;
    hoverElapsed = 0;
    upperAscentCurve = new THREE.CatmullRomCurve3(
      [
        _pos.clone(),
        new THREE.Vector3(-8.5, 84.0, -3.0),
        new THREE.Vector3(-4.5, 98.0, 2.0),
        new THREE.Vector3(2.5, 108.5, -4.0),
        new THREE.Vector3(0, 113.5, -7.2),
        new THREE.Vector3(0, 114.0, -8.0),
      ],
      false,
      'catmullrom',
      0.45,
    );
    return true;
  }

  function ascendToStarSummit(): boolean {
    if (rideStage !== 'upper_greeting' && rideStage !== 'aurora_2027') return false;
    rideStage = 'ascending_star';
    rideTimer = 0;
    hoverElapsed = 0;
    starAscentCurve = new THREE.CatmullRomCurve3(
      [
        _pos.clone(),
        new THREE.Vector3(-6.5, Math.max(122, _pos.y + 10), -3.5),
        new THREE.Vector3(-3.5, Math.max(134, _pos.y + 20), -1.5),
        new THREE.Vector3(2.5, 143.0, -4.5),
        new THREE.Vector3(0, 147.6, -7.0),
        new THREE.Vector3(0, 148.0, -7.5),
      ],
      false,
      'catmullrom',
      0.45,
    );
    return true;
  }

  function triggerReturnToPark(): boolean {
    if (
      rideStage !== 'star_summit' &&
      rideStage !== 'ascending_star' &&
      rideStage !== 'upper_greeting' &&
      rideStage !== 'aurora_2027' &&
      rideStage !== 'ascending_upper' &&
      rideStage !== 'ascending'
    ) {
      return false;
    }
    rideStage = 'descending';
    rideTimer = 0;
    dynamicDescentCurve = new THREE.CatmullRomCurve3(
      [
        _pos.clone(),
        new THREE.Vector3(10.0, Math.max(92, _pos.y - 34), -13.0),
        new THREE.Vector3(15.0, Math.max(66, _pos.y - 64), -19.0),
        new THREE.Vector3(18.0, 42.0, -22.0),
        new THREE.Vector3(14.5, 23.0, -6.0),
        new THREE.Vector3(6.5, 10.5, 10.5),
        new THREE.Vector3(0, 3.0, 18.6),
        PLAZA_DROPOFF_POS.clone(),
      ],
      false,
      'catmullrom',
      0.45,
    );
    return true;
  }

  function jumpToRideStage(target: 'aurora_2027' | 'upper_greeting' | 'star_summit' | 'idle') {
    rideTimer = 0;
    hoverElapsed = 0;
    if (target === 'aurora_2027') {
      rideStage = 'aurora_2027';
      _pos.set(0, 72.0, -10.0);
      _tan.set(0, 0, -1);
    } else if (target === 'upper_greeting') {
      rideStage = 'upper_greeting';
      _pos.set(0, 114.0, -8.0);
      _tan.set(0, 0.04, -1).normalize();
    } else if (target === 'star_summit') {
      rideStage = 'star_summit';
      _pos.set(0, 148.0, -7.5);
      _tan.set(0, 0.16, -1).normalize();
    } else {
      rideStage = 'idle';
      phase = 'circling';
      phaseTimer = 0;
      computeOrbitPoint(orbitAngle, _pos, _tan);
    }
    rootGroup.position.copy(_pos);
    _ahead.copy(_pos).add(_tan);
    _lookMatrix.lookAt(_ahead, _pos, _up);
    rootGroup.quaternion.setFromRotationMatrix(_lookMatrix);
  }

  function easeInOutQuad(t: number): number {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean) {
    const dt = Math.min(delta, 0.05);
    const orbitSpeed = reducedMotion ? 0.09 : 0.25;

    if (rideStage !== 'idle') {
      rideTimer += dt;

      if (rideStage === 'pickup') {
        const u = Math.min(1, rideTimer / PICKUP_DURATION);
        const eased = easeInOutQuad(u);
        pickupCurve.getPointAt(eased, _pos);
        pickupCurve.getTangentAt(eased, _tan);
        // Keep Santa & reindeer gracefully level-headed while dropping vertically through the roof shaft
        _tan.set(
          THREE.MathUtils.lerp(_tan.x, PICKUP_DIR.x, Math.min(1, u * 1.4)),
          THREE.MathUtils.clamp(_tan.y * 0.35, -0.22, 0.25),
          THREE.MathUtils.lerp(_tan.z, PICKUP_DIR.z, Math.min(1, u * 1.4)),
        );
        if (_tan.lengthSq() < 0.001) _tan.copy(PICKUP_DIR);
        _tan.normalize();
        if (u >= 1) {
          rideStage = 'park_tour';
          rideTimer = 0;
          _pos.copy(PICKUP_POS);
          _tan.copy(PICKUP_DIR);
        }
      } else if (rideStage === 'park_tour') {
        const u = Math.min(1, rideTimer / TOUR_DURATION);
        const eased = u < 0.12 ? easeInOutQuad(u / 0.12) * 0.12 : u;
        parkTourCurve.getPointAt(eased, _pos);
        parkTourCurve.getTangentAt(eased, _tan);
        if (eased < 0.22) {
          // Ascend cleanly through the open roof shaft facing -Z with gentle upward climb pitch
          const blend = Math.max(0, (eased - 0.14) / 0.08);
          _tan.set(
            THREE.MathUtils.lerp(0, _tan.x, blend),
            THREE.MathUtils.clamp(_tan.y * 0.45, 0.14, 0.36),
            THREE.MathUtils.lerp(-1, _tan.z, blend),
          ).normalize();
        }
        if (u >= 1) {
          rideStage = 'ascending';
          rideTimer = 0;
        }
      } else if (rideStage === 'ascending') {
        const u = Math.min(1, rideTimer / ASCENT_DURATION);
        const eased = easeInOutQuad(u);
        ascentCurve.getPointAt(eased, _pos);
        ascentCurve.getTangentAt(eased, _tan);
        if (u >= 1) {
          rideStage = 'aurora_2027';
          rideTimer = 0;
          hoverElapsed = 0;
          _pos.set(0, 72.0, -10.0);
          _tan.set(0, 0, -1);
        }
      } else if (rideStage === 'aurora_2027') {
        hoverElapsed += dt;
        const swayX = reducedMotion ? 0 : Math.sin(hoverElapsed * 0.34) * 2.1;
        const swayY = reducedMotion ? 0 : Math.sin(hoverElapsed * 0.72) * 0.42;
        const swayZ = reducedMotion ? 0 : Math.cos(hoverElapsed * 0.28) * 1.1;
        _pos.set(swayX, 72.0 + swayY, -10.0 + swayZ);
        // Aim gently toward the "Welcome to 2027" centerpiece at (0, 77, -36)
        _tan.set(-swayX * 0.35, 0.08, -1).normalize();
      } else if (rideStage === 'ascending_upper') {
        const u = Math.min(1, rideTimer / ASCENT_UPPER_DURATION);
        const eased = easeInOutQuad(u);
        upperAscentCurve.getPointAt(eased, _pos);
        upperAscentCurve.getTangentAt(eased, _tan);
        if (u >= 1) {
          rideStage = 'upper_greeting';
          rideTimer = 0;
          hoverElapsed = 0;
          _pos.set(0, 114.0, -8.0);
          _tan.set(0, 0.04, -1).normalize();
        }
      } else if (rideStage === 'upper_greeting') {
        hoverElapsed += dt;
        const swayX = reducedMotion ? 0 : Math.sin(hoverElapsed * 0.28) * 1.4;
        const swayY = reducedMotion ? 0 : Math.sin(hoverElapsed * 0.62) * 0.32;
        const swayZ = reducedMotion ? 0 : Math.cos(hoverElapsed * 0.24) * 0.8;
        _pos.set(swayX, 114.0 + swayY, -8.0 + swayZ);
        _tan.set(-swayX * 0.3, 0.06, -1).normalize();
      } else if (rideStage === 'ascending_star') {
        const u = Math.min(1, rideTimer / ASCENT_STAR_DURATION);
        const eased = easeInOutQuad(u);
        starAscentCurve.getPointAt(eased, _pos);
        starAscentCurve.getTangentAt(eased, _tan);
        if (u >= 1) {
          rideStage = 'star_summit';
          rideTimer = 0;
          hoverElapsed = 0;
          _pos.set(0, 148.0, -7.5);
          _tan.set(0, 0.16, -1).normalize();
        }
      } else if (rideStage === 'star_summit') {
        hoverElapsed += dt;
        const swayX = reducedMotion ? 0 : Math.sin(hoverElapsed * 0.26) * 1.1;
        const swayY = reducedMotion ? 0 : Math.sin(hoverElapsed * 0.58) * 0.28;
        const swayZ = reducedMotion ? 0 : Math.cos(hoverElapsed * 0.24) * 0.65;
        _pos.set(swayX, 148.0 + swayY, -7.5 + swayZ);
        _tan.set(-swayX * 0.25, 0.16, -1).normalize();
      } else if (rideStage === 'descending') {
        const u = Math.min(1, rideTimer / RIDE_DESCEND_DURATION);
        const eased = easeInOutQuad(u);
        dynamicDescentCurve.getPointAt(eased, _pos);
        dynamicDescentCurve.getTangentAt(eased, _tan);
        if (u >= 1) {
          rideStage = 'idle';
          rideTimer = 0;
          _pos.copy(PLAZA_DROPOFF_POS);
          _tan.copy(PLAZA_DROPOFF_DIR);
          startTakeoff(PLAZA_DROPOFF_POS, PLAZA_DROPOFF_DIR);
        }
      }
    } else {
      phaseTimer += dt;

      if (phase === 'circling') {
        orbitAngle += orbitSpeed * dt;
        computeOrbitPoint(orbitAngle, _pos, _tan);
        if (phaseTimer >= CIRCLE_DURATION) {
          startDescent();
        }
      } else if (phase === 'descending') {
        const u = Math.min(1, phaseTimer / DESCEND_DURATION);
        // Smooth ease-in-out slightly while keeping continuous end tangent
        evalHermite(hermiteP0, hermiteM0, hermiteP1, hermiteM1, u, _pos, _tan);
        if (u >= 1) {
          phase = 'landed';
          phaseTimer = 0;
          _pos.copy(LAND_POS);
          _tan.copy(LAND_DIR);
        }
      } else if (phase === 'landed') {
        _pos.copy(LAND_POS);
        _tan.copy(LAND_DIR);
        if (phaseTimer >= LANDED_DURATION) {
          startTakeoff();
        }
      } else {
        const u = Math.min(1, phaseTimer / TAKEOFF_DURATION);
        evalHermite(hermiteP0, hermiteM0, hermiteP1, hermiteM1, u, _pos, _tan);
        if (u >= 1) {
          phase = 'circling';
          phaseTimer = 0;
          computeOrbitPoint(orbitAngle, _pos, _tan);
        }
      }
    }

    if (magicSwoopTimer > 0) {
      magicSwoopTimer = Math.max(0, magicSwoopTimer - dt);
    }
    if (rideStage !== 'idle' && magicSwoopTimer > 0 && !reducedMotion) {
      const swoopU = 1 - magicSwoopTimer / 1.55;
      const env = Math.sin(swoopU * Math.PI);
      const wave = Math.sin(swoopU * Math.PI * 2);
      _pos.y += env * (1.15 + wave * 0.55);
      sleighMesh.rotation.z = wave * 0.14 * env;
      sleighMesh.rotation.x = Math.cos(swoopU * Math.PI * 2) * 0.055 * env;
    } else {
      sleighMesh.rotation.z = THREE.MathUtils.damp(sleighMesh.rotation.z, 0, 7, dt);
      sleighMesh.rotation.x = THREE.MathUtils.damp(sleighMesh.rotation.x, 0, 7, dt);
    }

    rootGroup.position.copy(_pos);
    if (_tan.lengthSq() < 0.0001) {
      _tan.copy(LAND_DIR);
    }
    _ahead.copy(_pos).add(_tan);
    _lookMatrix.lookAt(_ahead, _pos, _up);
    rootGroup.quaternion.setFromRotationMatrix(_lookMatrix);

    // Activate ground collider only while sleigh is idle & near ground level in the courtyard
    if (rideStage === 'idle' && _pos.y < 2.8) {
      groundCollider.x = _pos.x + LAND_DIR.x * 1.4;
      groundCollider.z = _pos.z + LAND_DIR.z * 1.4;
    } else {
      groundCollider.x = 999;
      groundCollider.z = 999;
    }

    // Reindeer gallop while airborne vs. gentle rest nod / joyful treat hop while landed
    if (sleighDeerHopTimer > 0) {
      sleighDeerHopTimer = Math.max(0, sleighDeerHopTimer - dt);
    }
    if (!reducedMotion) {
      const isGround = rideStage === 'idle' && phase === 'landed';
      const isCalmHover =
        rideStage === 'aurora_2027' || rideStage === 'upper_greeting' || rideStage === 'star_summit';
      for (let idx = 0; idx < reindeerPairs.length; idx++) {
        const deer = reindeerPairs[idx];
        const baseY = idx >= 2 ? 0.5 : 0.35;
        const hopBoost =
          sleighDeerHopTimer > 0
            ? Math.abs(Math.sin(elapsed * 10 + idx * 0.7)) * 0.28 * Math.min(1, sleighDeerHopTimer)
            : 0;
        if (isGround) {
          deer.position.y = baseY - 0.14 + Math.sin(elapsed * 2.2 + idx * 0.8) * 0.025 + hopBoost;
          deer.rotation.x = Math.sin(elapsed * 1.6 + idx) * 0.05;
        } else if (isCalmHover) {
          deer.position.y = baseY + Math.sin(elapsed * 2.8 + idx * 0.9) * 0.05 + hopBoost;
          deer.rotation.x = Math.cos(elapsed * 2.8 + idx * 0.9) * 0.04;
        } else {
          deer.position.y = baseY + Math.sin(elapsed * 6.5 + idx * 0.9) * 0.1 + hopBoost;
          deer.rotation.x = Math.cos(elapsed * 6.5 + idx * 0.9) * 0.08;
        }
      }
    }

    // Shift glowing golden+cyan stardust ribbon samples with gentle wind flutter
    trailWriteTimer += delta;
    if (trailWriteTimer >= (reducedMotion ? 0.14 : 0.04)) {
      trailWriteTimer = 0;
      const attr = trailGeo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const tourActive = rideStage !== 'idle';
      const spreadScale = tourActive ? 0.46 : 0.34;
      for (let i = trailCount - 1; i > 0; i--) {
        const wave = reducedMotion ? 0 : Math.sin(elapsed * 3.1 + i * 0.34) * 0.016;
        arr[i * 3] = arr[(i - 1) * 3] + wave;
        arr[i * 3 + 1] = arr[(i - 1) * 3 + 1] - (tourActive ? 0.012 : 0.018);
        arr[i * 3 + 2] = arr[(i - 1) * 3 + 2];
      }
      arr[0] = _pos.x + (Math.random() - 0.5) * spreadScale;
      arr[1] = _pos.y + 0.55 + (Math.random() - 0.5) * 0.25;
      arr[2] = _pos.z + (Math.random() - 0.5) * spreadScale;
      attr.needsUpdate = true;
    }
    const isTouringNow = rideStage !== 'idle';
    const targetTrailSize = magicSwoopTimer > 0 ? 0.78 : isTouringNow ? 0.62 : 0.5;
    trailMat.size = THREE.MathUtils.damp(trailMat.size, targetTrailSize, 4.5, dt);
    trailMat.opacity = THREE.MathUtils.damp(
      trailMat.opacity,
      magicSwoopTimer > 0
        ? 1.0
        : rideStage === 'idle' && phase === 'landed'
          ? 0.3
          : isTouringNow
            ? 0.96
            : 0.88,
      3.5,
      dt,
    );
  }

  // Initialize trail points cleanly at start
  computeOrbitPoint(0, _pos, _tan);
  for (let i = 0; i < trailCount; i++) {
    trailPos[i * 3] = _pos.x;
    trailPos[i * 3 + 1] = _pos.y + 0.4;
    trailPos[i * 3 + 2] = _pos.z;
  }

  let sleighDeerHopTimer = 0;
  let magicSwoopTimer = 0;

  function setScarfAccent(hex: number) {
    passengerScarfMat.color.setHex(hex);
    passengerScarfMat.emissive.setHex(hex).multiplyScalar(0.24);
  }

  function triggerMagicSwoop(): boolean {
    if (rideStage === 'idle') return false;
    magicSwoopTimer = 1.55;
    return true;
  }

  function triggerReindeerHop(): THREE.Vector3 {
    sleighDeerHopTimer = 2.2;
    const out = new THREE.Vector3();
    return getLeadReindeerWorldPos(out);
  }

  function getLeadReindeerWorldPos(out: THREE.Vector3): THREE.Vector3 {
    const lead = reindeerPairs[2] ?? rootGroup;
    lead.getWorldPosition(out);
    out.y += 0.65;
    return out;
  }

  function getWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.copy(rootGroup.position);
  }

  function getPassengerCameraPos(out: THREE.Vector3): THREE.Vector3 {
    out.copy(_seatLocal).applyQuaternion(rootGroup.quaternion).add(rootGroup.position);
    return out;
  }

  function getForwardYawPitch(out: { yaw: number; pitch: number }) {
    const horiz = Math.max(0.001, Math.hypot(_tan.x, _tan.z));
    out.yaw = Math.atan2(-_tan.x, -_tan.z);
    out.pitch = THREE.MathUtils.clamp(Math.atan2(_tan.y, horiz), -0.65, 0.72);
  }

  function getPhase(): SantaFlightPhase {
    return phase;
  }

  function getRideStage(): SleighRideStage {
    return rideStage;
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    group: rootGroup,
    getWorldPosition,
    getPassengerCameraPos,
    getLeadReindeerWorldPos,
    getForwardYawPitch,
    getPhase,
    getRideStage,
    setScarfAccent,
    triggerReindeerHop,
    triggerMagicSwoop,
    startFinalePickup,
    startGiftDropTour,
    ascendToUpperGreeting,
    ascendToStarSummit,
    triggerReturnToPark,
    jumpToRideStage,
    triggerLandingSequence,
    update,
    dispose,
  };
}
