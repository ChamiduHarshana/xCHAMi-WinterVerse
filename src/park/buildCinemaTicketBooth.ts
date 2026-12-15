import * as THREE from 'three';
import type { ColliderCircle } from './types';

export const CINEMA_BOOTH_POS = new THREE.Vector3(7.2, 0, 16.0);

export interface CinemaTicketBoothController {
  setBoothDetails: (venueName: string, coinCost: number) => void;
  setTicketOwned: (owned: boolean) => void;
  isPlayerNear: (pos: THREE.Vector3) => boolean;
  getWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  update: (elapsed: number, reducedMotion: boolean, insideRoom: boolean) => void;
  dispose: () => void;
}

function createCinemaMarqueeTexture(venueName: string, coinCost: number, owned: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#1e0b1a');
  grad.addColorStop(0.55, '#0b1429');
  grad.addColorStop(1, '#050914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);

  // Outer gold foil border
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 152);

  // Top label
  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px Georgia, serif';
  const cleanVenue = (venueName || 'NORTH POLE CINEMA').toUpperCase().slice(0, 24);
  ctx.fillText(cleanVenue, 256, 66);

  // Subtitle pill
  ctx.fillStyle = owned ? '#34d399' : '#fbbf24';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  const subLabel = owned
    ? '★ TICKET READY · TAP BOOTH ★'
    : `★ MOVIE TICKETS · ${coinCost} COINS ★`;
  ctx.fillText(subLabel, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildCinemaTicketBooth(
  scene: THREE.Scene,
  snowflakeSprite: THREE.Texture,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
  groundHeightAt: (x: number, z: number) => number,
): CinemaTicketBoothController {
  const boothGroup = new THREE.Group();
  boothGroup.name = 'CinemaTicketBooth';
  const baseY = groundHeightAt(CINEMA_BOOTH_POS.x, CINEMA_BOOTH_POS.z);
  boothGroup.position.set(CINEMA_BOOTH_POS.x, baseY, CINEMA_BOOTH_POS.z);
  boothGroup.lookAt(2.2, baseY, 11.2);
  scene.add(boothGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const velvetRedMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.56,
    metalness: 0.14,
  });
  const midnightNavyMat = new THREE.MeshStandardMaterial({
    color: 0x0f1c36,
    roughness: 0.52,
    metalness: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.28,
    roughness: 0.24,
    metalness: 0.88,
  });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    transparent: true,
    opacity: 0.86,
  });
  const snowTrimMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.85 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const ownedGlowMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  let currentVenue = 'North Pole Midnight Cinema';
  let currentCost = 5;
  let currentOwned = false;
  let marqueeTexture = createCinemaMarqueeTexture(currentVenue, currentCost, currentOwned);
  const marqueeMat = new THREE.MeshStandardMaterial({
    map: marqueeTexture,
    emissiveMap: marqueeTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });

  const haloMat = new THREE.SpriteMaterial({
    map: snowflakeSprite,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  materials.push(
    plinthMat,
    velvetRedMat,
    midnightNavyMat,
    brassMat,
    warmGlassMat,
    snowTrimMat,
    bulbMat,
    ownedGlowMat,
    hitMat,
    marqueeMat,
    haloMat,
  );

  // Base step & kiosk body
  const plinthGeo = new THREE.BoxGeometry(2.75, 0.22, 2.25);
  const counterBaseGeo = new THREE.BoxGeometry(2.15, 1.05, 1.65);
  const counterTopGeo = new THREE.BoxGeometry(2.38, 0.1, 1.88);
  const postGeo = new THREE.CylinderGeometry(0.065, 0.08, 1.65, 10);
  const backPanelGeo = new THREE.BoxGeometry(2.05, 1.55, 0.16);
  const windowGlassGeo = new THREE.BoxGeometry(1.75, 1.25, 0.06);
  const roofCapGeo = new THREE.BoxGeometry(2.58, 0.34, 2.05);
  const snowRoofGeo = new THREE.BoxGeometry(2.66, 0.12, 2.12);
  const marqueeGeo = new THREE.BoxGeometry(2.28, 0.72, 0.16);
  const bulbGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const reelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16);
  const ticketRollGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12);
  const hitBoxGeo = new THREE.BoxGeometry(2.9, 3.8, 2.4);

  geometries.push(
    plinthGeo,
    counterBaseGeo,
    counterTopGeo,
    postGeo,
    backPanelGeo,
    windowGlassGeo,
    roofCapGeo,
    snowRoofGeo,
    marqueeGeo,
    bulbGeo,
    reelGeo,
    ticketRollGeo,
    hitBoxGeo,
  );

  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;

  const counterBase = new THREE.Mesh(counterBaseGeo, velvetRedMat);
  counterBase.position.y = 0.74;
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;

  const counterTrim = new THREE.Mesh(counterTopGeo, brassMat);
  counterTrim.position.y = 1.28;

  const backPanel = new THREE.Mesh(backPanelGeo, midnightNavyMat);
  backPanel.position.set(0, 2.05, -0.72);

  const windowGlow = new THREE.Mesh(windowGlassGeo, warmGlassMat);
  windowGlow.position.set(0, 2.0, -0.62);

  // 4 fluted corner posts
  for (const [px, pz] of [
    [-0.98, 0.72],
    [0.98, 0.72],
    [-0.98, -0.72],
    [0.98, -0.72],
  ]) {
    const post = new THREE.Mesh(postGeo, brassMat);
    post.position.set(px, 2.08, pz);
    boothGroup.add(post);
  }

  // Ticket dispenser & decorative film reel on front counter
  const dispenser = new THREE.Mesh(ticketRollGeo, brassMat);
  dispenser.rotation.z = Math.PI / 2;
  dispenser.position.set(-0.55, 1.44, 0.65);

  const reelPivot = new THREE.Group();
  reelPivot.position.set(0.62, 1.56, 0.62);
  const filmReel = new THREE.Mesh(reelGeo, brassMat);
  filmReel.rotation.x = Math.PI / 2;
  reelPivot.add(filmReel);

  // Canopy roof + snow blanket + marquee sign
  const roofCap = new THREE.Mesh(roofCapGeo, velvetRedMat);
  roofCap.position.set(0, 3.04, 0);
  roofCap.castShadow = true;

  const snowRoof = new THREE.Mesh(snowRoofGeo, snowTrimMat);
  snowRoof.position.set(0, 3.24, 0);

  const marqueeBoard = new THREE.Mesh(marqueeGeo, marqueeMat);
  marqueeBoard.position.set(0, 3.68, 0.56);

  // Marquee perimeter bulbs (alternating pulse)
  const marqueeBulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const bx = -1.02 + (i / 7) * 2.04;
    const topBulb = new THREE.Mesh(bulbGeo, bulbMat);
    topBulb.position.set(bx, 4.08, 0.65);
    const botBulb = new THREE.Mesh(bulbGeo, bulbMat);
    botBulb.position.set(bx, 3.28, 0.65);
    boothGroup.add(topBulb, botBulb);
    marqueeBulbs.push(topBulb, botBulb);
  }

  // Warm theater marquee glow halo
  const frontHalo = new THREE.Sprite(haloMat);
  frontHalo.position.set(0, 2.45, 1.15);
  frontHalo.scale.set(4.2, 3.4, 1);

  // Generous invisible tap hitbox for easy mobile/desktop tapping
  const hitBox = new THREE.Mesh(hitBoxGeo, hitMat);
  hitBox.position.set(0, 1.9, 0.1);
  hitBox.userData = {
    interactiveType: 'cinema-booth',
  };
  interactiveObjects.push(hitBox);

  boothGroup.add(
    plinth,
    counterBase,
    counterTrim,
    backPanel,
    windowGlow,
    dispenser,
    reelPivot,
    roofCap,
    snowRoof,
    marqueeBoard,
    frontHalo,
    hitBox,
  );

  colliders.push({ x: CINEMA_BOOTH_POS.x, z: CINEMA_BOOTH_POS.z, radius: 1.55 });

  function refreshMarqueeTexture() {
    const nextTex = createCinemaMarqueeTexture(currentVenue, currentCost, currentOwned);
    marqueeMat.map = nextTex;
    marqueeMat.emissiveMap = nextTex;
    marqueeMat.needsUpdate = true;
    marqueeTexture.dispose();
    marqueeTexture = nextTex;
  }

  function setBoothDetails(venueName: string, coinCost: number) {
    const safeCost = Math.max(1, Math.round(coinCost));
    const cleanVenue = (venueName || 'North Pole Midnight Cinema').trim();
    if (cleanVenue === currentVenue && safeCost === currentCost) return;
    currentVenue = cleanVenue;
    currentCost = safeCost;
    refreshMarqueeTexture();
  }

  function setTicketOwned(owned: boolean) {
    if (owned === currentOwned) return;
    currentOwned = owned;
    haloMat.color.setHex(owned ? 0x34d399 : 0xfbbf24);
    refreshMarqueeTexture();
  }

  function isPlayerNear(pos: THREE.Vector3): boolean {
    const dx = pos.x - CINEMA_BOOTH_POS.x;
    const dz = pos.z - CINEMA_BOOTH_POS.z;
    return dx * dx + dz * dz <= 4.35 * 4.35;
  }

  function getWorldPos(out: THREE.Vector3): THREE.Vector3 {
    return out.set(CINEMA_BOOTH_POS.x, baseY + 2.1, CINEMA_BOOTH_POS.z);
  }

  function update(elapsed: number, reducedMotion: boolean, insideRoom: boolean) {
    boothGroup.visible = !insideRoom;
    if (insideRoom || reducedMotion) return;

    reelPivot.rotation.z = elapsed * 0.9;
    const haloPulse = 3.9 + Math.sin(elapsed * 2.4) * 0.28;
    frontHalo.scale.set(haloPulse, haloPulse * 0.82, 1);

    for (let i = 0; i < marqueeBulbs.length; i++) {
      const b = marqueeBulbs[i];
      const on = Math.sin(elapsed * 4.8 + i * 0.9) > -0.25;
      b.scale.setScalar(on ? 1.08 : 0.72);
    }
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    marqueeTexture.dispose();
  }

  return {
    setBoothDetails,
    setTicketOwned,
    isPlayerNear,
    getWorldPos,
    update,
    dispose,
  };
}
