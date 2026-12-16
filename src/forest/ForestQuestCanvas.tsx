import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Home, RotateCcw, Trees } from 'lucide-react';
import { SoundEffectsEngine } from '../park/soundEffects';
import { createResilientWebGLRenderer, type ResilientRendererResult } from '../park/webglHelpers';
import { buildForestWorld } from './buildForestWorld';
import type {
  ForestBossDifficulty,
  ForestCompassMarker,
  ForestQuestCanvasProps,
  ForestQuestTelemetry,
} from './types';

// Reusable module-scoped temporaries (zero per-frame allocations)
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveVec = new THREE.Vector3();
const _bossTarget = new THREE.Vector3();
const _starPos = new THREE.Vector3();
const _muzzleWorld = new THREE.Vector3();
const _shootDir = new THREE.Vector3();
const _assistCandidate = new THREE.Vector3();
const _ricochetCandidate = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();

const _fogTrailColor = new THREE.Color(0x071327);
const _fogBossColor = new THREE.Color(0x140c24);
const _fogVictoryColor = new THREE.Color(0x0a2130);

interface MilkShot {
  active: boolean;
  isCharged: boolean;
  ricocheted: boolean;
  damage: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  mesh: THREE.Group;
}

interface SplashParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

interface MilkDecal {
  mesh: THREE.Mesh;
  age: number;
}

export const ForestQuestCanvas: React.FC<ForestQuestCanvasProps> = ({
  isPaused = false,
  qualityMode,
  sfxEnabled,
  sfxVolume,
  bossDifficulty = 'arcade',
  walkInputRef,
  chargeHoldRef,
  shootTrigger,
  dashTrigger,
  jumpTrigger,
  collectStarTrigger,
  resetQuestTrigger,
  refillMilkTrigger,
  grantGreenCandyTrigger = 0,
  setPlayerHpRequest = null,
  teleportBossArenaTrigger,
  setBossHpRequest,
  unlimitedMilk,
  retryWebglTrigger,
  pointerLockTrigger,
  onSceneReady,
  onSceneError,
  onQualityResolved,
  onTelemetry,
  onFpsSample,
  onPointerLockChange,
  onEventToast,
  onDuckSong,
  onVictory,
  onExitToPark,
  onReturnHome,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [webglErrorDetail, setWebglErrorDetail] = useState('');
  const [localRetryCount, setLocalRetryCount] = useState(0);

  const sfxRef = useRef<SoundEffectsEngine | null>(null);
  if (!sfxRef.current) {
    sfxRef.current = new SoundEffectsEngine();
  }

  useEffect(() => {
    return () => {
      sfxRef.current?.dispose();
      sfxRef.current = null;
    };
  }, []);

  const callbacksRef = useRef({
    onSceneReady,
    onSceneError,
    onQualityResolved,
    onTelemetry,
    onFpsSample,
    onPointerLockChange,
    onEventToast,
    onDuckSong,
    onVictory,
    onExitToPark,
    onReturnHome,
  });
  callbacksRef.current = {
    onSceneReady,
    onSceneError,
    onQualityResolved,
    onTelemetry,
    onFpsSample,
    onPointerLockChange,
    onEventToast,
    onDuckSong,
    onVictory,
    onExitToPark,
    onReturnHome,
  };

  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const unlimitedMilkRef = useRef(unlimitedMilk);
  unlimitedMilkRef.current = unlimitedMilk;
  const bossDifficultyRef = useRef<ForestBossDifficulty>(bossDifficulty);
  bossDifficultyRef.current = bossDifficulty;

  const actionsRef = useRef<{
    shoot: () => void;
    dash: () => void;
    jump: () => void;
    collectStar: () => void;
    resetQuest: () => void;
    refillMilk: () => void;
    grantGreenCandy: () => void;
    setPlayerHp: (hp: number) => void;
    setBossDifficulty: (diff: ForestBossDifficulty) => void;
    teleportBossArena: () => void;
    setBossHpPct: (pct: number) => void;
    togglePointerLock: () => void;
  } | null>(null);

  const prevTriggers = useRef({
    shootTrigger,
    dashTrigger,
    jumpTrigger,
    collectStarTrigger,
    resetQuestTrigger,
    refillMilkTrigger,
    grantGreenCandyTrigger,
    teleportBossArenaTrigger,
    pointerLockTrigger,
    bossHpReqId: setBossHpRequest?.id ?? 0,
    playerHpReqId: setPlayerHpRequest?.id ?? 0,
  });

  useEffect(() => {
    const sfx = sfxRef.current;
    if (!sfx) return;
    sfx.setEnabled(sfxEnabled);
    sfx.setVolume(sfxVolume);
  }, [sfxEnabled, sfxVolume]);

  useEffect(() => {
    if (shootTrigger !== prevTriggers.current.shootTrigger) {
      prevTriggers.current.shootTrigger = shootTrigger;
      actionsRef.current?.shoot();
    }
  }, [shootTrigger]);

  useEffect(() => {
    if (dashTrigger !== prevTriggers.current.dashTrigger) {
      prevTriggers.current.dashTrigger = dashTrigger;
      actionsRef.current?.dash();
    }
  }, [dashTrigger]);

  useEffect(() => {
    if (jumpTrigger !== prevTriggers.current.jumpTrigger) {
      prevTriggers.current.jumpTrigger = jumpTrigger;
      actionsRef.current?.jump();
    }
  }, [jumpTrigger]);

  useEffect(() => {
    if (collectStarTrigger !== prevTriggers.current.collectStarTrigger) {
      prevTriggers.current.collectStarTrigger = collectStarTrigger;
      actionsRef.current?.collectStar();
    }
  }, [collectStarTrigger]);

  useEffect(() => {
    if (resetQuestTrigger !== prevTriggers.current.resetQuestTrigger) {
      prevTriggers.current.resetQuestTrigger = resetQuestTrigger;
      actionsRef.current?.resetQuest();
    }
  }, [resetQuestTrigger]);

  useEffect(() => {
    if (refillMilkTrigger !== prevTriggers.current.refillMilkTrigger) {
      prevTriggers.current.refillMilkTrigger = refillMilkTrigger;
      actionsRef.current?.refillMilk();
    }
  }, [refillMilkTrigger]);

  useEffect(() => {
    if (grantGreenCandyTrigger !== prevTriggers.current.grantGreenCandyTrigger) {
      prevTriggers.current.grantGreenCandyTrigger = grantGreenCandyTrigger;
      actionsRef.current?.grantGreenCandy();
    }
  }, [grantGreenCandyTrigger]);

  useEffect(() => {
    if (teleportBossArenaTrigger !== prevTriggers.current.teleportBossArenaTrigger) {
      prevTriggers.current.teleportBossArenaTrigger = teleportBossArenaTrigger;
      actionsRef.current?.teleportBossArena();
    }
  }, [teleportBossArenaTrigger]);

  useEffect(() => {
    if (pointerLockTrigger !== prevTriggers.current.pointerLockTrigger) {
      prevTriggers.current.pointerLockTrigger = pointerLockTrigger;
      actionsRef.current?.togglePointerLock();
    }
  }, [pointerLockTrigger]);

  useEffect(() => {
    if (setBossHpRequest && setBossHpRequest.id !== prevTriggers.current.bossHpReqId) {
      prevTriggers.current.bossHpReqId = setBossHpRequest.id;
      actionsRef.current?.setBossHpPct(setBossHpRequest.hpPct);
    }
  }, [setBossHpRequest]);

  useEffect(() => {
    if (setPlayerHpRequest && setPlayerHpRequest.id !== prevTriggers.current.playerHpReqId) {
      prevTriggers.current.playerHpReqId = setPlayerHpRequest.id;
      actionsRef.current?.setPlayerHp(setPlayerHpRequest.hp);
    }
  }, [setPlayerHpRequest]);

  useEffect(() => {
    actionsRef.current?.setBossDifficulty(bossDifficulty);
  }, [bossDifficulty]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setWebglFailed(false);
    setContextLost(false);
    setWebglErrorDetail('');

    const sfx = sfxRef.current!;
    sfx.setEnabled(sfxEnabled);
    sfx.setVolume(sfxVolume);

    const isMobile =
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
    const resolvedQuality: 'smooth' | 'high' | 'ultra' =
      qualityMode === 'auto' ? (isMobile ? 'smooth' : 'high') : qualityMode;

    let rendererResult: ResilientRendererResult;
    try {
      rendererResult = createResilientWebGLRenderer({
        preferAntialias: resolvedQuality !== 'smooth',
        isMobile,
        label: 'FrostBlitzForestQuest',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize 3D WebGL context.';
      setWebglFailed(true);
      setWebglErrorDetail(msg);
      callbacksRef.current.onSceneError(msg);
      return;
    }

    const { renderer, isSoftwareGl, maxSafePixelRatio } = rendererResult;
    callbacksRef.current.onQualityResolved?.(resolvedQuality);

    const initW = container.clientWidth || window.innerWidth;
    const initH = Math.max(1, container.clientHeight || window.innerHeight);
    renderer.setPixelRatio(
      Math.min(maxSafePixelRatio, resolvedQuality === 'smooth' ? 1.15 : resolvedQuality === 'high' ? 1.5 : 2),
    );
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl && resolvedQuality !== 'smooth';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = _fogTrailColor.clone();
    scene.fog = new THREE.FogExp2(0x071327, 0.0115);

    const aspectInit = initW / initH;
    const camera = new THREE.PerspectiveCamera(aspectInit < 0.85 ? 64 : 58, aspectInit, 0.12, 240);

    // Studio PBR environment lighting
    const pmremGen = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGen.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGen.dispose();

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 1.1);
    scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    moonLight.position.set(22, 34, 24);
    if (!isSoftwareGl && resolvedQuality !== 'smooth') {
      moonLight.castShadow = true;
      moonLight.shadow.mapSize.set(1024, 1024);
      moonLight.shadow.camera.near = 2;
      moonLight.shadow.camera.far = 110;
      moonLight.shadow.camera.left = -42;
      moonLight.shadow.camera.right = 42;
      moonLight.shadow.camera.top = 42;
      moonLight.shadow.camera.bottom = -42;
      moonLight.shadow.bias = -0.0005;
    }
    scene.add(moonLight);

    const world = buildForestWorld(scene, resolvedQuality);
    world.setBossDifficulty(bossDifficultyRef.current);

    // =========================================================================
    // MILK SHOT PROJECTILES, SPLASH PARTICLES & GROUND DECALS POOL
    // =========================================================================
    const trackGeos: THREE.BufferGeometry[] = [];
    const trackMats: THREE.Material[] = [];
    const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      trackGeos.push(g);
      return g;
    };
    const tMat = <T extends THREE.Material>(m: T): T => {
      trackMats.push(m);
      return m;
    };

    const milkMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.95,
        roughness: 0.14,
      }),
    );
    const chargedMilkMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfde047,
        emissiveIntensity: 1.2,
        roughness: 0.12,
      }),
    );
    const dashFrostMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }),
    );
    const healSparkMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      }),
    );

    const milkOrbGeo = tGeo(new THREE.SphereGeometry(0.24, 10, 8));
    const chargedOrbGeo = tGeo(new THREE.SphereGeometry(0.38, 12, 10));
    const milkShots: MilkShot[] = [];
    for (let i = 0; i < 14; i++) {
      const mg = new THREE.Group();
      const core = new THREE.Mesh(milkOrbGeo, milkMat);
      const big = new THREE.Mesh(chargedOrbGeo, chargedMilkMat);
      big.visible = false;
      mg.add(core, big);
      mg.visible = false;
      scene.add(mg);
      milkShots.push({
        active: false,
        isCharged: false,
        ricocheted: false,
        damage: 14,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        mesh: mg,
      });
    }

    const splashGeo = tGeo(new THREE.SphereGeometry(0.15, 6, 6));
    const splashParticles: SplashParticle[] = [];
    for (let i = 0; i < 64; i++) {
      const pm = new THREE.Mesh(splashGeo, milkMat);
      pm.visible = false;
      scene.add(pm);
      splashParticles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.55,
        mesh: pm,
      });
    }

    const healParticles: SplashParticle[] = [];
    for (let i = 0; i < 24; i++) {
      const hm = new THREE.Mesh(splashGeo, healSparkMat);
      hm.visible = false;
      scene.add(hm);
      healParticles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.65,
        mesh: hm,
      });
    }

    const decalGeo = tGeo(new THREE.CircleGeometry(0.55, 12));
    decalGeo.rotateX(-Math.PI / 2);
    const decalMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xf8fafc,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    );
    const milkDecals: MilkDecal[] = [];

    function spawnHealBurst(x: number, y: number, z: number, useFrost = false) {
      let spawned = 0;
      for (let i = 0; i < healParticles.length && spawned < 12; i++) {
        const hp = healParticles[i];
        if (hp.active) continue;
        hp.active = true;
        hp.mesh.material = useFrost ? dashFrostMat : healSparkMat;
        hp.pos.set(x, y, z);
        const angle = (spawned / 12) * Math.PI * 2;
        const speed = 2.0 + Math.random() * 2.5;
        hp.vel.set(Math.cos(angle) * speed, 2.2 + Math.random() * 2.4, Math.sin(angle) * speed);
        hp.maxLife = 0.52 + Math.random() * 0.2;
        hp.life = hp.maxLife;
        hp.mesh.position.copy(hp.pos);
        hp.mesh.scale.setScalar(1.0);
        hp.mesh.visible = true;
        spawned++;
      }
    }

    function spawnSplashBurst(origin: THREE.Vector3, count = 12, addGroundDecal = true) {
      let spawned = 0;
      for (let i = 0; i < splashParticles.length && spawned < count; i++) {
        const sp = splashParticles[i];
        if (sp.active) continue;
        sp.active = true;
        sp.pos.copy(origin);
        const angle = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 2.6 + Math.random() * 4.4;
        sp.vel.set(Math.cos(angle) * speed, 2.2 + Math.random() * 3.8, Math.sin(angle) * speed);
        sp.maxLife = 0.42 + Math.random() * 0.3;
        sp.life = sp.maxLife;
        sp.mesh.position.copy(sp.pos);
        sp.mesh.scale.setScalar(0.85 + Math.random() * 0.65);
        sp.mesh.visible = true;
        spawned++;
      }

      if (addGroundDecal) {
        const gy = world.groundHeightAt(origin.x, origin.z);
        if (Math.abs(origin.y - gy) < 2.1) {
          if (milkDecals.length >= 20) {
            const oldest = milkDecals.shift();
            if (oldest) scene.remove(oldest.mesh);
          }
          const decal = new THREE.Mesh(decalGeo, decalMat);
          decal.position.set(origin.x, gy + 0.05, origin.z);
          decal.scale.setScalar(0.75 + Math.random() * 0.65);
          scene.add(decal);
          milkDecals.push({ mesh: decal, age: 0 });
        }
      }
    }

    // =========================================================================
    // PLAYER & THIRD-PERSON ACTION GAMEPLAY STATE
    // =========================================================================
    const STARTING_MILK_BOTTLES = 20;
    const MAX_MILK_CAPACITY = 20;
    const playerPos = new THREE.Vector3(0, world.groundHeightAt(0, 24), 24);
    let camYaw = 0; // Camera facing North (-Z)
    let heroYaw = 0;
    let verticalVel = 0;
    let isGrounded = true;

    const DASH_DURATION = 0.23;
    const DASH_COOLDOWN = 1.6;
    let dashTimer = 0;
    let dashCooldownTimer = 0;
    let dashInvulnTimer = 0;
    let dashDirX = 0;
    let dashDirZ = -1;

    let milkBottles = STARTING_MILK_BOTTLES;
    let shotsFired = 0;
    let cratesCollected = 0;
    let greenCandiesCollected = 0;
    let enemiesDefeated = 0;
    let playerHp = 100;
    const MAX_PLAYER_HP = 100;
    let playerIFrames = 0;
    let playerDefeated = false;
    let damageFlashKey = 0;
    let healFlashKey = 0;
    let questElapsedSec = 0;
    let victoryTriggered = false;

    let blasterRecoil = 0;
    let fireCooldown = 0;
    let comboStreak = 0;
    let comboTimer = 0;
    let bestCombo = 0;
    let score = 0;
    let chargeTimeSec = 0;
    let wasChargeInputHeld = false;
    let keyFHeld = false;
    let cameraShakeTrauma = 0;
    const discoveredIds = new Set<string>(['spawn']);

    const addCameraShake = (amount: number) => {
      cameraShakeTrauma = Math.min(0.45, cameraShakeTrauma + amount);
    };

    const registerComboHit = (pointsBase: number) => {
      comboStreak += 1;
      comboTimer = 6.2;
      if (comboStreak > bestCombo) bestCombo = comboStreak;
      score += pointsBase * Math.min(5, comboStreak);
      if (comboStreak >= 2) sfx.playComboTick(comboStreak);
    };

    const applyPlayerDamage = (
      amount: number,
      kx: number,
      kz: number,
      source: 'boss' | 'enemy' | 'trap',
    ) => {
      if (playerIFrames > 0 || dashInvulnTimer > 0 || playerDefeated || victoryTriggered) return;
      playerIFrames = 0.85;
      playerHp = Math.max(0, playerHp - amount);
      damageFlashKey += 1;
      comboStreak = 0;
      comboTimer = 0;
      playerPos.x += kx * 1.15;
      playerPos.z += kz * 1.15;
      addCameraShake(0.18);
      if (source === 'trap') sfx.playHazardSnap();
      else sfx.playPlayerHit();

      if (playerHp <= 0) {
        playerDefeated = true;
        sfx.playPlayerDefeat();
        callbacksRef.current.onEventToast?.('Out of Energy! Tap Play Again for an instant rematch!');
      } else if (playerHp <= 35) {
        sfx.playLowHpHeartbeat();
        callbacksRef.current.onEventToast?.('Low HP! Grab a glowing Green Candy (+10 HP)!');
      }
    };

    const triggerVictoryNow = () => {
      if (victoryTriggered) return;
      victoryTriggered = true;
      sfx.playStarCollectVictory();
      spawnHealBurst(playerPos.x, playerPos.y + 1.4, playerPos.z, false);
      const diff = world.getBossDifficulty();
      const baseCoins = diff === 'hardcore' ? 28 : diff === 'standard' ? 15 : 20;
      const comboBonus = Math.min(15, bestCombo * 2);
      callbacksRef.current.onVictory({
        completionTimeSec: Math.max(1, Math.round(questElapsedSec)),
        milkRemaining: milkBottles,
        shotsFired,
        cratesCollected,
        greenCandiesCollected,
        enemiesDefeated,
        bestCombo,
        score,
        landmarksDiscovered: discoveredIds.size,
        totalLandmarks: world.landmarks.length,
        coinsAwarded: baseCoins + comboBonus,
        newHeroBadge: true,
        bestTimeSec: null,
        bossDifficulty: diff,
      });
    };

    // Place initial camera smoothly behind player
    camera.position.set(playerPos.x, playerPos.y + 5.0, playerPos.z + 7.2);
    camera.lookAt(playerPos.x, playerPos.y + 1.5, playerPos.z - 4);

    // =========================================================================
    // ACTIONS: FIRE MILK, DASH, JUMP, CLAIM STAR, ADMIN HELPERS
    // =========================================================================
    const fireMilkShot = (isCharged = false) => {
      if (pausedRef.current || victoryTriggered || playerDefeated) return;
      if (fireCooldown > 0) return;

      if (!unlimitedMilkRef.current && milkBottles <= 0) {
        sfx.playEmptyMilkClick();
        callbacksRef.current.onEventToast?.('Out of Milk! Grab a glowing Crate or Refill!');
        return;
      }

      const slot = milkShots.find((s) => !s.active);
      if (!slot) return;

      if (!unlimitedMilkRef.current) {
        milkBottles = Math.max(0, milkBottles - 1);
      }
      shotsFired += 1;
      fireCooldown = isCharged ? 0.34 : 0.18;
      blasterRecoil = isCharged ? 1.4 : 0.95;
      if (isCharged) addCameraShake(0.08);

      sfx.unlock();
      if (isCharged) sfx.playChargedMilkShoot();
      else sfx.playMilkBlasterShoot();

      // Default forward aim along camera look direction
      const fwdX = -Math.sin(camYaw);
      const fwdZ = -Math.cos(camYaw);
      _shootDir.set(fwdX, 0.04, fwdZ).normalize();

      // Soft aim-assist cone (snaps onto Boss / Active Enemy / Crystal within 22° cone!)
      let bestDot = 0.88;
      const shootOriginY = playerPos.y + 1.25;

      if (world.getBossPhase() !== 'defeated') {
        world.bossHitTargetWorldPos(_bossTarget);
        const bx = _bossTarget.x - playerPos.x;
        const bz = _bossTarget.z - playerPos.z;
        const bLen = Math.hypot(bx, bz);
        if (bLen > 0.5 && bLen < 42) {
          const dot = (bx / bLen) * fwdX + (bz / bLen) * fwdZ;
          if (dot > bestDot) {
            bestDot = dot;
            heroYaw = Math.atan2(-bx, -bz);
            _shootDir.set(bx, _bossTarget.y - shootOriginY, bz).normalize();
          }
        }
      }

      for (let eIdx = 0; eIdx < world.enemies.length; eIdx++) {
        const en = world.enemies[eIdx];
        if (!en.active || en.defeated) continue;
        world.enemyHitTargetWorldPos(eIdx, _assistCandidate);
        const ex = _assistCandidate.x - playerPos.x;
        const ez = _assistCandidate.z - playerPos.z;
        const eLen = Math.hypot(ex, ez);
        if (eLen > 0.4 && eLen < 34) {
          const dot = (ex / eLen) * fwdX + (ez / eLen) * fwdZ;
          if (dot > bestDot) {
            bestDot = dot;
            heroYaw = Math.atan2(-ex, -ez);
            _shootDir.set(ex, _assistCandidate.y - shootOriginY, ez).normalize();
          }
        }
      }

      world.setHeroTransform(playerPos.x, playerPos.y, playerPos.z, heroYaw, blasterRecoil);
      world.hero.group.updateMatrixWorld(true);
      world.getMuzzleWorldPos(_muzzleWorld);

      slot.active = true;
      slot.isCharged = isCharged;
      slot.ricocheted = false;
      slot.damage = isCharged ? 34 : 15;
      slot.life = isCharged ? 1.45 : 1.15;
      slot.pos.copy(_muzzleWorld);
      slot.vel.copy(_shootDir).multiplyScalar(isCharged ? 48 : 42);
      slot.mesh.position.copy(slot.pos);
      (slot.mesh.children[0] as THREE.Mesh).visible = !isCharged;
      (slot.mesh.children[1] as THREE.Mesh).visible = isCharged;
      slot.mesh.visible = true;
    };

    const triggerDash = () => {
      if (pausedRef.current || victoryTriggered || playerDefeated) return;
      if (dashCooldownTimer > 0 || dashTimer > 0) return;

      const input = walkInputRef.current;
      const moveX = (keysDown.has('KeyD') ? 1 : 0) - (keysDown.has('KeyA') ? 1 : 0) + input.moveX;
      const moveY = (keysDown.has('KeyW') || keysDown.has('ArrowUp') ? 1 : 0) - (keysDown.has('KeyS') || keysDown.has('ArrowDown') ? 1 : 0) + input.moveY;

      _camForward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      _camRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw));

      if (Math.hypot(moveX, moveY) > 0.12) {
        _moveVec.set(0, 0, 0).addScaledVector(_camRight, moveX).addScaledVector(_camForward, moveY).normalize();
        dashDirX = _moveVec.x;
        dashDirZ = _moveVec.z;
        heroYaw = Math.atan2(-dashDirX, -dashDirZ);
      } else {
        dashDirX = -Math.sin(heroYaw);
        dashDirZ = -Math.cos(heroYaw);
      }

      dashTimer = DASH_DURATION;
      dashCooldownTimer = DASH_COOLDOWN;
      dashInvulnTimer = 0.34;
      sfx.unlock();
      sfx.playDashWhoosh();
      spawnHealBurst(playerPos.x, playerPos.y + 0.55, playerPos.z, true);
    };

    const triggerJump = () => {
      if (pausedRef.current || victoryTriggered || playerDefeated) return;
      if (isGrounded) {
        verticalVel = 7.4;
        isGrounded = false;
      }
    };

    const tryCollectStar = () => {
      if (victoryTriggered || playerDefeated) return;
      if (!world.isStarDescended()) return;
      world.starWorldPos(_starPos);
      if (Math.hypot(playerPos.x - _starPos.x, playerPos.z - _starPos.z) < 5.2 && world.collectStar()) {
        triggerVictoryNow();
      }
    };

    const resetQuest = () => {
      world.resetWorld();
      playerPos.set(0, world.groundHeightAt(0, 24), 24);
      camYaw = 0;
      heroYaw = 0;
      verticalVel = 0;
      isGrounded = true;
      dashTimer = 0;
      dashCooldownTimer = 0;
      dashInvulnTimer = 0;
      milkBottles = STARTING_MILK_BOTTLES;
      shotsFired = 0;
      cratesCollected = 0;
      greenCandiesCollected = 0;
      enemiesDefeated = 0;
      playerHp = MAX_PLAYER_HP;
      playerIFrames = 0;
      playerDefeated = false;
      damageFlashKey = 0;
      healFlashKey = 0;
      questElapsedSec = 0;
      victoryTriggered = false;
      comboStreak = 0;
      comboTimer = 0;
      bestCombo = 0;
      score = 0;
      chargeTimeSec = 0;
      discoveredIds.clear();
      discoveredIds.add('spawn');
      milkShots.forEach((s) => {
        s.active = false;
        s.mesh.visible = false;
      });
      milkDecals.forEach((d) => scene.remove(d.mesh));
      milkDecals.length = 0;
      callbacksRef.current.onEventToast?.('FrostBlitz: Star Rush Ready! Blast the Giant Gingerbread Boy!');
    };

    actionsRef.current = {
      shoot: () => fireMilkShot(false),
      dash: triggerDash,
      jump: triggerJump,
      collectStar: tryCollectStar,
      resetQuest,
      refillMilk: () => {
        milkBottles = Math.min(MAX_MILK_CAPACITY, milkBottles + 10);
        sfx.playMilkCratePickup();
      },
      grantGreenCandy: () => {
        playerHp = Math.min(MAX_PLAYER_HP, playerHp + 10);
        healFlashKey += 1;
        greenCandiesCollected += 1;
        sfx.playGreenCandyHeal();
      },
      setPlayerHp: (hp: number) => {
        playerHp = THREE.MathUtils.clamp(Math.round(hp), 0, MAX_PLAYER_HP);
        if (playerHp <= 0) {
          playerDefeated = true;
          sfx.playPlayerDefeat();
        } else {
          playerDefeated = false;
        }
      },
      setBossDifficulty: (diff: ForestBossDifficulty) => world.setBossDifficulty(diff),
      teleportBossArena: () => {
        playerPos.set(0, world.groundHeightAt(0, -4), -4);
        camYaw = 0;
        heroYaw = 0;
        verticalVel = 0;
        isGrounded = true;
        callbacksRef.current.onEventToast?.('Warped straight to Gingerbread Boss Ring!');
      },
      setBossHpPct: (pct: number) => {
        world.setBossHpPct(pct);
        if (pct <= 0) sfx.playBossDefeatVictory();
      },
      togglePointerLock: () => {
        if (document.pointerLockElement === canvas) document.exitPointerLock?.();
        else canvas.requestPointerLock?.();
      },
    };

    // =========================================================================
    // INPUT LISTENERS (Keyboard, Mouse/Touch Camera Drag, Quick Tap Shoot)
    // =========================================================================
    const keysDown = new Set<string>();
    let draggingLook = false;
    let dragPointerId: number | null = null;
    let dragStartX = 0;
    let lastLookX = 0;
    let dragMoved = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysDown.add(e.code);
      if (e.code === 'KeyF') keyFHeld = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerDash();
      if (e.code === 'Space') {
        // Space jumps while running or shoots if stationary? Let's make Space Jump and F/Click Shoot, OR Space shoot & Jump? Let's keep Space = Jump AND E/F/Click = Shoot, wait—what did players use? Let's bind Shift = Dash, Space = Jump, F / Click = Fire Milk!
        triggerJump();
      }
      if (e.code === 'KeyE') {
        tryCollectStar();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
      if (e.code === 'KeyF') keyFHeld = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      sfx.unlock();
      if (e.button === 2) {
        triggerDash();
        return;
      }
      draggingLook = true;
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      lastLookX = e.clientX;
      dragMoved = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === canvas) {
        camYaw -= e.movementX * 0.0032;
        return;
      }
      if (!draggingLook || dragPointerId !== e.pointerId) return;
      const dx = e.clientX - lastLookX;
      lastLookX = e.clientX;
      if (Math.abs(e.clientX - dragStartX) > 7) dragMoved = true;
      camYaw -= dx * 0.0055;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragPointerId === e.pointerId) {
        if (!dragMoved && e.button === 0 && !pausedRef.current && !playerDefeated && !victoryTriggered) {
          fireMilkShot(false);
        }
        draggingLook = false;
        dragPointerId = null;
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onPointerLockChange = () => {
      callbacksRef.current.onPointerLockChange?.(document.pointerLockElement === canvas);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    // WebGL Context Lost / Restored
    const onWebglLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onWebglRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onWebglLost);
    canvas.addEventListener('webglcontextrestored', onWebglRestored);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      const asp = w / h;
      camera.aspect = asp;
      camera.fov = asp < 0.85 ? 64 : 58;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // Safe non-fatal pre-warm skip
      }
    }
    callbacksRef.current.onSceneReady();

    // =========================================================================
    // MAIN 60 FPS GAME LOOP (Software-WebGL Paced with afterDraw)
    // =========================================================================
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsedTotal = 0;
    let telemetryTimer = 0;
    let fpsCounterFrames = 0;
    let fpsCounterTime = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      fpsCounterFrames += 1;
      fpsCounterTime += rawDt;
      if (fpsCounterTime >= 0.8) {
        const sampleFps = Math.max(1, Math.round(fpsCounterFrames / fpsCounterTime));
        callbacksRef.current.onFpsSample?.(sampleFps);
        fpsCounterFrames = 0;
        fpsCounterTime = 0;
      }

      if (!pausedRef.current) {
        elapsedTotal += dt;
        if (!victoryTriggered && !playerDefeated) questElapsedSec += dt;

        if (fireCooldown > 0) fireCooldown = Math.max(0, fireCooldown - dt);
        if (blasterRecoil > 0) blasterRecoil = Math.max(0, blasterRecoil - dt * 5.2);
        if (playerIFrames > 0) playerIFrames = Math.max(0, playerIFrames - dt);
        if (dashCooldownTimer > 0) dashCooldownTimer = Math.max(0, dashCooldownTimer - dt);
        if (dashInvulnTimer > 0) dashInvulnTimer = Math.max(0, dashInvulnTimer - dt);
        if (cameraShakeTrauma > 0) cameraShakeTrauma = Math.max(0, cameraShakeTrauma - dt * 1.4);

        if (comboTimer > 0) {
          comboTimer -= dt;
          if (comboTimer <= 0) comboStreak = 0;
        }

        // Camera orbit via Q/E or Left/Right arrow keys
        if (keysDown.has('KeyQ') || keysDown.has('ArrowLeft')) camYaw += dt * 2.15;
        if (keysDown.has('KeyE') || keysDown.has('ArrowRight')) camYaw -= dt * 2.15;

        // Hold-to-charge Milk Blaster
        const chargeHeld = !playerDefeated && !victoryTriggered && (chargeHoldRef.current || keyFHeld);
        if (chargeHeld) {
          chargeTimeSec = Math.min(0.75, chargeTimeSec + dt);
        } else if (wasChargeInputHeld) {
          if (chargeTimeSec >= 0.45) fireMilkShot(true);
          else if (chargeTimeSec > 0.01) fireMilkShot(false);
          chargeTimeSec = 0;
        }
        wasChargeInputHeld = chargeHeld;

        // Player Movement + Dash
        let moveMag = 0;
        if (!playerDefeated && !victoryTriggered) {
          if (dashTimer > 0) {
            dashTimer -= dt;
            playerPos.x += dashDirX * 19.0 * dt;
            playerPos.z += dashDirZ * 19.0 * dt;
            moveMag = 1.0;
          } else {
            const input = walkInputRef.current;
            const moveX =
              (keysDown.has('KeyD') ? 1 : 0) - (keysDown.has('KeyA') ? 1 : 0) + input.moveX;
            const moveY =
              (keysDown.has('KeyW') || keysDown.has('ArrowUp') ? 1 : 0) -
              (keysDown.has('KeyS') || keysDown.has('ArrowDown') ? 1 : 0) +
              input.moveY;
            const inputLen = Math.hypot(moveX, moveY);
            if (inputLen > 0.06) {
              const clamped = Math.min(1, inputLen);
              _camForward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
              _camRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
              _moveVec
                .set(0, 0, 0)
                .addScaledVector(_camRight, moveX)
                .addScaledVector(_camForward, moveY)
                .normalize();
              const runSpeed = 9.2 * clamped;
              playerPos.x += _moveVec.x * runSpeed * dt;
              playerPos.z += _moveVec.z * runSpeed * dt;
              moveMag = clamped;
              const targetHeroYaw = Math.atan2(-_moveVec.x, -_moveVec.z);
              let diff = targetHeroYaw - heroYaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              heroYaw += diff * Math.min(1, dt * 12);
            }
          }
        }

        // Smooth collider sliding (props & pillars)
        for (let c = 0; c < world.colliders.length; c++) {
          const col = world.colliders[c];
          const dx = playerPos.x - col.x;
          const dz = playerPos.z - col.z;
          const dist = Math.hypot(dx, dz);
          const minR = col.radius + 0.55;
          if (dist < minR && dist > 0.001) {
            playerPos.x = col.x + (dx / dist) * minR;
            playerPos.z = col.z + (dz / dist) * minR;
          }
        }

        // Natural outer perimeter boundary clamp (smooth circular slide)
        const radDist = Math.hypot(playerPos.x, playerPos.z + 4);
        if (radDist > world.arenaRadius) {
          const scale = world.arenaRadius / radDist;
          playerPos.x *= scale;
          playerPos.z = -4 + (playerPos.z + 4) * scale;
        }

        // Vertical jump & terrain grounding
        const floorY = world.groundHeightAt(playerPos.x, playerPos.z);
        if (!isGrounded || verticalVel > 0) {
          verticalVel -= 20.5 * dt;
          playerPos.y += verticalVel * dt;
          if (playerPos.y <= floorY) {
            playerPos.y = floorY;
            verticalVel = 0;
            isGrounded = true;
          }
        } else {
          playerPos.y = floorY;
        }

        world.setHeroTransform(playerPos.x, playerPos.y, playerPos.z, heroYaw, blasterRecoil);

        // Landmark Discovery
        for (let i = 0; i < world.landmarks.length; i++) {
          const lm = world.landmarks[i];
          if (discoveredIds.has(lm.id)) continue;
          if (Math.hypot(playerPos.x - lm.x, playerPos.z - lm.z) <= lm.radius) {
            discoveredIds.add(lm.id);
            score += 50;
            sfx.playLandmarkDiscover();
            callbacksRef.current.onEventToast?.(`Discovered ${lm.label}! (${discoveredIds.size}/${world.landmarks.length})`);
          }
        }

        // Milk Crate Pickups (+8 Bottles, auto-respawns in 10s)
        for (let i = 0; i < world.crates.length; i++) {
          const cr = world.crates[i];
          if (cr.collected) continue;
          if (Math.hypot(playerPos.x - cr.x, playerPos.z - cr.z) < 2.15) {
            cr.collected = true;
            cr.respawnTimer = 10.0;
            cr.group.visible = false;
            cratesCollected += 1;
            milkBottles = Math.min(MAX_MILK_CAPACITY, milkBottles + cr.amount);
            score += 80;
            spawnSplashBurst(new THREE.Vector3(cr.x, cr.y + 0.8, cr.z), 10, false);
            sfx.playMilkCratePickup();
            callbacksRef.current.onEventToast?.(`+${cr.amount} Milk Bottles! (Crate respawns in 10s)`);
          }
        }

        // Green Candy Magnet Pull + Heal (+10 HP)
        for (let i = 0; i < world.greenCandies.length; i++) {
          const gc = world.greenCandies[i];
          if (gc.collected) continue;
          const dx = playerPos.x - gc.x;
          const dz = playerPos.z - gc.z;
          const dCandy = Math.hypot(dx, dz);
          if (dCandy < 4.2 && playerHp < MAX_PLAYER_HP) {
            const pull = Math.min(1, (14 * dt) / Math.max(0.25, dCandy));
            gc.x += dx * pull;
            gc.z += dz * pull;
            gc.y = world.groundHeightAt(gc.x, gc.z);
            gc.group.position.set(gc.x, gc.y, gc.z);
          }
          if (dCandy < 1.55) {
            gc.collected = true;
            gc.group.visible = false;
            greenCandiesCollected += 1;
            const prevHp = playerHp;
            playerHp = Math.min(MAX_PLAYER_HP, playerHp + 10);
            healFlashKey += 1;
            score += 90;
            spawnHealBurst(gc.x, gc.y + 0.9, gc.z, false);
            sfx.playGreenCandyHeal();
            const gained = playerHp - prevHp;
            callbacksRef.current.onEventToast?.(
              gained > 0 ? `Green Candy! +${gained} HP (${playerHp}/${MAX_PLAYER_HP})` : 'Green Candy! Full HP (+90 pts)',
            );
          }
        }

        // Update Milk Projectiles & Hits
        for (let i = 0; i < milkShots.length; i++) {
          const s = milkShots[i];
          if (!s.active) continue;
          s.life -= dt;
          s.vel.y -= 4.2 * dt;
          s.pos.addScaledVector(s.vel, dt);
          s.mesh.position.copy(s.pos);

          let hitSomething = false;

          // Ice-Crystal Ricochet Spires
          if (!s.ricocheted) {
            for (let k = 0; k < world.crystalClusters.length; k++) {
              const cl = world.crystalClusters[k];
              if (Math.hypot(s.pos.x - cl.x, s.pos.y - cl.y, s.pos.z - cl.z) < cl.radius) {
                s.ricocheted = true;
                s.life = Math.max(s.life, 1.35);
                s.damage = Math.round(s.damage * 1.4);
                cl.flashTimer = 0.45;
                registerComboHit(120);
                sfx.playCrystalRicochet();
                spawnSplashBurst(s.pos, 10, false);

                if (world.getBossPhase() !== 'defeated') {
                  world.bossHitTargetWorldPos(_bossTarget);
                  _ricochetCandidate.copy(_bossTarget).sub(s.pos).normalize();
                  s.vel.copy(_ricochetCandidate).multiplyScalar(42);
                  callbacksRef.current.onEventToast?.('Crystal Milk Ricochet! Direct Hit on Boss!');
                } else {
                  s.vel.set(-s.vel.x, Math.abs(s.vel.y) + 4, -s.vel.z);
                }
                break;
              }
            }
          }

          // Active Enemy Hits
          if (!hitSomething) {
            for (let eIdx = 0; eIdx < world.enemies.length; eIdx++) {
              const en = world.enemies[eIdx];
              if (!en.active || en.defeated) continue;
              world.enemyHitTargetWorldPos(eIdx, _bossTarget);
              if (Math.hypot(s.pos.x - _bossTarget.x, s.pos.z - _bossTarget.z) < en.hitRadius + 0.3 && Math.abs(s.pos.y - _bossTarget.y) < 1.65) {
                hitSomething = true;
                const vLen = Math.hypot(s.vel.x, s.vel.z) || 1;
                const er = world.damageEnemy(eIdx, s.damage, s.vel.x / vLen, s.vel.z / vLen);
                if (er.damaged) {
                  registerComboHit(90);
                  spawnSplashBurst(s.pos, s.isCharged ? 20 : 12, true);
                  if (er.killedNow) {
                    enemiesDefeated += 1;
                    score += 220;
                    sfx.playEnemyDefeat();
                    callbacksRef.current.onEventToast?.(`${er.enemyName} defeated! Dropped +10 HP Green Candy!`);
                  } else {
                    sfx.playEnemyHit();
                  }
                }
                break;
              }
            }
          }

          // Giant Gingerbread Boy Boss Hit
          if (!hitSomething && world.getBossPhase() !== 'defeated') {
            world.bossHitTargetWorldPos(_bossTarget);
            if (Math.hypot(s.pos.x - _bossTarget.x, s.pos.z - _bossTarget.z) < world.getBossRadius() && Math.abs(s.pos.y - _bossTarget.y) < 2.8) {
              hitSomething = true;
              const res = world.damageBoss(s.damage, s.pos);
              if (res.damaged) {
                registerComboHit(s.isCharged ? 150 : 100);
                sfx.playMilkSplashHit(true);
                spawnSplashBurst(s.pos, s.isCharged ? 24 : 16, true);
                if (res.staggeredNow) {
                  score += 350;
                  sfx.playBossStagger();
                  addCameraShake(0.1);
                  callbacksRef.current.onEventToast?.('Boss Milk-Soaked & Staggered! +35% Milk Damage!');
                }
                if (res.defeatedNow) {
                  score += 1000;
                  callbacksRef.current.onDuckSong?.(2800);
                  sfx.playBossDefeatVictory();
                  addCameraShake(0.18);
                  callbacksRef.current.onEventToast?.('ලොකු ඉඟුරුපාන් මල්ලි Defeated! Claim the Christmas Star!');
                } else if (res.enteredPhase3Now) {
                  sfx.playBossPhaseThree();
                  addCameraShake(0.12);
                  callbacksRef.current.onEventToast?.('Phase 3 Frost Fury! Watch the Candy Barrage!');
                } else if (res.enteredPhase2Now) {
                  sfx.playBossPhaseTwo();
                  addCameraShake(0.1);
                  callbacksRef.current.onEventToast?.('Phase 2 Enraged! Dash to dodge Sugar Rush Charges!');
                }
              }
            }
          }

          const gy = world.groundHeightAt(s.pos.x, s.pos.z);
          if (hitSomething || s.life <= 0 || s.pos.y <= gy + 0.08) {
            if (!hitSomething && s.pos.y <= gy + 0.08) {
              spawnSplashBurst(s.pos, s.isCharged ? 12 : 7, true);
            }
            s.active = false;
            s.mesh.visible = false;
          }
        }

        // Update Splash & Heal Particles
        for (let i = 0; i < splashParticles.length; i++) {
          const sp = splashParticles[i];
          if (!sp.active) continue;
          sp.life -= dt;
          sp.vel.y -= 11.5 * dt;
          sp.pos.addScaledVector(sp.vel, dt);
          sp.mesh.position.copy(sp.pos);
          const sc = Math.max(0.05, sp.life / sp.maxLife);
          sp.mesh.scale.setScalar(sc);
          if (sp.life <= 0) {
            sp.active = false;
            sp.mesh.visible = false;
          }
        }
        for (let i = 0; i < healParticles.length; i++) {
          const hp = healParticles[i];
          if (!hp.active) continue;
          hp.life -= dt;
          hp.vel.y -= 5.2 * dt;
          hp.pos.addScaledVector(hp.vel, dt);
          hp.mesh.position.copy(hp.pos);
          const sc = Math.max(0.05, hp.life / hp.maxLife);
          hp.mesh.scale.setScalar(sc);
          if (hp.life <= 0) {
            hp.active = false;
            hp.mesh.visible = false;
          }
        }

        // Update 3D World Actors & Boss
        world.update(
          dt,
          elapsedTotal,
          playerPos,
          heroYaw,
          moveMag,
          milkBottles,
          dashCooldownTimer <= 0,
          dashTimer > 0,
          {
            onBossThrow: () => sfx.playBossThrow(),
            onBossShockwave: () => {
              sfx.playBossShockwave();
              addCameraShake(0.14);
            },
            onBossTelegraph: (isShockwave) => sfx.playBossTelegraph(isShockwave),
            onPlayerDamaged: applyPlayerDamage,
          },
        );

        // Star Auto-Claim Pickup once descended
        world.starWorldPos(_starPos);
        const distStar = Math.hypot(playerPos.x - _starPos.x, playerPos.z - _starPos.z);
        if (world.isStarDescended() && !world.isStarCollected() && distStar < 2.9 && !playerDefeated) {
          if (world.collectStar()) triggerVictoryNow();
        }

        // Atmospheric Mood Interpolation
        const targetFog = world.isStarCollected()
          ? _fogVictoryColor
          : world.isBossEngaged()
            ? _fogBossColor
            : _fogTrailColor;
        (scene.fog as THREE.FogExp2).color.lerp(targetFog, Math.min(1, dt * 1.5));
        (scene.background as THREE.Color).lerp(targetFog, Math.min(1, dt * 1.5));

        // Angled Third-Person Action Camera (adapts smoothly to portrait vs landscape!)
        const isPortrait = camera.aspect < 0.85;
        const camBack = (isPortrait ? 8.8 : 7.0) + (dashTimer > 0 ? 0.65 : 0);
        const camHeight = isPortrait ? 5.6 : 4.7;
        const baseFov = isPortrait ? 64 : 58;
        const targetFov = baseFov + (dashTimer > 0 ? 4.5 : 0);
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 10));
          camera.updateProjectionMatrix();
        }

        const shakeMag = cameraShakeTrauma * cameraShakeTrauma * 0.38;
        const sx = (Math.random() - 0.5) * shakeMag;
        const sy = (Math.random() - 0.5) * shakeMag;

        _desiredCamPos.set(
          playerPos.x + Math.sin(camYaw) * camBack + sx,
          playerPos.y + camHeight + sy,
          playerPos.z + Math.cos(camYaw) * camBack,
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 10, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 10, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 10, dt);

        _desiredLookAt.set(
          playerPos.x - Math.sin(camYaw) * 3.6,
          playerPos.y + 1.45,
          playerPos.z - Math.cos(camYaw) * 3.6,
        );
        camera.lookAt(_desiredLookAt);

        // 14 Hz React Telemetry Push
        telemetryTimer += dt;
        if (telemetryTimer >= 0.072) {
          telemetryTimer = 0;

          let nearestLm = world.landmarks[0]?.label ?? 'FrostBlitz Trailhead';
          let nearestDist = 9999;
          for (let i = 0; i < world.landmarks.length; i++) {
            const lm = world.landmarks[i];
            const d = Math.hypot(playerPos.x - lm.x, playerPos.z - lm.z);
            if (d < nearestDist) {
              nearestDist = d;
              nearestLm = lm.label;
            }
          }

          const headingDeg = ((THREE.MathUtils.radToDeg(-camYaw) % 360) + 360) % 360;
          const computeDelta = (tx: number, tz: number) => {
            const dx = tx - playerPos.x;
            const dz = tz - playerPos.z;
            const targetYaw = Math.atan2(-dx, -dz);
            let delta = targetYaw - camYaw;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            return Math.round(THREE.MathUtils.radToDeg(-delta));
          };

          const compassMarkers: ForestCompassMarker[] = [
            {
              id: 'star',
              label: world.isStarDescended() ? 'Claim Star' : 'Boss & Star',
              kind: 'star',
              x: _starPos.x,
              z: _starPos.z,
              distanceM: Math.round(distStar),
              signedDeltaDeg: computeDelta(_starPos.x, _starPos.z),
              color: '#fde047',
              active: !world.isStarCollected(),
            },
          ];

          // Nearest Green Candy
          let nearCandy = null as (typeof world.greenCandies)[number] | null;
          let nearCandyDist = 9999;
          world.greenCandies.forEach((gc) => {
            if (gc.collected) return;
            const d = Math.hypot(playerPos.x - gc.x, playerPos.z - gc.z);
            if (d < nearCandyDist) {
              nearCandyDist = d;
              nearCandy = gc;
            }
          });
          if (nearCandy) {
            compassMarkers.push({
              id: nearCandy.id,
              label: 'Green Candy +10HP',
              kind: 'candy',
              x: nearCandy.x,
              z: nearCandy.z,
              distanceM: Math.round(nearCandyDist),
              signedDeltaDeg: computeDelta(nearCandy.x, nearCandy.z),
              color: '#34d399',
              active: true,
            });
          }

          // Nearest Milk Crate
          let nearCrate = null as (typeof world.crates)[number] | null;
          let nearCrateDist = 9999;
          world.crates.forEach((c) => {
            if (c.collected) return;
            const d = Math.hypot(playerPos.x - c.x, playerPos.z - c.z);
            if (d < nearCrateDist) {
              nearCrateDist = d;
              nearCrate = c;
            }
          });
          if (nearCrate) {
            compassMarkers.push({
              id: nearCrate.id,
              label: 'Milk Crate',
              kind: 'crate',
              x: nearCrate.x,
              z: nearCrate.z,
              distanceM: Math.round(nearCrateDist),
              signedDeltaDeg: computeDelta(nearCrate.x, nearCrate.z),
              color: '#7dd3fc',
              active: true,
            });
          }

          world.bossHitTargetWorldPos(_bossTarget);
          const distBossM = Math.round(Math.hypot(playerPos.x - _bossTarget.x, playerPos.z - _bossTarget.z));
          const bossPhase = world.getBossPhase();
          const lowAmmoPulseNow = !unlimitedMilkRef.current && milkBottles <= 4 && bossPhase !== 'defeated';
          const dashCooldownPct = dashCooldownTimer <= 0 ? 1 : Math.max(0, 1 - dashCooldownTimer / DASH_COOLDOWN);

          let objectiveText = 'Cross the Lantern Bridge & blast the Giant Gingerbread Boy!';
          if (playerDefeated) objectiveText = 'Out of Energy! Tap Play Again for an instant rematch!';
          else if (world.isStarDescended()) objectiveText = 'Boss Defeated! Run to the Star Shrine & claim the Christmas Star!';
          else if (bossPhase === 'phase3') objectiveText = 'Phase 3 Frost Fury — Dash through Candy Barrages & finish him!';
          else if (bossPhase === 'phase2') objectiveText = 'Phase 2 Enraged — Watch the red Charge Lane & Splash Milk!';
          else if (world.isBossEngaged()) objectiveText = 'Blast ලොකු ඉඟුරුපාන් මල්ලි with Milk & use Dash to dodge!';

          const telemetry: ForestQuestTelemetry = {
            playerX: playerPos.x,
            playerZ: playerPos.z,
            headingDeg,
            nearestLandmark: nearestLm,
            zoneName: playerPos.z < -4 ? 'Boss Starlight Arena' : playerPos.z < 12 ? 'Frozen Pine Glade' : 'Trailhead Bridge',
            discoveredCount: discoveredIds.size,
            totalLandmarks: world.landmarks.length,
            milkBottles,
            maxMilkBottles: MAX_MILK_CAPACITY,
            unlimitedMilk: unlimitedMilkRef.current,
            lowAmmoPulse: lowAmmoPulseNow,
            chargeRatio: pausedRef.current || playerDefeated ? 0 : Math.min(1, chargeTimeSec / 0.55),
            dashReady: dashCooldownTimer <= 0,
            dashCooldownPct,
            isDashing: dashTimer > 0,
            comboStreak,
            bestCombo,
            score,
            playerHp,
            maxPlayerHp: MAX_PLAYER_HP,
            greenCandiesCollected,
            totalGreenCandies: 14,
            enemiesDefeated,
            totalEnemies: world.enemies.length,
            isDefeated: playerDefeated,
            lowHpWarning: playerHp <= 35 && !playerDefeated,
            damageFlashKey,
            healFlashKey,
            shotsFired,
            cratesCollected,
            totalCrates: world.crates.length,
            bossHp: world.getBossHp(),
            bossMaxHp: world.getBossMaxHp(),
            bossPhase,
            bossDifficulty: world.getBossDifficulty(),
            bossEngaged: world.isBossEngaged(),
            bossSoakPct: world.getBossSoakPct(),
            bossStaggered: world.isBossStaggered(),
            milkSoftenedSec: world.getMilkSoftenedSec(),
            bossTelegraphWarning: world.getBossTelegraphWarning(),
            distanceToBossM: distBossM,
            starDescended: world.isStarDescended(),
            starCollected: world.isStarCollected(),
            nearStarPickup: world.isStarDescended() && !world.isStarCollected() && distStar < 5.0,
            nearCampfireHeal: Math.hypot(playerPos.x - world.campfirePos.x, playerPos.z - world.campfirePos.z) < 4.5,
            elapsedSec: Math.round(questElapsedSec),
            compassMarkers,
            activeObjectiveText: objectiveText,
          };
          callbacksRef.current.onTelemetry(telemetry);
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      canvas.removeEventListener('webglcontextlost', onWebglLost);
      canvas.removeEventListener('webglcontextrestored', onWebglRestored);
      window.removeEventListener('resize', onResize);
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
      world.dispose();
      trackGeos.forEach((g) => g.dispose());
      trackMats.forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [qualityMode, retryWebglTrigger, localRetryCount, walkInputRef, chargeHoldRef]);

  if (webglFailed || contextLost) {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#060d1c] p-5 text-[#f8fafc]">
        <div className="w-full max-w-md rounded-3xl border border-[#7dd3fc]/35 bg-[#0a1428]/95 p-6 text-center shadow-2xl space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#34d399]/35 bg-[#34d399]/15 text-[#34d399]">
            <Trees className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold">
            {contextLost ? '3D View Paused by Browser' : '3D Forest View Needed a Refresh'}
          </h2>
          <p className="text-xs leading-relaxed text-[#cbd5e1]">
            {webglErrorDetail ||
              'Your graphics context reset briefly. Tap Retry 3D View to jump right back into FrostBlitz: Star Rush.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => setLocalRetryCount((c) => c + 1)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#34d399] to-[#7dd3fc] px-4 py-2 text-xs font-extrabold text-[#050814]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry 3D View</span>
            </button>
            {onReturnHome && (
              <button
                type="button"
                onClick={onReturnHome}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-[#e0f2fe]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Home</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className="fixed inset-0 z-0 h-full w-full overflow-hidden bg-[#071327]" />;
};
