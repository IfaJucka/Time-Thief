import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export type SurfaceKind =
  | 'grass'
  | 'grass-top'
  | 'grass-side'
  | 'dirt'
  | 'stone'
  | 'cobble'
  | 'bark'
  | 'log'
  | 'wood'
  | 'planks'
  | 'leaves'
  | 'sand'
  | 'water'
  | 'brick'
  | 'quartz'
  | 'metal';

interface TextureEntry {
  colorMap: THREE.CanvasTexture;
  references: number;
  disposeTimer?: ReturnType<typeof setTimeout>;
}

const PIXEL_SIZE = 16;
const textureCache = new Map<SurfaceKind, TextureEntry>();

const PALETTES: Record<SurfaceKind, readonly [string, string, string, string]> = {
  grass: ['#69AC45', '#78B84F', '#57983D', '#8BC759'],
  'grass-top': ['#69AC45', '#78B84F', '#57983D', '#8BC759'],
  'grass-side': ['#6DA94B', '#8CBF59', '#795635', '#956B42'],
  dirt: ['#8B633E', '#9E7549', '#785332', '#AE8150'],
  stone: ['#A4B0B5', '#B8C2C4', '#89979B', '#C6CECC'],
  cobble: ['#929FA4', '#B6BFC0', '#78888D', '#CDD2CC'],
  bark: ['#805332', '#98643C', '#68432D', '#B27943'],
  log: ['#A87442', '#C38E53', '#8E6039', '#D6A869'],
  wood: ['#AD7845', '#C18A4D', '#96643B', '#D3A25E'],
  planks: ['#B47D43', '#CB9653', '#96683A', '#D8A85F'],
  leaves: ['#46984B', '#5AAD54', '#398443', '#75BD5D'],
  sand: ['#D6BD78', '#E8D492', '#C3A965', '#F0DFA8'],
  water: ['#37BBD9', '#50D3E8', '#279DC9', '#8AE8EF'],
  brick: ['#BC6E50', '#D08760', '#9E5945', '#E3A078'],
  quartz: ['#D8E6E7', '#F0F6ED', '#BED4D9', '#FFFFFF'],
  metal: ['#9FB9C5', '#C1D8D8', '#7798A6', '#E2F0E7'],
};

function hash(x: number, y: number, seed: number): number {
  let value = Math.imul(x + seed, 374761393);
  value = Math.imul(value ^ (y + seed), 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function pixelColor(kind: SurfaceKind, x: number, y: number, seed: number): string {
  const palette = PALETTES[kind];
  if (kind === 'planks' || kind === 'wood') {
    const seam = y % 5 === 0;
    return seam ? palette[2] : palette[Math.floor(hash(x, y, seed) * 3)]!;
  }
  if (kind === 'brick') {
    const offset = Math.floor(y / 4) % 2 === 0 ? 0 : 2;
    if (y % 4 === 0 || (x + offset) % 8 === 0) return palette[2];
  }
  if (kind === 'bark' || kind === 'log') {
    if (x % 5 === 0) return palette[2];
    if (kind === 'log' && (x === 0 || x === 15 || y === 0 || y === 15)) {
      return palette[2];
    }
  }
  if (kind === 'stone' || kind === 'cobble' || kind === 'quartz') {
    if ((x + y * 3) % 9 === 0) return palette[2];
  }
  if (kind === 'grass' || kind === 'grass-top' || kind === 'leaves') {
    if (hash(x, y, seed) > 0.78) return palette[3];
    if (hash(y, x, seed + 9) < 0.12) return palette[2];
  }
  if (kind === 'water') {
    if ((x + y * 2) % 7 === 0) return palette[3];
  }
  return palette[Math.floor(hash(x, y, seed) * 2)]!;
}

function createPixelTexture(kind: SurfaceKind): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    throw new Error('Voxel textures require a browser canvas.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = PIXEL_SIZE;
  canvas.height = PIXEL_SIZE;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to create a canvas context for voxel textures.');
  }
  const seed = kind.split('').reduce((value, char) => value + char.charCodeAt(0), 0);
  for (let y = 0; y < PIXEL_SIZE; y += 1) {
    for (let x = 0; x < PIXEL_SIZE; x += 1) {
      context.fillStyle = pixelColor(kind, x, y, seed);
      context.fillRect(x, y, 1, 1);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

function acquireTexture(kind: SurfaceKind): {
  map: THREE.CanvasTexture;
  retain: () => void;
  release: () => void;
} {
  let entry = textureCache.get(kind);
  if (!entry) {
    entry = { colorMap: createPixelTexture(kind), references: 0 };
    textureCache.set(kind, entry);
  }
  return {
    map: entry.colorMap,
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
        textureCache.delete(kind);
      }, 0);
    },
  };
}

export function useProceduralMaterial(
  kind: SurfaceKind,
  color: THREE.ColorRepresentation,
  _size: number,
  _roughness: number,
  _metalness = 0,
): THREE.MeshStandardMaterial {
  const texture = useMemo(() => acquireTexture(kind), [kind]);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        map: texture.map,
        roughness: 1,
        metalness: 0,
        bumpMap: null,
        roughnessMap: null,
      }),
    [color, texture],
  );

  useEffect(() => {
    texture.retain();
    return () => {
      material.dispose();
      texture.release();
    };
  }, [material, texture]);

  return material;
}
