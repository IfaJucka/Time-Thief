import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveEffectiveQualityTier } from '../config/qualityContext';
import {
  acquirePbrTextureSet,
  clearPbrTextureCache,
  createFallbackPbrMaterial,
  createPbrMaterial,
  getActivePbrQualityTier,
  getPbrTextureCacheSize,
  normalizePbrResolution,
  setActivePbrQualityTier,
  SURFACE_PBR_PRESETS,
  type PbrSurfaceKind,
} from '../materials/pbrMaterialLibrary';

describe('pbrMaterialLibrary', () => {
  afterEach(() => {
    clearPbrTextureCache();
    setActivePbrQualityTier('medium', 8);
  });

  it('generates mipmapped, anisotropic PBR texture sets with proper color spaces', () => {
    setActivePbrQualityTier('medium', 8);
    const { set, retain, release } = acquirePbrTextureSet('stone', 128, 4, true, 'medium');
    retain();

    expect(set.resolution).toBe(128);
    expect(set.includeDetailMaps).toBe(true);
    expect(set.albedoMap.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(set.normalMap).not.toBeNull();
    expect(set.roughnessMap).not.toBeNull();
    expect(set.aoMap).not.toBeNull();
    expect(set.normalMap!.colorSpace).toBe(THREE.NoColorSpace);
    expect(set.roughnessMap!.colorSpace).toBe(THREE.NoColorSpace);
    expect(set.aoMap!.colorSpace).toBe(THREE.NoColorSpace);

    for (const tex of [set.albedoMap, set.normalMap!, set.roughnessMap!, set.aoMap!]) {
      expect(tex.generateMipmaps).toBe(true);
      expect(tex.minFilter).toBe(THREE.LinearMipmapLinearFilter);
      expect(tex.magFilter).toBe(THREE.LinearFilter);
      expect(tex.anisotropy).toBe(4);
      expect(tex.wrapS).toBe(THREE.RepeatWrapping);
      expect(tex.wrapT).toBe(THREE.RepeatWrapping);
    }

    release();
  });

  it('skips normal, roughness, and AO texture generation on LOW quality', () => {
    setActivePbrQualityTier('low', 8);
    const { set, retain, release } = acquirePbrTextureSet('grass-top', 16, undefined, undefined, 'low');
    retain();

    expect(set.resolution).toBe(128);
    expect(set.includeDetailMaps).toBe(false);
    expect(set.albedoMap).toBeInstanceOf(THREE.DataTexture);
    expect(set.normalMap).toBeNull();
    expect(set.roughnessMap).toBeNull();
    expect(set.aoMap).toBeNull();

    const mat = createPbrMaterial({ kind: 'grass-top', color: '#FFFFFF' }, set);
    expect(mat.map).toBe(set.albedoMap);
    expect(mat.normalMap).toBeNull();
    expect(mat.roughnessMap).toBeNull();
    expect(mat.aoMap).toBeNull();
    mat.dispose();
    release();
  });

  it('updates anisotropy on cached textures with needsUpdate without regenerating entries', () => {
    setActivePbrQualityTier('medium', 8);
    const first = acquirePbrTextureSet('bark', 256, 2, true, 'medium');
    first.retain();
    const versionBefore = first.set.albedoMap.version;

    const second = acquirePbrTextureSet('bark', 256, 8, true, 'medium');
    second.retain();

    expect(second.set).toBe(first.set);
    expect(getPbrTextureCacheSize()).toBe(1);
    expect(second.set.albedoMap.anisotropy).toBe(8);
    expect(second.set.albedoMap.version).toBeGreaterThan(versionBefore);
    expect(second.set.normalMap!.anisotropy).toBe(8);

    first.release();
    second.release();
  });

  it('resolves quality-tier updates cleanly and upgrades legacy 16px requests', () => {
    expect(resolveEffectiveQualityTier({ quality: 'high', maxAnisotropy: 8 }, 'low')).toBe('high');
    expect(resolveEffectiveQualityTier(null, 'low')).toBe('low');

    setActivePbrQualityTier('high', 8);
    expect(getActivePbrQualityTier()).toBe('high');
    expect(normalizePbrResolution(16)).toBe(512);
    expect(normalizePbrResolution(16, 'low')).toBe(128);
    expect(normalizePbrResolution(16, 'medium')).toBe(256);
  });

  it('creates PBR materials with full maps on medium/high and supports lightweight fallback', () => {
    setActivePbrQualityTier('medium', 8);
    const kinds: PbrSurfaceKind[] = ['grass-top', 'wood', 'metal', 'water', 'quartz'];
    for (const kind of kinds) {
      const { set, retain, release } = acquirePbrTextureSet(kind, 128, 4, true, 'medium');
      retain();
      const mat = createPbrMaterial({ kind, color: '#FFFFFF' }, set);
      expect(mat.map).toBe(set.albedoMap);
      expect(mat.normalMap).toBe(set.normalMap);
      expect(mat.roughnessMap).toBe(set.roughnessMap);
      expect(mat.aoMap).toBe(set.aoMap);
      expect(mat.roughness).toBeCloseTo(SURFACE_PBR_PRESETS[kind].roughness, 4);
      expect(mat.metalness).toBeCloseTo(SURFACE_PBR_PRESETS[kind].metalness, 4);
      mat.dispose();
      release();
    }

    const fallback = createFallbackPbrMaterial('#C9954B', 0.8, 0.1);
    expect(fallback.map).toBeNull();
    expect(fallback.normalMap).toBeNull();
    expect(fallback.roughness).toBe(0.8);
    expect(fallback.metalness).toBe(0.1);
    fallback.dispose();
  });
});
