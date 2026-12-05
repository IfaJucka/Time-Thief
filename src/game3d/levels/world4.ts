import type { LevelVisualDef } from './types';
import { placeObject } from './types';

const bounds = { minX: -22, maxX: 22, minZ: -18, maxZ: 18 };

export const level16: LevelVisualDef = {
  id: 'broken-future',
  levelNumber: 16,
  worldId: 'world-4',
  title: 'The Broken Future',
  status: 'CANONICAL',
  spawn: { x: -13, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('relay-battery-1920', 'MECHANISM', -10, -3),
    placeObject('skybridge-connector', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('platform-switch-a', 'MECHANISM', -4, 3),
    placeObject('platform-switch-b', 'MECHANISM', 6, -2),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 11, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'skyway-gap',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -18, maxZ: 18 },
      stateObjectId: 'skybridge-connector',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level17: LevelVisualDef = {
  id: 'gravity-lost',
  levelNumber: 17,
  worldId: 'world-4',
  title: 'Gravity Lost',
  status: 'CANONICAL',
  spawn: { x: -13, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('stabilizer-east', 'MECHANISM', -9, -3),
    placeObject('stabilizer-center', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('stabilizer-west', 'MECHANISM', 6, 3),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 11, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'gravity-bay-gap',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -18, maxZ: 18 },
      stateObjectId: 'stabilizer-center',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level18: LevelVisualDef = {
  id: 'machine-awakens',
  levelNumber: 18,
  worldId: 'world-4',
  title: 'The Machine Awakens',
  status: 'CANONICAL',
  spawn: { x: -13, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('coolant-manifold', 'MECHANISM', -10, -3),
    placeObject('past-shield-pylon', 'MECHANISM', -5, -4),
    placeObject('harmonic-dampener', 'MECHANISM', -4, 3),
    placeObject('present-shield-pylon', 'MECHANISM', 2, -4),
    placeObject('future-shield-pylon', 'MECHANISM', 3, 4),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -1, 4),
    placeObject('machine-control-panel', 'MECHANISM', 8, 0),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 12, 0, { kind: 'circle', radius: 0.9 }),
  ],
};

export const level19: LevelVisualDef = {
  id: 'paradox-chamber',
  levelNumber: 19,
  worldId: 'world-4',
  title: 'The Paradox Chamber',
  status: 'CANONICAL',
  spawn: { x: -13, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('chamber-capacitor', 'MECHANISM', -10, -3),
    placeObject('past-power-cell', 'MECHANISM', -6, 3),
    placeObject('present-gear-rack', 'MECHANISM', -4, -2),
    placeObject('future-bridge-emitter', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -3, -5),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'paradox-door-gap',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -18, maxZ: 18 },
      stateObjectId: 'future-bridge-emitter',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level20: LevelVisualDef = {
  id: 'end-of-tomorrow',
  levelNumber: 20,
  worldId: 'world-4',
  title: 'The End of Tomorrow',
  status: 'CANONICAL',
  spawn: { x: -13, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('origin-turbine', 'MECHANISM', -10, -4),
    placeObject('containment-anchor', 'MECHANISM', -5, -2),
    placeObject('flux-coupler', 'MECHANISM', -9, 4),
    placeObject('stabilizer-array', 'MECHANISM', 2, -2),
    placeObject('collapse-override-console', 'MECHANISM', 7, 2),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -2, 4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 11, 0, { kind: 'circle', radius: 0.9 }),
  ],
};
