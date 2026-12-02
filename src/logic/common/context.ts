/**
 * Shared per-engine runtime context ensuring one LogicClock and one
 * EventMetadataFactory are shared across all managers in an engine instance.
 */

import {
  createEventMetadataFactory,
  createStepClock,
  type EventMetadataFactory,
  type LogicClock,
} from './clock';
import type { LogicEngineOptions } from './options';

/** Shared runtime dependencies injected into all pure logic sub-managers. */
export interface LogicContext {
  readonly clock: LogicClock;
  readonly metadata: EventMetadataFactory;
  readonly enforceInteractionRange: boolean;
}

/**
 * Creates a single isolated runtime context per engine or test harness instance.
 * Guarantees strictly monotonic, collision-free event IDs and sequences across modules.
 */
export function createLogicContext(
  options: LogicEngineOptions = {},
): LogicContext {
  const clock = options.clock ?? createStepClock();
  const metadata = createEventMetadataFactory(clock);
  const enforceInteractionRange = options.enforceInteractionRange ?? true;

  return {
    clock,
    metadata,
    enforceInteractionRange,
  };
}
