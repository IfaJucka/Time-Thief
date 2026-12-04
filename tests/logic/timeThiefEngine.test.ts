import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_BUNDLE,
  BROKEN_BRIDGE_LEVEL,
  BROKEN_BRIDGE_TUTORIAL_CONFIG,
  WORLD_DEFINITIONS,
  createStepClock,
  createTimeThiefEngine,
  getRejectionMessage,
} from '../../src/logic';
import type { LevelDataBundle, LogicRejectionCode } from '../../src/logic';
import { MVP_LEVEL_ID, SAVE_SCHEMA_VERSION } from '../../src/shared';
import type {
  GameEnginePort,
  LogicStepResult,
  SaveProgressData,
} from '../../src/shared';

function buildMinimalSaveData(engine: GameEnginePort) {
  return engine.exportSaveData();
}

describe('TimeThiefEngine (Module 4 + Module 5 Tutorial Integration)', () => {
  it('starts Level 1 cleanly with Step 1 tutorial active and JSON-serializable snapshots', () => {
    const engine = createTimeThiefEngine({ clock: createStepClock(1000, 100) });
    const started = engine.startLevel(MVP_LEVEL_ID);

    expect(started.rejectedReason).toBeUndefined();
    expect(started.state.screen).toBe('PLAYING');
    expect(started.state.level.levelId).toBe('broken-bridge');
    expect(started.state.timeline.activeEra).toBe('PAST');
    expect(started.state.timeline.activeYear).toBe(1920);
    expect(started.state.chronoCore.currentEnergy).toBe(100);
    expect(started.state.player.position).toEqual(
      BROKEN_BRIDGE_LEVEL.layout.playerSpawn,
    );
    expect(started.state.completionInfo).toBeNull();
    expect(started.state.tutorial).toMatchObject({
      isActive: true,
      currentStepNumber: 1,
      currentStepId: 'INTRODUCTION',
      status: 'IN_PROGRESS',
      canSkip: false,
    });
    expect(started.events[0]).toMatchObject({
      type: 'TUTORIAL_STEP_STARTED',
      stepNumber: 1,
    });

    // JSON round-trip and defensive immutability check
    const snapshot = engine.getState();
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
    snapshot.chronoCore.currentEnergy = 0;
    snapshot.player.position.x = 999;
    if (snapshot.tutorial) {
      snapshot.tutorial.currentStepNumber = 9;
    }
    expect(engine.getState().chronoCore.currentEnergy).toBe(100);
    expect(engine.getState().player.position).toEqual(
      BROKEN_BRIDGE_LEVEL.layout.playerSpawn,
    );
    expect(engine.getState().tutorial?.currentStepNumber).toBe(1);
  });

  it('completes the full 9-step Level 1 Chrono Guide tutorial through GameEnginePort', () => {
    const engine = createTimeThiefEngine({
      clock: createStepClock(1000, 100),
      enforceInteractionRange: true,
    });

    const startRes = engine.startLevel(MVP_LEVEL_ID);
    expect(startRes.state.tutorial?.currentStepNumber).toBe(1);

    // Step 1 -> Step 2
    const s1 = engine.advanceTutorialStep();
    expect(s1.rejectedReason).toBeUndefined();
    expect(s1.state.tutorial?.currentStepNumber).toBe(2);

    // Step 2 -> Step 3
    const s2 = engine.advanceTutorialStep();
    expect(s2.state.tutorial?.currentStepNumber).toBe(3);

    // Wrong action on Step 3 (switch timeline) -> blocked with hint, zero state/energy change
    const wrongSwitch = engine.switchTimeline('FUTURE');
    expect(wrongSwitch.rejectedReason).toBe('TUTORIAL_STEP_BLOCKED');
    expect(wrongSwitch.state.chronoCore.currentEnergy).toBe(100);
    expect(wrongSwitch.state.timeline.activeEra).toBe('PAST');
    expect(wrongSwitch.state.tutorial?.currentStepNumber).toBe(3);
    expect(wrongSwitch.state.tutorial?.feedbackMessage).toBe(
      BROKEN_BRIDGE_TUTORIAL_CONFIG.steps[2]?.wrongActionHint,
    );

    // Valid Step 3: Extract from mature-tree -> advances to Step 4 & clears feedback
    const s3 = engine.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    expect(s3.rejectedReason).toBeUndefined();
    expect(s3.state.chronoCore.currentEnergy).toBe(75);
    expect(s3.state.tutorial?.currentStepNumber).toBe(4);
    expect(s3.state.tutorial?.feedbackMessage).toBeNull();

    // Valid Step 4: Transfer to seed-plot -> advances to Step 5
    const s4 = engine.executeChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    expect(s4.rejectedReason).toBeUndefined();
    expect(s4.state.chronoCore.currentEnergy).toBe(50);
    expect(s4.state.tutorial?.currentStepNumber).toBe(5);

    // Step 5: PRESENT observation allowed without advancing tutorial
    const s5Present = engine.switchTimeline('PRESENT');
    expect(s5Present.rejectedReason).toBeUndefined();
    expect(s5Present.state.timeline.activeEra).toBe('PRESENT');
    expect(s5Present.state.tutorial?.currentStepNumber).toBe(5);

    // Step 5: Switching to FUTURE advances to Step 6 without completing puzzle
    const s5Future = engine.switchTimeline('FUTURE');
    expect(s5Future.rejectedReason).toBeUndefined();
    expect(s5Future.state.timeline.activeEra).toBe('FUTURE');
    expect(s5Future.state.level.puzzle.status).toBe('IN_PROGRESS');
    expect(s5Future.state.tutorial?.currentStepNumber).toBe(6);

    // Step 6 -> Step 7
    const s6 = engine.advanceTutorialStep();
    expect(s6.state.tutorial?.currentStepNumber).toBe(7);

    // Step 7: Cannot advance before arriving at East Bank { x: 4, y: 0, z: 0 }
    const prematureStep7 = engine.advanceTutorialStep();
    expect(prematureStep7.rejectedReason).toBe('TUTORIAL_STEP_BLOCKED');
    expect(prematureStep7.state.tutorial?.currentStepNumber).toBe(7);

    // Move across the bridge to East Bank { x: 4, y: 0, z: 0 }
    const moved = engine.updatePlayerState({ x: 4, y: 0, z: 0 }, 0, false);
    expect(moved.state.player.position).toEqual({ x: 4, y: 0, z: 0 });
    expect(moved.state.tutorial?.feedbackMessage).toBeNull();

    // Step 7 -> Step 8
    const s7 = engine.advanceTutorialStep();
    expect(s7.state.tutorial?.currentStepNumber).toBe(8);

    // Step 8: Activate Chrono Anchor -> completes puzzle & advances to Step 9
    const s8 = engine.activateAnchor('chrono-anchor');
    expect(s8.rejectedReason).toBeUndefined();
    expect(s8.state.screen).toBe('COMPLETED');
    expect(s8.state.level.puzzle.status).toBe('SOLVED');
    expect(s8.state.tutorial?.currentStepNumber).toBe(9);
    expect(s8.state.tutorial?.currentStepId).toBe('TUTORIAL_COMPLETION');

    // Step 9: Finish tutorial -> emits TUTORIAL_COMPLETED & updates save data
    const s9 = engine.advanceTutorialStep();
    expect(s9.rejectedReason).toBeUndefined();
    expect(s9.state.tutorial?.status).toBe('COMPLETED');
    expect(s9.state.tutorial?.isCompleted).toBe(true);
    expect(s9.state.tutorial?.isActive).toBe(false);
    expect(s9.events.map((e) => e.type)).toEqual([
      'TUTORIAL_STEP_COMPLETED',
      'TUTORIAL_COMPLETED',
    ]);

    const saveData = engine.exportSaveData();
    expect(saveData.tutorialCompleted).toBe(true);
    expect(saveData.tutorialStatus).toBe('COMPLETED');
    expect(saveData.settings.tutorialReplayEnabled).toBe(true);

    // Tutorial events are ordered monotonically in EventHistory
    const sequences = engine.getState().eventHistory.map((e) => e.metadata.sequence);
    expect(sequences).toEqual([...sequences].sort((a, b) => a - b));
  });

  it('rejects wrong actions during active tutorial with TUTORIAL_STEP_BLOCKED and zero energy/object/timeline mutation', () => {
    const engine = createTimeThiefEngine({ clock: createStepClock(1000, 100) });
    engine.startLevel(MVP_LEVEL_ID);
    engine.advanceTutorialStep(); // Step 2
    engine.advanceTutorialStep(); // Step 3 (EXTRACT_TIME from mature-tree)

    const beforeChrono = engine.getState().chronoCore;
    const beforeTimeline = engine.getState().timeline;
    const beforeObjects = engine.getState().level.objects;

    // Attempt TRANSFER_TIME during Step 3
    const wrongTransfer = engine.executeChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    expect(wrongTransfer.rejectedReason).toBe('TUTORIAL_STEP_BLOCKED');
    expect(wrongTransfer.state.chronoCore).toEqual(beforeChrono);
    expect(wrongTransfer.state.timeline).toEqual(beforeTimeline);
    expect(wrongTransfer.state.level.objects).toEqual(beforeObjects);
    expect(wrongTransfer.state.tutorial?.feedbackMessage).toBe(
      BROKEN_BRIDGE_TUTORIAL_CONFIG.steps[2]?.wrongActionHint,
    );

    // Attempt manual advance during action-gated Step 3
    const manualBypass = engine.advanceTutorialStep();
    expect(manualBypass.rejectedReason).toBe('TUTORIAL_STEP_BLOCKED');
    expect(manualBypass.state.tutorial?.currentStepNumber).toBe(3);

    // Attempt activateAnchor during Step 3
    const wrongAnchor = engine.activateAnchor('chrono-anchor');
    expect(wrongAnchor.rejectedReason).toBe('TUTORIAL_STEP_BLOCKED');
    expect(wrongAnchor.state.level.puzzle.status).toBe('NOT_STARTED');
  });

  it('restricts skipping on first-time tutorial, allows skip & replay after completion, and keeps replay full-level reset clean', () => {
    const firstTimeEngine = createTimeThiefEngine();
    firstTimeEngine.startLevel(MVP_LEVEL_ID);

    const blockedSkip = firstTimeEngine.skipTutorial();
    expect(blockedSkip.rejectedReason).toBe('TUTORIAL_NOT_SKIPPABLE');
    expect(blockedSkip.state.tutorial?.isActive).toBe(true);

    // Experienced engine (tutorial previously completed)
    const experiencedEngine = createTimeThiefEngine({
      tutorialCompleted: true,
      enforceInteractionRange: false,
    });
    experiencedEngine.startLevel(MVP_LEVEL_ID);
    expect(experiencedEngine.getState().tutorial).toBeNull();

    // Replay tutorial resets Level 1 cleanly to Step 1 and allows skip
    const replayed = experiencedEngine.replayTutorial();
    expect(replayed.rejectedReason).toBeUndefined();
    expect(replayed.state.tutorial?.isActive).toBe(true);
    expect(replayed.state.tutorial?.currentStepNumber).toBe(1);
    expect(replayed.state.tutorial?.canSkip).toBe(true);
    expect(replayed.state.chronoCore.currentEnergy).toBe(100);
    expect(replayed.state.timeline.activeEra).toBe('PAST');

    const skipped = experiencedEngine.skipTutorial();
    expect(skipped.rejectedReason).toBeUndefined();
    expect(skipped.state.tutorial?.status).toBe('SKIPPED');
    expect(skipped.state.tutorial?.isActive).toBe(false);
    expect(
      skipped.events.some((ev) => ev.type === 'TUTORIAL_SKIPPED'),
    ).toBe(true);

    // After skipping, unrestricted Level 1 actions work
    const extract = experiencedEngine.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    expect(extract.rejectedReason).toBeUndefined();
    expect(extract.state.chronoCore.currentEnergy).toBe(75);
  });

  it('solves Level 1 end-to-end in non-tutorial mode while walking across FUTURE roots (x = -3, -1, 1, 3)', () => {
    const engine = createTimeThiefEngine({
      clock: createStepClock(1000, 100),
      enforceInteractionRange: true,
      enableTutorial: false,
    });

    const started = engine.startLevel(MVP_LEVEL_ID);
    expect(started.state.tutorial).toBeNull();
    engine.focusObject('mature-tree');
    engine.inspectObject('mature-tree');

    const extract = engine.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    expect(extract.rejectedReason).toBeUndefined();
    expect(extract.state.chronoCore.currentEnergy).toBe(75);
    expect(extract.state.chronoCore.heldCharge?.essence).toBe('GROWTH_TIME');

    const transfer = engine.executeChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    expect(transfer.rejectedReason).toBeUndefined();
    expect(transfer.state.chronoCore.currentEnergy).toBe(50);
    expect(transfer.state.chronoCore.heldCharge).toBeNull();

    const switched = engine.switchTimeline('FUTURE');
    expect(switched.rejectedReason).toBeUndefined();
    expect(switched.state.timeline.activeEra).toBe('FUTURE');
    expect(switched.state.level.puzzle.futureRouteReady).toBe(true);
    expect(switched.state.level.puzzle.status).toBe('IN_PROGRESS');

    for (const x of [-3, -1, 1, 3]) {
      const move = engine.updatePlayerState({ x, y: 0, z: 0 }, 1.57, true);
      expect(move.rejectedReason).toBeUndefined();
      expect(move.state.player.position).toEqual({ x, y: 0, z: 0 });
    }

    const stopped = engine.updatePlayerState({ x: 3, y: 0, z: 0 }, 1.57, false);
    expect(stopped.state.player.isMoving).toBe(false);

    const completed = engine.activateAnchor('chrono-anchor');
    expect(completed.rejectedReason).toBeUndefined();
    expect(completed.state.screen).toBe('COMPLETED');
    expect(completed.state.level.puzzle.status).toBe('SOLVED');
    expect(completed.state.completionInfo).not.toBeNull();
    expect(completed.state.completionInfo).toMatchObject({
      levelId: 'broken-bridge',
      energyUsed: 50,
      energyRemaining: 50,
      timelineSwitches: 1,
      totalActions: 2,
      starsEarned: 3,
    });
    expect(completed.state.completionInfo?.impactEntries).toHaveLength(3);
    expect(
      completed.events.some((ev) => ev.type === 'PUZZLE_COMPLETED'),
    ).toBe(true);
    expect(completed.state.worldProgress.levels[MVP_LEVEL_ID]?.status).toBe(
      'COMPLETED',
    );
  });

  it('snaps non-walkable mid-river positions to safe bank anchors in unbridged eras via updatePlayerState', () => {
    const engine = createTimeThiefEngine({ enableTutorial: false });
    engine.startLevel(MVP_LEVEL_ID);

    const inPastRiver = engine.updatePlayerState(
      { x: 0, y: 0, z: 0 },
      0,
      true,
    );
    expect(inPastRiver.rejectedReason).toBeUndefined();
    expect(inPastRiver.state.player.position).toEqual(
      BROKEN_BRIDGE_LEVEL.layout.safeWestBankAnchor,
    );

    const inPastEastRiver = engine.updatePlayerState(
      { x: 1.5, y: 0, z: 0 },
      0,
      true,
    );
    expect(inPastEastRiver.rejectedReason).toBeUndefined();
    expect(inPastEastRiver.state.player.position).toEqual(
      BROKEN_BRIDGE_LEVEL.layout.safeEastBankAnchor,
    );

    engine.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    engine.executeChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    engine.switchTimeline('FUTURE');

    const onFutureRoots = engine.updatePlayerState(
      { x: -1, y: 0, z: 0 },
      0,
      true,
    );
    expect(onFutureRoots.state.player.position).toEqual({ x: -1, y: 0, z: 0 });
  });

  it('restarts the level cleanly, resetting state and starting a new EventHistory attempt', () => {
    const engine = createTimeThiefEngine({
      clock: createStepClock(1000, 100),
      enforceInteractionRange: false,
      enableTutorial: false,
    });
    engine.startLevel(MVP_LEVEL_ID);

    engine.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    engine.switchTimeline('PRESENT');
    engine.updatePlayerState({ x: -4, y: 0, z: 0 }, 1, false);
    expect(engine.getState().eventHistory.length).toBeGreaterThan(0);

    const restarted = engine.restartLevel();
    expect(restarted.rejectedReason).toBeUndefined();
    expect(restarted.state.screen).toBe('PLAYING');
    expect(restarted.state.chronoCore.currentEnergy).toBe(100);
    expect(restarted.state.chronoCore.heldCharge).toBeNull();
    expect(restarted.state.timeline.activeEra).toBe('PAST');
    expect(restarted.state.timeline.switchCount).toBe(0);
    expect(restarted.state.player.position).toEqual(
      BROKEN_BRIDGE_LEVEL.layout.playerSpawn,
    );
    expect(restarted.state.eventHistory).toEqual([]);
    expect(
      restarted.state.level.objects['mature-tree']?.statesByEra.PAST.stateKey,
    ).toBe('MATURE_TREE');

    engine.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    engine.executeChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    engine.switchTimeline('FUTURE');
    const solved = engine.activateAnchor('chrono-anchor');

    expect(solved.state.completionInfo?.totalActions).toBe(2);
    expect(solved.state.completionInfo?.timelineSwitches).toBe(1);
    expect(solved.state.completionInfo?.energyUsed).toBe(50);
  });

  it('rejects all gameplay and tutorial actions with GAME_PAUSED while paused and resumes when unpaused', () => {
    const engine = createTimeThiefEngine();
    engine.startLevel(MVP_LEVEL_ID);

    const paused = engine.setPaused(true);
    expect(paused.state.screen).toBe('PAUSED');
    const snapshotWhilePaused = engine.getState();

    const pausedCalls: readonly LogicStepResult[] = [
      engine.switchTimeline('FUTURE'),
      engine.executeChronoAction({
        action: 'EXTRACT_TIME',
        targetObjectId: 'mature-tree',
        era: 'PAST',
      }),
      engine.inspectObject('mature-tree'),
      engine.focusObject('mature-tree'),
      engine.activateAnchor('chrono-anchor'),
      engine.collectEnergyWell('any-well'),
      engine.updatePlayerState({ x: -5, y: 0, z: 0 }, 0, true),
      engine.advanceTutorialStep(),
      engine.skipTutorial(),
      engine.replayTutorial(),
    ];

    for (const res of pausedCalls) {
      expect(res.rejectedReason).toBe('GAME_PAUSED');
      expect(res.data).toEqual({
        code: 'GAME_PAUSED',
        message: getRejectionMessage('GAME_PAUSED'),
      });
      expect(res.events).toEqual([]);
      expect(res.state).toEqual(snapshotWhilePaused);
    }

    const resumed = engine.setPaused(false);
    expect(resumed.state.screen).toBe('PLAYING');

    const advancedAfterResume = engine.advanceTutorialStep();
    expect(advancedAfterResume.rejectedReason).toBeUndefined();
    expect(advancedAfterResume.state.tutorial?.currentStepNumber).toBe(2);
  });

  it('returns ENDING_NOT_AVAILABLE when selectEnding is called before Level 25 convergence and returns JSON-serializable SaveProgressData from exportSaveData without throwing', () => {
    const engine = createTimeThiefEngine();
    engine.startLevel(MVP_LEVEL_ID);
    const before = engine.getState();

    const saveSnapshot = buildMinimalSaveData(engine);
    expect(saveSnapshot.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(saveSnapshot.currentLevelId).toBe(MVP_LEVEL_ID);
    expect(saveSnapshot.tutorialStatus).toBe('IN_PROGRESS');
    expect(saveSnapshot.tutorialCompleted).toBe(false);
    expect(JSON.parse(JSON.stringify(saveSnapshot))).toEqual(saveSnapshot);

    const endingRes = engine.selectEnding('RESTORE_TIME');
    expect(endingRes.rejectedReason).toBe('ENDING_NOT_AVAILABLE');
    expect(endingRes.data).toEqual({
      code: 'ENDING_NOT_AVAILABLE',
      message: getRejectionMessage('ENDING_NOT_AVAILABLE'),
    });
    expect(endingRes.events).toEqual([]);
    expect(endingRes.state).toEqual(before);
  });

  it('tracks Level 1 completion, distinguishes LEVEL_NOT_FOUND vs LEVEL_LOCKED, and completes World 1 only when all 5 levels finish', () => {
    const createTestLevelBundle = (
      id: string,
      levelNumber: number,
      unlocksNextLevelId: string | null,
    ): LevelDataBundle => ({
      ...BROKEN_BRIDGE_BUNDLE,
      level: {
        ...BROKEN_BRIDGE_LEVEL,
        id,
        levelNumber,
        name: `Test Level ${levelNumber}`,
        tutorial: undefined,
        reward: {
          unlocksNextLevelId,
          unlocksWorldId: levelNumber === 5 ? 'world-2' : null,
          chronoFragmentId: levelNumber === 5 ? 'fragment-1' : null,
          storyNote: `Solved ${id}`,
        },
      },
    });

    const solveActiveLevel = (engine: GameEnginePort) => {
      engine.executeChronoAction({
        action: 'EXTRACT_TIME',
        targetObjectId: 'mature-tree',
        era: 'PAST',
      });
      engine.executeChronoAction({
        action: 'TRANSFER_TIME',
        targetObjectId: 'seed-plot',
        era: 'PAST',
      });
      engine.switchTimeline('FUTURE');
      return engine.activateAnchor('chrono-anchor');
    };

    // Engine registering only Level 1 -> Level 2 is unlocked in progression, yet LEVEL_NOT_FOUND
    const defaultEngine = createTimeThiefEngine({
      enforceInteractionRange: false,
      enableTutorial: false,
      levelBundles: [BROKEN_BRIDGE_BUNDLE],
    });
    defaultEngine.startLevel(MVP_LEVEL_ID);
    const lvl1Done = solveActiveLevel(defaultEngine);
    expect(lvl1Done.state.screen).toBe('COMPLETED');
    expect(lvl1Done.state.worldProgress.levels[MVP_LEVEL_ID]?.status).toBe(
      'COMPLETED',
    );
    expect(lvl1Done.state.worldProgress.levels['forgotten-gate']?.status).toBe(
      'UNLOCKED',
    );
    expect(lvl1Done.state.worldProgress.worlds['world-1'].status).toBe(
      'UNLOCKED',
    );
    expect(lvl1Done.state.worldProgress.collectedFragments).toEqual([]);

    const unregisteredLvl2 = defaultEngine.startLevel('forgotten-gate');
    expect(unregisteredLvl2.rejectedReason).toBe('LEVEL_NOT_FOUND');

    // Engine with injected World 1 levels 1-5 bundles
    const world1Ids = WORLD_DEFINITIONS[0]?.levelIds ?? [];
    const bundles: LevelDataBundle[] = [
      BROKEN_BRIDGE_BUNDLE,
      createTestLevelBundle(
        world1Ids[1] ?? 'forgotten-gate',
        2,
        world1Ids[2] ?? null,
      ),
      createTestLevelBundle(
        world1Ids[2] ?? 'sleeping-forest',
        3,
        world1Ids[3] ?? null,
      ),
      createTestLevelBundle(
        world1Ids[3] ?? 'lost-temple',
        4,
        world1Ids[4] ?? null,
      ),
      createTestLevelBundle(
        world1Ids[4] ?? 'kings-last-hour',
        5,
        'silent-streets',
      ),
    ];

    const campaignEngine = createTimeThiefEngine({
      enforceInteractionRange: false,
      enableTutorial: false,
      levelBundles: bundles,
    });

    // Registered locked level 2 returns LEVEL_LOCKED before Level 1 finishes
    expect(campaignEngine.startLevel('forgotten-gate').rejectedReason).toBe(
      'LEVEL_LOCKED',
    );

    // Solve Level 1 -> unlocks Level 2
    campaignEngine.startLevel(MVP_LEVEL_ID);
    solveActiveLevel(campaignEngine);

    const startedLvl2 = campaignEngine.startLevel('forgotten-gate');
    expect(startedLvl2.rejectedReason).toBeUndefined();
    expect(startedLvl2.state.level.levelId).toBe('forgotten-gate');
    expect(startedLvl2.state.worldProgress.currentLevelId).toBe(
      'forgotten-gate',
    );

    // Solve Levels 2-4 -> still COMPLETED (not WORLD_COMPLETED)
    for (const id of [
      'forgotten-gate',
      'sleeping-forest',
      'lost-temple',
    ]) {
      campaignEngine.startLevel(id);
      const res = solveActiveLevel(campaignEngine);
      expect(res.state.screen).toBe('COMPLETED');
      expect(res.state.worldProgress.worlds['world-2'].status).toBe('LOCKED');
    }

    // Solve Level 5 -> genuine World 1 completion -> WORLD_COMPLETED + fragment-1 + world-2 unlocked
    campaignEngine.startLevel('kings-last-hour');
    const worldDone = solveActiveLevel(campaignEngine);
    expect(worldDone.state.screen).toBe('WORLD_COMPLETED');
    expect(worldDone.state.worldProgress.worlds['world-1'].status).toBe(
      'COMPLETED',
    );
    expect(worldDone.state.worldProgress.collectedFragments).toEqual([
      'fragment-1',
    ]);
    expect(worldDone.state.worldProgress.worlds['world-2'].status).toBe(
      'UNLOCKED',
    );
    expect(
      worldDone.events.some((e) => e.type === 'CHRONO_FRAGMENT_COLLECTED'),
    ).toBe(true);
    expect(worldDone.events.some((e) => e.type === 'WORLD_UNLOCKED')).toBe(
      true,
    );
  });

  it('round-trips progression, tutorial completion, and settings through exportSaveData/loadSaveData and rejects invalid saves safely', () => {
    const sourceEngine = createTimeThiefEngine({
      clock: createStepClock(1000, 100),
      enforceInteractionRange: false,
    });
    sourceEngine.startLevel(MVP_LEVEL_ID);

    // Complete full 9-step tutorial + Level 1
    sourceEngine.advanceTutorialStep(); // 2
    sourceEngine.advanceTutorialStep(); // 3
    sourceEngine.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    sourceEngine.executeChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    sourceEngine.switchTimeline('FUTURE');
    sourceEngine.advanceTutorialStep(); // 7
    sourceEngine.updatePlayerState({ x: 4, y: 0, z: 0 }, 0, false);
    sourceEngine.advanceTutorialStep(); // 8
    sourceEngine.activateAnchor('chrono-anchor');
    sourceEngine.advanceTutorialStep(); // 9 -> COMPLETED

    const exported = sourceEngine.exportSaveData();
    const customizedSave: SaveProgressData = {
      ...exported,
      settings: {
        ...exported.settings,
        soundVolume: 0.45,
        graphicsQuality: 'HIGH',
        highContrastUI: true,
      },
    };
    const serialized = JSON.parse(
      JSON.stringify(customizedSave),
    ) as SaveProgressData;

    const targetEngine = createTimeThiefEngine();
    targetEngine.startLevel(MVP_LEVEL_ID);

    // Invalid save does not mutate targetEngine
    const beforeInvalid = targetEngine.getState();
    const invalidRes = targetEngine.loadSaveData({
      ...serialized,
      schemaVersion: 99,
    });
    expect(invalidRes.rejectedReason).toBe('INVALID_SAVE_DATA');
    expect(invalidRes.data).toEqual({
      code: 'INVALID_SAVE_DATA',
      message: getRejectionMessage('INVALID_SAVE_DATA'),
    });
    expect(invalidRes.events).toEqual([]);
    expect(targetEngine.getState()).toEqual(beforeInvalid);

    // Valid save restores progression, tutorial completion, settings, and starts level cleanly from baseline
    const loaded = targetEngine.loadSaveData(serialized);
    expect(loaded.rejectedReason).toBeUndefined();
    expect(loaded.state.screen).toBe('PLAYING');
    expect(loaded.state.level.levelId).toBe(MVP_LEVEL_ID);
    expect(loaded.state.player.position).toEqual(
      BROKEN_BRIDGE_LEVEL.layout.playerSpawn,
    );
    expect(loaded.state.chronoCore.currentEnergy).toBe(100);
    expect(loaded.state.timeline.activeEra).toBe('PAST');
    expect(loaded.state.completionInfo).toBeNull();
    expect(loaded.state.tutorial).toBeNull();
    expect(loaded.state.worldProgress.levels[MVP_LEVEL_ID]?.status).toBe(
      'COMPLETED',
    );
    expect(loaded.state.worldProgress.levels['forgotten-gate']?.status).toBe(
      'UNLOCKED',
    );

    const reExported = targetEngine.exportSaveData();
    expect(reExported.tutorialCompleted).toBe(true);
    expect(reExported.tutorialStatus).toBe('COMPLETED');
    expect(reExported.settings).toEqual(customizedSave.settings);

    // Unregistered saved currentLevelId is rejected safely without mutating state
    const isolatedEngine = createTimeThiefEngine({
      levelBundles: [BROKEN_BRIDGE_BUNDLE],
    });
    isolatedEngine.startLevel(MVP_LEVEL_ID);
    const stateBeforeUnregistered = isolatedEngine.getState();
    const unregisteredSave: SaveProgressData = {
      ...serialized,
      currentLevelId: 'forgotten-gate',
      progression: {
        ...serialized.progression,
        currentLevelId: 'forgotten-gate',
      },
    };
    const unregisteredRes = isolatedEngine.loadSaveData(unregisteredSave);
    expect(unregisteredRes.rejectedReason).toBe('LEVEL_NOT_FOUND');
    expect(unregisteredRes.data).toEqual({
      code: 'LEVEL_NOT_FOUND',
      message: getRejectionMessage('LEVEL_NOT_FOUND'),
    });
    expect(unregisteredRes.events).toEqual([]);
    expect(isolatedEngine.getState()).toEqual(stateBeforeUnregistered);

    // Tutorial completion survived -> replayTutorial allows skip
    const replayed = targetEngine.replayTutorial();
    expect(replayed.state.tutorial?.canSkip).toBe(true);
  });

  it('restores a registered custom level save through loadSaveData cleanly', () => {
    const customLevel2: LevelDataBundle = {
      ...BROKEN_BRIDGE_BUNDLE,
      level: {
        ...BROKEN_BRIDGE_LEVEL,
        id: 'forgotten-gate',
        levelNumber: 2,
        name: 'The Forgotten Gate',
        tutorial: undefined,
      },
    };

    const source = createTimeThiefEngine({
      enforceInteractionRange: false,
      enableTutorial: false,
      levelBundles: [BROKEN_BRIDGE_BUNDLE, customLevel2],
    });
    source.startLevel(MVP_LEVEL_ID);
    source.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    source.executeChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    source.switchTimeline('FUTURE');
    source.activateAnchor('chrono-anchor');
    source.startLevel('forgotten-gate');

    const saved = JSON.parse(
      JSON.stringify(source.exportSaveData()),
    ) as SaveProgressData;
    expect(saved.currentLevelId).toBe('forgotten-gate');

    const restored = createTimeThiefEngine({
      enforceInteractionRange: false,
      enableTutorial: false,
      levelBundles: [BROKEN_BRIDGE_BUNDLE, customLevel2],
    });
    const loadRes = restored.loadSaveData(saved);
    expect(loadRes.rejectedReason).toBeUndefined();
    expect(loadRes.state.level.levelId).toBe('forgotten-gate');
    expect(loadRes.state.level.title).toBe('The Forgotten Gate');
    expect(loadRes.state.screen).toBe('PLAYING');
    expect(loadRes.state.chronoCore.currentEnergy).toBe(100);
    expect(loadRes.state.worldProgress.levels[MVP_LEVEL_ID]?.status).toBe(
      'COMPLETED',
    );
  });

  it('keeps two TimeThiefEngine instances completely isolated including tutorial progression', () => {
    const engineA = createTimeThiefEngine({
      clock: createStepClock(1000, 100),
    });
    const engineB = createTimeThiefEngine({
      clock: createStepClock(1000, 100),
    });

    engineA.startLevel(MVP_LEVEL_ID);
    engineB.startLevel(MVP_LEVEL_ID);

    engineA.advanceTutorialStep(); // Step 2
    engineA.advanceTutorialStep(); // Step 3
    engineA.executeChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });

    expect(engineA.getState().chronoCore.currentEnergy).toBe(75);
    expect(engineA.getState().tutorial?.currentStepNumber).toBe(4);

    expect(engineB.getState().chronoCore.currentEnergy).toBe(100);
    expect(engineB.getState().tutorial?.currentStepNumber).toBe(1);
    expect(engineB.getState().eventHistory).toHaveLength(1);
  });

  describe('invalid action invariants through GameEnginePort', () => {
    interface InvalidPortCase {
      label: string;
      expectedCode: LogicRejectionCode;
      run: (engine: GameEnginePort) => LogicStepResult;
    }

    const cases: readonly InvalidPortCase[] = [
      {
        label: 'LEVEL_NOT_FOUND on unknown startLevel',
        expectedCode: 'LEVEL_NOT_FOUND',
        run: (engine) => engine.startLevel('nonexistent-level'),
      },
      {
        label: 'OBJECT_NOT_FOUND on inspectObject',
        expectedCode: 'OBJECT_NOT_FOUND',
        run: (engine) => engine.inspectObject('missing-object'),
      },
      {
        label: 'OBJECT_NOT_FOUND on focusObject',
        expectedCode: 'OBJECT_NOT_FOUND',
        run: (engine) => engine.focusObject('missing-object'),
      },
      {
        label: 'SAME_TIMELINE on switchTimeline to PAST',
        expectedCode: 'SAME_TIMELINE',
        run: (engine) => engine.switchTimeline('PAST'),
      },
      {
        label: 'NO_HELD_CHARGE on transfer before extract',
        expectedCode: 'NO_HELD_CHARGE',
        run: (engine) =>
          engine.executeChronoAction({
            action: 'TRANSFER_TIME',
            targetObjectId: 'seed-plot',
            era: 'PAST',
          }),
      },
      {
        label: 'WRONG_TIMELINE on extract in FUTURE while in PAST',
        expectedCode: 'WRONG_TIMELINE',
        run: (engine) =>
          engine.executeChronoAction({
            action: 'EXTRACT_TIME',
            targetObjectId: 'mature-tree',
            era: 'FUTURE',
          }),
      },
      {
        label: 'ANCHOR_WRONG_ERA on activateAnchor in PAST',
        expectedCode: 'ANCHOR_WRONG_ERA',
        run: (engine) => engine.activateAnchor('chrono-anchor'),
      },
      {
        label: 'ENERGY_WELL_NOT_FOUND on collectEnergyWell',
        expectedCode: 'ENERGY_WELL_NOT_FOUND',
        run: (engine) => engine.collectEnergyWell('missing-well'),
      },
    ];

    it.each(cases)(
      '$label leaves GameSessionState unchanged and emits no events',
      ({ expectedCode, run }) => {
        const engine = createTimeThiefEngine({ enableTutorial: false });
        engine.startLevel(MVP_LEVEL_ID);
        const before = engine.getState();

        const result = run(engine);

        expect(result.rejectedReason).toBe(expectedCode);
        expect(result.events).toEqual([]);
        expect(result.state).toEqual(before);
        expect(engine.getState()).toEqual(before);
      },
    );
  });
});
