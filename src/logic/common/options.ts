/**
 * Shared configuration options for pure game logic managers and engine instances.
 */

import type { EventMetadataFactory, LogicClock } from './clock';

/** Configuration options for ChronoCoreSystem, TimelineManager, and the game engine. */
export interface LogicEngineOptions {
  /** Optional injectable clock; defaults to a per-instance deterministic step clock. */
  clock?: LogicClock;
  /** Optional shared event metadata factory (supplied by LogicContext). */
  metadata?: EventMetadataFactory;
  /**
   * Whether proximity range checks are enforced for Chrono Anchor activation and
   * Chrono Energy well collection. Defaults to true; tests may pass false.
   */
  enforceInteractionRange?: boolean;
}
