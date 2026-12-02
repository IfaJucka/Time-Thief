import type { LevelVisualDef } from './types';
import { arrangeObjects } from './types';

const bounds = { minX: -22, maxX: 22, minZ: -18, maxZ: 18 };

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level16: LevelVisualDef = {
  id: 'broken-future',
  levelNumber: 16,
  worldId: 'world-4',
  title: 'The Broken Future',
  status: 'PROPOSED',
  spawn: { x: -19, y: 0, z: 7 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['relay-battery-1920', 'MECHANISM'],
    ['skybridge-connector', 'PLATFORM'],
    ['platform-switch-a', 'MECHANISM'],
    ['platform-switch-b', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'skyway-gap',
      kind: 'gap',
      bounds: { minX: -2, maxX: 2, minZ: -8, maxZ: 8 },
      stateObjectId: 'skybridge-connector',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level17: LevelVisualDef = {
  id: 'gravity-lost',
  levelNumber: 17,
  worldId: 'world-4',
  title: 'Gravity Lost',
  status: 'PROPOSED',
  spawn: { x: -19, y: 0, z: 7 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['stabilizer-east', 'MECHANISM'],
    ['stabilizer-center', 'MECHANISM'],
    ['stabilizer-west', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'gravity-bay-gap',
      kind: 'gap',
      bounds: { minX: -2, maxX: 2, minZ: -8, maxZ: 8 },
      stateObjectId: 'stabilizer-center',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level18: LevelVisualDef = {
  id: 'machine-awakens',
  levelNumber: 18,
  worldId: 'world-4',
  title: 'The Machine Awakens',
  status: 'PROPOSED',
  spawn: { x: -19, y: 0, z: 7 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['past-shield-pylon', 'MECHANISM'],
    ['present-shield-pylon', 'MECHANISM'],
    ['future-shield-pylon', 'MECHANISM'],
    ['coolant-manifold', 'MECHANISM'],
    ['harmonic-dampener', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['machine-control-panel', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level19: LevelVisualDef = {
  id: 'paradox-chamber',
  levelNumber: 19,
  worldId: 'world-4',
  title: 'The Paradox Chamber',
  status: 'PROPOSED',
  spawn: { x: -19, y: 0, z: 7 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['chamber-capacitor', 'MECHANISM'],
    ['past-power-cell', 'MECHANISM'],
    ['present-gear-rack', 'MECHANISM'],
    ['future-bridge-emitter', 'PLATFORM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'paradox-door-gap',
      kind: 'gap',
      bounds: { minX: -2, maxX: 2, minZ: -8, maxZ: 8 },
      stateObjectId: 'future-bridge-emitter',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level20: LevelVisualDef = {
  id: 'end-of-tomorrow',
  levelNumber: 20,
  worldId: 'world-4',
  title: 'The End of Tomorrow',
  status: 'PROPOSED',
  spawn: { x: -19, y: 0, z: 7 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['origin-turbine', 'MECHANISM'],
    ['containment-anchor', 'MECHANISM'],
    ['flux-coupler', 'MECHANISM'],
    ['stabilizer-array', 'MECHANISM'],
    ['collapse-override-console', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};
