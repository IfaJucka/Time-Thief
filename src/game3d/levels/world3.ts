import type { LevelVisualDef } from './types';
import { arrangeObjects } from './types';

const bounds = { minX: -20, maxX: 20, minZ: -16, maxZ: 16 };

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level11: LevelVisualDef = {
  id: 'beneath-the-waves',
  levelNumber: 11,
  worldId: 'world-3',
  title: 'Beneath the Waves',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['ancient-coral-cluster', 'TREE'],
    ['water-gate-valve', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'water-gate',
      kind: 'water-band',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -8, maxZ: 8 },
      stateObjectId: 'water-gate-valve',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level12: LevelVisualDef = {
  id: 'drowned-library',
  levelNumber: 12,
  worldId: 'world-3',
  title: 'The Drowned Library',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['kelp-support-pillar', 'TREE'],
    ['archive-seal-west', 'MECHANISM'],
    ['brass-astrolabe', 'MECHANISM'],
    ['archive-seal-east', 'MECHANISM'],
    ['central-archive-dial', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level13: LevelVisualDef = {
  id: 'coral-labyrinth',
  levelNumber: 13,
  worldId: 'world-3',
  title: 'The Coral Labyrinth',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['mature-staghorn-coral', 'TREE'],
    ['chasm-coral-bud', 'SEED'],
    ['gate-brain-coral', 'TREE'],
    ['arch-coral-polyp', 'SEED'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level14: LevelVisualDef = {
  id: 'frozen-civilization',
  levelNumber: 14,
  worldId: 'world-3',
  title: 'The Frozen Civilization',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['thermal-vent-crystal', 'MECHANISM'],
    ['city-energy-obelisk', 'MECHANISM'],
    ['tidal-turbine', 'MECHANISM'],
    ['env-control-obelisk', 'MECHANISM'],
    ['central-timelock-obelisk', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level15: LevelVisualDef = {
  id: 'last-breath',
  levelNumber: 15,
  worldId: 'world-3',
  title: 'The Last Breath',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['deep-sea-kelp', 'TREE'],
    ['water-stabilizer-seed', 'SEED'],
    ['ancient-pearl-capacitor', 'MECHANISM'],
    ['sunken-power-core', 'MECHANISM'],
    ['time-stabilizer-altar', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};
