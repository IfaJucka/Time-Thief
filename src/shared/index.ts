/**
 * Public barrel export for all shared TIME THIEF types and constants.
 * Import from '../shared' or '@/shared' rather than duplicating definitions.
 */

export {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_ENERGY_WELL_RECHARGE,
  CHRONO_EXTRACT_COST,
  CHRONO_FRAGMENT_IDS,
  CHRONO_MAX_HELD_CHARGES,
  CHRONO_TRANSFER_COST,
  DARK_CHRONO_COLORS,
  DEFAULT_CHARACTER_ID,
  DEFAULT_INTERACTION_RADIUS,
  DEFAULT_TIMELINE_ERA,
  ENDING_IDS,
  LEVELS_PER_WORLD,
  MVP_LEVEL_ID,
  PLAYABLE_RELEASE_LEVEL_COUNT,
  PLAYABLE_RELEASE_LEVEL_IDS,
  SAVE_SCHEMA_VERSION,
  TIMELINE_ERAS,
  TIMELINE_ERA_ORDER,
  TIMELINE_SWITCH_COST,
  TIMELINE_YEARS,
  TOTAL_LEVELS,
  TOTAL_WORLDS,
  TUTORIAL_TOTAL_STEPS,
  WORLD_IDS,
} from './constants';

export type {
  ActiveTimeline,
  TimelineEra,
  TimelineEraInfo,
  TimelineState,
  TimelineTransition,
  TimelineYear,
} from './timeline.types';

export type {
  ChronoActionFailure,
  ChronoActionFailureReason,
  ChronoActionRequest,
  ChronoActionResult,
  ChronoActionSuccess,
  ChronoActionType,
  ChronoCoreState,
  ChronoEnergyState,
  ExtractTimeRequest,
  TimeCharge,
  TimeEssenceType,
  TransferTimeRequest,
} from './chrono.types';

export type {
  BridgeState,
  BrokenBridgeObjectId,
  CausalRule,
  ChronoAnchorState,
  ChronoFragmentId,
  EnergyWellDefinition,
  EraObjectState,
  TimelineObjectStates,
  TreeGrowthState,
  WorldDefinition,
  WorldId,
  WorldLandmark,
  WorldLayout,
  WorldNumber,
  WorldObject,
  WorldObjectId,
  WorldObjectType,
  WorldPosition,
  WorldTheme,
} from './world.types';

export type {
  TutorialExpectedEvent,
  TutorialRequiredAction,
  TutorialState,
  TutorialStatus,
  TutorialStepDefinition,
  TutorialStepId,
  TutorialStepNumber,
  TutorialUIHighlightTarget,
} from './tutorial.types';

export type {
  EndingId,
  EndingOption,
  LevelCollectibleDefinition,
  LevelCompletionCondition,
  LevelCompletionInfo,
  LevelDefinition,
  LevelDifficulty,
  LevelReward,
  LevelTutorialConfig,
  PuzzleObjective,
  PuzzleState,
  PuzzleStatus,
  PuzzleValidationResult,
  StarRating,
  TimelineImpactEntry,
} from './puzzle.types';

export type {
  GameSettingsData,
  LevelProgressRecord,
  LevelUnlockStatus,
  SaveProgressData,
  SaveValidationResult,
  SingleWorldProgress,
  WorldProgressState,
  WorldUnlockStatus,
} from './progression.types';

export type {
  ChronoActionEvent,
  ChronoFragmentCollectedEvent,
  EndingSelectedEvent,
  EnergyWellCollectedEvent,
  GameEvent,
  GameEventMetadata,
  ObjectStateChangedEvent,
  PuzzleCompletedEvent,
  TimelineChangedEvent,
  TutorialCompletedEvent,
  TutorialSkippedEvent,
  TutorialStepCompletedEvent,
  TutorialStepStartedEvent,
  WorldUnlockedEvent,
} from './events.types';

export type {
  CharacterId,
  CharacterProfile,
  GameEnginePort,
  GameProgress,
  GameScreen,
  GameSessionState,
  LevelState,
  LogicStepResult,
  PlayerState,
} from './game.types';
