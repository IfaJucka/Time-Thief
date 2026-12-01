/**
 * Deterministic clock and event metadata helpers for pure game logic.
 * Every engine/manager instance owns its own clock and metadata counter
 * (no module-level mutable state).
 */

import type { GameEventMetadata } from '../../shared';

/** Injectable time source returning monotonic or wall-clock milliseconds. */
export interface LogicClock {
  now(): number;
}

/**
 * Creates a deterministic step clock per manager/engine instance.
 * Each call to `now()` advances by `stepMs` milliseconds.
 */
export function createStepClock(
  initialMs: number = 1000,
  stepMs: number = 100,
): LogicClock {
  let currentMs = initialMs;

  return {
    now(): number {
      const timestamp = currentMs;
      currentMs += stepMs;
      return timestamp;
    },
  };
}

/** Per-instance event metadata generator producing deterministic IDs and sequences. */
export interface EventMetadataFactory {
  next(eventPrefix?: string): GameEventMetadata;
}

/**
 * Creates an isolated metadata factory tied to a specific clock instance.
 */
export function createEventMetadataFactory(
  clock: LogicClock,
  initialSequence: number = 0,
): EventMetadataFactory {
  let sequence = initialSequence;

  return {
    next(eventPrefix: string = 'evt'): GameEventMetadata {
      sequence += 1;
      const timestampMs = clock.now();
      return {
        id: `${eventPrefix}-${sequence}`,
        sequence,
        timestampMs,
      };
    },
  };
}
