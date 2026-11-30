/**
 * Event-driven interactive tutorial contracts for Level 1 (The Broken Bridge).
 * Coordinates Chrono Guide UI highlights, 3D camera focus, and logic validation.
 */

import type { WorldObjectId, WorldPosition } from './world.types';

/** 1-based step numbers for the nine-step Level 1 tutorial sequence. */
export type TutorialStepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** Semantic step identifiers matching docs/TUTORIAL_FLOW.md. */
export type TutorialStepId =
  | 'INTRODUCTION'
  | 'INTRODUCE_CHRONO_CORE'
  | 'EXTRACT_TIME'
  | 'TRANSFER_TIME'
  | 'TIMELINE_SWITCHING'
  | 'DISCOVER_RESULT'
  | 'CROSS_BRIDGE'
  | 'ACTIVATE_CHRONO_ANCHOR'
  | 'TUTORIAL_COMPLETION';

/** Overall lifecycle state of the player's tutorial progress. */
export type TutorialStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'SKIPPED'
  | 'COMPLETED';

/** Specific UI element highlighted by Chrono Guide during a tutorial step. */
export type TutorialUIHighlightTarget =
  | 'CONTINUE_BUTTON'
  | 'CHRONO_CORE_HUD'
  | 'EXTRACT_BUTTON'
  | 'TRANSFER_BUTTON'
  | 'TIMELINE_PAST'
  | 'TIMELINE_PRESENT'
  | 'TIMELINE_FUTURE'
  | 'CROSS_BRIDGE_BUTTON'
  | 'ACTIVATE_ANCHOR_BUTTON'
  | 'CONTINUE_TO_LEVEL_2'
  | null;

/** Action the player is expected to perform during the active tutorial step. */
export type TutorialRequiredAction =
  | 'CLICK_CONTINUE'
  | 'EXTRACT_TIME'
  | 'TRANSFER_TIME'
  | 'SWITCH_TIMELINE'
  | 'CROSS_BRIDGE'
  | 'ACTIVATE_ANCHOR'
  | 'FINISH_TUTORIAL';

/** Domain event or arrival trigger that advances the tutorial step. */
export type TutorialExpectedEvent =
  | 'UI_CONTINUE'
  | 'CHRONO_ACTION_EXTRACT'
  | 'CHRONO_ACTION_TRANSFER'
  | 'TIMELINE_CHANGED_FUTURE'
  | 'GUIDED_MOVEMENT_ARRIVED'
  | 'PUZZLE_COMPLETED';

/** Data-driven configuration for a single step in the tutorial flow. */
export interface TutorialStepDefinition {
  stepNumber: TutorialStepNumber;
  id: TutorialStepId;
  title: string;
  message: string;
  highlightedUIControl: TutorialUIHighlightTarget;
  highlightedObjectId: WorldObjectId | null;
  cameraFocusPosition: WorldPosition | null;
  requiredAction: TutorialRequiredAction;
  expectedEvent: TutorialExpectedEvent;
  dimUnrelatedUI: boolean;
  wrongActionHint: string;
}

/** Runtime tutorial snapshot shared with React UI and 3D camera/movement systems. */
export interface TutorialState {
  isActive: boolean;
  levelId: string;
  status: TutorialStatus;
  currentStepNumber: TutorialStepNumber;
  currentStepId: TutorialStepId;
  totalSteps: 9;
  completedSteps: readonly TutorialStepId[];
  isSkipped: boolean;
  isCompleted: boolean;
  highlightedUIControl: TutorialUIHighlightTarget;
  highlightedObjectId: WorldObjectId | null;
  cameraFocusPosition: WorldPosition | null;
  requiredAction: TutorialRequiredAction;
  expectedEvent: TutorialExpectedEvent;
  dimUnrelatedUI: boolean;
  instructionTitle: string;
  instructionMessage: string;
  feedbackMessage: string | null;
  progressRatio: number;
  canSkip: boolean;
  replayEnabled: boolean;
}
