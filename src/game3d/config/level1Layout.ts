import type { BrokenBridgeObjectId, WorldLayout, WorldPosition } from '../../shared';
import { DEFAULT_INTERACTION_RADIUS, MVP_LEVEL_ID } from '../../shared';

export interface CircleColliderDimensions {
  shape: 'circle';
  radius: number;
}

export interface BoxColliderDimensions {
  shape: 'box';
  width: number;
  depth: number;
}

export type ObjectColliderDimensions =
  | CircleColliderDimensions
  | BoxColliderDimensions;

export interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Level1LayoutConfig {
  worldBounds: Rect2D;
  westBankBounds: Rect2D;
  eastBankBounds: Rect2D;
  bridgeRect: Rect2D;
  playerRadius: number;
  objects: Record<BrokenBridgeObjectId, ObjectColliderDimensions>;
}

/**
 * 3D-only spatial dimensions for Level 1 (The Broken Bridge).
 * Interactive object coordinates come from GameSessionState (WorldObject.position / WorldLayout),
 * never duplicated here.
 */
export const LEVEL1_LAYOUT_CONFIG: Level1LayoutConfig = {
  worldBounds: { minX: -20, maxX: 20, minZ: -14, maxZ: 14 },
  westBankBounds: { minX: -20, maxX: -2, minZ: -14, maxZ: 14 },
  eastBankBounds: { minX: 2, maxX: 20, minZ: -14, maxZ: 14 },
  bridgeRect: { minX: -2.6, maxX: 2.6, minZ: -1.6, maxZ: 1.6 },
  playerRadius: 0.45,
  objects: {
    'mature-tree': { shape: 'circle', radius: 1.05 },
    'seed-plot': { shape: 'circle', radius: 0.65 },
    'river-bridge': { shape: 'box', width: 5.2, depth: 3.2 },
    'chrono-anchor': { shape: 'circle', radius: 0.9 },
  },
};

/**
 * Proposed Level 1 layout coordinates for Member C's LevelDefinition.
 * Used by devMockBridge in standalone 3D dev mode; replaced by real state when logic attaches.
 */
export const LEVEL1_PROPOSED_LAYOUT: WorldLayout = {
  levelId: MVP_LEVEL_ID,
  playerSpawn: { x: -8, y: 0, z: 2.5 },
  safeWestBankAnchor: { x: -4.5, y: 0, z: 0 },
  safeEastBankAnchor: { x: 4.5, y: 0, z: 0 },
  riverCenterX: 0,
  riverWidth: 4,
  landmarks: [
    {
      id: 'west-ruins-arch',
      label: 'Collapsed Stone Arch',
      position: { x: -13, y: 0, z: -6 },
      description: 'Ancient masonry marking the old kingdom approach.',
    },
    {
      id: 'east-sanctuary-pedestal',
      label: 'East Bank Sanctuary',
      position: { x: 13, y: 0, z: 4.5 },
      description: 'Overgrown stone clearing overlooking the river chasm.',
    },
  ],
};

/**
 * Proposed Level 1 object world positions for Member C's LevelDefinition.
 * Only used by devMockBridge until Member C provides canonical WorldObject positions.
 */
export const LEVEL1_PROPOSED_OBJECT_POSITIONS: Record<
  BrokenBridgeObjectId,
  WorldPosition
> = {
  'mature-tree': { x: -9.5, y: 0, z: -4.5 },
  'seed-plot': { x: -3.5, y: 0, z: -2.4 },
  'river-bridge': { x: 0, y: 0, z: 0 },
  'chrono-anchor': { x: 9.5, y: 0, z: 0 },
};

export const LEVEL1_PROPOSED_INTERACTION_RADIUS = DEFAULT_INTERACTION_RADIUS;

export interface LayoutValidationResult {
  valid: boolean;
  errors: string[];
}

function isPointInsideRect(point: WorldPosition, rect: Rect2D, margin = 0): boolean {
  return (
    point.x >= rect.minX + margin &&
    point.x <= rect.maxX - margin &&
    point.z >= rect.minZ + margin &&
    point.z <= rect.maxZ - margin
  );
}

function getColliderRadius(dim: ObjectColliderDimensions): number {
  return dim.shape === 'circle' ? dim.radius : Math.max(dim.width, dim.depth) * 0.5;
}

/**
 * Unit-testable sanity check ensuring spawn, anchors, bridge, and props fit consistently.
 */
export function validateLevel1Layout(
  layout: WorldLayout,
  objectPositions: Record<BrokenBridgeObjectId, WorldPosition>,
  config: Level1LayoutConfig,
): LayoutValidationResult {
  const errors: string[] = [];
  const riverHalf = layout.riverWidth / 2;
  const riverMinX = layout.riverCenterX - riverHalf;
  const riverMaxX = layout.riverCenterX + riverHalf;

  if (!isPointInsideRect(layout.playerSpawn, config.worldBounds, config.playerRadius)) {
    errors.push('playerSpawn is outside worldBounds.');
  }

  if (
    layout.playerSpawn.x >= riverMinX - config.playerRadius &&
    layout.playerSpawn.x <= riverMaxX + config.playerRadius
  ) {
    errors.push('playerSpawn overlaps the river band.');
  }

  if (
    !isPointInsideRect(
      layout.safeWestBankAnchor,
      config.westBankBounds,
      config.playerRadius,
    )
  ) {
    errors.push('safeWestBankAnchor is not safely inside westBankBounds.');
  }

  if (
    !isPointInsideRect(
      layout.safeEastBankAnchor,
      config.eastBankBounds,
      config.playerRadius,
    )
  ) {
    errors.push('safeEastBankAnchor is not safely inside eastBankBounds.');
  }

  if (config.bridgeRect.minX > riverMinX || config.bridgeRect.maxX < riverMaxX) {
    errors.push('bridgeRect does not fully span the river width.');
  }

  if (!isPointInsideRect(objectPositions['mature-tree'], config.westBankBounds, 0.5)) {
    errors.push('mature-tree must sit on the West Bank.');
  }

  if (!isPointInsideRect(objectPositions['seed-plot'], config.westBankBounds, 0.4)) {
    errors.push('seed-plot must sit on the West Bank.');
  }

  if (!isPointInsideRect(objectPositions['chrono-anchor'], config.eastBankBounds, 0.5)) {
    errors.push('chrono-anchor must sit on the East Bank.');
  }

  const bridgePos = objectPositions['river-bridge'];
  if (bridgePos.x < riverMinX || bridgePos.x > riverMaxX) {
    errors.push('river-bridge position must lie within the river band.');
  }

  const solidIds: readonly BrokenBridgeObjectId[] = ['mature-tree', 'chrono-anchor'];
  const checkPoints: ReadonlyArray<{ label: string; pos: WorldPosition }> = [
    { label: 'playerSpawn', pos: layout.playerSpawn },
    { label: 'safeWestBankAnchor', pos: layout.safeWestBankAnchor },
    { label: 'safeEastBankAnchor', pos: layout.safeEastBankAnchor },
  ];

  for (const id of solidIds) {
    const objPos = objectPositions[id];
    const minDist = getColliderRadius(config.objects[id]) + config.playerRadius;
    for (const check of checkPoints) {
      const dist = Math.hypot(check.pos.x - objPos.x, check.pos.z - objPos.z);
      if (dist < minDist) {
        errors.push(`${check.label} overlaps solid object ${id}.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
