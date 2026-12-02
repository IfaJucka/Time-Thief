import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export type SurfaceKind = 'grass' | 'dirt' | 'stone' | 'bark' | 'wood' | 'sand' | 'metal';

interface TextureEntry {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  references: number;
  disposeTimer?: ReturnType<typeof setTimeout>;
}

const textureCache = new Map<string, TextureEntry>();

function hashGrid(x: number, y: number, cells: number, seed: number): number {
  const wrappedX = ((x % cells) + cells) % cells;
  const wrappedY = ((y % cells) + cells) % cells;
  let value = Math.imul(wrappedX + seed, 374761393);
  value = Math.imul(value ^ (wrappedY + seed), 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, cells: number, seed: number): number {
  const gx = (x / 256) * cells;
  const gy = (y / 256) * cells;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const tx = gx - x0;
  const ty = gy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const a = THREE.MathUtils.lerp(
    hashGrid(x0, y0, cells, seed),
    hashGrid(x0 + 1, y0, cells, seed),
    sx,
  );
  const b = THREE.MathUtils.lerp(
    hashGrid(x0, y0 + 1, cells, seed),
    hashGrid(x0 + 1, y0 + 1, cells, seed),
    sx,
  );
  return THREE.MathUtils.lerp(a, b, sy);
}

function createNoiseTexture(size: number, seed: number): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    throw new Error('Procedural surface textures require a browser canvas.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to create a canvas context for procedural textures.');
  }

  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const noise =
        valueNoise(x, y, 4, seed) * 0.48 +
        valueNoise(x, y, 11, seed + 1) * 0.3 +
        valueNoise(x, y, 29, seed + 2) * 0.16 +
        valueNoise(x, y, 67, seed + 3) * 0.06;
      const value = Math.round(108 + noise * 112);
      const index = (y * size + x) * 4;
      image.data[index] = value;
      image.data[index + 1] = value;
      image.data[index + 2] = value;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function acquireTextures(
  kind: SurfaceKind,
  size: number,
): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  retain: () => void;
  release: () => void;
} {
  const key = `${kind}:${size}`;
  let entry = textureCache.get(key);
  if (!entry) {
    const seed = kind.split('').reduce((value, char) => value + char.charCodeAt(0), 0);
    entry = {
      colorMap: createNoiseTexture(size, seed),
      roughnessMap: createNoiseTexture(size, seed + 31),
      references: 0,
    };
    entry.roughnessMap.colorSpace = THREE.NoColorSpace;
    textureCache.set(key, entry);
  }
  return {
    colorMap: entry.colorMap,
    roughnessMap: entry.roughnessMap,
    retain: () => {
      if (entry!.disposeTimer !== undefined) {
        clearTimeout(entry!.disposeTimer);
        entry!.disposeTimer = undefined;
      }
      entry!.references += 1;
    },
    release: () => {
      entry!.references = Math.max(0, entry!.references - 1);
      if (entry!.references !== 0 || entry!.disposeTimer !== undefined) return;
      entry!.disposeTimer = setTimeout(() => {
        if (entry!.references !== 0) return;
        entry!.colorMap.dispose();
        entry!.roughnessMap.dispose();
        textureCache.delete(key);
      }, 0);
    },
  };
}

export function useProceduralMaterial(
  kind: SurfaceKind,
  color: THREE.ColorRepresentation,
  size: number,
  roughness: number,
  metalness = 0,
): THREE.MeshStandardMaterial {
  const surface = useMemo(() => acquireTextures(kind, size), [kind, size]);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        map: surface.colorMap,
        roughnessMap: surface.roughnessMap,
        bumpMap: surface.roughnessMap,
        bumpScale: kind === 'metal' ? 0.012 : 0.035,
        roughness,
        metalness,
      }),
    [color, kind, metalness, roughness, surface],
  );

  useEffect(() => {
    surface.retain();
    return () => {
      material.dispose();
      surface.release();
    };
  }, [material, surface]);

  return material;
}
