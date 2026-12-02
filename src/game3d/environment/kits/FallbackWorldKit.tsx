import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { DARK_CHRONO_COLORS, type WorldId } from '../../../shared';
import type { WorldKitProps } from './types';

function getWorldAccents(
  worldId: WorldId,
): { readonly primary: string; readonly secondary: string } {
  const accentsByWorld: Record<
    WorldId,
    { readonly primary: string; readonly secondary: string }
  > = DARK_CHRONO_COLORS.WORLD_ACCENTS;
  return accentsByWorld[worldId] ?? DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'];
}

/**
 * Generic fallback kit for Worlds 2-5 or unknown worldIds,
 * styled from DARK_CHRONO_COLORS.WORLD_ACCENTS.
 */
export function FallbackWorldKit({ worldId, visualConfig }: WorldKitProps) {
  const accents = getWorldAccents(worldId);

  const resources = useMemo(() => {
    const groundGeom = new THREE.CylinderGeometry(24, 26, 0.5, 16);
    const pillarGeom = new THREE.BoxGeometry(0.9, 2.8, 0.9);
    const groundMat = new THREE.MeshStandardMaterial({
      color: visualConfig.groundColor,
      roughness: 0.92,
      flatShading: true,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: accents.primary,
      roughness: 0.75,
      flatShading: true,
    });
    return { groundGeom, pillarGeom, groundMat, pillarMat };
  }, [accents.primary, visualConfig.groundColor]);

  useEffect(() => {
    return () => {
      resources.groundGeom.dispose();
      resources.pillarGeom.dispose();
      resources.groundMat.dispose();
      resources.pillarMat.dispose();
    };
  }, [resources]);

  return (
    <group name={`fallback-kit-${worldId}`}>
      <mesh
        geometry={resources.groundGeom}
        material={resources.groundMat}
        position={[0, -0.25, 0]}
        receiveShadow
      />
      <mesh
        geometry={resources.pillarGeom}
        material={resources.pillarMat}
        position={[-6, 1.4, -6]}
        castShadow
      />
      <mesh
        geometry={resources.pillarGeom}
        material={resources.pillarMat}
        position={[6, 1.4, -6]}
        castShadow
      />
    </group>
  );
}
