import { ContinuousTerrain } from './ContinuousTerrain';
import { PropScatter, type PropScatterStyle } from './PropScatter';
import { RealisticWater } from './RealisticWater';
import { TerrainFeatureRenderer } from './TerrainFeatureRenderer';
import { TimeProps } from './TimeProps';
import type { WorldKitProps } from './types';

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
      <ContinuousTerrain
        bounds={visualDef.bounds}
        level={level}
        visualConfig={visualConfig}
        quality={quality}
        era={era}
        terrainFeatures={visualDef.terrainFeatures}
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
        <RealisticWater
          position={[
            (visualDef.bounds.minX + visualDef.bounds.maxX) * 0.5,
            0.08,
            (visualDef.bounds.minZ + visualDef.bounds.maxZ) * 0.5,
          ]}
          width={visualDef.bounds.maxX - visualDef.bounds.minX + 16}
          depth={visualDef.bounds.maxZ - visualDef.bounds.minZ + 16}
          visualConfig={visualConfig}
          quality={quality}
          opacity={0.34}
          name="sunken-era-ocean-surface"
        />
      )}
      <TerrainFeatureRenderer
        visualDef={visualDef}
        level={level}
        era={era}
        visualConfig={visualConfig}
        quality={quality}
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
