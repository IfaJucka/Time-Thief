/**
 * Pure TypeScript 2D spatial collision & safe-position resolution for TIME THIEF.
 * Must NOT import React, Three.js, R3F, Drei, or DOM APIs.
 */

import type {
  GameSessionState,
  TimelineEra,
  WorldObject,
  WorldPosition,
} from '../../shared';
import type { LevelTerrainFeature, LevelVisualDef } from '../levels';
import {
  getKnownLevelObjects,
  getSafeTimelineEra,
  isFiniteWorldPosition,
} from './stateValidation';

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

export interface WorldBounds2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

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
  const safeRadius = Number.isFinite(radius) && radius >= 0 ? radius : 0.45;
  const startX = isFiniteWorldPosition(position)
    ? position.x
    : (bounds.minX + bounds.maxX) * 0.5;
  const startY = isFiniteWorldPosition(position) ? position.y : 0;
  const startZ = isFiniteWorldPosition(position)
    ? position.z
    : (bounds.minZ + bounds.maxZ) * 0.5;
  let nextX = startX + (Number.isFinite(delta.x) ? delta.x : 0);
  let nextZ = startZ + (Number.isFinite(delta.z) ? delta.z : 0);

  const clampedInitial = clampToBounds(nextX, nextZ, safeRadius, bounds);
  nextX = clampedInitial.x;
  nextZ = clampedInitial.z;

  // Two projection passes handle corners cleanly without jitter
  for (let pass = 0; pass < 2; pass += 1) {
    for (const collider of colliders) {
      const pushed =
        collider.kind === 'circle'
          ? pushOutFromCircle(nextX, nextZ, safeRadius, collider)
          : pushOutFromAabb(nextX, nextZ, safeRadius, collider);
      nextX = pushed.x;
      nextZ = pushed.z;
    }

    const clamped = clampToBounds(nextX, nextZ, safeRadius, bounds);
    nextX = clamped.x;
    nextZ = clamped.z;
  }

  return {
    x: nextX,
    y: startY,
    z: nextZ,
  };
}

/**
 * Builds active-era 2D colliders from GameSessionState and the selected level definition.
 * - Solid visible objects become colliders.
 * - Water, gaps, and platforms block movement unless their linked era state is walkable.
 */
export function buildColliders(
  state: GameSessionState,
  visualDef: LevelVisualDef,
): Collider2D[] {
  const colliders: Collider2D[] = [];
  if (!state?.level || !state.timeline) {
    return colliders;
  }
  const activeEra = getSafeTimelineEra(state.timeline.activeEra);
  const objects = getKnownLevelObjects(state.level.objects, visualDef);

  for (const obj of Object.values(objects)) {
    const eraState = obj.statesByEra?.[activeEra];
    if (
      !eraState?.isVisible ||
      !eraState.isSolid ||
      eraState.isWalkable ||
      obj.type === 'RIVER'
    ) {
      continue;
    }

    const visualObject = visualDef.objects.find((item) => item.id === obj.id);

    if (!visualObject) {
      colliders.push({
        id: obj.id,
        kind: 'circle',
        x: obj.position.x,
        z: obj.position.z,
        radius: 0.75,
      });
      continue;
    }

    if (visualObject.collider.kind === 'circle') {
      colliders.push({
        id: obj.id,
        kind: 'circle',
        x: obj.position.x,
        z: obj.position.z,
        radius: visualObject.collider.radius,
      });
    } else {
      const halfW = visualObject.collider.width * 0.5;
      const halfD = visualObject.collider.depth * 0.5;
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

  for (const feature of visualDef.terrainFeatures ?? []) {
    addTerrainFeatureColliders(
      colliders,
      feature,
      objects,
      activeEra,
      visualDef.bounds,
    );
  }

  return colliders;
}

/**
 * Determines whether a terrain gap or river crossing feature is currently traversable.
 * Supports both mock bridge walkability (`river-bridge`) and pure logic's root-bridge growth (`seed-plot`).
 */
export function isTerrainFeatureWalkable(
  feature: LevelTerrainFeature,
  objects: Record<string, WorldObject>,
  activeEra: TimelineEra,
): boolean {
  const targetState = feature.stateObjectId
    ? objects[feature.stateObjectId]?.statesByEra[activeEra]
    : undefined;
  if (targetState?.isWalkable) {
    return true;
  }

  if (feature.id === 'river') {
    if (objects['river-bridge']?.statesByEra[activeEra]?.bridgeState === 'TRAVERSABLE_ROOTS') {
      return true;
    }
    if (objects['seed-plot']?.statesByEra[activeEra]?.treeGrowthState === 'GIANT_TREE_ROOT_BRIDGE') {
      return true;
    }
  }

  return false;
}

function addTerrainFeatureColliders(
  colliders: Collider2D[],
  feature: LevelTerrainFeature,
  objects: Record<string, WorldObject>,
  activeEra: TimelineEra,
  worldBounds: WorldBounds2D,
): void {
  const isWalkable = isTerrainFeatureWalkable(feature, objects, activeEra);
  const addRect = (
    id: string,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
  ) => {
    const clippedMinX = Math.max(minX, worldBounds.minX);
    const clippedMaxX = Math.min(maxX, worldBounds.maxX);
    const clippedMinZ = Math.max(minZ, worldBounds.minZ);
    const clippedMaxZ = Math.min(maxZ, worldBounds.maxZ);
    if (clippedMinX < clippedMaxX && clippedMinZ < clippedMaxZ) {
      colliders.push({
        id,
        kind: 'aabb',
        minX: clippedMinX,
        maxX: clippedMaxX,
        minZ: clippedMinZ,
        maxZ: clippedMaxZ,
      });
    }
  };

  if (!isWalkable) {
    addRect(
      `${feature.id}-blocked`,
      feature.bounds.minX,
      feature.bounds.maxX,
      feature.bounds.minZ,
      feature.bounds.maxZ,
    );
    return;
  }

  if (feature.kind === 'water-band' && feature.walkableBounds) {
    addRect(
      `${feature.id}-north-bank`,
      feature.bounds.minX,
      feature.bounds.maxX,
      feature.bounds.minZ,
      Math.min(feature.bounds.maxZ, feature.walkableBounds.minZ),
    );
    addRect(
      `${feature.id}-south-bank`,
      feature.bounds.minX,
      feature.bounds.maxX,
      Math.max(feature.bounds.minZ, feature.walkableBounds.maxZ),
      feature.bounds.maxZ,
    );
  } else if (feature.kind !== 'water-band') {
    // A walkable gap/platform is open; surrounding movement remains bounded by the level.
    return;
  }

}

export function isPositionBlocked(
  position: WorldPosition,
  radius: number,
  colliders: readonly Collider2D[],
  bounds: WorldBounds2D = DEFAULT_BOUNDS,
): boolean {
  if (
    !isFiniteWorldPosition(position) ||
    !Number.isFinite(radius) ||
    radius < 0
  ) {
    return true;
  }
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
  fallback: WorldPosition = { x: -4, y: 0, z: 0 },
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
