/**
 * Discriminated union event contracts for GameBridge, EventHistory, UI, and 3D VFX/SFX.
 */

import type { ChronoActionType, TimeEssenceType } from './chrono.types';
import type { EndingId, LevelCompletionInfo } from './puzzle.types';
import type { TimelineEra, TimelineTransition } from './timeline.types';
import type { TutorialStepId, TutorialStepNumber } from './tutorial.types';
import type { ChronoFragmentId, EraObjectState, WorldId, WorldObjectId } from './world.types';

/** Common metadata attached to every domain event. */
export interface GameEventMetadata {
  id: string;
  sequence: number;
  timestampMs: number;
}

/** Emitted when the player switches between Past (1920), Present (2026), and Future (2126). */
export interface TimelineChangedEvent {
  type: 'TIMELINE_CHANGED';
  metadata: GameEventMetadata;
  transition: TimelineTransition;
}

/** Emitted when the player performs an Extract or Transfer action with the Chrono Core. */
export interface ChronoActionEvent {
  type: 'CHRONO_ACTION';
  metadata: GameEventMetadata;
  action: ChronoActionType;
  era: TimelineEra;
  targetObjectId: WorldObjectId;
  essence: TimeEssenceType;
  energySpent: number;
  remainingEnergy: number;
  summary: string;
}

/** Emitted when a world object transitions state in a given era (directly or via causality). */
export interface ObjectStateChangedEvent {
  type: 'OBJECT_STATE_CHANGED';
  metadata: GameEventMetadata;
  objectId: WorldObjectId;
  era: TimelineEra;
  previousStateKey: string;
  nextState: EraObjectState;
  causedByAction: boolean;
}

/** Emitted when the level puzzle is solved and the Timeline Impact Report is ready. */
export interface PuzzleCompletedEvent {
  type: 'PUZZLE_COMPLETED';
  metadata: GameEventMetadata;
  completion: LevelCompletionInfo;
}

/** Emitted when a guided tutorial step begins. */
export interface TutorialStepStartedEvent {
  type: 'TUTORIAL_STEP_STARTED';
  metadata: GameEventMetadata;
  stepNumber: TutorialStepNumber;
  stepId: TutorialStepId;
}

/** Emitted when a guided tutorial step's completion requirement is satisfied. */
export interface TutorialStepCompletedEvent {
  type: 'TUTORIAL_STEP_COMPLETED';
  metadata: GameEventMetadata;
  stepNumber: TutorialStepNumber;
  stepId: TutorialStepId;
}

/** Emitted when the player chooses to skip the guided tutorial. */
export interface TutorialSkippedEvent {
  type: 'TUTORIAL_SKIPPED';
  metadata: GameEventMetadata;
  skippedAtStepNumber: TutorialStepNumber;
}

/** Emitted when all steps of the Level 1 tutorial are finished. */
export interface TutorialCompletedEvent {
  type: 'TUTORIAL_COMPLETED';
  metadata: GameEventMetadata;
  levelId: string;
}

/** Emitted when the player collects a +50 Chrono Energy well pickup. */
export interface EnergyWellCollectedEvent {
  type: 'ENERGY_WELL_COLLECTED';
  metadata: GameEventMetadata;
  energyWellId: string;
  era: TimelineEra;
  rechargeAmount: number;
  remainingEnergy: number;
}

/** Emitted when completing all 5 levels of a world unlocks the next world. */
export interface WorldUnlockedEvent {
  type: 'WORLD_UNLOCKED';
  metadata: GameEventMetadata;
  unlockedWorldId: WorldId;
  unlockedByWorldId: WorldId;
}

/** Emitted when a world finale awards its Chrono Fragment. */
export interface ChronoFragmentCollectedEvent {
  type: 'CHRONO_FRAGMENT_COLLECTED';
  metadata: GameEventMetadata;
  fragmentId: ChronoFragmentId;
  worldId: WorldId;
}

/** Emitted when the player chooses one of the three endings in Level 25. */
export interface EndingSelectedEvent {
  type: 'ENDING_SELECTED';
  metadata: GameEventMetadata;
  endingId: EndingId;
  levelId: string;
}

/** Discriminated union of all core gameplay, tutorial, progression, and ending events. */
export type GameEvent =
  | TimelineChangedEvent
  | ChronoActionEvent
  | ObjectStateChangedEvent
  | PuzzleCompletedEvent
  | TutorialStepStartedEvent
  | TutorialStepCompletedEvent
  | TutorialSkippedEvent
  | TutorialCompletedEvent
  | EnergyWellCollectedEvent
  | WorldUnlockedEvent
  | ChronoFragmentCollectedEvent
  | EndingSelectedEvent;
