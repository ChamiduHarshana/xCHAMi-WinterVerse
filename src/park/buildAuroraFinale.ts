import * as THREE from 'three';
import { drawRoundedRectPath, type ProceduralTextures } from './materials';
import { DEFAULT_CREATOR_GREETING, type CreatorGreetingConfig } from './types';

export interface AuroraFinaleHandle {
  setVisitorName: (name: string) => void;
  setCreatorGreeting: (config: CreatorGreetingConfig) => void;
  collectSkyStar: () => THREE.Vector3 | null;
  isSkyStarCollected: () => boolean;
  resetSkyStar: () => void;
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    intensity: number,
    cameraY: number,
  ) => void;
  dispose: () => void;
}

function createCloudPuffTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const puffs: [number, number, number, number][] = [
    [128, 136, 74, 0.56],
    [82, 144, 58, 0.44],
    [176, 142, 58, 0.44],
    [104, 108, 56, 0.48],
    [152, 110, 52, 0.46],
    [128, 162, 62, 0.34],
  ];

  for (const [cx, cy, r, alpha] of puffs) {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
    grad.addColorStop(0, `rgba(240, 249, 255, ${alpha})`);
    grad.addColorStop(0.55, `rgba(186, 230, 253, ${alpha * 0.48})`);
    grad.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWelcome2027Texture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 384);

  // Subtle aurora halo behind display
  const bgGlow = ctx.createRadialGradient(512, 192, 40, 512, 192, 470);
  bgGlow.addColorStop(0, 'rgba(52, 211, 153, 0.24)');
  bgGlow.addColorStop(0.5, 'rgba(125, 211, 252, 0.14)');
  bgGlow.addColorStop(1, 'rgba(5, 8, 20, 0)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, 1024, 384);

  // Frosted midnight glass plaque
  ctx.fillStyle = 'rgba(5, 11, 28, 0.72)';
  drawRoundedRectPath(ctx, 42, 40, 940, 304, 48);
  ctx.fill();

  // Gradient luminous border
  const borderGrad = ctx.createLinearGradient(42, 40, 982, 344);
  borderGrad.addColorStop(0, '#34d399');
  borderGrad.addColorStop(0.5, '#fbbf24');
  borderGrad.addColorStop(1, '#7dd3fc');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, 56, 54, 912, 276, 38);
  ctx.stroke();

  // Small celestial kicker
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('ABOVE THE WINTER CLOUDS · AURORA SKY', 512, 108);

  // Main celebratory headline: "Welcome to 2027"
  const titleGrad = ctx.createLinearGradient(180, 145, 844, 245);
  titleGrad.addColorStop(0, '#fef08a');
  titleGrad.addColorStop(0.5, '#ffffff');
  titleGrad.addColorStop(1, '#7dd3fc');
  ctx.fillStyle = titleGrad;
  ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
  ctx.shadowBlur = 24;
  ctx.font = '700 94px "Playfair Display", Georgia, serif';
  ctx.fillText('Welcome to 2027', 512, 200);
  ctx.shadowBlur = 0;

  // Subtitle
  ctx.fillStyle = '#fde68a';
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Wishing you bright stars, peace & magic ahead', 512, 286);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createUpperGreetingTexture(
  maxAnisotropy: number,
  visitorName: string,
  creatorConfig: CreatorGreetingConfig = DEFAULT_CREATOR_GREETING,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 460;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 460);

  const bgGlow = ctx.createRadialGradient(512, 230, 48, 512, 230, 490);
  bgGlow.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
  bgGlow.addColorStop(0.55, 'rgba(125, 211, 252, 0.14)');
  bgGlow.addColorStop(1, 'rgba(5, 8, 20, 0)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, 1024, 460);

  // Translucent dark-glassmorphism frame
  ctx.fillStyle = 'rgba(5, 11, 28, 0.78)';
  drawRoundedRectPath(ctx, 38, 34, 948, 392, 48);
  ctx.fill();

  const borderGrad = ctx.createLinearGradient(38, 34, 986, 426);
  borderGrad.addColorStop(0, '#fbbf24');
  borderGrad.addColorStop(0.5, '#7dd3fc');
  borderGrad.addColorStop(1, '#34d399');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, 52, 48, 920, 364, 38);
  ctx.stroke();

  const cleanName = visitorName.trim();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#fde68a';
  ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    cleanName
      ? `WARM CELESTIAL WISHES FOR ${cleanName.toUpperCase()}`
      : 'CELESTIAL UPPER SKY OVERLOOK',
    512,
    98,
  );

  const holidayGrad = ctx.createLinearGradient(160, 136, 864, 212);
  holidayGrad.addColorStop(0, '#fef08a');
  holidayGrad.addColorStop(0.5, '#ffffff');
  holidayGrad.addColorStop(1, '#a7f3d0');
  ctx.fillStyle = holidayGrad;
  ctx.shadowColor = 'rgba(251, 191, 36, 0.45)';
  ctx.shadowBlur = 20;
  ctx.font = '700 66px "Playfair Display", Georgia, serif';
  ctx.fillText(creatorConfig.christmasTitle || 'Merry Christmas', 512, 168);
  ctx.font = '700 50px "Playfair Display", Georgia, serif';
  ctx.fillText(creatorConfig.newYearMessage || '& Happy New Year 2027!', 512, 236, 860);
  ctx.shadowBlur = 0;

  // Divider line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(220, 294);
  ctx.lineTo(804, 294);
  ctx.stroke();

  const cName = creatorConfig.creatorName || DEFAULT_CREATOR_GREETING.creatorName;
  const sName = creatorConfig.studioName || DEFAULT_CREATOR_GREETING.studioName;
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Created by ${cName} (${sName})`, 512, 338, 860);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    creatorConfig.footerNote || DEFAULT_CREATOR_GREETING.footerNote,
    512,
    378,
    860,
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function buildAuroraFinale(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  maxAnisotropy: number,
  interactiveObjects: THREE.Object3D[],
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
): AuroraFinaleHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const disposableTextures: THREE.Texture[] = [];

  const finaleGroup = new THREE.Group();
  finaleGroup.visible = false;
  scene.add(finaleGroup);

  // =========================================================================
  // 1. Dreamy Volumetric-Style Cloud Deck Layer (y = 38m .. 48m)
  // =========================================================================
  const cloudTex = createCloudPuffTexture(maxAnisotropy);
  disposableTextures.push(cloudTex);

  const cloudMatCool = new THREE.SpriteMaterial({
    map: cloudTex,
    color: 0xcbe4ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const cloudMatAurora = new THREE.SpriteMaterial({
    map: cloudTex,
    color: 0x99f6e4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  materials.push(cloudMatCool, cloudMatAurora);

  interface CloudEntry {
    sprite: THREE.Sprite;
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    phase: number;
  }

  const clouds: CloudEntry[] = [];
  const cloudCount = 46;
  for (let i = 0; i < cloudCount; i++) {
    const isInner = i < 14;
    const angle = (i / (isInner ? 14 : cloudCount - 14)) * Math.PI * 2 + (i % 3) * 0.25;
    const radius = isInner ? 6 + (i % 4) * 5.8 : 26 + (i % 7) * 14.5;
    const cx = Math.cos(angle) * radius;
    const cz = -8 + Math.sin(angle) * radius;
    const cy = 39 + (i % 5) * 2.1;

    const sp = new THREE.Sprite(i % 3 === 0 ? cloudMatAurora : cloudMatCool);
    const w = (isInner ? 24 : 34) + (i % 4) * 6;
    const h = w * 0.56;
    sp.position.set(cx, cy, cz);
    sp.scale.set(w, h, 1);
    finaleGroup.add(sp);
    clouds.push({
      sprite: sp,
      baseX: cx,
      baseY: cy,
      baseZ: cz,
      speed: 0.22 + (i % 5) * 0.08,
      phase: i * 0.65,
    });
  }

  // =========================================================================
  // 2. High-Altitude Aurora Borealis Flowing Sky Curtains (y = 68m .. 115m)
  // =========================================================================
  const skyAuroraUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };

  const skyAuroraMat = new THREE.ShaderMaterial({
    uniforms: skyAuroraUniforms,
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(uv.x * 8.0 + uTime * 0.55) * 3.8;
        pos.y += cos(uv.x * 5.0 - uTime * 0.4) * 2.2;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      void main() {
        float waveA = 0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 0.72 + sin(vUv.x * 6.0 - uTime * 0.3) * 2.4);
        float waveB = 0.5 + 0.5 * cos(vUv.x * 24.0 - uTime * 0.95);
        float vFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
        float eFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        vec3 emerald = vec3(0.204, 0.827, 0.600);
        vec3 cyanIce = vec3(0.220, 0.741, 0.973);
        vec3 violet = vec3(0.655, 0.545, 0.980);
        vec3 goldTint = vec3(0.984, 0.749, 0.141);

        vec3 baseCol = mix(emerald, cyanIce, smoothstep(0.2, 0.78, vUv.y));
        baseCol = mix(baseCol, violet, smoothstep(0.62, 1.0, vUv.y) * 0.65);
        baseCol = mix(baseCol, goldTint, smoothstep(0.75, 1.0, waveB) * 0.22);

        float alpha = vFade * eFade * (0.26 + 0.74 * waveA) * uOpacity;
        gl_FragColor = vec4(baseCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  materials.push(skyAuroraMat);

  const curtainGeoPrimary = new THREE.PlaneGeometry(140, 34, 56, 10);
  const curtainGeoSide = new THREE.PlaneGeometry(118, 28, 44, 8);
  geometries.push(curtainGeoPrimary, curtainGeoSide);

  const curtainMain = new THREE.Mesh(curtainGeoPrimary, skyAuroraMat);
  curtainMain.position.set(0, 96, -78);
  curtainMain.rotation.set(0.28, 0.0, 0.04);

  const curtainWest = new THREE.Mesh(curtainGeoSide, skyAuroraMat);
  curtainWest.position.set(-64, 92, -32);
  curtainWest.rotation.set(0.32, 0.86, -0.06);

  const curtainEast = new THREE.Mesh(curtainGeoSide, skyAuroraMat);
  curtainEast.position.set(64, 92, -32);
  curtainEast.rotation.set(0.32, -0.86, 0.06);

  finaleGroup.add(curtainMain, curtainWest, curtainEast);

  // =========================================================================
  // 3. High-Altitude Celestial Stars & Celebratory Sparkle Halo
  // =========================================================================
  const highStarCount = 540;
  const highStarPos = new Float32Array(highStarCount * 3);
  const highStarCol = new Float32Array(highStarCount * 3);
  const _col = new THREE.Color();
  const starPalette = [0xfef08a, 0x7dd3fc, 0x34d399, 0xf8fafc, 0xc4b5fd];
  for (let i = 0; i < highStarCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const rad = 20 + Math.random() * 116;
    highStarPos[i * 3] = Math.cos(theta) * rad;
    highStarPos[i * 3 + 1] = 56 + Math.random() * 102;
    highStarPos[i * 3 + 2] = -10 + Math.sin(theta) * rad;

    _col.setHex(starPalette[i % starPalette.length]);
    highStarCol[i * 3] = _col.r;
    highStarCol[i * 3 + 1] = _col.g;
    highStarCol[i * 3 + 2] = _col.b;
  }
  const highStarGeo = new THREE.BufferGeometry();
  highStarGeo.setAttribute('position', new THREE.BufferAttribute(highStarPos, 3));
  highStarGeo.setAttribute('color', new THREE.BufferAttribute(highStarCol, 3));
  const highStarMat = new THREE.PointsMaterial({
    size: 0.9,
    map: textures.snowflakeSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  geometries.push(highStarGeo);
  materials.push(highStarMat);
  const highStarPoints = new THREE.Points(highStarGeo, highStarMat);
  highStarPoints.frustumCulled = false;
  finaleGroup.add(highStarPoints);

  // =========================================================================
  // 4. "Welcome to 2027" Floating Holographic Aurora Sky Centerpiece
  // =========================================================================
  const welcomeCenterpiece = new THREE.Group();
  welcomeCenterpiece.position.set(0, 77.2, -40.5);

  const welcomeTex = createWelcome2027Texture(maxAnisotropy);
  disposableTextures.push(welcomeTex);

  const welcomeMat = new THREE.SpriteMaterial({
    map: welcomeTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  materials.push(welcomeMat);
  const welcomeSprite = new THREE.Sprite(welcomeMat);
  welcomeSprite.scale.set(22.0, 8.25, 1);

  const welcomeHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0x34d399,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const welcomeGoldHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  materials.push(welcomeHaloMat, welcomeGoldHaloMat);

  const auroraGlowSprite = new THREE.Sprite(welcomeHaloMat);
  auroraGlowSprite.scale.set(28, 15, 1);
  auroraGlowSprite.position.z = -1.2;

  const goldGlowSprite = new THREE.Sprite(welcomeGoldHaloMat);
  goldGlowSprite.scale.set(18, 10, 1);
  goldGlowSprite.position.z = -0.8;

  // Flanking metallic golden 3D stars orbiting gently beside the sign
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.85, 0.36), {
    depth: 0.22,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  starGeo.center();
  const starGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.88,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  geometries.push(starGeo);
  materials.push(starGoldMat);

  const starLeft = new THREE.Mesh(starGeo, starGoldMat);
  starLeft.position.set(-11.8, 0.45, 0.4);
  const starRight = new THREE.Mesh(starGeo, starGoldMat);
  starRight.position.set(11.8, 0.45, 0.4);

  // Celebratory orbit sparkle ring around "Welcome to 2027"
  const ringCount = 68;
  const ringPos = new Float32Array(ringCount * 3);
  const ringCol = new Float32Array(ringCount * 3);
  for (let i = 0; i < ringCount; i++) {
    const ang = (i / ringCount) * Math.PI * 2;
    ringPos[i * 3] = Math.cos(ang) * 13.2;
    ringPos[i * 3 + 1] = Math.sin(ang) * 5.2;
    ringPos[i * 3 + 2] = Math.sin(ang * 2) * 1.4;
    _col.setHex(i % 3 === 0 ? 0xfbbf24 : i % 2 === 0 ? 0x34d399 : 0x7dd3fc);
    ringCol[i * 3] = _col.r;
    ringCol[i * 3 + 1] = _col.g;
    ringCol[i * 3 + 2] = _col.b;
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));
  ringGeo.setAttribute('color', new THREE.BufferAttribute(ringCol, 3));
  const ringMat = new THREE.PointsMaterial({
    size: 0.58,
    map: textures.snowflakeSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  geometries.push(ringGeo);
  materials.push(ringMat);
  const ringPoints = new THREE.Points(ringGeo, ringMat);
  ringPoints.frustumCulled = false;

  welcomeCenterpiece.add(
    auroraGlowSprite,
    goldGlowSprite,
    welcomeSprite,
    starLeft,
    starRight,
    ringPoints,
  );
  finaleGroup.add(welcomeCenterpiece);

  // =========================================================================
  // 5. Upper Celestial Sky Overlook: Creator Details + Christmas & New Year 2027
  // =========================================================================
  const upperCenterpiece = new THREE.Group();
  upperCenterpiece.position.set(0, 119.2, -38.5);

  let currentUpperTex = createUpperGreetingTexture(maxAnisotropy, '');
  const upperMat = new THREE.SpriteMaterial({
    map: currentUpperTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  materials.push(upperMat);
  const upperSprite = new THREE.Sprite(upperMat);
  upperSprite.scale.set(22.0, 9.88, 1);

  const upperHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const upperIceHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  materials.push(upperHaloMat, upperIceHaloMat);

  const upperGoldGlow = new THREE.Sprite(upperHaloMat);
  upperGoldGlow.scale.set(28, 16.5, 1);
  upperGoldGlow.position.z = -1.2;

  const upperIceGlow = new THREE.Sprite(upperIceHaloMat);
  upperIceGlow.scale.set(22, 12.5, 1);
  upperIceGlow.position.z = -0.8;

  const starLeftUpper = new THREE.Mesh(starGeo, starGoldMat);
  starLeftUpper.position.set(-11.8, 0.55, 0.4);
  const starRightUpper = new THREE.Mesh(starGeo, starGoldMat);
  starRightUpper.position.set(11.8, 0.55, 0.4);

  const upperRingPoints = new THREE.Points(ringGeo, ringMat);
  upperRingPoints.scale.set(1.02, 1.15, 1);
  upperRingPoints.frustumCulled = false;

  upperCenterpiece.add(
    upperGoldGlow,
    upperIceGlow,
    upperSprite,
    starLeftUpper,
    starRightUpper,
    upperRingPoints,
  );
  finaleGroup.add(upperCenterpiece);

  // =========================================================================
  // 6. Stage 3 Celestial Starlight Summit: Collectible 3D Glowing Christmas Star (y ≈ 150.5m)
  // =========================================================================
  const starSummitGroup = new THREE.Group();
  starSummitGroup.position.set(0, 150.5, -19.5);
  starSummitGroup.visible = false;

  const skyStarGeo = new THREE.ExtrudeGeometry(createStarShape(1.75, 0.76), {
    depth: 0.44,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 2,
  });
  skyStarGeo.center();
  const skyStarHitGeo = new THREE.SphereGeometry(2.7, 12, 12);
  const skyStarMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.45,
    roughness: 0.14,
    metalness: 0.9,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const skyStarHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const skyStarOuterHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const skyStarInnerHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0xfef9c3,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  geometries.push(skyStarGeo, skyStarHitGeo);
  materials.push(skyStarMat, skyStarHitMat, skyStarOuterHaloMat, skyStarInnerHaloMat);

  const skyStarMesh = new THREE.Mesh(skyStarGeo, skyStarMat);
  const skyStarHitMesh = new THREE.Mesh(skyStarHitGeo, skyStarHitMat);
  skyStarMesh.userData = { interactiveType: 'collectible-sky-star' };
  skyStarHitMesh.userData = { interactiveType: 'collectible-sky-star' };
  interactiveObjects.push(skyStarMesh, skyStarHitMesh);

  const skyStarOuterHalo = new THREE.Sprite(skyStarOuterHaloMat);
  skyStarOuterHalo.scale.set(11.5, 11.5, 1);
  const skyStarInnerHalo = new THREE.Sprite(skyStarInnerHaloMat);
  skyStarInnerHalo.scale.set(7.2, 7.2, 1);
  const skyStarRingPoints = new THREE.Points(ringGeo, ringMat);
  skyStarRingPoints.scale.set(0.42, 0.92, 0.42);
  skyStarRingPoints.frustumCulled = false;

  starSummitGroup.add(
    skyStarOuterHalo,
    skyStarInnerHalo,
    skyStarMesh,
    skyStarHitMesh,
    skyStarRingPoints,
  );
  finaleGroup.add(starSummitGroup);

  let skyStarCollected = false;
  let lastVisitorName = '';
  let currentCreatorConfig: CreatorGreetingConfig = { ...DEFAULT_CREATOR_GREETING };
  let currentIntensity = 0;

  function redrawUpperTexture() {
    const nextTex = createUpperGreetingTexture(maxAnisotropy, lastVisitorName, currentCreatorConfig);
    const oldTex = currentUpperTex;
    currentUpperTex = nextTex;
    upperMat.map = nextTex;
    upperMat.needsUpdate = true;
    oldTex.dispose();
  }

  function setVisitorName(name: string) {
    const normalized = name.trim();
    if (normalized === lastVisitorName) return;
    lastVisitorName = normalized;
    redrawUpperTexture();
  }

  function setCreatorGreeting(config: CreatorGreetingConfig) {
    if (
      config.creatorName === currentCreatorConfig.creatorName &&
      config.studioName === currentCreatorConfig.studioName &&
      config.christmasTitle === currentCreatorConfig.christmasTitle &&
      config.newYearMessage === currentCreatorConfig.newYearMessage &&
      config.footerNote === currentCreatorConfig.footerNote
    ) {
      return;
    }
    currentCreatorConfig = { ...config };
    redrawUpperTexture();
  }

  function collectSkyStar(): THREE.Vector3 | null {
    if (skyStarCollected) return null;
    skyStarCollected = true;
    starSummitGroup.visible = false;
    const pos = starSummitGroup.position.clone();
    spawnSparkleBurst(pos, 0xfbbf24);
    return pos;
  }

  function resetSkyStar() {
    skyStarCollected = false;
  }

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    intensity: number,
    cameraY: number,
  ) {
    const dt = Math.min(delta, 0.05);
    currentIntensity = THREE.MathUtils.damp(currentIntensity, intensity, 3.2, dt);

    const active = currentIntensity > 0.01;
    finaleGroup.visible = active;
    if (!active) return;

    // Cloud layer visibility fades in smoothly above 24m
    const cloudFade = THREE.MathUtils.clamp((cameraY - 22) / 14, 0, 1) * currentIntensity;
    cloudMatCool.opacity = 0.64 * cloudFade;
    cloudMatAurora.opacity = 0.56 * cloudFade;

    if (!reducedMotion) {
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.sprite.position.x = c.baseX + Math.sin(elapsed * 0.12 * c.speed + c.phase) * 3.8;
        c.sprite.position.y = c.baseY + Math.cos(elapsed * 0.18 + c.phase) * 0.65;
      }
    }

    // High-altitude Aurora curtains & stars stay glowing across 72m, 114m, and 148m sky vistas
    const skyFade = THREE.MathUtils.clamp((cameraY - 36) / 20, 0, 1) * currentIntensity;
    skyAuroraUniforms.uTime.value = reducedMotion ? 0 : elapsed;
    skyAuroraUniforms.uOpacity.value = 0.88 * skyFade;
    highStarMat.opacity = 0.94 * skyFade;

    // "Welcome to 2027" Centerpiece blooms at y ≈ 72m and smoothly crossfades out above y = 86m
    const bannerIn = THREE.MathUtils.clamp((cameraY - 45) / 16, 0, 1);
    const bannerOut = THREE.MathUtils.clamp((104 - cameraY) / 18, 0, 1);
    const bannerFade = bannerIn * bannerOut * currentIntensity;
    welcomeCenterpiece.visible = bannerFade > 0.01;
    welcomeMat.opacity = bannerFade;
    welcomeHaloMat.opacity = 0.55 * bannerFade;
    welcomeGoldHaloMat.opacity = 0.42 * bannerFade;

    // Upper Sky Celestial Greeting blooms above y = 88m and crossfades out before Starlight Summit (y ≈ 148m)
    const upperIn = THREE.MathUtils.clamp((cameraY - 88) / 18, 0, 1);
    const upperOut = THREE.MathUtils.clamp((142 - cameraY) / 14, 0, 1);
    const upperFade = upperIn * upperOut * currentIntensity;
    upperCenterpiece.visible = upperFade > 0.01;
    upperMat.opacity = upperFade;
    upperHaloMat.opacity = 0.52 * upperFade;
    upperIceHaloMat.opacity = 0.44 * upperFade;

    // Stage 3 Collectible Christmas Star blooms above y = 124m
    const summitFade =
      THREE.MathUtils.clamp((cameraY - 124) / 16, 0, 1) *
      currentIntensity *
      (skyStarCollected ? 0 : 1);
    starSummitGroup.visible = summitFade > 0.01;
    skyStarMat.opacity = summitFade;
    skyStarOuterHaloMat.opacity = 0.72 * summitFade;
    skyStarInnerHaloMat.opacity = 0.65 * summitFade;

    const sharedPeakFade = Math.max(bannerFade, upperFade, summitFade);
    starGoldMat.opacity = sharedPeakFade;
    ringMat.opacity = 0.86 * sharedPeakFade;

    if (!reducedMotion) {
      welcomeCenterpiece.position.y = 77.2 + Math.sin(elapsed * 1.15) * 0.55;
      upperCenterpiece.position.y = 119.2 + Math.sin(elapsed * 0.95) * 0.5;
      starSummitGroup.position.y = 150.5 + Math.sin(elapsed * 1.25) * 0.48;
      skyStarMesh.rotation.y = elapsed * 0.95;
      skyStarRingPoints.rotation.z = elapsed * 0.45;
      starLeft.rotation.y = elapsed * 1.4;
      starRight.rotation.y = -elapsed * 1.4;
      starLeftUpper.rotation.y = elapsed * 1.25;
      starRightUpper.rotation.y = -elapsed * 1.25;
      ringPoints.rotation.z = elapsed * 0.14;
      upperRingPoints.rotation.z = -elapsed * 0.11;
    }
  }

  function dispose() {
    currentUpperTex.dispose();
    disposableTextures.forEach((t) => t.dispose());
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    setVisitorName,
    setCreatorGreeting,
    collectSkyStar,
    isSkyStarCollected: () => skyStarCollected,
    resetSkyStar,
    update,
    dispose,
  };
}
