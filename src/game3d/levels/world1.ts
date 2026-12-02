import { MVP_LEVEL_ID } from '../../shared';
import type { LevelVisualDef } from './types';
import { arrangeObjects } from './types';

const world1Bounds = { minX: -20, maxX: 20, minZ: -14, maxZ: 14 };

export const level1: LevelVisualDef = {
  id: MVP_LEVEL_ID,
  levelNumber: 1,
  worldId: 'world-1',
  title: 'The Broken Bridge',
  status: 'CANONICAL',
  spawn: { x: -6, y: 0, z: 0 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: [
    {
      id: 'mature-tree',
      type: 'TREE',
      position: { x: -5, y: 0, z: -2 },
      collider: { kind: 'circle', radius: 1.05 },
    },
    {
      id: 'seed-plot',
      type: 'SEED',
      position: { x: -3, y: 0, z: 0 },
      collider: { kind: 'circle', radius: 0.65 },
    },
    {
      id: 'river-bridge',
      type: 'BRIDGE',
      position: { x: 0, y: 0, z: 0 },
      collider: { kind: 'box', width: 4, depth: 3.2 },
    },
    {
      id: 'chrono-anchor',
      type: 'CHRONO_ANCHOR',
      position: { x: 6, y: 0, z: 0 },
      collider: { kind: 'circle', radius: 0.9 },
    },
  ],
  terrainFeatures: [
    {
      id: 'river',
      kind: 'water-band',
      bounds: { minX: -2, maxX: 2, minZ: -14, maxZ: 14 },
      stateObjectId: 'river-bridge',
      walkableBounds: { minX: -2, maxX: 2, minZ: -1.6, maxZ: 1.6 },
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level2: LevelVisualDef = {
  id: 'forgotten-gate',
  levelNumber: 2,
  worldId: 'world-1',
  title: 'The Forgotten Gate',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['decayed-support', 'MECHANISM'],
    ['metal-gear', 'MECHANISM'],
    ['gate-lever', 'MECHANISM'],
    ['castle-gate', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level3: LevelVisualDef = {
  id: 'sleeping-forest',
  levelNumber: 3,
  worldId: 'world-1',
  title: 'The Sleeping Forest',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['dying-elder-tree', 'TREE'],
    ['overgrown-briar', 'MECHANISM'],
    ['chasm-sapling', 'SEED'],
    ['wall-vine-seed', 'SEED'],
    ['shrine-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level4: LevelVisualDef = {
  id: 'lost-temple',
  levelNumber: 4,
  worldId: 'world-1',
  title: 'The Lost Temple',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['courtyard-oak', 'TREE'],
    ['pillar-root-seed', 'SEED'],
    ['ancient-conduit-source', 'MECHANISM'],
    ['temple-energy-core', 'MECHANISM'],
    ['aqueduct-sluice', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'aqueduct',
      kind: 'water-band',
      bounds: { minX: -1, maxX: 1, minZ: -10, maxZ: 10 },
      stateObjectId: 'aqueduct-sluice',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level5: LevelVisualDef = {
  id: 'kings-last-hour',
  levelNumber: 5,
  worldId: 'world-1',
  title: "The King's Last Hour",
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['royal-garden-tree', 'TREE'],
    ['tower-beam-brace', 'MECHANISM'],
    ['auxiliary-pendulum', 'MECHANISM'],
    ['main-clock-gears', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['clock-heart-core', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'tower-gap',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -7, maxZ: 7 },
      stateObjectId: 'tower-beam-brace',
    },
  ],
};
