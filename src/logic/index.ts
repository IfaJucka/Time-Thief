/**
 * Public barrel export for TIME THIEF pure TypeScript game logic (src/logic/).
 * Remains strictly decoupled from React, Three.js, DOM, and src/bridge/.
 */

export {
  createEventMetadataFactory,
  createStepClock,
} from './common/clock';
export type {
  EventMetadataFactory,
  LogicClock,
} from './common/clock';

export { createLogicContext } from './common/context';
export type { LogicContext } from './common/context';

export {
  assertNever,
  createRejectionData,
  getRejectionMessage,
} from './common/errors';
export type {
  LogicErrorCode,
  LogicRejectionCode,
  RejectionData,
} from './common/errors';

export { deepFreeze } from './common/freeze';
export type { LogicEngineOptions } from './common/options';

export {
  ChronoCoreSystem,
  createInitialChronoCoreState,
} from './chrono/chronoCoreSystem';
export type {
  ChronoExecutionOutput,
  EnergyWellCollectionOutput,
} from './chrono/chronoCoreSystem';

export {
  TimelineManager,
  createInitialTimelineState,
  hasWalkableRiverCrossing,
  resolveSafePositionForEra,
} from './timeline/timelineManager';
export type { TimelineSwitchOutput } from './timeline/timelineManager';

export {
  ObjectStateEngine,
  cloneObjectsMap,
  createInitialObjectsFromLevel,
} from './puzzle/objectStateEngine';
export type {
  ActionStateTransition,
  EraStateCatalog,
  LevelDataBundle,
  ObjectStateUpdateOutput,
  ObjectiveRule,
} from './puzzle/objectStateEngine';

export { PuzzleValidator } from './puzzle/puzzleValidator';
export type {
  AnchorActivationOutput,
  PuzzleCompletionMetrics,
  PuzzleEvaluationOutput,
} from './puzzle/puzzleValidator';

export {
  BROKEN_BRIDGE_BUNDLE,
  BROKEN_BRIDGE_LEVEL,
} from './data/brokenBridgeLevel';

export {
  CAMPAIGN_LEVEL_BUNDLES,
  LEVEL_25_ENDING_OPTIONS,
  PEDESTAL_TO_ENDING,
} from './data/campaignLevels';

export { BROKEN_BRIDGE_TUTORIAL_CONFIG } from './data/brokenBridgeTutorial';
export { WORLD_DEFINITIONS } from './data/worldsCatalog';

export { LevelManager } from './progression/levelManager';
export type { LevelAccessResult } from './progression/levelManager';

export {
  DEFAULT_GAME_SETTINGS,
  WorldProgressionManager,
} from './progression/worldProgressionManager';
export type { WorldProgressionUpdateOutput } from './progression/worldProgressionManager';

export { TutorialProgressionManager } from './tutorial/tutorialProgressionManager';
export type {
  TutorialStartOptions,
  TutorialTransitionOutput,
  TutorialValidationOutput,
} from './tutorial/tutorialProgressionManager';

export { EventHistory } from './history/eventHistory';

export { computeStarRating } from './scoring/stars';

export {
  ImpactReportGenerator,
  formatImpactReportLines,
} from './reports/impactReportGenerator';
export type {
  GeneratedImpactReport,
  ImpactReportInput,
} from './reports/impactReportGenerator';

export {
  TimeThiefEngine,
  createTimeThiefEngine,
} from './engine/timeThiefEngine';
