import type { LevelVisualDef } from './types';
import { arrangeObjects } from './types';

const bounds = { minX: -24, maxX: 24, minZ: -20, maxZ: 20 };

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level21: LevelVisualDef = {
  id: 'beyond-time',
  levelNumber: 21,
  worldId: 'world-5',
  title: 'Beyond Time',
  status: 'PROPOSED',
  spawn: { x: -21, y: 0, z: 8 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['void-clock-spring', 'MECHANISM'],
    ['island-core-alpha', 'MECHANISM'],
    ['past-symbol-totem', 'MECHANISM'],
    ['present-symbol-totem', 'MECHANISM'],
    ['future-symbol-totem', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'void-chasm',
      kind: 'gap',
      bounds: { minX: -2, maxX: 2, minZ: -10, maxZ: 10 },
      stateObjectId: 'island-core-alpha',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level22: LevelVisualDef = {
  id: 'fragments-of-memory',
  levelNumber: 22,
  worldId: 'world-5',
  title: 'Fragments of Memory',
  status: 'PROPOSED',
  spawn: { x: -21, y: 0, z: 8 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['kingdom-sapling-memory', 'TREE'],
    ['city-dynamo-memory', 'MECHANISM'],
    ['sunken-coral-memory', 'TREE'],
    ['future-beacon-memory', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['memory-core-pedestal', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level23: LevelVisualDef = {
  id: 'infinite-loop',
  levelNumber: 23,
  worldId: 'world-5',
  title: 'The Infinite Loop',
  status: 'PROPOSED',
  spawn: { x: -21, y: 0, z: 8 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['echo-clue-plaque', 'LANDMARK'],
    ['loop-source-clock', 'MECHANISM'],
    ['pedestal-origin', 'MECHANISM'],
    ['pedestal-nexus', 'MECHANISM'],
    ['pedestal-horizon', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level24: LevelVisualDef = {
  id: 'final-paradox',
  levelNumber: 24,
  worldId: 'world-5',
  title: 'The Final Paradox',
  status: 'PROPOSED',
  spawn: { x: -21, y: 0, z: 8 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['past-obelisk-source', 'MECHANISM'],
    ['past-conduit', 'MECHANISM'],
    ['present-relay-lock', 'MECHANISM'],
    ['future-star-bridge', 'PLATFORM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['sanctuary-seal', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'star-bridge-gap',
      kind: 'gap',
      bounds: { minX: -2, maxX: 2, minZ: -10, maxZ: 10 },
      stateObjectId: 'future-star-bridge',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level25: LevelVisualDef = {
  id: 'last-second',
  levelNumber: 25,
  worldId: 'world-5',
  title: 'The Last Second',
  status: 'PROPOSED',
  spawn: { x: -21, y: 0, z: 8 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['fragment-pedestal-kingdom', 'ENDING_PEDESTAL'],
    ['fragment-pedestal-city', 'ENDING_PEDESTAL'],
    ['fragment-pedestal-sunken', 'ENDING_PEDESTAL'],
    ['fragment-pedestal-collapse', 'ENDING_PEDESTAL'],
    ['void-resonance-well', 'ENERGY_WELL'],
    ['master-chrono-core', 'MECHANISM'],
    ['ending-restore', 'ENDING_PEDESTAL'],
    ['ending-rewrite', 'ENDING_PEDESTAL'],
    ['ending-destroy', 'ENDING_PEDESTAL'],
  ]),
};
