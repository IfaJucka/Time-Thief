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

export { ThirdPersonCamera } from './camera/ThirdPersonCamera';
export type { ThirdPersonCameraProps } from './camera/ThirdPersonCamera';

export { EnvironmentManager } from './environment/EnvironmentManager';
export { LowPolyEnvironment } from './environment/LowPolyEnvironment';

export { PlaceholderPlayer } from './player/PlaceholderPlayer';
export type { PlaceholderPlayerProps } from './player/PlaceholderPlayer';
export { PlayerModel } from './player/PlayerModel';
export type { PlayerModelProps } from './player/PlayerModel';
export { PlayerController } from './player/PlayerController';
export type { PlayerControllerProps } from './player/PlayerController';
