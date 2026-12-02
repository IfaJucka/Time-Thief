/**
 * Pure guided-crossing waypoint generator + lightweight external trigger API
 * so Lead/Member A can invoke requestGuidedCrossing() from the tutorial "Cross Bridge" button.
 */

import type { WorldPosition } from '../../shared';
import type { Rect2D } from '../config/level1Layout';

export type GuidedCrossingListener = () => void;

const listeners = new Set<GuidedCrossingListener>();

/**
 * Requests the active PlayerController to execute Step 7 guided traversal
 * from safeWestBankAnchor across the walkable bridge to safeEastBankAnchor.
 * Returns true if at least one active scene listener received the request.
 */
export function requestGuidedCrossing(): boolean {
  if (listeners.size === 0) {
    console.warn('[GuidedCrossing] No active 3D scene listener registered.');
    return false;
  }
  for (const listener of listeners) {
    listener();
  }
  return true;
}

export function subscribeGuidedCrossingRequests(
  listener: GuidedCrossingListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Generates deterministic collision-safe waypoints across the bridge centerline
 * from safeWestBankAnchor to safeEastBankAnchor.
 */
export function buildGuidedCrossingPath(
  safeWestBankAnchor: WorldPosition,
  safeEastBankAnchor: WorldPosition,
  bridgeRect: Rect2D,
): WorldPosition[] {
  const bridgeCenterZ = (bridgeRect.minZ + bridgeRect.maxZ) * 0.5;
  const bridgeCenterX = (bridgeRect.minX + bridgeRect.maxX) * 0.5;

  return [
    { x: safeWestBankAnchor.x, y: safeWestBankAnchor.y, z: safeWestBankAnchor.z },
    { x: bridgeRect.minX - 0.35, y: safeWestBankAnchor.y, z: bridgeCenterZ },
    { x: bridgeCenterX, y: safeWestBankAnchor.y, z: bridgeCenterZ },
    { x: bridgeRect.maxX + 0.35, y: safeEastBankAnchor.y, z: bridgeCenterZ },
    { x: safeEastBankAnchor.x, y: safeEastBankAnchor.y, z: safeEastBankAnchor.z },
  ];
}
