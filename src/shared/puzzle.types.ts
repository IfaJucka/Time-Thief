/**
 * Puzzle progression, validation, and level completion / impact report contracts.
 */

import type { TimelineEra, TimelineYear } from './timeline.types';
import type { TutorialStepDefinition } from './tutorial.types';
import type {
  CausalRule,
  ChronoFragmentId,
  EnergyWellDefinition,
  WorldId,
  WorldLayout,
  WorldNumber,
  WorldObject,
  WorldObjectId,
  WorldPosition,
} from './world.types';

/** Overall lifecycle status of a level puzzle. */
export type PuzzleStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SOLVED' | 'FAILED';

/** Valid 0-to-3 star rating earned on level completion. */
export type StarRating = 0 | 1 | 2 | 3;

/** Three canonical endings available in Level 25 (The Last Second). */
export type EndingId = 'RESTORE_TIME' | 'REWRITE_TIME' | 'DESTROY_CORE';

/** Progressive difficulty tiers across the 25-level campaign. */
export type LevelDifficulty =
  | 'TUTORIAL'
  | 'EASY'
  | 'MEDIUM'
  | 'MEDIUM_HARD'
  | 'HARD'
  | 'VERY_HARD'
  | 'EXTREME'
  | 'FINAL';

/** Individual milestone within a level's puzzle chain (e.g., Broken Bridge). */
export interface PuzzleObjective {
  id: string;
  description: string;
  targetEra: TimelineEra;
  targetObjectId: WorldObjectId;
  completed: boolean;
  orderIndex?: number;
}

/** Runtime state of the active puzzle and its objectives. */
export interface PuzzleState {
  puzzleId: string;
  levelId: string;
  status: PuzzleStatus;
  objectives: readonly PuzzleObjective[];
  futureRouteReady: boolean;
  solvedAtMs: number | null;
}

/** Result produced by PuzzleValidator when checking level completion. */
export interface PuzzleValidationResult {
  isSolved: boolean;
  status: PuzzleStatus;
  completedObjectiveIds: readonly string[];
  missingRequirements: readonly string[];
  summaryMessage: string;
}

/** Single-era causal summary entry for the Timeline Impact Report. */
export interface TimelineImpactEntry {
  era: TimelineEra;
  year: TimelineYear;
  headline: string;
  beforeState: string;
  afterState: string;
}

/** Complete summary generated when a level puzzle is solved. */
export interface LevelCompletionInfo {
  levelId: string;
  levelTitle: string;
  completedAtMs: number;
  elapsedMs: number;
  energyUsed: number;
  energyRemaining: number;
  timelineSwitches: number;
  totalActions: number;
  impactEntries: readonly TimelineImpactEntry[];
  starsEarned?: StarRating;
  endingSelected?: EndingId | null;
  collectiblesFound?: readonly string[];
  chronoFragmentAwarded?: ChronoFragmentId | null;
}

/** Represents one of the three selectable endings in Level 25. */
export interface EndingOption {
  id: EndingId;
  title: string;
  description: string;
  pedestalObjectId: WorldObjectId;
}

/** Declarative completion rule evaluated by PuzzleValidator. */
export interface LevelCompletionCondition {
  anchorObjectId: WorldObjectId;
  requiredEra: TimelineEra;
  requiredObjectiveIds: readonly string[];
  requiresOrderedObjectives?: boolean;
  requiresEndingChoice?: boolean;
}

/** Optional hidden collectible definition inside a level. */
export interface LevelCollectibleDefinition {
  id: string;
  name: string;
  era: TimelineEra;
  position: WorldPosition;
}

/** Reward metadata granted upon completing a level. */
export interface LevelReward {
  unlocksNextLevelId: string | null;
  unlocksWorldId?: WorldId | null;
  chronoFragmentId?: ChronoFragmentId | null;
  storyNote: string;
}

/** Optional guided tutorial configuration attached to a level (used by Level 1). */
export interface LevelTutorialConfig {
  enabled: boolean;
  skippable: boolean;
  guideName: string;
  steps: readonly TutorialStepDefinition[];
}

/**
 * Reusable, data-driven definition for any of the 25 levels in TIME THIEF.
 * Separates level data from puzzle validation code.
 */
export interface LevelDefinition {
  id: string;
  levelNumber: number;
  worldId: WorldId;
  worldNumber: WorldNumber;
  name: string;
  description: string;
  difficulty: LevelDifficulty;
  startingTimeline: TimelineEra;
  startingEnergy: number;
  maxEnergy: number;
  layout: WorldLayout;
  objects: readonly WorldObject[];
  causalRules: readonly CausalRule[];
  objectives: readonly PuzzleObjective[];
  energyWells: readonly EnergyWellDefinition[];
  completionCondition: LevelCompletionCondition;
  tutorial?: LevelTutorialConfig;
  collectibles: readonly LevelCollectibleDefinition[];
  reward: LevelReward;
  endingOptions?: readonly EndingOption[];
  starThresholds: {
    threeStarMinEnergy: number;
    twoStarMinEnergy: number;
  };
}
