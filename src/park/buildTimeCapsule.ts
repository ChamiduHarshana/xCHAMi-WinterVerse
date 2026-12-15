import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import type { ColliderCircle } from './types';

export const TIME_CAPSULE_POS = new THREE.Vector3(-5.2, 0, -14.2);

export interface TimeCapsuleHandle {
  setState: (sealed: boolean, unlocked: boolean) => void;
  isPlayerNear: (pos: THREE.Vector3) => boolean;
  getWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  update: (elapsed: number, delta: number, reducedMotion: boolean, insideRoom: boolean) => void;
  dispose: () => void;
}

export function buildTimeCapsule(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
): TimeCapsuleHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const group = new THREE.Group();
  group.position.copy(TIME_CAPSULE_POS);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.castleStoneAlbedo,
    color: 0x3b4d6b,
    roughness: 0.72,
    metalness: 0.16,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.9,
  });
  const crystalMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x0e7490,
        emissiveIntensity: 0.62,
        roughness: 0.16,
        metalness: 0.22,
        transparent: true,
        opacity: 0.74,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        emissive: 0x0369a1,
        emissiveIntensity: 0.42,
        roughness: 0.08,
        metalness: 0.05,
        transmission: 0.68,
        thickness: 0.6,
        ior: 1.48,
        transparent: true,
        opacity: 0.9,
      });

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.92,
  });
  const haloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  // Crisp plaque texture
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 256;
  plaqueCanvas.height = 96;
  const pCtx = plaqueCanvas.getContext('2d');
  if (pCtx) {
    pCtx.fillStyle = '#071124';
    pCtx.fillRect(0, 0, 256, 96);
    pCtx.strokeStyle = '#fbbf24';
    pCtx.lineWidth = 6;
    pCtx.strokeRect(5, 5, 246, 86);
    pCtx.textAlign = 'center';
    pCtx.fillStyle = '#fde68a';
    pCtx.font = 'bold 26px system-ui, sans-serif';
    pCtx.fillText('2027 CAPSULE', 128, 42);
    pCtx.fillStyle = '#7dd3fc';
    pCtx.font = '600 17px system-ui, sans-serif';
    pCtx.fillText('TAP CRYSTAL TO OPEN', 128, 72);
  }
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissive: 0x0f172a,
    emissiveMap: plaqueTex,
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });

  materials.push(stoneMat, brassMat, crystalMat, coreMat, haloMat, hitMat, plaqueMat);

  const plinthBaseGeo = new THREE.CylinderGeometry(0.72, 0.88, 0.45, 8);
  const plinthColGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.72, 8);
  const collarGeo = new THREE.TorusGeometry(0.5, 0.045, 8, 24);
  collarGeo.rotateX(Math.PI / 2);
  const gyroGeo = new THREE.TorusGeometry(0.62, 0.025, 8, 28);
  const crystalGeo = new THREE.OctahedronGeometry(0.42, 0);
  const coreGeo = new THREE.OctahedronGeometry(0.16, 0);
  const plaqueGeo = new THREE.PlaneGeometry(0.68, 0.26);
  const hitGeo = new THREE.CylinderGeometry(0.95, 0.95, 2.7, 8);
  geometries.push(
    plinthBaseGeo,
    plinthColGeo,
    collarGeo,
    gyroGeo,
    crystalGeo,
    coreGeo,
    plaqueGeo,
    hitGeo,
  );

  const base = new THREE.Mesh(plinthBaseGeo, stoneMat);
  base.position.y = 0.225;
  base.receiveShadow = true;

  const col = new THREE.Mesh(plinthColGeo, stoneMat);
  col.position.y = 0.78;
  col.castShadow = true;

  const collar = new THREE.Mesh(collarGeo, brassMat);
  collar.position.y = 1.14;

  const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaque.position.set(0, 0.78, 0.53);

  const crystalCluster = new THREE.Group();
  crystalCluster.position.y = 1.88;

  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.scale.set(0.82, 1.42, 0.82);

  const innerCore = new THREE.Mesh(coreGeo, coreMat);
  innerCore.scale.set(0.8, 1.35, 0.8);

  const gyroA = new THREE.Mesh(gyroGeo, brassMat);
  const gyroB = new THREE.Mesh(gyroGeo, brassMat);
  gyroB.rotation.x = Math.PI / 2;

  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(2.3, 2.3, 1);

  crystalCluster.add(crystal, innerCore, gyroA, gyroB, halo);

  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.y = 1.4;
  hitMesh.userData = { interactiveType: 'time-capsule' };
  interactiveObjects.push(hitMesh);

  group.add(base, col, collar, plaque, crystalCluster, hitMesh);
  group.lookAt(0, 0, -4);
  scene.add(group);
  colliders.push({ x: TIME_CAPSULE_POS.x, z: TIME_CAPSULE_POS.z, radius: 1.05 });

  let isSealed = false;
  let isUnlocked = false;

  function setState(sealed: boolean, unlocked: boolean) {
    isSealed = sealed;
    isUnlocked = unlocked;
    if (unlocked) {
      coreMat.color.setHex(0x34d399);
      haloMat.color.setHex(0xfde047);
      crystalMat.emissive.setHex(0x059669);
    } else if (sealed) {
      coreMat.color.setHex(0xfbbf24);
      haloMat.color.setHex(0xfbbf24);
      crystalMat.emissive.setHex(0x92400e);
    } else {
      coreMat.color.setHex(0x7dd3fc);
      haloMat.color.setHex(0x67e8f9);
      crystalMat.emissive.setHex(0x0369a1);
    }
  }

  function isPlayerNear(pos: THREE.Vector3): boolean {
    return Math.hypot(pos.x - TIME_CAPSULE_POS.x, pos.z - TIME_CAPSULE_POS.z) <= 4.1;
  }

  function getWorldPos(out: THREE.Vector3): THREE.Vector3 {
    return out.set(TIME_CAPSULE_POS.x, 1.88, TIME_CAPSULE_POS.z);
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean, insideRoom: boolean) {
    group.visible = !insideRoom;
    if (insideRoom) return;
    const dt = Math.min(delta, 0.05);
    if (!reducedMotion) {
      crystalCluster.position.y = 1.88 + Math.sin(elapsed * 2.1) * 0.09;
      crystal.rotation.y += dt * (isUnlocked ? 1.45 : isSealed ? 0.85 : 0.45);
      innerCore.rotation.y -= dt * 1.6;
      gyroA.rotation.x += dt * 0.65;
      gyroA.rotation.y += dt * 0.42;
      gyroB.rotation.z -= dt * 0.58;
      gyroB.rotation.y += dt * 0.35;
      const pulse = isUnlocked ? 2.6 + Math.sin(elapsed * 4.5) * 0.35 : isSealed ? 2.25 + Math.sin(elapsed * 2.6) * 0.2 : 1.95;
      halo.scale.set(pulse, pulse, 1);
    }
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    plaqueTex.dispose();
  }

  return {
    setState,
    isPlayerNear,
    getWorldPos,
    update,
    dispose,
  };
}
