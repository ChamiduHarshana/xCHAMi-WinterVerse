import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Gift, RotateCcw, Sparkles } from 'lucide-react';
import { createResilientWebGLRenderer } from '../park/webglHelpers';
import { drawRoundedRectPath } from '../park/materials';
import type { VrGiftTheme, VrGiftType } from '../park/types';

interface VrGiftBoxCanvasProps {
  theme: VrGiftTheme;
  giftType: VrGiftType;
  giftTitle: string;
}

const THEME_PALETTES: Record<
  VrGiftTheme,
  {
    boxColor: number;
    boxEmissive: number;
    ribbonColor: number;
    crystalColor: number;
    crystalEmissive: number;
    accentCss: string;
  }
> = {
  'golden-star': {
    boxColor: 0x7f1d1d,
    boxEmissive: 0x260808,
    ribbonColor: 0xfbbf24,
    crystalColor: 0xfde047,
    crystalEmissive: 0xf59e0b,
    accentCss: '#ffd166',
  },
  'aurora-cyan': {
    boxColor: 0x0f2b4c,
    boxEmissive: 0x07172d,
    ribbonColor: 0x67e8f9,
    crystalColor: 0xa5f3fc,
    crystalEmissive: 0x06b6d4,
    accentCss: '#67e8f9',
  },
  'holly-ruby': {
    boxColor: 0x114232,
    boxEmissive: 0x062018,
    ribbonColor: 0xfb7185,
    crystalColor: 0xfda4af,
    crystalEmissive: 0xe11d48,
    accentCss: '#fb7185',
  },
};

export const GIFT_TYPE_LABELS: Record<VrGiftType, string> = {
  'golden-star': 'Golden Star',
  'aurora-crystal': 'Aurora Crystal',
  'vip-train-pass': 'VIP Train Pass',
  'secret-scroll': 'Secret Message Scroll',
};

function createFivePointStarGeometry(outerR = 0.44, innerR = 0.19, depth = 0.13): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createVipTicketTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 280;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 280);
    grad.addColorStop(0, '#451a03');
    grad.addColorStop(0.35, '#b45309');
    grad.addColorStop(0.55, '#fde68a');
    grad.addColorStop(0.8, '#92400e');
    grad.addColorStop(1, '#451a03');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 280);

    ctx.fillStyle = 'rgba(7, 12, 26, 0.88)';
    drawRoundedRectPath(ctx, 18, 18, 476, 244, 20);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 456, 224);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#67e8f9';
    ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('CHRISTMAS PARK VR · 2027', 256, 76);

    ctx.fillStyle = '#fde68a';
    ctx.font = '800 38px Georgia, serif';
    ctx.fillText('VIP TRAIN PASS', 256, 138);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('NORTH POLE EXPRESS · CAR 01', 256, 194);

    ctx.fillStyle = '#fb7185';
    ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('★ ALL-ACCESS HOLIDAY BOARDING ★', 256, 228);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const VrGiftBoxCanvas: React.FC<VrGiftBoxCanvasProps> = ({
  theme,
  giftType,
  giftTitle,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setWebglFallback(false);
    const palette = THEME_PALETTES[theme] || THEME_PALETTES['golden-star'];
    const isMobile =
      window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    let isSoftwareGl = false;
    try {
      const created = createResilientWebGLRenderer({
        alpha: true,
        preferAntialias: true,
        isMobile,
        label: 'VrGiftBoxCanvas',
      });
      renderer = created.renderer;
      isSoftwareGl = created.isSoftwareGl;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.setPixelRatio(created.maxSafePixelRatio);
      renderer.setSize(
        Math.max(1, container.clientWidth || 320),
        Math.max(1, container.clientHeight || 280),
      );
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      container.appendChild(renderer.domElement);
    } catch {
      setWebglFallback(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 320) / Math.max(1, container.clientHeight || 280),
      0.1,
      50,
    );
    camera.position.set(0, 2.08, 4.82);
    camera.lookAt(0, 0.82, 0);

    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envTarget.texture;
      pmrem.dispose();
    } catch {
      // Optional PMREM reflection fallback
    }

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const extraTextures: THREE.Texture[] = [];

    // 3-Point Festive Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0b162e, 0.92);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.5);
    keyLight.position.set(3.2, 5.2, 4.0);
    const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.8);
    rimLight.position.set(-3.4, 2.6, -2.5);
    const innerGlowLight = new THREE.PointLight(palette.crystalColor, 4.8, 7.0, 1.6);
    innerGlowLight.position.set(0, 0.78, 0);
    scene.add(hemi, keyLight, rimLight, innerGlowLight);

    // Base Gift Box & Ribbon Materials
    const boxMat = new THREE.MeshStandardMaterial({
      color: palette.boxColor,
      emissive: palette.boxEmissive,
      roughness: 0.34,
      metalness: 0.24,
    });
    const linerMat = new THREE.MeshStandardMaterial({
      color: 0x080d1d,
      roughness: 0.85,
      metalness: 0.1,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: palette.ribbonColor,
      emissive: palette.ribbonColor,
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.86,
      transparent: true,
      opacity: 1,
    });
    const bowRibbonMat = new THREE.MeshStandardMaterial({
      color: palette.ribbonColor,
      emissive: palette.ribbonColor,
      emissiveIntensity: 0.28,
      roughness: 0.2,
      metalness: 0.88,
      transparent: true,
      opacity: 1,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: palette.crystalColor,
      emissive: palette.crystalEmissive,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.82,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: palette.ribbonColor,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.9,
    });
    materials.push(boxMat, linerMat, ribbonMat, bowRibbonMat, crystalMat, ringMat);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(0, -0.08, 0);
    scene.add(rootGroup);

    // Gift Box Base + Side Ribbons (slide & loosen during Stage 1)
    const baseWallGeo = new THREE.BoxGeometry(1.42, 0.94, 1.42);
    const linerGeo = new THREE.BoxGeometry(1.28, 0.88, 1.28);
    const baseRibXGeo = new THREE.BoxGeometry(1.46, 0.95, 0.22);
    const baseRibZGeo = new THREE.BoxGeometry(0.22, 0.95, 1.46);
    const lidSlabGeo = new THREE.BoxGeometry(1.54, 0.22, 1.54);
    const lidRibXGeo = new THREE.BoxGeometry(1.57, 0.24, 0.22);
    const lidRibZGeo = new THREE.BoxGeometry(0.22, 0.24, 1.57);
    const bowLoopGeo = new THREE.TorusGeometry(0.21, 0.055, 10, 22);
    const bowTailGeo = new THREE.BoxGeometry(0.11, 0.025, 0.44);
    const bowKnotGeo = new THREE.SphereGeometry(0.1, 12, 12);
    const orbitRingGeo = new THREE.TorusGeometry(0.62, 0.02, 8, 40);
    geometries.push(
      baseWallGeo,
      linerGeo,
      baseRibXGeo,
      baseRibZGeo,
      lidSlabGeo,
      lidRibXGeo,
      lidRibZGeo,
      bowLoopGeo,
      bowTailGeo,
      bowKnotGeo,
      orbitRingGeo,
    );

    const baseMesh = new THREE.Mesh(baseWallGeo, boxMat);
    baseMesh.position.y = 0.47;
    const linerMesh = new THREE.Mesh(linerGeo, linerMat);
    linerMesh.position.y = 0.52;
    const baseRibX = new THREE.Mesh(baseRibXGeo, ribbonMat);
    baseRibX.position.y = 0.47;
    const baseRibZ = new THREE.Mesh(baseRibZGeo, ribbonMat);
    baseRibZ.position.y = 0.47;
    rootGroup.add(baseMesh, linerMesh, baseRibX, baseRibZ);

    // Hinged / Popping Lid Pivot
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 1.0, -0.74);

    const lidSlab = new THREE.Mesh(lidSlabGeo, boxMat);
    lidSlab.position.set(0, 0.06, 0.74);
    const lidRibX = new THREE.Mesh(lidRibXGeo, ribbonMat);
    lidRibX.position.set(0, 0.065, 0.74);
    const lidRibZ = new THREE.Mesh(lidRibZGeo, ribbonMat);
    lidRibZ.position.set(0, 0.065, 0.74);

    // Animated Bow Group (unties before lid pops!)
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, 0.24, 0.74);
    const bowKnot = new THREE.Mesh(bowKnotGeo, bowRibbonMat);
    bowGroup.add(bowKnot);

    const bowLoops: { mesh: THREE.Mesh; baseAngle: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const loop = new THREE.Mesh(bowLoopGeo, bowRibbonMat);
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      loop.position.set(Math.cos(ang) * 0.16, 0.06, Math.sin(ang) * 0.16);
      loop.rotation.y = -ang;
      loop.rotation.x = 0.48;
      bowGroup.add(loop);
      bowLoops.push({ mesh: loop, baseAngle: ang });
    }
    const bowTails: { mesh: THREE.Mesh; dir: number }[] = [];
    for (let i = 0; i < 2; i++) {
      const dir = i === 0 ? -1 : 1;
      const tail = new THREE.Mesh(bowTailGeo, bowRibbonMat);
      tail.position.set(dir * 0.24, 0.01, 0.18);
      tail.rotation.y = dir * 0.45;
      bowGroup.add(tail);
      bowTails.push({ mesh: tail, dir });
    }

    lidPivot.add(lidSlab, lidRibX, lidRibZ, bowGroup);
    rootGroup.add(lidPivot);

    // Custom 3D Reveal Object Group matching `giftType`
    const revealGroup = new THREE.Group();
    revealGroup.position.set(0, 0.72, 0);
    const spinPivot = new THREE.Group();

    if (giftType === 'golden-star') {
      const starGeo = createFivePointStarGeometry(0.46, 0.2, 0.14);
      const goldStarMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.72,
        roughness: 0.16,
        metalness: 0.92,
      });
      geometries.push(starGeo);
      materials.push(goldStarMat);
      const starMesh = new THREE.Mesh(starGeo, goldStarMat);
      const coreGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        ringMat,
      );
      geometries.push(coreGem.geometry);
      coreGem.position.z = 0.09;
      spinPivot.add(starMesh, coreGem);
    } else if (giftType === 'aurora-crystal') {
      const mainPrismGeo = new THREE.CylinderGeometry(0.14, 0.24, 0.86, 6);
      const tipConeGeo = new THREE.ConeGeometry(0.14, 0.28, 6);
      const shardGeo = new THREE.ConeGeometry(0.1, 0.56, 5);
      const auroraMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.88,
        roughness: 0.1,
        metalness: 0.84,
      });
      geometries.push(mainPrismGeo, tipConeGeo, shardGeo);
      materials.push(auroraMat);

      const mainPrism = new THREE.Mesh(mainPrismGeo, auroraMat);
      const topTip = new THREE.Mesh(tipConeGeo, auroraMat);
      topTip.position.y = 0.57;
      spinPivot.add(mainPrism, topTip);

      for (let i = 0; i < 4; i++) {
        const shard = new THREE.Mesh(shardGeo, crystalMat);
        const a = (i * Math.PI) / 2 + 0.35;
        shard.position.set(Math.cos(a) * 0.22, -0.05, Math.sin(a) * 0.22);
        shard.rotation.z = -Math.cos(a) * 0.42;
        shard.rotation.x = Math.sin(a) * 0.42;
        spinPivot.add(shard);
      }
    } else if (giftType === 'vip-train-pass') {
      const ticketTex = createVipTicketTexture();
      extraTextures.push(ticketTex);
      const ticketGeo = new THREE.BoxGeometry(1.16, 0.64, 0.065);
      const studGeo = new THREE.SphereGeometry(0.036, 10, 10);
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.9,
      });
      const faceMat = new THREE.MeshStandardMaterial({
        map: ticketTex,
        emissive: 0xffffff,
        emissiveMap: ticketTex,
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.35,
      });
      geometries.push(ticketGeo, studGeo);
      materials.push(goldTrimMat, faceMat);

      const ticketMesh = new THREE.Mesh(ticketGeo, [
        goldTrimMat,
        goldTrimMat,
        goldTrimMat,
        goldTrimMat,
        faceMat,
        faceMat,
      ]);
      ticketMesh.rotation.x = -0.14;
      spinPivot.add(ticketMesh);

      const corners: [number, number][] = [
        [-0.51, 0.25],
        [0.51, 0.25],
        [-0.51, -0.25],
        [0.51, -0.25],
      ];
      corners.forEach(([cx, cy]) => {
        const stud = new THREE.Mesh(studGeo, goldTrimMat);
        stud.position.set(cx, cy, 0.035);
        ticketMesh.add(stud);
      });
    } else {
      // 'secret-scroll'
      const rollGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.96, 18);
      const rodGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.18, 12);
      const knobGeo = new THREE.SphereGeometry(0.07, 12, 12);
      const bandGeo = new THREE.TorusGeometry(0.188, 0.028, 10, 28);
      const sealGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.035, 16);

      const parchmentMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0x78350f,
        emissiveIntensity: 0.18,
        roughness: 0.52,
        metalness: 0.08,
      });
      const handleWoodMat = new THREE.MeshStandardMaterial({
        color: 0x78350f,
        roughness: 0.45,
        metalness: 0.18,
      });
      const waxMat = new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0x881337,
        emissiveIntensity: 0.4,
        roughness: 0.26,
        metalness: 0.35,
      });
      geometries.push(rollGeo, rodGeo, knobGeo, bandGeo, sealGeo);
      materials.push(parchmentMat, handleWoodMat, waxMat);

      const scrollBody = new THREE.Mesh(rollGeo, parchmentMat);
      scrollBody.rotation.z = Math.PI / 2 - 0.18;
      scrollBody.rotation.y = 0.22;

      const innerRod = new THREE.Mesh(rodGeo, handleWoodMat);
      scrollBody.add(innerRod);

      [-0.6, 0.6].forEach((offsetY) => {
        const knob = new THREE.Mesh(knobGeo, crystalMat);
        knob.position.y = offsetY;
        scrollBody.add(knob);
      });

      const ribBand = new THREE.Mesh(bandGeo, waxMat);
      ribBand.rotation.x = Math.PI / 2;
      scrollBody.add(ribBand);

      const waxSeal = new THREE.Mesh(sealGeo, waxMat);
      waxSeal.position.set(0, 0, 0.19);
      waxSeal.rotation.x = Math.PI / 2;
      scrollBody.add(waxSeal);

      spinPivot.add(scrollBody);
    }

    const ringA = new THREE.Mesh(orbitRingGeo, ringMat);
    const ringB = new THREE.Mesh(orbitRingGeo, ringMat);
    ringA.rotation.x = 0.68;
    ringB.rotation.y = 0.78;
    revealGroup.add(spinPivot, ringA, ringB);
    rootGroup.add(revealGroup);

    // Rising Sparkle Confetti Particles
    const pCount = 72;
    const pPositions = new Float32Array(pCount * 3);
    const pMeta = new Float32Array(pCount * 2);
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.18 + Math.random() * 1.25;
      pPositions[i * 3] = Math.cos(a) * r;
      pPositions[i * 3 + 1] = 0.6 + Math.random() * 2.05;
      pPositions[i * 3 + 2] = Math.sin(a) * r;
      pMeta[i * 2] = 0.5 + Math.random() * 0.85;
      pMeta[i * 2 + 1] = a;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.09,
      color: palette.crystalColor,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    geometries.push(pGeo);
    materials.push(pMat);
    const sparkles = new THREE.Points(pGeo, pMat);
    rootGroup.add(sparkles);

    // Drag to Spin Box
    let dragYaw = 0.34;
    let isDragging = false;
    let prevX = 0;
    const canvasEl = renderer.domElement;

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      prevX = e.clientX;
      dragYaw += dx * 0.01;
    };
    const onUp = () => {
      isDragging = false;
    };
    canvasEl.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let frameId = 0;
    let elapsed = reducedMotion ? 2.5 : 0;
    let prevTime = performance.now();

    const afterDraw = (cb: () => void) => {
      frameId = window.setTimeout(cb, 33);
    };

    const easeOutBack = (t: number) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) * 0.001));
      prevTime = now;
      elapsed += dt;

      // Phase 1 (0.00s -> 0.72s): Silk Bow Unties & Base Ribbons Loosen
      const untiePhase = THREE.MathUtils.clamp(elapsed / 0.72, 0, 1);
      const untieEase = 1 - Math.pow(1 - untiePhase, 3);

      bowLoops.forEach(({ mesh, baseAngle }, idx) => {
        const spread = 0.16 + untieEase * 0.34;
        mesh.position.set(
          Math.cos(baseAngle) * spread,
          0.06 + untieEase * (0.14 + (idx % 2) * 0.05),
          Math.sin(baseAngle) * spread,
        );
        mesh.rotation.y = -baseAngle + untieEase * (idx % 2 === 0 ? 1.15 : -1.15);
        mesh.rotation.x = 0.48 - untieEase * 0.65;
        mesh.scale.setScalar(Math.max(0.35, 1 - untieEase * 0.42));
      });
      bowTails.forEach(({ mesh, dir }) => {
        mesh.position.set(dir * (0.24 + untieEase * 0.24), 0.01 + untieEase * 0.08, 0.18 + untieEase * 0.16);
        mesh.rotation.z = dir * untieEase * 0.42;
      });
      bowGroup.position.y = 0.24 + untieEase * 0.14;
      bowRibbonMat.opacity = 1 - untieEase * 0.78;

      // Side ribbons loosen subtly outward as clasp releases
      const ribLoosen = THREE.MathUtils.clamp(elapsed / 0.65, 0, 1);
      baseRibX.scale.set(1 + ribLoosen * 0.05, 1, 1 + ribLoosen * 0.05);
      baseRibZ.scale.set(1 + ribLoosen * 0.05, 1, 1 + ribLoosen * 0.05);
      ribbonMat.opacity = 1 - ribLoosen * 0.22;

      // Phase 2 (0.56s -> 1.55s): Upward Lid Pop + Spring Tilt Open
      const lidRaw = THREE.MathUtils.clamp((elapsed - 0.56) / 0.96, 0, 1);
      const lidEase = lidRaw === 0 ? 0 : Math.min(1.06, easeOutBack(lidRaw));
      const popBump =
        lidRaw > 0 && lidRaw < 0.85
          ? Math.sin((lidRaw / 0.85) * Math.PI) * 0.26
          : 0;

      lidPivot.rotation.x = -Math.max(0, lidEase) * 1.48;
      lidPivot.position.y = 1.0 + popBump + Math.min(1, lidRaw) * 0.19;

      // Phase 3 (0.68s -> 1.75s): Revealed Custom 3D Gift Emerges & Levitates
      const revealRaw = THREE.MathUtils.clamp((elapsed - 0.68) / 1.02, 0, 1);
      const revealEase = 1 - Math.pow(1 - revealRaw, 3);
      const bob = reducedMotion ? 0 : Math.sin(elapsed * 2.2) * 0.085 * revealEase;

      revealGroup.position.y = THREE.MathUtils.lerp(0.62, 1.62, revealEase) + bob;
      revealGroup.scale.setScalar(0.18 + revealEase * 0.88);
      revealGroup.visible = elapsed > 0.35;

      if (!reducedMotion) {
        spinPivot.rotation.y += dt * 1.08;
        ringA.rotation.z += dt * 0.92;
        ringB.rotation.x -= dt * 0.78;
        if (!isDragging) {
          dragYaw += dt * 0.3;
        }
      }
      rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, dragYaw, 8, dt);

      // Inner glow pulse & rising burst sparkles
      innerGlowLight.intensity =
        (2.2 + revealEase * 5.2) * (0.9 + 0.15 * Math.sin(elapsed * 3.4));
      const posAttr = pGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const burstMult = elapsed > 0.6 && elapsed < 1.5 ? 2.4 : 1.0;
      for (let i = 0; i < pCount; i++) {
        arr[i * 3 + 1] += dt * pMeta[i * 2] * burstMult;
        if (arr[i * 3 + 1] > 2.75) {
          arr[i * 3 + 1] = 0.65;
        }
      }
      posAttr.needsUpdate = true;

      try {
        renderer.render(scene, camera);
      } catch {
        setWebglFallback(true);
        return;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    const onGiftContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      setWebglFallback(true);
    };
    canvasEl.addEventListener('webglcontextlost', onGiftContextLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvasEl.removeEventListener('webglcontextlost', onGiftContextLost);
      canvasEl.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      extraTextures.forEach((t) => t.dispose());
      envTarget?.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [theme, giftType, replayNonce]);

  if (webglFallback) {
    const accent = THEME_PALETTES[theme]?.accentCss || '#ffd166';
    return (
      <div className="flex h-64 sm:h-72 w-full flex-col items-center justify-center rounded-3xl border border-white/15 bg-[#050a18]/70 p-6 text-center">
        <div
          className="flex h-20 w-20 items-center justify-center rounded-3xl border border-white/25 shadow-xl animate-bounce"
          style={{ backgroundColor: `${accent}24`, color: accent }}
        >
          <Gift className="h-10 w-10" aria-hidden="true" />
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#67e8f9]">
          <Sparkles className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
          <span>{GIFT_TYPE_LABELS[giftType] || 'VR Gift Unwrapped'}</span>
        </p>
        <p className="mt-1 font-display text-xl font-bold text-[#f8fafc]">{giftTitle}</p>
      </div>
    );
  }

  return (
    <div className="relative h-64 sm:h-72 w-full overflow-hidden rounded-3xl border border-white/15 bg-[radial-gradient(circle_at_50%_45%,rgba(255,209,102,0.16),rgba(5,10,24,0.85)_72%)]">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <button
        type="button"
        onClick={() => setReplayNonce((n) => n + 1)}
        className="rf-control-btn absolute bottom-2.5 left-3 inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[#050a18]/78 px-3 py-1 text-[10px] font-semibold text-[#ffd166]"
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
        <span>Replay Unbox</span>
      </button>
      <span className="pointer-events-none absolute bottom-2.5 right-3 rounded-full border border-white/15 bg-[#050a18]/75 px-2.5 py-0.5 text-[10px] font-medium text-[#cbd5e1]">
        {GIFT_TYPE_LABELS[giftType]} · Drag to rotate
      </span>
    </div>
  );
};
