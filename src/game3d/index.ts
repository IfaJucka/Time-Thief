export { GameCanvas } from './scenes/GameCanvas';
export type { GameCanvasProps } from './scenes/GameCanvas';

export {
  Game3DBridgeProvider,
  PlayerPositionSync,
  useGame3DBridge,
  useGameSelector,
  useWorld3DEvents,
} from './bridge';
export type { Game3DBridge, Game3DBridgeProviderProps } from './bridge';

export { CONTROLS } from './config/controls';
export { ThirdPersonCamera } from './camera/ThirdPersonCamera';
export type { ThirdPersonCameraProps } from './camera/ThirdPersonCamera';

export { EnvironmentManager } from './environment/EnvironmentManager';
export { LowPolyEnvironment } from './environment/LowPolyEnvironment';

export { EffectsManager } from './effects/EffectsManager';
export type { EffectsManagerProps } from './effects/EffectsManager';

export {
  BridgeView,
  ChronoAnchorView,
  EnergyWellView,
  LandmarkView,
  ObjectRenderer,
  SeedPlotView,
  TreeView,
} from './objects';
export type { ObjectRendererProps, ObjectVisualFlags } from './objects';

export { PlaceholderPlayer } from './player/PlaceholderPlayer';
export type { PlaceholderPlayerProps } from './player/PlaceholderPlayer';
export { PlayerModel } from './player/PlayerModel';
export type { PlayerModelProps } from './player/PlayerModel';
export { PlayerController } from './player/PlayerController';
export type { PlayerControllerProps } from './player/PlayerController';

export { InteractionSystem } from './systems/InteractionSystem';
export type { InteractionSystemProps } from './systems/InteractionSystem';
export { selectInteractionTarget } from './systems/interactionTarget';
export type {
  EnergyWellInteractionTarget,
  InteractionTarget,
  ObjectInteractionTarget,
} from './systems/interactionTarget';
export {
  buildGuidedCrossingPath,
  requestGuidedCrossing,
} from './systems/guidedCrossing';
