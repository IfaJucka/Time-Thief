/**
 * Pure TypeScript 2D spatial collision & safe-position resolution for TIME THIEF.
 * Must NOT import React, Three.js, R3F, Drei, or DOM APIs.
 */

import type {
  BrokenBridgeObjectId,
  GameSessionState,
  WorldPosition,
} from '../../shared';
import type { Level1LayoutConfig, Rect2D } from '../config/level1Layout';

export interface CircleCollider {
  id: string;
  kind: 'circle';
  x: number;
  z: number;
  radius: number;
}

export interface AabbCollider {
  id: string;
  kind: 'aabb';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type Collider2D = CircleCollider | AabbCollider;

export type WorldBounds2D = Rect2D;

const DEFAULT_BOUNDS: WorldBounds2D = {
  minX: -20,
  maxX: 20,
  minZ: -14,
  maxZ: 14,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampToBounds(
  x: number,
  z: number,
  radius: number,
  bounds: WorldBounds2D,
): { x: number; z: number } {
  const minX = bounds.minX + radius;
  const maxX = bounds.maxX - radius;
  const minZ = bounds.minZ + radius;
  const maxZ = bounds.maxZ - radius;
  return {
    x: minX <= maxX ? clamp(x, minX, maxX) : (bounds.minX + bounds.maxX) * 0.5,
    z: minZ <= maxZ ? clamp(z, minZ, maxZ) : (bounds.minZ + bounds.maxZ) * 0.5,
  };
}

function pushOutFromCircle(
  x: number,
  z: number,
  radius: number,
  circle: CircleCollider,
): { x: number; z: number } {
  const dx = x - circle.x;
  const dz = z - circle.z;
  const minDist = radius + circle.radius;
  const distSq = dx * dx + dz * dz;

  if (distSq >= minDist * minDist) {
    return { x, z };
  }

  if (distSq < 1e-10) {
    return { x: circle.x + minDist, z: circle.z };
  }

  const dist = Math.sqrt(distSq);
  const overlap = minDist - dist;
  return {
    x: x + (dx / dist) * overlap,
    z: z + (dz / dist) * overlap,
  };
}

function pushOutFromAabb(
  x: number,
  z: number,
  radius: number,
  box: AabbCollider,
): { x: number; z: number } {
  const closestX = clamp(x, box.minX, box.maxX);
  const closestZ = clamp(z, box.minZ, box.maxZ);
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z };
  }

  // Circle center is outside the box
  if (distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    return {
      x: x + (dx / dist) * overlap,
      z: z + (dz / dist) * overlap,
    };
  }

  // Circle center is inside the box: push out along nearest edge
  const leftPen = x - box.minX;
  const rightPen = box.maxX - x;
  const topPen = z - box.minZ;
  const bottomPen = box.maxZ - z;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) {
    return { x: box.minX - radius, z };
  }
  if (minPen === rightPen) {
    return { x: box.maxX + radius, z };
  }
  if (minPen === topPen) {
    return { x, z: box.minZ - radius };
  }
  return { x, z: box.maxZ + radius };
}

/**
 * Resolves XZ movement against circle/AABB colliders and world bounds with smooth sliding.
 */
export function resolveMovement(
  position: WorldPosition,
  delta: { x: number; z: number },
  radius: number,
  colliders: readonly Collider2D[],
  bounds: WorldBounds2D,
): WorldPosition {
  let nextX = position.x + delta.x;
  let nextZ = position.z + delta.z;

  const clampedInitial = clampToBounds(nextX, nextZ, radius, bounds);
  nextX = clampedInitial.x;
  nextZ = clampedInitial.z;

  // Two projection passes handle corners cleanly without jitter
  for (let pass = 0; pass < 2; pass += 1) {
    for (const collider of colliders) {
      const pushed =
        collider.kind === 'circle'
          ? pushOutFromCircle(nextX, nextZ, radius, collider)
          : pushOutFromAabb(nextX, nextZ, radius, collider);
      nextX = pushed.x;
      nextZ = pushed.z;
    }

    const clamped = clampToBounds(nextX, nextZ, radius, bounds);
    nextX = clamped.x;
    nextZ = clamped.z;
  }

  return {
    x: nextX,
    y: position.y,
    z: nextZ,
  };
}

/**
 * Builds active-era 2D colliders from GameSessionState and 3D layout dimensions.
 * - Solid visible objects become colliders.
 * - River band is blocked unless the bridge object's active-era state has isWalkable === true,
 *   in which case the bridge rectangle remains open for crossing.
 */
export function buildColliders(
  state: GameSessionState,
  layoutConfig: Level1LayoutConfig,
): Collider2D[] {
  const colliders: Collider2D[] = [];
  const activeEra = state.timeline.activeEra;

  for (const obj of Object.values(state.level.objects)) {
    const eraState = obj.statesByEra[activeEra];
    if (!eraState.isVisible || !eraState.isSolid) {
      continue;
    }

    const knownId = obj.id as BrokenBridgeObjectId;
    const dim =
      knownId in layoutConfig.objects ? layoutConfig.objects[knownId] : undefined;

    if (!dim) {
      colliders.push({
        id: obj.id,
        kind: 'circle',
        x: obj.position.x,
        z: obj.position.z,
        radius: 0.75,
      });
      continue;
    }

    if (dim.shape === 'circle') {
      colliders.push({
        id: obj.id,
        kind: 'circle',
        x: obj.position.x,
        z: obj.position.z,
        radius: dim.radius,
      });
    } else {
      const halfW = dim.width * 0.5;
      const halfD = dim.depth * 0.5;
      colliders.push({
        id: obj.id,
        kind: 'aabb',
        minX: obj.position.x - halfW,
        maxX: obj.position.x + halfW,
        minZ: obj.position.z - halfD,
        maxZ: obj.position.z + halfD,
      });
    }
  }

  // River band blocking / bridge opening
  const { riverCenterX, riverWidth } = state.level.layout;
  if (riverWidth > 0) {
    const riverMinX = riverCenterX - riverWidth * 0.5;
    const riverMaxX = riverCenterX + riverWidth * 0.5;
    const bridgeObj =
      state.level.objects['river-bridge'] ??
      Object.values(state.level.objects).find((obj) => obj.type === 'BRIDGE');
    const isBridgeWalkable = bridgeObj
      ? bridgeObj.statesByEra[activeEra].isWalkable
      : false;

    const { worldBounds, bridgeRect } = layoutConfig;
    if (!isBridgeWalkable) {
      colliders.push({
        id: 'river-band-blocked',
        kind: 'aabb',
        minX: riverMinX,
        maxX: riverMaxX,
        minZ: worldBounds.minZ,
        maxZ: worldBounds.maxZ,
      });
    } else {
      // Block river north and south of the walkable bridge rectangle
      if (bridgeRect.minZ > worldBounds.minZ) {
        colliders.push({
          id: 'river-band-north',
          kind: 'aabb',
          minX: riverMinX,
          maxX: riverMaxX,
          minZ: worldBounds.minZ,
          maxZ: bridgeRect.minZ,
        });
      }
      if (bridgeRect.maxZ < worldBounds.maxZ) {
        colliders.push({
          id: 'river-band-south',
          kind: 'aabb',
          minX: riverMinX,
          maxX: riverMaxX,
          minZ: bridgeRect.maxZ,
          maxZ: worldBounds.maxZ,
        });
      }
    }
  }

  return colliders;
}

export function isPositionBlocked(
  position: WorldPosition,
  radius: number,
  colliders: readonly Collider2D[],
  bounds: WorldBounds2D = DEFAULT_BOUNDS,
): boolean {
  if (
    position.x < bounds.minX + radius ||
    position.x > bounds.maxX - radius ||
    position.z < bounds.minZ + radius ||
    position.z > bounds.maxZ - radius
  ) {
    return true;
  }

  const eps = 1e-4;
  for (const collider of colliders) {
    if (collider.kind === 'circle') {
      const dx = position.x - collider.x;
      const dz = position.z - collider.z;
      const minDist = radius + collider.radius - eps;
      if (dx * dx + dz * dz < minDist * minDist) {
        return true;
      }
    } else {
      const closestX = clamp(position.x, collider.minX, collider.maxX);
      const closestZ = clamp(position.z, collider.minZ, collider.maxZ);
      const dx = position.x - closestX;
      const dz = position.z - closestZ;
      const r = radius - eps;
      if (dx * dx + dz * dz < r * r) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Finds the nearest unblocked position around `position` within `bounds`,
 * falling back to `fallback` (e.g. layout.safeWestBankAnchor) if none is found.
 */
export function findSafePosition(
  position: WorldPosition,
  colliders: readonly Collider2D[],
  radius = 0.45,
  bounds: WorldBounds2D = DEFAULT_BOUNDS,
  fallback: WorldPosition = { x: -4.5, y: 0, z: 0 },
): WorldPosition {
  const clampedStart = clampToBounds(position.x, position.z, radius, bounds);
  const startCandidate: WorldPosition = {
    x: clampedStart.x,
    y: position.y,
    z: clampedStart.z,
  };

  if (!isPositionBlocked(startCandidate, radius, colliders, bounds)) {
    return startCandidate;
  }

  const maxSearchRadius = 12;
  const stepRadius = 0.5;
  const anglesPerRing = 16;

  for (let r = stepRadius; r <= maxSearchRadius; r += stepRadius) {
    for (let i = 0; i < anglesPerRing; i += 1) {
      const angle = (i / anglesPerRing) * Math.PI * 2;
      const candidate: WorldPosition = {
        x: position.x + Math.cos(angle) * r,
        y: position.y,
        z: position.z + Math.sin(angle) * r,
      };
      if (!isPositionBlocked(candidate, radius, colliders, bounds)) {
        return candidate;
      }
    }
  }

  return { x: fallback.x, y: fallback.y, z: fallback.z };
}
