import * as THREE from 'three';
import type { GhostWaypoint } from './types';

export interface GhostTrailHandle {
  setWaypoints: (waypoints: GhostWaypoint[]) => void;
  hasTrail: () => boolean;
  update: (elapsed: number, delta: number, reducedMotion: boolean, insideRoom: boolean) => void;
  dispose: () => void;
}

export function buildGhostTrail(
  scene: THREE.Scene,
  snowflakeSprite: THREE.Texture,
  initialWaypoints: GhostWaypoint[] = [],
): GhostTrailHandle {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  let points: GhostWaypoint[] = initialWaypoints.slice(0, 120);
  let cursor = 0;

  // Luminous Time-Capsule Star Orb
  const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xa5f3fc,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);

  const haloMat = new THREE.SpriteMaterial({
    map: snowflakeSprite,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(1.5, 1.5, 1);

  const ringGeo = new THREE.RingGeometry(0.28, 0.34, 24);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);

  const orbGroup = new THREE.Group();
  orbGroup.add(coreMesh, haloSprite, ringMesh);
  group.add(orbGroup);

  // Pre-allocated fading stardust ribbon behind the ghost orb (zero GC per frame)
  const trailCount = 26;
  const trailPositions = new Float32Array(trailCount * 3);
  const trailGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(trailPositions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  trailGeo.setAttribute('position', posAttr);

  const trailMat = new THREE.PointsMaterial({
    map: snowflakeSprite,
    color: 0xbae6fd,
    size: 0.28,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  group.add(trailPoints);

  let trailSampleTimer = 0;

  const seedTrailToOrigin = () => {
    if (points.length < 2) {
      group.visible = false;
      return;
    }
    const start = points[0];
    orbGroup.position.set(start.x, Math.max(0.9, start.y), start.z);
    for (let i = 0; i < trailCount; i++) {
      trailPositions[i * 3] = start.x;
      trailPositions[i * 3 + 1] = Math.max(0.85, start.y - 0.1);
      trailPositions[i * 3 + 2] = start.z;
    }
    posAttr.needsUpdate = true;
    group.visible = true;
  };

  seedTrailToOrigin();

  function setWaypoints(next: GhostWaypoint[]) {
    points = next.slice(0, 120);
    cursor = 0;
    seedTrailToOrigin();
  }

  function hasTrail() {
    return points.length >= 2;
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean, insideRoom: boolean) {
    if (points.length < 2 || insideRoom) {
      group.visible = false;
      return;
    }
    group.visible = true;
    const dt = Math.min(delta, 0.05);
    const segCount = points.length - 1;
    const speedSegmentsPerSec = reducedMotion ? 0.55 : 1.15;
    cursor = (cursor + dt * speedSegmentsPerSec) % segCount;

    const idx = Math.floor(cursor);
    const frac = cursor - idx;
    const a = points[idx];
    const b = points[Math.min(points.length - 1, idx + 1)];

    const gx = THREE.MathUtils.lerp(a.x, b.x, frac);
    const gy = THREE.MathUtils.lerp(a.y, b.y, frac) + (reducedMotion ? 0 : Math.sin(elapsed * 2.8) * 0.14);
    const gz = THREE.MathUtils.lerp(a.z, b.z, frac);

    orbGroup.position.set(gx, Math.max(0.85, gy), gz);
    if (!reducedMotion) {
      coreMesh.rotation.y += dt * 1.9;
      coreMesh.rotation.x += dt * 1.1;
      const pulse = 1 + Math.sin(elapsed * 3.4) * 0.14;
      haloSprite.scale.set(1.45 * pulse, 1.45 * pulse, 1);
      ringMesh.scale.setScalar(0.95 + Math.cos(elapsed * 2.6) * 0.15);
    }

    trailSampleTimer += dt;
    if (trailSampleTimer >= 0.065) {
      trailSampleTimer = 0;
      for (let i = trailCount - 1; i > 0; i--) {
        trailPositions[i * 3] = trailPositions[(i - 1) * 3];
        trailPositions[i * 3 + 1] = trailPositions[(i - 1) * 3 + 1];
        trailPositions[i * 3 + 2] = trailPositions[(i - 1) * 3 + 2];
      }
      trailPositions[0] = gx;
      trailPositions[1] = Math.max(0.8, gy - 0.12);
      trailPositions[2] = gz;
      posAttr.needsUpdate = true;
    }
  }

  function dispose() {
    coreGeo.dispose();
    coreMat.dispose();
    haloMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    trailGeo.dispose();
    trailMat.dispose();
    scene.remove(group);
  }

  return {
    setWaypoints,
    hasTrail,
    update,
    dispose,
  };
}
