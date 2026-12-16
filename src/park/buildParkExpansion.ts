import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import type {
  ColliderCircle,
  ResolvedQualityTier,
  ResolvedSkyMood,
} from './types';

export interface ParkExpansionHandle {
  spawnFootprint: (x: number, z: number, headingRad: number) => void;
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    skyMood: ResolvedSkyMood,
    skyVisible: boolean,
    outsideVisible: boolean,
    qualityTier: ResolvedQualityTier,
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

export function buildParkExpansion(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: ColliderCircle[],
): ParkExpansionHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared Materials
  const darkTimberMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodGrainAlbedo,
      color: 0x5c3620,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );
  const warmTimberMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodGrainAlbedo,
      color: 0x8f5634,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const gingerbreadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9a5828,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );
  const snowIcingMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.snowAlbedo,
      color: 0xeef6ff,
      roughness: 0.65,
      metalness: 0.04,
    }),
  );
  const slateStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.castleStoneAlbedo,
      color: 0x475569,
      roughness: 0.86,
      metalness: 0.08,
    }),
  );
  const candyRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.36,
      metalness: 0.14,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.22,
    }),
  );
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.24,
      metalness: 0.85,
      emissive: 0x92400e,
      emissiveIntensity: 0.3,
    }),
  );
  const evergreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f513d,
      roughness: 0.82,
    }),
  );

  // Flickering Warm Window Material (#16) for Bakery & Santa's Workshop
  const warmBakeryWinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.85,
      roughness: 0.18,
    }),
  );
  const warmWorkshopWinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.75,
      roughness: 0.2,
    }),
  );
  const lanternBulbMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
    }),
  );
  const warmHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glowHaloSprite,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const iceCyanHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glowHaloSprite,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  // =========================================================================
  // 1. Gingerbread Cottage / Bakery Stall (19.5, 0, 12.5)
  // =========================================================================
  const bakeryGroup = new THREE.Group();
  bakeryGroup.position.set(19.5, 0, 12.5);
  bakeryGroup.lookAt(0, 0, 0);

  const bakeryPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.24, 3.8)),
    slateStoneMat,
  );
  bakeryPlinth.position.y = 0.12;
  bakeryPlinth.receiveShadow = true;

  const bakeryBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.6, 2.35, 3.0)),
    gingerbreadMat,
  );
  bakeryBody.position.set(0, 1.38, -0.1);
  bakeryBody.castShadow = true;

  const roofGeo36 = trackGeo(new THREE.ConeGeometry(2.75, 1.7, 4));
  const bakeryRoof = new THREE.Mesh(roofGeo36, candyRedMat);
  bakeryRoof.position.set(0, 3.35, -0.1);
  bakeryRoof.rotation.y = Math.PI / 4;

  const bakerySnowRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.85, 1.25, 4)),
    snowIcingMat,
  );
  bakerySnowRoof.position.set(0, 3.62, -0.1);
  bakerySnowRoof.rotation.y = Math.PI / 4;

  const bakeryCounter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.8, 0.85, 0.72)),
    warmTimberMat,
  );
  bakeryCounter.position.set(0, 0.66, 1.62);

  const bakeryAwning = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.1, 0.16, 1.05)),
    candyRedMat,
  );
  bakeryAwning.position.set(0, 2.05, 1.72);
  bakeryAwning.rotation.x = 0.34;

  const bakeryWin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.75, 0.88, 0.12)),
    warmBakeryWinMat,
  );
  bakeryWin.position.set(0, 1.48, 1.42);

  const bakerySideWinL = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.78, 0.95)),
    warmBakeryWinMat,
  );
  bakerySideWinL.position.set(-1.81, 1.52, -0.1);

  const bakerySideWinR = bakerySideWinL.clone();
  bakerySideWinR.position.x = 1.81;

  const candyPostGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 2.35, 8));
  const candyPostL = new THREE.Mesh(candyPostGeo, candyRedMat);
  candyPostL.position.set(-1.68, 1.38, 1.42);
  const candyPostR = new THREE.Mesh(candyPostGeo, snowIcingMat);
  candyPostR.position.set(1.68, 1.38, 1.42);

  const chimneyMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.48, 1.1, 0.48)),
    slateStoneMat,
  );
  chimneyMesh.position.set(0.95, 3.65, -0.65);

  const bakeryHalo = new THREE.Sprite(warmHaloMat);
  bakeryHalo.position.set(0, 1.72, 1.85);
  bakeryHalo.scale.set(2.4, 2.4, 1);

  bakeryGroup.add(
    bakeryPlinth,
    bakeryBody,
    bakeryRoof,
    bakerySnowRoof,
    bakeryCounter,
    bakeryAwning,
    bakeryWin,
    bakerySideWinL,
    bakerySideWinR,
    candyPostL,
    candyPostR,
    chimneyMesh,
    bakeryHalo,
  );
  rootGroup.add(bakeryGroup);
  colliders.push({ x: 19.5, z: 12.5, radius: 2.4 });

  // =========================================================================
  // 2. Crystal Igloo / Gel-Glass Dome Lounge (-24.5, 0, 14.5)
  // =========================================================================
  const iglooGroup = new THREE.Group();
  iglooGroup.position.set(-24.5, 0, 14.5);
  iglooGroup.lookAt(0, 0, 0);

  const iglooBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.65, 2.85, 0.36, 20)),
    snowIcingMat,
  );
  iglooBase.position.y = 0.18;
  iglooBase.receiveShadow = true;

  const iglooGelGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: 0x0e7490,
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  const iglooDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.42, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54)),
    iglooGelGlassMat,
  );
  iglooDome.position.y = 0.34;

  const iglooRibMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.28,
      roughness: 0.3,
      metalness: 0.25,
    }),
  );
  const iglooRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.44, 0.11, 8, 28)),
    iglooRibMat,
  );
  iglooRing.position.y = 0.38;
  iglooRing.rotation.x = Math.PI / 2;

  const crystalMatA = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.35,
      roughness: 0.15,
      metalness: 0.35,
    }),
  );
  const crystalMatB = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 1.25,
      roughness: 0.15,
      metalness: 0.35,
    }),
  );
  const crystalSpireGeo = trackGeo(new THREE.OctahedronGeometry(0.45, 0));
  const crystalCluster = new THREE.Group();
  const crystalCenter = new THREE.Mesh(crystalSpireGeo, crystalMatA);
  crystalCenter.scale.set(0.95, 2.2, 0.95);
  crystalCenter.position.set(0, 1.05, 0);
  const crystalSideL = new THREE.Mesh(crystalSpireGeo, crystalMatB);
  crystalSideL.scale.set(0.65, 1.45, 0.65);
  crystalSideL.position.set(-0.52, 0.78, 0.28);
  crystalSideL.rotation.z = 0.32;
  const crystalSideR = new THREE.Mesh(crystalSpireGeo, crystalMatA);
  crystalSideR.scale.set(0.62, 1.35, 0.62);
  crystalSideR.position.set(0.55, 0.72, -0.22);
  crystalSideR.rotation.z = -0.28;
  crystalCluster.add(crystalCenter, crystalSideL, crystalSideR);

  const iglooArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.88, 0.26, 10, 18, Math.PI)),
    snowIcingMat,
  );
  iglooArch.position.set(0, 0.36, 2.38);

  const iglooHalo = new THREE.Sprite(iceCyanHaloMat);
  iglooHalo.position.set(0, 1.35, 0);
  iglooHalo.scale.set(4.5, 4.5, 1);

  iglooGroup.add(iglooBase, iglooDome, iglooRing, crystalCluster, iglooArch, iglooHalo);
  rootGroup.add(iglooGroup);
  colliders.push({ x: -24.5, z: 14.5, radius: 2.5 });

  // =========================================================================
  // 3. Frozen Waterfall / Ice Arch (-28.5, 0, -4.5)
  // =========================================================================
  const waterfallGroup = new THREE.Group();
  waterfallGroup.position.set(-28.5, 0, -4.5);
  waterfallGroup.lookAt(0, 0, 0);

  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.92,
      metalness: 0.08,
    }),
  );
  const cliffRockGeo = trackGeo(new THREE.DodecahedronGeometry(1.5, 0));
  const rockCoords: [number, number, number, number, number, number][] = [
    [-1.7, 1.1, -0.2, 1.05, 1.45, 0.95],
    [1.7, 1.1, -0.2, 1.05, 1.45, 0.95],
    [-1.2, 2.75, -0.35, 0.85, 1.25, 0.8],
    [1.2, 2.75, -0.35, 0.85, 1.25, 0.8],
    [0, 3.65, -0.45, 1.25, 0.72, 0.9],
  ];
  for (const [rx, ry, rz, sx, sy, sz] of rockCoords) {
    const rk = new THREE.Mesh(cliffRockGeo, rockMat);
    rk.position.set(rx, ry, rz);
    rk.scale.set(sx, sy, sz);
    rk.rotation.set(rx * 0.2, ry * 0.3, 0);
    rk.castShadow = true;
    waterfallGroup.add(rk);
  }

  const iceArchMesh = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.75, 0.38, 10, 22, Math.PI)),
    iglooRibMat,
  );
  iceArchMesh.position.set(0, 0.9, 0.15);

  const cascadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78,
    }),
  );
  const cascadeMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 1.18, 3.55, 12, 6, true, -0.5, 1.0)),
    cascadeMat,
  );
  cascadeMesh.position.set(0, 1.85, 0.18);

  const splashPool = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.35, 24)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.45,
        roughness: 0.1,
        metalness: 0.5,
      }),
    ),
  );
  splashPool.rotation.x = -Math.PI / 2;
  splashPool.position.set(0, 0.04, 0.75);

  const wfHalo = new THREE.Sprite(iceCyanHaloMat);
  wfHalo.position.set(0, 1.9, 0.45);
  wfHalo.scale.set(4.8, 4.8, 1);

  waterfallGroup.add(iceArchMesh, cascadeMesh, splashPool, wfHalo);
  rootGroup.add(waterfallGroup);
  colliders.push({ x: -28.5, z: -4.5, radius: 2.8 });

  // =========================================================================
  // 4. Santa's Workshop / Toy Display Window (23.5, 0, -14.5)
  // =========================================================================
  const workshopGroup = new THREE.Group();
  workshopGroup.position.set(23.5, 0, -14.5);
  workshopGroup.lookAt(0, 0, 0);

  const wsPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.5, 0.26, 3.8)),
    slateStoneMat,
  );
  wsPlinth.position.y = 0.13;
  wsPlinth.receiveShadow = true;

  const wsBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.8, 2.45, 3.1)),
    darkTimberMat,
  );
  wsBody.position.set(0, 1.48, -0.1);
  wsBody.castShadow = true;

  const wsRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.9, 1.8, 4)),
    evergreenMat,
  );
  wsRoof.position.set(0, 3.55, -0.1);
  wsRoof.rotation.y = Math.PI / 4;

  const wsRoofSnow = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.96, 1.25, 4)),
    snowIcingMat,
  );
  wsRoofSnow.position.set(0, 3.82, -0.1);
  wsRoofSnow.rotation.y = Math.PI / 4;

  // Lit storefront display box
  const wsWindowBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.15, 1.15, 0.14)),
    warmWorkshopWinMat,
  );
  wsWindowBack.position.set(0, 1.38, 1.46);

  // Miniature toy display showcase shelf + tiny wrapped gifts inside window bay
  const wsShelf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.25, 0.14, 0.56)),
    warmTimberMat,
  );
  wsShelf.position.set(0, 0.84, 1.66);

  const toyBoxGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.28));
  const toyA = new THREE.Mesh(toyBoxGeo, candyRedMat);
  toyA.position.set(-0.62, 1.05, 1.68);
  const toyB = new THREE.Mesh(toyBoxGeo, goldTrimMat);
  toyB.position.set(0, 1.08, 1.68);
  toyB.scale.set(1.2, 1.2, 1.2);
  const toyC = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.18, 0.42, 8)),
    evergreenMat,
  );
  toyC.position.set(0.62, 1.12, 1.68);

  const wsGlassPane = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.22, 1.18, 0.05)),
    iglooGelGlassMat,
  );
  wsGlassPane.position.set(0, 1.42, 1.88);

  const wsLantern = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.16, 10, 8)),
    lanternBulbMat,
  );
  wsLantern.position.set(1.38, 2.25, 1.62);
  const wsHalo = new THREE.Sprite(warmHaloMat);
  wsHalo.position.set(0, 1.6, 1.9);
  wsHalo.scale.set(2.8, 2.8, 1);

  workshopGroup.add(
    wsPlinth,
    wsBody,
    wsRoof,
    wsRoofSnow,
    wsWindowBack,
    wsShelf,
    toyA,
    toyB,
    toyC,
    wsGlassPane,
    wsLantern,
    wsHalo,
  );
  rootGroup.add(workshopGroup);
  colliders.push({ x: 23.5, z: -14.5, radius: 2.5 });

  // =========================================================================
  // 5. Observation Tower / Scenic Lookout Deck (26.5, 0, 2.5)
  // =========================================================================
  const towerGroup = new THREE.Group();
  towerGroup.position.set(26.5, 0, 2.5);
  towerGroup.lookAt(0, 0, 0);

  const towerBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.15, 2.45, 0.65, 8)),
    slateStoneMat,
  );
  towerBase.position.y = 0.325;
  towerBase.receiveShadow = true;

  const towerLegGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.17, 6.2, 7));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(towerLegGeo, darkTimberMat);
    leg.position.set(Math.cos(a) * 1.25, 3.4, Math.sin(a) * 1.25);
    leg.castShadow = true;
    towerGroup.add(leg);
  }

  const deckFloor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.05, 1.88, 0.28, 8)),
    warmTimberMat,
  );
  deckFloor.position.y = 6.45;

  const deckRail = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.96, 0.08, 6, 16)),
    goldTrimMat,
  );
  deckRail.position.y = 7.18;
  deckRail.rotation.x = Math.PI / 2;

  const railPostGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.78, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const post = new THREE.Mesh(railPostGeo, darkTimberMat);
    post.position.set(Math.cos(a) * 1.94, 6.82, Math.sin(a) * 1.94);
    towerGroup.add(post);
  }

  const roofPostGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.085, 2.1, 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const rp = new THREE.Mesh(roofPostGeo, darkTimberMat);
    rp.position.set(Math.cos(a) * 1.48, 7.5, Math.sin(a) * 1.48);
    towerGroup.add(rp);
  }

  const towerRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.25, 1.55, 8)),
    evergreenMat,
  );
  towerRoof.position.y = 9.2;

  const towerBeacon = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 10, 8)),
    lanternBulbMat,
  );
  towerBeacon.position.y = 10.12;
  const towerHalo = new THREE.Sprite(warmHaloMat);
  towerHalo.position.y = 10.12;
  towerHalo.scale.set(3.2, 3.2, 1);

  towerGroup.add(towerBase, deckFloor, deckRail, towerRoof, towerBeacon, towerHalo);
  rootGroup.add(towerGroup);
  colliders.push({ x: 26.5, z: 2.5, radius: 2.2 });

  // =========================================================================
  // 11. Wooden Gazebo / Winter Pavilion (-17.5, 0, 17.8)
  // =========================================================================
  const gazeboGroup = new THREE.Group();
  gazeboGroup.position.set(-17.5, 0, 17.8);

  const gazeboFloor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.35, 2.55, 0.32, 8)),
    warmTimberMat,
  );
  gazeboFloor.position.y = 0.16;
  gazeboFloor.receiveShadow = true;

  const gazeboPillarGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.45, 7));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const gp = new THREE.Mesh(gazeboPillarGeo, darkTimberMat);
    gp.position.set(Math.cos(a) * 1.95, 1.48, Math.sin(a) * 1.95);
    gp.castShadow = true;
    gazeboGroup.add(gp);
  }

  const gazeboRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.65, 1.45, 8)),
    darkTimberMat,
  );
  gazeboRoof.position.y = 3.35;

  const gazeboSnow = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.74, 0.95, 8)),
    snowIcingMat,
  );
  gazeboSnow.position.y = 3.65;

  const gazeboBench = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.42, 0.22, 6, 16, Math.PI * 1.2)),
    warmTimberMat,
  );
  gazeboBench.rotation.x = Math.PI / 2;
  gazeboBench.rotation.z = 0.9;
  gazeboBench.position.y = 0.56;

  // Hanging lantern group inside gazebo (gently swings)
  const gazeboLanternPivot = new THREE.Group();
  gazeboLanternPivot.position.set(0, 2.68, 0);
  const gChain = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6)),
    slateStoneMat,
  );
  gChain.position.y = -0.28;
  const gOrb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.18, 10, 8)),
    lanternBulbMat,
  );
  gOrb.position.y = -0.58;
  const gHalo = new THREE.Sprite(warmHaloMat);
  gHalo.position.y = -0.58;
  gHalo.scale.set(2.3, 2.3, 1);
  gazeboLanternPivot.add(gChain, gOrb, gHalo);

  gazeboGroup.add(gazeboFloor, gazeboRoof, gazeboSnow, gazeboBench, gazeboLanternPivot);
  rootGroup.add(gazeboGroup);
  colliders.push({ x: -17.5, z: 17.8, radius: 2.3 });

  // =========================================================================
  // 10. Festive Mailbox Cluster / Letter Rack (-3.1, 0, -20.5)
  // =========================================================================
  const mailboxCluster = new THREE.Group();
  mailboxCluster.position.set(-3.1, 0, -20.5);
  mailboxCluster.lookAt(0, 0, 0);

  const rackBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.35, 0.14, 0.72)),
    warmTimberMat,
  );
  rackBase.position.y = 0.07;
  mailboxCluster.add(rackBase);

  const postGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.95, 6));
  const boxGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.24, 0.42));
  const mbOffsets = [-0.42, 0, 0.42];
  mbOffsets.forEach((mx, idx) => {
    const p = new THREE.Mesh(postGeo, darkTimberMat);
    p.position.set(mx, 0.52, 0);
    const b = new THREE.Mesh(boxGeo, idx === 1 ? goldTrimMat : candyRedMat);
    b.position.set(mx, 1.04 + (idx === 1 ? 0.14 : 0), 0.04);
    const flag = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.22, 0.04)),
      goldTrimMat,
    );
    flag.position.set(mx + 0.16, 1.12 + (idx === 1 ? 0.14 : 0), 0.12);
    mailboxCluster.add(p, b, flag);
  });
  rootGroup.add(mailboxCluster);
  colliders.push({ x: -3.1, z: -20.5, radius: 0.75 });

  // =========================================================================
  // 7. String Lights / Fairy Light Canopies (InstancedMesh)
  // =========================================================================
  const strandDefs: { ax: number; az: number; bx: number; bz: number; h: number }[] = [
    // Spanning N/S/E/W main avenues & connecting landmarks
    { ax: -2.4, az: 14.5, bx: 2.4, bz: 14.5, h: 4.1 },
    { ax: -2.4, az: 20.5, bx: 2.4, bz: 20.5, h: 4.1 },
    { ax: -2.4, az: -14.5, bx: 2.4, bz: -14.5, h: 4.1 },
    { ax: -2.4, az: -20.5, bx: 2.4, bz: -20.5, h: 4.1 },
    { ax: 14.5, az: -2.4, bx: 14.5, bz: 2.4, h: 4.1 },
    { ax: 21.5, az: -2.4, bx: 21.5, bz: 2.4, h: 4.1 },
    { ax: -14.5, az: -2.4, bx: -14.5, bz: 2.4, h: 4.1 },
    { ax: -21.5, az: -2.4, bx: -21.5, bz: 2.4, h: 4.1 },
    // Canopy links to expanded corners
    { ax: 12.5, az: 9.2, bx: 17.5, bz: 11.4, h: 4.4 },
    { ax: -16.8, az: 11.0, bx: -22.2, bz: 13.5, h: 4.4 },
    { ax: 16.5, az: -9.5, bx: 21.4, bz: -13.2, h: 4.4 },
    { ax: 22.0, az: 0.4, bx: 25.0, bz: 1.8, h: 4.6 },
  ];
  const bulbsPerStrand = 9;
  const totalStringBulbs = strandDefs.length * bulbsPerStrand;
  const stringBulbGeo = trackGeo(new THREE.SphereGeometry(0.085, 7, 6));
  const stringBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const stringBulbsInst = new THREE.InstancedMesh(
    stringBulbGeo,
    stringBulbMat,
    totalStringBulbs,
  );
  const stringColors = [0xfef08a, 0xff5a5f, 0x7dd3fc, 0x34d399, 0xfbbf24];
  const stringBaseColors: THREE.Color[] = [];

  let sbIdx = 0;
  for (let s = 0; s < strandDefs.length; s++) {
    const st = strandDefs[s];
    for (let k = 0; k < bulbsPerStrand; k++) {
      const u = k / (bulbsPerStrand - 1);
      const bx = THREE.MathUtils.lerp(st.ax, st.bx, u);
      const bz = THREE.MathUtils.lerp(st.az, st.bz, u);
      const sag = Math.sin(u * Math.PI) * 0.72;
      _dummy.position.set(bx, st.h - sag, bz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      stringBulbsInst.setMatrixAt(sbIdx, _dummy.matrix);
      const col = new THREE.Color(stringColors[(s + k) % stringColors.length]);
      stringBaseColors.push(col);
      stringBulbsInst.setColorAt(sbIdx, col);
      sbIdx += 1;
    }
  }
  stringBulbsInst.instanceMatrix.needsUpdate = true;
  if (stringBulbsInst.instanceColor) stringBulbsInst.instanceColor.needsUpdate = true;
  stringBulbsInst.computeBoundingSphere();
  rootGroup.add(stringBulbsInst);

  // =========================================================================
  // 8. Holiday Wreaths & Garland Pillars (InstancedMesh)
  // =========================================================================
  const pillarCoords: [number, number][] = [
    [-2.5, 14.5],
    [2.5, 14.5],
    [-2.5, 20.5],
    [2.5, 20.5],
    [-2.5, -14.5],
    [2.5, -14.5],
    [-2.5, -20.5],
    [2.5, -20.5],
    [14.5, -2.5],
    [14.5, 2.5],
    [21.5, -2.5],
    [21.5, 2.5],
    [-14.5, -2.5],
    [-14.5, 2.5],
    [-21.5, -2.5],
    [-21.5, 2.5],
  ];
  const pillarPostGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 3.9, 8));
  const wreathTorusGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.095, 7, 16));
  const bowGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.12));

  const pillarInst = new THREE.InstancedMesh(
    pillarPostGeo,
    darkTimberMat,
    pillarCoords.length,
  );
  const wreathInst = new THREE.InstancedMesh(
    wreathTorusGeo,
    evergreenMat,
    pillarCoords.length,
  );
  const bowInst = new THREE.InstancedMesh(bowGeo, candyRedMat, pillarCoords.length);

  for (let i = 0; i < pillarCoords.length; i++) {
    const [px, pz] = pillarCoords[i];
    _dummy.position.set(px, 1.95, pz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    pillarInst.setMatrixAt(i, _dummy.matrix);

    const rotY = Math.atan2(-px, -pz);
    _dummy.position.set(px, 2.65, pz);
    _dummy.rotation.set(0, rotY, 0);
    _dummy.updateMatrix();
    wreathInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(px + Math.sin(rotY) * 0.12, 2.34, pz + Math.cos(rotY) * 0.12);
    _dummy.updateMatrix();
    bowInst.setMatrixAt(i, _dummy.matrix);
  }
  [pillarInst, wreathInst, bowInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    rootGroup.add(inst);
  });

  // =========================================================================
  // 9. Snow-Covered Rocks & Ice Boulders (InstancedMesh framing r ~ 27–37m)
  // =========================================================================
  const rockSpots: { x: number; z: number; scale: number; isIce: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + 0.08;
    const r = 29.5 + (i % 4) * 2.1;
    const rx = Math.cos(a) * r;
    const rz = Math.sin(a) * r;
    // Clear North Castle corridor & South Train Track corridor
    if (Math.abs(rx) < 14.5 && rz < -18) continue;
    if (pzInTrainCorridor(rz)) continue;
    // Clear East track exit around z ~ 10..24
    if (rx > 28 && rz > 6 && rz < 26) continue;
    rockSpots.push({
      x: rx,
      z: rz,
      scale: 0.72 + (i % 5) * 0.24,
      isIce: i % 3 === 0,
    });
  }
  function pzInTrainCorridor(z: number) {
    return z >= 18.5 && z <= 27.0;
  }

  const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.95, 0));
  const boulderCapGeo = trackGeo(new THREE.SphereGeometry(0.82, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.45));
  const boulderInst = new THREE.InstancedMesh(
    boulderGeo,
    rockMat,
    Math.max(1, rockSpots.length),
  );
  const boulderCapInst = new THREE.InstancedMesh(
    boulderCapGeo,
    snowIcingMat,
    Math.max(1, rockSpots.length),
  );

  for (let i = 0; i < rockSpots.length; i++) {
    const rs = rockSpots[i];
    _dummy.position.set(rs.x, 0.42 * rs.scale, rs.z);
    _dummy.rotation.set((i % 3) * 0.2, i * 0.7, 0);
    _dummy.scale.set(rs.scale * 1.15, rs.scale * 0.75, rs.scale);
    _dummy.updateMatrix();
    boulderInst.setMatrixAt(i, _dummy.matrix);
    boulderInst.setColorAt(i, _tmpColor.setHex(rs.isIce ? 0x67e8f9 : 0x475569));

    _dummy.position.set(rs.x, 0.56 * rs.scale, rs.z);
    _dummy.rotation.set(0, i * 0.7, 0);
    _dummy.scale.set(rs.scale * 1.05, rs.scale * 0.65, rs.scale * 0.95);
    _dummy.updateMatrix();
    boulderCapInst.setMatrixAt(i, _dummy.matrix);
  }
  boulderInst.instanceMatrix.needsUpdate = true;
  if (boulderInst.instanceColor) boulderInst.instanceColor.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  boulderCapInst.instanceMatrix.needsUpdate = true;
  boulderCapInst.computeBoundingSphere();
  rootGroup.add(boulderInst, boulderCapInst);

  // =========================================================================
  // 12. Falling Icicles & Frost Sparkles along eaves, arches & bridge (InstancedMesh)
  // =========================================================================
  const icicleAnchorPts: [number, number, number][] = [];
  // Wooden bridge eaves near Ice Rink (-14.5, 5.5)
  for (let i = -3; i <= 3; i++) {
    icicleAnchorPts.push([-14.5 + i * 0.65, 1.32, 4.55]);
    icicleAnchorPts.push([-14.5 + i * 0.65, 1.32, 6.45]);
  }
  // Bakery & Workshop & Gazebo eaves
  for (let i = -2; i <= 2; i++) {
    icicleAnchorPts.push([19.5 + i * 0.68, 2.35, 12.5 + (i % 2 === 0 ? 1.45 : -1.45)]);
    icicleAnchorPts.push([23.5 + i * 0.72, 2.52, -14.5 + (i % 2 === 0 ? 1.45 : -1.45)]);
    icicleAnchorPts.push([-17.5 + i * 0.85, 2.58, 17.8 + Math.cos(i) * 1.85]);
  }
  // Frozen Waterfall arch top icicles
  for (let i = -2; i <= 2; i++) {
    icicleAnchorPts.push([-28.5 + i * 0.52, 2.72 - Math.abs(i) * 0.25, -4.5 + 0.3]);
  }

  const icicleGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.42, 5));
  icicleGeo.rotateX(Math.PI);
  const icicleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.3,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const icicleInst = new THREE.InstancedMesh(icicleGeo, icicleMat, icicleAnchorPts.length);
  for (let i = 0; i < icicleAnchorPts.length; i++) {
    const [ix, iy, iz] = icicleAnchorPts[i];
    const lenScale = 0.75 + (i % 4) * 0.28;
    _dummy.position.set(ix, iy - 0.18 * lenScale, iz);
    _dummy.rotation.set(0, i * 0.5, 0);
    _dummy.scale.set(0.9, lenScale, 0.9);
    _dummy.updateMatrix();
    icicleInst.setMatrixAt(i, _dummy.matrix);
  }
  icicleInst.instanceMatrix.needsUpdate = true;
  icicleInst.computeBoundingSphere();
  rootGroup.add(icicleInst);

  // Subtle frost sparkle points around eaves/waterfall/igloo
  const frostSparkleCount = 48;
  const frostSparklePos = new Float32Array(frostSparkleCount * 3);
  const frostSparkleBase = new Float32Array(frostSparkleCount * 3);
  for (let i = 0; i < frostSparkleCount; i++) {
    const anchor = icicleAnchorPts[i % icicleAnchorPts.length];
    const fx = anchor[0] + ((i * 13) % 7 - 3) * 0.28;
    const fy = anchor[1] - 0.2 - (i % 5) * 0.24;
    const fz = anchor[2] + ((i * 19) % 7 - 3) * 0.28;
    frostSparkleBase[i * 3] = fx;
    frostSparkleBase[i * 3 + 1] = fy;
    frostSparkleBase[i * 3 + 2] = fz;
    frostSparklePos[i * 3] = fx;
    frostSparklePos[i * 3 + 1] = fy;
    frostSparklePos[i * 3 + 2] = fz;
  }
  const frostSparkleGeo = trackGeo(new THREE.BufferGeometry());
  frostSparkleGeo.setAttribute('position', new THREE.BufferAttribute(frostSparklePos, 3));
  const frostSparkleMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.22,
      map: textures.snowflakeSprite,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const frostSparklePoints = new THREE.Points(frostSparkleGeo, frostSparkleMat);
  frostSparklePoints.frustumCulled = false;
  rootGroup.add(frostSparklePoints);

  // =========================================================================
  // 13. Ground Snow Footprints / Soft Trail (InstancedMesh Ring Buffer)
  // =========================================================================
  const footprintMax = 48;
  const footprintGeo = trackGeo(new THREE.CircleGeometry(0.16, 10));
  footprintGeo.rotateX(-Math.PI / 2);
  footprintGeo.scale(0.72, 1, 1.35);
  const footprintMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  const footprintInst = new THREE.InstancedMesh(footprintGeo, footprintMat, footprintMax);
  footprintInst.frustumCulled = false;
  rootGroup.add(footprintInst);

  interface FootprintSlot {
    x: number;
    z: number;
    rotY: number;
    age: number;
    active: boolean;
  }
  const footprintSlots: FootprintSlot[] = Array.from({ length: footprintMax }, () => ({
    x: 0,
    z: 0,
    rotY: 0,
    age: 99,
    active: false,
  }));
  let nextFootprintIdx = 0;
  let footprintSideSign = 1;
  // Initialize hidden matrices
  for (let i = 0; i < footprintMax; i++) {
    _dummy.position.set(0, -10, 0);
    _dummy.scale.set(0.001, 0.001, 0.001);
    _dummy.updateMatrix();
    footprintInst.setMatrixAt(i, _dummy.matrix);
  }
  footprintInst.instanceMatrix.needsUpdate = true;

  function spawnFootprint(x: number, z: number, headingRad: number) {
    const slot = footprintSlots[nextFootprintIdx];
    nextFootprintIdx = (nextFootprintIdx + 1) % footprintMax;
    footprintSideSign *= -1;
    const rightX = Math.cos(headingRad);
    const rightZ = -Math.sin(headingRad);
    slot.x = x + rightX * footprintSideSign * 0.17;
    slot.z = z + rightZ * footprintSideSign * 0.17;
    slot.rotY = headingRad;
    slot.age = 0;
    slot.active = true;
  }

  // =========================================================================
  // 14. Aurora Reflection / Shimmer on Frozen Ice Rink (-14.5, 0.036, 5.5)
  // =========================================================================
  const rinkAuroraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const rinkAuroraGeo = trackGeo(new THREE.CircleGeometry(1, 28));
  rinkAuroraGeo.rotateX(-Math.PI / 2);
  rinkAuroraGeo.scale(3.35, 1, 5.05);
  const rinkAuroraMesh = new THREE.Mesh(rinkAuroraGeo, rinkAuroraMat);
  rinkAuroraMesh.position.set(-14.5, 0.036, 5.5);
  rootGroup.add(rinkAuroraMesh);

  // =========================================================================
  // 15. Shooting Stars / Comets (Pool of 3 additive streaks in night sky)
  // =========================================================================
  const cometCount = 3;
  const cometGeo = trackGeo(new THREE.ConeGeometry(0.16, 4.8, 6));
  cometGeo.rotateX(Math.PI / 2);
  const cometGroup = new THREE.Group();
  scene.add(cometGroup);

  interface CometSlot {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    age: number;
    duration: number;
    startPos: THREE.Vector3;
    vel: THREE.Vector3;
    cooldown: number;
  }
  const comets: CometSlot[] = [];
  for (let i = 0; i < cometCount; i++) {
    const cMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: i === 1 ? 0x7dd3fc : 0xfef08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    const cMesh = new THREE.Mesh(cometGeo, cMat);
    cMesh.visible = false;
    cometGroup.add(cMesh);
    comets.push({
      mesh: cMesh,
      mat: cMat,
      active: false,
      age: 0,
      duration: 1.4,
      startPos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      cooldown: 2.2 + i * 3.1,
    });
  }

  let frameTick = 0;

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    skyMood: ResolvedSkyMood,
    skyVisible: boolean,
    outsideVisible: boolean,
    qualityTier: ResolvedQualityTier,
  ) {
    frameTick += 1;
    const dt = Math.min(delta, 0.05);

    rootGroup.visible = outsideVisible;
    cometGroup.visible = skyVisible;

    if (outsideVisible) {
      // #16 Warm Window Light Flicker inside Bakery & Santa's Workshop
      if (!reducedMotion) {
        const flickA =
          1.72 + Math.sin(elapsed * 9.5) * 0.14 + Math.cos(elapsed * 15.2) * 0.09;
        const flickB =
          1.68 + Math.sin(elapsed * 8.1 + 1.4) * 0.13 + Math.cos(elapsed * 13.7) * 0.08;
        warmBakeryWinMat.emissiveIntensity = flickA;
        warmWorkshopWinMat.emissiveIntensity = flickB;
        gazeboLanternPivot.rotation.z = Math.sin(elapsed * 1.45) * 0.065;
        crystalCluster.rotation.y = elapsed * 0.25;
      } else {
        warmBakeryWinMat.emissiveIntensity = 1.75;
        warmWorkshopWinMat.emissiveIntensity = 1.75;
        gazeboLanternPivot.rotation.z = 0;
      }

      // #7 Subtle fairy string light shimmer
      const twinkleSkip = qualityTier === 'smooth' ? 4 : qualityTier === 'high' ? 2 : 1;
      if (frameTick % twinkleSkip === 0) {
        for (let i = 0; i < totalStringBulbs; i++) {
          const wave = reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(elapsed * 2.8 + i * 0.6);
          _tmpColor.copy(stringBaseColors[i]).multiplyScalar(wave);
          stringBulbsInst.setColorAt(i, _tmpColor);
        }
        if (stringBulbsInst.instanceColor) stringBulbsInst.instanceColor.needsUpdate = true;
      }

      // #3 Frozen Waterfall glacier shimmer
      cascadeMat.emissiveIntensity = reducedMotion
        ? 0.65
        : 0.62 + Math.sin(elapsed * 3.1) * 0.18;

      // #12 Falling Frost Sparkles subtle drift under icicles
      if (!reducedMotion) {
        const fAttr = frostSparkleGeo.attributes.position as THREE.BufferAttribute;
        const fArr = fAttr.array as Float32Array;
        for (let i = 0; i < frostSparkleCount; i++) {
          const phase = (elapsed * 0.45 + i * 0.17) % 1;
          fArr[i * 3] = frostSparkleBase[i * 3] + Math.sin(elapsed * 1.8 + i) * 0.08;
          fArr[i * 3 + 1] = frostSparkleBase[i * 3 + 1] - phase * 0.85;
          fArr[i * 3 + 2] = frostSparkleBase[i * 3 + 2] + Math.cos(elapsed * 1.6 + i) * 0.08;
        }
        fAttr.needsUpdate = true;
      }

      // #14 Aurora Reflection / Shimmer on Ice Rink
      const wantAuroraRink =
        skyMood === 'aurora' ? 0.24 : skyMood === 'dusk' ? 0.1 : 0.02;
      const pulse = reducedMotion ? 1 : 0.85 + Math.sin(elapsed * 1.6) * 0.15;
      rinkAuroraMat.opacity = THREE.MathUtils.damp(
        rinkAuroraMat.opacity,
        wantAuroraRink * pulse,
        3.0,
        dt,
      );
      if (skyMood === 'dusk') {
        rinkAuroraMat.color.setHex(0xfbbf24);
      } else {
        rinkAuroraMat.color.setHex(0x34d399);
      }

      // #13 Snow Footprints fade & matrix update
      let dirtyFootprints = false;
      for (let i = 0; i < footprintMax; i++) {
        const fp = footprintSlots[i];
        if (!fp.active) continue;
        dirtyFootprints = true;
        fp.age += dt;
        const life = fp.age / 8.5;
        if (life >= 1) {
          fp.active = false;
          _dummy.position.set(0, -10, 0);
          _dummy.scale.set(0.001, 0.001, 0.001);
          _dummy.updateMatrix();
          footprintInst.setMatrixAt(i, _dummy.matrix);
        } else {
          const sc = 1 - life * 0.72;
          _dummy.position.set(fp.x, 0.035, fp.z);
          _dummy.rotation.set(0, fp.rotY, 0);
          _dummy.scale.set(sc, 1, sc);
          _dummy.updateMatrix();
          footprintInst.setMatrixAt(i, _dummy.matrix);
        }
      }
      if (dirtyFootprints) {
        footprintInst.instanceMatrix.needsUpdate = true;
      }
    }

    // #15 Shooting Stars / Comets across the high sky
    if (skyVisible && !reducedMotion) {
      for (let i = 0; i < comets.length; i++) {
        const c = comets[i];
        if (!c.active) {
          c.cooldown -= dt;
          if (c.cooldown <= 0) {
            c.active = true;
            c.age = 0;
            c.duration = 1.2 + (i % 2) * 0.45;
            const angle = Math.random() * Math.PI * 2;
            const radius = 64;
            c.startPos.set(
              Math.cos(angle) * radius,
              34 + Math.random() * 14,
              Math.sin(angle) * radius - 12,
            );
            c.vel
              .set(-Math.cos(angle) * 24 - 8, -7.5, -Math.sin(angle) * 24)
              .normalize()
              .multiplyScalar(32);
            c.mesh.position.copy(c.startPos);
            c.mesh.lookAt(
              c.startPos.x + c.vel.x,
              c.startPos.y + c.vel.y,
              c.startPos.z + c.vel.z,
            );
            c.mesh.visible = true;
          }
        } else {
          c.age += dt;
          const u = c.age / c.duration;
          if (u >= 1) {
            c.active = false;
            c.mesh.visible = false;
            c.mat.opacity = 0;
            c.cooldown = 4.5 + Math.random() * 6.5;
          } else {
            c.mesh.position.addScaledVector(c.vel, dt);
            c.mat.opacity = Math.sin(u * Math.PI) * 0.92;
          }
        }
      }
    }
  }

  function dispose() {
    scene.remove(rootGroup);
    scene.remove(cometGroup);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    spawnFootprint,
    update,
    dispose,
  };
}
