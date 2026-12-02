import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_BUNDLE,
  BROKEN_BRIDGE_LEVEL,
  ObjectStateEngine,
  createInitialObjectsFromLevel,
  createLogicContext,
  createStepClock,
  hasWalkableRiverCrossing,
} from '../../src/logic';
import type { ChronoActionEvent, GameEvent } from '../../src/shared';

describe('ObjectStateEngine (Module 2)', () => {
  it('keeps seed dormant in all eras and leaves no walkable crossing in 2126 when no transfer occurs', () => {
    const engine = new ObjectStateEngine(createLogicContext());
    const objects = engine.recomputeObjectsFromEvents(BROKEN_BRIDGE_BUNDLE, []);

    const seed = objects['seed-plot'];
    expect(seed?.statesByEra.PAST.stateKey).toBe('DORMANT_SEED');
    expect(seed?.statesByEra.PRESENT.stateKey).toBe('DORMANT_SEED');
    expect(seed?.statesByEra.FUTURE.stateKey).toBe('DORMANT_SEED');
    expect(seed?.statesByEra.PAST.isWalkable).toBe(false);
    expect(seed?.statesByEra.PRESENT.isWalkable).toBe(false);
    expect(seed?.statesByEra.FUTURE.isWalkable).toBe(false);
    expect(hasWalkableRiverCrossing(objects, 'FUTURE')).toBe(false);
  });

  it('leaves the bridge unusable in 2026 and 2126 under baseline (no actions)', () => {
    const engine = new ObjectStateEngine(createLogicContext());
    const objects = engine.recomputeObjectsFromEvents(BROKEN_BRIDGE_BUNDLE, []);

    const bridge = objects['river-bridge'];
    expect(bridge?.statesByEra.PAST.stateKey).toBe('BROKEN_WOODEN');
    expect(bridge?.statesByEra.PRESENT.stateKey).toBe('PARTIALLY_DAMAGED');
    expect(bridge?.statesByEra.FUTURE.stateKey).toBe('RUINED_CROSSING');
    expect(bridge?.statesByEra.PRESENT.isWalkable).toBe(false);
    expect(bridge?.statesByEra.FUTURE.isWalkable).toBe(false);
    expect(hasWalkableRiverCrossing(objects, 'PRESENT')).toBe(false);
    expect(hasWalkableRiverCrossing(objects, 'FUTURE')).toBe(false);
  });

  it('extract-only from mature tree changes later eras via CausalRules while bridge remains unusable in 2026/2126', () => {
    const context = createLogicContext({ clock: createStepClock(1000, 100) });
    const engine = new ObjectStateEngine(context);
    const baseline = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    const afterExtract = engine.applyChronoAction(
      baseline,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );

    expect(
      afterExtract.objects['mature-tree']?.statesByEra.PAST.stateKey,
    ).toBe('DEPLETED_TREE');
    expect(
      afterExtract.objects['mature-tree']?.statesByEra.PRESENT.stateKey,
    ).toBe('DEPLETED_TREE');
    expect(
      afterExtract.objects['mature-tree']?.statesByEra.FUTURE.stateKey,
    ).toBe('DEPLETED_TREE');

    // Direct action + 2 causal rule propagations
    expect(afterExtract.events.map((e) => e.era)).toEqual([
      'PAST',
      'PRESENT',
      'FUTURE',
    ]);
    expect(afterExtract.events[0]?.causedByAction).toBe(true);
    expect(afterExtract.events[1]?.causedByAction).toBe(false);
    expect(afterExtract.events[2]?.causedByAction).toBe(false);

    // Without transfer, seed stays dormant and no crossing exists in 2026/2126
    expect(afterExtract.objects['seed-plot']?.statesByEra.FUTURE.stateKey).toBe(
      'DORMANT_SEED',
    );
    expect(hasWalkableRiverCrossing(afterExtract.objects, 'PRESENT')).toBe(
      false,
    );
    expect(hasWalkableRiverCrossing(afterExtract.objects, 'FUTURE')).toBe(
      false,
    );
  });

  it('transfer to seed computes young tree in 2026 and walkable giant root bridge in 2126 from CausalRules', () => {
    const context = createLogicContext();
    const engine = new ObjectStateEngine(context);
    const baseline = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    const afterExtract = engine.applyChronoAction(
      baseline,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    const afterTransfer = engine.applyChronoAction(
      afterExtract.objects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );

    const seed = afterTransfer.objects['seed-plot'];
    expect(seed?.statesByEra.PAST.stateKey).toBe('INFUSED_SPROUT');
    expect(seed?.statesByEra.PAST.isWalkable).toBe(false);

    expect(seed?.statesByEra.PRESENT.stateKey).toBe('YOUNG_TREE');
    expect(seed?.statesByEra.PRESENT.treeGrowthState).toBe('YOUNG_TREE');
    expect(seed?.statesByEra.PRESENT.isWalkable).toBe(false);

    expect(seed?.statesByEra.FUTURE.stateKey).toBe('GIANT_TREE_ROOT_BRIDGE');
    expect(seed?.statesByEra.FUTURE.treeGrowthState).toBe(
      'GIANT_TREE_ROOT_BRIDGE',
    );
    expect(seed?.statesByEra.FUTURE.bridgeState).toBe('TRAVERSABLE_ROOTS');
    expect(seed?.statesByEra.FUTURE.isWalkable).toBe(true);
    expect(hasWalkableRiverCrossing(afterTransfer.objects, 'FUTURE')).toBe(
      true,
    );

    // Verify later-era growth comes strictly from CausalRules (not hardcoded):
    const bundleWithoutCausalRules = {
      ...BROKEN_BRIDGE_BUNDLE,
      level: {
        ...BROKEN_BRIDGE_LEVEL,
        causalRules: [],
      },
    };
    const withoutRules = engine.applyChronoAction(
      createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL),
      bundleWithoutCausalRules,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );
    expect(withoutRules.objects['seed-plot']?.statesByEra.PAST.stateKey).toBe(
      'INFUSED_SPROUT',
    );
    expect(
      withoutRules.objects['seed-plot']?.statesByEra.PRESENT.stateKey,
    ).toBe('DORMANT_SEED');
    expect(withoutRules.objects['seed-plot']?.statesByEra.FUTURE.stateKey).toBe(
      'DORMANT_SEED',
    );
    expect(hasWalkableRiverCrossing(withoutRules.objects, 'FUTURE')).toBe(
      false,
    );
  });

  it('recomputes identical object states deterministically from recorded CHRONO_ACTION events', () => {
    const engine = new ObjectStateEngine(createLogicContext());
    const recordedEvents: readonly GameEvent[] = [
      {
        type: 'CHRONO_ACTION',
        metadata: { id: 'chrono-1', sequence: 1, timestampMs: 1000 },
        action: 'EXTRACT_TIME',
        era: 'PAST',
        targetObjectId: 'mature-tree',
        essence: 'GROWTH_TIME',
        energySpent: 25,
        remainingEnergy: 75,
        summary: 'Extracted from mature-tree.',
      } satisfies ChronoActionEvent,
      {
        type: 'CHRONO_ACTION',
        metadata: { id: 'chrono-2', sequence: 2, timestampMs: 1100 },
        action: 'TRANSFER_TIME',
        era: 'PAST',
        targetObjectId: 'seed-plot',
        essence: 'GROWTH_TIME',
        energySpent: 25,
        remainingEnergy: 50,
        summary: 'Transferred to seed-plot.',
      } satisfies ChronoActionEvent,
    ];

    const recomputed = engine.recomputeObjectsFromEvents(
      BROKEN_BRIDGE_BUNDLE,
      recordedEvents,
    );

    expect(recomputed['mature-tree']?.statesByEra.FUTURE.stateKey).toBe(
      'DEPLETED_TREE',
    );
    expect(recomputed['seed-plot']?.statesByEra.PRESENT.stateKey).toBe(
      'YOUNG_TREE',
    );
    expect(recomputed['seed-plot']?.statesByEra.FUTURE.stateKey).toBe(
      'GIANT_TREE_ROOT_BRIDGE',
    );
    expect(hasWalkableRiverCrossing(recomputed, 'FUTURE')).toBe(true);
    expect(JSON.parse(JSON.stringify(recomputed))).toEqual(recomputed);
  });

  it('createInitialObjectsFromLevel returns mutable deep clones without mutating frozen BROKEN_BRIDGE_LEVEL', () => {
    const snapshotBefore = JSON.stringify(BROKEN_BRIDGE_LEVEL);
    const cloned = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    expect(Object.isFrozen(cloned)).toBe(false);
    const seed = cloned['seed-plot'];
    expect(seed).toBeDefined();
    if (seed) {
      expect(Object.isFrozen(seed)).toBe(false);
      expect(Object.isFrozen(seed.statesByEra.FUTURE)).toBe(false);
      seed.statesByEra.FUTURE.stateKey = 'CUSTOM_TEST_MUTATION';
    }

    expect(BROKEN_BRIDGE_LEVEL.objects[1]?.statesByEra.FUTURE.stateKey).toBe(
      'DORMANT_SEED',
    );
    expect(JSON.stringify(BROKEN_BRIDGE_LEVEL)).toBe(snapshotBefore);
  });
});
