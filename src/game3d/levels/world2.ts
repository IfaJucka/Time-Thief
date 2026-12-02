import type { LevelVisualDef } from './types';
import { arrangeObjects } from './types';

const bounds = { minX: -20, maxX: 20, minZ: -16, maxZ: 16 };

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level6: LevelVisualDef = {
  id: 'silent-streets',
  levelNumber: 6,
  worldId: 'world-2',
  title: 'The Silent Streets',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['unused-winch-motor', 'MECHANISM'],
    ['construction-loader', 'MECHANISM'],
    ['street-ramp', 'PLATFORM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'collapsed-asphalt',
      kind: 'gap',
      bounds: { minX: -1, maxX: 1, minZ: -7, maxZ: 7 },
      stateObjectId: 'street-ramp',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level7: LevelVisualDef = {
  id: 'powerless',
  levelNumber: 7,
  worldId: 'world-2',
  title: 'Powerless',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['backup-flywheel', 'MECHANISM'],
    ['generator-alpha', 'MECHANISM'],
    ['steam-capacitor', 'MECHANISM'],
    ['generator-beta', 'MECHANISM'],
    ['generator-gamma', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level8: LevelVisualDef = {
  id: 'collapsed-tower',
  levelNumber: 8,
  worldId: 'world-2',
  title: 'The Collapsed Tower',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['foundation-pillar', 'MECHANISM'],
    ['mid-floor-truss', 'PLATFORM'],
    ['elevator-motor', 'MECHANISM'],
    ['freight-battery', 'MECHANISM'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
  terrainFeatures: [
    {
      id: 'elevator-shaft',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -8, maxZ: 8 },
      stateObjectId: 'mid-floor-truss',
    },
  ],
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level9: LevelVisualDef = {
  id: 'last-signal',
  levelNumber: 9,
  worldId: 'world-2',
  title: 'The Last Signal',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['copper-coil-bank', 'MECHANISM'],
    ['power-relay', 'MECHANISM'],
    ['roof-beacon-dynamo', 'MECHANISM'],
    ['comms-antenna', 'MECHANISM'],
    ['signal-processor', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};

// PROPOSED: The blueprint names these objects but does not specify their coordinates.
export const level10: LevelVisualDef = {
  id: 'city-that-never-was',
  levelNumber: 10,
  worldId: 'world-2',
  title: 'The City That Never Was',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: arrangeObjects([
    ['cooling-tank-reserve', 'MECHANISM'],
    ['containment-ring', 'MECHANISM'],
    ['regulator-capacitor', 'MECHANISM'],
    ['energy-regulator', 'MECHANISM'],
    ['time-sync-console', 'MECHANISM'],
    ['chrono-energy-well', 'ENERGY_WELL'],
    ['chrono-anchor', 'CHRONO_ANCHOR'],
  ]),
};
