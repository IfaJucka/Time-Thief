import { describe, expect, it, vi } from 'vitest';
import { createGameBridge, createUIGameAdapter } from '../../src/bridge';
import {
  DEFAULT_CHARACTER_ID,
  MVP_LEVEL_ID,
  SAVE_SCHEMA_VERSION,
} from '../../src/shared';
import type { GameEnginePort, LogicStepResult, SaveProgressData } from '../../src/shared';
import {
  clearLocalSave,
  createInitialWorldProgressBaseline,
  DEFAULT_GAME_SETTINGS,
  exportAndSaveProgress,
  readLocalSave,
  restoreSavedProgress,
  validateSaveProgressData,
  writeLocalSave,
} from '../../src/ui';
import type { SaveStorageLike } from '../../src/ui';

function createMemoryStorage(initial: Record<string, string> = {}): SaveStorageLike {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function createValidSaveFixture(): SaveProgressData {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    currentWorldId: 'world-1',
    currentLevelId: MVP_LEVEL_ID,
    progression: createInitialWorldProgressBaseline(),
    tutorialStatus: 'COMPLETED',
    tutorialCompleted: true,
    selectedEnding: null,
    settings: { ...DEFAULT_GAME_SETTINGS },
    lastSavedAtMs: 1_700_000_000_000,
  };
}

describe('localSaveStorage persistence', () => {
  it('handles missing saves and unavailable localStorage safely', () => {
    const emptyStorage = createMemoryStorage();
    expect(readLocalSave('test:key', emptyStorage).status).toBe('MISSING');

    const unavailable = readLocalSave('test:key', null);
    expect(unavailable.status).toBe('UNAVAILABLE');

    const throwingStorage: SaveStorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(readLocalSave('test:key', throwingStorage).status).toBe('UNAVAILABLE');
  });

  it('rejects corrupted JSON and incompatible schema versions', () => {
    const corruptStorage = createMemoryStorage({
      'test:corrupt': '{not-valid-json',
    });
    expect(readLocalSave('test:corrupt', corruptStorage).status).toBe('CORRUPTED');

    const oldSchemaSave = {
      ...createValidSaveFixture(),
      schemaVersion: SAVE_SCHEMA_VERSION - 1,
    };
    const oldSchemaStorage = createMemoryStorage({
      'test:old': JSON.stringify(oldSchemaSave),
    });
    const oldResult = readLocalSave('test:old', oldSchemaStorage);
    expect(oldResult.status).toBe('INCOMPATIBLE_SCHEMA');
    if (oldResult.status === 'INCOMPATIBLE_SCHEMA') {
      expect(oldResult.migrationRequired).toBe(true);
    }

    const futureSchemaSave = {
      ...createValidSaveFixture(),
      schemaVersion: SAVE_SCHEMA_VERSION + 5,
    };
    const futureSchemaStorage = createMemoryStorage({
      'test:future': JSON.stringify(futureSchemaSave),
    });
    const futureResult = readLocalSave('test:future', futureSchemaStorage);
    expect(futureResult.status).toBe('INCOMPATIBLE_SCHEMA');
    if (futureResult.status === 'INCOMPATIBLE_SCHEMA') {
      expect(futureResult.migrationRequired).toBe(false);
    }

    const valid = createValidSaveFixture();
    const invalidSettings = {
      ...valid,
      settings: { ...valid.settings, soundVolume: 1.5, graphicsQuality: 'ULTRA' },
    };
    const invalidSettingsStorage = createMemoryStorage({
      'test:bad-settings': JSON.stringify(invalidSettings),
    });
    expect(readLocalSave('test:bad-settings', invalidSettingsStorage).status).toBe('INVALID');

    const invalidProgress = {
      ...valid,
      progression: { ...valid.progression, overallCompletionPercentage: 150 },
    };
    const invalidProgressStorage = createMemoryStorage({
      'test:bad-prog': JSON.stringify(invalidProgress),
    });
    expect(readLocalSave('test:bad-prog', invalidProgressStorage).status).toBe('INVALID');
  });

  it('prevents overwriting an existing valid save with invalid or null data', () => {
    const valid = createValidSaveFixture();
    const storage = createMemoryStorage();

    expect(writeLocalSave(valid, 'test:protect', storage).ok).toBe(true);

    const invalidPayload = { ...valid, currentWorldId: 'invalid-world' } as unknown as SaveProgressData;
    const writeInvalid = writeLocalSave(invalidPayload, 'test:protect', storage);
    expect(writeInvalid.ok).toBe(false);
    expect(validateSaveProgressData(invalidPayload).valid).toBe(false);

    // Bridge without attached logic returns exportSaveData() === null and must NOT wipe valid save
    const bridge = createGameBridge();
    const adapter = createUIGameAdapter(bridge);
    const exportNullResult = exportAndSaveProgress(adapter, 'test:protect', storage);
    expect(exportNullResult.ok).toBe(false);

    const readBack = readLocalSave('test:protect', storage);
    expect(readBack.status).toBe('OK');
  });

  it('exports and restores valid SaveProgressData through UIGameAdapter', () => {
    const valid = createValidSaveFixture();
    const storage = createMemoryStorage();
    const loadSpy = vi.fn((saveData: SaveProgressData): LogicStepResult => ({
      state: {
        screen: 'PLAYING',
        timeline: {
          activeEra: 'PAST',
          activeYear: 1920,
          unlockedEras: ['PAST', 'PRESENT', 'FUTURE'],
          switchCount: 0,
          lastTransition: null,
        },
        chronoCore: {
          currentEnergy: 100,
          maxEnergy: 100,
          heldCharge: null,
          maxHeldCharges: 1,
        },
        player: {
          characterId: DEFAULT_CHARACTER_ID,
          position: { x: 0, y: 0, z: 0 },
          rotationY: 0,
          isMoving: false,
          nearbyObjectId: null,
          inspectedObjectId: null,
        },
        level: {
          levelId: saveData.currentLevelId,
          levelNumber: 1,
          worldId: saveData.currentWorldId,
          title: 'The Broken Bridge',
          layout: {
            levelId: saveData.currentLevelId,
            playerSpawn: { x: 0, y: 0, z: 0 },
            safeWestBankAnchor: { x: -3, y: 0, z: 0 },
            safeEastBankAnchor: { x: 3, y: 0, z: 0 },
            riverCenterX: 0,
            riverWidth: 3,
            landmarks: [],
          },
          objects: {},
          energyWells: [],
          puzzle: {
            puzzleId: 'p1',
            levelId: saveData.currentLevelId,
            status: 'IN_PROGRESS',
            objectives: [],
            futureRouteReady: false,
            solvedAtMs: null,
          },
        },
        progress: {
          completedLevelIds: [],
          startedAtMs: 0,
          elapsedMs: 0,
          totalActionsTaken: 0,
        },
        worldProgress: saveData.progression,
        tutorial: null,
        selectedEnding: saveData.selectedEnding,
        eventHistory: [],
        completionInfo: null,
      },
      events: [],
    }));

    const engineStub: GameEnginePort = {
      getState: () => loadSpy.mock.results[0]?.value?.state ?? ({} as never),
      startLevel: () => {
        throw new Error('unused');
      },
      restartLevel: () => {
        throw new Error('unused');
      },
      switchTimeline: () => {
        throw new Error('unused');
      },
      executeChronoAction: () => {
        throw new Error('unused');
      },
      inspectObject: () => {
        throw new Error('unused');
      },
      focusObject: () => {
        throw new Error('unused');
      },
      activateAnchor: () => {
        throw new Error('unused');
      },
      collectEnergyWell: () => {
        throw new Error('unused');
      },
      advanceTutorialStep: () => {
        throw new Error('unused');
      },
      skipTutorial: () => {
        throw new Error('unused');
      },
      replayTutorial: () => {
        throw new Error('unused');
      },
      selectEnding: () => {
        throw new Error('unused');
      },
      updatePlayerState: () => {
        throw new Error('unused');
      },
      setPaused: () => {
        throw new Error('unused');
      },
      exportSaveData: () => valid,
      loadSaveData: loadSpy,
    };

    const bridge = createGameBridge();
    bridge.attachLogic(engineStub);
    const uiAdapter = createUIGameAdapter(bridge);

    const saved = exportAndSaveProgress(uiAdapter, 'test:roundtrip', storage);
    expect(saved.ok).toBe(true);

    const restored = restoreSavedProgress(uiAdapter, 'test:roundtrip', storage);
    expect(restored.ok).toBe(true);
    expect(loadSpy).toHaveBeenCalledWith(valid);

    expect(clearLocalSave('test:roundtrip', storage).ok).toBe(true);
    expect(readLocalSave('test:roundtrip', storage).status).toBe('MISSING');
  });
});
