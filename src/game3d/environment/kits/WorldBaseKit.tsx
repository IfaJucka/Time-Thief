import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { PropScatter, type PropScatterStyle } from './PropScatter';
import { TerrainFeatureRenderer } from './TerrainFeatureRenderer';
import type { WorldKitProps } from './types';

export function WorldBaseKit({
  era,
  visualConfig,
  level,
  visualDef,
  style,
}: WorldKitProps & { style: PropScatterStyle }) {
  const resources = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(
      visualDef.bounds.maxX - visualDef.bounds.minX,
      visualDef.bounds.maxZ - visualDef.bounds.minZ,
    );
    const material = new THREE.MeshStandardMaterial({
      color: visualConfig.groundColor,
      roughness: 0.96,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    return { geometry, material };
  }, [
    visualConfig.groundColor,
    visualDef.bounds.maxX,
    visualDef.bounds.maxZ,
    visualDef.bounds.minX,
    visualDef.bounds.minZ,
  ]);

  useEffect(() => {
    return () => {
      resources.geometry.dispose();
      resources.material.dispose();
    };
  }, [resources]);

  const centerX = (visualDef.bounds.minX + visualDef.bounds.maxX) * 0.5;
  const centerZ = (visualDef.bounds.minZ + visualDef.bounds.maxZ) * 0.5;

  return (
    <group name={`${style}-world-${visualDef.levelNumber}`}>
      <mesh
        geometry={resources.geometry}
        material={resources.material}
        position={[centerX, -0.04, centerZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      />
      <TerrainFeatureRenderer
        visualDef={visualDef}
        level={level}
        era={era}
        visualConfig={visualConfig}
      />
      <PropScatter
        bounds={visualDef.bounds}
        era={era}
        style={style}
        visualConfig={visualConfig}
      />
    </group>
  );
}
