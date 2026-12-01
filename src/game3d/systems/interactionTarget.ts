/**
 * Pure TypeScript interaction target selector (no React, Three.js, or DOM imports).
 */

import type {
  EnergyWellDefinition,
  EraObjectState,
  TimelineEra,
  WorldObject,
  WorldObjectId,
  WorldPosition,
} from '../../shared';
import { DEFAULT_INTERACTION_RADIUS } from '../../shared';

export interface ObjectInteractionTarget {
  kind: 'OBJECT';
  id: WorldObjectId;
  distance: number;
  object: WorldObject;
  eraState: EraObjectState;
}

export interface EnergyWellInteractionTarget {
  kind: 'ENERGY_WELL';
  id: string;
  distance: number;
  well: EnergyWellDefinition;
}

export type InteractionTarget =
  | ObjectInteractionTarget
  | EnergyWellInteractionTarget;

/**
 * Selects the nearest visible WorldObject or unconsumed EnergyWell in the active era
 * within its interaction radius (falling back to DEFAULT_INTERACTION_RADIUS).
 */
export function selectInteractionTarget(
  playerPos: WorldPosition,
  objects: Readonly<Record<WorldObjectId, WorldObject>> | readonly WorldObject[],
  wells: readonly EnergyWellDefinition[],
  era: TimelineEra,
  defaultRadius: number = DEFAULT_INTERACTION_RADIUS,
): InteractionTarget | null {
  const objectList: readonly WorldObject[] = Array.isArray(objects)
    ? objects
    : Object.values(objects);

  let bestTarget: InteractionTarget | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const obj of objectList) {
    const eraState = obj.statesByEra[era];
    if (!eraState.isVisible) {
      continue;
    }

    const radius = obj.interactionRadius > 0 ? obj.interactionRadius : defaultRadius;
    const distance = Math.hypot(
      obj.position.x - playerPos.x,
      obj.position.y - playerPos.y,
      obj.position.z - playerPos.z,
    );

    if (distance <= radius && distance < bestDistance) {
      bestDistance = distance;
      bestTarget = {
        kind: 'OBJECT',
        id: obj.id,
        distance,
        object: obj,
        eraState,
      };
    }
  }

  for (const well of wells) {
    if (well.era !== era || well.consumed) {
      continue;
    }

    const distance = Math.hypot(
      well.position.x - playerPos.x,
      well.position.y - playerPos.y,
      well.position.z - playerPos.z,
    );

    if (distance <= defaultRadius && distance < bestDistance) {
      bestDistance = distance;
      bestTarget = {
        kind: 'ENERGY_WELL',
        id: well.id,
        distance,
        well,
      };
    }
  }

  return bestTarget;
}
