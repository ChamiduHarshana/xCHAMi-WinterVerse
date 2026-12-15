import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import type { ResolvedQualityTier, TrainPalaceStage } from './types';

export interface NorthPoleTrainPalaceController {
  getStage: () => TrainPalaceStage;
  setStageTicketChoice: () => void;
  startTrainArrival: () => void;
  boardTrain: () => boolean;
  startSnowSlide: () => boolean;
  jumpToPalaceCourtyardAdmin: () => void;
  resetToInactive: () => void;
  getCameraPos: (out: THREE.Vector3) => void;
  getForwardYawPitch: (out: { yaw: number; pitch: number }) => void;
  getTrainPos: (out: THREE.Vector3) => void;
  isPlayerNearTrainBoard: (pos: THREE.Vector3) => boolean;
  isPlayerNearPalaceExit: (pos: THREE.Vector3) => boolean;
  isPlayerInPalaceHall: (pos: THREE.Vector3) => boolean;
  groundHeightAtPalace: (x: number, z: number) => number;
  clampPalacePosition: (pos: THREE.Vector3) => void;
  getCourtyardSpawnPos: (out: THREE.Vector3) => void;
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
const PALACE_CENTER_X = 205;
const PALACE_CENTER_Z = 240;
const PALACE_EXIT_X = PALACE_CENTER_X;
const PALACE_EXIT_Z = 258.5;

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
  const valleyPalaceGroup = new THREE.Group();
  rootGroup.add(trackAndForestGroup, valleyPalaceGroup);

  // =========================================================================
  // 1. Railway Curves (Plaza Arrival -> Scenic Pine Forest -> Mountain Ridge)
  // =========================================================================
  const arrivalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-36, 0, 22.8),
    new THREE.Vector3(-22, 0, 22.8),
    new THREE.Vector3(-9, 0, 22.8),
    TRAIN_STOP_POS.clone(),
  ]);

  const rideCurve = new THREE.CatmullRomCurve3([
    TRAIN_STOP_POS.clone(),
    new THREE.Vector3(16, 0.25, 23.2),
    new THREE.Vector3(36, 2.0, 34.0),
    new THREE.Vector3(58, 6.8, 60.0),
    new THREE.Vector3(82, 14.5, 92.0),
    new THREE.Vector3(108, 23.5, 124.0),
    new THREE.Vector3(132, 31.2, 149.0),
    new THREE.Vector3(145, 35.0, 168.0),
  ]);

  const slideCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(147, 35.2, 171.0),
    new THREE.Vector3(158, 27.2, 179.0),
    new THREE.Vector3(174, 17.5, 185.0),
    new THREE.Vector3(190, 7.6, 193.0),
    new THREE.Vector3(201, 1.8, 200.5),
    new THREE.Vector3(PALACE_CENTER_X, 0.15, 206.0),
  ]);

  // Build railway rails & sleepers along arrival + ride curve
  const fullTrackPoints = [
    ...arrivalCurve.getPoints(28),
    ...rideCurve.getPoints(96).slice(1),
  ];
  const fullTrackSpline = new THREE.CatmullRomCurve3(fullTrackPoints);

  const railLeftPts: THREE.Vector3[] = [];
  const railRightPts: THREE.Vector3[] = [];
  const bedPts: THREE.Vector3[] = [];
  const railSamples = 110;
  for (let i = 0; i <= railSamples; i++) {
    const u = i / railSamples;
    const p = fullTrackSpline.getPointAt(u);
    const t = fullTrackSpline.getTangentAt(u).normalize();
    const side = new THREE.Vector3().crossVectors(t, _tmpUp).normalize();
    railLeftPts.push(p.clone().addScaledVector(side, 0.72).add(new THREE.Vector3(0, 0.16, 0)));
    railRightPts.push(p.clone().addScaledVector(side, -0.72).add(new THREE.Vector3(0, 0.16, 0)));
    bedPts.push(p.clone().add(new THREE.Vector3(0, 0.04, 0)));
  }

  const railLeftGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railLeftPts), 120, 0.055, 6, false);
  const railRightGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railRightPts), 120, 0.055, 6, false);
  const trackBedGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bedPts), 110, 0.92, 6, false);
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

  const sleeperCount = 135;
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
    const u = 0.15 + (i / (cabinTotal - 1)) * 0.71;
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

  // Snow-Dusted Pine Forest (cleared neatly around cabin footprints)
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
    const u = 0.12 + ((i * 0.6180339887) % 1) * 0.86;
    rideCurve.getPointAt(u, _tmpVecA);
    rideCurve.getTangentAt(u, _tmpTan).normalize();
    _tmpSide.crossVectors(_tmpTan, _tmpUp).normalize();
    const sideSign = i % 2 === 0 ? 1 : -1;
    let lateralMag = 4.4 + ((i * 7) % 16) * 1.15;
    let px = _tmpVecA.x + _tmpSide.x * lateralMag * sideSign;
    let pz = _tmpVecA.z + _tmpSide.z * lateralMag * sideSign;

    // Keep pine trees cleanly outside every wooden cabin clearing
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

  // =========================================================================
  // 3. Ridge Summit Platform & Glowing Snow Slide Chute
  // =========================================================================
  const ridgeDeckGeo = new THREE.CylinderGeometry(7.2, 8.8, 2.4, 16);
  const ridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.72 });
  const ridgeSignGeo = new THREE.BoxGeometry(5.2, 1.5, 0.24);
  const ridgeBannerTex = createBannerTexture('SUMMIT SLIDE', 'GLIDE DOWN TO PARTY PALACE', '#7dd3fc');
  const ridgeSignMat = new THREE.MeshBasicMaterial({ map: ridgeBannerTex });
  disposableTextures.push(ridgeBannerTex);
  geometries.push(ridgeDeckGeo, ridgeSignGeo);
  materials.push(ridgeDeckMat, ridgeSignMat);

  const ridgeDeck = new THREE.Mesh(ridgeDeckGeo, ridgeDeckMat);
  ridgeDeck.position.set(146, 33.8, 169);
  const ridgeSign = new THREE.Mesh(ridgeSignGeo, ridgeSignMat);
  ridgeSign.position.set(148.5, 37.8, 173.5);
  ridgeSign.rotation.y = Math.PI * 0.72;
  trackAndForestGroup.add(ridgeDeck, ridgeSign);

  // Sculpted Glowing Snow Slide Chute
  const slideLeftPts: THREE.Vector3[] = [];
  const slideRightPts: THREE.Vector3[] = [];
  const slideBedPts: THREE.Vector3[] = [];
  const slideSamples = 64;
  for (let i = 0; i <= slideSamples; i++) {
    const u = i / slideSamples;
    const p = slideCurve.getPointAt(u);
    const t = slideCurve.getTangentAt(u).normalize();
    const side = new THREE.Vector3().crossVectors(t, _tmpUp).normalize();
    slideBedPts.push(p.clone());
    slideLeftPts.push(p.clone().addScaledVector(side, 1.65).add(new THREE.Vector3(0, 0.42, 0)));
    slideRightPts.push(p.clone().addScaledVector(side, -1.65).add(new THREE.Vector3(0, 0.42, 0)));
  }
  const slideBedGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(slideBedPts), 72, 1.68, 8, false);
  slideBedGeo.scale(1, 0.24, 1);
  const slideRailLGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(slideLeftPts), 72, 0.14, 6, false);
  const slideRailRGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(slideRightPts), 72, 0.14, 6, false);
  const slideBedMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.12,
  });
  const slideRailMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  geometries.push(slideBedGeo, slideRailLGeo, slideRailRGeo);
  materials.push(slideBedMat, slideRailMat);

  trackAndForestGroup.add(
    new THREE.Mesh(slideBedGeo, slideBedMat),
    new THREE.Mesh(slideRailLGeo, slideRailMat),
    new THREE.Mesh(slideRailRGeo, slideRailMat),
  );

  // Glowing Snow Slide Guide Rings (InstancedMesh)
  const slideArchCount = 12;
  const slideArchGeo = new THREE.TorusGeometry(1.78, 0.08, 6, 18, Math.PI);
  const slideArchMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.4,
  });
  geometries.push(slideArchGeo);
  materials.push(slideArchMat);
  const slideArchInst = new THREE.InstancedMesh(slideArchGeo, slideArchMat, slideArchCount);
  for (let i = 0; i < slideArchCount; i++) {
    const u = 0.06 + (i / (slideArchCount - 1)) * 0.88;
    slideCurve.getPointAt(u, _tmpVecA);
    slideCurve.getTangentAt(u, _tmpTan).normalize();
    dummy.position.set(_tmpVecA.x, _tmpVecA.y + 0.3, _tmpVecA.z);
    dummy.lookAt(_tmpVecA.x + _tmpTan.x, _tmpVecA.y + _tmpTan.y + 0.3, _tmpVecA.z + _tmpTan.z);
    dummy.updateMatrix();
    slideArchInst.setMatrixAt(i, dummy.matrix);
  }
  slideArchInst.instanceMatrix.needsUpdate = true;
  slideArchInst.computeBoundingSphere();
  trackAndForestGroup.add(slideArchInst);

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

  // Wind speed streaks during Snow Slide
  const windCount = 54;
  const windPos = new Float32Array(windCount * 3);
  const windGeo = new THREE.BufferGeometry();
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
  const windMat = new THREE.PointsMaterial({
    size: 0.42,
    map: textures.snowflakeSprite,
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(windGeo);
  materials.push(windMat);
  const windPoints = new THREE.Points(windGeo, windMat);
  windPoints.visible = false;
  windPoints.frustumCulled = false;
  rootGroup.add(windPoints);

  // =========================================================================
  // 5. Mountain-Ringed Santa's Christmas Party Palace Valley
  // =========================================================================
  // Valley snow ground disc
  const valleyGroundGeo = new THREE.CircleGeometry(94, 48);
  valleyGroundGeo.rotateX(-Math.PI * 0.5);
  const valleyGroundMat = new THREE.MeshStandardMaterial({
    map: textures.snowAlbedo,
    bumpMap: textures.snowAlbedo,
    bumpScale: 0.04,
    roughness: 0.82,
    color: 0xdbeafe,
  });
  geometries.push(valleyGroundGeo);
  materials.push(valleyGroundMat);
  const valleyGround = new THREE.Mesh(valleyGroundGeo, valleyGroundMat);
  valleyGround.position.set(PALACE_CENTER_X, -0.02, PALACE_CENTER_Z - 6);
  valleyPalaceGroup.add(valleyGround);

  // Courtyard glowing walk path from slide landing (z=206) -> Palace Front (z=227) -> Exit (z=260)
  const walkwayGeo = new THREE.PlaneGeometry(7.2, 56);
  walkwayGeo.rotateX(-Math.PI * 0.5);
  const walkwayMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0x450a0a,
    emissiveIntensity: 0.45,
    roughness: 0.65,
  });
  geometries.push(walkwayGeo);
  materials.push(walkwayMat);
  const walkway = new THREE.Mesh(walkwayGeo, walkwayMat);
  walkway.position.set(PALACE_CENTER_X, 0.04, 234);
  valleyPalaceGroup.add(walkway);

  // 28 Towering Snow-Capped Mountain Peaks ringing the valley (InstancedMesh)
  const mountainCount = 28;
  const mtnRockGeo = new THREE.ConeGeometry(18, 48, 7);
  const mtnCapGeo = new THREE.ConeGeometry(8.8, 22, 7);
  const mtnRockMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92, flatShading: true });
  const mtnCapMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, flatShading: true });
  geometries.push(mtnRockGeo, mtnCapGeo);
  materials.push(mtnRockMat, mtnCapMat);

  const mtnRockInst = new THREE.InstancedMesh(mtnRockGeo, mtnRockMat, mountainCount);
  const mtnCapInst = new THREE.InstancedMesh(mtnCapGeo, mtnCapMat, mountainCount);
  for (let i = 0; i < mountainCount; i++) {
    const ang = (i / mountainCount) * Math.PI * 2;
    const rad = 58 + (i % 4) * 8.5;
    let mx = PALACE_CENTER_X + Math.cos(ang) * rad;
    let mz = PALACE_CENTER_Z + Math.sin(ang) * rad;
    // Leave an opening on the NW side for the incoming snow slide chute
    if (mx < PALACE_CENTER_X - 8 && mz < PALACE_CENTER_Z - 26) {
      rad > 62 ? (mx -= 14) : (mz -= 14);
    }
    const hScale = 0.8 + ((i * 13) % 10) * 0.085;
    const wScale = 0.9 + (i % 3) * 0.25;

    dummy.rotation.set(0, i * 0.55, 0);
    dummy.scale.set(wScale, hScale, wScale);
    dummy.position.set(mx, 21 * hScale, mz);
    dummy.updateMatrix();
    mtnRockInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(mx, 36.2 * hScale, mz);
    dummy.updateMatrix();
    mtnCapInst.setMatrixAt(i, dummy.matrix);
  }
  [mtnRockInst, mtnCapInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    valleyPalaceGroup.add(inst);
  });

  // =========================================================================
  // 6. Santa's Grand Christmas Party Palace (Open Front & Rear Exit Archways)
  // =========================================================================
  const palaceGroup = new THREE.Group();
  palaceGroup.position.set(PALACE_CENTER_X, 0, PALACE_CENTER_Z);
  valleyPalaceGroup.add(palaceGroup);

  const palaceWallMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.15 });
  const palaceTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    metalness: 0.7,
    roughness: 0.28,
  });
  const palaceFloorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.25,
    metalness: 0.35,
  });
  const stainedWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });

  // Floor slab (24m x 26m)
  const pFloorGeo = new THREE.BoxGeometry(24, 0.18, 26);
  const pSideWallGeo = new THREE.BoxGeometry(0.9, 10.2, 26);
  const pFrontSegmentGeo = new THREE.BoxGeometry(8.8, 10.2, 1.0);
  const pArchHeaderGeo = new THREE.BoxGeometry(6.6, 3.6, 1.2);
  const pColumnGeo = new THREE.CylinderGeometry(0.55, 0.65, 10.6, 12);
  const pDomeGeo = new THREE.SphereGeometry(12.2, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.46);
  const pWinGeo = new THREE.BoxGeometry(0.3, 5.2, 2.8);
  const pSpireGeo = new THREE.ConeGeometry(1.1, 4.5, 10);

  geometries.push(
    pFloorGeo,
    pSideWallGeo,
    pFrontSegmentGeo,
    pArchHeaderGeo,
    pColumnGeo,
    pDomeGeo,
    pWinGeo,
    pSpireGeo,
  );
  materials.push(palaceWallMat, palaceTrimMat, palaceFloorMat, stainedWindowMat);

  const pFloor = new THREE.Mesh(pFloorGeo, palaceFloorMat);
  pFloor.position.set(0, 0.08, 0);
  palaceGroup.add(pFloor);

  // Side walls (x = -12, +12) with 3 glowing stained glass windows each
  [-12, 12].forEach((wx) => {
    const wall = new THREE.Mesh(pSideWallGeo, palaceWallMat);
    wall.position.set(wx, 5.1, 0);
    palaceGroup.add(wall);
    [-7.5, 0, 7.5].forEach((wz) => {
      const win = new THREE.Mesh(pWinGeo, stainedWindowMat);
      win.position.set(wx + (wx > 0 ? -0.42 : 0.42), 5.0, wz);
      palaceGroup.add(win);
    });
  });

  // Front (z = -13) & Rear Exit (z = +13) walls with wide open 6.4m center archways
  [-13, 13].forEach((wz) => {
    const leftSeg = new THREE.Mesh(pFrontSegmentGeo, palaceWallMat);
    leftSeg.position.set(-7.6, 5.1, wz);
    const rightSeg = new THREE.Mesh(pFrontSegmentGeo, palaceWallMat);
    rightSeg.position.set(7.6, 5.1, wz);
    const header = new THREE.Mesh(pArchHeaderGeo, palaceTrimMat);
    header.position.set(0, 8.4, wz);
    const colL = new THREE.Mesh(pColumnGeo, palaceTrimMat);
    colL.position.set(-3.4, 5.3, wz);
    const colR = new THREE.Mesh(pColumnGeo, palaceTrimMat);
    colR.position.set(3.4, 5.3, wz);
    palaceGroup.add(leftSeg, rightSeg, header, colL, colR);
  });

  // Front & Exit Archway overhead banners
  const entryBannerGeo = new THREE.BoxGeometry(6.8, 1.5, 0.28);
  const entryTex = createBannerTexture("SANTA'S PARTY PALACE", 'WELCOME INSIDE TO CELEBRATE', '#fbbf24');
  const entryBannerMat = new THREE.MeshBasicMaterial({ map: entryTex });
  const exitTex = createBannerTexture('PALACE EXIT', 'STEP THROUGH TO FINISH & EXIT', '#34d399');
  const exitBannerMat = new THREE.MeshBasicMaterial({ map: exitTex });
  disposableTextures.push(entryTex, exitTex);
  geometries.push(entryBannerGeo);
  materials.push(entryBannerMat, exitBannerMat);

  const frontBanner = new THREE.Mesh(entryBannerGeo, entryBannerMat);
  frontBanner.rotation.y = Math.PI;
  frontBanner.position.set(0, 8.2, -13.7);
  const rearBanner = new THREE.Mesh(entryBannerGeo, exitBannerMat);
  rearBanner.rotation.y = Math.PI;
  rearBanner.position.set(0, 8.2, 12.3);
  palaceGroup.add(frontBanner, rearBanner);

  // Grand Vaulted Dome Roof (DoubleSide so interior looking up shows twinkling festive ceiling)
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    side: THREE.DoubleSide,
  });
  materials.push(domeMat);
  const dome = new THREE.Mesh(pDomeGeo, domeMat);
  dome.position.set(0, 9.8, 0);
  const spire = new THREE.Mesh(pSpireGeo, palaceTrimMat);
  spire.position.set(0, 21.8, 0);
  palaceGroup.add(dome, spire);

  // Warm Palace Party Lighting (2 pooled lights only for crisp 60 FPS)
  const palaceCenterLight = new THREE.PointLight(0xfbbf24, 38, 38, 1.4);
  palaceCenterLight.position.set(0, 8.5, 0);
  const courtyardWelcomeLight = new THREE.PointLight(0x7dd3fc, 22, 32, 1.4);
  courtyardWelcomeLight.position.set(0, 5.5, -18.5);
  palaceGroup.add(palaceCenterLight, courtyardWelcomeLight);

  // =========================================================================
  // 7. Giant Palace Christmas Tree + Instanced Twinkling Ornaments
  // =========================================================================
  const pTreeGroup = new THREE.Group();
  palaceGroup.add(pTreeGroup);

  const ptTrunkGeo = new THREE.CylinderGeometry(0.45, 0.7, 2.2, 10);
  const ptTier1Geo = new THREE.ConeGeometry(4.2, 3.8, 12);
  const ptTier2Geo = new THREE.ConeGeometry(3.3, 3.3, 12);
  const ptTier3Geo = new THREE.ConeGeometry(2.35, 2.9, 12);
  const ptTier4Geo = new THREE.ConeGeometry(1.45, 2.3, 12);
  const ptStarGeo = new THREE.OctahedronGeometry(0.75, 0);
  const ptStarMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  geometries.push(ptTrunkGeo, ptTier1Geo, ptTier2Geo, ptTier3Geo, ptTier4Geo, ptStarGeo);
  materials.push(ptStarMat);

  const ptTrunk = new THREE.Mesh(ptTrunkGeo, fTrunkMat);
  ptTrunk.position.y = 1.1;
  const pt1 = new THREE.Mesh(ptTier1Geo, fLeafMat);
  pt1.position.y = 3.2;
  const pt2 = new THREE.Mesh(ptTier2Geo, fLeafMat);
  pt2.position.y = 5.4;
  const pt3 = new THREE.Mesh(ptTier3Geo, fLeafMat);
  pt3.position.y = 7.3;
  const pt4 = new THREE.Mesh(ptTier4Geo, fLeafMat);
  pt4.position.y = 9.0;
  const ptTopStar = new THREE.Mesh(ptStarGeo, ptStarMat);
  ptTopStar.position.y = 10.65;
  pTreeGroup.add(ptTrunk, pt1, pt2, pt3, pt4, ptTopStar);

  // 110 Instanced Ornaments / Fairy Bulbs on the Giant Palace Tree
  const bulbCount = 110;
  const pBulbGeo = new THREE.SphereGeometry(0.14, 8, 6);
  const pBulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  geometries.push(pBulbGeo);
  materials.push(pBulbMat);
  const pBulbInst = new THREE.InstancedMesh(pBulbGeo, pBulbMat, bulbCount);
  const bulbPalette = [0xff5a5f, 0xfbbf24, 0x34d399, 0x7dd3fc, 0xfde047, 0xc4b5fd];
  const bulbBaseColors: THREE.Color[] = [];
  for (let i = 0; i < bulbCount; i++) {
    const frac = i / bulbCount;
    const h = 2.0 + frac * 7.8;
    const maxR = THREE.MathUtils.lerp(4.0, 0.75, frac);
    const angle = i * 2.39996;
    dummy.position.set(Math.cos(angle) * maxR, h, Math.sin(angle) * maxR);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.25);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pBulbInst.setMatrixAt(i, dummy.matrix);
    const col = new THREE.Color(bulbPalette[i % bulbPalette.length]);
    bulbBaseColors.push(col);
    pBulbInst.setColorAt(i, col);
  }
  pBulbInst.instanceMatrix.needsUpdate = true;
  if (pBulbInst.instanceColor) pBulbInst.instanceColor.needsUpdate = true;
  pTreeGroup.add(pBulbInst);

  // =========================================================================
  // 8. Piles of Colorful Wrapped Gifts (InstancedMesh)
  // =========================================================================
  const giftBoxCount = 72;
  const giftCubeGeo = new THREE.BoxGeometry(0.95, 0.78, 0.95);
  const giftRibGeo = new THREE.BoxGeometry(1.0, 0.82, 0.18);
  const giftCubeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 });
  geometries.push(giftCubeGeo, giftRibGeo);
  materials.push(giftCubeMat);
  const giftCubeInst = new THREE.InstancedMesh(giftCubeGeo, giftCubeMat, giftBoxCount);
  const giftRibInst = new THREE.InstancedMesh(giftRibGeo, goldTrimMat, giftBoxCount);
  const giftPalette = [0xef4444, 0x10b981, 0x38bdf8, 0xf59e0b, 0xa855f7, 0xec4899];

  for (let i = 0; i < giftBoxCount; i++) {
    let gx = 0;
    let gy = 0.45;
    let gz = 0;
    if (i < 38) {
      // Pile around the Giant Palace Tree
      const ring = i < 22 ? 4.4 : 3.2;
      const ang = (i / 22) * Math.PI * 2 + (i % 3) * 0.25;
      gx = Math.cos(ang) * ring;
      gz = Math.sin(ang) * ring;
      gy = i >= 22 ? 1.15 : 0.48;
    } else if (i < 58) {
      // Gift Piles along Palace Interior Alcoves (East & West sides)
      const side = i % 2 === 0 ? -9.4 : 9.4;
      const row = Math.floor((i - 38) / 2);
      gx = side + ((i % 3) - 1) * 0.85;
      gz = -8 + (row % 5) * 4.0;
      gy = row >= 5 ? 1.18 : 0.48;
    } else {
      // Courtyard welcome gift stacks flanking the entrance archway
      const side = i % 2 === 0 ? -5.2 : 5.2;
      const idx = i - 58;
      gx = side + (idx % 3) * 0.9 - 0.9;
      gz = -16.5 - Math.floor(idx / 3) * 1.1;
      gy = idx >= 9 ? 1.15 : 0.48;
    }
    const sc = 0.72 + (i % 4) * 0.16;
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(0, i * 0.6, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    giftCubeInst.setMatrixAt(i, dummy.matrix);
    giftRibInst.setMatrixAt(i, dummy.matrix);
    _tmpColor.setHex(giftPalette[i % giftPalette.length]);
    giftCubeInst.setColorAt(i, _tmpColor);
  }
  [giftCubeInst, giftRibInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    palaceGroup.add(inst);
  });

  // =========================================================================
  // 9. Animated Festive Elves (Shared Geometry & Zero-GC Dance Animation)
  // =========================================================================
  const elfBodyGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.78, 10);
  const elfHeadGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const elfHatGeo = new THREE.ConeGeometry(0.24, 0.56, 10);
  const elfPomGeo = new THREE.SphereGeometry(0.07, 8, 6);
  const elfArmGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.48, 8);
  const elfLegGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.42, 8);

  const elfGreenMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 });
  const elfRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const elfSkinMat = new THREE.MeshStandardMaterial({ color: 0xfde6d2, roughness: 0.65 });
  const elfWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  geometries.push(elfBodyGeo, elfHeadGeo, elfHatGeo, elfPomGeo, elfArmGeo, elfLegGeo);
  materials.push(elfGreenMat, elfRedMat, elfSkinMat, elfWhiteMat);

  interface AnimatedElf {
    root: THREE.Group;
    leftArm: THREE.Mesh;
    rightArm: THREE.Mesh;
    head: THREE.Group;
    baseY: number;
    phase: number;
  }
  const elves: AnimatedElf[] = [];
  const elfSpots: Array<{ x: number; z: number; rotY: number; red: boolean }> = [
    { x: -3.2, z: -15.5, rotY: Math.PI * 0.85, red: false },
    { x: 3.2, z: -15.5, rotY: -Math.PI * 0.85, red: true },
    { x: -5.4, z: -4.2, rotY: Math.PI * 0.35, red: true },
    { x: 5.4, z: -4.2, rotY: -Math.PI * 0.35, red: false },
    { x: -6.2, z: 3.5, rotY: Math.PI * 0.5, red: false },
    { x: 6.2, z: 3.5, rotY: -Math.PI * 0.5, red: true },
    { x: -3.6, z: 10.5, rotY: Math.PI * 0.75, red: true },
    { x: 3.6, z: 10.5, rotY: -Math.PI * 0.75, red: false },
  ];

  elfSpots.forEach((sp, idx) => {
    const eRoot = new THREE.Group();
    eRoot.position.set(sp.x, 0.16, sp.z);
    eRoot.rotation.y = sp.rotY;

    const suitMat = sp.red ? elfRedMat : elfGreenMat;
    const trimSuitMat = sp.red ? elfGreenMat : elfRedMat;

    const legL = new THREE.Mesh(elfLegGeo, chassisMat);
    legL.position.set(-0.12, 0.21, 0);
    const legR = new THREE.Mesh(elfLegGeo, chassisMat);
    legR.position.set(0.12, 0.21, 0);

    const torso = new THREE.Mesh(elfBodyGeo, suitMat);
    torso.position.y = 0.76;

    const headGroup = new THREE.Group();
    headGroup.position.y = 1.32;
    const headMesh = new THREE.Mesh(elfHeadGeo, elfSkinMat);
    const hatMesh = new THREE.Mesh(elfHatGeo, trimSuitMat);
    hatMesh.position.y = 0.34;
    const pomMesh = new THREE.Mesh(elfPomGeo, elfWhiteMat);
    pomMesh.position.y = 0.64;
    headGroup.add(headMesh, hatMesh, pomMesh);

    const armL = new THREE.Mesh(elfArmGeo, trimSuitMat);
    armL.position.set(-0.34, 0.96, 0);
    const armR = new THREE.Mesh(elfArmGeo, trimSuitMat);
    armR.position.set(0.34, 0.96, 0);

    eRoot.add(legL, legR, torso, headGroup, armL, armR);
    palaceGroup.add(eRoot);
    elves.push({
      root: eRoot,
      leftArm: armL,
      rightArm: armR,
      head: headGroup,
      baseY: 0.16,
      phase: idx * 0.95,
    });
  });

  // =========================================================================
  // 10. Glowing Palace Exit Archway Portal (z = PALACE_EXIT_Z = 258.5)
  // =========================================================================
  const exitPortalGroup = new THREE.Group();
  exitPortalGroup.position.set(PALACE_EXIT_X, 0, PALACE_EXIT_Z);
  valleyPalaceGroup.add(exitPortalGroup);

  const exitRingGeo = new THREE.TorusGeometry(2.15, 0.16, 10, 28);
  const exitRingMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  const exitFloorDiscGeo = new THREE.CircleGeometry(2.4, 24);
  exitFloorDiscGeo.rotateX(-Math.PI * 0.5);
  const exitFloorDiscMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.34,
  });
  const exitSignGeo = new THREE.BoxGeometry(3.4, 1.05, 0.18);
  const exitBtnTex = createBannerTexture('EXIT PALACE', 'TAP OR WALK HERE TO FINISH', '#34d399');
  const exitBtnMat = new THREE.MeshBasicMaterial({ map: exitBtnTex });
  disposableTextures.push(exitBtnTex);
  geometries.push(exitRingGeo, exitFloorDiscGeo, exitSignGeo);
  materials.push(exitRingMat, exitFloorDiscMat, exitBtnMat);

  const exitRingMesh = new THREE.Mesh(exitRingGeo, exitRingMat);
  exitRingMesh.position.y = 2.4;
  const exitDiscMesh = new THREE.Mesh(exitFloorDiscGeo, exitFloorDiscMat);
  exitDiscMesh.position.y = 0.07;
  const exitSignMesh = new THREE.Mesh(exitSignGeo, exitBtnMat);
  exitSignMesh.rotation.y = Math.PI;
  exitSignMesh.position.set(0, 4.75, 0);

  exitPortalGroup.add(exitRingMesh, exitDiscMesh, exitSignMesh);
  exitPortalGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData = { interactiveType: 'palace-exit' };
      interactiveObjects.push(child);
    }
  });

  // =========================================================================
  // 11. State Machine & Animation Update Loop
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
    valleyPalaceGroup.visible = true;
    windPoints.visible = false;
    arrivalCurve.getPointAt(0, currentTrainPos);
    arrivalCurve.getTangentAt(0, _tmpTan);
    currentTrainLook.copy(currentTrainPos).add(_tmpTan);
    orientTrainAlong(currentTrainPos, currentTrainLook);
  }

  function boardTrain(): boolean {
    if (stage !== 'train_waiting' && stage !== 'train_arriving') return false;
    stage = 'train_ride';
    stageProgress = 0;
    lastChugDist = 0;
    midRideWhistleFired = false;
    coachGroup.position.y = COACH_BASE_Y;
    coachGroup.rotation.z = 0;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    valleyPalaceGroup.visible = true;
    windPoints.visible = false;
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

  function startSnowSlide(): boolean {
    if (stage !== 'ridge_stop') return false;
    stage = 'snow_slide';
    stageProgress = 0;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    valleyPalaceGroup.visible = true;
    windPoints.visible = true;
    // Seed wind streaks around start of slide
    const wAttr = windGeo.attributes.position as THREE.BufferAttribute;
    const wArr = wAttr.array as Float32Array;
    slideCurve.getPointAt(0, _tmpVecA);
    for (let i = 0; i < windCount; i++) {
      wArr[i * 3] = _tmpVecA.x + (Math.random() - 0.5) * 6;
      wArr[i * 3 + 1] = _tmpVecA.y + (Math.random() - 0.5) * 3;
      wArr[i * 3 + 2] = _tmpVecA.z + (Math.random() - 0.5) * 6;
    }
    wAttr.needsUpdate = true;
    return true;
  }

  function jumpToPalaceCourtyardAdmin() {
    stage = 'palace_courtyard';
    stageProgress = 1;
    rootGroup.visible = true;
    trackAndForestGroup.visible = true;
    valleyPalaceGroup.visible = true;
    windPoints.visible = false;
    rideCurve.getPointAt(1, currentTrainPos);
    rideCurve.getTangentAt(1, _tmpTan);
    currentTrainLook.copy(currentTrainPos).add(_tmpTan);
    orientTrainAlong(currentTrainPos, currentTrainLook);
  }

  function resetToInactive() {
    stage = 'inactive';
    stageProgress = 0;
    coachGroup.position.y = COACH_BASE_Y;
    coachGroup.rotation.z = 0;
    rootGroup.visible = false;
    windPoints.visible = false;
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

  function isPlayerNearTrainBoard(pos: THREE.Vector3): boolean {
    if (stage !== 'train_waiting' && stage !== 'train_arriving') return false;
    return Math.hypot(pos.x - currentTrainPos.x, pos.z - currentTrainPos.z) <= 13.5;
  }

  function isPlayerNearPalaceExit(pos: THREE.Vector3): boolean {
    if (stage !== 'palace_courtyard') return false;
    return Math.hypot(pos.x - PALACE_EXIT_X, pos.z - PALACE_EXIT_Z) <= 5.5;
  }

  function isPlayerInPalaceHall(pos: THREE.Vector3): boolean {
    if (stage !== 'palace_courtyard') return false;
    return (
      Math.abs(pos.x - PALACE_CENTER_X) <= 12.0 &&
      pos.z >= PALACE_CENTER_Z - 13.0 &&
      pos.z <= PALACE_CENTER_Z + 13.0
    );
  }

  function groundHeightAtPalace(x: number, z: number): number {
    if (
      Math.abs(x - PALACE_CENTER_X) <= 12.2 &&
      z >= PALACE_CENTER_Z - 13.2 &&
      z <= PALACE_CENTER_Z + 13.2
    ) {
      return 0.16;
    }
    return 0.04;
  }

  function clampPalacePosition(pos: THREE.Vector3) {
    // Keep within courtyard + palace hall + exit terrace footprint
    pos.x = THREE.MathUtils.clamp(pos.x, PALACE_CENTER_X - 24, PALACE_CENTER_X + 24);
    pos.z = THREE.MathUtils.clamp(pos.z, 198, 265);

    const relX = pos.x - PALACE_CENTER_X;
    const relZ = pos.z - PALACE_CENTER_Z;
    const wallMargin = 0.75;

    // Front wall collision at relZ = -13 (open doorway for |relX| < 2.65)
    if (relZ > -13 - wallMargin && relZ < -13 + wallMargin && Math.abs(relX) >= 2.65) {
      pos.z = relZ < -13 ? PALACE_CENTER_Z - 13 - wallMargin : PALACE_CENTER_Z - 13 + wallMargin;
    }

    // Rear exit wall collision at relZ = +13 (open doorway for |relX| < 2.65)
    if (relZ > 13 - wallMargin && relZ < 13 + wallMargin && Math.abs(relX) >= 2.65) {
      pos.z = relZ < 13 ? PALACE_CENTER_Z + 13 - wallMargin : PALACE_CENTER_Z + 13 + wallMargin;
    }

    // Side walls inside palace depth (relZ between -13.2 and +13.2)
    if (relZ > -13.2 && relZ < 13.2) {
      if (Math.abs(relX) > 11.2 && Math.abs(relX) < 12.9) {
        pos.x = PALACE_CENTER_X + (relX >= 0 ? 11.2 : -11.2);
      }
    }

    // Giant Palace Tree & Gift Ring collider at center (205, 240)
    const treeDx = pos.x - PALACE_CENTER_X;
    const treeDz = pos.z - PALACE_CENTER_Z;
    const treeDistSq = treeDx * treeDx + treeDz * treeDz;
    const minTreeR = 3.9;
    if (treeDistSq < minTreeR * minTreeR) {
      const d = Math.max(0.01, Math.sqrt(treeDistSq));
      pos.x = PALACE_CENTER_X + (treeDx / d) * minTreeR;
      pos.z = PALACE_CENTER_Z + (treeDz / d) * minTreeR;
    }
  }

  function getCourtyardSpawnPos(out: THREE.Vector3) {
    out.set(PALACE_CENTER_X, 1.72, 206.5);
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
      const dur = 21.0;
      stageProgress = Math.min(1, stageProgress + dt / dur);
      // Gentle ease-in and ease-out along the scenic forest cabin & mountain ascent
      const sm = stageProgress < 0.5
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

      // Seat camera comfortably on the cozy left window bench at eye level aligned with framed windows
      currentCameraPos.set(0.44, 1.92, -0.18).applyMatrix4(coachGroup.matrixWorld);

      currentForwardYawPitch.yaw = Math.atan2(-_tmpTan.x, -_tmpTan.z);
      currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
        Math.atan2(_tmpTan.y, Math.hypot(_tmpTan.x, _tmpTan.z)) - 0.02,
        -0.36,
        0.44,
      );

      if (!midRideWhistleFired && stageProgress >= 0.48) {
        midRideWhistleFired = true;
        onWhistleCue?.();
      }
      if (stageProgress >= 1) {
        coachGroup.position.y = COACH_BASE_Y;
        coachGroup.rotation.z = 0;
        stage = 'ridge_stop';
        onStageChange?.('ridge_stop');
      }
    } else if (stage === 'ridge_stop') {
      rideCurve.getPointAt(1, currentTrainPos);
      rideCurve.getTangentAt(1, _tmpTan).normalize();
      currentTrainLook.copy(currentTrainPos).add(_tmpTan);
      orientTrainAlong(currentTrainPos, currentTrainLook);

      // Camera looks slightly toward the valley & glowing slide chute below
      currentCameraPos.set(146.5, 37.1, 170.0);
      _tmpLook.set(PALACE_CENTER_X, 6.0, PALACE_CENTER_Z - 14);
      _tmpVecB.subVectors(_tmpLook, currentCameraPos).normalize();
      currentForwardYawPitch.yaw = Math.atan2(-_tmpVecB.x, -_tmpVecB.z);
      currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
        Math.atan2(_tmpVecB.y, Math.hypot(_tmpVecB.x, _tmpVecB.z)),
        -0.65,
        0.3,
      );
    } else if (stage === 'snow_slide') {
      const dur = 10.5;
      stageProgress = Math.min(1, stageProgress + dt / dur);
      // Fast exciting middle glide, smooth cushion landing at the courtyard
      const eased = stageProgress < 0.78
        ? (stageProgress / 0.78) * 0.84
        : 0.84 + Math.sin(((stageProgress - 0.78) / 0.22) * (Math.PI * 0.5)) * 0.16;

      slideCurve.getPointAt(THREE.MathUtils.clamp(eased, 0, 1), _tmpVecA);
      slideCurve.getTangentAt(THREE.MathUtils.clamp(eased, 0, 1), _tmpTan).normalize();
      currentCameraPos.copy(_tmpVecA);
      currentCameraPos.y += 1.55;

      currentForwardYawPitch.yaw = Math.atan2(-_tmpTan.x, -_tmpTan.z);
      currentForwardYawPitch.pitch = THREE.MathUtils.clamp(
        Math.atan2(_tmpTan.y, Math.hypot(_tmpTan.x, _tmpTan.z)) - 0.03,
        -0.55,
        0.25,
      );

      // Animate rushing wind streak particles ahead of camera
      const wAttr = windGeo.attributes.position as THREE.BufferAttribute;
      const wArr = wAttr.array as Float32Array;
      for (let i = 0; i < windCount; i++) {
        wArr[i * 3] -= _tmpTan.x * 24 * dt;
        wArr[i * 3 + 1] -= _tmpTan.y * 24 * dt;
        wArr[i * 3 + 2] -= _tmpTan.z * 24 * dt;
        const dx = wArr[i * 3] - currentCameraPos.x;
        const dy = wArr[i * 3 + 1] - currentCameraPos.y;
        const dz = wArr[i * 3 + 2] - currentCameraPos.z;
        if (dx * dx + dy * dy + dz * dz > 160) {
          wArr[i * 3] = currentCameraPos.x + _tmpTan.x * (6 + Math.random() * 6) + (Math.random() - 0.5) * 5;
          wArr[i * 3 + 1] = currentCameraPos.y + _tmpTan.y * 5 + (Math.random() - 0.5) * 3;
          wArr[i * 3 + 2] = currentCameraPos.z + _tmpTan.z * (6 + Math.random() * 6) + (Math.random() - 0.5) * 5;
        }
      }
      wAttr.needsUpdate = true;

      if (stageProgress >= 1) {
        stage = 'palace_courtyard';
        windPoints.visible = false;
        spawnSparkleBurst(new THREE.Vector3(PALACE_CENTER_X, 2.2, 212), 0xfbbf24);
        onStageChange?.('palace_courtyard');
      }
    }

    // Rotate train wheels & chug rhythm + chimney steam puffs
    if (trainMovingSpeed > 0.15 && !reducedMotion) {
      const stepDist = trainMovingSpeed * dt;
      totalTrainDist += stepDist;
      wheelAngle += stepDist / 0.55;
      for (let i = 0; i < trainWheels.length; i++) {
        trainWheels[i].rotation.x = wheelAngle;
      }
      if (totalTrainDist - lastChugDist >= 2.2) {
        lastChugDist = totalTrainDist;
        onChugTick?.(stage === 'train_ride' ? 1.0 : 0.72);
      }
    }

    // Warm interior carriage lantern glow during arrival, waiting & train ride
    const wantCoachLight =
      stage === 'train_arriving' || stage === 'train_waiting' || stage === 'train_ride';
    coachInteriorLight.intensity = THREE.MathUtils.damp(
      coachInteriorLight.intensity,
      wantCoachLight ? 14.5 : 0,
      5.5,
      dt,
    );
    coachInteriorLight.visible = coachInteriorLight.intensity > 0.05;

    // Animate chimney smoke wisps rising from all 14 wooden forest cabins
    const showCabinSmoke =
      !reducedMotion &&
      (stage === 'train_arriving' ||
        stage === 'train_waiting' ||
        stage === 'train_ride' ||
        stage === 'ridge_stop');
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

    // Animate chimney steam plume when train is visible
    const activeSteam = !reducedMotion && (stage === 'train_arriving' || stage === 'train_waiting' || stage === 'train_ride');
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

    // Animate Palace Giant Tree bulbs, Star topper, Elves, and Exit Ring when near/inside valley
    const nearValley = cameraPos.z > 135 || stage === 'snow_slide' || stage === 'palace_courtyard' || stage === 'ridge_stop';
    if (nearValley && !reducedMotion) {
      ptTopStar.rotation.y = elapsed * 1.4;
      const twinkleStep = qualityTier === 'smooth' ? 2 : 1;
      if (Math.floor(elapsed * 60) % twinkleStep === 0) {
        for (let i = 0; i < bulbCount; i++) {
          const pulse = 0.65 + 0.45 * Math.sin(elapsed * 3.8 + i * 0.75);
          _tmpColor.copy(bulbBaseColors[i]).multiplyScalar(pulse);
          pBulbInst.setColorAt(i, _tmpColor);
        }
        if (pBulbInst.instanceColor) pBulbInst.instanceColor.needsUpdate = true;
      }

      for (let i = 0; i < elves.length; i++) {
        const elf = elves[i];
        const t = elapsed * 4.2 + elf.phase;
        elf.root.position.y = elf.baseY + Math.abs(Math.sin(t)) * 0.14;
        elf.leftArm.rotation.z = -0.35 + Math.sin(t * 1.4) * 0.55;
        elf.rightArm.rotation.z = 0.35 - Math.cos(t * 1.4) * 0.55;
        elf.head.rotation.y = Math.sin(t * 0.5) * 0.28;
      }

      exitRingMesh.rotation.z = Math.sin(elapsed * 1.2) * 0.08;
      exitRingMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 3.2) * 0.35;
    }

    // Keep unused references cleanly bound for visitor personalization
    void visitorDisplayName;
    void _tmpMat;
    void _tmpQuat;
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    disposableTextures.forEach((t) => t.dispose());
  }

  return {
    getStage: () => stage,
    setStageTicketChoice,
    startTrainArrival,
    boardTrain,
    startSnowSlide,
    jumpToPalaceCourtyardAdmin,
    resetToInactive,
    getCameraPos,
    getForwardYawPitch,
    getTrainPos,
    isPlayerNearTrainBoard,
    isPlayerNearPalaceExit,
    isPlayerInPalaceHall,
    groundHeightAtPalace,
    clampPalacePosition,
    getCourtyardSpawnPos,
    setVisitorName,
    update,
    dispose,
  };
}
