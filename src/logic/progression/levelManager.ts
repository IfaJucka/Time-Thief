/**
 * Pure TypeScript LevelManager registering playable LevelDataBundles,
 * querying registered levels, and enforcing LEVEL_NOT_FOUND vs LEVEL_LOCKED.
 */

import {
  PLAYABLE_RELEASE_LEVEL_COUNT,
  type LevelDefinition,
  type WorldId,
  type WorldProgressState,
} from '../../shared';
import { createRejectionData, type RejectionData } from '../common/errors';
import type { LogicEngineOptions } from '../common/options';
import { BROKEN_BRIDGE_BUNDLE } from '../data/brokenBridgeLevel';
import type { LevelDataBundle } from '../puzzle/objectStateEngine';

/** Result of checking whether a level ID is registered and accessible. */
export type LevelAccessResult =
  | {
      readonly allowed: true;
      readonly bundle: LevelDataBundle;
    }
  | {
      readonly allowed: false;
      readonly rejectedReason: 'LEVEL_NOT_FOUND' | 'LEVEL_LOCKED';
      readonly data: RejectionData;
    };

/**
 * Pure registry and access-control manager for playable LevelDataBundles.
 * Defaults to registering only BROKEN_BRIDGE_BUNDLE; accepts injected bundles for tests.
 */
export class LevelManager {
  private readonly bundlesById = new Map<string, LevelDataBundle>();
  private readonly orderedBundles: readonly LevelDataBundle[];
  private readonly allowUnreleasedCampaign: boolean;

  constructor(
    bundles: readonly LevelDataBundle[] = [BROKEN_BRIDGE_BUNDLE],
    options: Pick<LogicEngineOptions, 'allowUnreleasedCampaign'> = {},
  ) {
    this.allowUnreleasedCampaign = options.allowUnreleasedCampaign ?? false;
    const uniqueOrdered: LevelDataBundle[] = [];
    for (const bundle of bundles) {
      if (!this.bundlesById.has(bundle.level.id)) {
        this.bundlesById.set(bundle.level.id, bundle);
        uniqueOrdered.push(bundle);
      }
    }
    this.orderedBundles = uniqueOrdered;
  }

  /** Returns true if a playable LevelDataBundle is registered for `levelId`. */
  hasLevel(levelId: string): boolean {
    return this.bundlesById.has(levelId);
  }

  /** Returns the registered LevelDataBundle for `levelId`, or undefined if not registered. */
  getBundle(levelId: string): LevelDataBundle | undefined {
    return this.bundlesById.get(levelId);
  }

  /** Returns all registered LevelDefinitions in registration order. */
  getRegisteredLevels(): readonly LevelDefinition[] {
    return this.orderedBundles.map((bundle) => bundle.level);
  }

  /** Returns all registered LevelDefinitions belonging to `worldId`. */
  getRegisteredLevelsForWorld(worldId: WorldId): readonly LevelDefinition[] {
    return this.orderedBundles
      .filter((bundle) => bundle.level.worldId === worldId)
      .map((bundle) => bundle.level);
  }

  /**
   * Validates both registration (`LEVEL_NOT_FOUND`) and unlock status (`LEVEL_LOCKED`).
   * Completed levels remain replayable.
   */
  checkLevelAccess(
    levelId: string,
    progression: WorldProgressState,
  ): LevelAccessResult {
    const bundle = this.bundlesById.get(levelId);
    if (!bundle) {
      return {
        allowed: false,
        rejectedReason: 'LEVEL_NOT_FOUND',
        data: createRejectionData('LEVEL_NOT_FOUND'),
      };
    }

    if (
      !this.allowUnreleasedCampaign &&
      bundle.level.levelNumber > PLAYABLE_RELEASE_LEVEL_COUNT
    ) {
      return {
        allowed: false,
        rejectedReason: 'LEVEL_LOCKED',
        data: createRejectionData('LEVEL_LOCKED'),
      };
    }

    const worldRecord = progression.worlds[bundle.level.worldId];
    const levelRecord = progression.levels[levelId];

    if (
      !worldRecord ||
      worldRecord.status === 'LOCKED' ||
      !levelRecord ||
      levelRecord.status === 'LOCKED'
    ) {
      return {
        allowed: false,
        rejectedReason: 'LEVEL_LOCKED',
        data: createRejectionData('LEVEL_LOCKED'),
      };
    }

    return {
      allowed: true,
      bundle,
    };
  }
}
