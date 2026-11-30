import { describe, expect, it } from 'vitest';
import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_ENERGY_WELL_RECHARGE,
  CHRONO_EXTRACT_COST,
  CHRONO_FRAGMENT_IDS,
  CHRONO_TRANSFER_COST,
  DARK_CHRONO_COLORS,
  ENDING_IDS,
  LEVELS_PER_WORLD,
  MVP_LEVEL_ID,
  SAVE_SCHEMA_VERSION,
  TIMELINE_ERA_ORDER,
  TIMELINE_SWITCH_COST,
  TIMELINE_YEARS,
  TOTAL_LEVELS,
  TOTAL_WORLDS,
  TUTORIAL_TOTAL_STEPS,
  WORLD_IDS,
} from '../../src/shared';
import type {
  EndingId,
  GameEvent,
  LevelDefinition,
  SaveProgressData,
  StarRating,
  TutorialState,
  TutorialStepId,
  TutorialStepNumber,
  WorldDefinition,
  WorldId,
  WorldProgressState,
} from '../../src/shared';

describe('TIME THIEF shared contracts (Phase 1 baseline)', () => {
  it('defines the three timeline eras and historical years', () => {
    expect(TIMELINE_ERA_ORDER).toEqual(['PAST', 'PRESENT', 'FUTURE']);
    expect(TIMELINE_YEARS).toEqual({
      PAST: 1920,
      PRESENT: 2026,
      FUTURE: 2126,
    });
  });

  it('defines MVP Chrono Core energy defaults and Dark Chrono palette', () => {
    expect(CHRONO_CORE_MAX_ENERGY).toBe(100);
    expect(CHRONO_EXTRACT_COST).toBe(25);
    expect(CHRONO_TRANSFER_COST).toBe(25);
    expect(TIMELINE_SWITCH_COST).toBe(0);
    expect(MVP_LEVEL_ID).toBe('broken-bridge');
    expect(DARK_CHRONO_COLORS.MAIN_BACKGROUND).toBe('#10131C');
    expect(DARK_CHRONO_COLORS.CHRONO_CYAN).toBe('#42D9D0');
  });
});

describe('TIME THIEF P2.1 shared contract extensions', () => {
  it('supports 5 world definitions and 25 level definitions with valid relationships', () => {
    expect(TOTAL_WORLDS).toBe(5);
    expect(LEVELS_PER_WORLD).toBe(5);
    expect(TOTAL_LEVELS).toBe(25);
    expect(CHRONO_ENERGY_WELL_RECHARGE).toBe(50);

    const worlds: WorldDefinition[] = WORLD_IDS.map((worldId, idx) => {
      const worldNumber = (idx + 1) as 1 | 2 | 3 | 4 | 5;
      const startLevel = idx * LEVELS_PER_WORLD + 1;
      const levelIds = [
        `level-${startLevel}`,
        `level-${startLevel + 1}`,
        `level-${startLevel + 2}`,
        `level-${startLevel + 3}`,
        `level-${startLevel + 4}`,
      ] as const;

      return {
        id: worldId,
        worldNumber,
        name: `World ${worldNumber}`,
        description: `Description for World ${worldNumber}`,
        theme: {
          primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS[worldId].primary,
          secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS[worldId].secondary,
          lightingMood: 'atmospheric',
        },
        previewAsset: `/assets/models/${worldId}.glb`,
        levelIds,
        unlockRequirement: {
          requiredWorldId: idx === 0 ? null : (WORLD_IDS[idx - 1] ?? null),
          requiredCompletedLevelCount: idx === 0 ? 0 : LEVELS_PER_WORLD,
        },
        completionRequirement: { requiredLevelIds: levelIds },
        chronoFragmentId: CHRONO_FRAGMENT_IDS[idx]!,
        chronoFragmentName: `Chrono Fragment ${worldNumber}`,
      };
    });

    const levels: LevelDefinition[] = worlds.flatMap((world) =>
      world.levelIds.map((levelId, offset) => {
        const levelNumber = (world.worldNumber - 1) * LEVELS_PER_WORLD + offset + 1;
        return {
          id: levelId,
          levelNumber,
          worldId: world.id,
          worldNumber: world.worldNumber,
          name: `Level ${levelNumber}`,
          description: `Puzzle level ${levelNumber}`,
          difficulty: levelNumber === 1 ? 'TUTORIAL' : 'MEDIUM',
          startingTimeline: 'PAST',
          startingEnergy: CHRONO_CORE_MAX_ENERGY,
          maxEnergy: CHRONO_CORE_MAX_ENERGY,
          layout: {
            levelId,
            playerSpawn: { x: -6, y: 0, z: 0 },
            safeWestBankAnchor: { x: -4, y: 0, z: 0 },
            safeEastBankAnchor: { x: 4, y: 0, z: 0 },
            riverCenterX: 0,
            riverWidth: 4,
            landmarks: [],
          },
          objects: [],
          causalRules: [],
          objectives: [
            {
              id: `obj-${levelNumber}`,
              description: 'Activate Chrono Anchor',
              targetEra: 'FUTURE',
              targetObjectId: 'chrono-anchor',
              completed: false,
              orderIndex: 1,
            },
          ],
          energyWells:
            levelNumber >= 4
              ? [
                  {
                    id: `well-${levelNumber}`,
                    era: 'PRESENT',
                    position: { x: -2, y: 0, z: 2 },
                    rechargeAmount: CHRONO_ENERGY_WELL_RECHARGE,
                    consumed: false,
                  },
                ]
              : [],
          completionCondition: {
            anchorObjectId: 'chrono-anchor',
            requiredEra: 'FUTURE',
            requiredObjectiveIds: [`obj-${levelNumber}`],
          },
          collectibles: [],
          reward: {
            unlocksNextLevelId: levelNumber < 25 ? `level-${levelNumber + 1}` : null,
            unlocksWorldId:
              offset === 4 && world.worldNumber < 5
                ? ((WORLD_IDS as readonly WorldId[])[world.worldNumber] ?? null)
                : null,
            chronoFragmentId: offset === 4 ? world.chronoFragmentId : null,
            storyNote: 'Progress saved',
          },
          starThresholds: {
            threeStarMinEnergy: 50,
            twoStarMinEnergy: 25,
          },
        };
      }),
    );

    expect(worlds).toHaveLength(5);
    expect(levels).toHaveLength(25);
    for (const world of worlds) {
      const worldLevels = levels.filter((lvl) => lvl.worldId === world.id);
      expect(worldLevels.map((lvl) => lvl.id)).toEqual([...world.levelIds]);
    }
  });

  it('supports all 9 tutorial steps and tutorial/gameplay events', () => {
    const stepIds: readonly TutorialStepId[] = [
      'INTRODUCTION',
      'INTRODUCE_CHRONO_CORE',
      'EXTRACT_TIME',
      'TRANSFER_TIME',
      'TIMELINE_SWITCHING',
      'DISCOVER_RESULT',
      'CROSS_BRIDGE',
      'ACTIVATE_CHRONO_ANCHOR',
      'TUTORIAL_COMPLETION',
    ];
    const stepNumbers: readonly TutorialStepNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    expect(stepIds).toHaveLength(TUTORIAL_TOTAL_STEPS);
    expect(stepNumbers).toHaveLength(TUTORIAL_TOTAL_STEPS);

    const tutorialState: TutorialState = {
      isActive: true,
      levelId: MVP_LEVEL_ID,
      status: 'IN_PROGRESS',
      currentStepNumber: 3,
      currentStepId: 'EXTRACT_TIME',
      totalSteps: 9,
      completedSteps: ['INTRODUCTION', 'INTRODUCE_CHRONO_CORE'],
      isSkipped: false,
      isCompleted: false,
      highlightedUIControl: 'EXTRACT_BUTTON',
      highlightedObjectId: 'mature-tree',
      cameraFocusPosition: { x: -5, y: 1.5, z: -2 },
      requiredAction: 'EXTRACT_TIME',
      expectedEvent: 'CHRONO_ACTION_EXTRACT',
      dimUnrelatedUI: true,
      instructionTitle: 'Extract Time',
      instructionMessage: 'Select the highlighted tree and click Extract Time.',
      feedbackMessage: null,
      progressRatio: 3 / 9,
      canSkip: false,
      replayEnabled: true,
    };

    const events: GameEvent[] = [
      {
        type: 'TUTORIAL_STEP_STARTED',
        metadata: { id: 'e1', sequence: 1, timestampMs: 100 },
        stepNumber: 3,
        stepId: 'EXTRACT_TIME',
      },
      {
        type: 'CHRONO_ACTION',
        metadata: { id: 'e2', sequence: 2, timestampMs: 200 },
        action: 'EXTRACT_TIME',
        era: 'PAST',
        targetObjectId: 'mature-tree',
        essence: 'GROWTH_TIME',
        energySpent: CHRONO_EXTRACT_COST,
        remainingEnergy: 75,
        summary: 'Extracted growth time from mature tree.',
      },
      {
        type: 'TUTORIAL_STEP_COMPLETED',
        metadata: { id: 'e3', sequence: 3, timestampMs: 210 },
        stepNumber: 3,
        stepId: 'EXTRACT_TIME',
      },
      {
        type: 'TIMELINE_CHANGED',
        metadata: { id: 'e4', sequence: 4, timestampMs: 300 },
        transition: {
          fromEra: 'PAST',
          toEra: 'FUTURE',
          fromYear: 1920,
          toYear: 2126,
          energyCost: TIMELINE_SWITCH_COST,
          timestampMs: 300,
        },
      },
      {
        type: 'TUTORIAL_COMPLETED',
        metadata: { id: 'e5', sequence: 5, timestampMs: 400 },
        levelId: MVP_LEVEL_ID,
      },
      {
        type: 'TUTORIAL_SKIPPED',
        metadata: { id: 'e6', sequence: 6, timestampMs: 500 },
        skippedAtStepNumber: 1,
      },
    ];

    expect(tutorialState.totalSteps).toBe(9);
    expect(events.map((event) => event.type)).toEqual([
      'TUTORIAL_STEP_STARTED',
      'CHRONO_ACTION',
      'TUTORIAL_STEP_COMPLETED',
      'TIMELINE_CHANGED',
      'TUTORIAL_COMPLETED',
      'TUTORIAL_SKIPPED',
    ]);
  });

  it('supports sequential world progression, 0-3 star ratings, all 3 endings, and serializable save data', () => {
    const validStars: readonly StarRating[] = [0, 1, 2, 3];
    const validEndings: readonly EndingId[] = [...ENDING_IDS];
    expect(validStars).toEqual([0, 1, 2, 3]);
    expect(validEndings).toEqual(['RESTORE_TIME', 'REWRITE_TIME', 'DESTROY_CORE']);

    const worldsRecord = WORLD_IDS.reduce(
      (acc, worldId, idx) => {
        acc[worldId] = {
          worldId,
          worldNumber: (idx + 1) as 1 | 2 | 3 | 4 | 5,
          status: idx === 0 ? 'UNLOCKED' : 'LOCKED',
          unlockedLevelIds: idx === 0 ? [MVP_LEVEL_ID] : [],
          completedLevelIds: [],
          completedLevelCount: 0,
          totalLevels: 5,
          completionPercentage: 0,
          starsEarned: 0,
          maxStars: 15,
          chronoFragmentCollected: false,
          chronoFragmentId: CHRONO_FRAGMENT_IDS[idx]!,
        };
        return acc;
      },
      {} as WorldProgressState['worlds'],
    );

    const progression: WorldProgressState = {
      currentWorldId: 'world-1' satisfies WorldId,
      currentLevelId: MVP_LEVEL_ID,
      unlockedWorldIds: ['world-1'],
      completedWorldIds: [],
      collectedFragments: [],
      worlds: worldsRecord,
      levels: {
        [MVP_LEVEL_ID]: {
          levelId: MVP_LEVEL_ID,
          levelNumber: 1,
          worldId: 'world-1',
          status: 'UNLOCKED',
          stars: 0,
          bestRemainingEnergy: null,
          actionsTaken: null,
          bestCompletionMs: null,
          objectivesCompleted: 0,
          totalObjectives: 3,
          collectiblesFound: [],
          completedAtMs: null,
        },
      },
      totalCompletedLevels: 0,
      overallCompletionPercentage: 0,
    };

    const saveData: SaveProgressData = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      currentWorldId: 'world-1',
      currentLevelId: MVP_LEVEL_ID,
      progression,
      tutorialStatus: 'NOT_STARTED',
      tutorialCompleted: false,
      selectedEnding: null,
      settings: {
        soundVolume: 0.8,
        musicVolume: 0.6,
        muted: false,
        graphicsQuality: 'MEDIUM',
        cameraSensitivity: 1.0,
        showControlHints: true,
        tutorialReplayEnabled: false,
        highContrastUI: false,
      },
      lastSavedAtMs: 1732900000000,
    };

    const roundTripped = JSON.parse(JSON.stringify(saveData)) as SaveProgressData;
    expect(roundTripped).toEqual(saveData);
    expect(roundTripped.progression.unlockedWorldIds).toEqual(['world-1']);
    expect(roundTripped.progression.worlds['world-2'].status).toBe('LOCKED');
  });
});
