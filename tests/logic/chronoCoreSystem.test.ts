import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_BUNDLE,
  ChronoCoreSystem,
  ObjectStateEngine,
  TimelineManager,
  createInitialChronoCoreState,
  createInitialObjectsFromLevel,
  createInitialTimelineState,
  createLogicContext,
  createStepClock,
  getRejectionMessage,
} from '../../src/logic';
import type { LogicRejectionCode } from '../../src/logic';
import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_EXTRACT_COST,
  CHRONO_MAX_HELD_CHARGES,
  CHRONO_TRANSFER_COST,
} from '../../src/shared';
import type {
  ChronoActionRequest,
  ChronoCoreState,
  EnergyWellDefinition,
  TimelineEra,
  WorldPosition,
} from '../../src/shared';
import {
  createBrokenBridgeLayout,
  createBrokenBridgeObjects,
  createTestEnergyWells,
} from './fixtures/brokenBridgeFixture';

describe('ChronoCoreSystem (Module 1 + Module 2 updates)', () => {
  it('initializes with 100 max energy, no held charge, 1 max charge slot, and JSON serializability', () => {
    const state = createInitialChronoCoreState();

    expect(state).toEqual({
      currentEnergy: CHRONO_CORE_MAX_ENERGY,
      maxEnergy: CHRONO_CORE_MAX_ENERGY,
      heldCharge: null,
      maxHeldCharges: CHRONO_MAX_HELD_CHARGES,
    });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it('extracts time from an eligible object, deducts 25 energy, stores 1 charge, and emits CHRONO_ACTION', () => {
    const system = new ChronoCoreSystem({ clock: createStepClock(2000, 50) });
    const initial = createInitialChronoCoreState();
    const objects = createBrokenBridgeObjects();

    const output = system.executeChronoAction(initial, 'PAST', objects, {
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });

    expect(output.rejectedReason).toBeUndefined();
    expect(output.result.success).toBe(true);
    expect(output.chronoCore).toEqual({
      currentEnergy: CHRONO_CORE_MAX_ENERGY - CHRONO_EXTRACT_COST,
      maxEnergy: CHRONO_CORE_MAX_ENERGY,
      heldCharge: {
        essence: 'GROWTH_TIME',
        sourceObjectId: 'mature-tree',
        extractedFromEra: 'PAST',
        extractedAtMs: 2000,
      },
      maxHeldCharges: 1,
    });
    expect(output.events).toHaveLength(1);
    expect(output.events[0]).toMatchObject({
      type: 'CHRONO_ACTION',
      action: 'EXTRACT_TIME',
      era: 'PAST',
      targetObjectId: 'mature-tree',
      essence: 'GROWTH_TIME',
      energySpent: CHRONO_EXTRACT_COST,
      remainingEnergy: 75,
    });
    expect(initial.currentEnergy).toBe(100);
    expect(initial.heldCharge).toBeNull();
  });

  it('transfers held time into a compatible object, deducts 25 energy, clears charge slot, and emits CHRONO_ACTION', () => {
    const system = new ChronoCoreSystem();
    const objects = createBrokenBridgeObjects();
    const extracted = system.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );

    const transferred = system.executeChronoAction(
      extracted.chronoCore,
      'PAST',
      objects,
      { action: 'TRANSFER_TIME', targetObjectId: 'seed-plot', era: 'PAST' },
    );

    expect(transferred.rejectedReason).toBeUndefined();
    expect(transferred.result.success).toBe(true);
    expect(transferred.chronoCore.currentEnergy).toBe(
      CHRONO_CORE_MAX_ENERGY - CHRONO_EXTRACT_COST - CHRONO_TRANSFER_COST,
    );
    expect(transferred.chronoCore.heldCharge).toBeNull();
    expect(transferred.events).toHaveLength(1);
    expect(transferred.events[0]).toMatchObject({
      type: 'CHRONO_ACTION',
      action: 'TRANSFER_TIME',
      era: 'PAST',
      targetObjectId: 'seed-plot',
      essence: 'GROWTH_TIME',
      energySpent: CHRONO_TRANSFER_COST,
      remainingEnergy: 50,
    });
  });

  it('leaves 50 energy after extract + transfer and keeps level solvable after a failed transfer on a wrong target', () => {
    const context = createLogicContext();
    const chronoSystem = new ChronoCoreSystem(context);
    const objectEngine = new ObjectStateEngine(context);
    const objects = createBrokenBridgeObjects();

    const extracted = chronoSystem.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    expect(extracted.chronoCore.currentEnergy).toBe(75);

    const afterExtractObjects = objectEngine.applyChronoAction(
      objects,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );

    // Wasted/invalid transfer attempt on incompatible target must not deduct energy or lose charge
    const failedTransfer = chronoSystem.executeChronoAction(
      extracted.chronoCore,
      'PAST',
      afterExtractObjects.objects,
      { action: 'TRANSFER_TIME', targetObjectId: 'metal-gear', era: 'PAST' },
    );
    expect(failedTransfer.rejectedReason).toBe('INCOMPATIBLE_ESSENCE');
    expect(failedTransfer.chronoCore.currentEnergy).toBe(75);
    expect(failedTransfer.chronoCore.heldCharge?.essence).toBe('GROWTH_TIME');

    // Player can still complete the real transfer into seed-plot with 50 energy left
    const validTransfer = chronoSystem.executeChronoAction(
      failedTransfer.chronoCore,
      'PAST',
      afterExtractObjects.objects,
      { action: 'TRANSFER_TIME', targetObjectId: 'seed-plot', era: 'PAST' },
    );
    expect(validTransfer.rejectedReason).toBeUndefined();
    expect(validTransfer.chronoCore.currentEnergy).toBe(50);

    const afterTransferObjects = objectEngine.applyChronoAction(
      afterExtractObjects.objects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );
    expect(
      afterTransferObjects.objects['seed-plot']?.statesByEra.FUTURE.isWalkable,
    ).toBe(true);
  });

  it('rejects transfer before extract with NO_HELD_CHARGE and deducts zero energy', () => {
    const system = new ChronoCoreSystem();
    const initial = createInitialChronoCoreState();
    const objects = createBrokenBridgeObjects();

    const output = system.executeChronoAction(initial, 'PAST', objects, {
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });

    expect(output.rejectedReason).toBe('NO_HELD_CHARGE');
    expect(output.result).toEqual({
      success: false,
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
      reason: 'NO_HELD_CHARGE',
      message: getRejectionMessage('NO_HELD_CHARGE'),
    });
    expect(output.chronoCore).toEqual(initial);
    expect(output.events).toEqual([]);
  });

  it('rejects extraction when energy is insufficient without deducting energy', () => {
    const system = new ChronoCoreSystem();
    const lowEnergy = createInitialChronoCoreState(20);
    const objects = createBrokenBridgeObjects();

    const output = system.executeChronoAction(lowEnergy, 'PAST', objects, {
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });

    expect(output.rejectedReason).toBe('INSUFFICIENT_ENERGY');
    expect(output.result).toMatchObject({
      success: false,
      reason: 'INSUFFICIENT_ENERGY',
    });
    expect(output.chronoCore).toEqual(lowEnergy);
    expect(output.events).toEqual([]);
  });

  it('rejects extraction when max held charge (1) is already occupied without deducting energy', () => {
    const system = new ChronoCoreSystem();
    const objects = createBrokenBridgeObjects();
    const afterFirst = system.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );

    const secondExtract = system.executeChronoAction(
      afterFirst.chronoCore,
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );

    expect(secondExtract.rejectedReason).toBe('CHARGE_SLOT_FULL');
    expect(secondExtract.chronoCore).toEqual(afterFirst.chronoCore);
    expect(secondExtract.chronoCore.currentEnergy).toBe(75);
    expect(secondExtract.events).toEqual([]);
  });

  it('rejects transfer when held charge essence type is incompatible without consuming charge or energy', () => {
    const system = new ChronoCoreSystem();
    const objects = createBrokenBridgeObjects();
    const extracted = system.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );

    const wrongEssence = system.executeChronoAction(
      extracted.chronoCore,
      'PAST',
      objects,
      { action: 'TRANSFER_TIME', targetObjectId: 'metal-gear', era: 'PAST' },
    );

    expect(wrongEssence.rejectedReason).toBe('INCOMPATIBLE_ESSENCE');
    expect(wrongEssence.chronoCore).toEqual(extracted.chronoCore);
    expect(wrongEssence.chronoCore.currentEnergy).toBe(75);
    expect(wrongEssence.chronoCore.heldCharge?.essence).toBe('GROWTH_TIME');
    expect(wrongEssence.events).toEqual([]);
  });

  it('collects a +50 Energy Well clamped to maxEnergy and respects enforceInteractionRange option', () => {
    const positionNear: WorldPosition = { x: -2, y: 0, z: 2 };
    const positionFar: WorldPosition = { x: 20, y: 0, z: 20 };

    const rangedSystem = new ChronoCoreSystem({ enforceInteractionRange: true });
    const wells = createTestEnergyWells();
    const lowState = createInitialChronoCoreState(75);

    const outOfRange = rangedSystem.collectEnergyWell(
      lowState,
      wells,
      'well-present',
      'PRESENT',
      positionFar,
    );
    expect(outOfRange.rejectedReason).toBe('ENERGY_WELL_OUT_OF_RANGE');
    expect(outOfRange.data).toEqual({
      code: 'ENERGY_WELL_OUT_OF_RANGE',
      message: getRejectionMessage('ENERGY_WELL_OUT_OF_RANGE'),
    });
    expect(outOfRange.chronoCore).toEqual(lowState);
    expect(outOfRange.events).toEqual([]);

    const collected = rangedSystem.collectEnergyWell(
      lowState,
      wells,
      'well-present',
      'PRESENT',
      positionNear,
    );
    expect(collected.rejectedReason).toBeUndefined();
    expect(collected.chronoCore.currentEnergy).toBe(100);
    expect(collected.energyWells[0]?.consumed).toBe(true);
    expect(collected.events).toHaveLength(1);
    expect(collected.events[0]).toMatchObject({
      type: 'ENERGY_WELL_COLLECTED',
      energyWellId: 'well-present',
      rechargeAmount: 50,
      remainingEnergy: 100,
    });

    const noRangeSystem = new ChronoCoreSystem({
      enforceInteractionRange: false,
    });
    const collectedFromAfar = noRangeSystem.collectEnergyWell(
      createInitialChronoCoreState(25),
      createTestEnergyWells(),
      'well-present',
      'PRESENT',
      positionFar,
    );
    expect(collectedFromAfar.rejectedReason).toBeUndefined();
    expect(collectedFromAfar.chronoCore.currentEnergy).toBe(75);
  });

  it('allows collectEnergyWell when player distance is exactly equal to interactionRadius and rejects just beyond it', () => {
    const rangedSystem = new ChronoCoreSystem({ enforceInteractionRange: true });
    // well-present is at { x: -2, y: 0, z: 2 } with DEFAULT_INTERACTION_RADIUS = 3
    const exactBoundaryPos: WorldPosition = { x: 1, y: 0, z: 2 };
    const justOutsidePos: WorldPosition = { x: 1.01, y: 0, z: 2 };

    const rejected = rangedSystem.collectEnergyWell(
      createInitialChronoCoreState(50),
      createTestEnergyWells(),
      'well-present',
      'PRESENT',
      justOutsidePos,
    );
    expect(rejected.rejectedReason).toBe('ENERGY_WELL_OUT_OF_RANGE');

    const accepted = rangedSystem.collectEnergyWell(
      createInitialChronoCoreState(50),
      createTestEnergyWells(),
      'well-present',
      'PRESENT',
      exactBoundaryPos,
    );
    expect(accepted.rejectedReason).toBeUndefined();
    expect(accepted.chronoCore.currentEnergy).toBe(100);
  });

  it('keeps step clock state isolated per ChronoCoreSystem instance and monotonic when sharing LogicContext', () => {
    const systemA = new ChronoCoreSystem({ clock: createStepClock(1000, 100) });
    const systemB = new ChronoCoreSystem({ clock: createStepClock(1000, 100) });
    const objects = createBrokenBridgeObjects();

    const outA1 = systemA.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const outB1 = systemB.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    expect(outA1.events[0]?.metadata.sequence).toBe(1);
    expect(outB1.events[0]?.metadata.sequence).toBe(1);

    // Shared LogicContext yields strictly monotonic sequences & timestamps across modules
    const shared = createLogicContext({ clock: createStepClock(3000, 10) });
    const sharedChrono = new ChronoCoreSystem(shared);
    const sharedObjects = new ObjectStateEngine(shared);
    const sharedTimeline = new TimelineManager(shared);

    const levelObjects = createInitialObjectsFromLevel(
      BROKEN_BRIDGE_BUNDLE.level,
    );
    const e1 = sharedChrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      levelObjects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const e2 = sharedObjects.applyChronoAction(
      levelObjects,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    const e3 = sharedTimeline.switchTimeline(
      createInitialTimelineState('PAST'),
      'PRESENT',
      { x: -4, y: 0, z: 0 },
      createBrokenBridgeLayout(),
      e2.objects,
    );

    const allEvents = [...e1.events, ...e2.events, ...e3.events];
    const sequences = allEvents.map((ev) => ev.metadata.sequence);
    const ids = allEvents.map((ev) => ev.metadata.id);
    expect(sequences).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(ids).size).toBe(allEvents.length);
  });

  describe('parameterised failure invariants', () => {
    const baseState: ChronoCoreState = createInitialChronoCoreState(100);
    const heldGrowthState: ChronoCoreState = {
      currentEnergy: 75,
      maxEnergy: 100,
      heldCharge: {
        essence: 'GROWTH_TIME',
        sourceObjectId: 'mature-tree',
        extractedFromEra: 'PAST',
        extractedAtMs: 1000,
      },
      maxHeldCharges: 1,
    };

    interface ChronoFailureCase {
      label: string;
      state: ChronoCoreState;
      era: TimelineEra;
      request: ChronoActionRequest;
      expectedCode: LogicRejectionCode;
    }

    const chronoFailureCases: readonly ChronoFailureCase[] = [
      {
        label: 'WRONG_TIMELINE on extract',
        state: baseState,
        era: 'PRESENT',
        request: {
          action: 'EXTRACT_TIME',
          targetObjectId: 'mature-tree',
          era: 'PAST',
        },
        expectedCode: 'WRONG_TIMELINE',
      },
      {
        label: 'WRONG_TIMELINE on transfer',
        state: heldGrowthState,
        era: 'PRESENT',
        request: {
          action: 'TRANSFER_TIME',
          targetObjectId: 'seed-plot',
          era: 'PAST',
        },
        expectedCode: 'WRONG_TIMELINE',
      },
      {
        label: 'OBJECT_NOT_FOUND on extract',
        state: baseState,
        era: 'PAST',
        request: {
          action: 'EXTRACT_TIME',
          targetObjectId: 'missing-object',
          era: 'PAST',
        },
        expectedCode: 'OBJECT_NOT_FOUND',
      },
      {
        label: 'OBJECT_NOT_ELIGIBLE on extract from seed',
        state: baseState,
        era: 'PAST',
        request: {
          action: 'EXTRACT_TIME',
          targetObjectId: 'seed-plot',
          era: 'PAST',
        },
        expectedCode: 'OBJECT_NOT_ELIGIBLE',
      },
      {
        label: 'CHARGE_SLOT_FULL on second extract',
        state: heldGrowthState,
        era: 'PAST',
        request: {
          action: 'EXTRACT_TIME',
          targetObjectId: 'mature-tree',
          era: 'PAST',
        },
        expectedCode: 'CHARGE_SLOT_FULL',
      },
      {
        label: 'INSUFFICIENT_ENERGY on extract',
        state: createInitialChronoCoreState(10),
        era: 'PAST',
        request: {
          action: 'EXTRACT_TIME',
          targetObjectId: 'mature-tree',
          era: 'PAST',
        },
        expectedCode: 'INSUFFICIENT_ENERGY',
      },
      {
        label: 'OBJECT_NOT_ELIGIBLE on transfer to tree',
        state: heldGrowthState,
        era: 'PAST',
        request: {
          action: 'TRANSFER_TIME',
          targetObjectId: 'mature-tree',
          era: 'PAST',
        },
        expectedCode: 'OBJECT_NOT_ELIGIBLE',
      },
      {
        label: 'NO_HELD_CHARGE on transfer with empty slot',
        state: baseState,
        era: 'PAST',
        request: {
          action: 'TRANSFER_TIME',
          targetObjectId: 'seed-plot',
          era: 'PAST',
        },
        expectedCode: 'NO_HELD_CHARGE',
      },
      {
        label: 'INCOMPATIBLE_ESSENCE on transfer GROWTH_TIME to metal-gear',
        state: heldGrowthState,
        era: 'PAST',
        request: {
          action: 'TRANSFER_TIME',
          targetObjectId: 'metal-gear',
          era: 'PAST',
        },
        expectedCode: 'INCOMPATIBLE_ESSENCE',
      },
      {
        label: 'INSUFFICIENT_ENERGY on transfer',
        state: {
          ...heldGrowthState,
          currentEnergy: 20,
        },
        era: 'PAST',
        request: {
          action: 'TRANSFER_TIME',
          targetObjectId: 'seed-plot',
          era: 'PAST',
        },
        expectedCode: 'INSUFFICIENT_ENERGY',
      },
    ];

    it.each(chronoFailureCases)(
      '$label leaves state deep-equal and emits no events',
      ({ state, era, request, expectedCode }) => {
        const system = new ChronoCoreSystem();
        const objects = createBrokenBridgeObjects();
        const snapshotBefore = JSON.parse(
          JSON.stringify(state),
        ) as ChronoCoreState;

        const output = system.executeChronoAction(
          state,
          era,
          objects,
          request,
        );

        expect(output.rejectedReason).toBe(expectedCode);
        expect(output.result.success).toBe(false);
        expect(output.result.message).toBe(getRejectionMessage(expectedCode));
        expect(output.chronoCore).toEqual(snapshotBefore);
        expect(output.events).toEqual([]);
      },
    );

    interface WellFailureCase {
      label: string;
      wellId: string;
      era: TimelineEra;
      position: WorldPosition;
      wells: EnergyWellDefinition[];
      expectedCode: LogicRejectionCode;
    }

    const wellFailureCases: readonly WellFailureCase[] = [
      {
        label: 'ENERGY_WELL_NOT_FOUND',
        wellId: 'missing-well',
        era: 'PRESENT',
        position: { x: -2, y: 0, z: 2 },
        wells: createTestEnergyWells(),
        expectedCode: 'ENERGY_WELL_NOT_FOUND',
      },
      {
        label: 'ENERGY_WELL_ALREADY_CONSUMED',
        wellId: 'well-present',
        era: 'PRESENT',
        position: { x: -2, y: 0, z: 2 },
        wells: createTestEnergyWells().map((w) =>
          w.id === 'well-present' ? { ...w, consumed: true } : w,
        ),
        expectedCode: 'ENERGY_WELL_ALREADY_CONSUMED',
      },
      {
        label: 'ENERGY_WELL_WRONG_ERA',
        wellId: 'well-present',
        era: 'PAST',
        position: { x: -2, y: 0, z: 2 },
        wells: createTestEnergyWells(),
        expectedCode: 'ENERGY_WELL_WRONG_ERA',
      },
      {
        label: 'ENERGY_WELL_LOCKED',
        wellId: 'well-locked',
        era: 'PRESENT',
        position: { x: -2, y: 0, z: 2 },
        wells: createTestEnergyWells(),
        expectedCode: 'ENERGY_WELL_LOCKED',
      },
      {
        label: 'ENERGY_WELL_OUT_OF_RANGE',
        wellId: 'well-present',
        era: 'PRESENT',
        position: { x: 50, y: 0, z: 50 },
        wells: createTestEnergyWells(),
        expectedCode: 'ENERGY_WELL_OUT_OF_RANGE',
      },
    ];

    it.each(wellFailureCases)(
      '$label leaves chronoCore/wells deep-equal and emits no events',
      ({ wellId, era, position, wells, expectedCode }) => {
        const system = new ChronoCoreSystem({ enforceInteractionRange: true });
        const inputState = createInitialChronoCoreState(50);
        const stateBefore = JSON.parse(
          JSON.stringify(inputState),
        ) as ChronoCoreState;

        const output = system.collectEnergyWell(
          inputState,
          wells,
          wellId,
          era,
          position,
        );

        expect(output.rejectedReason).toBe(expectedCode);
        expect(output.data).toEqual({
          code: expectedCode,
          message: getRejectionMessage(expectedCode),
        });
        expect(output.chronoCore).toEqual(stateBefore);
        expect(output.energyWells).toEqual(wells);
        expect(output.events).toEqual([]);
      },
    );
  });
});
