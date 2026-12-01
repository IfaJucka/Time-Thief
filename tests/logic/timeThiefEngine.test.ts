import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_LEVEL,
  BROKEN_BRIDGE_TUTORIAL_CONFIG,
  createStepClock,
  createTimeThiefEngine,
  getRejectionMessage,
} from '../../src/logic';
import type { LogicRejectionCode } from '../../src/logic';
import { MVP_LEVEL_ID, SAVE_SCHEMA_VERSION } from '../../src/shared';
import type { GameEnginePort, LogicStepResult } from '../../src/shared';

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

  it('returns NOT_IMPLEMENTED for ending/loadSaveData and returns JSON-serializable SaveProgressData from exportSaveData without throwing', () => {
    const engine = createTimeThiefEngine();
    engine.startLevel(MVP_LEVEL_ID);
    const before = engine.getState();

    const saveSnapshot = buildMinimalSaveData(engine);
    expect(saveSnapshot.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(saveSnapshot.currentLevelId).toBe(MVP_LEVEL_ID);
    expect(saveSnapshot.tutorialStatus).toBe('IN_PROGRESS');
    expect(saveSnapshot.tutorialCompleted).toBe(false);
    expect(JSON.parse(JSON.stringify(saveSnapshot))).toEqual(saveSnapshot);

    const notImplResults: readonly LogicStepResult[] = [
      engine.selectEnding('RESTORE_TIME'),
      engine.loadSaveData(saveSnapshot),
    ];

    for (const res of notImplResults) {
      expect(res.rejectedReason).toBe('NOT_IMPLEMENTED');
      expect(res.data).toEqual({
        code: 'NOT_IMPLEMENTED',
        message: getRejectionMessage('NOT_IMPLEMENTED'),
      });
      expect(res.events).toEqual([]);
      expect(res.state).toEqual(before);
    }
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
