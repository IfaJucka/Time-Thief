import type { LevelVisualDef } from './types';
import { placeObject } from './types';

const bounds = { minX: -20, maxX: 20, minZ: -16, maxZ: 16 };

export const level11: LevelVisualDef = {
  id: 'beneath-the-waves',
  levelNumber: 11,
  worldId: 'world-3',
  title: 'Beneath the Waves',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('ancient-coral-cluster', 'TREE', -8, -3, { kind: 'circle', radius: 0.95 }),
    placeObject('water-gate-valve', 'BRIDGE', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 9, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'water-gate',
      kind: 'water-band',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -16, maxZ: 16 },
      stateObjectId: 'water-gate-valve',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level12: LevelVisualDef = {
  id: 'drowned-library',
  levelNumber: 12,
  worldId: 'world-3',
  title: 'The Drowned Library',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('kelp-support-pillar', 'TREE', -9, -4, { kind: 'circle', radius: 0.95 }),
    placeObject('archive-seal-west', 'MECHANISM', -5, -2),
    placeObject('brass-astrolabe', 'MECHANISM', -8, 4),
    placeObject('archive-seal-east', 'MECHANISM', 2, -2),
    placeObject('central-archive-dial', 'MECHANISM', 7, 2),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -3, 4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
};

export const level13: LevelVisualDef = {
  id: 'coral-labyrinth',
  levelNumber: 13,
  worldId: 'world-3',
  title: 'The Coral Labyrinth',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('mature-staghorn-coral', 'TREE', -8, -3, { kind: 'circle', radius: 0.95 }),
    placeObject('chasm-coral-bud', 'SEED', -3, -1),
    placeObject('gate-brain-coral', 'TREE', 1, 4, { kind: 'circle', radius: 0.95 }),
    placeObject('arch-coral-polyp', 'SEED', 6, -2),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
};

export const level14: LevelVisualDef = {
  id: 'frozen-civilization',
  levelNumber: 14,
  worldId: 'world-3',
  title: 'The Frozen Civilization',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('thermal-vent-crystal', 'MECHANISM', -9, -4),
    placeObject('city-energy-obelisk', 'MECHANISM', -5, -2),
    placeObject('tidal-turbine', 'MECHANISM', -8, 4),
    placeObject('env-control-obelisk', 'MECHANISM', 2, -2),
    placeObject('central-timelock-obelisk', 'MECHANISM', 7, 2),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -2, 4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
};

export const level15: LevelVisualDef = {
  id: 'last-breath',
  levelNumber: 15,
  worldId: 'world-3',
  title: 'The Last Breath',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('deep-sea-kelp', 'TREE', -9, -4, { kind: 'circle', radius: 0.95 }),
    placeObject('water-stabilizer-seed', 'SEED', -5, -2),
    placeObject('ancient-pearl-capacitor', 'MECHANISM', -8, 4),
    placeObject('sunken-power-core', 'MECHANISM', 2, -2),
    placeObject('time-stabilizer-altar', 'MECHANISM', 7, 2),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -2, 4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
};
