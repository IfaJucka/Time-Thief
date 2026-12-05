/**
 * Shared configuration options for pure game logic managers and engine instances.
 */

import type { WorldDefinition } from '../../shared';
import type { LevelDataBundle } from '../puzzle/objectStateEngine';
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
  /**
   * Whether guided tutorial progression activates on levels with `tutorial.enabled`.
   * Defaults to true; tests exercising non-tutorial gameplay may pass false.
   */
  enableTutorial?: boolean;
  /**
   * Initial tutorial completion flag (e.g., from persisted save state).
   * Defaults to false so first-time runs start guided and disallow skipping.
   */
  tutorialCompleted?: boolean;
  /**
   * Optional custom LevelDataBundles for testing multi-level or multi-world progression.
   * Defaults to registering only BROKEN_BRIDGE_BUNDLE.
   */
  levelBundles?: readonly LevelDataBundle[];
  /**
   * Optional custom WorldDefinitions for testing world completion flows.
   * Defaults to WORLD_DEFINITIONS.
   */
  worldDefinitions?: readonly WorldDefinition[];
  /**
   * Releases are scoped strictly to Levels 1–6 (World 1 + World 2 Level 6).
   * Future-campaign preservation tests may pass `true` to unlock Levels 7–25.
   */
  allowUnreleasedCampaign?: boolean;
}
