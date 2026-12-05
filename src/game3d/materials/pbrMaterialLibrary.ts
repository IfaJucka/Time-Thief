import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getQualitySettings, DEFAULT_QUALITY_TIER, type QualityTier } from '../config/quality';
import { useQualityTierContext } from '../config/qualityContext';

export type PbrSurfaceKind =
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

export interface PbrSurfacePreset {
  readonly roughness: number;
  readonly metalness: number;
  readonly normalScale: number;
  readonly aoMapIntensity: number;
  readonly envMapIntensity: number;
  readonly repeat: readonly [number, number];
  readonly baseTint: readonly [number, number, number];
}

export interface PbrTextureSet {
  readonly kind: PbrSurfaceKind;
  readonly resolution: number;
  readonly includeDetailMaps: boolean;
  readonly albedoMap: THREE.DataTexture;
  readonly normalMap: THREE.DataTexture | null;
  readonly roughnessMap: THREE.DataTexture | null;
  readonly aoMap: THREE.DataTexture | null;
}

interface CachedTextureEntry {
  readonly set: PbrTextureSet;
  references: number;
  disposeTimer?: ReturnType<typeof setTimeout>;
}

export interface PbrMaterialOptions {
  kind: PbrSurfaceKind;
  color?: THREE.ColorRepresentation;
  resolution?: number;
  roughness?: number;
  metalness?: number;
  normalScale?: number;
  aoMapIntensity?: number;
  envMapIntensity?: number;
  anisotropy?: number;
  enableNormalMap?: boolean;
  enableAoRoughnessMaps?: boolean;
  lightweightFallback?: boolean;
  repeat?: readonly [number, number];
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
}

const DEFAULT_RESOLUTION = 256;
const MIN_PBR_RESOLUTION = 128;
const MAX_PBR_RESOLUTION = 512;

let activeQualityTier: QualityTier = DEFAULT_QUALITY_TIER;
let maxSupportedAnisotropy = 8;

const textureSetCache = new Map<string, CachedTextureEntry>();

export const SURFACE_PBR_PRESETS: Record<PbrSurfaceKind, PbrSurfacePreset> = {
  grass: {
    roughness: 0.86,
    metalness: 0.0,
    normalScale: 0.72,
    aoMapIntensity: 0.55,
    envMapIntensity: 0.7,
    repeat: [2, 2],
    baseTint: [0.86, 0.94, 0.84],
  },
  'grass-top': {
    roughness: 0.86,
    metalness: 0.0,
    normalScale: 0.75,
    aoMapIntensity: 0.55,
    envMapIntensity: 0.7,
    repeat: [2, 2],
    baseTint: [0.88, 0.95, 0.86],
  },
  'grass-side': {
    roughness: 0.88,
    metalness: 0.0,
    normalScale: 0.78,
    aoMapIntensity: 0.6,
    envMapIntensity: 0.65,
    repeat: [1, 1],
    baseTint: [0.9, 0.86, 0.8],
  },
  dirt: {
    roughness: 0.92,
    metalness: 0.0,
    normalScale: 0.85,
    aoMapIntensity: 0.65,
    envMapIntensity: 0.55,
    repeat: [2, 2],
    baseTint: [0.88, 0.84, 0.79],
  },
  stone: {
    roughness: 0.8,
    metalness: 0.04,
    normalScale: 0.9,
    aoMapIntensity: 0.7,
    envMapIntensity: 0.8,
    repeat: [2, 2],
    baseTint: [0.88, 0.9, 0.92],
  },
  cobble: {
    roughness: 0.82,
    metalness: 0.03,
    normalScale: 1.05,
    aoMapIntensity: 0.78,
    envMapIntensity: 0.78,
    repeat: [2, 2],
    baseTint: [0.9, 0.91, 0.92],
  },
  bark: {
    roughness: 0.9,
    metalness: 0.0,
    normalScale: 1.15,
    aoMapIntensity: 0.78,
    envMapIntensity: 0.55,
    repeat: [2, 2],
    baseTint: [0.9, 0.85, 0.8],
  },
  log: {
    roughness: 0.86,
    metalness: 0.0,
    normalScale: 0.95,
    aoMapIntensity: 0.72,
    envMapIntensity: 0.6,
    repeat: [1, 1],
    baseTint: [0.92, 0.87, 0.8],
  },
  wood: {
    roughness: 0.72,
    metalness: 0.02,
    normalScale: 0.68,
    aoMapIntensity: 0.6,
    envMapIntensity: 0.75,
    repeat: [2, 2],
    baseTint: [0.94, 0.89, 0.82],
  },
  planks: {
    roughness: 0.74,
    metalness: 0.02,
    normalScale: 0.82,
    aoMapIntensity: 0.7,
    envMapIntensity: 0.75,
    repeat: [2, 2],
    baseTint: [0.93, 0.88, 0.8],
  },
  leaves: {
    roughness: 0.68,
    metalness: 0.0,
    normalScale: 0.65,
    aoMapIntensity: 0.65,
    envMapIntensity: 0.85,
    repeat: [2, 2],
    baseTint: [0.92, 0.96, 0.9],
  },
  sand: {
    roughness: 0.84,
    metalness: 0.0,
    normalScale: 0.58,
    aoMapIntensity: 0.45,
    envMapIntensity: 0.72,
    repeat: [2, 2],
    baseTint: [0.95, 0.93, 0.86],
  },
  water: {
    roughness: 0.16,
    metalness: 0.12,
    normalScale: 0.62,
    aoMapIntensity: 0.25,
    envMapIntensity: 1.45,
    repeat: [3, 3],
    baseTint: [0.88, 0.95, 0.98],
  },
  brick: {
    roughness: 0.84,
    metalness: 0.02,
    normalScale: 0.95,
    aoMapIntensity: 0.76,
    envMapIntensity: 0.72,
    repeat: [2, 2],
    baseTint: [0.92, 0.86, 0.83],
  },
  quartz: {
    roughness: 0.34,
    metalness: 0.14,
    normalScale: 0.52,
    aoMapIntensity: 0.45,
    envMapIntensity: 1.2,
    repeat: [2, 2],
    baseTint: [0.95, 0.96, 0.98],
  },
  metal: {
    roughness: 0.32,
    metalness: 0.68,
    normalScale: 0.48,
    aoMapIntensity: 0.52,
    envMapIntensity: 1.35,
    repeat: [2, 2],
    baseTint: [0.92, 0.94, 0.96],
  },
};

export function setActivePbrQualityTier(tier: QualityTier, gpuMaxAnisotropy?: number): void {
  activeQualityTier = tier;
  if (typeof gpuMaxAnisotropy === 'number' && Number.isFinite(gpuMaxAnisotropy) && gpuMaxAnisotropy >= 1) {
    maxSupportedAnisotropy = Math.max(1, Math.floor(gpuMaxAnisotropy));
  }
}

export function getActivePbrQualityTier(): QualityTier {
  return activeQualityTier;
}

export function normalizePbrResolution(
  requestedSize?: number,
  qualityTier: QualityTier = activeQualityTier,
): number {
  const tierDefault = getQualitySettings(qualityTier).textureSize;
  const raw = !requestedSize || requestedSize <= 32 ? tierDefault : requestedSize;
  const clamped = Math.max(MIN_PBR_RESOLUTION, Math.min(MAX_PBR_RESOLUTION, raw));
  // Round to nearest power of two (128, 256, 512) for clean GPU mipmaps
  if (clamped <= 192) return 128;
  if (clamped <= 384) return 256;
  return 512;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash2D(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix + seed * 17, 374761393) + Math.imul(iy + seed * 31, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Tileable periodic 2D value noise over [0, 1)^2 with integer period `freq`.
 */
function periodicNoise(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq;
  const y = v * freq;
  const ix0 = Math.floor(x) % freq;
  const iy0 = Math.floor(y) % freq;
  const ix1 = (ix0 + 1) % freq;
  const iy1 = (iy0 + 1) % freq;
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const n00 = hash2D(ix0, iy0, seed);
  const n10 = hash2D(ix1, iy0, seed);
  const n01 = hash2D(ix0, iy1, seed);
  const n11 = hash2D(ix1, iy1, seed);

  return lerp(lerp(n00, n10, ux), lerp(n01, n11, ux), uy);
}

function periodicFbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i += 1) {
    sum += periodicNoise(u, v, freq, seed + i * 37) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

interface SurfaceSample {
  height: number;
  r: number;
  g: number;
  b: number;
  roughness: number;
  ao: number;
}

function sampleSurface(kind: PbrSurfaceKind, u: number, v: number, seed: number): SurfaceSample {
  const fbmLow = periodicFbm(u, v, 4, 3, seed);
  const fbmMid = periodicFbm(u, v, 8, 3, seed + 101);
  const fbmFine = periodicFbm(u, v, 16, 2, seed + 211);
  const preset = SURFACE_PBR_PRESETS[kind];
  const [tr, tg, tb] = preset.baseTint;

  switch (kind) {
    case 'grass':
    case 'grass-top': {
      const blades = periodicNoise(u * 1.5, v * 0.75, 24, seed + 19);
      const tuft = smoothstep(0.35, 0.85, fbmMid * 0.65 + blades * 0.35);
      const height = 0.35 + tuft * 0.45 + fbmFine * 0.2;
      const shade = 0.78 + tuft * 0.24;
      return {
        height,
        r: clamp01(tr * shade * (0.94 + fbmLow * 0.12)),
        g: clamp01(tg * shade * (0.95 + tuft * 0.1)),
        b: clamp01(tb * shade * (0.92 + fbmLow * 0.1)),
        roughness: clamp01(0.76 + (1 - tuft) * 0.18),
        ao: clamp01(0.68 + tuft * 0.32),
      };
    }

    case 'grass-side': {
      const grassLine = 0.28 + (fbmLow - 0.5) * 0.12;
      const isGrass = v > 1 - grassLine;
      const transition = smoothstep(1 - grassLine - 0.04, 1 - grassLine + 0.04, v);
      const soil = fbmMid * 0.6 + fbmFine * 0.4;
      const height = lerp(soil * 0.7, 0.5 + fbmFine * 0.4, transition);
      return {
        height,
        r: clamp01(lerp(0.76 + soil * 0.16, 0.78 + fbmFine * 0.18, isGrass ? 1 : transition)),
        g: clamp01(lerp(0.66 + soil * 0.14, 0.92 + fbmFine * 0.08, transition)),
        b: clamp01(lerp(0.56 + soil * 0.12, 0.74 + fbmFine * 0.12, transition)),
        roughness: clamp01(lerp(0.92, 0.82, transition)),
        ao: clamp01(0.68 + height * 0.32),
      };
    }

    case 'dirt': {
      const pebbles = smoothstep(0.64, 0.86, fbmFine);
      const height = fbmLow * 0.5 + fbmMid * 0.3 + pebbles * 0.2;
      const shade = 0.78 + height * 0.26;
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade * 0.98),
        b: clamp01(tb * shade * 0.95),
        roughness: clamp01(0.84 + (1 - pebbles) * 0.12),
        ao: clamp01(0.62 + height * 0.38),
      };
    }

    case 'stone': {
      const strata = Math.sin((u * 2 + v * 3 + fbmLow * 1.4) * Math.PI * 2) * 0.5 + 0.5;
      const crack = smoothstep(0.46, 0.52, Math.abs(fbmMid - 0.5) * 2);
      const height = (fbmLow * 0.45 + strata * 0.25 + fbmFine * 0.3) * (0.55 + 0.45 * crack);
      const shade = 0.74 + height * 0.28;
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade),
        b: clamp01(tb * shade),
        roughness: clamp01(0.68 + (1 - height) * 0.24),
        ao: clamp01(0.56 + crack * 0.3 + height * 0.14),
      };
    }

    case 'cobble': {
      const cols = 4;
      const rows = 4;
      const gy = v * rows;
      const row = Math.floor(gy);
      const gx = u * cols + (row % 2) * 0.5;
      const col = Math.floor(gx);
      const fx = gx - col;
      const fy = gy - row;
      const edgeDist = Math.min(fx, 1 - fx, fy, 1 - fy);
      const mortar = smoothstep(0.05, 0.16, edgeDist + (fbmFine - 0.5) * 0.05);
      const tileTone = 0.86 + hash2D(col % cols, row % rows, seed + 5) * 0.14;
      const height = mortar * (0.55 + fbmMid * 0.35 + fbmFine * 0.1);
      const shade = lerp(0.58, tileTone * (0.86 + fbmFine * 0.14), mortar);
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade),
        b: clamp01(tb * shade),
        roughness: clamp01(lerp(0.95, 0.72 + fbmFine * 0.16, mortar)),
        ao: clamp01(lerp(0.38, 0.94, mortar)),
      };
    }

    case 'bark':
    case 'log': {
      const warp = (fbmLow - 0.5) * 0.14;
      const ridge = Math.sin((u + warp) * 10 * Math.PI * 2) * 0.5 + 0.5;
      const furrow = smoothstep(0.18, 0.75, ridge * 0.65 + fbmMid * 0.35);
      const height = furrow * 0.75 + fbmFine * 0.25;
      const shade = 0.7 + furrow * 0.32;
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade * 0.98),
        b: clamp01(tb * shade * 0.95),
        roughness: clamp01(0.8 + (1 - furrow) * 0.16),
        ao: clamp01(0.45 + furrow * 0.52),
      };
    }

    case 'wood':
    case 'planks': {
      const plankCount = kind === 'planks' ? 4 : 2;
      const py = v * plankCount;
      const pIdx = Math.floor(py);
      const pf = py - pIdx;
      const seam = kind === 'planks' ? smoothstep(0.02, 0.08, Math.min(pf, 1 - pf)) : 1;
      const ringCoord = u * 3 + (pIdx % 2) * 0.37 + fbmLow * 0.35;
      const grain = Math.sin((ringCoord * 6 + fbmMid * 2.2) * Math.PI) * 0.5 + 0.5;
      const plankBias = 0.9 + hash2D(pIdx, 3, seed) * 0.12;
      const height = seam * (0.45 + grain * 0.38 + fbmFine * 0.17);
      const shade = lerp(0.54, plankBias * (0.85 + grain * 0.15), seam);
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade),
        b: clamp01(tb * shade),
        roughness: clamp01(lerp(0.92, 0.58 + (1 - grain) * 0.22, seam)),
        ao: clamp01(lerp(0.38, 0.92 + grain * 0.08, seam)),
      };
    }

    case 'leaves': {
      const cluster = periodicFbm(u, v, 6, 3, seed + 55);
      const vein = smoothstep(0.4, 0.75, fbmFine);
      const height = cluster * 0.68 + vein * 0.32;
      const shade = 0.78 + cluster * 0.24;
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade * 1.03),
        b: clamp01(tb * shade * 0.96),
        roughness: clamp01(0.55 + (1 - vein) * 0.24),
        ao: clamp01(0.58 + cluster * 0.42),
      };
    }

    case 'sand': {
      const ripple = Math.sin((u * 4 + v * 1.5 + fbmLow * 0.8) * Math.PI * 2) * 0.5 + 0.5;
      const sparkle = fbmFine > 0.76 ? 0.08 : 0;
      const height = ripple * 0.6 + fbmMid * 0.25 + fbmFine * 0.15;
      const shade = 0.86 + ripple * 0.14;
      return {
        height,
        r: clamp01(tr * shade + sparkle),
        g: clamp01(tg * shade + sparkle),
        b: clamp01(tb * shade + sparkle),
        roughness: clamp01(0.76 + (1 - ripple) * 0.14 - sparkle * 1.5),
        ao: clamp01(0.78 + height * 0.22),
      };
    }

    case 'water': {
      const waveA = Math.sin((u * 3 + v * 2 + fbmLow * 0.9) * Math.PI * 2) * 0.5 + 0.5;
      const waveB = Math.sin((u * -2 + v * 4 + fbmMid * 0.8) * Math.PI * 2) * 0.5 + 0.5;
      const caustic = smoothstep(0.58, 0.92, waveA * 0.55 + waveB * 0.45);
      const height = waveA * 0.45 + waveB * 0.4 + fbmFine * 0.15;
      return {
        height,
        r: clamp01(tr * (0.85 + caustic * 0.18)),
        g: clamp01(tg * (0.9 + caustic * 0.12)),
        b: clamp01(tb * (0.94 + caustic * 0.08)),
        roughness: clamp01(0.08 + (1 - caustic) * 0.14),
        ao: clamp01(0.88 + height * 0.12),
      };
    }

    case 'brick': {
      const rows = 4;
      const cols = 4;
      const gy = v * rows;
      const row = Math.floor(gy);
      const gx = u * cols + (row % 2) * 0.5;
      const col = Math.floor(gx);
      const fx = gx - col;
      const fy = gy - row;
      const mortar = smoothstep(0.04, 0.12, Math.min(fx, 1 - fx, fy, 1 - fy));
      const brickTint = 0.84 + hash2D(col % cols, row % rows, seed + 13) * 0.16;
      const height = mortar * (0.62 + fbmMid * 0.28 + fbmFine * 0.1);
      const shade = lerp(0.72, brickTint * (0.88 + fbmFine * 0.12), mortar);
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade),
        b: clamp01(tb * shade),
        roughness: clamp01(lerp(0.95, 0.78 + fbmFine * 0.14, mortar)),
        ao: clamp01(lerp(0.46, 0.94, mortar)),
      };
    }

    case 'quartz': {
      const vein = smoothstep(0.32, 0.72, Math.abs(Math.sin((u * 2 + v * 2 + fbmLow * 1.8) * Math.PI)));
      const height = 0.55 + vein * 0.25 + fbmFine * 0.2;
      const shade = 0.88 + vein * 0.12;
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade),
        b: clamp01(tb * shade),
        roughness: clamp01(0.22 + (1 - vein) * 0.2),
        ao: clamp01(0.82 + height * 0.18),
      };
    }

    case 'metal': {
      const brushed = periodicNoise(u, v * 4, 16, seed + 71);
      const panelEdge = smoothstep(0.015, 0.045, Math.min(u, 1 - u, v, 1 - v));
      const height = panelEdge * (0.55 + brushed * 0.3 + fbmFine * 0.15);
      const shade = lerp(0.68, 0.88 + brushed * 0.14, panelEdge);
      return {
        height,
        r: clamp01(tr * shade),
        g: clamp01(tg * shade),
        b: clamp01(tb * shade),
        roughness: clamp01(lerp(0.55, 0.24 + (1 - brushed) * 0.18, panelEdge)),
        ao: clamp01(lerp(0.5, 0.96, panelEdge)),
      };
    }
  }
}

function configureTexture(
  texture: THREE.DataTexture,
  colorSpace: THREE.ColorSpace,
  repeat: readonly [number, number],
  anisotropy: number,
): THREE.DataTexture {
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(maxSupportedAnisotropy, Math.max(1, anisotropy));
  texture.needsUpdate = true;
  return texture;
}

function generatePbrTextureSet(
  kind: PbrSurfaceKind,
  resolution: number,
  anisotropy: number,
  includeDetailMaps: boolean,
): PbrTextureSet {
  const pixelCount = resolution * resolution;
  const albedoData = new Uint8Array(pixelCount * 4);
  const normalData = includeDetailMaps ? new Uint8Array(pixelCount * 4) : null;
  const roughnessData = includeDetailMaps ? new Uint8Array(pixelCount * 4) : null;
  const aoData = includeDetailMaps ? new Uint8Array(pixelCount * 4) : null;
  const heights = includeDetailMaps ? new Float32Array(pixelCount) : null;

  const seed = kind.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 17);
  const preset = SURFACE_PBR_PRESETS[kind];

  for (let y = 0; y < resolution; y += 1) {
    const v = y / resolution;
    for (let x = 0; x < resolution; x += 1) {
      const u = x / resolution;
      const idx = y * resolution + x;
      const sample = sampleSurface(kind, u, v, seed);

      const offset = idx * 4;
      albedoData[offset] = Math.round(sample.r * 255);
      albedoData[offset + 1] = Math.round(sample.g * 255);
      albedoData[offset + 2] = Math.round(sample.b * 255);
      albedoData[offset + 3] = 255;

      if (includeDetailMaps && heights && roughnessData && aoData) {
        heights[idx] = sample.height;

        const roughByte = Math.round(sample.roughness * 255);
        roughnessData[offset] = roughByte;
        roughnessData[offset + 1] = roughByte;
        roughnessData[offset + 2] = roughByte;
        roughnessData[offset + 3] = 255;

        const aoByte = Math.round(sample.ao * 255);
        aoData[offset] = aoByte;
        aoData[offset + 1] = aoByte;
        aoData[offset + 2] = aoByte;
        aoData[offset + 3] = 255;
      }
    }
  }

  let normalMap: THREE.DataTexture | null = null;
  let roughnessMap: THREE.DataTexture | null = null;
  let aoMap: THREE.DataTexture | null = null;

  if (includeDetailMaps && heights && normalData && roughnessData && aoData) {
    // Wrap-around central difference tangent normal calculation
    const strength = Math.max(1.5, preset.normalScale * 4.5);
    for (let y = 0; y < resolution; y += 1) {
      const yPrev = (y - 1 + resolution) % resolution;
      const yNext = (y + 1) % resolution;
      for (let x = 0; x < resolution; x += 1) {
        const xPrev = (x - 1 + resolution) % resolution;
        const xNext = (x + 1) % resolution;

        const hL = heights[y * resolution + xPrev]!;
        const hR = heights[y * resolution + xNext]!;
        const hD = heights[yPrev * resolution + x]!;
        const hU = heights[yNext * resolution + x]!;

        const dx = (hL - hR) * strength;
        const dy = (hD - hU) * strength;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);

        const offset = (y * resolution + x) * 4;
        normalData[offset] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
        normalData[offset + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
        normalData[offset + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
        normalData[offset + 3] = 255;
      }
    }

    normalMap = configureTexture(
      new THREE.DataTexture(normalData, resolution, resolution, THREE.RGBAFormat),
      THREE.NoColorSpace,
      preset.repeat,
      anisotropy,
    );
    roughnessMap = configureTexture(
      new THREE.DataTexture(roughnessData, resolution, resolution, THREE.RGBAFormat),
      THREE.NoColorSpace,
      preset.repeat,
      anisotropy,
    );
    aoMap = configureTexture(
      new THREE.DataTexture(aoData, resolution, resolution, THREE.RGBAFormat),
      THREE.NoColorSpace,
      preset.repeat,
      anisotropy,
    );
  }

  const albedoMap = configureTexture(
    new THREE.DataTexture(albedoData, resolution, resolution, THREE.RGBAFormat),
    THREE.SRGBColorSpace,
    preset.repeat,
    anisotropy,
  );

  return {
    kind,
    resolution,
    includeDetailMaps,
    albedoMap,
    normalMap,
    roughnessMap,
    aoMap,
  };
}

function disposeTextureSet(set: PbrTextureSet): void {
  set.albedoMap.dispose();
  set.normalMap?.dispose();
  set.roughnessMap?.dispose();
  set.aoMap?.dispose();
}

function updateTextureAnisotropy(texture: THREE.DataTexture | null, anisotropy: number): void {
  if (!texture || texture.anisotropy === anisotropy) return;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
}

export function acquirePbrTextureSet(
  kind: PbrSurfaceKind,
  requestedSize?: number,
  requestedAnisotropy?: number,
  includeDetailMaps?: boolean,
  qualityTier: QualityTier = activeQualityTier,
): {
  set: PbrTextureSet;
  retain: () => void;
  release: () => void;
} {
  const resolution = normalizePbrResolution(requestedSize ?? DEFAULT_RESOLUTION, qualityTier);
  const qualityDefaults = getQualitySettings(qualityTier);
  const withDetails =
    includeDetailMaps ??
    (qualityDefaults.enableNormalMaps || qualityDefaults.enableAoRoughnessMaps);
  const anisotropy = Math.min(
    maxSupportedAnisotropy,
    Math.max(1, requestedAnisotropy ?? qualityDefaults.anisotropy),
  );
  const cacheKey = `${kind}:${resolution}:${withDetails ? 'full' : 'albedo'}`;

  let entry = textureSetCache.get(cacheKey);
  if (!entry) {
    entry = {
      set: generatePbrTextureSet(kind, resolution, anisotropy, withDetails),
      references: 0,
    };
    textureSetCache.set(cacheKey, entry);
  } else if (entry.set.albedoMap.anisotropy !== anisotropy) {
    updateTextureAnisotropy(entry.set.albedoMap, anisotropy);
    updateTextureAnisotropy(entry.set.normalMap, anisotropy);
    updateTextureAnisotropy(entry.set.roughnessMap, anisotropy);
    updateTextureAnisotropy(entry.set.aoMap, anisotropy);
  }

  return {
    set: entry.set,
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
        disposeTextureSet(entry!.set);
        textureSetCache.delete(cacheKey);
      }, 0);
    },
  };
}

export function createFallbackPbrMaterial(
  color: THREE.ColorRepresentation = '#FFFFFF',
  roughness = 0.85,
  metalness = 0,
  options?: Pick<PbrMaterialOptions, 'transparent' | 'opacity' | 'side'>,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
    side: options?.side ?? THREE.FrontSide,
  });
}

export function createPbrMaterial(
  options: PbrMaterialOptions,
  textureSet?: PbrTextureSet,
): THREE.MeshStandardMaterial {
  const preset = SURFACE_PBR_PRESETS[options.kind];
  const qualityDefaults = getQualitySettings(activeQualityTier);
  const enableNormal = options.enableNormalMap ?? qualityDefaults.enableNormalMaps;
  const enableAoRoughness = options.enableAoRoughnessMaps ?? qualityDefaults.enableAoRoughnessMaps;

  // Existing callers sometimes pass roughness = 1 as a legacy placeholder;
  // honor explicit non-1 overrides, otherwise apply the calibrated preset.
  const resolvedRoughness =
    options.roughness !== undefined && options.roughness < 0.99
      ? options.roughness
      : preset.roughness;
  const resolvedMetalness =
    options.metalness !== undefined && options.metalness > 0
      ? options.metalness
      : preset.metalness;

  if (options.lightweightFallback || !textureSet) {
    return createFallbackPbrMaterial(
      options.color ?? '#FFFFFF',
      resolvedRoughness,
      resolvedMetalness,
      options,
    );
  }

  const normalScaleValue = options.normalScale ?? preset.normalScale;
  const material = new THREE.MeshStandardMaterial({
    color: options.color ?? '#FFFFFF',
    map: textureSet.albedoMap,
    normalMap: enableNormal ? textureSet.normalMap : null,
    normalScale: new THREE.Vector2(normalScaleValue, normalScaleValue),
    roughnessMap: enableAoRoughness ? textureSet.roughnessMap : null,
    roughness: resolvedRoughness,
    metalness: resolvedMetalness,
    aoMap: enableAoRoughness ? textureSet.aoMap : null,
    aoMapIntensity: options.aoMapIntensity ?? preset.aoMapIntensity,
    envMapIntensity: options.envMapIntensity ?? preset.envMapIntensity,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
  });

  return material;
}

export function usePbrMaterial(options: PbrMaterialOptions): THREE.MeshStandardMaterial {
  const qualityCtx = useQualityTierContext();
  const effectiveTier = qualityCtx?.quality ?? activeQualityTier;
  const qualityDefaults = getQualitySettings(effectiveTier);
  const resolution = normalizePbrResolution(options.resolution, effectiveTier);
  const enableNormalMap = options.enableNormalMap ?? qualityDefaults.enableNormalMaps;
  const enableAoRoughnessMaps =
    options.enableAoRoughnessMaps ?? qualityDefaults.enableAoRoughnessMaps;
  const includeDetailMaps = enableNormalMap || enableAoRoughnessMaps;
  const resolvedAnisotropy = Math.min(
    qualityCtx?.maxAnisotropy ?? maxSupportedAnisotropy,
    Math.max(1, options.anisotropy ?? qualityDefaults.anisotropy),
  );

  const acquired = useMemo(() => {
    if (options.lightweightFallback) {
      return null;
    }
    try {
      return acquirePbrTextureSet(
        options.kind,
        resolution,
        resolvedAnisotropy,
        includeDetailMaps,
        effectiveTier,
      );
    } catch {
      return null;
    }
  }, [
    effectiveTier,
    includeDetailMaps,
    options.kind,
    options.lightweightFallback,
    resolution,
    resolvedAnisotropy,
  ]);

  const material = useMemo(() => {
    return createPbrMaterial(
      {
        ...options,
        enableNormalMap,
        enableAoRoughnessMaps,
      },
      acquired?.set,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    acquired,
    enableAoRoughnessMaps,
    enableNormalMap,
    options.aoMapIntensity,
    options.color,
    options.envMapIntensity,
    options.kind,
    options.lightweightFallback,
    options.metalness,
    options.normalScale,
    options.opacity,
    options.roughness,
    options.side,
    options.transparent,
  ]);

  useEffect(() => {
    acquired?.retain();
    return () => {
      material.dispose();
      acquired?.release();
    };
  }, [acquired, material]);

  return material;
}

export function clearPbrTextureCache(): void {
  for (const entry of textureSetCache.values()) {
    if (entry.disposeTimer !== undefined) {
      clearTimeout(entry.disposeTimer);
    }
    disposeTextureSet(entry.set);
  }
  textureSetCache.clear();
}

export function getPbrTextureCacheSize(): number {
  return textureSetCache.size;
}
