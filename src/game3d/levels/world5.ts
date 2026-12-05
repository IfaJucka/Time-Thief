import type { LevelVisualDef } from './types';
import { placeObject } from './types';

const bounds = { minX: -24, maxX: 24, minZ: -20, maxZ: 20 };

export const level21: LevelVisualDef = {
  id: 'beyond-time',
  levelNumber: 21,
  worldId: 'world-5',
  title: 'Beyond Time',
  status: 'CANONICAL',
  spawn: { x: -14, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('void-clock-spring', 'MECHANISM', -10, -3),
    placeObject('past-symbol-totem', 'MECHANISM', -6, 4),
    placeObject('island-core-alpha', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('present-symbol-totem', 'MECHANISM', 4, 3),
    placeObject('future-symbol-totem', 'MECHANISM', 8, -3),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 12, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'void-chasm',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -20, maxZ: 20 },
      stateObjectId: 'island-core-alpha',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level22: LevelVisualDef = {
  id: 'fragments-of-memory',
  levelNumber: 22,
  worldId: 'world-5',
  title: 'Fragments of Memory',
  status: 'CANONICAL',
  spawn: { x: -13, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('sunken-coral-memory', 'TREE', -9, 4, { kind: 'circle', radius: 0.95 }),
    placeObject('kingdom-sapling-memory', 'TREE', -5, -4, { kind: 'circle', radius: 0.95 }),
    placeObject('city-dynamo-memory', 'MECHANISM', 0, -3),
    placeObject('future-beacon-memory', 'MECHANISM', 5, 3),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -2, 4),
    placeObject('memory-core-pedestal', 'MECHANISM', 8, -2),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 12, 0, { kind: 'circle', radius: 0.9 }),
  ],
};

export const level23: LevelVisualDef = {
  id: 'infinite-loop',
  levelNumber: 23,
  worldId: 'world-5',
  title: 'The Infinite Loop',
  status: 'CANONICAL',
  spawn: { x: -13, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('echo-clue-plaque', 'LANDMARK', -10, 0),
    placeObject('loop-source-clock', 'MECHANISM', -7, -4),
    placeObject('pedestal-origin', 'MECHANISM', -2, 3),
    placeObject('pedestal-nexus', 'MECHANISM', 3, -3),
    placeObject('pedestal-horizon', 'MECHANISM', 8, 2),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 12, 0, { kind: 'circle', radius: 0.9 }),
  ],
};

export const level24: LevelVisualDef = {
  id: 'final-paradox',
  levelNumber: 24,
  worldId: 'world-5',
  title: 'The Final Paradox',
  status: 'CANONICAL',
  spawn: { x: -13, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('past-obelisk-source', 'MECHANISM', -10, -4),
    placeObject('past-conduit', 'MECHANISM', -6, 3),
    placeObject('present-relay-lock', 'MECHANISM', -4, -2),
    placeObject('future-star-bridge', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -3, 4),
    placeObject('sanctuary-seal', 'MECHANISM', 6, 3),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 11, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'star-bridge-gap',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -20, maxZ: 20 },
      stateObjectId: 'future-star-bridge',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level25: LevelVisualDef = {
  id: 'last-second',
  levelNumber: 25,
  worldId: 'world-5',
  title: 'The Last Second',
  status: 'CANONICAL',
  spawn: { x: -14, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('fragment-pedestal-sunken', 'ENDING_PEDESTAL', -10, -4),
    placeObject('fragment-pedestal-kingdom', 'ENDING_PEDESTAL', -5, -4),
    placeObject('fragment-pedestal-city', 'ENDING_PEDESTAL', 0, 4),
    placeObject('fragment-pedestal-collapse', 'ENDING_PEDESTAL', 4, -4),
    placeObject('void-resonance-well', 'ENERGY_WELL', -3, 4),
    placeObject('master-chrono-core', 'MECHANISM', 7, 0),
    placeObject('ending-restore', 'ENDING_PEDESTAL', 11, -4),
    placeObject('ending-rewrite', 'ENDING_PEDESTAL', 11, 0),
    placeObject('ending-destroy', 'ENDING_PEDESTAL', 11, 4),
  ],
};
