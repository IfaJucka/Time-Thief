import type { ComponentType } from 'react';
import type { WorldId } from '../../../shared';
import { FallbackWorldKit } from './FallbackWorldKit';
import { World1Kit } from './World1Kit';
import { World2Kit, World3Kit, World4Kit, World5Kit } from './WorldThemedKits';
import type { WorldKitProps } from './types';

export type { WorldKitProps } from './types';

/**
 * Registry mapping WorldId -> 3D world environment kit component.
 */
export const WORLD_KIT_REGISTRY: Partial<Record<WorldId, ComponentType<WorldKitProps>>> =
  {
    'world-1': World1Kit,
    'world-2': World2Kit,
    'world-3': World3Kit,
    'world-4': World4Kit,
    'world-5': World5Kit,
  };

export function getWorldKit(worldId: WorldId): ComponentType<WorldKitProps> {
  return WORLD_KIT_REGISTRY[worldId] ?? FallbackWorldKit;
}
