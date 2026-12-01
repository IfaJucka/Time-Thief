/**
 * Test fixture derived directly from BROKEN_BRIDGE_LEVEL (single source of truth).
 * Adds only test-only extras (such as a MECHANICAL_TIME target for essence mismatch tests
 * and test EnergyWellDefinitions) without duplicating Level 1 objects or layout.
 */

import {
  BROKEN_BRIDGE_LEVEL,
  createInitialObjectsFromLevel,
} from '../../../src/logic';
import {
  CHRONO_ENERGY_WELL_RECHARGE,
  DEFAULT_INTERACTION_RADIUS,
} from '../../../src/shared';
import type {
  EnergyWellDefinition,
  WorldLayout,
  WorldObject,
  WorldObjectId,
} from '../../../src/shared';

export function createBrokenBridgeLayout(): WorldLayout {
  return {
    ...BROKEN_BRIDGE_LEVEL.layout,
    playerSpawn: { ...BROKEN_BRIDGE_LEVEL.layout.playerSpawn },
    safeWestBankAnchor: { ...BROKEN_BRIDGE_LEVEL.layout.safeWestBankAnchor },
    safeEastBankAnchor: { ...BROKEN_BRIDGE_LEVEL.layout.safeEastBankAnchor },
    landmarks: BROKEN_BRIDGE_LEVEL.layout.landmarks.map((landmark) => ({
      ...landmark,
      position: { ...landmark.position },
    })),
  };
}

export interface BrokenBridgeFixtureOptions {
  futureRootsWalkable?: boolean;
  presentCrossingWalkable?: boolean;
  includeMechanicalTestTarget?: boolean;
}

export function createBrokenBridgeObjects(
  options: BrokenBridgeFixtureOptions = {},
): Record<WorldObjectId, WorldObject> {
  const objects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

  const seedPlot = objects['seed-plot'];
  if (seedPlot && options.futureRootsWalkable) {
    seedPlot.statesByEra = {
      ...seedPlot.statesByEra,
      FUTURE: {
        ...seedPlot.statesByEra.FUTURE,
        stateKey: 'GIANT_TREE_ROOT_BRIDGE',
        isSolid: true,
        isWalkable: true,
        treeGrowthState: 'GIANT_TREE_ROOT_BRIDGE',
        bridgeState: 'TRAVERSABLE_ROOTS',
      },
    };
  }

  const riverBridge = objects['river-bridge'];
  if (riverBridge && options.presentCrossingWalkable) {
    riverBridge.statesByEra = {
      ...riverBridge.statesByEra,
      PRESENT: {
        ...riverBridge.statesByEra.PRESENT,
        isSolid: true,
        isWalkable: true,
      },
    };
  }

  if (options.includeMechanicalTestTarget ?? true) {
    objects['metal-gear'] = {
      id: 'metal-gear',
      name: 'Metal Gear (Test Only)',
      type: 'MECHANISM',
      position: { x: -4, y: 0, z: 3 },
      interactionRadius: DEFAULT_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'RUSTED_GEAR',
          description: 'Requires MECHANICAL_TIME.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: true,
          extractableEssence: null,
          acceptedEssence: 'MECHANICAL_TIME',
        },
        PRESENT: {
          era: 'PRESENT',
          stateKey: 'RUSTED_GEAR',
          description: 'Requires MECHANICAL_TIME.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'RUSTED_GEAR',
          description: 'Requires MECHANICAL_TIME.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
        },
      },
    };
  }

  return objects;
}

export function createTestEnergyWells(): EnergyWellDefinition[] {
  return [
    {
      id: 'well-present',
      era: 'PRESENT',
      position: { x: -2, y: 0, z: 2 },
      rechargeAmount: CHRONO_ENERGY_WELL_RECHARGE,
      consumed: false,
    },
    {
      id: 'well-locked',
      era: 'PRESENT',
      position: { x: -2, y: 0, z: 2 },
      rechargeAmount: CHRONO_ENERGY_WELL_RECHARGE,
      consumed: false,
      unlockRequirementObjectiveId: 'obj-power-core',
    },
  ];
}
