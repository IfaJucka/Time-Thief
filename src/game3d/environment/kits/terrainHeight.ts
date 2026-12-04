import type { LevelState, TimelineEra, WorldId, WorldObject, WorldPosition } from '../../../shared';
import { LEVEL1_LAYOUT_CONFIG, LEVEL1_PROPOSED_OBJECT_POSITIONS } from '../../config/level1Layout';
import type { LevelTerrainFeature, LevelVisualBounds, LevelVisualDef } from '../../levels';
import { isTerrainFeatureWalkable } from '../../systems/collision';

export interface TerrainSamplingContext {
  worldId: WorldId;
  bounds: LevelVisualBounds;
  objectPositions: readonly WorldPosition[];
  terrainFeatures?: readonly LevelTerrainFeature[];
  objects?: Record<string, WorldObject>;
  era?: TimelineEra;
  spawn?: WorldPosition;
  anchors?: readonly WorldPosition[];
  levelOne?: boolean;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function fbm2D(x: number, z: number): number {
  const n1 = Math.sin(x * 0.13 + z * 0.07) * Math.cos(z * 0.11 - x * 0.05);
  const n2 = Math.sin(x * 0.29 - z * 0.23 + 1.4) * 0.45;
  const n3 = Math.cos(x * 0.53 + z * 0.47 + 2.7) * 0.2;
  return (n1 + n2 + n3) / 1.65;
}

function ridgedNoise(x: number, z: number): number {
  const r1 = 1 - Math.abs(Math.sin(x * 0.08 + z * 0.05));
  const r2 = 1 - Math.abs(Math.cos(x * 0.15 - z * 0.12 + 0.9));
  return Math.pow(r1 * 0.65 + r2 * 0.35, 1.6);
}

function rectDistance(x: number, z: number, rect: LevelVisualBounds): number {
  const dx = Math.max(rect.minX - x, 0, x - rect.maxX);
  const dz = Math.max(rect.minZ - z, 0, z - rect.maxZ);
  return Math.hypot(dx, dz);
}

/**
 * Legacy integer height helper preserved for existing unit tests.
 */
export function getLevel1TerrainHeight(x: number, z: number): number {
  if (Math.abs(z) <= 2) {
    return 0;
  }

  const bridge = LEVEL1_LAYOUT_CONFIG.bridgeRect;
  if (
    x >= bridge.minX - 0.71 &&
    x <= bridge.maxX + 0.71 &&
    z >= bridge.minZ - 0.71 &&
    z <= bridge.maxZ + 0.71
  ) {
    return 0;
  }

  const footprints = [
    ['mature-tree', LEVEL1_PROPOSED_OBJECT_POSITIONS['mature-tree']],
    ['seed-plot', LEVEL1_PROPOSED_OBJECT_POSITIONS['seed-plot']],
    ['chrono-anchor', LEVEL1_PROPOSED_OBJECT_POSITIONS['chrono-anchor']],
  ] as const;
  if (
    footprints.some(([id, position]) => {
      const collider = LEVEL1_LAYOUT_CONFIG.objects[id];
      const radius =
        collider.shape === 'circle'
          ? collider.radius
          : Math.max(collider.width, collider.depth) / 2;
      return Math.hypot(position.x - x, position.z - z) <= radius + 0.71;
    })
  ) {
    return 0;
  }

  const noise = (Math.sin(x * 0.12 + z * 0.06) + Math.cos(z * 0.14 - x * 0.04) + 2) / 4;
  return Math.round(noise * 2);
}

/**
 * Continuous heightfield function producing natural hills, riverbeds, chasms,
 * flattened playable pads, and surrounding perimeter mountains across all 5 worlds.
 */
export function sampleContinuousTerrainHeight(
  x: number,
  z: number,
  context: TerrainSamplingContext,
): number {
  const { worldId, bounds, objectPositions, terrainFeatures, spawn, anchors } = context;

  // 1. Base rolling hills inside & around playable terrain
  const hillScale =
    worldId === 'world-2'
      ? 0.55 // Fallen City: gentler urban embankments
      : worldId === 'world-3'
        ? 0.95 // Sunken Era: seabed dunes & coral ridges
        : worldId === 'world-4'
          ? 1.15 // Future Collapse: terraced canyons
          : worldId === 'world-5'
            ? 1.1 // Timeless Void: cratered plateau
            : 1.25; // Lost Kingdom: rolling countryside hills

  let hill = (fbm2D(x, z) * 0.5 + 0.5) * 1.45 * hillScale;
  if (worldId === 'world-4') {
    // Subtle terraced megastructure stepping outside paths
    hill = Math.round(hill * 3.0) / 3.0 * 0.65 + hill * 0.35;
  }

  // 2. Surrounding mountain ring outside playable bounds
  const outsideDist = rectDistance(x, z, bounds);
  const mountainWeight = smoothstep(0.5, 16.0, outsideDist);
  const mountainHeight =
    mountainWeight *
    (3.5 + ridgedNoise(x * 0.85, z * 0.85) * (worldId === 'world-2' ? 9.5 : 14.5));

  // 3. Flatten playable corridor, object pads, spawn, and bank anchors smoothly
  let flattenMask = 1.0;

  // Central east-west navigation corridor
  const pathDist = Math.abs(z);
  flattenMask = Math.min(flattenMask, smoothstep(2.0, 5.2, pathDist));

  // Spawn & anchors
  if (spawn) {
    flattenMask = Math.min(
      flattenMask,
      smoothstep(1.6, 4.2, Math.hypot(x - spawn.x, z - spawn.z)),
    );
  }
  if (anchors) {
    for (const anchor of anchors) {
      flattenMask = Math.min(
        flattenMask,
        smoothstep(1.4, 3.8, Math.hypot(x - anchor.x, z - anchor.z)),
      );
    }
  }

  // Interactive object footprints
  for (const pos of objectPositions) {
    flattenMask = Math.min(
      flattenMask,
      smoothstep(1.35, 3.4, Math.hypot(x - pos.x, z - pos.z)),
    );
  }

  if (context.levelOne) {
    const bridge = LEVEL1_LAYOUT_CONFIG.bridgeRect;
    const bridgeDist = rectDistance(x, z, bridge);
    flattenMask = Math.min(flattenMask, smoothstep(0.8, 3.0, bridgeDist));
  }

  let height = hill * flattenMask + mountainHeight;

  // 4. Carve riverbeds, gaps, and sunken features smoothly
  if (terrainFeatures) {
    for (const feature of terrainFeatures) {
      const dist = rectDistance(x, z, feature.bounds);
      if (dist > 2.2) continue;

      if (feature.kind === 'water-band') {
        const halfW = (feature.bounds.maxX - feature.bounds.minX) * 0.5;
        const centerX = (feature.bounds.minX + feature.bounds.maxX) * 0.5;
        const normX = Math.abs(x - centerX) / Math.max(0.5, halfW);
        const zFade = 1 - smoothstep(0.0, 2.0, Math.max(feature.bounds.minZ - z, 0, z - feature.bounds.maxZ));
        const bankCarve = (1 - smoothstep(0.3, 1.15, normX)) * zFade;
        // Smooth U-shaped riverbed down to -1.35m
        height = height * (1 - bankCarve) - 1.35 * bankCarve;
      } else if (feature.kind === 'gap') {
        const gapCarve = 1 - smoothstep(0.0, 1.2, dist);
        height = height * (1 - gapCarve) - 3.2 * gapCarve;
      }
    }
  }

  return height;
}

/**
 * Computes approximate terrain surface normal via central differences.
 */
export function sampleTerrainNormal(
  x: number,
  z: number,
  context: TerrainSamplingContext,
  step = 0.45,
): [number, number, number] {
  const hL = sampleContinuousTerrainHeight(x - step, z, context);
  const hR = sampleContinuousTerrainHeight(x + step, z, context);
  const hD = sampleContinuousTerrainHeight(x, z - step, context);
  const hU = sampleContinuousTerrainHeight(x, z + step, context);
  const nx = hL - hR;
  const ny = 2 * step;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

/**
 * Returns the walkable ground elevation (terrain or walkable bridge/platform deck)
 * for smooth player vertical grounding and jumping.
 */
export function sampleWalkableGroundHeight(
  x: number,
  z: number,
  level: LevelState | null | undefined,
  visualDef: LevelVisualDef,
  era: TimelineEra,
): number {
  const objects = level?.objects ?? {};
  const objectPositions = Object.values(objects).map((obj) => obj.position);

  // Check walkable bridge/platform decks first
  for (const feature of visualDef.terrainFeatures ?? []) {
    const walkable = isTerrainFeatureWalkable(feature, objects, era);
    if (!walkable) continue;

    const deckRect = feature.walkableBounds ?? feature.bounds;
    if (
      x >= deckRect.minX - 0.15 &&
      x <= deckRect.maxX + 0.15 &&
      z >= deckRect.minZ - 0.15 &&
      z <= deckRect.maxZ + 0.15
    ) {
      if (feature.kind === 'water-band') {
        // Gentle arched root/bridge deck spanning the river
        const halfW = Math.max(0.5, (deckRect.maxX - deckRect.minX) * 0.5);
        const cx = (deckRect.minX + deckRect.maxX) * 0.5;
        const t = clamp01(Math.abs(x - cx) / halfW);
        return 0.12 + (1 - t * t) * 0.16;
      }
      return 0.22;
    }
  }

  return sampleContinuousTerrainHeight(x, z, {
    worldId: level?.worldId ?? visualDef.worldId,
    bounds: visualDef.bounds,
    objectPositions:
      objectPositions.length > 0
        ? objectPositions
        : visualDef.objects.map((o) => o.position),
    terrainFeatures: visualDef.terrainFeatures,
    objects,
    era,
    spawn: level?.layout?.playerSpawn ?? visualDef.spawn,
    anchors: level?.layout
      ? [level.layout.safeWestBankAnchor, level.layout.safeEastBankAnchor]
      : undefined,
    levelOne: visualDef.worldId === 'world-1' && visualDef.levelNumber === 1,
  });
}
