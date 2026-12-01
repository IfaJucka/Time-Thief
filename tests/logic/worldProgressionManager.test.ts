import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_BUNDLE,
  BROKEN_BRIDGE_LEVEL,
  WORLD_DEFINITIONS,
  WorldProgressionManager,
  createLogicContext,
  createStepClock,
} from '../../src/logic';
import {
  MVP_LEVEL_ID,
  SAVE_SCHEMA_VERSION,
  WORLD_IDS,
} from '../../src/shared';
import type { LevelCompletionInfo, LevelDefinition } from '../../src/shared';
import { DEFAULT_GAME_SETTINGS } from '../../src/logic/progression/worldProgressionManager';

function makeCompletionInfo(
  level: LevelDefinition,
  overrides: Partial<LevelCompletionInfo> = {},
): LevelCompletionInfo {
  return {
    levelId: level.id,
    levelTitle: level.name,
    completedAtMs: 2000,
    elapsedMs: 500,
    energyUsed: 50,
    energyRemaining: 50,
    timelineSwitches: 1,
    totalActions: 2,
    impactEntries: [],
    starsEarned: 3,
    collectiblesFound: [],
    chronoFragmentAwarded: level.reward.chronoFragmentId ?? null,
    ...overrides,
  };
}

function makeWorld1LevelDef(
  id: string,
  levelNumber: number,
  unlocksNextLevelId: string | null,
): LevelDefinition {
  return {
    ...BROKEN_BRIDGE_LEVEL,
    id,
    levelNumber,
    name: `Level ${levelNumber}`,
    tutorial: undefined,
    reward: {
      unlocksNextLevelId,
      unlocksWorldId: levelNumber === 5 ? 'world-2' : null,
      chronoFragmentId: levelNumber === 5 ? 'fragment-1' : null,
      storyNote: `Completed ${id}`,
    },
  };
}

describe('WorldProgressionManager (Module 6)', () => {
  it('initializes World 1 and Level 1 UNLOCKED while Worlds 2-5 and Levels 2-25 remain LOCKED', () => {
    const manager = new WorldProgressionManager(createLogicContext());
    const initial = manager.createInitialWorldProgress([BROKEN_BRIDGE_BUNDLE]);

    expect(initial.currentWorldId).toBe('world-1');
    expect(initial.currentLevelId).toBe(MVP_LEVEL_ID);
    expect(initial.unlockedWorldIds).toEqual(['world-1']);
    expect(initial.completedWorldIds).toEqual([]);
    expect(initial.collectedFragments).toEqual([]);
    expect(initial.totalCompletedLevels).toBe(0);
    expect(initial.overallCompletionPercentage).toBe(0);

    expect(initial.worlds['world-1'].status).toBe('UNLOCKED');
    expect(initial.worlds['world-1'].unlockedLevelIds).toEqual([MVP_LEVEL_ID]);
    expect(initial.levels[MVP_LEVEL_ID]?.status).toBe('UNLOCKED');
    expect(initial.levels['forgotten-gate']?.status).toBe('LOCKED');

    for (const worldId of WORLD_IDS.slice(1)) {
      expect(initial.worlds[worldId].status).toBe('LOCKED');
      expect(initial.worlds[worldId].unlockedLevelIds).toEqual([]);
    }
    expect(Object.keys(initial.levels)).toHaveLength(25);
  });

  it('unlocks levels sequentially without mutating input progression and computes counts/percentages', () => {
    const manager = new WorldProgressionManager(createLogicContext());
    const initial = manager.createInitialWorldProgress([BROKEN_BRIDGE_BUNDLE]);
    const initialSnapshot = JSON.stringify(initial);

    const update = manager.recordLevelCompletion(
      initial,
      BROKEN_BRIDGE_LEVEL,
      makeCompletionInfo(BROKEN_BRIDGE_LEVEL),
      3,
      3,
    );

    expect(JSON.stringify(initial)).toBe(initialSnapshot);
    expect(update.worldCompletedNow).toBe(false);
    expect(update.events).toEqual([]);

    expect(update.worldProgress.levels[MVP_LEVEL_ID]?.status).toBe('COMPLETED');
    expect(update.worldProgress.levels['forgotten-gate']?.status).toBe(
      'UNLOCKED',
    );
    expect(update.worldProgress.worlds['world-1'].completedLevelCount).toBe(1);
    expect(update.worldProgress.worlds['world-1'].completionPercentage).toBe(
      20,
    );
    expect(update.worldProgress.worlds['world-1'].unlockedLevelIds).toEqual([
      MVP_LEVEL_ID,
      'forgotten-gate',
    ]);
    expect(update.worldProgress.totalCompletedLevels).toBe(1);
    expect(update.worldProgress.overallCompletionPercentage).toBe(4);
    expect(update.worldProgress.worlds['world-2'].status).toBe('LOCKED');
  });

  it('retains best stars, highest remaining energy, and fastest completion time across replays', () => {
    const manager = new WorldProgressionManager(createLogicContext());
    const initial = manager.createInitialWorldProgress([BROKEN_BRIDGE_BUNDLE]);

    // First run: 2 stars, 25 energy, 500ms, 4 actions
    const firstRun = manager.recordLevelCompletion(
      initial,
      BROKEN_BRIDGE_LEVEL,
      makeCompletionInfo(BROKEN_BRIDGE_LEVEL, {
        starsEarned: 2,
        energyRemaining: 25,
        elapsedMs: 500,
        totalActions: 4,
      }),
      2,
      3,
    );

    // Second run: 3 stars, 50 energy, 700ms (slower, higher stars/energy)
    const secondRun = manager.recordLevelCompletion(
      firstRun.worldProgress,
      BROKEN_BRIDGE_LEVEL,
      makeCompletionInfo(BROKEN_BRIDGE_LEVEL, {
        starsEarned: 3,
        energyRemaining: 50,
        elapsedMs: 700,
        totalActions: 2,
      }),
      3,
      3,
    );

    // Third run: 1 star, 10 energy, 350ms (faster, lower stars/energy)
    const thirdRun = manager.recordLevelCompletion(
      secondRun.worldProgress,
      BROKEN_BRIDGE_LEVEL,
      makeCompletionInfo(BROKEN_BRIDGE_LEVEL, {
        starsEarned: 1,
        energyRemaining: 10,
        elapsedMs: 350,
        totalActions: 5,
      }),
      3,
      3,
    );

    const record = thirdRun.worldProgress.levels[MVP_LEVEL_ID];
    expect(record?.stars).toBe(3);
    expect(record?.bestRemainingEnergy).toBe(50);
    expect(record?.bestCompletionMs).toBe(350);
    expect(record?.actionsTaken).toBe(2);
    expect(thirdRun.worldProgress.worlds['world-1'].starsEarned).toBe(3);
  });

  it('requires all 5 levels in completionRequirement before awarding Chrono Fragment once and unlocking next world', () => {
    const context = createLogicContext({ clock: createStepClock(1000, 100) });
    const manager = new WorldProgressionManager(context, context.metadata);
    let progress = manager.createInitialWorldProgress([BROKEN_BRIDGE_BUNDLE]);

    const world1Ids = WORLD_DEFINITIONS[0]?.levelIds ?? [];
    const levels = [
      BROKEN_BRIDGE_LEVEL,
      makeWorld1LevelDef(world1Ids[1] ?? 'forgotten-gate', 2, world1Ids[2] ?? null),
      makeWorld1LevelDef(world1Ids[2] ?? 'sleeping-forest', 3, world1Ids[3] ?? null),
      makeWorld1LevelDef(world1Ids[3] ?? 'lost-temple', 4, world1Ids[4] ?? null),
      makeWorld1LevelDef(world1Ids[4] ?? 'kings-last-hour', 5, 'silent-streets'),
    ];

    // Complete levels 1-4: World 1 must NOT be complete, World 2 must stay LOCKED
    for (let i = 0; i < 4; i += 1) {
      const lvl = levels[i];
      if (!lvl) continue;
      const res = manager.recordLevelCompletion(
        progress,
        lvl,
        makeCompletionInfo(lvl),
        3,
        3,
      );
      progress = res.worldProgress;
      expect(res.worldCompletedNow).toBe(false);
      expect(res.events).toEqual([]);
      expect(progress.worlds['world-1'].status).toBe('UNLOCKED');
      expect(progress.worlds['world-2'].status).toBe('LOCKED');
      expect(progress.collectedFragments).toEqual([]);
    }

    // Complete level 5 -> World 1 completes, fragment-1 awarded, World 2 unlocked
    const lvl5 = levels[4];
    expect(lvl5).toBeDefined();
    if (!lvl5) return;

    const finishWorld1 = manager.recordLevelCompletion(
      progress,
      lvl5,
      makeCompletionInfo(lvl5),
      3,
      3,
    );
    expect(finishWorld1.worldCompletedNow).toBe(true);
    expect(finishWorld1.events.map((e) => e.type)).toEqual([
      'CHRONO_FRAGMENT_COLLECTED',
      'WORLD_UNLOCKED',
    ]);
    expect(finishWorld1.worldProgress.worlds['world-1'].status).toBe(
      'COMPLETED',
    );
    expect(
      finishWorld1.worldProgress.worlds['world-1'].chronoFragmentCollected,
    ).toBe(true);
    expect(finishWorld1.worldProgress.collectedFragments).toEqual(['fragment-1']);
    expect(finishWorld1.worldProgress.worlds['world-2'].status).toBe('UNLOCKED');
    expect(finishWorld1.worldProgress.levels['silent-streets']?.status).toBe(
      'UNLOCKED',
    );
    expect(finishWorld1.worldProgress.unlockedWorldIds).toEqual([
      'world-1',
      'world-2',
    ]);

    // Replay level 5 -> fragment must NOT be awarded twice
    const replayLvl5 = manager.recordLevelCompletion(
      finishWorld1.worldProgress,
      lvl5,
      makeCompletionInfo(lvl5),
      3,
      3,
    );
    expect(replayLvl5.worldCompletedNow).toBe(false);
    expect(replayLvl5.events).toEqual([]);
    expect(replayLvl5.worldProgress.collectedFragments).toEqual(['fragment-1']);
  });

  it('validates SaveProgressData strictly, rejecting bad schema versions and malformed payloads', () => {
    const manager = new WorldProgressionManager(createLogicContext());
    const initial = manager.createInitialWorldProgress([BROKEN_BRIDGE_BUNDLE]);

    const validSave = manager.exportSaveData({
      progression: initial,
      tutorialStatus: 'COMPLETED',
      tutorialCompleted: true,
      selectedEnding: null,
      settings: DEFAULT_GAME_SETTINGS,
    });

    const roundTripped = JSON.parse(JSON.stringify(validSave)) as unknown;
    const validRes = manager.validateSaveData(roundTripped);
    expect(validRes.valid).toBe(true);
    expect(validRes.data).toEqual(validSave);
    expect(validRes.migrationRequired).toBe(false);

    // Unsupported older schemaVersion -> migrationRequired: true, valid: false
    const oldSchema = manager.validateSaveData({
      ...validSave,
      schemaVersion: SAVE_SCHEMA_VERSION - 1,
    });
    expect(oldSchema.valid).toBe(false);
    expect(oldSchema.data).toBeNull();
    expect(oldSchema.migrationRequired).toBe(false); // 0 < 1 -> rejected as < 1

    const futureSchema = manager.validateSaveData({
      ...validSave,
      schemaVersion: 99,
    });
    expect(futureSchema.valid).toBe(false);
    expect(futureSchema.migrationRequired).toBe(false);

    // Malformed payloads
    expect(manager.validateSaveData(null).valid).toBe(false);
    expect(manager.validateSaveData([]).valid).toBe(false);
    expect(
      manager.validateSaveData({
        ...validSave,
        settings: { ...validSave.settings, soundVolume: 2.5 },
      }).valid,
    ).toBe(false);
    expect(
      manager.validateSaveData({
        ...validSave,
        progression: {
          ...validSave.progression,
          levels: {
            ...validSave.progression.levels,
            [MVP_LEVEL_ID]: {
              ...validSave.progression.levels[MVP_LEVEL_ID],
              stars: 5,
            },
          },
        },
      }).valid,
    ).toBe(false);
    expect(
      manager.validateSaveData({
        ...validSave,
        currentLevelId: 'forgotten-gate',
        progression: {
          ...validSave.progression,
          currentLevelId: 'forgotten-gate',
        },
      }).valid,
    ).toBe(false);
  });
});
