import type {
  TimelineEra,
  WorldId,
  WorldObject,
  WorldPosition,
} from '../../shared';
import type { LevelVisualDef } from '../levels';

export function getSafeTimelineEra(value: unknown): TimelineEra {
  return value === 'PRESENT' || value === 'FUTURE' ? value : 'PAST';
}

export function getSafeWorldId(value: unknown, fallback: WorldId): WorldId {
  return value === 'world-1' ||
    value === 'world-2' ||
    value === 'world-3' ||
    value === 'world-4' ||
    value === 'world-5'
    ? value
    : fallback;
}

export function isFiniteWorldPosition(value: unknown): value is WorldPosition {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const position = value as WorldPosition;
  return (
    Number.isFinite(position.x) &&
    Number.isFinite(position.y) &&
    Number.isFinite(position.z)
  );
}

export function getSafeWorldPosition(
  value: unknown,
  fallback: WorldPosition,
  bounds?: LevelVisualDef['bounds'],
): WorldPosition {
  if (!isFiniteWorldPosition(value)) {
    return fallback;
  }
  if (
    bounds &&
    (value.x < bounds.minX ||
      value.x > bounds.maxX ||
      value.z < bounds.minZ ||
      value.z > bounds.maxZ)
  ) {
    return fallback;
  }
  return { x: value.x, y: value.y, z: value.z };
}

export function getKnownLevelObjects(
  value: unknown,
  visualDef: LevelVisualDef,
): Record<string, WorldObject> {
  if (!value || typeof value !== 'object') {
    return {};
  }
  const source = value as Record<string, unknown>;
  const known: Record<string, WorldObject> = {};

  for (const visualObject of visualDef.objects) {
    const candidate = source[visualObject.id];
    if (!candidate || typeof candidate !== 'object') {
      continue;
    }
    const object = candidate as WorldObject;
    if (
      object.id !== visualObject.id ||
      object.type !== visualObject.type ||
      !object.statesByEra ||
      typeof object.statesByEra !== 'object'
    ) {
      continue;
    }
    known[object.id] = {
      ...object,
      position: getSafeWorldPosition(
        object.position,
        visualObject.position,
        visualDef.bounds,
      ),
    };
  }
  return known;
}
