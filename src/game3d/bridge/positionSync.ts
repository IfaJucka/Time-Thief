import type { WorldPosition } from '../../shared';
import type { Game3DBridge } from './Game3DBridgeContext';

const POSITION_SYNC_INTERVAL_SEC = 0.1; // ~10 Hz max
const POSITION_EPSILON = 1e-4;
const ROTATION_EPSILON = 1e-3;

/**
 * Accumulator-driven (~10 Hz max) player position dispatcher for use inside R3F useFrame.
 * Avoids per-frame React state and ensures a final "stopped" update is dispatched immediately
 * when movement halts.
 */
export class PlayerPositionSync {
  private accumulatorSec = 0;
  private hasSentInitial = false;
  private lastPosition: WorldPosition = { x: 0, y: 0, z: 0 };
  private lastRotationY = 0;
  private lastIsMoving = false;

  reset(position: WorldPosition, rotationY: number): void {
    this.accumulatorSec = 0;
    this.hasSentInitial = false;
    this.lastPosition = { x: position.x, y: position.y, z: position.z };
    this.lastRotationY = rotationY;
    this.lastIsMoving = false;
  }

  /**
   * Call once per frame from useFrame. Dispatches UPDATE_PLAYER_POSITION at <=10 Hz
   * when transform or movement state changed, or immediately when stopping.
   */
  update(
    bridge: Game3DBridge,
    deltaSec: number,
    position: WorldPosition,
    rotationY: number,
    isMoving: boolean,
  ): boolean {
    if (!bridge.isReady()) {
      return false;
    }

    this.accumulatorSec += deltaSec;

    const moved =
      !this.hasSentInitial ||
      Math.abs(position.x - this.lastPosition.x) > POSITION_EPSILON ||
      Math.abs(position.y - this.lastPosition.y) > POSITION_EPSILON ||
      Math.abs(position.z - this.lastPosition.z) > POSITION_EPSILON ||
      Math.abs(rotationY - this.lastRotationY) > ROTATION_EPSILON;

    const stoppedNow = this.lastIsMoving && !isMoving;
    const movementChanged = isMoving !== this.lastIsMoving;

    if (!moved && !movementChanged) {
      return false;
    }

    if (!stoppedNow && this.hasSentInitial && this.accumulatorSec < POSITION_SYNC_INTERVAL_SEC) {
      return false;
    }

    this.flush(bridge, position, rotationY, isMoving);
    return true;
  }

  /**
   * Force an immediate position update (e.g., after era-change safe relocation).
   */
  flush(
    bridge: Game3DBridge,
    position: WorldPosition,
    rotationY: number,
    isMoving: boolean,
  ): void {
    if (!bridge.isReady()) {
      return;
    }

    this.accumulatorSec = 0;
    this.hasSentInitial = true;
    this.lastPosition = { x: position.x, y: position.y, z: position.z };
    this.lastRotationY = rotationY;
    this.lastIsMoving = isMoving;

    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: position.x, y: position.y, z: position.z },
      rotationY,
      isMoving,
    });
  }
}
