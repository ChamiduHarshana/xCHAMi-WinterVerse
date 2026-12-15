import * as THREE from 'three';

export interface StarTapResult {
  activatedCount: number;
  totalStars: number;
  justCompleted: boolean;
  worldPos: THREE.Vector3;
}

export interface StarConstellationHandle {
  constellationTargets: THREE.Object3D[];
  tapStarObject: (obj: THREE.Object3D) => StarTapResult | null;
  getProgress: () => { count: number; total: number; complete: boolean };
  update: (elapsed: number, delta: number, reducedMotion: boolean, insideRoom: boolean) => void;
  dispose: () => void;
}

// 5 festive stars forming a sweeping Holiday Crown / Reindeer Constellation high in the northern aurora sky
const STAR_POSITIONS: [number, number, number][] = [
  [-28, 37, -62],
  [-13, 45, -66],
  [0, 39, -68],
  [14, 47, -65],
  [29, 38, -60],
];

export function buildStarConstellation(
  scene: THREE.Scene,
  snowflakeSprite: THREE.Texture,
): StarConstellationHandle {
  const group = new THREE.Group();
  scene.add(group);

  const constellationTargets: THREE.Object3D[] = [];

  const starGeo = new THREE.OctahedronGeometry(0.95, 0);
  const hitGeo = new THREE.SphereGeometry(5.2, 10, 10);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  interface StarEntry {
    index: number;
    pos: THREE.Vector3;
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    halo: THREE.Sprite;
    haloMat: THREE.SpriteMaterial;
    hitMesh: THREE.Mesh;
    activated: boolean;
  }

  const stars: StarEntry[] = STAR_POSITIONS.map(([x, y, z], index) => {
    const pos = new THREE.Vector3(x, y, z);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.92,
    });
    const mesh = new THREE.Mesh(starGeo, mat);
    mesh.position.copy(pos);

    const haloMat = new THREE.SpriteMaterial({
      map: snowflakeSprite,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.copy(pos);
    halo.scale.set(5.2, 5.2, 1);

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.copy(pos);
    hitMesh.userData = {
      interactiveType: 'constellation-star',
      starIndex: index,
    };

    group.add(mesh, halo, hitMesh);
    constellationTargets.push(hitMesh);

    return {
      index,
      pos,
      mesh,
      mat,
      halo,
      haloMat,
      hitMesh,
      activated: false,
    };
  });

  // Pre-allocated Line connecting activated constellation stars (up to 6 points so we can close a subtle loop)
  const maxLineVerts = 6;
  const linePositions = new Float32Array(maxLineVerts * 3);
  const lineGeo = new THREE.BufferGeometry();
  const linePosAttr = new THREE.BufferAttribute(linePositions, 3);
  linePosAttr.setUsage(THREE.DynamicDrawUsage);
  lineGeo.setAttribute('position', linePosAttr);
  lineGeo.setDrawRange(0, 0);

  const lineMat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.85,
  });
  const constellationLine = new THREE.Line(lineGeo, lineMat);
  constellationLine.frustumCulled = false;
  group.add(constellationLine);

  const activatedOrder: number[] = [];
  let complete = false;
  let celebrateTimer = 0;

  const rebuildLineBuffer = () => {
    const count = Math.min(maxLineVerts, activatedOrder.length);
    for (let i = 0; i < count; i++) {
      const st = stars[activatedOrder[i]];
      linePositions[i * 3] = st.pos.x;
      linePositions[i * 3 + 1] = st.pos.y;
      linePositions[i * 3 + 2] = st.pos.z;
    }
    linePosAttr.needsUpdate = true;
    lineGeo.setDrawRange(0, count >= 2 ? count : 0);
  };

  function tapStarObject(obj: THREE.Object3D): StarTapResult | null {
    const idx = (obj.userData as { starIndex?: number })?.starIndex;
    if (typeof idx !== 'number' || idx < 0 || idx >= stars.length) return null;

    // Allow re-tracing cleanly once the celebratory shimmer has lingered for a while
    if (complete && celebrateTimer <= 0) {
      stars.forEach((s) => {
        s.activated = false;
        s.mat.color.setHex(0xbae6fd);
        s.haloMat.color.setHex(0x7dd3fc);
      });
      activatedOrder.length = 0;
      complete = false;
      lineMat.color.setHex(0x7dd3fc);
      rebuildLineBuffer();
    }

    const entry = stars[idx];
    if (entry.activated) {
      return {
        activatedCount: activatedOrder.length,
        totalStars: stars.length,
        justCompleted: false,
        worldPos: entry.pos.clone(),
      };
    }

    entry.activated = true;
    entry.mat.color.setHex(0xfde047);
    entry.haloMat.color.setHex(0xfbbf24);
    activatedOrder.push(idx);

    let justCompleted = false;
    if (activatedOrder.length >= stars.length) {
      complete = true;
      justCompleted = true;
      celebrateTimer = 9.0;
      lineMat.color.setHex(0xfbbf24);
      // Close the festive sky arc subtly toward the center-crown apex
      if (activatedOrder.length === stars.length) {
        activatedOrder.push(activatedOrder[Math.floor(stars.length / 2)]);
      }
    }

    rebuildLineBuffer();
    return {
      activatedCount: Math.min(stars.length, activatedOrder.length),
      totalStars: stars.length,
      justCompleted,
      worldPos: entry.pos.clone(),
    };
  }

  function getProgress() {
    return {
      count: complete ? stars.length : activatedOrder.length,
      total: stars.length,
      complete,
    };
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean, insideRoom: boolean) {
    group.visible = !insideRoom;
    if (insideRoom) return;

    const dt = Math.min(delta, 0.05);
    if (celebrateTimer > 0) {
      celebrateTimer = Math.max(0, celebrateTimer - dt);
    }

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!reducedMotion) {
        s.mesh.rotation.y += dt * (s.activated ? 2.2 : 0.7);
        const pulse = s.activated
          ? complete
            ? 1.35 + Math.sin(elapsed * 5.2 + i) * 0.25
            : 1.2 + Math.sin(elapsed * 3.4 + i) * 0.14
          : 0.92 + Math.sin(elapsed * 2.1 + i * 1.4) * 0.18;
        s.halo.scale.set(5.0 * pulse, 5.0 * pulse, 1);
      }
      s.haloMat.opacity = s.activated ? 0.96 : 0.68 + Math.sin(elapsed * 2.2 + i) * 0.16;
    }

    lineMat.opacity = complete ? 0.78 + Math.sin(elapsed * 4.5) * 0.2 : 0.78;
  }

  function dispose() {
    starGeo.dispose();
    hitGeo.dispose();
    hitMat.dispose();
    lineGeo.dispose();
    lineMat.dispose();
    stars.forEach((s) => {
      s.mat.dispose();
      s.haloMat.dispose();
    });
    scene.remove(group);
  }

  return {
    constellationTargets,
    tapStarObject,
    getProgress,
    update,
    dispose,
  };
}
