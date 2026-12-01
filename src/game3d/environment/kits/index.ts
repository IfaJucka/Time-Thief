import type { ComponentType } from 'react';
import type { WorldId } from '../../../shared';
import { FallbackWorldKit } from './FallbackWorldKit';
import { Level1Kit } from './Level1Kit';
import type { WorldKitProps } from './types';

export type { WorldKitProps } from './types';

/**
 * Registry mapping WorldId -> 3D world environment kit component.
 */
export const WORLD_KIT_REGISTRY: Partial<Record<WorldId, ComponentType<WorldKitProps>>> =
  {
    'world-1': Level1Kit,
  };

export function getWorldKit(worldId: WorldId): ComponentType<WorldKitProps> {
  return WORLD_KIT_REGISTRY[worldId] ?? FallbackWorldKit;
}
