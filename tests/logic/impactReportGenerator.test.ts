import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_BUNDLE,
  BROKEN_BRIDGE_LEVEL,
  ChronoCoreSystem,
  EventHistory,
  ImpactReportGenerator,
  ObjectStateEngine,
  PuzzleValidator,
  TimelineManager,
  computeStarRating,
  createInitialChronoCoreState,
  createInitialObjectsFromLevel,
  createInitialTimelineState,
  createLogicContext,
  createStepClock,
} from '../../src/logic';
import type { LevelDefinition } from '../../src/shared';

describe('ImpactReportGenerator (Module 3)', () => {
  it('derives accurate LevelCompletionInfo, per-era impactEntries, StarRating, and reportLines for full Level 1 solution', () => {
    const context = createLogicContext({ clock: createStepClock(1000, 100) });
    const chrono = new ChronoCoreSystem(context);
    const timeline = new TimelineManager(context);
    const objectEngine = new ObjectStateEngine(context);
    const validator = new PuzzleValidator(
      context,
      context.metadata,
      objectEngine,
    );
    const history = new EventHistory(context);
    const generator = new ImpactReportGenerator();

    const initialObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);
    let currentObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);
    let currentChrono = createInitialChronoCoreState();
    let currentTimeline = createInitialTimelineState('PAST');

    // 1. Extract from mature-tree in PAST
    const c1 = chrono.executeChronoAction(currentChrono, 'PAST', currentObjects, {
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    currentChrono = c1.chronoCore;
    const o1 = objectEngine.applyChronoAction(
      currentObjects,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    currentObjects = o1.objects;
    history.append(...c1.events, ...o1.events);

    // 2. Transfer to seed-plot in PAST
    const c2 = chrono.executeChronoAction(currentChrono, 'PAST', currentObjects, {
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    currentChrono = c2.chronoCore;
    const o2 = objectEngine.applyChronoAction(
      currentObjects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );
    currentObjects = o2.objects;
    history.append(...c2.events, ...o2.events);

    // 3. Switch to FUTURE
    const t1 = timeline.switchTimeline(
      currentTimeline,
      'FUTURE',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      currentObjects,
    );
    currentTimeline = t1.timeline;
    history.append(...t1.events);

    // 4. Activate Chrono Anchor
    const puzzle = validator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL);
    const solved = validator.activateAnchor(
      puzzle,
      currentObjects,
      BROKEN_BRIDGE_BUNDLE,
      currentTimeline.activeEra,
      'chrono-anchor',
      { x: 6, y: 0, z: 0 },
      {
        energyUsed: 50,
        energyRemaining: currentChrono.currentEnergy,
        timelineSwitches: currentTimeline.switchCount,
        totalActions: 2,
        elapsedMs: 1000,
      },
    );
    currentObjects = solved.objects;
    history.append(...solved.events);

    const report = generator.generateReport({
      level: BROKEN_BRIDGE_LEVEL,
      initialObjects,
      finalObjects: currentObjects,
      history,
      energyRemaining: currentChrono.currentEnergy,
      startedAtMs: 900,
    });

    expect(report.completionInfo.levelId).toBe(BROKEN_BRIDGE_LEVEL.id);
    expect(report.completionInfo.levelTitle).toBe(BROKEN_BRIDGE_LEVEL.name);
    expect(report.completionInfo.energyUsed).toBe(50);
    expect(report.completionInfo.energyRemaining).toBe(50);
    expect(report.completionInfo.timelineSwitches).toBe(1);
    expect(report.completionInfo.totalActions).toBe(2);
    expect(report.completionInfo.starsEarned).toBe(
      computeStarRating(50, BROKEN_BRIDGE_LEVEL),
    );
    expect(report.completionInfo.impactEntries).toHaveLength(3);

    const futureEntry = report.completionInfo.impactEntries.find(
      (entry) => entry.era === 'FUTURE',
    );
    expect(futureEntry?.beforeState).toContain('DORMANT_SEED');
    expect(futureEntry?.afterState).toContain('GIANT_TREE_ROOT_BRIDGE');
    expect(futureEntry?.afterState).toContain('ACTIVE');

    expect(report.reportLines.some((l) => l.includes('FUTURE 2126'))).toBe(true);
    expect(
      report.reportLines.some((l) => l.includes('GIANT_TREE_ROOT_BRIDGE')),
    ).toBe(true);
  });

  it('produces distinct impactEntries, metrics, and reportLines for alternative histories (extract-only vs extract + transfer)', () => {
    const generator = new ImpactReportGenerator();
    const initialObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    // History A: Extract only
    const ctxA = createLogicContext({ clock: createStepClock(1000, 100) });
    const chronoA = new ChronoCoreSystem(ctxA);
    const oeA = new ObjectStateEngine(ctxA);
    const histA = new EventHistory(ctxA);

    const cA = chronoA.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      initialObjects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const oA = oeA.applyChronoAction(
      initialObjects,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    histA.append(...cA.events, ...oA.events);

    const reportExtractOnly = generator.generateReport({
      level: BROKEN_BRIDGE_LEVEL,
      initialObjects,
      finalObjects: oA.objects,
      history: histA,
      energyRemaining: cA.chronoCore.currentEnergy,
      startedAtMs: 900,
    });

    // History B: Extract + Transfer
    const ctxB = createLogicContext({ clock: createStepClock(1000, 100) });
    const chronoB = new ChronoCoreSystem(ctxB);
    const oeB = new ObjectStateEngine(ctxB);
    const histB = new EventHistory(ctxB);

    const cB1 = chronoB.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      initialObjects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const oB1 = oeB.applyChronoAction(
      initialObjects,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    const cB2 = chronoB.executeChronoAction(
      cB1.chronoCore,
      'PAST',
      oB1.objects,
      { action: 'TRANSFER_TIME', targetObjectId: 'seed-plot', era: 'PAST' },
    );
    const oB2 = oeB.applyChronoAction(
      oB1.objects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );
    histB.append(...cB1.events, ...oB1.events, ...cB2.events, ...oB2.events);

    const reportFull = generator.generateReport({
      level: BROKEN_BRIDGE_LEVEL,
      initialObjects,
      finalObjects: oB2.objects,
      history: histB,
      energyRemaining: cB2.chronoCore.currentEnergy,
      startedAtMs: 900,
    });

    expect(reportExtractOnly.completionInfo.totalActions).toBe(1);
    expect(reportFull.completionInfo.totalActions).toBe(2);
    expect(reportExtractOnly.completionInfo.energyUsed).toBe(25);
    expect(reportFull.completionInfo.energyUsed).toBe(50);
    expect(reportExtractOnly.reportLines).not.toEqual(reportFull.reportLines);
    expect(
      reportExtractOnly.reportLines.some((l) =>
        l.includes('GIANT_TREE_ROOT_BRIDGE'),
      ),
    ).toBe(false);
    expect(
      reportFull.reportLines.some((l) => l.includes('GIANT_TREE_ROOT_BRIDGE')),
    ).toBe(true);
  });

  it('reads starThresholds strictly from level.starThresholds (never hardcoded)', () => {
    const generator = new ImpactReportGenerator();
    const initialObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);
    const emptyHistory = new EventHistory(createLogicContext());

    // Assert against BROKEN_BRIDGE_LEVEL's own thresholds
    const lvl1 = BROKEN_BRIDGE_LEVEL;
    const atThree = generator.generateReport({
      level: lvl1,
      initialObjects,
      finalObjects: initialObjects,
      history: emptyHistory,
      energyRemaining: lvl1.starThresholds.threeStarMinEnergy,
      startedAtMs: 0,
    });
    const atTwo = generator.generateReport({
      level: lvl1,
      initialObjects,
      finalObjects: initialObjects,
      history: emptyHistory,
      energyRemaining: lvl1.starThresholds.twoStarMinEnergy,
      startedAtMs: 0,
    });
    const atOne = generator.generateReport({
      level: lvl1,
      initialObjects,
      finalObjects: initialObjects,
      history: emptyHistory,
      energyRemaining: Math.max(0, lvl1.starThresholds.twoStarMinEnergy - 1),
      startedAtMs: 0,
    });
    expect(atThree.completionInfo.starsEarned).toBe(3);
    expect(atTwo.completionInfo.starsEarned).toBe(2);
    expect(atOne.completionInfo.starsEarned).toBe(1);

    // Custom level with stricter thresholds (e.g. 90 for 3 stars, 70 for 2 stars)
    const customLevel: LevelDefinition = {
      ...BROKEN_BRIDGE_LEVEL,
      id: 'custom-threshold-level',
      starThresholds: {
        threeStarMinEnergy: 90,
        twoStarMinEnergy: 70,
      },
    };
    const fiftyOnCustom = generator.generateReport({
      level: customLevel,
      initialObjects,
      finalObjects: initialObjects,
      history: emptyHistory,
      energyRemaining: 50,
      startedAtMs: 0,
    });
    const seventyFiveOnCustom = generator.generateReport({
      level: customLevel,
      initialObjects,
      finalObjects: initialObjects,
      history: emptyHistory,
      energyRemaining: 75,
      startedAtMs: 0,
    });
    const ninetyFiveOnCustom = generator.generateReport({
      level: customLevel,
      initialObjects,
      finalObjects: initialObjects,
      history: emptyHistory,
      energyRemaining: 95,
      startedAtMs: 0,
    });
    expect(fiftyOnCustom.completionInfo.starsEarned).toBe(1);
    expect(seventyFiveOnCustom.completionInfo.starsEarned).toBe(2);
    expect(ninetyFiveOnCustom.completionInfo.starsEarned).toBe(3);
  });

  it('includes only the active attempt after restart so archived-attempt actions never appear in metrics or reportLines', () => {
    const context = createLogicContext({ clock: createStepClock(1000, 100) });
    const chrono = new ChronoCoreSystem(context);
    const timeline = new TimelineManager(context);
    const oe = new ObjectStateEngine(context);
    const history = new EventHistory(context);
    const generator = new ImpactReportGenerator();

    const initialObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    // Attempt 1 (will be restarted/archived): 2 chrono actions + 2 timeline switches
    const a1Extract = chrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      initialObjects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const a1Transfer = chrono.executeChronoAction(
      a1Extract.chronoCore,
      'PAST',
      initialObjects,
      { action: 'TRANSFER_TIME', targetObjectId: 'seed-plot', era: 'PAST' },
    );
    const a1Switch1 = timeline.switchTimeline(
      createInitialTimelineState('PAST'),
      'PRESENT',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      initialObjects,
    );
    const a1Switch2 = timeline.switchTimeline(
      a1Switch1.timeline,
      'FUTURE',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      initialObjects,
    );
    history.append(
      ...a1Extract.events,
      ...a1Transfer.events,
      ...a1Switch1.events,
      ...a1Switch2.events,
    );

    // Restart level -> archives Attempt 1 and clears active attempt
    history.startNewAttempt();

    // Attempt 2: only 1 action (extract from mature-tree), 0 switches
    const a2Extract = chrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      initialObjects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const a2Objects = oe.applyChronoAction(
      initialObjects,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    history.append(...a2Extract.events, ...a2Objects.events);

    const report = generator.generateReport({
      level: BROKEN_BRIDGE_LEVEL,
      initialObjects,
      finalObjects: a2Objects.objects,
      history,
      energyRemaining: a2Extract.chronoCore.currentEnergy,
      startedAtMs: 1400,
    });

    // Only Attempt 2 counts (1 action, 25 spent, 0 switches, no seed transfer)
    expect(history.getArchivedSegments()).toHaveLength(1);
    expect(report.completionInfo.totalActions).toBe(1);
    expect(report.completionInfo.energyUsed).toBe(25);
    expect(report.completionInfo.timelineSwitches).toBe(0);
    expect(
      report.reportLines.some((l) => l.includes('1 Chrono action(s), 0 timeline switch(es)')),
    ).toBe(true);
    expect(
      report.reportLines.some((l) => l.includes('GIANT_TREE_ROOT_BRIDGE')),
    ).toBe(false);
  });

  it('produces clean reportLines from template helper with no "undefined", "null", or "[object Object]"', () => {
    const context = createLogicContext();
    const history = new EventHistory(context);
    const generator = new ImpactReportGenerator();
    const initialObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    const report = generator.generateReport({
      level: BROKEN_BRIDGE_LEVEL,
      initialObjects,
      finalObjects: initialObjects,
      history,
      energyRemaining: BROKEN_BRIDGE_LEVEL.startingEnergy,
      startedAtMs: 1000,
    });

    expect(report.reportLines.length).toBeGreaterThanOrEqual(8);
    for (const line of report.reportLines) {
      expect(line).not.toContain('undefined');
      expect(line).not.toContain('null');
      expect(line).not.toContain('[object Object]');
    }
    expect(report.completionInfo.totalActions).toBe(0);
    expect(report.completionInfo.energyUsed).toBe(0);
    expect(
      report.completionInfo.impactEntries.every((entry) =>
        entry.afterState.startsWith('Unchanged'),
      ),
    ).toBe(true);
  });
});
