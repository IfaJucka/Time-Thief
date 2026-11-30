/**
 * World/level progression and save/load serialization contracts.
 * Compatible with offline localStorage (MVP) and future Supabase cloud saves.
 */

import type { EndingId, StarRating } from './puzzle.types';
import type { TutorialStatus } from './tutorial.types';
import type { ChronoFragmentId, WorldId, WorldNumber } from './world.types';

/** Unlock/completion status of a single level. */
export type LevelUnlockStatus = 'LOCKED' | 'UNLOCKED' | 'COMPLETED';

/** Unlock/completion status of a world. */
export type WorldUnlockStatus = 'LOCKED' | 'UNLOCKED' | 'COMPLETED';

/** Serializable progress record for one of the 25 levels. */
export interface LevelProgressRecord {
  levelId: string;
  levelNumber: number;
  worldId: WorldId;
  status: LevelUnlockStatus;
  stars: StarRating;
  bestRemainingEnergy: number | null;
  actionsTaken: number | null;
  bestCompletionMs: number | null;
  objectivesCompleted: number;
  totalObjectives: number;
  collectiblesFound: readonly string[];
  completedAtMs: number | null;
}

/** Aggregated progression state for one of the five worlds. */
export interface SingleWorldProgress {
  worldId: WorldId;
  worldNumber: WorldNumber;
  status: WorldUnlockStatus;
  unlockedLevelIds: readonly string[];
  completedLevelIds: readonly string[];
  completedLevelCount: number;
  totalLevels: 5;
  completionPercentage: number;
  starsEarned: number;
  maxStars: number;
  chronoFragmentCollected: boolean;
  chronoFragmentId: ChronoFragmentId;
}

/** Complete campaign progression across all 5 worlds and 25 levels. */
export interface WorldProgressState {
  currentWorldId: WorldId;
  currentLevelId: string;
  unlockedWorldIds: readonly WorldId[];
  completedWorldIds: readonly WorldId[];
  collectedFragments: readonly ChronoFragmentId[];
  worlds: Record<WorldId, SingleWorldProgress>;
  levels: Record<string, LevelProgressRecord>;
  totalCompletedLevels: number;
  overallCompletionPercentage: number;
}

/** Player-configurable settings persisted across sessions. */
export interface GameSettingsData {
  soundVolume: number;
  musicVolume: number;
  muted: boolean;
  graphicsQuality: 'LOW' | 'MEDIUM' | 'HIGH';
  cameraSensitivity: number;
  showControlHints: boolean;
  tutorialReplayEnabled: boolean;
  highContrastUI: boolean;
}

/**
 * Versioned, JSON-serializable save payload shared by localStorage (MVP)
 * and optional future Supabase cloud save services.
 */
export interface SaveProgressData {
  schemaVersion: number;
  currentWorldId: WorldId;
  currentLevelId: string;
  progression: WorldProgressState;
  tutorialStatus: TutorialStatus;
  tutorialCompleted: boolean;
  selectedEnding: EndingId | null;
  settings: GameSettingsData;
  lastSavedAtMs: number;
}

/** Outcome of validating and optionally migrating a loaded SaveProgressData payload. */
export interface SaveValidationResult {
  valid: boolean;
  data: SaveProgressData | null;
  migrationRequired: boolean;
  error?: string;
}
