import * as THREE from 'three';
import { CINEMA_THEATER_WORLD_Z } from './buildCinemaTheaterHall';
import type { ProceduralTextures } from './materials';
import type { ResolvedQualityTier, TrainPalaceStage } from './types';

export interface NorthPoleTrainPalaceController {
  getStage: () => TrainPalaceStage;
  setStageTicketChoice: () => void;
  startTrainArrival: () => void;
  boardTrain: () => boolean;
  disembarkAtMovieHall: () => boolean;
  boardReturnTrain: (opts?: { forceFromMovieHall?: boolean }) => boolean;
  disembarkAtPark: () => boolean;
  jumpToMovieHallStopAdmin: () => void;
  resetToInactive: () => void;
  getCameraPos: (out: THREE.Vector3) => void;
  getForwardYawPitch: (out: { yaw: number; pitch: number }) => void;
  getTrainPos: (out: THREE.Vector3) => void;
  getDisembarkDoorPos: (out: THREE.Vector3) => void;
  getParkDisembarkPos: (out: THREE.Vector3) => void;
  isPlayerNearTrainBoard: (pos: THREE.Vector3) => boolean;
  isPlayerNearReturnTrain: (pos: THREE.Vector3) => boolean;
  setVisitorName: (name: string) => void;
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    qualityTier: ResolvedQualityTier,
    cameraPos: THREE.Vector3,
    onChugTick?: (intensity: number) => void,
    onStageChange?: (nextStage: TrainPalaceStage) => void,
    onWhistleCue?: () => void,
  ) => void;
  dispose: () => void;
}

// Pre-allocated math helpers for zero-GC per-frame updates
const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpTan = new THREE.Vector3();
const _tmpSide = new THREE.Vector3();
const _tmpLook = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpUp = new THREE.Vector3(0, 1, 0);
const _tmpColor = new THREE.Color();

// Spatial anchor constants
const TRAIN_STOP_POS = new THREE.Vector3(0, 0, 22.8);
export const MOVIE_HALL_TRAIN_TRACK_X = 12.9;
export const MOVIE_HALL_TRAIN_STOP_Z = CINEMA_THEATER_WORLD_Z + 8.35;
const MOVIE_HALL_STOP_POS = new THREE.Vector3(
  MOVIE_HALL_TRAIN_TRACK_X,
  0,
  MOVIE_HALL_TRAIN_STOP_Z,
);
const MOVIE_HALL_TRACK_END_Z = CINEMA_THEATER_WORLD_Z - 3.6;

function createBannerTexture(title: string, subtitle: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 160);
    grad.addColorStop(0, '#0a1228');
    grad.addColorStop(0.5, '#172554');
    grad.addColorStop(1, '#091022');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accentHex;
    ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(title, 256, 62);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLogCabinWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4a2815';
    ctx.fillRect(0, 0, 256, 256);
    const logs = 8;
    const lh = 256 / logs;
    for (let i = 0; i < logs; i++) {
      const y = i * lh;
      const g = ctx.createLinearGradient(0, y, 0, y + lh);
      g.addColorStop(0, '#361b0c');
      g.addColorStop(0.28, i % 2 === 0 ? '#784426' : '#6c3c21');
      g.addColorStop(0.65, '#593019');
      g.addColorStop(1, '#2b1509');
      ctx.fillStyle = g;
      ctx.fillRect(0, y + 1, 256, lh - 2);
      // Light chinking mortar line between logs
      ctx.fillStyle = 'rgba(226, 204, 178, 0.22)';
      ctx.fillRect(0, y, 256, 2);
    }
    for (let k = 0; k < 60; k++) {
      ctx.fillStyle = k % 2 === 0 ? 'rgba(255, 224, 188, 0.06)' : 'rgba(20, 9, 4, 0.14)';
      ctx.fillRect((k * 37) % 240, (k * 53) % 250, 28, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFrostedWindowPaneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 192);
    // Subtle translucent icy tint across pane center so outside scenery stays crystal clear
    ctx.fillStyle = 'rgba(186, 230, 253, 0.08)';
    ctx.fillRect(0, 0, 256, 192);

    // Delicate frosted ice corner vignettes
    const corners: [number, number][] = [
      [0, 0],
      [256, 0],
      [0, 192],
      [256, 192],
    ];
    for (const [cx, cy] of corners) {
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 74);
      rg.addColorStop(0, 'rgba(224, 242, 254, 0.56)');
      rg.addColorStop(0.5, 'rgba(186, 230, 253, 0.22)');
      rg.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 256, 192);
    }

    // Crisp rim frost border
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 186);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildNorthPoleTrainPalace(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  interactiveObjects: THREE.Object3D[],
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
): NorthPoleTrainPalaceController {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const disposableTextures: THREE.Texture[] = [];

  const rootGroup = new THREE.Group();
  rootGroup.visible = false;
  scene.add(rootGroup);

  const trackAndForestGroup = new THREE.Group();
  rootGroup.add(trackAndForestGroup);

  // =========================================================================
  // 1. Railway Curves (Plaza Station -> Scenic Pine & Cabin Forest -> Movie Hall Platform)
  // =========================================================================
  const arrivalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-36, 0, 22.8),
    new THREE.Vector3(-22, 0, 22.8),
    new THREE.Vector3(-9, 0, 22.8),
    TRAIN_STOP_POS.clone(),
  ]);

  const rideCurve = new THREE.CatmullRomCurve3([
    TRAIN_STOP_POS.clone(),
    new THREE.Vector3(22, 0.2, 22.8),
    new THREE.Vector3(46, 0.9, 10.0),
    new THREE.Vector3(58, 2.0, -32.0),
    new THREE.Vector3(62, 2.8, -90.0),
    new THREE.Vector3(54, 2.5, -152.0),
    new THREE.Vector3(40, 1.6, -214.0),
    new THREE.Vector3(24, 0.65, -266.0),
    new THREE.Vector3(14.8, 0.12, CINEMA_THEATER_WORLD_Z + 26.0),
    new THREE.Vector3(MOVIE_HALL_TRAIN_TRACK_X, 0.0, CINEMA_THEATER_WORLD_Z + 14.5),
    MOVIE_HALL_STOP_POS.clone(),
  ]);

  const tailTrackCurve = new THREE.CatmullRomCurve3([
    MOVIE_HALL_STOP_POS.clone(),
    new THREE.Vector3(MOVIE_HALL_TRAIN_TRACK_X, 0, MOVIE_HALL_TRACK_END_Z),
  ]);

  // Build railway rails & sleepers along arrival + ride + station overrun track
  const fullTrackPoints = [
    ...arrivalCurve.getPoints(28),
    ...rideCurve.getPoints(130).slice(1),
    ...tailTrackCurve.getPoints(8).slice(1),
  ];
  const fullTrackSpline = new THREE.CatmullRomCurve3(fullTrackPoints);

  const railLeftPts: THREE.Vector3[] = [];
  const railRightPts: THREE.Vector3[] = [];
  const bedPts: THREE.Vector3[] = [];
  const railSamples = 160;
  for (let i = 0; i <= railSamples; i++) {
    const u = i / railSamples;
    const p = fullTrackSpline.getPointAt(u);
    const t = fullTrackSpline.getTangentAt(u).normalize();
    const side = new THREE.Vector3().crossVectors(t, _tmpUp).normalize();
    railLeftPts.push(p.clone().addScaledVector(side, 0.72).add(new THREE.Vector3(0, 0.16, 0)));
    railRightPts.push(p.clone().addScaledVector(side, -0.72).add(new THREE.Vector3(0, 0.16, 0)));
    bedPts.push(p.clone().add(new THREE.Vector3(0, 0.04, 0)));
  }

  const railLeftGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railLeftPts), 160, 0.055, 6, false);
  const railRightGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railRightPts), 160, 0.055, 6, false);
  const trackBedGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bedPts), 150, 0.92, 6, false);
  trackBedGeo.scale(1, 0.18, 1);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.78,
    roughness: 0.25,
  });
  const snowBedMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
  });
  const sleeperGeo = new THREE.BoxGeometry(1.9, 0.1, 0.24);
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x452b1a, roughness: 0.9 });
  geometries.push(railLeftGeo, railRightGeo, trackBedGeo, sleeperGeo);
  materials.push(steelMat, snowBedMat, sleeperMat);

  const railLeftMesh = new THREE.Mesh(railLeftGeo, steelMat);
  const railRightMesh = new THREE.Mesh(railRightGeo, steelMat);
  const trackBedMesh = new THREE.Mesh(trackBedGeo, snowBedMat);
  trackAndForestGroup.add(railLeftMesh, railRightMesh, trackBedMesh);

  const sleeperCount = 210;
  const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    const u = i / (sleeperCount - 1);
    fullTrackSpline.getPointAt(u, _tmpVecA);
    fullTrackSpline.getTangentAt(u, _tmpTan).normalize();
    dummy.position.set(_tmpVecA.x, _tmpVecA.y + 0.07, _tmpVecA.z);
    dummy.lookAt(_tmpVecA.x + _tmpTan.x, _tmpVecA.y + _tmpTan.y + 0.07, _tmpVecA.z + _tmpTan.z);
    dummy.updateMatrix();
    sleeperInst.setMatrixAt(i, dummy.matrix);
  }
  sleeperInst.instanceMatrix.needsUpdate = true;
  sleeperInst.computeBoundingSphere();
  trackAndForestGroup.add(sleeperInst);

  // =========================================================================
  // 2. Scenic Wooden Forest Cabins (Log Cottages) & Snow-Dusted Pine Forest
  // =========================================================================
  interface CabinSpot {
    x: number;
    y: number;
    z: number;
    rotY: number;
    scale: number;
    sideSign: number;
  }

  const cabinSpots: CabinSpot[] = [];
  const cabinTotal = 14;
  for (let i = 0; i < cabinTotal; i++) {
    const u = 0.13 + (i / (cabinTotal - 1)) * 0.66;
    rideCurve.getPointAt(u, _tmpVecA);
    rideCurve.getTangentAt(u, _tmpTan).normalize();
    _tmpSide.crossVectors(_tmpTan, _tmpUp).normalize();
    const sideSign = i % 2 === 0 ? 1 : -1;
    const lateralDist = 8.8 + (i % 3) * 1.9;
    const cx = _tmpVecA.x + _tmpSide.x * sideSign * lateralDist;
    const cz = _tmpVecA.z + _tmpSide.z * sideSign * lateralDist;
    const cy = Math.max(0, _tmpVecA.y - 0.5 - Math.max(0, (lateralDist - 6.8) * 0.12));
    // Angle cabin porch gently toward the passing train tracks
    const rotY = Math.atan2(-_tmpSide.x * sideSign, -_tmpSide.z * sideSign) + ((i % 3) - 1) * 0.18;
    const scale = 0.92 + (i % 3) * 0.08;
    cabinSpots.push({ x: cx, y: cy, z: cz, rotY, scale, sideSign });
  }

  // Snow-Dusted Pine Forest (cleared neatly around cabin footprints and Movie Hall plaza)
  const forestPineCount = 210;
  const fTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7);
  const fLowGeo = new THREE.ConeGeometry(1.75, 3.6, 8);
  const fTopGeo = new THREE.ConeGeometry(1.2, 2.9, 8);
  const fSnowGeo = new THREE.ConeGeometry(0.75, 1.5, 8);
  const fTrunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2316, roughness: 0.92 });
  const fLeafMat = new THREE.MeshStandardMaterial({ color: 0x0d4434, roughness: 0.85 });
  const fSnowMat = new THREE.MeshStandardMaterial({ color: 0xe8f3ff, roughness: 0.72 });
  geometries.push(fTrunkGeo, fLowGeo, fTopGeo, fSnowGeo);
  materials.push(fTrunkMat, fLeafMat, fSnowMat);

  const fTrunkInst = new THREE.InstancedMesh(fTrunkGeo, fTrunkMat, forestPineCount);
  const fLowInst = new THREE.InstancedMesh(fLowGeo, fLeafMat, forestPineCount);
  const fTopInst = new THREE.InstancedMesh(fTopGeo, fLeafMat, forestPineCount);
  const fSnowInst = new THREE.InstancedMesh(fSnowGeo, fSnowMat, forestPineCount);

  for (let i = 0; i < forestPineCount; i++) {
    const u = 0.1 + ((i * 0.6180339887) % 1) * 0.76;
    rideCurve.getPointAt(u, _tmpVecA);
    rideCurve.getTangentAt(u, _tmpTan).normalize();
    _tmpSide.crossVectors(_tmpTan, _tmpUp).normalize();
    const sideSign = i % 2 === 0 ? 1 : -1;
    let lateralMag = 4.6 + ((i * 7) % 16) * 1.15;
    let px = _tmpVecA.x + _tmpSide.x * lateralMag * sideSign;
    let pz = _tmpVecA.z + _tmpSide.z * lateralMag * sideSign;

    // Keep pine trees cleanly outside every wooden cabin clearing & Movie Hall plaza
    for (let c = 0; c < cabinSpots.length; c++) {
      const cb = cabinSpots[c];
      const dx = px - cb.x;
      const dz = pz - cb.z;
      if (dx * dx + dz * dz < 5.2 * 5.2) {
        lateralMag += 5.4;
        px = _tmpVecA.x + _tmpSide.x * lateralMag * sideSign;
        pz = _tmpVecA.z + _tmpSide.z * lateralMag * sideSign;
      }
    }
    if (pz < CINEMA_THEATER_WORLD_Z + 32 && px > -22 && px < 19) {
      px = 20 + (i % 7) * 1.4;
    }

    const py = Math.max(0, _tmpVecA.y - 0.6 - Math.max(0, (lateralMag - 6) * 0.16));
    const sc = 0.85 + (i % 6) * 0.16;

    dummy.rotation.set(0, i * 0.85, 0);
    dummy.scale.set(sc, sc, sc);

    dummy.position.set(px, py + 1.1 * sc, pz);
    dummy.updateMatrix();
    fTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, py + 2.9 * sc, pz);
    dummy.updateMatrix();
    fLowInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, py + 4.7 * sc, pz);
    dummy.updateMatrix();
    fTopInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, py + 5.7 * sc, pz);
    dummy.updateMatrix();
    fSnowInst.setMatrixAt(i, dummy.matrix);

    _tmpColor.setHex(i % 3 === 0 ? 0x0f513d : i % 3 === 1 ? 0x0a3d2f : 0x134e3e);
    fLowInst.setColorAt(i, _tmpColor);
    fTopInst.setColorAt(i, _tmpColor);
  }
  [fTrunkInst, fLowInst, fTopInst, fSnowInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    trackAndForestGroup.add(inst);
  });

  // Build the 14 Rustic Wooden Forest Cabins with InstancedMesh (14 draw calls total!)
  const logCabinTex = createLogCabinWallTexture();
  disposableTextures.push(logCabinTex);

  const cabinDeckGeo = new THREE.BoxGeometry(4.4, 0.55, 5.1);
  const cabinWallGeo = new THREE.BoxGeometry(3.6, 2.3, 3.6);

  const gableRoofShape = new THREE.Shape();
  gableRoofShape.moveTo(-2.3, 0);
  gableRoofShape.lineTo(0, 1.55);
  gableRoofShape.lineTo(2.3, 0);
  gableRoofShape.closePath();
  const cabinRoofWoodGeo = new THREE.ExtrudeGeometry(gableRoofShape, {
    depth: 5.1,
    bevelEnabled: false,
  });
  cabinRoofWoodGeo.translate(0, 0, -2.25);

  const gableSnowShape = new THREE.Shape();
  gableSnowShape.moveTo(-2.42, 0.04);
  gableSnowShape.lineTo(0, 1.72);
  gableSnowShape.lineTo(2.42, 0.04);
  gableSnowShape.lineTo(2.26, -0.06);
  gableSnowShape.lineTo(0, 1.52);
  gableSnowShape.lineTo(-2.26, -0.06);
  gableSnowShape.closePath();
  const cabinRoofSnowGeo = new THREE.ExtrudeGeometry(gableSnowShape, {
    depth: 5.28,
    bevelEnabled: false,
  });
  cabinRoofSnowGeo.translate(0, 0, -2.34);

  const cabinChimneyGeo = new THREE.BoxGeometry(0.56, 1.55, 0.56);
  const cabinPostGeo = new THREE.CylinderGeometry(0.085, 0.1, 2.2, 7);
  const cabinDoorGeo = new THREE.BoxGeometry(0.84, 1.58, 0.12);
  const cabinWreathGeo = new THREE.TorusGeometry(0.22, 0.065, 6, 14);
  const cabinWinGeo = new THREE.BoxGeometry(0.68, 0.72, 0.1);
  const cabinFirewoodGeo = new THREE.BoxGeometry(0.95, 0.52, 0.55);
  const cabinFencePostGeo = new THREE.BoxGeometry(0.11, 0.72, 0.11);
  const cabinFenceRailGeo = new THREE.BoxGeometry(1.55, 0.09, 0.07);
  const cabinSnowGlowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  cabinSnowGlowGeo.rotateX(-Math.PI / 2);

  const cabinDeckMat = new THREE.MeshStandardMaterial({ color: 0x3f2416, roughness: 0.9 });
  const cabinWallMat = new THREE.MeshStandardMaterial({ map: logCabinTex, roughness: 0.86 });
  const cabinRoofWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.88 });
  const cabinChimneyMat = new THREE.MeshStandardMaterial({
    map: textures.castleStoneAlbedo,
    color: 0x94a3b8,
    roughness: 0.86,
  });
  const cabinDoorMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 });
  const cabinWreathMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25,
    roughness: 0.7,
  });
  const cabinWinMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  const cabinFirewoodMat = new THREE.MeshStandardMaterial({
    map: textures.barkAlbedo,
    color: 0x92400e,
    roughness: 0.92,
  });
  const cabinSnowGlowMat = new THREE.MeshBasicMaterial({
    map: textures.glowHaloSprite,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  geometries.push(
    cabinDeckGeo,
    cabinWallGeo,
    cabinRoofWoodGeo,
    cabinRoofSnowGeo,
    cabinChimneyGeo,
    cabinPostGeo,
    cabinDoorGeo,
    cabinWreathGeo,
    cabinWinGeo,
    cabinFirewoodGeo,
    cabinFencePostGeo,
    cabinFenceRailGeo,
    cabinSnowGlowGeo,
  );
  materials.push(
    cabinDeckMat,
    cabinWallMat,
    cabinRoofWoodMat,
    cabinChimneyMat,
    cabinDoorMat,
    cabinWreathMat,
    cabinWinMat,
    cabinFirewoodMat,
    cabinSnowGlowMat,
  );

  const cabinDeckInst = new THREE.InstancedMesh(cabinDeckGeo, cabinDeckMat, cabinTotal);
  const cabinWallInst = new THREE.InstancedMesh(cabinWallGeo, cabinWallMat, cabinTotal);
  const cabinRoofWoodInst = new THREE.InstancedMesh(cabinRoofWoodGeo, cabinRoofWoodMat, cabinTotal);
  const cabinRoofSnowInst = new THREE.InstancedMesh(cabinRoofSnowGeo, fSnowMat, cabinTotal);
  const cabinChimneyInst = new THREE.InstancedMesh(cabinChimneyGeo, cabinChimneyMat, cabinTotal);
  const cabinDoorInst = new THREE.InstancedMesh(cabinDoorGeo, cabinDoorMat, cabinTotal);
  const cabinWreathInst = new THREE.InstancedMesh(cabinWreathGeo, cabinWreathMat, cabinTotal);
  const cabinFirewoodInst = new THREE.InstancedMesh(cabinFirewoodGeo, cabinFirewoodMat, cabinTotal);
  const cabinSnowGlowInst = new THREE.InstancedMesh(cabinSnowGlowGeo, cabinSnowGlowMat, cabinTotal);
  const cabinPostInst = new THREE.InstancedMesh(cabinPostGeo, cabinDeckMat, cabinTotal * 2);
  const cabinWinInst = new THREE.InstancedMesh(cabinWinGeo, cabinWinMat, cabinTotal * 6);
  const cabinFencePostInst = new THREE.InstancedMesh(cabinFencePostGeo, cabinDeckMat, cabinTotal * 4);
  const cabinFenceRailInst = new THREE.InstancedMesh(cabinFenceRailGeo, cabinDeckMat, cabinTotal * 4);

  // Trail lanterns leading from trackside toward each cabin porch (28 lanterns)
  const cabinLanternCount = cabinTotal * 2;
  const cLanternPoleGeo = new THREE.CylinderGeometry(0.045, 0.06, 1.55, 6);
  const cLanternOrbGeo = new THREE.SphereGeometry(0.14, 8, 6);
  geometries.push(cLanternPoleGeo, cLanternOrbGeo);

  const cabinHelperObj = new THREE.Object3D();
  const cabinChildObj = new THREE.Object3D();
  const cabinWorldMat = new THREE.Matrix4();
  const cabinChimneyTops: THREE.Vector3[] = [];

  const setCabinPartMatrix = (
    inst: THREE.InstancedMesh,
    index: number,
    lx: number,
    ly: number,
    lz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    cabinChildObj.position.set(lx, ly, lz);
    cabinChildObj.rotation.set(rx, ry, rz);
    cabinChildObj.scale.set(sx, sy, sz);
    cabinChildObj.updateMatrix();
    cabinWorldMat.multiplyMatrices(cabinHelperObj.matrix, cabinChildObj.matrix);
    inst.setMatrixAt(index, cabinWorldMat);
  };

  for (let i = 0; i < cabinTotal; i++) {
    const cb = cabinSpots[i];
    cabinHelperObj.position.set(cb.x, cb.y, cb.z);
    cabinHelperObj.rotation.set(0, cb.rotY, 0);
    cabinHelperObj.scale.setScalar(cb.scale);
    cabinHelperObj.updateMatrix();

    // Base & Porch Deck (extends to +Z toward track)
    setCabinPartMatrix(cabinDeckInst, i, 0, 0.25, 0.45);
    // Log-textured Cabin Walls
    setCabinPartMatrix(cabinWallInst, i, 0, 1.65, -0.2);
    // Pitched Gable Roof + Snow Blanket
    setCabinPartMatrix(cabinRoofWoodInst, i, 0, 2.75, 0.2);
    setCabinPartMatrix(cabinRoofSnowInst, i, 0, 2.78, 0.2);
    // Stone Chimney + record world top position for rising smoke
    setCabinPartMatrix(cabinChimneyInst, i, 1.12, 3.85, -0.85);
    _tmpVecA.set(1.12, 4.68, -0.85).applyMatrix4(cabinHelperObj.matrix);
    cabinChimneyTops.push(_tmpVecA.clone());

    // Front Door & Festive Wreath
    setCabinPartMatrix(cabinDoorInst, i, 0, 1.32, 1.62);
    setCabinPartMatrix(cabinWreathInst, i, 0, 1.68, 1.7);

    // Porch Pillars
    setCabinPartMatrix(cabinPostInst, i * 2, -1.75, 1.6, 2.7);
    setCabinPartMatrix(cabinPostInst, i * 2 + 1, 1.75, 1.6, 2.7);

    // Stacked Firewood beside porch
    setCabinPartMatrix(cabinFirewoodInst, i, -1.55, 0.78, 1.95);

    // Soft golden light spill onto surrounding snow
    setCabinPartMatrix(cabinSnowGlowInst, i, 0, 0.08, 1.35);

    // 6 Glowing Golden-Amber Windows (2 front + 2 left + 2 right)
    setCabinPartMatrix(cabinWinInst, i * 6 + 0, -1.08, 1.72, 1.62);
    setCabinPartMatrix(cabinWinInst, i * 6 + 1, 1.08, 1.72, 1.62);
    setCabinPartMatrix(cabinWinInst, i * 6 + 2, 1.82, 1.72, -0.95, 0, Math.PI / 2, 0);
    setCabinPartMatrix(cabinWinInst, i * 6 + 3, 1.82, 1.72, 0.55, 0, Math.PI / 2, 0);
    setCabinPartMatrix(cabinWinInst, i * 6 + 4, -1.82, 1.72, -0.95, 0, Math.PI / 2, 0);
    setCabinPartMatrix(cabinWinInst, i * 6 + 5, -1.82, 1.72, 0.55, 0, Math.PI / 2, 0);

    // Split-rail wooden fence flanking snowy porch yard
    const fencePosts: [number, number][] = [
      [-2.35, 3.2],
      [-0.95, 3.2],
      [0.95, 3.2],
      [2.35, 3.2],
    ];
    fencePosts.forEach(([fx, fz], fIdx) => {
      setCabinPartMatrix(cabinFencePostInst, i * 4 + fIdx, fx, 0.55, fz);
    });
    setCabinPartMatrix(cabinFenceRailInst, i * 4 + 0, -1.65, 0.76, 3.2);
    setCabinPartMatrix(cabinFenceRailInst, i * 4 + 1, -1.65, 0.52, 3.2);
    setCabinPartMatrix(cabinFenceRailInst, i * 4 + 2, 1.65, 0.76, 3.2);
    setCabinPartMatrix(cabinFenceRailInst, i * 4 + 3, 1.65, 0.52, 3.2);
  }

  [
    cabinDeckInst,
    cabinWallInst,
    cabinRoofWoodInst,
    cabinRoofSnowInst,
    cabinChimneyInst,
    cabinDoorInst,
    cabinWreathInst,
    cabinFirewoodInst,
    cabinSnowGlowInst,
    cabinPostInst,
    cabinWinInst,
    cabinFencePostInst,
    cabinFenceRailInst,
  ].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    trackAndForestGroup.add(inst);
  });

  // Trailside Lantern Posts along rideCurve + 28 Cabin Approach Lanterns (combined into 1 pair of InstancedMeshes!)
  const lanternPostCount = 44;
  const totalLanterns = lanternPostCount + cabinLanternCount;
  const postPoleGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.3, 6);
  const postOrbGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const postPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.45 });
  const postOrbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.85,
  });
  geometries.push(postPoleGeo, postOrbGeo);
  materials.push(postPoleMat, postOrbMat);

  const postPoleInst = new THREE.InstancedMesh(postPoleGeo, postPoleMat, totalLanterns);
  const postOrbInst = new THREE.InstancedMesh(postOrbGeo, postOrbMat, totalLanterns);
  for (let i = 0; i < lanternPostCount; i++) {
    const u = 0.04 + (i / (lanternPostCount - 1)) * 0.94;
    rideCurve.getPointAt(u, _tmpVecA);
    rideCurve.getTangentAt(u, _tmpTan).normalize();
    _tmpSide.crossVectors(_tmpTan, _tmpUp).normalize();
    const lat = (i % 2 === 0 ? 1 : -1) * 2.55;
    const lx = _tmpVecA.x + _tmpSide.x * lat;
    const lz = _tmpVecA.z + _tmpSide.z * lat;

    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(lx, _tmpVecA.y + 1.15, lz);
    dummy.updateMatrix();
    postPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, _tmpVecA.y + 2.35, lz);
    dummy.updateMatrix();
    postOrbInst.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < cabinTotal; i++) {
    const cb = cabinSpots[i];
    cabinHelperObj.position.set(cb.x, cb.y, cb.z);
    cabinHelperObj.rotation.set(0, cb.rotY, 0);
    cabinHelperObj.scale.setScalar(cb.scale);
    cabinHelperObj.updateMatrix();

    for (let s = 0; s < 2; s++) {
      const idx = lanternPostCount + i * 2 + s;
      const lx = s === 0 ? -0.78 : 0.78;
      const lz = 3.85;
      _tmpVecA.set(lx, 0.8, lz).applyMatrix4(cabinHelperObj.matrix);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.75, 0.72, 0.75);
      dummy.position.copy(_tmpVecA);
      dummy.updateMatrix();
      postPoleInst.setMatrixAt(idx, dummy.matrix);

      _tmpVecA.set(lx, 1.65, lz).applyMatrix4(cabinHelperObj.matrix);
      dummy.scale.setScalar(0.8);
      dummy.position.copy(_tmpVecA);
      dummy.updateMatrix();
      postOrbInst.setMatrixAt(idx, dummy.matrix);
    }
  }
  [postPoleInst, postOrbInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    trackAndForestGroup.add(inst);
  });

  // Pooled Chimney Smoke Wisps rising from all 14 Cabins (1 draw call)
  const smokePerCabin = 6;
  const cabinSmokeCount = cabinTotal * smokePerCabin;
  const cabinSmokePos = new Float32Array(cabinSmokeCount * 3);
  const cabinSmokeAge = new Float32Array(cabinSmokeCount);
  for (let i = 0; i < cabinSmokeCount; i++) {
    const cbIdx = Math.floor(i / smokePerCabin);
    const top = cabinChimneyTops[cbIdx];
    const age = (i % smokePerCabin) / smokePerCabin;
    cabinSmokeAge[i] = age;
    cabinSmokePos[i * 3] = top.x;
    cabinSmokePos[i * 3 + 1] = top.y + age * 4.2;
    cabinSmokePos[i * 3 + 2] = top.z;
  }
  const cabinSmokeGeo = new THREE.BufferGeometry();
  cabinSmokeGeo.setAttribute('position', new THREE.BufferAttribute(cabinSmokePos, 3));
  const cabinSmokeMat = new THREE.PointsMaterial({
    size: 0.72,
    map: textures.snowflakeSprite,
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  geometries.push(cabinSmokeGeo);
  materials.push(cabinSmokeMat);
  const cabinSmokePoints = new THREE.Points(cabinSmokeGeo, cabinSmokeMat);
  cabinSmokePoints.frustumCulled = false;
  trackAndForestGroup.add(cabinSmokePoints);

  // Festive Illuminated Train Tunnels / Archways straddling rideCurve (#6)
  const tunnelPillarGeo = new THREE.BoxGeometry(0.95, 4.3, 1.35);
  const tunnelArchGeo = new THREE.TorusGeometry(2.75, 0.42, 8, 20, Math.PI);
  const tunnelVaultGeo = new THREE.CylinderGeometry(2.92, 2.92, 11.5, 16, 1, true, 0, Math.PI);
  tunnelVaultGeo.rotateZ(Math.PI / 2);
  tunnelVaultGeo.rotateY(Math.PI / 2);
  const tunnelRibGeo = new THREE.TorusGeometry(2.86, 0.22, 6, 16, Math.PI);
  const tunnelGarlandGeo = new THREE.TorusGeometry(2.62, 0.14, 6, 18, Math.PI);
  const tunnelOrbGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const tunnelVaultMat = new THREE.MeshStandardMaterial({
    map: textures.castleStoneAlbedo,
    color: 0x334155,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const tunnelGarlandMat = new THREE.MeshStandardMaterial({
    color: 0x0f513d,
    roughness: 0.8,
  });
  geometries.push(
    tunnelPillarGeo,
    tunnelArchGeo,
    tunnelVaultGeo,
    tunnelRibGeo,
    tunnelGarlandGeo,
    tunnelOrbGeo,
  );
  materials.push(tunnelVaultMat, tunnelGarlandMat);

  for (const tunnelU of [0.24, 0.72]) {
    rideCurve.getPointAt(tunnelU, _tmpVecA);
    rideCurve.getTangentAt(tunnelU, _tmpTan).normalize();

    const tGroup = new THREE.Group();
    tGroup.position.copy(_tmpVecA);
    tGroup.lookAt(_tmpVecA.x + _tmpTan.x, _tmpVecA.y + _tmpTan.y, _tmpVecA.z + _tmpTan.z);

    // Arched roof stone tunnel barrel
    const vault = new THREE.Mesh(tunnelVaultGeo, tunnelVaultMat);
    vault.position.set(0, 2.2, 0);
    tGroup.add(vault);

    // Entry/exit stone pillars, snow-dusted top arch & hanging warm lanterns (5.5m wide clear span)
    for (const zOff of [-5.6, 0, 5.6]) {
      const pL = new THREE.Mesh(tunnelPillarGeo, cabinChimneyMat);
      pL.position.set(-2.75, 2.15, zOff);
      const pR = new THREE.Mesh(tunnelPillarGeo, cabinChimneyMat);
      pR.position.set(2.75, 2.15, zOff);
      tGroup.add(pL, pR);

      const arch = new THREE.Mesh(
        Math.abs(zOff) > 1 ? tunnelArchGeo : tunnelRibGeo,
        Math.abs(zOff) > 1 ? fSnowMat : cabinDeckMat,
      );
      arch.position.set(0, 3.15, zOff);
      tGroup.add(arch);

      if (Math.abs(zOff) > 1) {
        const garland = new THREE.Mesh(tunnelGarlandGeo, tunnelGarlandMat);
        garland.position.set(0, 3.1, zOff + (zOff > 0 ? 0.3 : -0.3));
        tGroup.add(garland);
      }

      const orbL = new THREE.Mesh(tunnelOrbGeo, postOrbMat);
      orbL.position.set(-2.28, 3.55, zOff);
      const orbR = new THREE.Mesh(tunnelOrbGeo, postOrbMat);
      orbR.position.set(2.28, 3.55, zOff);
      const orbTop = new THREE.Mesh(tunnelOrbGeo, postOrbMat);
      orbTop.position.set(0, 5.45, zOff);
      tGroup.add(orbL, orbR, orbTop);
    }

    trackAndForestGroup.add(tGroup);
  }

  // =========================================================================
  // 3. Movie Hall Approach Station Banner & Railway Track End Bumper
  // =========================================================================
  const stationArchGroup = new THREE.Group();
  stationArchGroup.position.set(MOVIE_HALL_TRAIN_TRACK_X, 0, CINEMA_THEATER_WORLD_Z + 22.0);
  trackAndForestGroup.add(stationArchGroup);

  const stPostGeo = new THREE.CylinderGeometry(0.14, 0.18, 4.6, 10);
  const stPostMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.72,
    roughness: 0.28,
  });
  const stSignGeo = new THREE.BoxGeometry(4.4, 1.15, 0.24);
  const stBannerTex = createBannerTexture(
    'MOVIE HALL STOP',
    'DIRECT NORTH POLE EXPRESS ARRIVAL',
    '#fbbf24',
  );
  const stSignMat = new THREE.MeshBasicMaterial({ map: stBannerTex });
  disposableTextures.push(stBannerTex);

  const bumperTimberGeo = new THREE.BoxGeometry(2.3, 0.72, 0.55);
  const bumperPlateGeo = new THREE.BoxGeometry(1.9, 0.36, 0.16);
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 });
  geometries.push(stPostGeo, stSignGeo, bumperTimberGeo, bumperPlateGeo);
  materials.push(stPostMat, stSignMat, bumperMat);

  const stPostL = new THREE.Mesh(stPostGeo, stPostMat);
  stPostL.position.set(-2.05, 2.3, 0);
  const stPostR = new THREE.Mesh(stPostGeo, stPostMat);
  stPostR.position.set(2.05, 2.3, 0);
  const stSign = new THREE.Mesh(stSignGeo, stSignMat);
  stSign.position.set(0, 4.35, 0);
  stationArchGroup.add(stPostL, stPostR, stSign);

  const trackBumper = new THREE.Mesh(bumperTimberGeo, bumperMat);
  trackBumper.position.set(MOVIE_HALL_TRAIN_TRACK_X, 0.42, MOVIE_HALL_TRACK_END_Z);
  const trackBumperGold = new THREE.Mesh(bumperPlateGeo, stPostMat);
  trackBumperGold.position.set(MOVIE_HALL_TRAIN_TRACK_X, 0.45, MOVIE_HALL_TRACK_END_Z + 0.3);
  trackAndForestGroup.add(trackBumper, trackBumperGold);

  // =========================================================================
  // 4. Grand North Pole Express Train (Locomotive + VIP Coach)
  // =========================================================================
  const trainGroup = new THREE.Group();
  rootGroup.add(trainGroup);

  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.28 });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.4,
    roughness: 0.26,
    metalness: 0.78,
  });
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52, metalness: 0.65 });
  const emeraldCoachMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.38, metalness: 0.22 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.55,
    roughness: 0.15,
  });

  // Train local orientation: forward is +Z so lookAt along spline tangent works directly
  const chassisGeo = new THREE.BoxGeometry(2.35, 0.42, 6.2);
  const boilerGeo = new THREE.CylinderGeometry(0.92, 0.92, 3.6, 16);
  const noseConeGeo = new THREE.CylinderGeometry(0.75, 0.92, 0.35, 16);
  const stackGeo = new THREE.CylinderGeometry(0.32, 0.22, 1.25, 12);
  const cabGeo = new THREE.BoxGeometry(2.28, 2.25, 2.2);
  const roofArchGeo = new THREE.BoxGeometry(2.5, 0.22, 2.45);
  const cowcatcherGeo = new THREE.ConeGeometry(1.15, 1.1, 4);
  const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.2, 14);
  const headlightGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.25, 12);

  geometries.push(
    chassisGeo,
    boilerGeo,
    noseConeGeo,
    stackGeo,
    cabGeo,
    roofArchGeo,
    cowcatcherGeo,
    wheelGeo,
    headlightGeo,
  );
  materials.push(crimsonMat, goldTrimMat, chassisMat, emeraldCoachMat, windowGlowMat);

  const locoGroup = new THREE.Group();
  locoGroup.position.set(0, 0, 2.4);
  trainGroup.add(locoGroup);

  const lChassis = new THREE.Mesh(chassisGeo, chassisMat);
  lChassis.position.set(0, 0.68, 0);

  const lBoiler = new THREE.Mesh(boilerGeo, crimsonMat);
  lBoiler.rotation.x = Math.PI * 0.5;
  lBoiler.position.set(0, 1.72, 0.95);

  const lNose = new THREE.Mesh(noseConeGeo, chassisMat);
  lNose.rotation.x = Math.PI * 0.5;
  lNose.position.set(0, 1.72, 2.9);

  const lBand1 = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.055, 8, 20), goldTrimMat);
  lBand1.position.set(0, 1.72, 1.9);
  const lBand2 = new THREE.Mesh(lBand1.geometry, goldTrimMat);
  lBand2.position.set(0, 1.72, 0.3);
  geometries.push(lBand1.geometry);

  const lStack = new THREE.Mesh(stackGeo, chassisMat);
  lStack.position.set(0, 2.85, 2.15);
  const lStackRim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.05, 8, 16), goldTrimMat);
  lStackRim.rotation.x = Math.PI * 0.5;
  lStackRim.position.set(0, 3.45, 2.15);
  geometries.push(lStackRim.geometry);

  const lCab = new THREE.Mesh(cabGeo, crimsonMat);
  lCab.position.set(0, 1.98, -1.85);
  const lRoof = new THREE.Mesh(roofArchGeo, goldTrimMat);
  lRoof.position.set(0, 3.16, -1.85);

  const lCowcatcher = new THREE.Mesh(cowcatcherGeo, goldTrimMat);
  lCowcatcher.rotation.x = Math.PI * 0.5;
  lCowcatcher.rotation.z = Math.PI * 0.25;
  lCowcatcher.position.set(0, 0.55, 3.4);

  const lHeadlight = new THREE.Mesh(headlightGeo, windowGlowMat);
  lHeadlight.rotation.x = Math.PI * 0.5;
  lHeadlight.position.set(0, 2.55, 2.82);

  const headGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.snowflakeSprite,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  materials.push(headGlowSprite.material);
  headGlowSprite.position.set(0, 2.55, 3.05);
  headGlowSprite.scale.set(2.4, 2.4, 1);

  const trainHeadLight = new THREE.PointLight(0xfde047, 16, 26, 1.6);
  trainHeadLight.position.set(0, 2.6, 3.5);

  locoGroup.add(
    lChassis,
    lBoiler,
    lNose,
    lBand1,
    lBand2,
    lStack,
    lStackRim,
    lCab,
    lRoof,
    lCowcatcher,
    lHeadlight,
    headGlowSprite,
    trainHeadLight,
  );

  // Spoked wheels for locomotive + passenger coach
  const trainWheels: THREE.Mesh[] = [];
  const locoWheelZ = [-2.2, -0.4, 1.4, 2.45];
  locoWheelZ.forEach((wz) => {
    [-1.12, 1.12].forEach((wx) => {
      const w = new THREE.Mesh(wheelGeo, goldTrimMat);
      w.rotation.z = Math.PI * 0.5;
      w.position.set(wx, 0.56, wz);
      locoGroup.add(w);
      trainWheels.push(w);
    });
  });

  // Cozy Wooden Interior Passenger Coach coupled behind locomotive
  const coachGroup = new THREE.Group();
  const COACH_BASE_Y = 0;
  const COACH_OFFSET_Z = -3.85;
  coachGroup.position.set(0, COACH_BASE_Y, COACH_OFFSET_Z);
  trainGroup.add(coachGroup);

  const frostedGlassTex = createFrostedWindowPaneTexture();
  disposableTextures.push(frostedGlassTex);

  const coachWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0xb97a52,
    roughness: 0.62,
    metalness: 0.08,
  });
  const coachDarkWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainAlbedo,
    color: 0x6b3b22,
    roughness: 0.68,
    metalness: 0.06,
  });
  const plushVelvetMat = new THREE.MeshStandardMaterial({
    color: 0x9f1239,
    roughness: 0.82,
    metalness: 0.04,
  });
  const frostedGlassMat = new THREE.MeshBasicMaterial({
    map: frostedGlassTex,
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const coachChassisGeo = new THREE.BoxGeometry(2.62, 0.34, 5.85);
  const coachFloorGeo = new THREE.BoxGeometry(2.5, 0.14, 5.65);
  const coachCarpetGeo = new THREE.BoxGeometry(0.86, 0.03, 5.2);
  const coachWainscotGeo = new THREE.BoxGeometry(0.1, 0.56, 5.6);
  const coachSillGeo = new THREE.BoxGeometry(0.15, 0.07, 5.62);
  const coachHeaderGeo = new THREE.BoxGeometry(0.14, 0.34, 5.64);
  const coachMullionGeo = new THREE.BoxGeometry(0.11, 1.12, 0.16);
  const coachBrassTrimGeo = new THREE.BoxGeometry(0.13, 1.1, 0.05);
  const coachPaneGeo = new THREE.PlaneGeometry(1.62, 1.08);
  const coachRoofSlabGeo = new THREE.BoxGeometry(2.72, 0.14, 5.85);
  const coachRoofRibGeo = new THREE.BoxGeometry(2.44, 0.11, 0.12);
  const coachBulkSideGeo = new THREE.BoxGeometry(0.76, 1.98, 0.14);
  const coachBulkCenterTopGeo = new THREE.BoxGeometry(1.06, 0.42, 0.14);
  const coachBulkCenterBotGeo = new THREE.BoxGeometry(1.06, 0.72, 0.14);
  const coachFrontGlassGeo = new THREE.PlaneGeometry(0.96, 0.84);
  const benchSeatGeo = new THREE.BoxGeometry(0.62, 0.2, 4.75);
  const benchBackGeo = new THREE.BoxGeometry(0.14, 0.52, 4.75);
  const benchBaseGeo = new THREE.BoxGeometry(0.56, 0.24, 4.65);
  const armrestGeo = new THREE.BoxGeometry(0.58, 0.07, 0.1);
  const pendantRodGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8);
  const pendantGlobeGeo = new THREE.SphereGeometry(0.11, 12, 10);
  const luggageRailGeo = new THREE.CylinderGeometry(0.022, 0.022, 5.2, 8);
  luggageRailGeo.rotateX(Math.PI * 0.5);

  geometries.push(
    coachChassisGeo,
    coachFloorGeo,
    coachCarpetGeo,
    coachWainscotGeo,
    coachSillGeo,
    coachHeaderGeo,
    coachMullionGeo,
    coachBrassTrimGeo,
    coachPaneGeo,
    coachRoofSlabGeo,
    coachRoofRibGeo,
    coachBulkSideGeo,
    coachBulkCenterTopGeo,
    coachBulkCenterBotGeo,
    coachFrontGlassGeo,
    benchSeatGeo,
    benchBackGeo,
    benchBaseGeo,
    armrestGeo,
    pendantRodGeo,
    pendantGlobeGeo,
    luggageRailGeo,
  );
  materials.push(coachWoodMat, coachDarkWoodMat, plushVelvetMat, frostedGlassMat);

  // Chassis & Warm Timber Floor + Velvet Carpet Runner
  const cChassis = new THREE.Mesh(coachChassisGeo, chassisMat);
  cChassis.position.set(0, 0.62, 0);
  const cFloor = new THREE.Mesh(coachFloorGeo, coachDarkWoodMat);
  cFloor.position.set(0, 0.84, 0);
  const cCarpet = new THREE.Mesh(coachCarpetGeo, plushVelvetMat);
  cCarpet.position.set(0, 0.92, 0);
  coachGroup.add(cChassis, cFloor, cCarpet);

  // Left (+X) & Right (-X) Wood-Paneled Walls, Framed Panoramic Windows & Frosted-Corner Glass
  for (const side of [-1, 1]) {
    const wallX = side * 1.24;
    const wainscot = new THREE.Mesh(coachWainscotGeo, emeraldCoachMat);
    wainscot.position.set(wallX, 1.14, 0);
    const innerPanel = new THREE.Mesh(coachWainscotGeo, coachWoodMat);
    innerPanel.position.set(side * 1.19, 1.14, 0);
    const sill = new THREE.Mesh(coachSillGeo, coachDarkWoodMat);
    sill.position.set(wallX, 1.43, 0);
    const header = new THREE.Mesh(coachHeaderGeo, coachDarkWoodMat);
    header.position.set(wallX, 2.68, 0);
    const brassRail = new THREE.Mesh(luggageRailGeo, goldTrimMat);
    brassRail.position.set(side * 1.04, 2.52, 0);

    coachGroup.add(wainscot, innerPanel, sill, header, brassRail);

    // 4 Vertical Mullions creating 3 wide framed window bays per side (z = -1.78, 0, +1.78)
    for (const mz of [-2.68, -0.89, 0.89, 2.68]) {
      const mullion = new THREE.Mesh(coachMullionGeo, coachDarkWoodMat);
      mullion.position.set(wallX, 1.98, mz);
      const brassStrip = new THREE.Mesh(coachBrassTrimGeo, goldTrimMat);
      brassStrip.position.set(side * 1.21, 1.98, mz);
      coachGroup.add(mullion, brassStrip);
    }

    // Clear frosted-corner glass panes in each of the 3 bays
    for (const bz of [-1.785, 0, 1.785]) {
      const pane = new THREE.Mesh(coachPaneGeo, frostedGlassMat);
      pane.rotation.y = Math.PI * 0.5;
      pane.position.set(wallX, 1.98, bz);
      pane.renderOrder = 4;
      coachGroup.add(pane);
    }

    // Plush Crimson Velvet & Oak Passenger Benches along both sides
    const bBase = new THREE.Mesh(benchBaseGeo, coachDarkWoodMat);
    bBase.position.set(side * 0.86, 1.0, 0);
    const bSeat = new THREE.Mesh(benchSeatGeo, plushVelvetMat);
    bSeat.position.set(side * 0.84, 1.2, 0);
    const bBack = new THREE.Mesh(benchBackGeo, plushVelvetMat);
    bBack.position.set(side * 1.1, 1.45, 0);
    coachGroup.add(bBase, bSeat, bBack);

    for (const az of [-2.32, -0.78, 0.78, 2.32]) {
      const arm = new THREE.Mesh(armrestGeo, coachWoodMat);
      arm.position.set(side * 0.86, 1.38, az);
      coachGroup.add(arm);
    }
  }

  // Arched Wooden Ceiling & Oak Cross-Ribs
  const cCeiling = new THREE.Mesh(coachRoofSlabGeo, coachDarkWoodMat);
  cCeiling.position.set(0, 2.88, 0);
  const cRoofTrim = new THREE.Mesh(coachRoofSlabGeo, goldTrimMat);
  cRoofTrim.scale.set(1.02, 0.45, 1.01);
  cRoofTrim.position.set(0, 2.97, 0);
  coachGroup.add(cCeiling, cRoofTrim);

  for (const rz of [-2.4, -0.89, 0.89, 2.4]) {
    const rib = new THREE.Mesh(coachRoofRibGeo, coachWoodMat);
    rib.position.set(0, 2.78, rz);
    coachGroup.add(rib);
  }

  // Front (+2.78) & Rear (-2.78) Bulkheads with Framed Brass Observation Windows
  for (const bz of [-2.78, 2.78]) {
    const leftBulk = new THREE.Mesh(coachBulkSideGeo, coachWoodMat);
    leftBulk.position.set(-0.88, 1.88, bz);
    const rightBulk = new THREE.Mesh(coachBulkSideGeo, coachWoodMat);
    rightBulk.position.set(0.88, 1.88, bz);
    const topBulk = new THREE.Mesh(coachBulkCenterTopGeo, coachWoodMat);
    topBulk.position.set(0, 2.66, bz);
    const botBulk = new THREE.Mesh(coachBulkCenterBotGeo, coachWoodMat);
    botBulk.position.set(0, 1.26, bz);
    const centerPane = new THREE.Mesh(coachFrontGlassGeo, frostedGlassMat);
    centerPane.position.set(0, 2.04, bz);
    centerPane.renderOrder = 4;
    coachGroup.add(leftBulk, rightBulk, topBulk, botBulk, centerPane);
  }

  // Warm Hanging Brass Pendant Lanterns inside Carriage + 1 Pooled Interior Light
  for (const lz of [-1.15, 1.15]) {
    const rod = new THREE.Mesh(pendantRodGeo, goldTrimMat);
    rod.position.set(0, 2.7, lz);
    const globe = new THREE.Mesh(pendantGlobeGeo, windowGlowMat);
    globe.position.set(0, 2.54, lz);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowHaloSprite,
        color: 0xfef08a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    materials.push(halo.material);
    halo.position.set(0, 2.54, lz);
    halo.scale.set(0.95, 0.95, 1);
    coachGroup.add(rod, globe, halo);
  }

  const coachInteriorLight = new THREE.PointLight(0xfbbf24, 0, 9.5, 1.5);
  coachInteriorLight.position.set(0, 2.45, 0);
  coachGroup.add(coachInteriorLight);

  // Exterior "NORTH POLE EXPRESS" Plaques on Carriage Sides
  const coachSignGeo = new THREE.BoxGeometry(2.6, 0.44, 0.08);
  const coachTex = createBannerTexture('NORTH POLE EXPRESS', 'COZY WINDOW CARRIAGE', '#fbbf24');
  const coachSignMat = new THREE.MeshBasicMaterial({ map: coachTex });
  disposableTextures.push(coachTex);
  geometries.push(coachSignGeo);
  materials.push(coachSignMat);
  const cSignL = new THREE.Mesh(coachSignGeo, coachSignMat);
  cSignL.rotation.y = Math.PI * 0.5;
  cSignL.position.set(1.31, 1.15, 0);
  const cSignR = new THREE.Mesh(coachSignGeo, coachSignMat);
  cSignR.rotation.y = -Math.PI * 0.5;
  cSignR.position.set(-1.31, 1.15, 0);
  coachGroup.add(cSignL, cSignR);

  [-1.9, 1.9].forEach((wz) => {
    [-1.12, 1.12].forEach((wx) => {
      const w = new THREE.Mesh(wheelGeo, goldTrimMat);
      w.rotation.z = Math.PI * 0.5;
      w.position.set(wx, 0.56, wz);
      coachGroup.add(w);
      trainWheels.push(w);
    });
  });

  // Mark exterior/structural coach meshes interactive (keep glass panes excluded from raycast interference)
  coachGroup.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && mesh.material !== frostedGlassMat) {
      mesh.userData = { interactiveType: 'north-pole-train' };
      interactiveObjects.push(mesh);
    }
  });

  // Pooled Locomotive Chimney Steam Particles
  const steamCount = 34;
  const steamPos = new Float32Array(steamCount * 3);
  const steamVel = new Float32Array(steamCount * 3);
  const steamAge = new Float32Array(steamCount);
  for (let i = 0; i < steamCount; i++) {
    steamAge[i] = (i / steamCount) * 1.6;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = new THREE.PointsMaterial({
    size: 0.95,
    map: textures.snowflakeSprite,
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  geometries.push(steamGeo);
  materials.push(steamMat);
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  steamPoints.frustumCulled = false;
  rootGroup.add(steamPoints);

  // =========================================================================
  // 5. State Machine & Animation Update Loop (Direct to Movie Hall)
  // =========================================================================
  let stage: TrainPalaceStage = 'inactive';
  let stageProgress = 0; // 0..1 progress for timed animations
  let arrivalWaitBellDone = false;
  let lastChugDist = 0;
  let wheelAngle = 0;
  let totalTrainDist = 0;
  let midRideWhistleFired = false;
  let visitorDisplayName = '';

  const currentTrainPos = new THREE.Vector3(-36, 0, 22.8);
  const currentTrainLook = new THREE.Vector3(-30, 0, 22.8);
  const currentCameraPos = new THREE.Vector3(0, 1.72, 14.5);
  const currentForwardYawPitch = { yaw: 0, pitch: 0 };

  function orientTrainAlong(pos: THREE.Vector3, lookPos: THREE.Vector3) {
    trainGroup.position.copy(pos);
    trainGroup.lookAt(lookPos);
  }

  function setStageTicketChoice() {
    stage = 'ticket_choice';
    rootGroup.visible = false;
  }

  function startTrainArrival() {
    stage = 'train_arriving';
    stageProgress = 0;
    arrivalWaitBellDone = false;
    lastChugDist = 0;
    totalTrainDist = 0;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    arrivalCurve.getPointAt(0, currentTrainPos);
    arrivalCurve.getTangentAt(0, _tmpTan);
    currentTrainLook.copy(currentTrainPos).add(_tmpTan);
    orientTrainAlong(currentTrainPos, currentTrainLook);
  }

  function boardTrain(): boolean {
    if (stage !== 'train_waiting' && stage !== 'train_arriving' && stage !== 'park_docked') {
      return false;
    }
    stage = 'train_ride';
    stageProgress = 0;
    lastChugDist = 0;
    midRideWhistleFired = false;
    coachGroup.position.y = COACH_BASE_Y;
    coachGroup.rotation.z = 0;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    rideCurve.getPointAt(0, currentTrainPos);
    rideCurve.getTangentAt(0, _tmpTan).normalize();
    currentTrainLook.copy(currentTrainPos).add(_tmpTan);
    orientTrainAlong(currentTrainPos, currentTrainLook);
    trainGroup.updateMatrixWorld(true);
    currentCameraPos.set(0.44, 1.92, -0.18).applyMatrix4(coachGroup.matrixWorld);
    currentForwardYawPitch.yaw = Math.atan2(-_tmpTan.x, -_tmpTan.z);
    currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
      Math.atan2(_tmpTan.y, Math.hypot(_tmpTan.x, _tmpTan.z)) - 0.02,
      -0.36,
      0.44,
    );
    return true;
  }

  function disembarkAtMovieHall(): boolean {
    if (stage !== 'movie_hall_stop' && !(stage === 'train_ride' && stageProgress >= 0.85)) {
      return false;
    }
    stage = 'movie_hall_docked';
    stageProgress = 1;
    coachGroup.position.y = COACH_BASE_Y;
    coachGroup.rotation.z = 0;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    rideCurve.getPointAt(1, currentTrainPos);
    rideCurve.getTangentAt(1, _tmpTan).normalize();
    currentTrainLook.copy(currentTrainPos).add(_tmpTan);
    orientTrainAlong(currentTrainPos, currentTrainLook);
    trainGroup.updateMatrixWorld(true);
    return true;
  }

  function boardReturnTrain(opts?: { forceFromMovieHall?: boolean }): boolean {
    const canBoard =
      stage === 'movie_hall_docked' ||
      stage === 'movie_hall_stop' ||
      Boolean(opts?.forceFromMovieHall);
    if (!canBoard) return false;
    stage = 'train_return_ride';
    stageProgress = 0;
    lastChugDist = 0;
    midRideWhistleFired = false;
    coachGroup.position.y = COACH_BASE_Y;
    coachGroup.rotation.z = 0;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    rideCurve.getPointAt(1, currentTrainPos);
    rideCurve.getTangentAt(1, _tmpTan).normalize();
    currentTrainLook.copy(currentTrainPos).add(_tmpTan);
    orientTrainAlong(currentTrainPos, currentTrainLook);
    trainGroup.updateMatrixWorld(true);
    currentCameraPos.set(0.44, 1.92, -0.18).applyMatrix4(coachGroup.matrixWorld);
    _tmpVecB.copy(_tmpTan).negate();
    currentForwardYawPitch.yaw = Math.atan2(-_tmpVecB.x, -_tmpVecB.z);
    currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
      Math.atan2(_tmpVecB.y, Math.hypot(_tmpVecB.x, _tmpVecB.z)) - 0.02,
      -0.36,
      0.44,
    );
    return true;
  }

  function disembarkAtPark(): boolean {
    if (stage !== 'park_return_stop' && !(stage === 'train_return_ride' && stageProgress >= 0.85)) {
      return false;
    }
    stage = 'park_docked';
    stageProgress = 1;
    coachGroup.position.y = COACH_BASE_Y;
    coachGroup.rotation.z = 0;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    rideCurve.getPointAt(0, currentTrainPos);
    rideCurve.getTangentAt(0, _tmpTan).normalize();
    currentTrainLook.copy(currentTrainPos).add(_tmpTan);
    orientTrainAlong(currentTrainPos, currentTrainLook);
    trainGroup.updateMatrixWorld(true);
    return true;
  }

  function jumpToMovieHallStopAdmin() {
    stage = 'movie_hall_stop';
    stageProgress = 1;
    coachGroup.position.y = COACH_BASE_Y;
    coachGroup.rotation.z = 0;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    rideCurve.getPointAt(1, currentTrainPos);
    rideCurve.getTangentAt(1, _tmpTan).normalize();
    currentTrainLook.copy(currentTrainPos).add(_tmpTan);
    orientTrainAlong(currentTrainPos, currentTrainLook);
    trainGroup.updateMatrixWorld(true);
    currentCameraPos.set(0.44, 1.92, -0.18).applyMatrix4(coachGroup.matrixWorld);
    currentForwardYawPitch.yaw = Math.atan2(-_tmpTan.x, -_tmpTan.z);
    currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
      Math.atan2(_tmpTan.y, Math.hypot(_tmpTan.x, _tmpTan.z)) - 0.02,
      -0.36,
      0.44,
    );
  }

  function resetToInactive() {
    stage = 'inactive';
    stageProgress = 0;
    coachGroup.position.y = COACH_BASE_Y;
    coachGroup.rotation.z = 0;
    rootGroup.visible = false;
  }

  function getCameraPos(out: THREE.Vector3) {
    out.copy(currentCameraPos);
  }

  function getForwardYawPitch(out: { yaw: number; pitch: number }) {
    out.yaw = currentForwardYawPitch.yaw;
    out.pitch = currentForwardYawPitch.pitch;
  }

  function getTrainPos(out: THREE.Vector3) {
    out.copy(currentTrainPos);
  }

  function getDisembarkDoorPos(out: THREE.Vector3) {
    trainGroup.updateMatrixWorld(true);
    out.set(1.25, 1.72, 0).applyMatrix4(coachGroup.matrixWorld);
  }

  function getParkDisembarkPos(out: THREE.Vector3) {
    out.set(0, 1.65, 18.8);
  }

  function isPlayerNearTrainBoard(pos: THREE.Vector3): boolean {
    if (stage === 'train_waiting' || stage === 'train_arriving') {
      return Math.hypot(pos.x - currentTrainPos.x, pos.z - currentTrainPos.z) <= 13.5;
    }
    if (stage === 'park_docked') {
      return Math.hypot(pos.x - currentTrainPos.x, pos.z - currentTrainPos.z) <= 10.5;
    }
    return false;
  }

  function isPlayerNearReturnTrain(pos: THREE.Vector3): boolean {
    if (stage !== 'movie_hall_docked') return false;
    return Math.hypot(pos.x - MOVIE_HALL_STOP_POS.x, pos.z - MOVIE_HALL_STOP_POS.z) <= 16.0;
  }

  function setVisitorName(name: string) {
    visitorDisplayName = name.trim();
  }

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    qualityTier: ResolvedQualityTier,
    cameraPos: THREE.Vector3,
    onChugTick?: (intensity: number) => void,
    onStageChange?: (nextStage: TrainPalaceStage) => void,
    onWhistleCue?: () => void,
  ) {
    void qualityTier;
    void cameraPos;
    if (stage === 'inactive' || stage === 'ticket_choice') {
      rootGroup.visible = false;
      return;
    }
    rootGroup.visible = true;
    const dt = Math.min(delta, 0.05);

    let trainMovingSpeed = 0;

    if (stage === 'train_arriving') {
      const dur = 5.4;
      stageProgress = Math.min(1, stageProgress + dt / dur);
      // Smooth ease-out braking into Plaza Station
      const eased = 1 - Math.pow(1 - stageProgress, 2.3);
      arrivalCurve.getPointAt(eased, _tmpVecA);
      trainMovingSpeed = currentTrainPos.distanceTo(_tmpVecA) / Math.max(0.001, dt);
      currentTrainPos.copy(_tmpVecA);
      arrivalCurve.getTangentAt(eased, _tmpTan).normalize();
      currentTrainLook.copy(currentTrainPos).add(_tmpTan);
      orientTrainAlong(currentTrainPos, currentTrainLook);

      if (stageProgress >= 1 && !arrivalWaitBellDone) {
        arrivalWaitBellDone = true;
        stage = 'train_waiting';
        spawnSparkleBurst(new THREE.Vector3(0, 1.8, 22.8), 0xfbbf24);
        onStageChange?.('train_waiting');
      }
    } else if (stage === 'train_waiting') {
      arrivalCurve.getPointAt(1, currentTrainPos);
      arrivalCurve.getTangentAt(1, _tmpTan).normalize();
      currentTrainLook.copy(currentTrainPos).add(_tmpTan);
      orientTrainAlong(currentTrainPos, currentTrainLook);
    } else if (stage === 'train_ride') {
      const dur = 16.5;
      stageProgress = Math.min(1, stageProgress + dt / dur);
      // Smooth ease-in and ease-out straight to Movie Hall Station Platform
      const sm =
        stageProgress < 0.5
          ? 2 * stageProgress * stageProgress
          : 1 - Math.pow(-2 * stageProgress + 2, 2) / 2;
      rideCurve.getPointAt(sm, _tmpVecA);
      trainMovingSpeed = currentTrainPos.distanceTo(_tmpVecA) / Math.max(0.001, dt);
      currentTrainPos.copy(_tmpVecA);
      rideCurve.getTangentAt(sm, _tmpTan).normalize();
      currentTrainLook.copy(currentTrainPos).add(_tmpTan);
      orientTrainAlong(currentTrainPos, currentTrainLook);

      // Subtle cozy carriage suspension sway & rail-rhythm vertical pulse
      if (!reducedMotion) {
        coachGroup.position.y = COACH_BASE_Y + Math.sin(totalTrainDist * 1.45) * 0.016;
        coachGroup.rotation.z = Math.sin(elapsed * 2.0 + totalTrainDist * 0.35) * 0.014;
      } else {
        coachGroup.position.y = COACH_BASE_Y;
        coachGroup.rotation.z = 0;
      }
      trainGroup.updateMatrixWorld(true);

      // Seat camera comfortably on the cozy left window bench aligned with Movie Hall platform
      currentCameraPos.set(0.44, 1.92, -0.18).applyMatrix4(coachGroup.matrixWorld);

      currentForwardYawPitch.yaw = Math.atan2(-_tmpTan.x, -_tmpTan.z);
      currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
        Math.atan2(_tmpTan.y, Math.hypot(_tmpTan.x, _tmpTan.z)) - 0.02,
        -0.36,
        0.44,
      );

      if (!midRideWhistleFired && stageProgress >= 0.72) {
        midRideWhistleFired = true;
        onWhistleCue?.();
      }
      if (stageProgress >= 1) {
        coachGroup.position.y = COACH_BASE_Y;
        coachGroup.rotation.z = 0;
        stage = 'movie_hall_stop';
        spawnSparkleBurst(
          new THREE.Vector3(10.4, 1.5, CINEMA_THEATER_WORLD_Z + 12.2),
          0xfbbf24,
        );
        onStageChange?.('movie_hall_stop');
      }
    } else if (stage === 'movie_hall_stop' || stage === 'movie_hall_docked') {
      rideCurve.getPointAt(1, currentTrainPos);
      rideCurve.getTangentAt(1, _tmpTan).normalize();
      currentTrainLook.copy(currentTrainPos).add(_tmpTan);
      orientTrainAlong(currentTrainPos, currentTrainLook);
      trainGroup.updateMatrixWorld(true);

      // Keep camera seated inside left carriage window; ParkVRCanvas applies window look offsets cleanly
      currentCameraPos.set(0.44, 1.92, -0.18).applyMatrix4(coachGroup.matrixWorld);
      currentForwardYawPitch.yaw = Math.atan2(-_tmpTan.x, -_tmpTan.z);
      currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
        Math.atan2(_tmpTan.y, Math.hypot(_tmpTan.x, _tmpTan.z)) - 0.02,
        -0.36,
        0.44,
      );
    } else if (stage === 'train_return_ride') {
      const dur = 15.5;
      stageProgress = Math.min(1, stageProgress + dt / dur);
      const sm =
        stageProgress < 0.5
          ? 2 * stageProgress * stageProgress
          : 1 - Math.pow(-2 * stageProgress + 2, 2) / 2;
      const u = 1 - sm;
      rideCurve.getPointAt(u, _tmpVecA);
      trainMovingSpeed = currentTrainPos.distanceTo(_tmpVecA) / Math.max(0.001, dt);
      currentTrainPos.copy(_tmpVecA);
      rideCurve.getTangentAt(u, _tmpTan).normalize();
      currentTrainLook.copy(currentTrainPos).add(_tmpTan);
      orientTrainAlong(currentTrainPos, currentTrainLook);

      if (!reducedMotion) {
        coachGroup.position.y = COACH_BASE_Y + Math.sin(totalTrainDist * 1.45) * 0.016;
        coachGroup.rotation.z = Math.sin(elapsed * 2.0 + totalTrainDist * 0.35) * 0.014;
      } else {
        coachGroup.position.y = COACH_BASE_Y;
        coachGroup.rotation.z = 0;
      }
      trainGroup.updateMatrixWorld(true);

      currentCameraPos.set(0.44, 1.92, -0.18).applyMatrix4(coachGroup.matrixWorld);
      _tmpVecB.copy(_tmpTan).negate();
      currentForwardYawPitch.yaw = Math.atan2(-_tmpVecB.x, -_tmpVecB.z);
      currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
        Math.atan2(_tmpVecB.y, Math.hypot(_tmpVecB.x, _tmpVecB.z)) - 0.02,
        -0.36,
        0.44,
      );

      if (!midRideWhistleFired && stageProgress >= 0.72) {
        midRideWhistleFired = true;
        onWhistleCue?.();
      }
      if (stageProgress >= 1) {
        coachGroup.position.y = COACH_BASE_Y;
        coachGroup.rotation.z = 0;
        stage = 'park_return_stop';
        spawnSparkleBurst(_tmpVecB.set(0, 1.8, 22.8), 0xfbbf24);
        onStageChange?.('park_return_stop');
      }
    } else if (stage === 'park_return_stop' || stage === 'park_docked') {
      rideCurve.getPointAt(0, currentTrainPos);
      rideCurve.getTangentAt(0, _tmpTan).normalize();
      currentTrainLook.copy(currentTrainPos).add(_tmpTan);
      orientTrainAlong(currentTrainPos, currentTrainLook);
      trainGroup.updateMatrixWorld(true);

      if (stage === 'park_return_stop') {
        currentCameraPos.set(0.44, 1.92, -0.18).applyMatrix4(coachGroup.matrixWorld);
        _tmpVecB.copy(_tmpTan).negate();
        currentForwardYawPitch.yaw = Math.atan2(-_tmpVecB.x, -_tmpVecB.z);
        currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
          Math.atan2(_tmpVecB.y, Math.hypot(_tmpVecB.x, _tmpVecB.z)) - 0.02,
          -0.36,
          0.44,
        );
      }
    }

    // Rotate train wheels & chug rhythm + chimney steam puffs
    if (trainMovingSpeed > 0.15 && !reducedMotion) {
      const stepDist = trainMovingSpeed * dt;
      totalTrainDist += stepDist;
      const wheelDir = stage === 'train_return_ride' ? -1 : 1;
      wheelAngle += (wheelDir * stepDist) / 0.55;
      for (let i = 0; i < trainWheels.length; i++) {
        trainWheels[i].rotation.x = wheelAngle;
      }
      if (totalTrainDist - lastChugDist >= 2.2) {
        lastChugDist = totalTrainDist;
        onChugTick?.(stage === 'train_ride' || stage === 'train_return_ride' ? 1.0 : 0.72);
      }
    }

    // Warm interior carriage lantern glow while active
    const wantCoachLight =
      stage === 'train_arriving' ||
      stage === 'train_waiting' ||
      stage === 'train_ride' ||
      stage === 'movie_hall_stop' ||
      stage === 'movie_hall_docked' ||
      stage === 'train_return_ride' ||
      stage === 'park_return_stop' ||
      stage === 'park_docked';
    coachInteriorLight.intensity = THREE.MathUtils.damp(
      coachInteriorLight.intensity,
      wantCoachLight ? 14.5 : 0,
      5.5,
      dt,
    );
    coachInteriorLight.visible = coachInteriorLight.intensity > 0.05;

    // Gentle warm window flicker inside the 14 wooden forest cabins (#16)
    cabinWinMat.emissiveIntensity = reducedMotion
      ? 1.75
      : 1.66 + Math.sin(elapsed * 7.8) * 0.14 + Math.cos(elapsed * 12.6) * 0.09;

    // Animate chimney smoke wisps rising from all 14 wooden forest cabins
    const showCabinSmoke =
      !reducedMotion &&
      (stage === 'train_arriving' ||
        stage === 'train_waiting' ||
        stage === 'train_ride' ||
        stage === 'movie_hall_stop' ||
        stage === 'train_return_ride' ||
        stage === 'park_return_stop');
    cabinSmokePoints.visible = showCabinSmoke;
    if (showCabinSmoke) {
      const cAttr = cabinSmokeGeo.attributes.position as THREE.BufferAttribute;
      const cArr = cAttr.array as Float32Array;
      for (let i = 0; i < cabinSmokeCount; i++) {
        cabinSmokeAge[i] += dt * 0.24;
        if (cabinSmokeAge[i] >= 1) {
          cabinSmokeAge[i] -= 1;
        }
        const age = cabinSmokeAge[i];
        const top = cabinChimneyTops[Math.floor(i / smokePerCabin)];
        cArr[i * 3] = top.x + Math.sin(elapsed * 1.1 + i * 0.7) * (0.18 + age * 0.75);
        cArr[i * 3 + 1] = top.y + age * 4.4;
        cArr[i * 3 + 2] = top.z + Math.cos(elapsed * 0.9 + i * 0.5) * (0.16 + age * 0.65);
      }
      cAttr.needsUpdate = true;
    }

    // Animate chimney steam plume whenever train is visible
    const activeSteam = !reducedMotion && wantCoachLight;
    steamPoints.visible = activeSteam;
    if (activeSteam) {
      trainGroup.getWorldDirection(_tmpTan);
      _tmpVecA.copy(currentTrainPos).addScaledVector(_tmpTan, 4.55);
      _tmpVecA.y += 3.55;
      const sAttr = steamGeo.attributes.position as THREE.BufferAttribute;
      const sArr = sAttr.array as Float32Array;
      for (let i = 0; i < steamCount; i++) {
        steamAge[i] += dt * (trainMovingSpeed > 1 ? 1.4 : 0.75);
        if (steamAge[i] >= 1.6) {
          steamAge[i] = 0;
          sArr[i * 3] = _tmpVecA.x + (Math.random() - 0.5) * 0.28;
          sArr[i * 3 + 1] = _tmpVecA.y;
          sArr[i * 3 + 2] = _tmpVecA.z + (Math.random() - 0.5) * 0.28;
          steamVel[i * 3] = (Math.random() - 0.5) * 0.65 - _tmpTan.x * (trainMovingSpeed * 0.22);
          steamVel[i * 3 + 1] = 1.6 + Math.random() * 0.9;
          steamVel[i * 3 + 2] = (Math.random() - 0.5) * 0.65 - _tmpTan.z * (trainMovingSpeed * 0.22);
        } else {
          sArr[i * 3] += steamVel[i * 3] * dt;
          sArr[i * 3 + 1] += steamVel[i * 3 + 1] * dt;
          sArr[i * 3 + 2] += steamVel[i * 3 + 2] * dt;
        }
      }
      sAttr.needsUpdate = true;
    }

    // Keep unused references cleanly bound for visitor personalization
    void visitorDisplayName;
    void _tmpMat;
    void _tmpQuat;
  }

  function dispose() {
    scene.remove(rootGroup);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    disposableTextures.forEach((t) => t.dispose());
  }

  return {
    getStage: () => stage,
    setStageTicketChoice,
    startTrainArrival,
    boardTrain,
    disembarkAtMovieHall,
    boardReturnTrain,
    disembarkAtPark,
    jumpToMovieHallStopAdmin,
    resetToInactive,
    getCameraPos,
    getForwardYawPitch,
    getTrainPos,
    getDisembarkDoorPos,
    getParkDisembarkPos,
    isPlayerNearTrainBoard,
    isPlayerNearReturnTrain,
    setVisitorName,
    update,
    dispose,
  };
}
