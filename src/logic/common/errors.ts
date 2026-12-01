/**
 * Machine-readable rejection codes and exhaustive helpers for pure game logic.
 * Uses ChronoActionFailureReason from src/shared/ where applicable and defines
 * LogicErrorCode for non-Chrono-Core domain rejections.
 */

import type { ChronoActionFailureReason } from '../../shared';

/** Standardized machine-readable failure codes outside ChronoActionFailureReason. */
export type LogicErrorCode =
  | 'GAME_PAUSED'
  | 'TIMELINE_LOCKED'
  | 'SAME_TIMELINE'
  | 'ENERGY_WELL_NOT_FOUND'
  | 'ENERGY_WELL_ALREADY_CONSUMED'
  | 'ENERGY_WELL_WRONG_ERA'
  | 'ENERGY_WELL_LOCKED'
  | 'ENERGY_WELL_OUT_OF_RANGE'
  | 'ANCHOR_NOT_FOUND'
  | 'ANCHOR_WRONG_ERA'
  | 'ANCHOR_OBJECTIVES_INCOMPLETE'
  | 'ANCHOR_OUT_OF_RANGE'
  | 'LEVEL_NOT_FOUND'
  | 'LEVEL_LOCKED'
  | 'TUTORIAL_NOT_ACTIVE'
  | 'TUTORIAL_NOT_SKIPPABLE'
  | 'ENDING_NOT_AVAILABLE'
  | 'INVALID_SAVE_DATA'
  | 'NOT_IMPLEMENTED';

/** Complete union of all machine-readable rejection codes emitted by src/logic/. */
export type LogicRejectionCode = ChronoActionFailureReason | LogicErrorCode;

/** Structured rejection payload placed in LogicStepResult.data for non-Chrono rejections. */
export interface RejectionData {
  readonly code: LogicRejectionCode;
  readonly message: string;
}

/** Exhaustiveness helper ensuring switch statements handle every union member. */
export function assertNever(value: never): never {
  throw new Error(`Unhandled logic rejection code: ${String(value)}`);
}

/**
 * Maps every LogicRejectionCode to a human-readable message with an exhaustive switch
 * so adding new codes triggers a compile-time error if unhandled.
 */
export function getRejectionMessage(code: LogicRejectionCode): string {
  switch (code) {
    case 'INSUFFICIENT_ENERGY':
      return 'Insufficient Chrono Energy to perform this action.';
    case 'CHARGE_SLOT_FULL':
      return 'Chrono Core already holds a time charge. Transfer it before extracting again.';
    case 'NO_HELD_CHARGE':
      return 'No time charge is currently held in the Chrono Core.';
    case 'OBJECT_NOT_FOUND':
      return 'Target object does not exist in the current level.';
    case 'OBJECT_NOT_ELIGIBLE':
      return 'Target object cannot accept or provide time in the current timeline.';
    case 'INCOMPATIBLE_ESSENCE':
      return 'The held time essence is incompatible with the target object.';
    case 'WRONG_TIMELINE':
      return 'Action requested for a timeline that is not currently active.';
    case 'TUTORIAL_STEP_BLOCKED':
      return 'Follow the active Chrono Guide step before performing this action.';
    case 'GAME_PAUSED':
      return 'Cannot perform gameplay actions while the session is paused.';
    case 'TIMELINE_LOCKED':
      return 'The target timeline era is locked in this level.';
    case 'SAME_TIMELINE':
      return 'Already in the requested timeline era.';
    case 'ENERGY_WELL_NOT_FOUND':
      return 'Chrono Energy well was not found in this level.';
    case 'ENERGY_WELL_ALREADY_CONSUMED':
      return 'This Chrono Energy well has already been consumed.';
    case 'ENERGY_WELL_WRONG_ERA':
      return 'Switch to the energy well timeline era to collect it.';
    case 'ENERGY_WELL_LOCKED':
      return 'Complete the prerequisite objective to unlock this Chrono Energy well.';
    case 'ENERGY_WELL_OUT_OF_RANGE':
      return 'Move closer to the Chrono Energy well to collect it.';
    case 'ANCHOR_NOT_FOUND':
      return 'Chrono Anchor object was not found in this level.';
    case 'ANCHOR_WRONG_ERA':
      return 'Switch to the required timeline era to activate the Chrono Anchor.';
    case 'ANCHOR_OBJECTIVES_INCOMPLETE':
      return 'Complete all required level objectives before activating the Chrono Anchor.';
    case 'ANCHOR_OUT_OF_RANGE':
      return 'Move closer to the Chrono Anchor to activate it.';
    case 'LEVEL_NOT_FOUND':
      return 'Requested level definition was not found.';
    case 'LEVEL_LOCKED':
      return 'Requested level is currently locked.';
    case 'TUTORIAL_NOT_ACTIVE':
      return 'No guided tutorial is currently active.';
    case 'TUTORIAL_NOT_SKIPPABLE':
      return 'The guided tutorial cannot be skipped at this time.';
    case 'ENDING_NOT_AVAILABLE':
      return 'Ending selection is not available in the current level state.';
    case 'INVALID_SAVE_DATA':
      return 'Provided save data failed schema validation.';
    case 'NOT_IMPLEMENTED':
      return 'This feature is not implemented yet in the current logic module.';
    default:
      return assertNever(code);
  }
}

/** Builds a RejectionData object for LogicStepResult.data using getRejectionMessage. */
export function createRejectionData(code: LogicRejectionCode): RejectionData {
  return {
    code,
    message: getRejectionMessage(code),
  };
}
