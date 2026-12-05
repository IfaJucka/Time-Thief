import { describe, expect, it } from 'vitest';
import { createGameBridge, createUIGameAdapter } from '../../src/bridge';
import { getLevelVisualDef } from '../../src/game3d/levels';
import {
  buildColliders,
  isPositionBlocked,
  isTerrainFeatureWalkable,
} from '../../src/game3d/systems/collision';
import { createTimeThiefEngine } from '../../src/logic';
import { DEFAULT_CHARACTER_ID, MVP_LEVEL_ID } from '../../src/shared';
import {
  DEFAULT_LOCAL_SAVE_KEY,
  exportAndSaveProgress,
  restoreSavedProgress,
  type SaveStorageLike,
} from '../../src/ui';

function createMemoryStorage(): SaveStorageLike {
  const store = new Map<string, string>();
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

describe('Phase 3 Live Engine + Bridge + 3D Crossing + Save Integration', () => {
  it('completes Level 1 end-to-end across TimeThiefEngine, GameBridge, 3D collision, and local save', () => {
    const engine = createTimeThiefEngine();
    const bridge = createGameBridge();
    bridge.attachLogic(engine);
    const uiAdapter = createUIGameAdapter(bridge);
    const level1Visual = getLevelVisualDef(MVP_LEVEL_ID);
    const riverFeature = level1Visual.terrainFeatures![0]!;

    expect(bridge.isReady()).toBe(true);

    // 1. Start Level 1
    const startRes = uiAdapter.startLevel(MVP_LEVEL_ID, DEFAULT_CHARACTER_ID);
    expect(startRes.ok).toBe(true);
    expect(bridge.getState()?.screen).toBe('PLAYING');
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(1);

    // In initial PAST era, river must block traversal
    expect(
      isTerrainFeatureWalkable(
        riverFeature,
        bridge.getState()!.level.objects,
        'PAST',
      ),
    ).toBe(false);

    // 2. Advance Steps 1 -> 2 -> 3
    expect(uiAdapter.advanceTutorial().ok).toBe(true);
    expect(uiAdapter.advanceTutorial().ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(3);

    // 3. Approach Mature Tree and Extract Growth Time (Step 3 -> 4)
    expect(
      bridge.dispatchCommand({
        type: 'UPDATE_PLAYER_POSITION',
        position: { x: -5, y: 0, z: -1 },
        rotationY: 0,
        isMoving: true,
      }).ok,
    ).toBe(true);
    const extractRes = uiAdapter.extractTime('mature-tree', 'PAST');
    expect(extractRes.ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(4);

    // 4. Approach Seed Plot and Transfer Growth Time (Step 4 -> 5)
    expect(
      bridge.dispatchCommand({
        type: 'UPDATE_PLAYER_POSITION',
        position: { x: -3.2, y: 0, z: 0 },
        rotationY: 0,
        isMoving: true,
      }).ok,
    ).toBe(true);
    const transferRes = uiAdapter.transferTime('seed-plot', 'PAST');
    expect(transferRes.ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(5);

    // 5. Switch to FUTURE (2126) -> Giant Root Bridge opens (Step 5 -> 6)
    const futureRes = uiAdapter.selectTimeline('FUTURE');
    expect(futureRes.ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(6);

    const futureState = bridge.getState()!;
    expect(
      futureState.level.objects['seed-plot']?.statesByEra.FUTURE.treeGrowthState,
    ).toBe('GIANT_TREE_ROOT_BRIDGE');
    expect(
      isTerrainFeatureWalkable(riverFeature, futureState.level.objects, 'FUTURE'),
    ).toBe(true);

    // Confirm river bridge center corridor is physically passable in FUTURE colliders
    const futureColliders = buildColliders(futureState, level1Visual);
    expect(
      isPositionBlocked(
        { x: 0, y: 0, z: 0 },
        level1Visual.playerRadius,
        futureColliders,
        level1Visual.bounds,
      ),
    ).toBe(false);

    // 6. Continue past Discover Result -> Step 7 (Cross Bridge)
    expect(uiAdapter.advanceTutorial().ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(7);

    // Guided crossing finishes by syncing East Bank arrival and advancing Step 7 -> Step 8
    expect(
      bridge.dispatchCommand({
        type: 'UPDATE_PLAYER_POSITION',
        position: { x: 4, y: 0, z: 0 },
        rotationY: 0,
        isMoving: false,
      }).ok,
    ).toBe(true);
    expect(uiAdapter.advanceTutorial().ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(8);

    // 7. Pause & Resume round-trip works cleanly on live bridge
    expect(uiAdapter.setPaused(true).ok).toBe(true);
    expect(bridge.getState()?.screen).toBe('PAUSED');
    expect(uiAdapter.setPaused(false).ok).toBe(true);
    expect(bridge.getState()?.screen).toBe('PLAYING');

    // 8. Activate Chrono Anchor on East Bank -> Level 1 Completed & Level 2 Unlocked
    expect(
      bridge.dispatchCommand({
        type: 'UPDATE_PLAYER_POSITION',
        position: { x: 5.5, y: 0, z: 0 },
        rotationY: 0,
        isMoving: false,
      }).ok,
    ).toBe(true);
    const anchorRes = uiAdapter.activateAnchor('chrono-anchor');
    expect(anchorRes.ok).toBe(true);

    const completedState = bridge.getState()!;
    expect(completedState.screen).toBe('COMPLETED');
    expect(completedState.completionInfo?.levelId).toBe(MVP_LEVEL_ID);
    expect(completedState.completionInfo?.starsEarned).toBeGreaterThanOrEqual(1);
    expect(completedState.worldProgress.levels[MVP_LEVEL_ID]?.status).toBe('COMPLETED');
    expect(completedState.worldProgress.levels['forgotten-gate']?.status).toBe('UNLOCKED');
    expect(completedState.tutorial?.currentStepNumber).toBe(9);

    // 9. Attempting to start unlocked Level 2 launches cleanly across the live campaign bridge
    const level2Attempt = uiAdapter.startLevel('forgotten-gate', DEFAULT_CHARACTER_ID);
    expect(level2Attempt.ok).toBe(true);
    expect(bridge.getState()?.level.levelId).toBe('forgotten-gate');
    expect(bridge.getState()?.timeline.activeEra).toBe('PAST');

    // 10. Save and restore into a brand-new engine session (simulates browser refresh + Continue)
    const storage = createMemoryStorage();
    const saveResult = exportAndSaveProgress(uiAdapter, DEFAULT_LOCAL_SAVE_KEY, storage);
    expect(saveResult.ok).toBe(true);

    const freshEngine = createTimeThiefEngine();
    const freshBridge = createGameBridge();
    freshBridge.attachLogic(freshEngine);
    const freshUiAdapter = createUIGameAdapter(freshBridge);

    const restoreResult = restoreSavedProgress(freshUiAdapter, DEFAULT_LOCAL_SAVE_KEY, storage);
    expect(restoreResult.ok).toBe(true);
    expect(freshBridge.getState()?.worldProgress.levels[MVP_LEVEL_ID]?.status).toBe(
      'COMPLETED',
    );
    expect(freshBridge.getState()?.worldProgress.levels['forgotten-gate']?.status).toBe(
      'UNLOCKED',
    );
  });
});
