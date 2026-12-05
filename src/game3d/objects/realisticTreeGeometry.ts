import * as THREE from 'three';
import type { QualityTier } from '../config/quality';
import { mergeNonIndexedGeometries } from './organicGeometry';
import type { VoxelTreeForm } from './treeBuilder';

export interface RealisticTreeGeometrySet {
  readonly wood: THREE.BufferGeometry;
  readonly leaves: THREE.BufferGeometry;
  readonly fruit: THREE.BufferGeometry;
  readonly rootBridge: THREE.BufferGeometry;
}

function hashStr(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function seededRand(seed: number, index: number): number {
  let v = Math.imul(seed ^ index, 2246822519);
  v = Math.imul(v ^ (v >>> 13), 3266489917);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967295;
}

function displaceCanopyBlob(
  radius: number,
  detail: number,
  seed: number,
  offsetSeed: number,
): THREE.BufferGeometry {
  const geom = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const noise =
      0.84 +
      0.24 * Math.sin(x * 3.1 + offsetSeed) * Math.cos(z * 2.9 - offsetSeed * 0.5) +
      (seededRand(seed + offsetSeed, i % 19) - 0.5) * 0.14;
    pos.setXYZ(i, x * noise * 1.12, y * noise * 0.85, z * noise * 1.12);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates organic tapered trunk, branches, root flares, layered foliage clusters,
 * fruit pods, and a braided TubeGeometry root bridge (zero cubes/boxes).
 */
export function buildRealisticTreeGeometry(
  seedText: string,
  form: VoxelTreeForm = 'oak',
  quality: QualityTier = 'medium',
): RealisticTreeGeometrySet {
  const seed = hashStr(seedText);
  const radialSegs = quality === 'low' ? 6 : quality === 'high' ? 10 : 8;
  const leafDetail = quality === 'low' ? 1 : 2;

  const woodParts: THREE.BufferGeometry[] = [];
  const leafParts: THREE.BufferGeometry[] = [];
  const fruitParts: THREE.BufferGeometry[] = [];

  if (form === 'bush') {
    // Multi-stemmed woody shrub + soft organic foliage cluster
    for (let s = 0; s < 3; s += 1) {
      const ang = (s / 3) * Math.PI * 2 + seededRand(seed, s + 3) * 0.6;
      const stem = new THREE.CylinderGeometry(0.05, 0.09, 0.85, Math.max(5, radialSegs - 2));
      stem.rotateZ(0.28);
      stem.rotateY(ang);
      stem.translate(Math.cos(ang) * 0.14, 0.4, Math.sin(ang) * 0.14);
      woodParts.push(stem);
    }

    for (let c = 0; c < 5; c += 1) {
      const ang = (c / 5) * Math.PI * 2 + seededRand(seed, c + 15) * 0.4;
      const dist = c === 0 ? 0 : 0.45 + seededRand(seed, c + 21) * 0.25;
      const blob = displaceCanopyBlob(0.55 + (c === 0 ? 0.2 : 0), leafDetail, seed, c * 13);
      blob.translate(
        Math.cos(ang) * dist,
        0.78 + (c === 0 ? 0.22 : seededRand(seed, c + 31) * 0.2),
        Math.sin(ang) * dist,
      );
      leafParts.push(blob);
    }
  } else if (form === 'pine') {
    // Tall tapered conifer trunk + buttress roots + layered evergreen bough cones
    const lowerTrunk = new THREE.CylinderGeometry(0.16, 0.3, 2.4, radialSegs);
    lowerTrunk.translate(0, 1.2, 0);
    woodParts.push(lowerTrunk);

    const upperTrunk = new THREE.CylinderGeometry(0.05, 0.16, 2.5, radialSegs);
    upperTrunk.translate(0, 3.6, 0);
    woodParts.push(upperTrunk);

    for (let r = 0; r < 4; r += 1) {
      const ang = (r / 4) * Math.PI * 2 + seededRand(seed, r + 5) * 0.35;
      const root = new THREE.CylinderGeometry(0.04, 0.12, 0.75, 5);
      root.rotateZ(1.1);
      root.rotateY(ang);
      root.translate(Math.cos(ang) * 0.32, 0.14, Math.sin(ang) * 0.32);
      woodParts.push(root);
    }

    const tierCount = quality === 'low' ? 3 : 4;
    for (let tier = 0; tier < tierCount; tier += 1) {
      const radius = 1.75 - tier * 0.34;
      const height = 1.45 - tier * 0.14;
      const y = 1.85 + tier * 0.85;
      const cone = new THREE.ConeGeometry(radius, height, radialSegs + 2, 2);
      const pos = cone.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i += 1) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        if (vy < 0) {
          const jitter = 0.88 + seededRand(seed + tier * 31, i) * 0.24;
          pos.setXYZ(i, vx * jitter, vy - seededRand(seed + 7, i) * 0.14, vz * jitter);
        }
      }
      cone.computeVertexNormals();
      cone.translate(0, y, 0);
      leafParts.push(cone);
    }
  } else {
    // Broadleaf Oak: curved trunk + 4 root flares + 4 angled limbs + organic foliage crown
    const lowerTrunk = new THREE.CylinderGeometry(0.24, 0.38, 1.9, radialSegs);
    lowerTrunk.translate(0, 0.95, 0);
    woodParts.push(lowerTrunk);

    const upperTrunk = new THREE.CylinderGeometry(0.14, 0.24, 1.45, radialSegs);
    upperTrunk.rotateZ(0.06);
    upperTrunk.translate(-0.04, 2.55, 0);
    woodParts.push(upperTrunk);

    for (let r = 0; r < 4; r += 1) {
      const ang = (r / 4) * Math.PI * 2 + seededRand(seed, r + 9) * 0.4;
      const root = new THREE.CylinderGeometry(0.06, 0.15, 0.9, 6);
      root.rotateZ(1.05);
      root.rotateY(ang);
      root.translate(Math.cos(ang) * 0.42, 0.16, Math.sin(ang) * 0.42);
      woodParts.push(root);
    }

    const branchCount = 4;
    for (let b = 0; b < branchCount; b += 1) {
      const ang = (b / branchCount) * Math.PI * 2 + seededRand(seed, b + 19) * 0.45;
      const tilt = 0.65 + seededRand(seed, b + 29) * 0.22;
      const branchLen = 1.25 + seededRand(seed, b + 39) * 0.35;
      const branch = new THREE.CylinderGeometry(0.06, 0.13, branchLen, Math.max(5, radialSegs - 2));
      branch.translate(0, branchLen * 0.5, 0);
      branch.rotateZ(-tilt);
      branch.rotateY(ang);
      const baseY = 2.0 + b * 0.22;
      branch.translate(0, baseY, 0);
      woodParts.push(branch);

      const tipX = Math.cos(ang) * Math.sin(tilt) * branchLen * 0.95;
      const tipY = baseY + Math.cos(tilt) * branchLen * 0.95 + 0.35;
      const tipZ = -Math.sin(ang) * Math.sin(tilt) * branchLen * 0.95;

      const cluster = displaceCanopyBlob(
        0.95 + seededRand(seed, b + 51) * 0.25,
        leafDetail,
        seed,
        (b + 1) * 29,
      );
      cluster.translate(tipX, tipY, tipZ);
      leafParts.push(cluster);

      if (b < 3) {
        const fruit = new THREE.SphereGeometry(0.11, 8, 6);
        fruit.translate(tipX * 0.9, tipY - 0.55, tipZ * 0.9);
        fruitParts.push(fruit);
      }
    }

    const crown = displaceCanopyBlob(1.28, leafDetail, seed, 97);
    crown.translate(0, 3.65, 0);
    leafParts.push(crown);
  }

  if (fruitParts.length === 0) {
    const fallbackFruit = new THREE.SphereGeometry(0.08, 6, 5);
    fallbackFruit.translate(0.3, 1.5, 0.2);
    fruitParts.push(fallbackFruit);
  }

  const rootBridge = createBraidedRootBridgeGeometry();

  return {
    wood: mergeNonIndexedGeometries(woodParts),
    leaves: mergeNonIndexedGeometries(leafParts),
    fruit: mergeNonIndexedGeometries(fruitParts),
    rootBridge,
  };
}

/**
 * Generates an organic braided giant-root bridge spanning from the west bank
 * seed plot toward the river crossing using smooth TubeGeometry curves.
 */
export function createBraidedRootBridgeGeometry(): THREE.BufferGeometry {
  const strands: THREE.BufferGeometry[] = [];
  const offsetsZ = [-0.8, 0, 0.8];

  offsetsZ.forEach((zOff, idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, 0.12, zOff * 0.5),
      new THREE.Vector3(1.6, 0.42 + idx * 0.05, zOff * 0.95),
      new THREE.Vector3(3.0, 0.56, zOff * 0.75 + (idx - 1) * 0.15),
      new THREE.Vector3(4.5, 0.4, zOff * 0.9),
      new THREE.Vector3(5.6, 0.08, zOff * 0.55),
    ]);
    strands.push(new THREE.TubeGeometry(curve, 18, idx === 1 ? 0.24 : 0.17, 7, false));
  });

  return mergeNonIndexedGeometries(strands);
}
