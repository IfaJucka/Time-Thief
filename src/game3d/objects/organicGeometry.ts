import * as THREE from 'three';

function hash3(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(Math.floor(x * 100) + seed, 374761393);
  h = Math.imul(h ^ (Math.floor(y * 100) + 17), 668265263);
  h = Math.imul(h ^ (Math.floor(z * 100) + 53), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Generates an organic, weathered boulder geometry with stratified facets
 * and flat bottom seating (zero cube/box geometry).
 */
export function createOrganicRockGeometry(seed = 11, detail = 2): THREE.BufferGeometry {
  const geom = new THREE.IcosahedronGeometry(0.65, detail);
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;

    const strata = Math.sin(ny * 7.5 + nx * 2.2) * 0.08;
    const ridge = (hash3(nx, ny, nz, seed) - 0.5) * 0.22;
    const scale = 0.85 + strata + ridge;

    let rx = vx * scale * 1.15;
    let ry = vy * scale * 0.78;
    const rz = vz * scale;
    // Flatten underside slightly so rocks seat naturally into terrain
    if (ry < -0.2) {
      ry = -0.2 + (ry + 0.2) * 0.35;
    }
    pos.setXYZ(i, rx, ry, rz);
  }

  geom.computeVertexNormals();
  geom.computeBoundingSphere();
  geom.computeBoundingBox();
  return geom;
}

/**
 * Generates a natural hexagonal faceted crystal spire cluster (zero cube geometry).
 */
export function createCrystalClusterGeometry(): THREE.BufferGeometry {
  const main = new THREE.ConeGeometry(0.24, 0.95, 6);
  main.translate(0, 0.47, 0);

  const sideA = new THREE.ConeGeometry(0.15, 0.62, 6);
  sideA.rotateZ(0.32);
  sideA.rotateY(0.7);
  sideA.translate(0.16, 0.28, 0.08);

  const sideB = new THREE.ConeGeometry(0.13, 0.54, 6);
  sideB.rotateZ(-0.36);
  sideB.rotateX(0.24);
  sideB.translate(-0.15, 0.24, -0.09);

  return mergeNonIndexedGeometries([main, sideA, sideB]);
}

/**
 * Lightweight geometry merger preserving position, normal, and uv attributes.
 */
export function mergeNonIndexedGeometries(
  parts: readonly THREE.BufferGeometry[],
): THREE.BufferGeometry {
  const converted = parts.map((part) => {
    const nonIdx = part.index ? part.toNonIndexed() : part.clone();
    if (!nonIdx.getAttribute('normal')) {
      nonIdx.computeVertexNormals();
    }
    part.dispose();
    return nonIdx;
  });

  let totalVertices = 0;
  for (const g of converted) {
    totalVertices += g.getAttribute('position').count;
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);

  let offset = 0;
  for (const g of converted) {
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const norm = g.getAttribute('normal') as THREE.BufferAttribute;
    const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined;

    for (let i = 0; i < pos.count; i += 1) {
      const idx = offset + i;
      positions[idx * 3] = pos.getX(i);
      positions[idx * 3 + 1] = pos.getY(i);
      positions[idx * 3 + 2] = pos.getZ(i);

      normals[idx * 3] = norm.getX(i);
      normals[idx * 3 + 1] = norm.getY(i);
      normals[idx * 3 + 2] = norm.getZ(i);

      uvs[idx * 2] = uv ? uv.getX(i) : 0;
      uvs[idx * 2 + 1] = uv ? uv.getY(i) : 0;
    }

    offset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}
