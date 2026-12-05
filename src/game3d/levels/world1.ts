import { MVP_LEVEL_ID } from '../../shared';
import type { LevelVisualDef } from './types';
import { placeObject } from './types';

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

export const level2: LevelVisualDef = {
  id: 'forgotten-gate',
  levelNumber: 2,
  worldId: 'world-1',
  title: "The Forgotten Gate: The Traitor's Identity",
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 5 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('messenger-satchel', 'LANDMARK', -9, 4),
    placeObject('counterweight-spool', 'MECHANISM', -6, -3),
    placeObject('guard-logbook', 'LANDMARK', -8, 1),
    placeObject('gate-deadbolt', 'MECHANISM', -4, -2),
    placeObject('castle-gate', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('traitor-insignia', 'LANDMARK', 5, 3),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'gate-moat',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -14, maxZ: 14 },
      stateObjectId: 'castle-gate',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level3: LevelVisualDef = {
  id: 'sleeping-forest',
  levelNumber: 3,
  worldId: 'world-1',
  title: 'The Sleeping Forest: The Stolen Artifact',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('vault-vent-clue', 'LANDMARK', -8, 4),
    placeObject('dying-elder-tree', 'TREE', -10, -4, { kind: 'circle', radius: 1.0 }),
    placeObject('chasm-sapling', 'SEED', 0, 0),
    placeObject('reliquary-pedestal', 'LANDMARK', 5, -3),
    placeObject('smuggler-lantern', 'MECHANISM', 6, 3),
    placeObject('reliquary-lockbox', 'MECHANISM', 8, -4),
    placeObject('thief-blueprint', 'LANDMARK', 7, 3),
    placeObject('chrono-energy-well', 'ENERGY_WELL', 3, 4),
    placeObject('shrine-anchor', 'CHRONO_ANCHOR', 11, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'forest-ravine',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -14, maxZ: 14 },
      stateObjectId: 'chasm-sapling',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2, maxZ: 2 },
    },
  ],
};

export const level4: LevelVisualDef = {
  id: 'lost-temple',
  levelNumber: 4,
  worldId: 'world-1',
  title: "The Lost Temple: The King's Secret",
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('royal-decree-stele', 'LANDMARK', -10, -4),
    placeObject('courtyard-oak', 'TREE', -9, 4, { kind: 'circle', radius: 1.0 }),
    placeObject('pillar-root-seed', 'SEED', -5, 2),
    placeObject('aqueduct-sluice', 'BRIDGE', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('fresco-archive', 'LANDMARK', 4, -4),
    placeObject('ancient-conduit-source', 'MECHANISM', 5, 4),
    placeObject('king-echo-seal', 'MECHANISM', 7, -3),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -4, -4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 11, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'aqueduct',
      kind: 'water-band',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -14, maxZ: 14 },
      stateObjectId: 'aqueduct-sluice',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2, maxZ: 2 },
    },
  ],
};

export const level5: LevelVisualDef = {
  id: 'kings-last-hour',
  levelNumber: 5,
  worldId: 'world-1',
  title: "The King's Last Hour: Fall of the Kingdom",
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds: world1Bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('clockmaker-slate', 'LANDMARK', -10, -4),
    placeObject('royal-garden-tree', 'TREE', -8, 4, { kind: 'circle', radius: 1.0 }),
    placeObject('tower-beam-brace', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.4 }),
    placeObject('auxiliary-pendulum', 'MECHANISM', -6, 3),
    placeObject('main-clock-gears', 'MECHANISM', 4, -3),
    placeObject('collapse-blackbox', 'LANDMARK', 5, 4),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -4, -4),
    placeObject('clock-heart-core', 'MECHANISM', 7, 3),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 11, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'tower-gap',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -14, maxZ: 14 },
      stateObjectId: 'tower-beam-brace',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2, maxZ: 2 },
    },
  ],
};
