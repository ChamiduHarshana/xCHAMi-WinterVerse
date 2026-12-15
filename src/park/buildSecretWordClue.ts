import * as THREE from 'three';
import { drawRoundedRectPath, type ProceduralTextures } from './materials';
import type { ColliderCircle } from './types';
import { DEFAULT_VR_GIFT_CONFIG } from './types';

export const SECRET_CLUE_POS = { x: -10.4, z: -12.6 };

export interface SecretWordClueSystem {
  setSecretWord: (word: string) => void;
  getSecretWord: () => string;
  isPlayerNear: (pos: THREE.Vector3) => boolean;
  getWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  update: (elapsed: number, insideRoom: boolean) => void;
  dispose: () => void;
}

export function buildSecretWordClue(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
  anisotropy: number,
  groundHeightAt: (x: number, z: number) => number,
): SecretWordClueSystem {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const group = new THREE.Group();
  const baseGroundY = groundHeightAt(SECRET_CLUE_POS.x, SECRET_CLUE_POS.z);
  group.position.set(SECRET_CLUE_POS.x, baseGroundY, SECRET_CLUE_POS.z);
  // Face toward the Giant Tree Plaza & NW approach
  group.rotation.y = Math.atan2(10.4, 12.6);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.14,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.barkAlbedo,
    color: 0x6b4226,
    roughness: 0.76,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.28,
    metalness: 0.88,
    emissive: 0x78350f,
    emissiveIntensity: 0.25,
  });
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.55,
    metalness: 0.16,
  });
  const lanternGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
  });
  const haloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Dynamic Open Book Double-Page Canvas Texture
  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = 640;
  pageCanvas.height = 384;
  const pageCtx = pageCanvas.getContext('2d');
  const pageTex = new THREE.CanvasTexture(pageCanvas);
  pageTex.colorSpace = THREE.SRGBColorSpace;
  pageTex.anisotropy = Math.min(8, Math.max(1, anisotropy));

  const pageMat = new THREE.MeshStandardMaterial({
    map: pageTex,
    emissive: 0xfef3c7,
    emissiveMap: pageTex,
    emissiveIntensity: 0.52,
    roughness: 0.65,
    metalness: 0.04,
  });

  let currentWord = DEFAULT_VR_GIFT_CONFIG.secretWord;

  const drawBookPages = (word: string) => {
    currentWord = word.trim() || DEFAULT_VR_GIFT_CONFIG.secretWord;
    if (!pageCtx) return;
    const w = pageCanvas.width;
    const h = pageCanvas.height;

    // Warm antique parchment background
    const bgGrad = pageCtx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#fef9eb');
    bgGrad.addColorStop(0.48, '#f6e7c4');
    bgGrad.addColorStop(0.5, '#cbb589');
    bgGrad.addColorStop(0.52, '#f6e7c4');
    bgGrad.addColorStop(1, '#fef9eb');
    pageCtx.fillStyle = bgGrad;
    pageCtx.fillRect(0, 0, w, h);

    // Center book gutter shadow
    const gutter = pageCtx.createLinearGradient(w * 0.46, 0, w * 0.54, 0);
    gutter.addColorStop(0, 'rgba(69, 39, 14, 0)');
    gutter.addColorStop(0.5, 'rgba(69, 39, 14, 0.36)');
    gutter.addColorStop(1, 'rgba(69, 39, 14, 0)');
    pageCtx.fillStyle = gutter;
    pageCtx.fillRect(w * 0.45, 0, w * 0.1, h);

    // Decorative gold borders on left & right pages
    pageCtx.strokeStyle = '#b45309';
    pageCtx.lineWidth = 4;
    pageCtx.strokeRect(18, 18, w * 0.5 - 32, h - 36);
    pageCtx.strokeRect(w * 0.5 + 14, 18, w * 0.5 - 32, h - 36);

    pageCtx.strokeStyle = 'rgba(180, 83, 9, 0.35)';
    pageCtx.lineWidth = 1.5;
    pageCtx.strokeRect(26, 26, w * 0.5 - 48, h - 52);
    pageCtx.strokeRect(w * 0.5 + 22, 26, w * 0.5 - 48, h - 52);

    // Left Page: Instructions
    const lx = w * 0.25;
    pageCtx.textAlign = 'center';
    pageCtx.textBaseline = 'middle';
    pageCtx.fillStyle = '#991b1b';
    pageCtx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    pageCtx.fillText('NORTH POLE ARCHIVE', lx, 62);

    pageCtx.fillStyle = '#78350f';
    pageCtx.font = 'italic 600 22px Georgia, serif';
    pageCtx.fillText('Secret VR Gift Clue', lx, 102);

    // Divider flourish
    pageCtx.strokeStyle = '#b45309';
    pageCtx.lineWidth = 2;
    pageCtx.beginPath();
    pageCtx.moveTo(lx - 85, 128);
    pageCtx.lineTo(lx + 85, 128);
    pageCtx.stroke();

    pageCtx.fillStyle = '#3f2a14';
    pageCtx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
    const lines = [
      '1. Write the secret word',
      '   clearly on paper.',
      '2. Return to the Home Page',
      '   & tap "Enter the VR Gift".',
      '3. Show it to your camera!',
    ];
    lines.forEach((line, idx) => {
      pageCtx.fillText(line, lx, 174 + idx * 34);
    });

    // Right Page: Highlighted Secret Word
    const rx = w * 0.75;
    pageCtx.fillStyle = '#0f172a';
    pageCtx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
    pageCtx.fillText('SECRET WORD', rx, 76);

    // Ornamental pill plate for word
    pageCtx.fillStyle = '#1e293b';
    drawRoundedRectPath(pageCtx, w * 0.5 + 36, 134, w * 0.5 - 72, 110, 18);
    pageCtx.fill();
    pageCtx.strokeStyle = '#fbbf24';
    pageCtx.lineWidth = 3;
    pageCtx.stroke();

    const len = currentWord.length;
    const fontSize = len <= 9 ? 36 : len <= 13 ? 28 : len <= 18 ? 22 : 18;
    pageCtx.fillStyle = '#fde68a';
    pageCtx.font = `800 ${fontSize}px "JetBrains Mono", monospace`;
    pageCtx.fillText(currentWord, rx, 190);

    pageCtx.fillStyle = '#991b1b';
    pageCtx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    pageCtx.fillText('★ Clock Tower → Cabins → Castle ★', rx, 294);
    pageCtx.fillStyle = '#78350f';
    pageCtx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
    pageCtx.fillText('Christmas Park VR · xCHAMi STUDIO', rx, 326);

    pageTex.needsUpdate = true;
  };

  drawBookPages(DEFAULT_VR_GIFT_CONFIG.secretWord);

  // Composite Lectern & Open Book Geometries (10 parts)
  const baseGeo = new THREE.CylinderGeometry(0.68, 0.78, 0.24, 12);
  const postGeo = new THREE.CylinderGeometry(0.14, 0.19, 1.08, 10);
  const collarGeo = new THREE.TorusGeometry(0.18, 0.04, 8, 16);
  const deskGeo = new THREE.BoxGeometry(1.18, 0.08, 0.78);
  const coverGeo = new THREE.BoxGeometry(1.06, 0.05, 0.66);
  const pagesGeo = new THREE.BoxGeometry(0.98, 0.04, 0.58);
  const lanternPoleGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.78, 8);
  const lanternCoreGeo = new THREE.SphereGeometry(0.085, 10, 10);
  const lanternCapGeo = new THREE.ConeGeometry(0.13, 0.11, 8);
  const hitGeo = new THREE.BoxGeometry(1.4, 1.75, 1.15);

  geometries.push(
    baseGeo,
    postGeo,
    collarGeo,
    deskGeo,
    coverGeo,
    pagesGeo,
    lanternPoleGeo,
    lanternCoreGeo,
    lanternCapGeo,
    hitGeo,
  );
  materials.push(stoneMat, woodMat, brassMat, coverMat, lanternGlowMat, haloMat, pageMat);

  const stoneBase = new THREE.Mesh(baseGeo, stoneMat);
  stoneBase.position.y = 0.12;
  stoneBase.receiveShadow = true;

  const cedarPost = new THREE.Mesh(postGeo, woodMat);
  cedarPost.position.y = 0.74;
  cedarPost.castShadow = true;

  const brassCollar = new THREE.Mesh(collarGeo, brassMat);
  brassCollar.position.y = 1.24;
  brassCollar.rotation.x = Math.PI / 2;

  const bookPivot = new THREE.Group();
  bookPivot.position.set(0, 1.28, 0);
  bookPivot.rotation.x = 0.44; // Angled nicely toward reader

  const lecternDesk = new THREE.Mesh(deskGeo, woodMat);
  lecternDesk.castShadow = true;

  const openBookCover = new THREE.Mesh(coverGeo, coverMat);
  openBookCover.position.set(0, 0.055, 0);

  const openBookPages = new THREE.Mesh(pagesGeo, [
    pageMat,
    pageMat,
    pageMat, // Top face carries the double-page Secret Word texture
    pageMat,
    pageMat,
    pageMat,
  ]);
  openBookPages.position.set(0, 0.088, 0);

  bookPivot.add(lecternDesk, openBookCover, openBookPages);

  // Small brass reading lantern mounted on the corner of the lectern
  const lanternArm = new THREE.Mesh(lanternPoleGeo, brassMat);
  lanternArm.position.set(0.56, 1.54, -0.26);

  const lanternCore = new THREE.Mesh(lanternCoreGeo, lanternGlowMat);
  lanternCore.position.set(0.56, 1.92, -0.26);

  const lanternCap = new THREE.Mesh(lanternCapGeo, brassMat);
  lanternCap.position.set(0.56, 2.02, -0.26);

  const lanternHalo = new THREE.Sprite(haloMat);
  lanternHalo.position.set(0.56, 1.92, -0.26);
  lanternHalo.scale.set(1.15, 1.15, 1);

  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  materials.push(hitMat);
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.set(0, 0.96, 0);
  hitMesh.userData = { interactiveType: 'secret-word-clue' };
  interactiveObjects.push(hitMesh);

  group.add(
    stoneBase,
    cedarPost,
    brassCollar,
    bookPivot,
    lanternArm,
    lanternCore,
    lanternCap,
    lanternHalo,
    hitMesh,
  );
  scene.add(group);

  colliders.push({ x: SECRET_CLUE_POS.x, z: SECRET_CLUE_POS.z, radius: 0.85 });

  return {
    setSecretWord: drawBookPages,
    getSecretWord: () => currentWord,
    isPlayerNear: (pos: THREE.Vector3) =>
      Math.hypot(pos.x - SECRET_CLUE_POS.x, pos.z - SECRET_CLUE_POS.z) <= 3.6,
    getWorldPos: (out: THREE.Vector3) =>
      out.set(SECRET_CLUE_POS.x, baseGroundY + 1.45, SECRET_CLUE_POS.z),
    update: (elapsed: number, insideRoom: boolean) => {
      group.visible = !insideRoom;
      if (insideRoom) return;
      const pulse = 0.5 + 0.14 * Math.sin(elapsed * 2.8);
      haloMat.opacity = pulse;
      const s = 1.05 + 0.14 * Math.sin(elapsed * 2.8);
      lanternHalo.scale.set(s, s, 1);
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      pageTex.dispose();
    },
  };
}
