import type { WorldId, WorldObjectType, WorldPosition } from '../../shared';

export interface LevelVisualBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type LevelVisualCollider =
  | { kind: 'circle'; radius: number }
  | { kind: 'box'; width: number; depth: number };

export interface LevelVisualObject {
  id: string;
  type: WorldObjectType;
  position: WorldPosition;
  collider: LevelVisualCollider;
}

export interface LevelTerrainFeature {
  id: string;
  kind: 'water-band' | 'gap' | 'platform';
  bounds: LevelVisualBounds;
  stateObjectId?: string;
  walkableBounds?: LevelVisualBounds;
}

export interface LevelVisualDef {
  id: string;
  levelNumber: number;
  worldId: WorldId;
  title: string;
  status: 'CANONICAL' | 'PROPOSED';
  spawn: WorldPosition;
  bounds: LevelVisualBounds;
  playerRadius: number;
  objects: readonly LevelVisualObject[];
  terrainFeatures?: readonly LevelTerrainFeature[];
}

type ObjectDescriptor = readonly [id: string, type: WorldObjectType];

export function placeObject(
  id: string,
  type: WorldObjectType,
  x: number,
  z: number,
  customCollider?: LevelVisualCollider,
): LevelVisualObject {
  const collider: LevelVisualCollider =
    customCollider ??
    (type === 'TREE' || type === 'SEED' || type === 'ENERGY_WELL'
      ? { kind: 'circle', radius: type === 'TREE' ? 0.8 : 0.55 }
      : { kind: 'box', width: 1.6, depth: 1.6 });
  return { id, type, position: { x, y: 0, z }, collider };
}

export function arrangeObjects(
  descriptors: readonly ObjectDescriptor[],
  startX = -11,
  z = 0,
): LevelVisualObject[] {
  return descriptors.map(([id, type], index) => {
    const position = { x: startX + index * 3, y: 0, z };
    const collider: LevelVisualCollider =
      type === 'TREE' || type === 'SEED' || type === 'ENERGY_WELL'
        ? { kind: 'circle', radius: type === 'TREE' ? 0.8 : 0.55 }
        : { kind: 'box', width: 1.6, depth: 1.6 };
    return { id, type, position, collider };
  });
}

export function isInsideBounds(
  position: WorldPosition,
  bounds: LevelVisualBounds,
): boolean {
  return (
    position.x >= bounds.minX &&
    position.x <= bounds.maxX &&
    position.z >= bounds.minZ &&
    position.z <= bounds.maxZ
  );
}
