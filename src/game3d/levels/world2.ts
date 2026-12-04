import type { LevelVisualDef } from './types';
import { placeObject } from './types';

const bounds = { minX: -20, maxX: 20, minZ: -16, maxZ: 16 };

export const level6: LevelVisualDef = {
  id: 'silent-streets',
  levelNumber: 6,
  worldId: 'world-2',
  title: 'The Silent Streets: The Last Signal',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('evac-dispatch', 'LANDMARK', -10, -4),
    placeObject('unused-winch-motor', 'MECHANISM', -9, 4),
    placeObject('construction-loader', 'MECHANISM', -5, 2),
    placeObject('street-ramp', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -4, -4),
    placeObject('crashed-drone-log', 'LANDMARK', 5, 4),
    placeObject('substation-capacitor', 'MECHANISM', 4, -4),
    placeObject('signal-relay-dish', 'MECHANISM', 7, -3),
    placeObject('transmission-console', 'LANDMARK', 8, 3),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 11, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'collapsed-asphalt',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -16, maxZ: 16 },
      stateObjectId: 'street-ramp',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level7: LevelVisualDef = {
  id: 'powerless',
  levelNumber: 7,
  worldId: 'world-2',
  title: 'Powerless',
  status: 'PROPOSED',
  spawn: { x: -17, y: 0, z: 6 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('backup-flywheel', 'MECHANISM', -9, -4),
    placeObject('generator-alpha', 'MECHANISM', -5, -2),
    placeObject('steam-capacitor', 'MECHANISM', -9, 4),
    placeObject('generator-beta', 'MECHANISM', 0, 0),
    placeObject('generator-gamma', 'MECHANISM', 5, -2),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -3, 4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
};

export const level8: LevelVisualDef = {
  id: 'collapsed-tower',
  levelNumber: 8,
  worldId: 'world-2',
  title: 'The Collapsed Tower',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('foundation-pillar', 'MECHANISM', -9, -3),
    placeObject('mid-floor-truss', 'PLATFORM', 0, 0, { kind: 'box', width: 3.0, depth: 2.6 }),
    placeObject('elevator-motor', 'MECHANISM', 6, -2),
    placeObject('freight-battery', 'MECHANISM', -6, 4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
  terrainFeatures: [
    {
      id: 'elevator-shaft',
      kind: 'gap',
      bounds: { minX: -1.5, maxX: 1.5, minZ: -16, maxZ: 16 },
      stateObjectId: 'mid-floor-truss',
      walkableBounds: { minX: -1.5, maxX: 1.5, minZ: -2.2, maxZ: 2.2 },
    },
  ],
};

export const level9: LevelVisualDef = {
  id: 'last-signal',
  levelNumber: 9,
  worldId: 'world-2',
  title: 'The Last Signal',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('copper-coil-bank', 'MECHANISM', -9, -4),
    placeObject('power-relay', 'MECHANISM', -5, -2),
    placeObject('roof-beacon-dynamo', 'MECHANISM', -8, 4),
    placeObject('comms-antenna', 'MECHANISM', 1, -2),
    placeObject('signal-processor', 'MECHANISM', 6, 2),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -2, 4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
};

export const level10: LevelVisualDef = {
  id: 'city-that-never-was',
  levelNumber: 10,
  worldId: 'world-2',
  title: 'The City That Never Was',
  status: 'CANONICAL',
  spawn: { x: -12, y: 0, z: 4 },
  bounds,
  playerRadius: 0.45,
  objects: [
    placeObject('cooling-tank-reserve', 'MECHANISM', -9, -4),
    placeObject('containment-ring', 'MECHANISM', -5, -2),
    placeObject('regulator-capacitor', 'MECHANISM', -9, 4),
    placeObject('energy-regulator', 'MECHANISM', 2, -2),
    placeObject('time-sync-console', 'MECHANISM', 7, 2),
    placeObject('chrono-energy-well', 'ENERGY_WELL', -1, 4),
    placeObject('chrono-anchor', 'CHRONO_ANCHOR', 10, 0, { kind: 'circle', radius: 0.9 }),
  ],
};
