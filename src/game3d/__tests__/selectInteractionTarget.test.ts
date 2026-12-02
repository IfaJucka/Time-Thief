import { describe, expect, it } from 'vitest';
import type { EnergyWellDefinition, WorldObject } from '../../shared';
import { selectInteractionTarget } from '../systems/interactionTarget';

function makeTree(id: string, x: number, z: number, visible = true, radius = 3): WorldObject {
  return {
    id,
    name: id,
    type: 'TREE',
    position: { x, y: 0, z },
    interactionRadius: radius,
    statesByEra: {
      PAST: {
        era: 'PAST',
        stateKey: 'MATURE_TREE',
        description: '',
        isVisible: visible,
        isSolid: true,
        isWalkable: false,
        canExtractTime: true,
        canReceiveTime: false,
        extractableEssence: 'GROWTH_TIME',
        acceptedEssence: null,
      },
      PRESENT: {
        era: 'PRESENT',
        stateKey: 'MATURE_TREE',
        description: '',
        isVisible: visible,
        isSolid: true,
        isWalkable: false,
        canExtractTime: false,
        canReceiveTime: false,
        extractableEssence: null,
        acceptedEssence: null,
      },
      FUTURE: {
        era: 'FUTURE',
        stateKey: 'DEPLETED_TREE',
        description: '',
        isVisible: visible,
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

describe('selectInteractionTarget', () => {
  it('selects the nearest visible object within its interactionRadius', () => {
    const objects = {
      farTree: makeTree('farTree', 2.5, 0, true, 3),
      nearTree: makeTree('nearTree', 1.2, 0, true, 3),
    };
    const target = selectInteractionTarget({ x: 0, y: 0, z: 0 }, objects, [], 'PAST');
    expect(target?.kind).toBe('OBJECT');
    expect(target?.id).toBe('nearTree');
  });

  it('excludes objects outside radius and invisible objects in the active era', () => {
    const objects = {
      invisibleNear: makeTree('invisibleNear', 0.5, 0, false, 3),
      outOfRange: makeTree('outOfRange', 4.0, 0, true, 3),
    };
    const target = selectInteractionTarget({ x: 0, y: 0, z: 0 }, objects, [], 'PAST');
    expect(target).toBeNull();
  });

  it('selects nearest active-era unconsumed EnergyWell when closer than objects', () => {
    const objects = {
      tree: makeTree('tree', 2.2, 0, true, 3),
    };
    const wells: EnergyWellDefinition[] = [
      {
        id: 'consumed-well',
        era: 'PRESENT',
        position: { x: 0.4, y: 0, z: 0 },
        rechargeAmount: 50,
        consumed: true,
      },
      {
        id: 'wrong-era-well',
        era: 'PAST',
        position: { x: 0.5, y: 0, z: 0 },
        rechargeAmount: 50,
        consumed: false,
      },
      {
        id: 'active-well',
        era: 'PRESENT',
        position: { x: 1.1, y: 0, z: 0 },
        rechargeAmount: 50,
        consumed: false,
      },
    ];

    const target = selectInteractionTarget({ x: 0, y: 0, z: 0 }, objects, wells, 'PRESENT');
    expect(target?.kind).toBe('ENERGY_WELL');
    expect(target?.id).toBe('active-well');
  });
});
