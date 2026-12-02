import type { WorldPosition } from '../../../shared';
import { LEVEL1_LAYOUT_CONFIG, LEVEL1_PROPOSED_LAYOUT, LEVEL1_PROPOSED_OBJECT_POSITIONS } from '../../config/level1Layout';
import type { LevelVisualBounds } from '../../levels';

export type TimePropKind =
  | 'clocktower'
  | 'windmill'
  | 'well'
  | 'lantern'
  | 'hay'
  | 'fence'
  | 'sundial'
  | 'bench'
  | 'sign'
  | 'streetlamp'
  | 'powerline'
  | 'broken-sign'
  | 'gear'
  | 'island'
  | 'quartz-tower'
  | 'arch'
  | 'crystal'
  | 'circuit'
  | 'hourglass'
  | 'reef'
  | 'pylon'
  | 'clock-disc'
  | 'fragment';

export interface TimePropPlacement {
  kind: TimePropKind;
  position: WorldPosition;
}

const LEVEL1_SITES: readonly WorldPosition[] = [
  { x: -15, y: 0, z: -10 },
  { x: -11, y: 0, z: -9 },
  { x: 13, y: 0, z: -10 },
  { x: 16, y: 0, z: -8 },
  { x: -15, y: 0, z: 10 },
  { x: 14, y: 0, z: 10 },
];

const ERA_PROPS: Record<'PAST' | 'PRESENT' | 'FUTURE', readonly TimePropKind[]> = {
  PAST: ['clocktower', 'windmill', 'well', 'lantern', 'hay', 'fence'],
  PRESENT: ['clocktower', 'bench', 'sign', 'streetlamp', 'powerline', 'broken-sign'],
  FUTURE: ['island', 'quartz-tower', 'arch', 'crystal', 'circuit', 'hourglass'],
};

function distanceToSegment(
  point: WorldPosition,
  start: WorldPosition,
  end: WorldPosition,
): number {
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const lengthSquared = dx * dx + dz * dz;
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.z - start.z) * dz) / lengthSquared));
  return Math.hypot(point.x - (start.x + projection * dx), point.z - (start.z + projection * dz));
}

export function isSafeLevel1TimePropPosition(position: WorldPosition): boolean {
  const spawn = LEVEL1_PROPOSED_LAYOUT.playerSpawn;
  if (Math.hypot(position.x - spawn.x, position.z - spawn.z) < 1.8) return false;

  const riverHalfWidth = LEVEL1_PROPOSED_LAYOUT.riverWidth / 2;
  if (
    position.x >= LEVEL1_PROPOSED_LAYOUT.riverCenterX - riverHalfWidth - 0.75 &&
    position.x <= LEVEL1_PROPOSED_LAYOUT.riverCenterX + riverHalfWidth + 0.75
  ) {
    return false;
  }

  const route = [
    spawn,
    LEVEL1_PROPOSED_OBJECT_POSITIONS['mature-tree'],
    LEVEL1_PROPOSED_OBJECT_POSITIONS['seed-plot'],
    LEVEL1_PROPOSED_OBJECT_POSITIONS['river-bridge'],
    LEVEL1_PROPOSED_OBJECT_POSITIONS['chrono-anchor'],
  ];
  for (let index = 0; index < route.length - 1; index += 1) {
    if (distanceToSegment(position, route[index]!, route[index + 1]!) < 2.2) return false;
  }

  for (const [id, collider] of Object.entries(LEVEL1_LAYOUT_CONFIG.objects)) {
    const center = LEVEL1_PROPOSED_OBJECT_POSITIONS[id as keyof typeof LEVEL1_PROPOSED_OBJECT_POSITIONS];
    if (collider.shape === 'circle') {
      if (Math.hypot(position.x - center.x, position.z - center.z) < collider.radius + 1.1) {
        return false;
      }
    } else if (
      Math.abs(position.x - center.x) < collider.width / 2 + 1.1 &&
      Math.abs(position.z - center.z) < collider.depth / 2 + 1.1
    ) {
      return false;
    }
  }
  return true;
}

export function getLevel1TimePropPlacements(
  era: 'PAST' | 'PRESENT' | 'FUTURE',
): readonly TimePropPlacement[] {
  return LEVEL1_SITES.flatMap((position, index) =>
    isSafeLevel1TimePropPosition(position)
      ? [{ kind: ERA_PROPS[era][index]!, position }]
      : [],
  );
}

export function getWorldTimePropPlacements(
  bounds: LevelVisualBounds,
  objects: readonly WorldPosition[],
  era: 'PAST' | 'PRESENT' | 'FUTURE',
): readonly TimePropPlacement[] {
  const sites: WorldPosition[] = [
    { x: bounds.minX + 2.5, y: 0, z: bounds.minZ + 2.5 },
    { x: bounds.maxX - 2.5, y: 0, z: bounds.minZ + 2.5 },
    { x: bounds.minX + 2.5, y: 0, z: bounds.maxZ - 2.5 },
    { x: bounds.maxX - 2.5, y: 0, z: bounds.maxZ - 2.5 },
    { x: (bounds.minX + bounds.maxX) / 2, y: 0, z: bounds.minZ + 3 },
    { x: (bounds.minX + bounds.maxX) / 2, y: 0, z: bounds.maxZ - 3 },
  ];
  return sites.flatMap((position, index) =>
    objects.some((object) => Math.hypot(object.x - position.x, object.z - position.z) < 3)
      ? []
      : [{ kind: ERA_PROPS[era][index]!, position }],
  );
}
