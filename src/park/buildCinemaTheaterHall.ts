import * as THREE from 'three';
import { drawRoundedRectPath, type ProceduralTextures } from './materials';
import {
  DEFAULT_CINEMA_MOVIES,
  type CinemaExperienceStage,
  type CinemaMovieSlot,
  type CinemaReactionKind,
  type ResolvedQualityTier,
  type TheaterCrowdLevel,
  type TheaterHallAmbience,
} from './types';

export const CINEMA_THEATER_WORLD_Z = -320;

interface AudienceGuestSlot {
  group: THREE.Group;
  head: THREE.Mesh;
  torso: THREE.Mesh;
  phase: number;
  speed: number;
  baseHeadY: number;
}

interface OpenSeatSpec {
  id: number;
  shortLabel: string;
  rowIdx: number;
  seatIdx: number;
  x: number;
  z: number;
  floorY: number;
  standX: number;
}

interface ReactionSpriteSlot {
  active: boolean;
  age: number;
  maxAge: number;
  startX: number;
  startY: number;
  startZ: number;
  driftX: number;
  driftZ: number;
  riseSpeed: number;
  baseScale: number;
  phase: number;
  sprite: THREE.Sprite;
}

export interface CinemaTheaterHandle {
  interactiveObjects: THREE.Object3D[];
  isActive: () => boolean;
  getStage: () => CinemaExperienceStage;
  setStage: (stage: CinemaExperienceStage) => void;
  setStationBackdropVisible: (visible: boolean) => void;
  enterTheaterExterior: (
    venueName: string,
    movieTitle: string,
    showtimeDate: string,
    seatLabel: string,
    editionBadge?: string,
    options?: { arrivalFromTrain?: boolean },
  ) => void;
  resetToInactive: () => void;
  updateConfigDisplay: (
    venueName: string,
    movieTitle: string,
    showtimeDate: string,
    seatLabel: string,
    editionBadge?: string,
  ) => void;
  openGateAndDoors: () => void;
  isDoorOpen: () => boolean;
  isPlayerNearGate: (worldPos: THREE.Vector3) => boolean;
  isPlayerNearTicketKiosk: (worldPos: THREE.Vector3) => boolean;
  isPlayerNearAssignedSeat: (worldPos: THREE.Vector3) => boolean;
  updateMoviesShowcase: (
    movies: CinemaMovieSlot[],
    coinCost?: number,
    ticketOwned?: boolean,
  ) => void;
  getArrivalSpawn: (outPos: THREE.Vector3) => { yaw: number; pitch: number };
  getPlatformSpawn: (outPos: THREE.Vector3) => { yaw: number; pitch: number };
  getSeatCameraPose: (outPos: THREE.Vector3) => { yaw: number; pitch: number };
  getStandUpPose: (outPos: THREE.Vector3) => { yaw: number; pitch: number };
  switchSeat: (targetIndex?: number) => { index: number; label: string };
  getActiveSeatInfo: () => { index: number; label: string };
  emitReaction: (kind: CinemaReactionKind) => void;
  triggerSnackSip: (kind: 'cocoa' | 'popcorn') => void;
  clampPlayerPosition: (worldPos: THREE.Vector3) => void;
  groundHeightAt: (worldX: number, worldZ: number) => number;
  setQualityTier: (tier: ResolvedQualityTier) => void;
  setTheaterOptions: (opts: {
    miniLoadingEnabled?: boolean;
    miniLoadingDurationSec?: number;
    crowdLevel?: TheaterCrowdLevel;
    hallAmbience?: TheaterHallAmbience;
  }) => void;
  refreshTextures: () => void;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  drawRoundedRectPath(ctx, x, y, w, h, r);
}

export function buildCinemaTheaterHall(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): CinemaTheaterHandle {
  const root = new THREE.Group();
  root.position.set(0, 0, CINEMA_THEATER_WORLD_Z);
  root.visible = false;
  scene.add(root);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const canvasTextures: THREE.CanvasTexture[] = [];
  const interactiveObjects: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = (t: THREE.CanvasTexture): THREE.CanvasTexture => {
    canvasTextures.push(t);
    return t;
  };

  let currentVenue = 'North Pole Midnight Cinema';
  let currentMovie = 'A Starlight Winter Evening';
  let currentShowtime = 'Dec 24 · 8:30 PM';
  let currentSeatLabel = 'Royal Box · Row A, Seat 07';
  let currentEditionBadge = '2027 HOLIDAY EDITION';
  let currentStage: CinemaExperienceStage = 'inactive';
  let stationBackdropVisible = false;
  let arrivalFromTrain = false;
  let qualityTier: ResolvedQualityTier = 'high';
  let gateUnlocked = false;
  let doorProgress = 0;
  let houseLightFactor = 1.0;
  let beamStrength = 0.16;
  let loadingTimer = 0;
  let gatePulseTimer = 0;
  let miniLoadingEnabled = true;
  let miniLoadingDurationSec = 1.45;
  let crowdLevel: TheaterCrowdLevel = 'full';
  let hallAmbience: TheaterHallAmbience = 'classic';
  let isDisposed = false;
  let showcaseMovies: CinemaMovieSlot[] = [
    { ...DEFAULT_CINEMA_MOVIES[0] },
    { ...DEFAULT_CINEMA_MOVIES[1] },
    { ...DEFAULT_CINEMA_MOVIES[2] },
  ];
  let showcaseCoinCost = 5;
  let showcaseTicketOwned = false;
  const showcaseLoadTokens = [0, 0, 0];
  const showcaseLastUrls = ['', '', ''];

  // Shared PBR & Festive Theater Materials
  const snowPlazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      map: textures.snowAlbedo,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const stoneTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16213c,
      roughness: 0.58,
      metalness: 0.14,
    }),
  );
  const darkFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b1224,
      roughness: 0.48,
      metalness: 0.28,
    }),
  );
  const burgundyVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.84,
      metalness: 0.06,
    }),
  );
  const crimsonCarpetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.88,
      metalness: 0.04,
      emissive: 0x2a0606,
      emissiveIntensity: 0.35,
    }),
  );
  const goldMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.24,
      metalness: 0.86,
      emissive: 0x451a03,
      emissiveIntensity: 0.25,
    }),
  );
  const doorGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.14,
      metalness: 0.15,
      transparent: true,
      opacity: 0.42,
      emissive: 0x1e3a5f,
      emissiveIntensity: 0.35,
    }),
  );
  const interiorWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x070c1a,
      roughness: 0.82,
      metalness: 0.12,
    }),
  );
  const seatVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b1520,
      roughness: 0.82,
      metalness: 0.08,
    }),
  );
  const seatVipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9f1239,
      roughness: 0.65,
      metalness: 0.18,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.18,
    }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.38,
      metalness: 0.78,
    }),
  );
  const sconceGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    }),
  );
  const pineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f3d2e,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const woodTrunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.9,
    }),
  );
  const hitboxMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  // --- 1. Exterior Courtyard Plaza, Red Carpet, Express Train Platform & Winter Pines ---
  const snowField = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(72, 46)), snowPlazaMat);
  snowField.rotation.x = -Math.PI / 2;
  snowField.position.set(2, -0.02, 16);
  snowField.receiveShadow = !isSoftwareGl;
  root.add(snowField);

  const plazaSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.5, 0.14, 15.5)), stoneTileMat);
  plazaSlab.position.set(0, 0.05, 11.5);
  plazaSlab.receiveShadow = !isSoftwareGl;
  root.add(plazaSlab);

  // Movie Hall Express Station Platform along East Edge (flush with plaza & parked train coach doorway at z=12.2)
  const stationPlatformGroup = new THREE.Group();
  root.add(stationPlatformGroup);

  const stationDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.0, 0.16, 12.0)),
    stoneTileMat,
  );
  stationDeck.position.set(10.35, 0.06, 12.2);
  stationDeck.receiveShadow = !isSoftwareGl;

  const stationSafetyEdge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.04, 12.0)),
    goldMetalMat,
  );
  stationSafetyEdge.position.set(11.28, 0.15, 12.2);

  const stationDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.85,
      emissive: 0x3b0710,
      emissiveIntensity: 0.35,
    }),
  );
  const stationWelcomeRunner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.35, 0.03, 2.2)),
    stationDoorMat,
  );
  stationWelcomeRunner.position.set(9.85, 0.155, 12.2);

  const stationWelcomeGlow = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.48, 0.72, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      }),
    ),
  );
  stationWelcomeGlow.rotation.x = -Math.PI / 2;
  stationWelcomeGlow.position.set(9.15, 0.175, 12.2);

  const stationPillarGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.12, 3.65, 10));
  const stationCanopyBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.75, 0.24, 6.8)),
    burgundyVelvetMat,
  );
  stationCanopyBeam.position.set(10.55, 3.84, 12.2);
  const stationCanopyTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.84, 0.09, 6.9)),
    goldMetalMat,
  );
  stationCanopyTrim.position.set(10.55, 3.7, 12.2);

  const stationSignCanvas = document.createElement('canvas');
  stationSignCanvas.width = 768;
  stationSignCanvas.height = 192;
  const stationSignCtx = stationSignCanvas.getContext('2d');
  if (stationSignCtx) {
    const sg = stationSignCtx.createLinearGradient(0, 0, 768, 192);
    sg.addColorStop(0, '#091124');
    sg.addColorStop(0.5, '#190f24');
    sg.addColorStop(1, '#091124');
    stationSignCtx.fillStyle = sg;
    stationSignCtx.fillRect(0, 0, 768, 192);
    stationSignCtx.strokeStyle = '#fbbf24';
    stationSignCtx.lineWidth = 8;
    stationSignCtx.strokeRect(10, 10, 748, 172);
    stationSignCtx.textAlign = 'center';
    stationSignCtx.textBaseline = 'middle';
    stationSignCtx.fillStyle = '#34d399';
    stationSignCtx.font = '700 24px "JetBrains Mono", monospace';
    stationSignCtx.fillText('DIRECT ARRIVAL · STEP OUT HERE', 384, 52);
    stationSignCtx.fillStyle = '#fef3c7';
    stationSignCtx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
    stationSignCtx.fillText('MOVIE HALL STATION', 384, 106);
    stationSignCtx.fillStyle = '#7dd3fc';
    stationSignCtx.font = '700 20px "JetBrains Mono", monospace';
    stationSignCtx.fillText('MOVIES & BOX OFFICE RIGHT AHEAD →', 384, 154);
  }
  const stationSignTex = trackTex(new THREE.CanvasTexture(stationSignCanvas));
  stationSignTex.colorSpace = THREE.SRGBColorSpace;
  const stationSignMat = trackMat(
    new THREE.MeshBasicMaterial({ map: stationSignTex, toneMapped: false }),
  );
  const stationSignGeo = trackGeo(new THREE.PlaneGeometry(4.4, 1.05));
  const stationSignTrackFace = new THREE.Mesh(stationSignGeo, stationSignMat);
  stationSignTrackFace.position.set(11.44, 3.05, 12.2);
  stationSignTrackFace.rotation.y = Math.PI / 2;
  const stationSignPlazaFace = new THREE.Mesh(stationSignGeo, stationSignMat);
  stationSignPlazaFace.position.set(9.66, 3.05, 12.2);
  stationSignPlazaFace.rotation.y = -Math.PI / 2;
  const stationSignBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 1.12, 4.5)),
    darkMetalMat,
  );
  stationSignBack.position.set(10.55, 3.05, 12.2);

  stationPlatformGroup.add(
    stationDeck,
    stationSafetyEdge,
    stationWelcomeRunner,
    stationWelcomeGlow,
    stationCanopyBeam,
    stationCanopyTrim,
    stationSignBack,
    stationSignTrackFace,
    stationSignPlazaFace,
  );

  [9.2, 15.2].forEach((pz) => {
    const sp = new THREE.Mesh(stationPillarGeo, goldMetalMat);
    sp.position.set(10.55, 1.9, pz);
    stationPlatformGroup.add(sp);
  });

  const redCarpetOutside = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.4, 0.05, 13.4)),
    crimsonCarpetMat,
  );
  redCarpetOutside.position.set(0, 0.14, 10.6);
  root.add(redCarpetOutside);

  const carpetTrimGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.06, 13.4));
  [-1.72, 1.72].forEach((tx) => {
    const trim = new THREE.Mesh(carpetTrimGeo, goldMetalMat);
    trim.position.set(tx, 0.14, 10.6);
    root.add(trim);
  });

  // Glowing Entrance Bollards along Red Carpet + Station Platform Edge
  const bollardPostGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 1.05, 10));
  const bollardOrbGeo = trackGeo(new THREE.SphereGeometry(0.14, 10, 10));
  const bollardOrbMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
    }),
  );
  [6.4, 9.6, 12.8, 15.6].forEach((bz) => {
    [-2.05, 2.05].forEach((bx) => {
      const post = new THREE.Mesh(bollardPostGeo, goldMetalMat);
      post.position.set(bx, 0.62, bz);
      const orb = new THREE.Mesh(bollardOrbGeo, bollardOrbMat);
      orb.position.set(bx, 1.22, bz);
      root.add(post, orb);
    });
  });
  [7.4, 17.0].forEach((bz) => {
    const post = new THREE.Mesh(bollardPostGeo, goldMetalMat);
    post.position.set(10.95, 0.62, bz);
    const orb = new THREE.Mesh(bollardOrbGeo, bollardOrbMat);
    orb.position.set(10.95, 1.22, bz);
    stationPlatformGroup.add(post, orb);
  });

  // Flanking Festive Pines outside theater courtyard (east pines set cleanly outside the train track x=12.9)
  const pineTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 1.4, 8));
  const pineLowGeo = trackGeo(new THREE.ConeGeometry(1.75, 2.8, 8));
  const pineTopGeo = trackGeo(new THREE.ConeGeometry(1.25, 2.4, 8));
  [
    [-8.6, 8.2],
    [-9.4, 13.4],
    [-7.8, 17.6],
    [16.0, 8.2],
    [16.8, 13.4],
    [15.8, 17.6],
  ].forEach(([tx, tz], idx) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(pineTrunkGeo, woodTrunkMat);
    trunk.position.y = 0.7;
    const c1 = new THREE.Mesh(pineLowGeo, pineMat);
    c1.position.y = 2.4;
    const c2 = new THREE.Mesh(pineTopGeo, pineMat);
    c2.position.y = 4.1;
    const bulb = new THREE.Mesh(bollardOrbGeo, bollardOrbMat);
    bulb.position.y = 5.4;
    tree.add(trunk, c1, c2, bulb);
    tree.scale.setScalar(0.92 + (idx % 3) * 0.14);
    root.add(tree);
  });

  // --- 2. 3D Movie Theater Building Shell & Art-Deco Facade ---
  // Auditorium / Foyer interior floor
  const foyerFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.0, 0.2, 6.2)),
    stoneTileMat,
  );
  foyerFloor.position.set(0, 0.04, 1.3);
  root.add(foyerFloor);

  // Main Center Velvet Aisle leading down into hall
  const aisleCarpet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.2, 0.06, 17.6)),
    crimsonCarpetMat,
  );
  aisleCarpet.position.set(0, 0.15, -4.6);
  root.add(aisleCarpet);

  // Front Auditorium Floor Slab (from z = 1.2 to z = -19.8)
  const hallFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.0, 0.2, 22.0)),
    interiorWallMat,
  );
  hallFloor.position.set(0, 0.02, -9.8);
  root.add(hallFloor);

  // Auditorium Ceiling & Side/Back Enclosures
  const hallCeiling = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.4, 0.4, 24.4)),
    darkFacadeMat,
  );
  hallCeiling.position.set(0, 9.8, -7.8);
  root.add(hallCeiling);

  const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.6, 10.0, 24.6));
  const leftWall = new THREE.Mesh(sideWallGeo, interiorWallMat);
  leftWall.position.set(-11.1, 5.0, -7.8);
  const rightWall = new THREE.Mesh(sideWallGeo, interiorWallMat);
  rightWall.position.set(11.1, 5.0, -7.8);
  const backScreenWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.6, 10.0, 0.6)),
    interiorWallMat,
  );
  backScreenWall.position.set(0, 5.0, -19.8);
  root.add(leftWall, rightWall, backScreenWall);

  // Front Facade Wall segments flanking double doorway (doorway opening x = -1.85..+1.85, y = 0..4.0)
  const facadeLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.6, 10.0, 0.65)),
    darkFacadeMat,
  );
  facadeLeft.position.set(-6.65, 5.0, 4.2);
  const facadeRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.6, 10.0, 0.65)),
    darkFacadeMat,
  );
  facadeRight.position.set(6.65, 5.0, 4.2);
  const facadeHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.8, 6.0, 0.65)),
    darkFacadeMat,
  );
  facadeHeader.position.set(0, 7.0, 4.2);
  root.add(facadeLeft, facadeRight, facadeHeader);

  // Gold Art-Deco Pillars on Facade
  const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 9.6, 12));
  [-9.6, -5.8, -2.1, 2.1, 5.8, 9.6].forEach((px) => {
    const pillar = new THREE.Mesh(pillarGeo, goldMetalMat);
    pillar.position.set(px, 4.8, 4.55);
    root.add(pillar);
  });

  // Glowing Portico Canopy over Entrance
  const canopyBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 0.46, 2.5)),
    burgundyVelvetMat,
  );
  canopyBase.position.set(0, 4.35, 5.45);
  const canopyGoldTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.4, 0.14, 2.65)),
    goldMetalMat,
  );
  canopyGoldTrim.position.set(0, 4.12, 5.45);
  root.add(canopyBase, canopyGoldTrim);

  // Animated Chasing Marquee Bulbs along Canopy
  const marqueeBulbs: THREE.Mesh[] = [];
  const marqueeBulbGeo = trackGeo(new THREE.SphereGeometry(0.08, 8, 8));
  const marqueeBulbMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
    }),
  );
  for (let i = 0; i < 15; i++) {
    const bx = -3.3 + (i / 14) * 6.6;
    const b = new THREE.Mesh(marqueeBulbGeo, marqueeBulbMat.clone());
    trackMat(b.material as THREE.Material);
    b.position.set(bx, 4.36, 6.72);
    root.add(b);
    marqueeBulbs.push(b);
  }

  // --- Dynamic CanvasTexture: Upper Cinema Marquee ---
  const marqueeCanvas = document.createElement('canvas');
  marqueeCanvas.width = 1024;
  marqueeCanvas.height = 256;
  const marqueeCtx = marqueeCanvas.getContext('2d');
  const marqueeTex = trackTex(new THREE.CanvasTexture(marqueeCanvas));
  marqueeTex.colorSpace = THREE.SRGBColorSpace;
  const marqueeSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(10.6, 2.55)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: marqueeTex,
      }),
    ),
  );
  marqueeSign.position.set(0, 8.22, 4.62);
  const marqueeFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.0, 2.9, 0.22)),
    goldMetalMat,
  );
  marqueeFrame.position.set(0, 8.22, 4.48);
  root.add(marqueeFrame, marqueeSign);

  // --- Dynamic 3-Movie Rotating Custom Image Showcase (Upper Canopy Hero Prism + Foyer Pedestal) ---
  const showcaseCanvases: HTMLCanvasElement[] = [];
  const showcaseCtxs: (CanvasRenderingContext2D | null)[] = [];
  const showcaseTexs: THREE.CanvasTexture[] = [];
  const showcaseMats: THREE.MeshBasicMaterial[] = [];

  for (let i = 0; i < 3; i++) {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 512;
    const ctx = c.getContext('2d');
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    showcaseCanvases.push(c);
    showcaseCtxs.push(ctx);
    showcaseTexs.push(tex);
    showcaseMats.push(mat);
  }

  const buildPosterPrismGroup = (
    panelWidth: number,
    panelHeight: number,
    ringRadius: number,
  ): THREE.Group => {
    const prism = new THREE.Group();
    const apothem = panelWidth / (2 * Math.sqrt(3)) + 0.05;
    const panelGeo = trackGeo(new THREE.PlaneGeometry(panelWidth, panelHeight));
    const frameGeo = trackGeo(
      new THREE.BoxGeometry(panelWidth + 0.14, panelHeight + 0.14, 0.06),
    );
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      const side = new THREE.Group();
      side.rotation.y = angle;
      const frame = new THREE.Mesh(frameGeo, goldMetalMat);
      frame.position.set(0, 0, apothem);
      const face = new THREE.Mesh(panelGeo, showcaseMats[i]);
      face.position.set(0, 0, apothem + 0.036);
      side.add(frame, face);
      prism.add(side);
    }
    const crownCapGeo = trackGeo(
      new THREE.CylinderGeometry(ringRadius, ringRadius * 1.06, 0.12, 18),
    );
    const topCap = new THREE.Mesh(crownCapGeo, goldMetalMat);
    topCap.position.y = panelHeight * 0.5 + 0.12;
    const botCap = new THREE.Mesh(crownCapGeo, goldMetalMat);
    botCap.position.y = -panelHeight * 0.5 - 0.12;
    prism.add(topCap, botCap);
    return prism;
  };

  // Hero Upper-Canopy Rotating 3-Movie Showcase (Directly centered above the entrance doors)
  const heroShowcaseMount = new THREE.Group();
  heroShowcaseMount.position.set(0, 4.58, 5.45);
  const heroShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 0.45, 12)),
    goldMetalMat,
  );
  heroShaft.position.y = 0.18;
  const heroShowcaseRotor = buildPosterPrismGroup(1.42, 1.88, 0.88);
  heroShowcaseRotor.position.y = 1.38;
  const heroFinial = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.18, 0)),
    goldMetalMat,
  );
  heroFinial.position.y = 2.58;
  heroShowcaseMount.add(heroShaft, heroShowcaseRotor, heroFinial);
  root.add(heroShowcaseMount);

  // Secondary Eye-Level Rotating 3-Movie Showcase on Left Foyer Promenade
  const foyerCarouselGroup = new THREE.Group();
  foyerCarouselGroup.position.set(-2.65, 0.14, 10.4);
  const foyerCarouselBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.58, 0.68, 1.05, 16)),
    darkFacadeMat,
  );
  foyerCarouselBase.position.y = 0.525;
  const foyerCarouselRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 0.1, 16)),
    goldMetalMat,
  );
  foyerCarouselRim.position.y = 1.06;
  const foyerCarouselRotor = buildPosterPrismGroup(0.84, 1.12, 0.52);
  foyerCarouselRotor.position.y = 1.82;
  foyerCarouselGroup.add(foyerCarouselBase, foyerCarouselRim, foyerCarouselRotor);
  root.add(foyerCarouselGroup);

  // --- Movie Hall Box Office / Ticket Counter Kiosk (Inside Foyer Walkway) ---
  const ticketCounterGroup = new THREE.Group();
  ticketCounterGroup.position.set(2.65, 0.14, 9.25);
  ticketCounterGroup.rotation.y = -0.34;
  root.add(ticketCounterGroup);

  const counterDeskBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.75, 1.05, 0.88)),
    darkFacadeMat,
  );
  counterDeskBase.position.y = 0.525;
  const counterMarbleTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.88, 0.12, 0.98)),
    goldMetalMat,
  );
  counterMarbleTop.position.y = 1.08;
  const counterFrontTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.62, 0.72, 0.06)),
    burgundyVelvetMat,
  );
  counterFrontTrim.position.set(0, 0.52, 0.44);

  const counterPillarGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.28, 10));
  [-0.78, 0.78].forEach((px) => {
    const p = new THREE.Mesh(counterPillarGeo, goldMetalMat);
    p.position.set(px, 1.76, -0.22);
    ticketCounterGroup.add(p);
  });

  const counterCanopy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.94, 0.22, 0.92)),
    burgundyVelvetMat,
  );
  counterCanopy.position.set(0, 2.48, 0.02);
  const counterCanopyGold = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.02, 0.08, 0.98)),
    goldMetalMat,
  );
  counterCanopyGold.position.set(0, 2.34, 0.02);

  const ticketKioskCrest = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.18, 0)),
    goldMetalMat,
  );
  ticketKioskCrest.position.set(0, 2.86, 0.06);

  const ticketCounterCanvas = document.createElement('canvas');
  ticketCounterCanvas.width = 512;
  ticketCounterCanvas.height = 256;
  const ticketCounterCtx = ticketCounterCanvas.getContext('2d');
  const ticketCounterTex = trackTex(new THREE.CanvasTexture(ticketCounterCanvas));
  ticketCounterTex.colorSpace = THREE.SRGBColorSpace;
  const ticketCounterSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.66, 0.82)),
    trackMat(new THREE.MeshBasicMaterial({ map: ticketCounterTex, toneMapped: false })),
  );
  ticketCounterSign.position.set(0, 1.76, 0.02);

  const ticketCounterHitMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 2.9, 1.45)),
    hitboxMat,
  );
  ticketCounterHitMesh.position.set(0, 1.45, 0.1);
  ticketCounterHitMesh.userData = { interactiveType: 'cinema-hall-ticket-kiosk' };
  interactiveObjects.push(ticketCounterHitMesh);

  ticketCounterGroup.add(
    counterDeskBase,
    counterMarbleTop,
    counterFrontTrim,
    counterCanopy,
    counterCanopyGold,
    ticketKioskCrest,
    ticketCounterSign,
    ticketCounterHitMesh,
  );

  // --- Dynamic CanvasTexture: Left & Right Movie Poster Cases ---
  const posterCanvas = document.createElement('canvas');
  posterCanvas.width = 512;
  posterCanvas.height = 680;
  const posterCtx = posterCanvas.getContext('2d');
  const posterTex = trackTex(new THREE.CanvasTexture(posterCanvas));
  posterTex.colorSpace = THREE.SRGBColorSpace;
  const posterGeo = trackGeo(new THREE.PlaneGeometry(1.75, 2.35));
  const posterFrameGeo = trackGeo(new THREE.BoxGeometry(1.96, 2.56, 0.14));
  const posterMat = trackMat(new THREE.MeshBasicMaterial({ map: posterTex }));

  [-4.05, 4.05].forEach((px) => {
    const frame = new THREE.Mesh(posterFrameGeo, goldMetalMat);
    frame.position.set(px, 2.45, 4.54);
    const poster = new THREE.Mesh(posterGeo, posterMat);
    poster.position.set(px, 2.45, 4.63);
    root.add(frame, poster);
  });

  // --- Dynamic CanvasTexture: Glowing Dark-Glass Lobby "Now Showing" Standing Board ---
  const lobbyBoardGroup = new THREE.Group();
  lobbyBoardGroup.position.set(-2.75, 0.12, 7.65);
  lobbyBoardGroup.rotation.y = 0.34;
  root.add(lobbyBoardGroup);

  const lobbyPedestal = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.48, 0.14, 0.52)),
    goldMetalMat,
  );
  lobbyPedestal.position.set(0, 0.07, 0);

  const lobbyStandPostGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 1.05, 10));
  const lobbyPostLeft = new THREE.Mesh(lobbyStandPostGeo, darkMetalMat);
  lobbyPostLeft.position.set(-0.56, 0.56, 0);
  const lobbyPostRight = new THREE.Mesh(lobbyStandPostGeo, darkMetalMat);
  lobbyPostRight.position.set(0.56, 0.56, 0);

  const lobbyBoardFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.56, 2.02, 0.14)),
    goldMetalMat,
  );
  lobbyBoardFrame.position.set(0, 1.98, 0);

  const lobbyBoardBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.44, 1.9, 0.15)),
    darkFacadeMat,
  );
  lobbyBoardBack.position.set(0, 1.98, 0);

  const lobbyBoardCanvas = document.createElement('canvas');
  lobbyBoardCanvas.width = 512;
  lobbyBoardCanvas.height = 680;
  const lobbyBoardCtx = lobbyBoardCanvas.getContext('2d');
  const lobbyBoardTex = trackTex(new THREE.CanvasTexture(lobbyBoardCanvas));
  lobbyBoardTex.colorSpace = THREE.SRGBColorSpace;

  const lobbyBoardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.38, 1.84)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: lobbyBoardTex,
        toneMapped: false,
      }),
    ),
  );
  lobbyBoardFace.position.set(0, 1.98, 0.082);

  const lobbyBoardHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glowHaloSprite,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const lobbyBoardHalo = new THREE.Sprite(lobbyBoardHaloMat);
  lobbyBoardHalo.position.set(0, 2.0, -0.05);
  lobbyBoardHalo.scale.set(3.4, 3.8, 1);

  lobbyBoardGroup.add(
    lobbyBoardHalo,
    lobbyPedestal,
    lobbyPostLeft,
    lobbyPostRight,
    lobbyBoardFrame,
    lobbyBoardBack,
    lobbyBoardFace,
  );

  // --- 3. Entrance Double Glass & Gold Doors ---
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.82, 0.12, 4.2);
  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.82, 0.12, 4.2);

  const doorPanelGeo = trackGeo(new THREE.BoxGeometry(1.8, 3.65, 0.1));
  const doorGlassGeo = trackGeo(new THREE.BoxGeometry(1.42, 2.85, 0.12));
  const doorHandleGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8));

  const leftFrame = new THREE.Mesh(doorPanelGeo, darkMetalMat);
  leftFrame.position.set(0.9, 1.82, 0);
  const leftGlass = new THREE.Mesh(doorGlassGeo, doorGlassMat);
  leftGlass.position.set(0.9, 1.92, 0);
  const leftHandle = new THREE.Mesh(doorHandleGeo, goldMetalMat);
  leftHandle.position.set(1.66, 1.4, 0.09);
  leftDoorPivot.add(leftFrame, leftGlass, leftHandle);

  const rightFrame = new THREE.Mesh(doorPanelGeo, darkMetalMat);
  rightFrame.position.set(-0.9, 1.82, 0);
  const rightGlass = new THREE.Mesh(doorGlassGeo, doorGlassMat);
  rightGlass.position.set(-0.9, 1.92, 0);
  const rightHandle = new THREE.Mesh(doorHandleGeo, goldMetalMat);
  rightHandle.position.set(-1.66, 1.4, 0.09);
  rightDoorPivot.add(rightFrame, rightGlass, rightHandle);

  root.add(leftDoorPivot, rightDoorPivot);

  // --- 4. Ticket Gate / Turnstile Kiosk at Entrance ---
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0.14, 6.25);
  root.add(gateGroup);

  const kioskBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 1.18, 0.62)),
    darkMetalMat,
  );
  kioskBody.position.set(1.52, 0.59, 0);
  const kioskTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.1, 0.68)),
    goldMetalMat,
  );
  kioskTrim.position.set(1.52, 1.18, 0);

  const leftPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 1.05, 10)),
    goldMetalMat,
  );
  leftPost.position.set(-1.52, 0.52, 0);

  const turnstilePivot = new THREE.Group();
  turnstilePivot.position.set(1.24, 0.92, 0);
  const barrierArm = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.56, 8)),
    goldMetalMat,
  );
  barrierArm.rotation.z = Math.PI / 2;
  barrierArm.position.set(-1.28, 0, 0);
  turnstilePivot.add(barrierArm);

  // Ticket Gate Scanner Canvas Screen
  const gateCanvas = document.createElement('canvas');
  gateCanvas.width = 512;
  gateCanvas.height = 256;
  const gateCtx = gateCanvas.getContext('2d');
  const gateTex = trackTex(new THREE.CanvasTexture(gateCanvas));
  gateTex.colorSpace = THREE.SRGBColorSpace;

  const gateDisplay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.56, 0.34)),
    trackMat(new THREE.MeshBasicMaterial({ map: gateTex })),
  );
  gateDisplay.position.set(1.52, 1.42, 0.12);
  gateDisplay.rotation.x = -0.35;

  const gateStatusMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.92,
    }),
  );
  const gateHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.03, 10, 28)),
    gateStatusMat,
  );
  gateHalo.rotation.x = Math.PI / 2;
  gateHalo.position.set(1.52, 1.24, 0);

  const gateHitMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.6, 2.2, 1.8)),
    hitboxMat,
  );
  gateHitMesh.position.set(0, 1.05, 0);
  gateHitMesh.userData = { interactiveType: 'cinema-gate' };
  interactiveObjects.push(gateHitMesh);

  gateGroup.add(kioskBody, kioskTrim, leftPost, turnstilePivot, gateDisplay, gateHalo, gateHitMesh);

  // --- 5. Auditorium Lights & Sconces (Pooled to keep mobile PointLight uniform count low) ---
  const foyerLight = new THREE.PointLight(0xfde68a, 4.0, 26, 1.35);
  foyerLight.position.set(0, 4.8, 6.2);
  root.add(foyerLight);

  const hallHouseLights: THREE.PointLight[] = [];
  [-1.5, -8.5].forEach((hz) => {
    [-9.2, 9.2].forEach((hx) => {
      const sconceBack = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.44, 0.36)),
        goldMetalMat,
      );
      sconceBack.position.set(hx < 0 ? -10.7 : 10.7, 3.6, hz);
      const sconceBulb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.16, 10, 10)),
        sconceGlowMat,
      );
      sconceBulb.position.set(hx < 0 ? -10.5 : 10.5, 3.68, hz);
      root.add(sconceBack, sconceBulb);
    });
  });

  // Single warm auditorium ceiling PointLight spanning both rows so shaders stay fast on mobile GPUs
  const sharedHallLight = new THREE.PointLight(0xfde68a, 4.2, 28, 1.3);
  sharedHallLight.position.set(0, 4.8, -5.0);
  root.add(sharedHallLight);
  hallHouseLights.push(sharedHallLight);

  // Warm Floor Aisle Step Strips
  const aisleStripGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.04, 15.8));
  const aisleStripMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.78,
    }),
  );
  [-1.62, 1.62].forEach((ax) => {
    const strip = new THREE.Mesh(aisleStripGeo, aisleStripMat);
    strip.position.set(ax, 0.16, -4.6);
    root.add(strip);
  });

  // --- 6. Tiered Auditorium Seating & Lively Fellow Audience Guests ---
  const seatBaseGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.42, 0.94));
  const seatBackGeo = trackGeo(new THREE.BoxGeometry(1.16, 1.05, 0.24));
  const seatArmGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.78));
  const riserGeo = trackGeo(new THREE.BoxGeometry(7.2, 0.26, 2.25));

  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 0.68, 10));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.19, 10, 10));
  const hatGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.3, 10));
  const scarfGeo = trackGeo(new THREE.TorusGeometry(0.19, 0.055, 8, 14));

  const guestShirtColors = [0x1e3a5f, 0x064e3b, 0x4c1d95, 0x7c2d12, 0x312e81, 0x134e4a];
  const guestHatColors = [0xff5a5f, 0x34d399, 0x7dd3fc, 0xfbbf24];
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6b89c,
      roughness: 0.72,
    }),
  );
  const shirtMats = guestShirtColors.map((c) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.85,
      }),
    ),
  );
  const hatMats = guestHatColors.map((c) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.7,
        emissive: c,
        emissiveIntensity: 0.14,
      }),
    ),
  );

  // Assigned VIP + Switchable Open Seats across Rows A, B, C
  const ROW_Z_VALUES = [-7.6, -5.0, -2.4, 0.2];
  const ROW_ELEVATIONS = [0.08, 0.34, 0.60, 0.86];
  const SEAT_XS = [-7.65, -5.92, -4.2, -2.48, 2.48, 4.2, 5.92, 7.65];

  const OPEN_SEATS: OpenSeatSpec[] = [
    {
      id: 0,
      shortLabel: 'Royal Box · Row B, Seat 07',
      rowIdx: 1,
      seatIdx: 4,
      x: SEAT_XS[4],
      z: ROW_Z_VALUES[1],
      floorY: ROW_ELEVATIONS[1],
      standX: 0.85,
    },
    {
      id: 1,
      shortLabel: 'Starlight Front · Row A, Seat 04',
      rowIdx: 0,
      seatIdx: 3,
      x: SEAT_XS[3],
      z: ROW_Z_VALUES[0],
      floorY: ROW_ELEVATIONS[0],
      standX: -0.85,
    },
    {
      id: 2,
      shortLabel: 'Balcony Lounge · Row C, Seat 06',
      rowIdx: 2,
      seatIdx: 5,
      x: SEAT_XS[5],
      z: ROW_Z_VALUES[2],
      floorY: ROW_ELEVATIONS[2],
      standX: 0.95,
    },
  ];
  let activeSeatIndex = 0;

  const seatOpenAltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x881337,
      roughness: 0.68,
      metalness: 0.14,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.1,
    }),
  );

  const audienceGuests: AudienceGuestSlot[] = [];

  // Seat occupation mask so rows look lively & warm while keeping all 3 open seats clear
  const isOccupiedByGuest = (rIdx: number, sIdx: number) => {
    for (let o = 0; o < OPEN_SEATS.length; o++) {
      if (OPEN_SEATS[o].rowIdx === rIdx && OPEN_SEATS[o].seatIdx === sIdx) return false;
    }
    if (rIdx === 1 && sIdx === 5) return false; // Elbow space right beside Row B VIP seat
    return (
      (rIdx === 0 && (sIdx === 0 || sIdx === 2 || sIdx === 5 || sIdx === 7)) ||
      (rIdx === 1 && (sIdx === 1 || sIdx === 3 || sIdx === 6 || sIdx === 7)) ||
      (rIdx === 2 && (sIdx === 0 || sIdx === 2 || sIdx === 4 || sIdx === 7)) ||
      (rIdx === 3 && (sIdx === 1 || sIdx === 3 || sIdx === 5 || sIdx === 6))
    );
  };

  let guestCounter = 0;
  const openSeatMeshes: { cushion: THREE.Mesh; backrest: THREE.Mesh; armL: THREE.Mesh; armR: THREE.Mesh }[] = [];

  ROW_Z_VALUES.forEach((rz, rIdx) => {
    const floorY = ROW_ELEVATIONS[rIdx];
    if (floorY > 0.12) {
      [-5.35, 5.35].forEach((sideX) => {
        const riser = new THREE.Mesh(riserGeo, darkMetalMat);
        riser.position.set(sideX, floorY * 0.5 + 0.06, rz);
        root.add(riser);
      });
    }

    SEAT_XS.forEach((sx, sIdx) => {
      const openSeat = OPEN_SEATS.find((o) => o.rowIdx === rIdx && o.seatIdx === sIdx);
      const isActiveOpen = openSeat?.id === activeSeatIndex;
      const seatGroup = new THREE.Group();
      seatGroup.position.set(sx, floorY, rz);

      const cushionMat = isActiveOpen ? seatVipMat : openSeat ? seatOpenAltMat : seatVelvetMat;
      const armMat = isActiveOpen ? goldMetalMat : openSeat ? goldMetalMat : darkMetalMat;

      const cushion = new THREE.Mesh(seatBaseGeo, cushionMat);
      cushion.position.set(0, 0.34, 0);
      const backrest = new THREE.Mesh(seatBackGeo, cushionMat);
      backrest.position.set(0, 0.88, 0.42);
      const armL = new THREE.Mesh(seatArmGeo, armMat);
      armL.position.set(-0.62, 0.6, 0.04);
      const armR = new THREE.Mesh(seatArmGeo, armMat);
      armR.position.set(0.62, 0.6, 0.04);
      seatGroup.add(cushion, backrest, armL, armR);
      root.add(seatGroup);

      if (openSeat) {
        openSeatMeshes[openSeat.id] = { cushion, backrest, armL, armR };
        const seatHitMesh = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.75, 2.1, 1.6)),
          hitboxMat,
        );
        seatHitMesh.position.set(sx, floorY + 1.0, rz);
        seatHitMesh.userData = {
          interactiveType: 'cinema-assigned-seat',
          seatIndex: openSeat.id,
        };
        interactiveObjects.push(seatHitMesh);
        root.add(seatHitMesh);
      }

      if (isOccupiedByGuest(rIdx, sIdx)) {
        const gGroup = new THREE.Group();
        gGroup.position.set(sx, floorY + 0.56, rz + 0.08);
        // Subtle inward angle facing the big front screen
        gGroup.rotation.y = Math.atan2(-sx, 13.5) * 0.45;

        const shirtMat = shirtMats[guestCounter % shirtMats.length];
        const hatMat = hatMats[guestCounter % hatMats.length];

        const torso = new THREE.Mesh(torsoGeo, shirtMat);
        torso.position.y = 0.34;
        const scarf = new THREE.Mesh(scarfGeo, hatMat);
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = 0.66;
        const head = new THREE.Mesh(headGeo, skinMat);
        head.position.y = 0.88;
        if (guestCounter % 2 === 0) {
          const hat = new THREE.Mesh(hatGeo, hatMat);
          hat.position.set(0, 0.22, 0);
          head.add(hat);
        }
        gGroup.add(torso, scarf, head);
        root.add(gGroup);

        audienceGuests.push({
          group: gGroup,
          head,
          torso,
          phase: guestCounter * 0.95,
          speed: 1.15 + (guestCounter % 4) * 0.22,
          baseHeadY: 0.88,
        });
        guestCounter += 1;
      }
    });
  });

  // --- Visitor Active VIP Seat Beacon, Placard & Cozy Snack/Cocoa Tray ---
  const activeInitialSeat = OPEN_SEATS[0];

  const vipFloorHalo = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.68, 0.92, 28)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.82,
      }),
    ),
  );
  vipFloorHalo.rotation.x = -Math.PI / 2;
  vipFloorHalo.position.set(activeInitialSeat.x, activeInitialSeat.floorY + 0.14, activeInitialSeat.z);
  root.add(vipFloorHalo);

  const vipDiamondBeacon = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.24, 0)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
      }),
    ),
  );
  vipDiamondBeacon.position.set(activeInitialSeat.x, activeInitialSeat.floorY + 2.08, activeInitialSeat.z);
  root.add(vipDiamondBeacon);

  const seatSignCanvas = document.createElement('canvas');
  seatSignCanvas.width = 512;
  seatSignCanvas.height = 160;
  const seatSignCtx = seatSignCanvas.getContext('2d');
  const seatSignTex = trackTex(new THREE.CanvasTexture(seatSignCanvas));
  seatSignTex.colorSpace = THREE.SRGBColorSpace;
  const seatSignPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.36, 0.42)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: seatSignTex,
        transparent: true,
      }),
    ),
  );
  seatSignPlane.position.set(activeInitialSeat.x, activeInitialSeat.floorY + 1.65, activeInitialSeat.z + 0.36);
  root.add(seatSignPlane);

  // Cozy Side Table + Hot Cocoa Mug + Butter Popcorn Bucket beside active seat
  const snackTrayGroup = new THREE.Group();
  snackTrayGroup.position.set(
    activeInitialSeat.x + 0.78,
    activeInitialSeat.floorY,
    activeInitialSeat.z - 0.18,
  );
  root.add(snackTrayGroup);

  const trayStand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.035, 0.05, 0.58, 10)),
    goldMetalMat,
  );
  trayStand.position.set(0, 0.29, 0);
  const trayPlatter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.25, 0.23, 0.04, 16)),
    darkMetalMat,
  );
  trayPlatter.position.set(0, 0.59, 0);
  const trayGoldRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.24, 0.015, 8, 22)),
    goldMetalMat,
  );
  trayGoldRim.rotation.x = Math.PI / 2;
  trayGoldRim.position.set(0, 0.61, 0);

  // Popcorn Bucket
  const popcornBucket = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.2, 12)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.6,
        metalness: 0.08,
      }),
    ),
  );
  popcornBucket.position.set(-0.09, 0.71, -0.02);
  const popcornBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.102, 0.092, 0.05, 12)),
    goldMetalMat,
  );
  popcornBand.position.set(-0.09, 0.73, -0.02);
  const popcornPuffGeo = trackGeo(new THREE.SphereGeometry(0.042, 7, 7));
  const popcornPuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.78,
      emissive: 0x713f12,
      emissiveIntensity: 0.18,
    }),
  );
  const popcornCluster = new THREE.Group();
  popcornCluster.position.set(-0.09, 0.81, -0.02);
  [
    [0, 0.015, 0],
    [-0.045, 0, 0.02],
    [0.045, 0, 0.015],
    [0.01, 0.01, -0.045],
    [-0.03, 0.015, -0.03],
  ].forEach(([px, py, pz]) => {
    const puff = new THREE.Mesh(popcornPuffGeo, popcornPuffMat);
    puff.position.set(px, py, pz);
    popcornCluster.add(puff);
  });

  // Hot Cocoa & Marshmallow Mug
  const cocoaMugGroup = new THREE.Group();
  cocoaMugGroup.position.set(0.1, 0.69, 0.06);
  const mugBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.14, 12)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.35,
        metalness: 0.15,
      }),
    ),
  );
  const cocoaSurface = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.015, 12)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x451a03,
        roughness: 0.3,
        emissive: 0x78350f,
        emissiveIntensity: 0.25,
      }),
    ),
  );
  cocoaSurface.position.y = 0.066;
  const marshmallowMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 8)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfefce8,
        roughness: 0.7,
      }),
    ),
  );
  marshmallowMesh.position.set(0.012, 0.078, -0.008);
  cocoaMugGroup.add(mugBody, cocoaSurface, marshmallowMesh);

  const cocoaSteamMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.snowflakeSprite,
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  const cocoaSteam1 = new THREE.Sprite(cocoaSteamMat);
  cocoaSteam1.position.set(0.1, 0.86, 0.06);
  cocoaSteam1.scale.set(0.14, 0.14, 1);
  const cocoaSteam2 = new THREE.Sprite(cocoaSteamMat);
  cocoaSteam2.position.set(0.11, 0.96, 0.05);
  cocoaSteam2.scale.set(0.18, 0.18, 1);

  // Cozy Frosted Mini Lantern beside Cocoa & Popcorn on Side Table
  const miniLanternGroup = new THREE.Group();
  miniLanternGroup.position.set(0.01, 0.62, -0.14);
  const miniLanternBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.046, 0.052, 0.025, 10)),
    goldMetalMat,
  );
  const miniLanternGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    }),
  );
  const miniLanternGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.09, 10)),
    miniLanternGlassMat,
  );
  miniLanternGlass.position.y = 0.058;
  const miniLanternCap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.05, 0.036, 10)),
    goldMetalMat,
  );
  miniLanternCap.position.y = 0.12;
  const miniLanternHalo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowHaloSprite,
        color: 0xfef08a,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  miniLanternHalo.position.set(0, 0.06, 0);
  miniLanternHalo.scale.set(0.55, 0.55, 1);
  miniLanternGroup.add(miniLanternBase, miniLanternGlass, miniLanternCap, miniLanternHalo);

  // Cozy Velvet Throw Pillow on Active Seat
  const seatPillowMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.1)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbe123c,
        emissive: 0x4c0519,
        emissiveIntensity: 0.22,
        roughness: 0.72,
      }),
    ),
  );
  seatPillowMesh.position.set(
    activeInitialSeat.x - 0.2,
    activeInitialSeat.floorY + 0.64,
    activeInitialSeat.z - 0.12,
  );
  seatPillowMesh.rotation.set(-0.24, 0.22, 0.14);
  root.add(seatPillowMesh);

  const snackHitMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 10)),
    hitboxMat,
  );
  snackHitMesh.position.set(0, 0.75, 0);
  snackHitMesh.userData = { interactiveType: 'cinema-snack' };
  interactiveObjects.push(snackHitMesh);

  snackTrayGroup.add(
    trayStand,
    trayPlatter,
    trayGoldRim,
    popcornBucket,
    popcornBand,
    popcornCluster,
    cocoaMugGroup,
    cocoaSteam1,
    cocoaSteam2,
    miniLanternGroup,
    snackHitMesh,
  );

  // --- Pre-allocated 3D Floating Audience Reaction Badges (👏, ✨, ❤️, 🎉) ---
  const reactionTextures: Record<CinemaReactionKind, THREE.CanvasTexture> = {
    '👏': trackTex(
      (() => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d')!;
        drawRoundedRect(ctx, 14, 14, 100, 100, 32);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.fillText('👏', 64, 68);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      })(),
    ),
    '✨': trackTex(
      (() => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d')!;
        drawRoundedRect(ctx, 14, 14, 100, 100, 32);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.fillText('✨', 64, 68);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      })(),
    ),
    '❤️': trackTex(
      (() => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d')!;
        drawRoundedRect(ctx, 14, 14, 100, 100, 32);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 90, 95, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.fillText('❤️', 64, 68);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      })(),
    ),
    '🎉': trackTex(
      (() => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d')!;
        drawRoundedRect(ctx, 14, 14, 100, 100, 32);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.fillText('🎉', 64, 68);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      })(),
    ),
  };

  const reactionSlots: ReactionSpriteSlot[] = [];
  for (let i = 0; i < 14; i++) {
    const spMat = trackMat(
      new THREE.SpriteMaterial({
        map: reactionTextures['👏'],
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const sp = new THREE.Sprite(spMat);
    sp.visible = false;
    root.add(sp);
    reactionSlots.push({
      active: false,
      age: 0,
      maxAge: 2.2,
      startX: 0,
      startY: 1.5,
      startZ: -5,
      driftX: 0,
      driftZ: 0,
      riseSpeed: 1.5,
      baseScale: 0.72,
      phase: i * 0.8,
      sprite: sp,
    });
  }
  let reactionCursor = 0;
  let audienceCheerTimer = 0;
  let snackSipTimer = 0;

  // --- 7. Grand Cinema Screen, Stage, Curtains & Projector Beam ---
  const stageDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(18.6, 0.72, 3.6)),
    burgundyVelvetMat,
  );
  stageDeck.position.set(0, 0.36, -16.8);
  root.add(stageDeck);

  const stageStepLip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(18.8, 0.12, 3.72)),
    goldMetalMat,
  );
  stageStepLip.position.set(0, 0.72, -16.8);
  root.add(stageStepLip);

  // Big Cinema Screen Procedural CanvasTexture
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 576;
  const screenCtx = screenCanvas.getContext('2d');
  const screenTex = trackTex(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const screenBorder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.2, 8.5, 0.28)),
    goldMetalMat,
  );
  screenBorder.position.set(0, 5.1, -18.35);

  const cinemaScreenMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(14.6, 8.1)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: screenTex,
        toneMapped: false,
      }),
    ),
  );
  cinemaScreenMesh.position.set(0, 5.1, -18.18);
  root.add(screenBorder, cinemaScreenMesh);

  // Velvet Side Drapes flanking Cinema Screen
  const curtainGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.72, 8.8, 12));
  [-8.0, -7.45, 7.45, 8.0].forEach((cx) => {
    const drape = new THREE.Mesh(curtainGeo, burgundyVelvetMat);
    drape.position.set(cx, 5.1, -17.75);
    root.add(drape);
  });

  // Rear Projector Housing + Aligned Multi-Layer Volumetric Light Beam
  const projectorHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 0.56, 0.9)),
    darkMetalMat,
  );
  projectorHousing.position.set(0, 8.45, 3.4);
  const projectorLens = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.25, 12)),
    sconceGlowMat,
  );
  projectorLens.rotation.x = Math.PI / 2;
  projectorLens.position.set(0, 8.45, 2.9);
  root.add(projectorHousing, projectorLens);

  const projectorLensFlareMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glowHaloSprite,
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const projectorLensFlare = new THREE.Sprite(projectorLensFlareMat);
  projectorLensFlare.position.set(0, 8.45, 2.74);
  projectorLensFlare.scale.set(1.25, 1.25, 1);
  root.add(projectorLensFlare);

  const lensPos = new THREE.Vector3(0, 8.45, 2.9);
  const screenCenterPos = new THREE.Vector3(0, 5.1, -18.18);
  const beamLength = lensPos.distanceTo(screenCenterPos);
  const beamDirToLens = lensPos.clone().sub(screenCenterPos).normalize();

  const projectorBeamGroup = new THREE.Group();
  projectorBeamGroup.position.copy(lensPos).add(screenCenterPos).multiplyScalar(0.5);
  projectorBeamGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamDirToLens);
  root.add(projectorBeamGroup);

  const beamOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.025,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const beamCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.032,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const projectorBeamOuter = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(6.1, beamLength, 20, 1, true)),
    beamOuterMat,
  );
  const projectorBeamCore = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(3.2, beamLength, 16, 1, true)),
    beamCoreMat,
  );
  projectorBeamGroup.add(projectorBeamOuter, projectorBeamCore);

  // Subtle floating dust motes illuminated inside the projector beam (scaled by qualityTier)
  const beamMoteCount = 54;
  const beamMotePositions = new Float32Array(beamMoteCount * 3);
  for (let i = 0; i < beamMoteCount; i++) {
    const t = (i + 0.5) / beamMoteCount; // 0 = screen (-beamLength/2), 1 = lens (+beamLength/2)
    const y = (t - 0.5) * beamLength * 0.92;
    const maxR = (1 - t * 0.85) * 3.4;
    const angle = i * 2.39996;
    const rad = Math.sqrt(((i * 37) % 100) / 100) * maxR;
    beamMotePositions[i * 3] = Math.cos(angle) * rad;
    beamMotePositions[i * 3 + 1] = y;
    beamMotePositions[i * 3 + 2] = Math.sin(angle) * rad;
  }
  const beamMotesGeo = trackGeo(new THREE.BufferGeometry());
  beamMotesGeo.setAttribute('position', new THREE.BufferAttribute(beamMotePositions, 3));
  const beamMotesMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xfef3c7,
      size: 0.14,
      map: textures.glowHaloSprite,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const projectorBeamMotes = new THREE.Points(beamMotesGeo, beamMotesMat);
  projectorBeamMotes.visible = !isSoftwareGl;
  projectorBeamGroup.add(projectorBeamMotes);

  const screenAmbientLight = new THREE.PointLight(0x93c5fd, 2.4, 28, 1.3);
  screenAmbientLight.position.set(0, 5.0, -14.2);
  root.add(screenAmbientLight);

  // --- Procedural Canvas Texture Renderers ---
  function redrawMarqueeAndPosters() {
    if (marqueeCtx) {
      const w = marqueeCanvas.width;
      const h = marqueeCanvas.height;
      const bg = marqueeCtx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#091124');
      bg.addColorStop(0.5, '#190c18');
      bg.addColorStop(1, '#081022');
      marqueeCtx.fillStyle = bg;
      marqueeCtx.fillRect(0, 0, w, h);

      marqueeCtx.strokeStyle = '#fbbf24';
      marqueeCtx.lineWidth = 8;
      marqueeCtx.strokeRect(10, 10, w - 20, h - 20);
      marqueeCtx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
      marqueeCtx.lineWidth = 2;
      marqueeCtx.strokeRect(22, 22, w - 44, h - 44);

      marqueeCtx.textAlign = 'center';
      marqueeCtx.textBaseline = 'middle';
      marqueeCtx.fillStyle = '#fbbf24';
      marqueeCtx.font = '700 28px "JetBrains Mono", monospace';
      marqueeCtx.fillText(currentVenue.toUpperCase().slice(0, 34), w * 0.5, 68);

      marqueeCtx.fillStyle = '#f8fafc';
      marqueeCtx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
      marqueeCtx.fillText(currentMovie.slice(0, 28), w * 0.5, 146);

      marqueeCtx.fillStyle = '#34d399';
      marqueeCtx.font = '700 22px "JetBrains Mono", monospace';
      marqueeCtx.fillText(`NOW SHOWING · ${currentShowtime.toUpperCase()}`, w * 0.5, 212);
      marqueeTex.needsUpdate = true;
    }

    if (posterCtx) {
      const w = posterCanvas.width;
      const h = posterCanvas.height;
      const grad = posterCtx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0c1836');
      grad.addColorStop(0.55, '#1e1028');
      grad.addColorStop(1, '#060a16');
      posterCtx.fillStyle = grad;
      posterCtx.fillRect(0, 0, w, h);

      posterCtx.strokeStyle = '#fbbf24';
      posterCtx.lineWidth = 6;
      posterCtx.strokeRect(16, 16, w - 32, h - 32);

      // Glowing holiday star ornament emblem on poster
      const starGlow = posterCtx.createRadialGradient(w * 0.5, 250, 8, w * 0.5, 250, 150);
      starGlow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      starGlow.addColorStop(0.6, 'rgba(125, 211, 252, 0.16)');
      starGlow.addColorStop(1, 'rgba(5, 10, 24, 0)');
      posterCtx.fillStyle = starGlow;
      posterCtx.fillRect(40, 90, w - 80, 320);

      posterCtx.textAlign = 'center';
      posterCtx.fillStyle = '#7dd3fc';
      posterCtx.font = '700 18px "JetBrains Mono", monospace';
      posterCtx.fillText(currentEditionBadge.toUpperCase().slice(0, 26), w * 0.5, 86);

      posterCtx.fillStyle = '#fde047';
      posterCtx.font = '700 100px Georgia, serif';
      posterCtx.fillText('★', w * 0.5, 282);

      posterCtx.fillStyle = '#f8fafc';
      posterCtx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
      const words = currentMovie.split(/\s+/);
      let line1 = '';
      let line2 = '';
      for (const word of words) {
        if ((line1 + ' ' + word).trim().length <= 16 && !line2) {
          line1 = (line1 + ' ' + word).trim();
        } else {
          line2 = (line2 + ' ' + word).trim();
        }
      }
      posterCtx.fillText(line1 || currentMovie, w * 0.5, 430);
      if (line2) {
        posterCtx.fillText(line2.slice(0, 18), w * 0.5, 480);
      }

      posterCtx.fillStyle = '#fbbf24';
      posterCtx.font = '600 22px "JetBrains Mono", monospace';
      posterCtx.fillText(currentShowtime, w * 0.5, 560);

      posterCtx.fillStyle = '#cbd5e1';
      posterCtx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      posterCtx.fillText(currentSeatLabel.slice(0, 28), w * 0.5, 610);
      posterTex.needsUpdate = true;
    }

    if (lobbyBoardCtx) {
      const w = lobbyBoardCanvas.width;
      const h = lobbyBoardCanvas.height;
      const lGrad = lobbyBoardCtx.createLinearGradient(0, 0, w, h);
      lGrad.addColorStop(0, '#060c1f');
      lGrad.addColorStop(0.55, '#0d142b');
      lGrad.addColorStop(1, '#180d1e');
      lobbyBoardCtx.fillStyle = lGrad;
      lobbyBoardCtx.fillRect(0, 0, w, h);

      // Frosted dark-glass inset card
      drawRoundedRect(lobbyBoardCtx, 20, 20, w - 40, h - 40, 28);
      lobbyBoardCtx.fillStyle = 'rgba(10, 18, 40, 0.88)';
      lobbyBoardCtx.fill();
      lobbyBoardCtx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
      lobbyBoardCtx.lineWidth = 4;
      lobbyBoardCtx.stroke();

      // Top "NOW SHOWING" pill
      drawRoundedRect(lobbyBoardCtx, w * 0.5 - 120, 44, 240, 42, 21);
      lobbyBoardCtx.fillStyle = 'rgba(52, 211, 153, 0.18)';
      lobbyBoardCtx.fill();
      lobbyBoardCtx.strokeStyle = '#34d399';
      lobbyBoardCtx.lineWidth = 2;
      lobbyBoardCtx.stroke();

      lobbyBoardCtx.textAlign = 'center';
      lobbyBoardCtx.textBaseline = 'middle';
      lobbyBoardCtx.fillStyle = '#a7f3d0';
      lobbyBoardCtx.font = '700 20px "JetBrains Mono", monospace';
      lobbyBoardCtx.fillText('● NOW SHOWING', w * 0.5, 66);

      // Edition Badge Pill
      drawRoundedRect(lobbyBoardCtx, w * 0.5 - 170, 104, 340, 38, 19);
      lobbyBoardCtx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      lobbyBoardCtx.fill();
      lobbyBoardCtx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      lobbyBoardCtx.lineWidth = 2;
      lobbyBoardCtx.stroke();

      lobbyBoardCtx.fillStyle = '#fde68a';
      lobbyBoardCtx.font = '700 17px "JetBrains Mono", monospace';
      lobbyBoardCtx.fillText(currentEditionBadge.toUpperCase().slice(0, 26), w * 0.5, 124);

      // Subtle poster aura behind emblem
      const aura = lobbyBoardCtx.createRadialGradient(w * 0.5, 245, 10, w * 0.5, 245, 120);
      aura.addColorStop(0, 'rgba(251, 191, 36, 0.48)');
      aura.addColorStop(0.5, 'rgba(125, 211, 252, 0.18)');
      aura.addColorStop(1, 'rgba(10, 18, 40, 0)');
      lobbyBoardCtx.fillStyle = aura;
      lobbyBoardCtx.fillRect(60, 145, w - 120, 210);

      lobbyBoardCtx.fillStyle = '#fde047';
      lobbyBoardCtx.font = '700 74px Georgia, serif';
      lobbyBoardCtx.fillText('✦ ★ ✦', w * 0.5, 248);

      // Movie Title (wrapped cleanly across 2 lines)
      lobbyBoardCtx.fillStyle = '#f8fafc';
      lobbyBoardCtx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
      const words = currentMovie.split(/\s+/);
      let line1 = '';
      let line2 = '';
      for (const word of words) {
        if ((line1 + ' ' + word).trim().length <= 18 && !line2) {
          line1 = (line1 + ' ' + word).trim();
        } else {
          line2 = (line2 + ' ' + word).trim();
        }
      }
      lobbyBoardCtx.fillText(line1 || currentMovie, w * 0.5, 362);
      if (line2) {
        lobbyBoardCtx.fillText(line2.slice(0, 20), w * 0.5, 408);
      }

      // Showtime & Venue Frosted Info Box
      drawRoundedRect(lobbyBoardCtx, 46, 450, w - 92, 134, 20);
      lobbyBoardCtx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      lobbyBoardCtx.fill();
      lobbyBoardCtx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      lobbyBoardCtx.lineWidth = 2;
      lobbyBoardCtx.stroke();

      lobbyBoardCtx.fillStyle = '#7dd3fc';
      lobbyBoardCtx.font = '700 20px "JetBrains Mono", monospace';
      lobbyBoardCtx.fillText(currentShowtime.slice(0, 28), w * 0.5, 486);

      lobbyBoardCtx.fillStyle = '#e0f2fe';
      lobbyBoardCtx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      lobbyBoardCtx.fillText(currentVenue.slice(0, 30), w * 0.5, 522);

      lobbyBoardCtx.fillStyle = '#a7f3d0';
      lobbyBoardCtx.font = '600 16px "JetBrains Mono", monospace';
      lobbyBoardCtx.fillText(currentSeatLabel.slice(0, 30), w * 0.5, 558);

      // Bottom Admission Footer
      lobbyBoardCtx.fillStyle = '#fbbf24';
      lobbyBoardCtx.font = '700 16px "JetBrains Mono", monospace';
      lobbyBoardCtx.fillText('SCAN MOVIE TICKET AT GATE →', w * 0.5, 622);
      lobbyBoardTex.needsUpdate = true;
    }

    if (seatSignCtx) {
      const w = seatSignCanvas.width;
      const h = seatSignCanvas.height;
      seatSignCtx.clearRect(0, 0, w, h);
      drawRoundedRect(seatSignCtx, 8, 8, w - 16, h - 16, 26);
      seatSignCtx.fillStyle = 'rgba(5, 10, 24, 0.9)';
      seatSignCtx.fill();
      seatSignCtx.strokeStyle = '#fbbf24';
      seatSignCtx.lineWidth = 4;
      seatSignCtx.stroke();

      seatSignCtx.textAlign = 'center';
      seatSignCtx.textBaseline = 'middle';
      seatSignCtx.fillStyle = '#34d399';
      seatSignCtx.font = '700 24px "JetBrains Mono", monospace';
      seatSignCtx.fillText('YOUR RESERVED VIP SEAT', w * 0.5, 50);

      seatSignCtx.fillStyle = '#fde68a';
      seatSignCtx.font = '700 32px "Plus Jakarta Sans", sans-serif';
      const activeSeatDisplay =
        activeSeatIndex === 0 ? currentSeatLabel : OPEN_SEATS[activeSeatIndex].shortLabel;
      seatSignCtx.fillText(activeSeatDisplay.slice(0, 26), w * 0.5, 106);
      seatSignTex.needsUpdate = true;
    }

    if (screenCtx) {
      const w = screenCanvas.width;
      const h = screenCanvas.height;
      const sGrad = screenCtx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.5, w * 0.65);
      sGrad.addColorStop(0, '#182b52');
      sGrad.addColorStop(0.55, '#0b142c');
      sGrad.addColorStop(1, '#040712');
      screenCtx.fillStyle = sGrad;
      screenCtx.fillRect(0, 0, w, h);

      screenCtx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
      screenCtx.lineWidth = 5;
      screenCtx.strokeRect(24, 24, w - 48, h - 48);

      screenCtx.textAlign = 'center';
      screenCtx.textBaseline = 'middle';
      screenCtx.fillStyle = '#7dd3fc';
      screenCtx.font = '700 26px "JetBrains Mono", monospace';
      screenCtx.fillText(currentVenue.toUpperCase(), w * 0.5, h * 0.3);

      screenCtx.fillStyle = '#f8fafc';
      screenCtx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
      screenCtx.fillText(currentMovie.slice(0, 30), w * 0.5, h * 0.48);

      screenCtx.fillStyle = '#fbbf24';
      screenCtx.font = '700 24px "JetBrains Mono", monospace';
      screenCtx.fillText(`SIT IN YOUR SEAT TO BEGIN · ${currentShowtime}`, w * 0.5, h * 0.67);
      screenTex.needsUpdate = true;
    }
  }

  function redrawGateDisplay() {
    if (!gateCtx) return;
    const w = gateCanvas.width;
    const h = gateCanvas.height;
    gateCtx.fillStyle = gateUnlocked ? '#052e22' : '#091124';
    gateCtx.fillRect(0, 0, w, h);

    gateCtx.strokeStyle = gateUnlocked ? '#34d399' : '#fbbf24';
    gateCtx.lineWidth = 10;
    gateCtx.strokeRect(10, 10, w - 20, h - 20);

    gateCtx.textAlign = 'center';
    gateCtx.textBaseline = 'middle';
    gateCtx.fillStyle = gateUnlocked ? '#a7f3d0' : '#fde68a';
    gateCtx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
    gateCtx.fillText(gateUnlocked ? 'TICKET ADMITTED ✓' : 'SCAN MOVIE TICKET', w * 0.5, 92);

    gateCtx.fillStyle = gateUnlocked ? '#34d399' : '#7dd3fc';
    gateCtx.font = '700 24px "JetBrains Mono", monospace';
    gateCtx.fillText(
      gateUnlocked ? 'DOORS OPEN · STEP INSIDE' : 'APPROACH OR TAP GATE',
      w * 0.5,
      174,
    );
    gateTex.needsUpdate = true;
  }

  function drawShowcaseSlotFallback(slotIdx: number, slot: CinemaMovieSlot) {
    const canvas = showcaseCanvases[slotIdx];
    const ctx = showcaseCtxs[slotIdx];
    const tex = showcaseTexs[slotIdx];
    if (!canvas || !ctx || !tex) return;
    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (slotIdx === 0) {
      grad.addColorStop(0, '#0b1838');
      grad.addColorStop(0.55, '#1d1230');
      grad.addColorStop(1, '#060a16');
    } else if (slotIdx === 1) {
      grad.addColorStop(0, '#07242c');
      grad.addColorStop(0.55, '#10183a');
      grad.addColorStop(1, '#050814');
    } else {
      grad.addColorStop(0, '#271121');
      grad.addColorStop(0.55, '#141936');
      grad.addColorStop(1, '#060a16');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(`MOVIE 0${slotIdx + 1}`, w * 0.5, 52);

    const aura = ctx.createRadialGradient(w * 0.5, 195, 8, w * 0.5, 195, 115);
    aura.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
    aura.addColorStop(1, 'rgba(10, 16, 36, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(40, 80, w - 80, 220);

    ctx.fillStyle = '#fde047';
    ctx.font = '700 68px Georgia, serif';
    ctx.fillText('★', w * 0.5, 198);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    const words = (slot.movieTitle || `Movie ${slotIdx + 1}`).split(/\s+/);
    let line1 = '';
    let line2 = '';
    for (const word of words) {
      if ((line1 + ' ' + word).trim().length <= 15 && !line2) {
        line1 = (line1 + ' ' + word).trim();
      } else {
        line2 = (line2 + ' ' + word).trim();
      }
    }
    ctx.fillText(line1 || slot.movieTitle, w * 0.5, 326);
    if (line2) {
      ctx.fillText(line2.slice(0, 17), w * 0.5, 364);
    }

    ctx.fillStyle = '#fbbf24';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText((slot.showtimeDate || '').slice(0, 24), w * 0.5, 424);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText('NOW ROTATING IN HALL', w * 0.5, 466);
    tex.needsUpdate = true;
  }

  function redrawTicketCounterSign() {
    if (!ticketCounterCtx) return;
    const w = ticketCounterCanvas.width;
    const h = ticketCounterCanvas.height;
    const bg = ticketCounterCtx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#091124');
    bg.addColorStop(0.5, '#190f22');
    bg.addColorStop(1, '#060a16');
    ticketCounterCtx.fillStyle = bg;
    ticketCounterCtx.fillRect(0, 0, w, h);

    ticketCounterCtx.strokeStyle = showcaseTicketOwned ? '#34d399' : '#fbbf24';
    ticketCounterCtx.lineWidth = 8;
    ticketCounterCtx.strokeRect(10, 10, w - 20, h - 20);

    ticketCounterCtx.textAlign = 'center';
    ticketCounterCtx.textBaseline = 'middle';
    ticketCounterCtx.fillStyle = '#7dd3fc';
    ticketCounterCtx.font = '700 20px "JetBrains Mono", monospace';
    ticketCounterCtx.fillText('MOVIE HALL BOX OFFICE', w * 0.5, 58);

    ticketCounterCtx.fillStyle = showcaseTicketOwned ? '#a7f3d0' : '#fde68a';
    ticketCounterCtx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ticketCounterCtx.fillText(
      showcaseTicketOwned
        ? '1 ACTIVE PASS READY ✓'
        : `BUY MOVIE TICKET (${showcaseCoinCost} COINS)`,
      w * 0.5,
      126,
    );

    ticketCounterCtx.fillStyle = '#cbd5e1';
    ticketCounterCtx.font = '600 19px "JetBrains Mono", monospace';
    ticketCounterCtx.fillText(
      showcaseTicketOwned ? 'SCAN AT TURNSTILE GATE' : 'TAP COUNTER OR PRESS F',
      w * 0.5,
      192,
    );
    ticketCounterTex.needsUpdate = true;
  }

  function updateMoviesShowcase(
    movies: CinemaMovieSlot[],
    coinCost?: number,
    ticketOwned?: boolean,
  ) {
    if (typeof coinCost === 'number' && Number.isFinite(coinCost)) {
      showcaseCoinCost = Math.max(1, Math.round(coinCost));
    }
    if (typeof ticketOwned === 'boolean') {
      showcaseTicketOwned = ticketOwned;
    }
    redrawTicketCounterSign();

    const normalized: CinemaMovieSlot[] = [0, 1, 2].map(
      (idx) => movies[idx] || showcaseMovies[idx] || DEFAULT_CINEMA_MOVIES[idx],
    );
    showcaseMovies = normalized;

    for (let i = 0; i < 3; i++) {
      const slot = normalized[i];
      const url = (slot.posterImage || '').trim();
      if (!url) {
        showcaseLastUrls[i] = '';
        showcaseLoadTokens[i] += 1;
        drawShowcaseSlotFallback(i, slot);
        continue;
      }

      drawShowcaseSlotFallback(i, slot);
      showcaseLastUrls[i] = url;
      const loadToken = ++showcaseLoadTokens[i];
      const img = new Image();
      if (/^https?:\/\//i.test(url)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (isDisposed || showcaseLoadTokens[i] !== loadToken) return;
        const canvas = showcaseCanvases[i];
        const ctx = showcaseCtxs[i];
        const tex = showcaseTexs[i];
        if (!canvas || !ctx || !tex) return;
        try {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#060a16';
          ctx.fillRect(0, 0, w, h);

          const iw = img.naturalWidth || img.width || w;
          const ih = img.naturalHeight || img.height || h;
          const scale = Math.max((w - 20) / iw, (h - 20) / ih);
          const drawW = iw * scale;
          const drawH = ih * scale;
          const drawX = (w - drawW) * 0.5;
          const drawY = (h - drawH) * 0.5;
          ctx.drawImage(img, drawX, drawY, drawW, drawH);

          // Bottom title scrim + gold border so custom art reads crisply in 3D hall
          const scrim = ctx.createLinearGradient(0, h * 0.56, 0, h);
          scrim.addColorStop(0, 'rgba(3, 6, 16, 0)');
          scrim.addColorStop(0.5, 'rgba(3, 6, 16, 0.72)');
          scrim.addColorStop(1, 'rgba(3, 6, 16, 0.94)');
          ctx.fillStyle = scrim;
          ctx.fillRect(10, h * 0.56, w - 20, h * 0.44 - 10);

          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 6;
          ctx.strokeRect(10, 10, w - 20, h - 20);

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#7dd3fc';
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillText(`MOVIE 0${i + 1}`, w * 0.5, h - 92);

          ctx.fillStyle = '#f8fafc';
          ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillText((slot.movieTitle || `Movie ${i + 1}`).slice(0, 22), w * 0.5, h - 56);

          ctx.fillStyle = '#fde68a';
          ctx.font = '600 15px "JetBrains Mono", monospace';
          ctx.fillText((slot.showtimeDate || '').slice(0, 26), w * 0.5, h - 28);

          tex.needsUpdate = true;
        } catch {
          // Retain clean procedural poster fallback if image pixels cannot be drawn
          drawShowcaseSlotFallback(i, slot);
        }
      };
      img.onerror = () => {
        if (isDisposed || showcaseLoadTokens[i] !== loadToken) return;
        drawShowcaseSlotFallback(i, slot);
      };
      img.src = url;
    }
  }

  redrawMarqueeAndPosters();
  redrawGateDisplay();
  updateMoviesShowcase(showcaseMovies, showcaseCoinCost, showcaseTicketOwned);

  function updateConfigDisplay(
    venueName: string,
    movieTitle: string,
    showtimeDate: string,
    seatLabel: string,
    editionBadge?: string,
  ) {
    currentVenue = venueName || 'North Pole Midnight Cinema';
    currentMovie = movieTitle || 'A Starlight Winter Evening';
    currentShowtime = showtimeDate || 'Dec 24 · 8:30 PM';
    currentSeatLabel = seatLabel || 'Royal Box · Row A, Seat 07';
    if (typeof editionBadge === 'string') {
      currentEditionBadge = editionBadge.trim() || '2027 HOLIDAY EDITION';
    }
    redrawMarqueeAndPosters();
  }

  function setStationBackdropVisible(visible: boolean) {
    stationBackdropVisible = visible;
    root.visible = currentStage !== 'inactive' || stationBackdropVisible;
  }

  function setStage(stage: CinemaExperienceStage) {
    currentStage = stage;
    root.visible = stage !== 'inactive' || stationBackdropVisible;
    if (stage === 'inactive' || stage === 'outside_gate') {
      gateUnlocked = false;
      doorProgress = 0;
      houseLightFactor = 1.0;
      beamStrength = 0.16;
      loadingTimer = 0;
      turnstilePivot.rotation.z = 0;
      leftDoorPivot.rotation.y = 0;
      rightDoorPivot.rotation.y = 0;
      gateStatusMat.color.setHex(0xfbbf24);
      redrawGateDisplay();
      if (stage === 'inactive') {
        arrivalFromTrain = false;
      }
    } else if (stage === 'seated_loading') {
      loadingTimer = 0;
    }
  }

  function enterTheaterExterior(
    venueName: string,
    movieTitle: string,
    showtimeDate: string,
    seatLabel: string,
    editionBadge?: string,
    options?: { arrivalFromTrain?: boolean },
  ) {
    arrivalFromTrain = Boolean(options?.arrivalFromTrain);
    updateConfigDisplay(venueName, movieTitle, showtimeDate, seatLabel, editionBadge);
    setStage('outside_gate');
  }

  function resetToInactive() {
    stationBackdropVisible = false;
    arrivalFromTrain = false;
    setStage('inactive');
  }

  function openGateAndDoors() {
    if (gateUnlocked) return;
    gateUnlocked = true;
    gatePulseTimer = 1.2;
    gateStatusMat.color.setHex(0x34d399);
    redrawGateDisplay();
    if (currentStage === 'outside_gate') {
      currentStage = 'foyer_open';
    }
  }

  function syncActiveSeatVisuals() {
    const seat = OPEN_SEATS[activeSeatIndex];
    vipFloorHalo.position.set(seat.x, seat.floorY + 0.14, seat.z);
    vipDiamondBeacon.position.set(seat.x, seat.floorY + 2.08, seat.z);
    seatSignPlane.position.set(seat.x, seat.floorY + 1.65, seat.z + 0.36);
    const traySide = seat.x < 0 ? -0.78 : 0.78;
    snackTrayGroup.position.set(seat.x + traySide, seat.floorY, seat.z - 0.18);
    seatPillowMesh.position.set(
      seat.x + (seat.x < 0 ? 0.2 : -0.2),
      seat.floorY + 0.64,
      seat.z - 0.12,
    );

    for (let i = 0; i < OPEN_SEATS.length; i++) {
      const meshes = openSeatMeshes[i];
      if (!meshes) continue;
      const mat = i === activeSeatIndex ? seatVipMat : seatOpenAltMat;
      meshes.cushion.material = mat;
      meshes.backrest.material = mat;
    }
    redrawMarqueeAndPosters();
  }

  function switchSeat(targetIndex?: number): { index: number; label: string } {
    const nextIdx =
      typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex < OPEN_SEATS.length
        ? targetIndex
        : (activeSeatIndex + 1) % OPEN_SEATS.length;
    activeSeatIndex = nextIdx;
    syncActiveSeatVisuals();
    return getActiveSeatInfo();
  }

  function getActiveSeatInfo(): { index: number; label: string } {
    const seat = OPEN_SEATS[activeSeatIndex];
    return {
      index: activeSeatIndex,
      label: activeSeatIndex === 0 ? currentSeatLabel : seat.shortLabel,
    };
  }

  function spawnReactionSprite(
    kind: CinemaReactionKind,
    x: number,
    y: number,
    z: number,
    baseScale: number,
    riseSpeed: number,
  ) {
    const slot = reactionSlots[reactionCursor % reactionSlots.length];
    reactionCursor = (reactionCursor + 1) % reactionSlots.length;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 2.05 + Math.random() * 0.55;
    slot.startX = x;
    slot.startY = y;
    slot.startZ = z;
    slot.driftX = (Math.random() - 0.5) * 0.55;
    slot.driftZ = -0.35 - Math.random() * 0.45;
    slot.riseSpeed = riseSpeed;
    slot.baseScale = baseScale;
    const mat = slot.sprite.material as THREE.SpriteMaterial;
    mat.map = reactionTextures[kind];
    mat.opacity = 1;
    mat.needsUpdate = true;
    slot.sprite.position.set(x, y, z);
    slot.sprite.scale.set(baseScale * 0.5, baseScale * 0.5, 1);
    slot.sprite.visible = true;
  }

  function emitReaction(kind: CinemaReactionKind) {
    const seat = OPEN_SEATS[activeSeatIndex];
    // Primary badge rising ahead of the visitor's view toward the big screen
    spawnReactionSprite(kind, seat.x * 0.55, seat.floorY + 1.55, seat.z - 2.4, 0.86, 1.55);

    const echoCount = qualityTier === 'smooth' ? 2 : 5;
    for (let i = 0; i < echoCount && i < audienceGuests.length; i++) {
      const guest = audienceGuests[(i * 3 + Math.floor(Math.random() * audienceGuests.length)) % audienceGuests.length];
      spawnReactionSprite(
        kind,
        guest.group.position.x,
        guest.group.position.y + 1.25,
        guest.group.position.z - 0.35,
        0.66,
        1.35 + (i % 3) * 0.22,
      );
    }
    audienceCheerTimer = 1.65;
  }

  function triggerSnackSip(_kind: 'cocoa' | 'popcorn') {
    snackSipTimer = 1.6;
  }

  function isPlayerNearGate(worldPos: THREE.Vector3): boolean {
    if (currentStage !== 'outside_gate' && currentStage !== 'foyer_open') return false;
    const localX = worldPos.x;
    const localZ = worldPos.z - CINEMA_THEATER_WORLD_Z;
    return Math.abs(localX) <= 3.2 && localZ >= 4.2 && localZ <= 8.4;
  }

  function isPlayerNearTicketKiosk(worldPos: THREE.Vector3): boolean {
    if (currentStage !== 'outside_gate' && currentStage !== 'foyer_open') return false;
    const localX = worldPos.x;
    const localZ = worldPos.z - CINEMA_THEATER_WORLD_Z;
    const dx = localX - 2.65;
    const dz = localZ - 9.25;
    return dx * dx + dz * dz <= 3.1 * 3.1;
  }

  function isPlayerNearAssignedSeat(worldPos: THREE.Vector3): boolean {
    if (currentStage !== 'foyer_open') return false;
    const localX = worldPos.x;
    const localZ = worldPos.z - CINEMA_THEATER_WORLD_Z;
    const seat = OPEN_SEATS[activeSeatIndex];
    const dx = localX - seat.x;
    const dz = localZ - seat.z;
    if (dx * dx + dz * dz <= 3.2 * 3.2) return true;
    for (let i = 0; i < OPEN_SEATS.length; i++) {
      const s = OPEN_SEATS[i];
      const ox = localX - s.x;
      const oz = localZ - s.z;
      if (ox * ox + oz * oz <= 2.9 * 2.9) return true;
    }
    return false;
  }

  function getPlatformSpawn(outPos: THREE.Vector3): { yaw: number; pitch: number } {
    outPos.set(9.15, 1.65, CINEMA_THEATER_WORLD_Z + 12.2);
    const dx = 0 - 9.15;
    const dz = 5.2 - 12.2;
    return {
      yaw: Math.atan2(-dx, -dz),
      pitch: 0.06,
    };
  }

  function getArrivalSpawn(outPos: THREE.Vector3): { yaw: number; pitch: number } {
    if (arrivalFromTrain) {
      return getPlatformSpawn(outPos);
    }
    outPos.set(0, 1.65, CINEMA_THEATER_WORLD_Z + 13.8);
    return { yaw: 0, pitch: 0.08 };
  }

  function getSeatCameraPose(outPos: THREE.Vector3): { yaw: number; pitch: number } {
    const seat = OPEN_SEATS[activeSeatIndex];
    outPos.set(seat.x, seat.floorY + 1.24, CINEMA_THEATER_WORLD_Z + seat.z - 0.1);
    const dx = 0 - outPos.x;
    const dz = -18.18 - (outPos.z - CINEMA_THEATER_WORLD_Z);
    const dy = 5.05 - outPos.y;
    const horiz = Math.max(0.01, Math.hypot(dx, dz));
    return {
      yaw: Math.atan2(-dx, -dz),
      pitch: Math.atan2(dy, horiz),
    };
  }

  function getStandUpPose(outPos: THREE.Vector3): { yaw: number; pitch: number } {
    const seat = OPEN_SEATS[activeSeatIndex];
    outPos.set(seat.standX, 1.65, CINEMA_THEATER_WORLD_Z + seat.z);
    return { yaw: seat.standX >= 0 ? 0.14 : -0.14, pitch: 0.08 };
  }

  function groundHeightAt(worldX: number, worldZ: number): number {
    const lx = worldX;
    const lz = worldZ - CINEMA_THEATER_WORLD_Z;
    if (lz >= 4.2) return 0.14;
    if (lz >= 1.2) return 0.14;
    for (let i = 0; i < OPEN_SEATS.length; i++) {
      const s = OPEN_SEATS[i];
      if (
        Math.abs(lz - s.z) <= 0.95 &&
        ((s.x > 0 && lx > 1.45 && lx <= s.x + 0.5) || (s.x < 0 && lx < -1.45 && lx >= s.x - 0.5))
      ) {
        return s.floorY;
      }
    }
    return 0.14;
  }

  function clampPlayerPosition(worldPos: THREE.Vector3) {
    let lx = worldPos.x;
    let lz = worldPos.z - CINEMA_THEATER_WORLD_Z;

    // Outer boundary of cinema plaza + East Movie Hall Express Station Platform + auditorium interior
    const maxExteriorX = lz >= 5.2 ? 10.75 : 9.2;
    lx = THREE.MathUtils.clamp(lx, -9.2, maxExteriorX);
    lz = THREE.MathUtils.clamp(lz, -13.6, 17.2);

    // Front Theater Facade wall at lz = 4.2 (allows passage through doorway x in [-1.55, 1.55] ONLY if doorProgress >= 0.72)
    if (lz > 3.5 && lz < 4.95) {
      const doorPassable = gateUnlocked && doorProgress >= 0.72 && Math.abs(lx) <= 1.55;
      if (!doorPassable) {
        if (lz >= 4.2) lz = 4.95;
        else lz = 3.5;
      }
    }

    // Closed Ticket Gate barrier across red carpet (lz = 6.25) while locked
    if (!gateUnlocked && lz < 6.85 && lz >= 5.0 && Math.abs(lx) <= 1.95) {
      lz = 6.85;
    }

    // Gentle push around Foyer Box Office Counter (2.65, 9.25) and Left Poster Carousel (-2.65, 10.4)
    const counterDx = lx - 2.65;
    const counterDz = lz - 9.25;
    const counterMin = 1.15;
    const counterDistSq = counterDx * counterDx + counterDz * counterDz;
    if (counterDistSq < counterMin * counterMin) {
      const dist = Math.max(0.001, Math.sqrt(counterDistSq));
      lx = 2.65 + (counterDx / dist) * counterMin;
      lz = 9.25 + (counterDz / dist) * counterMin;
    }
    const carouselDx = lx - -2.65;
    const carouselDz = lz - 10.4;
    const carouselMin = 1.0;
    const carouselDistSq = carouselDx * carouselDx + carouselDz * carouselDz;
    if (carouselDistSq < carouselMin * carouselMin) {
      const dist = Math.max(0.001, Math.sqrt(carouselDistSq));
      lx = -2.65 + (carouselDx / dist) * carouselMin;
      lz = 10.4 + (carouselDz / dist) * carouselMin;
    }

    // Auditorium Side Seating Racks containment: keep visitor inside foyer OR center aisle OR open seat cross-aisles
    if (lz <= 1.2) {
      const inRowB = lz >= -5.85 && lz <= -4.15 && lx >= 0 && lx <= 2.35;
      const inRowA = lz >= -8.45 && lz <= -6.75 && lx <= 0 && lx >= -2.35;
      const inRowC = lz >= -3.25 && lz <= -1.55 && lx >= 0 && lx <= 4.0;
      if (!inRowB && !inRowA && !inRowC) {
        lx = THREE.MathUtils.clamp(lx, -1.48, 1.48);
      }
    }

    worldPos.x = lx;
    worldPos.z = CINEMA_THEATER_WORLD_Z + lz;
  }

  function syncAudienceVisibility() {
    const tierCap = qualityTier === 'smooth' ? 10 : audienceGuests.length;
    const crowdCap =
      crowdLevel === 'private' ? 0 : crowdLevel === 'cozy' ? Math.min(8, tierCap) : tierCap;
    for (let i = 0; i < audienceGuests.length; i++) {
      audienceGuests[i].group.visible = i < crowdCap;
    }
  }

  function applyHallAmbienceLights() {
    const lightColorHex =
      hallAmbience === 'candlelight'
        ? 0xfb923c
        : hallAmbience === 'starlight'
          ? 0x7dd3fc
          : 0xfde68a;
    const sconceHex =
      hallAmbience === 'candlelight'
        ? 0xff7b54
        : hallAmbience === 'starlight'
          ? 0x93c5fd
          : 0xfef08a;
    for (let i = 0; i < hallHouseLights.length; i++) {
      hallHouseLights[i].color.setHex(lightColorHex);
    }
    foyerLight.color.setHex(lightColorHex);
    sconceGlowMat.color.setHex(sconceHex);
    sconceGlowMat.emissive.setHex(lightColorHex);
    aisleStripMat.color.setHex(
      hallAmbience === 'starlight' ? 0x7dd3fc : hallAmbience === 'candlelight' ? 0xfb923c : 0xfbbf24,
    );
  }

  function setTheaterOptions(opts: {
    miniLoadingEnabled?: boolean;
    miniLoadingDurationSec?: number;
    crowdLevel?: TheaterCrowdLevel;
    hallAmbience?: TheaterHallAmbience;
  }) {
    if (typeof opts.miniLoadingEnabled === 'boolean') {
      miniLoadingEnabled = opts.miniLoadingEnabled;
    }
    if (typeof opts.miniLoadingDurationSec === 'number' && Number.isFinite(opts.miniLoadingDurationSec)) {
      miniLoadingDurationSec = Math.max(0.4, Math.min(5.0, opts.miniLoadingDurationSec));
    }
    if (opts.crowdLevel) {
      crowdLevel = opts.crowdLevel;
      syncAudienceVisibility();
    }
    if (opts.hallAmbience) {
      hallAmbience = opts.hallAmbience;
      applyHallAmbienceLights();
    }
  }

  function setQualityTier(tier: ResolvedQualityTier) {
    qualityTier = tier;
    syncAudienceVisibility();
    projectorBeamMotes.visible = !isSoftwareGl && tier !== 'smooth';
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean) {
    if (currentStage === 'inactive' && !stationBackdropVisible) return;
    const dt = Math.min(delta, 0.05);

    // Smooth door opening & turnstile arm pivot
    const targetDoor = gateUnlocked ? 1 : 0;
    doorProgress = THREE.MathUtils.damp(doorProgress, targetDoor, 5.2, dt);
    leftDoorPivot.rotation.y = doorProgress * 1.48;
    rightDoorPivot.rotation.y = -doorProgress * 1.48;
    turnstilePivot.rotation.z = -doorProgress * (Math.PI * 0.48);

    // Gate ring pulse & Lobby Board subtle ambient glow
    if (gatePulseTimer > 0) {
      gatePulseTimer = Math.max(0, gatePulseTimer - dt);
    }
    const haloScale = 1 + (gateUnlocked ? 0.08 : Math.sin(elapsed * 4.2) * 0.08);
    gateHalo.scale.set(haloScale, haloScale, 1);
    lobbyBoardHaloMat.opacity = reducedMotion
      ? 0.42
      : 0.38 + Math.sin(elapsed * 2.1) * 0.08;

    // Chasing marquee bulbs shimmer
    if (!reducedMotion) {
      const step = Math.floor(elapsed * 5.5);
      for (let i = 0; i < marqueeBulbs.length; i++) {
        const bMat = marqueeBulbs[i].material as THREE.MeshBasicMaterial;
        const lit = (i + step) % 3 !== 0;
        bMat.color.setHex(lit ? 0xfef08a : 0x92400e);
      }
      heroShowcaseRotor.rotation.y = elapsed * 0.42;
      foyerCarouselRotor.rotation.y = -elapsed * 0.48;
      ticketKioskCrest.rotation.y = elapsed * 1.4;
      ticketKioskCrest.position.y = 2.86 + Math.sin(elapsed * 2.4) * 0.06;
    }

    // House light dimming & smooth volumetric projector beam activation when seated
    const isSeatedStage = currentStage === 'seated_loading' || currentStage === 'watching';
    const targetLight = isSeatedStage ? 0.14 : 1.0;
    houseLightFactor = THREE.MathUtils.damp(houseLightFactor, targetLight, 2.8, dt);

    const targetBeam =
      currentStage === 'watching' ? 1.0 : currentStage === 'seated_loading' ? 0.72 : 0.16;
    beamStrength = THREE.MathUtils.damp(beamStrength, targetBeam, 3.2, dt);
    const shimmer = reducedMotion ? 0 : Math.sin(elapsed * 2.3) * 0.012;

    for (let i = 0; i < hallHouseLights.length; i++) {
      hallHouseLights[i].intensity = 4.2 * houseLightFactor;
      hallHouseLights[i].visible = hallHouseLights[i].intensity > 0.02;
    }
    sconceGlowMat.emissiveIntensity = 0.25 + 1.35 * houseLightFactor;
    foyerLight.intensity = 3.2 * houseLightFactor + 0.8;
    foyerLight.visible = foyerLight.intensity > 0.02;

    beamOuterMat.opacity = 0.018 + 0.052 * beamStrength + shimmer * beamStrength;
    beamCoreMat.opacity = 0.016 + 0.068 * beamStrength + shimmer * 0.8 * beamStrength;
    projectorLensFlareMat.opacity = 0.22 + 0.56 * beamStrength;
    if (projectorBeamMotes.visible) {
      beamMotesMat.opacity = Math.max(0, (beamStrength - 0.22) * 0.52);
      if (!reducedMotion && beamStrength > 0.25) {
        projectorBeamMotes.rotation.y = elapsed * 0.14;
      }
    }

    // Dynamic screen-reactive ambient bounce glow + cozy seat lantern pulse
    if (currentStage === 'watching' && !reducedMotion) {
      const waveA = 0.5 + 0.5 * Math.sin(elapsed * 0.72);
      const waveB = 0.5 + 0.5 * Math.cos(elapsed * 1.15);
      screenAmbientLight.color.setRGB(
        0.54 + waveA * 0.36,
        0.66 + waveB * 0.22,
        0.88 - waveA * 0.2,
      );
      screenAmbientLight.intensity =
        4.1 + Math.sin(elapsed * 2.6) * 0.45 + Math.cos(elapsed * 4.1) * 0.2;
      miniLanternGlassMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 3.8) * 0.14;
    } else {
      screenAmbientLight.color.setHex(0x93c5fd);
      screenAmbientLight.intensity = currentStage === 'watching' ? 3.8 : 2.2;
      miniLanternGlassMat.emissiveIntensity = 1.05;
    }
    screenAmbientLight.visible = screenAmbientLight.intensity > 0.02;

    // Auto transition seated_loading -> watching after configured mini loading beat
    if (currentStage === 'seated_loading') {
      loadingTimer += dt;
      const targetDur = miniLoadingEnabled ? miniLoadingDurationSec : 0.05;
      if (loadingTimer >= targetDur) {
        currentStage = 'watching';
      }
    }

    // Active seat beacon animation (visible when standing/walking)
    const activeSeat = OPEN_SEATS[activeSeatIndex];
    const showBeacon = currentStage === 'outside_gate' || currentStage === 'foyer_open';
    vipDiamondBeacon.visible = showBeacon;
    vipFloorHalo.visible = showBeacon;
    seatSignPlane.visible = showBeacon;
    if (showBeacon && !reducedMotion) {
      vipDiamondBeacon.position.y = activeSeat.floorY + 2.08 + Math.sin(elapsed * 2.8) * 0.12;
      vipDiamondBeacon.rotation.y = elapsed * 1.9;
    }

    // Cozy Cocoa Steam & Snack Sip animation (zero allocations)
    if (snackSipTimer > 0) {
      snackSipTimer = Math.max(0, snackSipTimer - dt);
    }
    const sipBoost = snackSipTimer > 0 ? 1 + Math.sin(snackSipTimer * 12) * 0.12 : 1;
    cocoaMugGroup.position.y = 0.69 + (snackSipTimer > 0 ? Math.sin((1.6 - snackSipTimer) * 4) * 0.045 : 0);
    if (!reducedMotion) {
      const s1Phase = (elapsed * 0.65) % 1;
      const s2Phase = (elapsed * 0.65 + 0.5) % 1;
      cocoaSteam1.position.set(0.1 + Math.sin(elapsed * 2.4) * 0.015, 0.8 + s1Phase * 0.26, 0.06);
      cocoaSteam2.position.set(0.1 + Math.cos(elapsed * 2.1) * 0.018, 0.8 + s2Phase * 0.28, 0.05);
      cocoaSteam1.scale.setScalar((0.12 + s1Phase * 0.09) * sipBoost);
      cocoaSteam2.scale.setScalar((0.12 + s2Phase * 0.09) * sipBoost);
      cocoaSteamMat.opacity = 0.34 + (snackSipTimer > 0 ? 0.28 : 0);
    }

    // Pooled Floating Audience Reaction Sprites (👏, ✨, ❤️, 🎉)
    for (let i = 0; i < reactionSlots.length; i++) {
      const r = reactionSlots[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.active = false;
        r.sprite.visible = false;
        continue;
      }
      const p = r.age / r.maxAge;
      const sway = reducedMotion ? 0 : Math.sin(r.age * 4.2 + r.phase) * 0.16;
      r.sprite.position.set(
        r.startX + r.driftX * r.age + sway,
        r.startY + r.riseSpeed * r.age,
        r.startZ + r.driftZ * r.age,
      );
      const popScale = p < 0.18 ? 0.45 + (p / 0.18) * 0.65 : 1.1 - p * 0.25;
      r.sprite.scale.set(r.baseScale * popScale, r.baseScale * popScale, 1);
      const rMat = r.sprite.material as THREE.SpriteMaterial;
      rMat.opacity = p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.15) / 0.85);
    }

    // Gentle lively audience breathing & cheerful reaction bounce (zero allocations)
    if (audienceCheerTimer > 0) {
      audienceCheerTimer = Math.max(0, audienceCheerTimer - dt);
    }
    if (!reducedMotion) {
      const cheerBoost = audienceCheerTimer > 0 ? 1 + Math.sin(elapsed * 11) * 0.045 : 1;
      const tierCap = qualityTier === 'smooth' ? 10 : audienceGuests.length;
      const visibleCap =
        crowdLevel === 'private' ? 0 : crowdLevel === 'cozy' ? Math.min(8, tierCap) : tierCap;
      for (let i = 0; i < visibleCap; i++) {
        const g = audienceGuests[i];
        const t = elapsed * g.speed + g.phase;
        g.torso.scale.y = (1 + Math.sin(t * 1.4) * 0.028) * cheerBoost;
        g.head.rotation.y = Math.sin(t * 0.55) * 0.14;
        g.head.rotation.x =
          Math.sin(t * 0.9) * 0.055 + (audienceCheerTimer > 0 ? Math.sin(elapsed * 9 + g.phase) * 0.1 : 0);
        g.head.position.y =
          g.baseHeadY +
          Math.sin(t * 1.4) * 0.014 +
          (audienceCheerTimer > 0 ? Math.abs(Math.sin(elapsed * 7 + g.phase)) * 0.05 : 0);
      }
    }
  }

  function refreshTextures() {
    for (let i = 0; i < canvasTextures.length; i++) {
      canvasTextures[i].needsUpdate = true;
    }
  }

  function dispose() {
    isDisposed = true;
    scene.remove(root);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    canvasTextures.forEach((t) => t.dispose());
  }

  return {
    interactiveObjects,
    isActive: () => currentStage !== 'inactive',
    getStage: () => currentStage,
    setStage,
    setStationBackdropVisible,
    enterTheaterExterior,
    resetToInactive,
    updateConfigDisplay,
    openGateAndDoors,
    isDoorOpen: () => gateUnlocked && doorProgress >= 0.72,
    isPlayerNearGate,
    isPlayerNearTicketKiosk,
    isPlayerNearAssignedSeat,
    updateMoviesShowcase,
    getArrivalSpawn,
    getPlatformSpawn,
    getSeatCameraPose,
    getStandUpPose,
    switchSeat,
    getActiveSeatInfo,
    emitReaction,
    triggerSnackSip,
    clampPlayerPosition,
    groundHeightAt,
    setQualityTier,
    setTheaterOptions,
    refreshTextures,
    update,
    dispose,
  };
}
