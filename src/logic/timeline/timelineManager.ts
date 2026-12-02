/**
 * Pure TypeScript Timeline manager handling Past (1920), Present (2026),
 * and Future (2126) transitions with zero energy cost and safe river-bank
 * position resolution to prevent geometry soft-locks.
 */

import {
  DEFAULT_TIMELINE_ERA,
  TIMELINE_ERA_ORDER,
  TIMELINE_SWITCH_COST,
  TIMELINE_YEARS,
} from '../../shared';
import type {
  GameEvent,
  TimelineChangedEvent,
  TimelineEra,
  TimelineState,
  TimelineTransition,
  WorldLayout,
  WorldObject,
  WorldObjectId,
  WorldPosition,
} from '../../shared';
import {
  createEventMetadataFactory,
  createStepClock,
  type EventMetadataFactory,
  type LogicClock,
} from '../common/clock';
import {
  createRejectionData,
  type LogicRejectionCode,
  type RejectionData,
} from '../common/errors';
import type { LogicEngineOptions } from '../common/options';

/** Result returned by TimelineManager.switchTimeline. */
export interface TimelineSwitchOutput {
  timeline: TimelineState;
  playerPosition: WorldPosition;
  events: readonly GameEvent[];
  data?: RejectionData;
  rejectedReason?: LogicRejectionCode;
}

/** Creates a plain JSON-serializable initial TimelineState. */
export function createInitialTimelineState(
  startingEra: TimelineEra = DEFAULT_TIMELINE_ERA,
  unlockedEras: readonly TimelineEra[] = TIMELINE_ERA_ORDER,
): TimelineState {
  return {
    activeEra: startingEra,
    activeYear: TIMELINE_YEARS[startingEra],
    unlockedEras: [...unlockedEras],
    switchCount: 0,
    lastTransition: null,
  };
}

function clonePosition(pos: WorldPosition): WorldPosition {
  return { x: pos.x, y: pos.y, z: pos.z };
}

/**
 * Returns true if at least one crossing object (bridge, grown root seed, or platform)
 * is visible and walkable in the target timeline era.
 */
export function hasWalkableRiverCrossing(
  objects: Readonly<Record<WorldObjectId, WorldObject>>,
  era: TimelineEra,
): boolean {
  for (const obj of Object.values(objects)) {
    if (
      obj.type !== 'BRIDGE' &&
      obj.type !== 'SEED' &&
      obj.type !== 'PLATFORM'
    ) {
      continue;
    }
    const eraState = obj.statesByEra[era];
    if (eraState.isVisible && eraState.isWalkable) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves a safe player position when switching to `targetEra`.
 * If the player is within [riverCenterX - riverWidth/2, riverCenterX + riverWidth/2]
 * and `targetEra` has no walkable crossing, returns the nearest safe bank anchor
 * (ties on `riverCenterX` deterministically resolve to `safeWestBankAnchor`).
 */
export function resolveSafePositionForEra(
  position: WorldPosition,
  layout: WorldLayout,
  objects: Readonly<Record<WorldObjectId, WorldObject>>,
  targetEra: TimelineEra,
): WorldPosition {
  if (layout.riverWidth <= 0) {
    return clonePosition(position);
  }

  const halfWidth = layout.riverWidth / 2;
  const westEdge = layout.riverCenterX - halfWidth;
  const eastEdge = layout.riverCenterX + halfWidth;
  const isWithinRiverSpan = position.x >= westEdge && position.x <= eastEdge;

  if (!isWithinRiverSpan) {
    return clonePosition(position);
  }

  if (hasWalkableRiverCrossing(objects, targetEra)) {
    return clonePosition(position);
  }

  return position.x <= layout.riverCenterX
    ? clonePosition(layout.safeWestBankAnchor)
    : clonePosition(layout.safeEastBankAnchor);
}

/**
 * Pure domain manager for switching timeline eras and computing safe coordinates.
 * Owns its own per-instance clock and event metadata sequence.
 */
export class TimelineManager {
  private readonly clock: LogicClock;
  private readonly metadata: EventMetadataFactory;

  constructor(
    options: LogicEngineOptions = {},
    metadataFactory?: EventMetadataFactory,
  ) {
    this.clock = options.clock ?? createStepClock();
    this.metadata =
      metadataFactory ??
      options.metadata ??
      createEventMetadataFactory(this.clock);
  }

  /**
   * Switches the active timeline era if unlocked and different from the current era.
   * Never mutates input state; returns safe destination coordinates on success.
   */
  switchTimeline(
    timeline: TimelineState,
    targetEra: TimelineEra,
    playerPosition: WorldPosition,
    layout: WorldLayout,
    objects: Readonly<Record<WorldObjectId, WorldObject>>,
  ): TimelineSwitchOutput {
    if (!timeline.unlockedEras.includes(targetEra)) {
      return {
        timeline,
        playerPosition,
        events: [],
        data: createRejectionData('TIMELINE_LOCKED'),
        rejectedReason: 'TIMELINE_LOCKED',
      };
    }

    if (timeline.activeEra === targetEra) {
      return {
        timeline,
        playerPosition,
        events: [],
        data: createRejectionData('SAME_TIMELINE'),
        rejectedReason: 'SAME_TIMELINE',
      };
    }

    const eventMeta = this.metadata.next('timeline');
    const transition: TimelineTransition = {
      fromEra: timeline.activeEra,
      toEra: targetEra,
      fromYear: TIMELINE_YEARS[timeline.activeEra],
      toYear: TIMELINE_YEARS[targetEra],
      energyCost: TIMELINE_SWITCH_COST,
      timestampMs: eventMeta.timestampMs,
    };

    const nextTimeline: TimelineState = {
      activeEra: targetEra,
      activeYear: TIMELINE_YEARS[targetEra],
      unlockedEras: [...timeline.unlockedEras],
      switchCount: timeline.switchCount + 1,
      lastTransition: transition,
    };

    const nextPosition = resolveSafePositionForEra(
      playerPosition,
      layout,
      objects,
      targetEra,
    );

    const event: TimelineChangedEvent = {
      type: 'TIMELINE_CHANGED',
      metadata: eventMeta,
      transition,
    };

    return {
      timeline: nextTimeline,
      playerPosition: nextPosition,
      events: [event],
    };
  }
}
