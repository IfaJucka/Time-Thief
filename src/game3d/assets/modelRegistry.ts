import { useEffect, useState } from 'react';
import { useGLTF } from '@react-three/drei';

export interface ExpectedGlbAssetSpec {
  readonly id: string;
  readonly publicUrl: string;
  readonly diskPath: string;
  readonly description: string;
  readonly requiredClips?: readonly string[];
  readonly recommendedSource: string;
}

export const EXPECTED_GLB_ASSETS = {
  PLAYER_ARIN_VALE: {
    id: 'arin-vale',
    publicUrl: '/assets/models/characters/arin-vale.glb',
    diskPath: 'public/assets/models/characters/arin-vale.glb',
    description: 'Rigged humanoid protagonist Arin Vale (+Z forward, Y-up, meters scale)',
    requiredClips: ['Idle', 'Walk', 'Run', 'Jump', 'Channel'],
    recommendedSource: 'Mixamo / Blender CC0 humanoid rig exported to glTF 2.0 binary (.glb)',
  },
} as const satisfies Record<string, ExpectedGlbAssetSpec>;

const glbAvailabilityCache = new Map<string, boolean>();
const inFlightProbes = new Map<string, Promise<boolean>>();

/**
 * Safely probes whether a local `.glb` binary exists at `url` without triggering
 * Vite SPA HTML-fallback parse errors inside `GLTFLoader`.
 */
export async function probeGlbAsset(url: string): Promise<boolean> {
  const cached = glbAvailabilityCache.get(url);
  if (cached !== undefined) {
    return cached;
  }

  const existing = inFlightProbes.get(url);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    if (typeof fetch !== 'function') {
      glbAvailabilityCache.set(url, false);
      return false;
    }
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Range: 'bytes=0-3' },
      });
      if (!response.ok) {
        glbAvailabilityCache.set(url, false);
        return false;
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) {
        glbAvailabilityCache.set(url, false);
        return false;
      }
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength < 4) {
        glbAvailabilityCache.set(url, false);
        return false;
      }
      const view = new DataView(buffer);
      // glTF 2.0 binary magic header: 'glTF' (0x46546C67 little-endian)
      const isGlb = view.getUint32(0, true) === 0x46546c67;
      glbAvailabilityCache.set(url, isGlb);
      return isGlb;
    } catch {
      glbAvailabilityCache.set(url, false);
      return false;
    } finally {
      inFlightProbes.delete(url);
    }
  })();

  inFlightProbes.set(url, promise);
  return promise;
}

/**
 * React hook returning `true` only once a verified binary `.glb` exists at `url`.
 * Returns `false` when no external model has been placed on disk yet.
 */
export function useOptionalGlbAvailability(url: string): boolean {
  const [available, setAvailable] = useState<boolean>(
    () => glbAvailabilityCache.get(url) ?? false,
  );

  useEffect(() => {
    let active = true;
    const cached = glbAvailabilityCache.get(url);
    if (cached !== undefined) {
      setAvailable(cached);
      return () => {
        active = false;
      };
    }

    void probeGlbAsset(url).then((isAvailable) => {
      if (active) {
        setAvailable(isAvailable);
      }
    });

    return () => {
      active = false;
    };
  }, [url]);

  return available;
}

export function preloadVerifiedGlb(url: string): void {
  if (glbAvailabilityCache.get(url)) {
    useGLTF.preload(url);
  }
}

export function clearGlbProbeCache(): void {
  glbAvailabilityCache.clear();
  inFlightProbes.clear();
}
