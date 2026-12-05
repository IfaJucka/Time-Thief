import type * as THREE from 'three';
import {
  usePbrMaterial,
  type PbrSurfaceKind,
} from './pbrMaterialLibrary';

export type SurfaceKind = PbrSurfaceKind;

/**
 * Backward-compatible hook wrapping the centralized PBR Material Library.
 * Existing callers automatically upgrade from 16x16 nearest-filtered blocks
 * to mipmapped, anisotropic PBR materials with normal, roughness, and AO maps.
 */
export function useProceduralMaterial(
  kind: SurfaceKind,
  color: THREE.ColorRepresentation,
  size: number,
  roughness: number,
  metalness = 0,
): THREE.MeshStandardMaterial {
  return usePbrMaterial({
    kind,
    color,
    resolution: size,
    roughness,
    metalness,
  });
}
