import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_BUNDLE,
  BROKEN_BRIDGE_LEVEL,
  LevelManager,
  getRejectionMessage,
} from '../../src/logic';
import type { LevelDataBundle } from '../../src/logic';
import {
  CHRONO_FRAGMENT_IDS,
  LEVELS_PER_WORLD,
  MVP_LEVEL_ID,
  WORLD_IDS,
} from '../../src/shared';
import type {
  SingleWorldProgress,
  WorldId,
  WorldNumber,
  WorldProgressState,
} from '../../src/shared';

function buildProgressionFixture(overrides?: {
  level2Status?: 'LOCKED' | 'UNLOCKED' | 'COMPLETED';
  level1Status?: 'LOCKED' | 'UNLOCKED' | 'COMPLETED';
  world2Status?: 'LOCKED' | 'UNLOCKED' | 'COMPLETED';
}): WorldProgressState {
  const worlds = {} as Record<WorldId, SingleWorldProgress>;
  for (let idx = 0; idx < WORLD_IDS.length; idx += 1) {
    const worldId = WORLD_IDS[idx];
    const fragmentId = CHRONO_FRAGMENT_IDS[idx];
    if (!worldId || !fragmentId) continue;
    const worldNumber = (idx + 1) as WorldNumber;
    worlds[worldId] = {
      worldId,
      worldNumber,
      status:
        worldNumber === 1
          ? 'UNLOCKED'
          : worldNumber === 2
            ? (overrides?.world2Status ?? 'LOCKED')
            : 'LOCKED',
      unlockedLevelIds: worldNumber === 1 ? [MVP_LEVEL_ID] : [],
      completedLevelIds: [],
      completedLevelCount: 0,
      totalLevels: 5,
      completionPercentage: 0,
      starsEarned: 0,
      maxStars: LEVELS_PER_WORLD * 3,
      chronoFragmentCollected: false,
      chronoFragmentId: fragmentId,
    };
  }

  return {
    currentWorldId: 'world-1',
    currentLevelId: MVP_LEVEL_ID,
    unlockedWorldIds: ['world-1'],
    completedWorldIds: [],
    collectedFragments: [],
    worlds,
    levels: {
      [MVP_LEVEL_ID]: {
        levelId: MVP_LEVEL_ID,
        levelNumber: 1,
        worldId: 'world-1',
        status: overrides?.level1Status ?? 'UNLOCKED',
        stars: 0,
        bestRemainingEnergy: null,
        actionsTaken: null,
        bestCompletionMs: null,
        objectivesCompleted: 0,
        totalObjectives: 3,
        collectiblesFound: [],
        completedAtMs: null,
      },
      'forgotten-gate': {
        levelId: 'forgotten-gate',
        levelNumber: 2,
        worldId: 'world-1',
        status: overrides?.level2Status ?? 'LOCKED',
        stars: 0,
        bestRemainingEnergy: null,
        actionsTaken: null,
        bestCompletionMs: null,
        objectivesCompleted: 0,
        totalObjectives: 1,
        collectiblesFound: [],
        completedAtMs: null,
      },
    },
    totalCompletedLevels: 0,
    overallCompletionPercentage: 0,
  };
}

function createCustomBundle(id: string, levelNumber: number, worldId: WorldId): LevelDataBundle {
  return {
    ...BROKEN_BRIDGE_BUNDLE,
    level: {
      ...BROKEN_BRIDGE_LEVEL,
      id,
      levelNumber,
      worldId,
      worldNumber: (WORLD_IDS.indexOf(worldId) + 1) as WorldNumber,
      name: `Custom ${id}`,
      tutorial: undefined,
    },
  };
}

describe('LevelManager (Module 6)', () => {
  it('registers only BROKEN_BRIDGE_BUNDLE by default', () => {
    const manager = new LevelManager();

    expect(manager.hasLevel(MVP_LEVEL_ID)).toBe(true);
    expect(manager.hasLevel('forgotten-gate')).toBe(false);
    expect(manager.getBundle(MVP_LEVEL_ID)).toBe(BROKEN_BRIDGE_BUNDLE);
    expect(manager.getRegisteredLevels()).toEqual([BROKEN_BRIDGE_LEVEL]);
    expect(manager.getRegisteredLevelsForWorld('world-1')).toEqual([
      BROKEN_BRIDGE_LEVEL,
    ]);
    expect(manager.getRegisteredLevelsForWorld('world-2')).toEqual([]);
  });

  it('returns LEVEL_NOT_FOUND for unregistered levels even when progression marks them unlocked', () => {
    const manager = new LevelManager();
    const progression = buildProgressionFixture({ level2Status: 'UNLOCKED' });

    const missingUnknown = manager.checkLevelAccess('unknown-level', progression);
    expect(missingUnknown.allowed).toBe(false);
    if (!missingUnknown.allowed) {
      expect(missingUnknown.rejectedReason).toBe('LEVEL_NOT_FOUND');
      expect(missingUnknown.data).toEqual({
        code: 'LEVEL_NOT_FOUND',
        message: getRejectionMessage('LEVEL_NOT_FOUND'),
      });
    }

    const unregisteredUpcoming = manager.checkLevelAccess(
      'forgotten-gate',
      progression,
    );
    expect(unregisteredUpcoming.allowed).toBe(false);
    if (!unregisteredUpcoming.allowed) {
      expect(unregisteredUpcoming.rejectedReason).toBe('LEVEL_NOT_FOUND');
    }
  });

  it('rejects registered locked levels with LEVEL_LOCKED', () => {
    const customLevel2 = createCustomBundle('forgotten-gate', 2, 'world-1');
    const manager = new LevelManager([BROKEN_BRIDGE_BUNDLE, customLevel2]);
    const progression = buildProgressionFixture({ level2Status: 'LOCKED' });

    const access = manager.checkLevelAccess('forgotten-gate', progression);
    expect(access.allowed).toBe(false);
    if (!access.allowed) {
      expect(access.rejectedReason).toBe('LEVEL_LOCKED');
      expect(access.data).toEqual({
        code: 'LEVEL_LOCKED',
        message: getRejectionMessage('LEVEL_LOCKED'),
      });
    }
  });

  it('allows access to unlocked levels and replay of completed levels', () => {
    const customLevel2 = createCustomBundle('forgotten-gate', 2, 'world-1');
    const manager = new LevelManager([BROKEN_BRIDGE_BUNDLE, customLevel2]);

    const unlockedProgression = buildProgressionFixture({
      level1Status: 'COMPLETED',
      level2Status: 'UNLOCKED',
    });

    const replayLevel1 = manager.checkLevelAccess(
      MVP_LEVEL_ID,
      unlockedProgression,
    );
    expect(replayLevel1.allowed).toBe(true);
    if (replayLevel1.allowed) {
      expect(replayLevel1.bundle).toBe(BROKEN_BRIDGE_BUNDLE);
    }

    const playLevel2 = manager.checkLevelAccess(
      'forgotten-gate',
      unlockedProgression,
    );
    expect(playLevel2.allowed).toBe(true);
    if (playLevel2.allowed) {
      expect(playLevel2.bundle).toBe(customLevel2);
    }
  });

  it('supports custom injected bundles across multiple worlds without mutating defaults', () => {
    const level6 = createCustomBundle('silent-streets', 6, 'world-2');
    const manager = new LevelManager([BROKEN_BRIDGE_BUNDLE, level6]);

    expect(manager.getRegisteredLevels()).toHaveLength(2);
    expect(manager.getRegisteredLevelsForWorld('world-1')).toHaveLength(1);
    expect(manager.getRegisteredLevelsForWorld('world-2')).toHaveLength(1);
    expect(new LevelManager().getRegisteredLevels()).toHaveLength(1);
  });
});
