import { useEffect } from 'react';
import * as THREE from 'three';
import { useProceduralMaterial } from '../../materials/proceduralTextures';
import { TimeProps } from './TimeProps';
import { PropScatter, type PropScatterStyle } from './PropScatter';
import { TerrainFeatureRenderer } from './TerrainFeatureRenderer';
import { VoxelTerrain } from './VoxelTerrain';
import type { WorldKitProps } from './types';

function SunkenWater({
  bounds,
  color,
}: {
  bounds: WorldKitProps['visualDef']['bounds'];
  color: string;
}) {
  const material = useProceduralMaterial('water', color, 16, 1);
  useEffect(() => {
    material.transparent = true;
    material.opacity = 0.38;
    material.depthWrite = false;
    material.side = THREE.DoubleSide;
  }, [material]);

  return (
    <mesh
      position={[(bounds.minX + bounds.maxX) / 2, 0.025, (bounds.minZ + bounds.maxZ) / 2]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

export function WorldBaseKit({
  era,
  visualConfig,
  level,
  visualDef,
  style,
  quality,
}: WorldKitProps & { style: PropScatterStyle }) {
  return (
    <group name={`${style}-world-${visualDef.levelNumber}`}>
      <VoxelTerrain
        bounds={visualDef.bounds}
        level={level}
        visualConfig={visualConfig}
        quality={quality}
      />
      <TimeProps
        bounds={visualDef.bounds}
        era={era}
        level={level}
        quality={quality}
        worldId={level.worldId}
        levelOne={level.worldId === 'world-1' && visualDef.levelNumber === 1}
      />
      {level.worldId === 'world-3' && (
        <SunkenWater bounds={visualDef.bounds} color={visualConfig.waterColor} />
      )}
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
