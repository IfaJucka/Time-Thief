import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getQualitySettings } from '../../config/quality';
import { useProceduralMaterial } from '../../materials/proceduralTextures';
import { PropScatter, type PropScatterStyle } from './PropScatter';
import { TerrainFeatureRenderer } from './TerrainFeatureRenderer';
import type { WorldKitProps } from './types';

export function WorldBaseKit({
  era,
  visualConfig,
  level,
  visualDef,
  style,
  quality,
}: WorldKitProps & { style: PropScatterStyle }) {
  const groundMaterial = useProceduralMaterial(
    style === 'coral' ? 'sand' : style === 'city' || style === 'future' ? 'stone' : 'grass',
    visualConfig.groundColor,
    getQualitySettings(quality).textureSize,
    style === 'future' ? 0.62 : 0.94,
    style === 'future' ? 0.25 : 0,
  );
  const resources = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(
      visualDef.bounds.maxX - visualDef.bounds.minX,
      visualDef.bounds.maxZ - visualDef.bounds.minZ,
      48,
      48,
    );
    return { geometry };
  }, [
    visualDef.bounds.maxX,
    visualDef.bounds.maxZ,
    visualDef.bounds.minX,
    visualDef.bounds.minZ,
  ]);

  useEffect(() => {
    return () => {
      resources.geometry.dispose();
    };
  }, [resources]);

  const centerX = (visualDef.bounds.minX + visualDef.bounds.maxX) * 0.5;
  const centerZ = (visualDef.bounds.minZ + visualDef.bounds.maxZ) * 0.5;

  return (
    <group name={`${style}-world-${visualDef.levelNumber}`}>
      <mesh
        geometry={resources.geometry}
        material={groundMaterial}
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
        level={level}
        quality={quality}
      />
    </group>
  );
}
