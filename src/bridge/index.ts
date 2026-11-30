/**
 * Public barrel export for the TIME THIEF integration bridge (src/bridge/).
 */

export { GameBridge, createGameBridge } from './gameBridge';
export { createUIGameAdapter } from './uiGameAdapter';
export {
  bindGameSystemSink,
  bindUIEventSink,
  bindWorld3DEventSink,
} from './gameEventAdapter';

export type { UIGameAdapter } from './uiGameAdapter';
export type {
  GameSystemEventSink,
  UIHudEventSink,
  World3DEventSink,
} from './gameEventAdapter';

export type {
  ActivateAnchorCommand,
  AdvanceTutorialCommand,
  BridgeCommand,
  BridgeCommandResponse,
  BridgeError,
  BridgeErrorCode,
  BridgeErrorListener,
  BridgeEvent,
  BridgeFailureResponse,
  BridgeSuccessResponse,
  CollectEnergyWellCommand,
  ExtractTimeCommand,
  FocusObjectCommand,
  GameEventListener,
  GameStateListener,
  IGameBridge,
  InspectObjectCommand,
  LoadSaveDataCommand,
  PuzzleCompletionListener,
  ReplayTutorialCommand,
  RestartLevelCommand,
  SelectEndingCommand,
  SetPausedCommand,
  SkipTutorialCommand,
  StartLevelCommand,
  SwitchTimelineCommand,
  TransferTimeCommand,
  Unsubscribe,
  UpdatePlayerPositionCommand,
} from './bridge.types';
