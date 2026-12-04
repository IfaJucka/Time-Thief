import { describe, expect, it } from 'vitest';
import { createGameBridge, createUIGameAdapter } from '../../bridge';
import { CAMPAIGN_LEVEL_BUNDLES, createTimeThiefEngine } from '../../logic';
import {
  DEFAULT_CHARACTER_ID,
  ENDING_IDS,
  MVP_LEVEL_ID,
  type GameSessionState,
  type TimelineEra,
  type WorldPosition,
} from '../../shared';
import { getLevelVisualDef, LEVEL_VISUAL_DEFS } from '../levels';
import {
  buildColliders,
  isPositionBlocked,
  resolveMovement,
} from '../systems/collision';
import { selectInteractionTarget } from '../systems/interactionTarget';

type AuditStep =
  | { type: 'switch'; era: TimelineEra }
  | { type: 'walk'; x: number; z: number }
  | { type: 'inspect'; id: string }
  | { type: 'extract'; id: string; era: TimelineEra }
  | { type: 'transfer'; id: string; era: TimelineEra }
  | { type: 'well'; id: string }
  | { type: 'anchor'; id: string }
  | { type: 'ending'; endingId: (typeof ENDING_IDS)[number] };

const LEVEL_WALK_PLANS: Readonly<Record<string, readonly AuditStep[]>> = {
  'broken-bridge': [
    { type: 'extract', id: 'mature-tree', era: 'PAST' },
    { type: 'transfer', id: 'seed-plot', era: 'PAST' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'forgotten-gate': [
    { type: 'inspect', id: 'messenger-satchel' },
    { type: 'extract', id: 'counterweight-spool', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'inspect', id: 'guard-logbook' },
    { type: 'transfer', id: 'gate-deadbolt', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'inspect', id: 'traitor-insignia' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'sleeping-forest': [
    { type: 'inspect', id: 'vault-vent-clue' },
    { type: 'extract', id: 'dying-elder-tree', era: 'PAST' },
    { type: 'transfer', id: 'chasm-sapling', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'inspect', id: 'reliquary-pedestal' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'extract', id: 'smuggler-lantern', era: 'PRESENT' },
    { type: 'transfer', id: 'reliquary-lockbox', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'inspect', id: 'thief-blueprint' },
    { type: 'anchor', id: 'shrine-anchor' },
  ],
  'lost-temple': [
    { type: 'inspect', id: 'royal-decree-stele' },
    { type: 'extract', id: 'courtyard-oak', era: 'PAST' },
    { type: 'transfer', id: 'pillar-root-seed', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'inspect', id: 'fresco-archive' },
    { type: 'extract', id: 'ancient-conduit-source', era: 'PRESENT' },
    { type: 'transfer', id: 'king-echo-seal', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'inspect', id: 'king-echo-seal' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'kings-last-hour': [
    { type: 'inspect', id: 'clockmaker-slate' },
    { type: 'extract', id: 'royal-garden-tree', era: 'PAST' },
    { type: 'transfer', id: 'tower-beam-brace', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'extract', id: 'auxiliary-pendulum', era: 'PRESENT' },
    { type: 'transfer', id: 'main-clock-gears', era: 'PRESENT' },
    { type: 'inspect', id: 'collapse-blackbox' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'main-clock-gears', era: 'FUTURE' },
    { type: 'transfer', id: 'clock-heart-core', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'silent-streets': [
    { type: 'inspect', id: 'evac-dispatch' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'unused-winch-motor', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'construction-loader', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'inspect', id: 'crashed-drone-log' },
    { type: 'extract', id: 'substation-capacitor', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'transfer', id: 'signal-relay-dish', era: 'FUTURE' },
    { type: 'inspect', id: 'transmission-console' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  powerless: [
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'backup-flywheel', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'generator-alpha', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'steam-capacitor', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'generator-beta', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'generator-beta', era: 'FUTURE' },
    { type: 'transfer', id: 'generator-gamma', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'collapsed-tower': [
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'foundation-pillar', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'mid-floor-truss', era: 'PRESENT' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'freight-battery', era: 'PAST' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'transfer', id: 'elevator-motor', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'last-signal': [
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'copper-coil-bank', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'power-relay', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'roof-beacon-dynamo', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'comms-antenna', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'comms-antenna', era: 'FUTURE' },
    { type: 'transfer', id: 'signal-processor', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'city-that-never-was': [
    { type: 'extract', id: 'cooling-tank-reserve', era: 'PAST' },
    { type: 'transfer', id: 'containment-ring', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'regulator-capacitor', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'energy-regulator', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'energy-regulator', era: 'FUTURE' },
    { type: 'transfer', id: 'time-sync-console', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'beneath-the-waves': [
    { type: 'extract', id: 'ancient-coral-cluster', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'water-gate-valve', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'drowned-library': [
    { type: 'extract', id: 'kelp-support-pillar', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'archive-seal-west', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'brass-astrolabe', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'archive-seal-east', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'archive-seal-east', era: 'FUTURE' },
    { type: 'transfer', id: 'central-archive-dial', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'coral-labyrinth': [
    { type: 'extract', id: 'mature-staghorn-coral', era: 'PAST' },
    { type: 'transfer', id: 'chasm-coral-bud', era: 'PAST' },
    { type: 'extract', id: 'gate-brain-coral', era: 'PAST' },
    { type: 'transfer', id: 'arch-coral-polyp', era: 'PAST' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'frozen-civilization': [
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'thermal-vent-crystal', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'city-energy-obelisk', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'tidal-turbine', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'env-control-obelisk', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'env-control-obelisk', era: 'FUTURE' },
    { type: 'transfer', id: 'central-timelock-obelisk', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'last-breath': [
    { type: 'extract', id: 'deep-sea-kelp', era: 'PAST' },
    { type: 'transfer', id: 'water-stabilizer-seed', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'ancient-pearl-capacitor', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'sunken-power-core', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'sunken-power-core', era: 'FUTURE' },
    { type: 'transfer', id: 'time-stabilizer-altar', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'broken-future': [
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'relay-battery-1920', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'skybridge-connector', era: 'PRESENT' },
    { type: 'extract', id: 'platform-switch-a', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'transfer', id: 'platform-switch-b', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'gravity-lost': [
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'stabilizer-east', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'stabilizer-center', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'stabilizer-center', era: 'FUTURE' },
    { type: 'transfer', id: 'stabilizer-west', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'machine-awakens': [
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'coolant-manifold', era: 'PAST' },
    { type: 'transfer', id: 'past-shield-pylon', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'extract', id: 'harmonic-dampener', era: 'PRESENT' },
    { type: 'transfer', id: 'present-shield-pylon', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'future-shield-pylon', era: 'FUTURE' },
    { type: 'transfer', id: 'machine-control-panel', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'paradox-chamber': [
    { type: 'extract', id: 'chamber-capacitor', era: 'PAST' },
    { type: 'transfer', id: 'past-power-cell', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'extract', id: 'present-gear-rack', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'transfer', id: 'future-bridge-emitter', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'end-of-tomorrow': [
    { type: 'extract', id: 'origin-turbine', era: 'PAST' },
    { type: 'transfer', id: 'containment-anchor', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'flux-coupler', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'stabilizer-array', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'stabilizer-array', era: 'FUTURE' },
    { type: 'transfer', id: 'collapse-override-console', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'beyond-time': [
    { type: 'extract', id: 'void-clock-spring', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'transfer', id: 'island-core-alpha', era: 'PRESENT' },
    { type: 'extract', id: 'present-symbol-totem', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'transfer', id: 'future-symbol-totem', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'fragments-of-memory': [
    { type: 'extract', id: 'sunken-coral-memory', era: 'PAST' },
    { type: 'transfer', id: 'kingdom-sapling-memory', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'extract', id: 'city-dynamo-memory', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'transfer', id: 'future-beacon-memory', era: 'FUTURE' },
    { type: 'extract', id: 'future-beacon-memory', era: 'FUTURE' },
    { type: 'transfer', id: 'memory-core-pedestal', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'infinite-loop': [
    { type: 'switch', era: 'PAST' },
    { type: 'extract', id: 'loop-source-clock', era: 'PAST' },
    { type: 'transfer', id: 'pedestal-origin', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'extract', id: 'pedestal-nexus', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'transfer', id: 'pedestal-horizon', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'final-paradox': [
    { type: 'extract', id: 'past-obelisk-source', era: 'PAST' },
    { type: 'transfer', id: 'past-conduit', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'chrono-energy-well' },
    { type: 'extract', id: 'present-relay-lock', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'transfer', id: 'future-star-bridge', era: 'FUTURE' },
    { type: 'walk', x: 3.5, z: 0 },
    { type: 'extract', id: 'future-star-bridge', era: 'FUTURE' },
    { type: 'switch', era: 'PAST' },
    { type: 'transfer', id: 'sanctuary-seal', era: 'PAST' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'anchor', id: 'chrono-anchor' },
  ],
  'last-second': [
    { type: 'extract', id: 'fragment-pedestal-sunken', era: 'PAST' },
    { type: 'transfer', id: 'fragment-pedestal-kingdom', era: 'PAST' },
    { type: 'switch', era: 'PRESENT' },
    { type: 'well', id: 'void-resonance-well' },
    { type: 'extract', id: 'fragment-pedestal-kingdom', era: 'PRESENT' },
    { type: 'transfer', id: 'fragment-pedestal-city', era: 'PRESENT' },
    { type: 'switch', era: 'FUTURE' },
    { type: 'extract', id: 'fragment-pedestal-city', era: 'FUTURE' },
    { type: 'transfer', id: 'fragment-pedestal-collapse', era: 'FUTURE' },
    { type: 'ending', endingId: 'RESTORE_TIME' },
  ],
};

/**
 * Breadth-first grid pathfinder over actual 2D colliders (`buildColliders`) + `resolveMovement`
 * proving a real player can walk through the level without teleporting through walls or rivers.
 */
function walkToTargetRange(
  state: GameSessionState,
  targetId: string,
  isWell: boolean,
): WorldPosition | null {
  const visualDef = getLevelVisualDef(state.level.levelId);
  const colliders = buildColliders(state, visualDef);
  const start = state.player.position;
  const targetObj = state.level.objects[targetId];
  const targetWell = state.level.energyWells.find((w) => w.id === targetId);
  const goalPos = isWell ? targetWell?.position : targetObj?.position;
  if (!goalPos) return null;

  const isTargetFocused = (pos: WorldPosition): boolean => {
    const selected = selectInteractionTarget(
      pos,
      state.level.objects,
      state.level.energyWells,
      state.timeline.activeEra,
    );
    return (
      selected !== null &&
      selected.id === targetId &&
      selected.kind === (isWell ? 'ENERGY_WELL' : 'OBJECT')
    );
  };

  if (isTargetFocused(start)) {
    return start;
  }

  // BFS on a 0.5m lattice across visualDef.bounds using isPositionBlocked
  const stepSize = 0.5;
  const keyOf = (x: number, z: number) => `${Math.round(x * 2)}:${Math.round(z * 2)}`;
  const queue: WorldPosition[] = [{ x: Math.round(start.x * 2) / 2, y: 0, z: Math.round(start.z * 2) / 2 }];
  const visited = new Set<string>([keyOf(queue[0]!.x, queue[0]!.z)]);
  const dirs = [
    [stepSize, 0],
    [-stepSize, 0],
    [0, stepSize],
    [0, -stepSize],
  ] as const;

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++]!;
    if (isTargetFocused(curr)) {
      // Also validate continuous resolveMovement lands unblocked here
      const stepped = resolveMovement(curr, { x: 0, z: 0 }, visualDef.playerRadius, colliders, visualDef.bounds);
      if (isTargetFocused(stepped)) {
        return stepped;
      }
    }

    for (const [dx, dz] of dirs) {
      const nx = curr.x + dx;
      const nz = curr.z + dz;
      const k = keyOf(nx, nz);
      if (visited.has(k)) continue;
      visited.add(k);
      const nextPos: WorldPosition = { x: nx, y: 0, z: nz };
      if (!isPositionBlocked(nextPos, visualDef.playerRadius, colliders, visualDef.bounds)) {
        queue.push(nextPos);
      }
    }
  }

  return null;
}

function walkToCoordinates(
  state: GameSessionState,
  goalX: number,
  goalZ: number,
): WorldPosition | null {
  const visualDef = getLevelVisualDef(state.level.levelId);
  const colliders = buildColliders(state, visualDef);
  const start = state.player.position;
  const stepSize = 0.5;
  const keyOf = (x: number, z: number) => `${Math.round(x * 2)}:${Math.round(z * 2)}`;
  const queue: WorldPosition[] = [{ x: Math.round(start.x * 2) / 2, y: 0, z: Math.round(start.z * 2) / 2 }];
  const visited = new Set<string>([keyOf(queue[0]!.x, queue[0]!.z)]);
  const dirs = [
    [stepSize, 0],
    [-stepSize, 0],
    [0, stepSize],
    [0, -stepSize],
  ] as const;

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++]!;
    if (Math.hypot(curr.x - goalX, curr.z - goalZ) <= 0.6) {
      return curr;
    }
    for (const [dx, dz] of dirs) {
      const nx = curr.x + dx;
      const nz = curr.z + dz;
      const k = keyOf(nx, nz);
      if (visited.has(k)) continue;
      visited.add(k);
      const nextPos: WorldPosition = { x: nx, y: 0, z: nz };
      if (!isPositionBlocked(nextPos, visualDef.playerRadius, colliders, visualDef.bounds)) {
        queue.push(nextPos);
      }
    }
  }
  return null;
}

describe('Final Release Audit — 3D Walkability, Colliders & Bridge Playability Across All 25 Levels', () => {
  it('completes all 25 levels via UIGameAdapter + GameBridge using real 2D colliders & interaction targeting', () => {
    const engine = createTimeThiefEngine({
      enableTutorial: false,
      enforceInteractionRange: true,
      allowUnreleasedCampaign: true,
    });
    const bridge = createGameBridge();
    bridge.attachLogic(engine);
    const ui = createUIGameAdapter(bridge);

    expect(LEVEL_VISUAL_DEFS).toHaveLength(CAMPAIGN_LEVEL_BUNDLES.length);

    for (const bundle of CAMPAIGN_LEVEL_BUNDLES) {
      const levelId = bundle.level.id;
      const startRes = ui.startLevel(levelId, DEFAULT_CHARACTER_ID);
      expect(startRes.ok, `startLevel(${levelId})`).toBe(true);

      const plan = LEVEL_WALK_PLANS[levelId];
      expect(plan).toBeDefined();

      for (const step of plan!) {
        const currentState = bridge.getState()!;
        if (step.type === 'switch') {
          if (currentState.timeline.activeEra !== step.era) {
            const res = ui.selectTimeline(step.era);
            expect(res.ok, `${levelId} switch -> ${step.era}`).toBe(true);
          }
          continue;
        }

        if (step.type === 'walk') {
          const walked = walkToCoordinates(currentState, step.x, step.z);
          expect(walked, `${levelId} walk to (${step.x}, ${step.z})`).not.toBeNull();
          const moveRes = bridge.dispatchCommand({
            type: 'UPDATE_PLAYER_POSITION',
            position: walked!,
            rotationY: 0,
            isMoving: false,
          });
          expect(moveRes.ok).toBe(true);
          continue;
        }

        if (step.type === 'ending') {
          const endRes = ui.selectEnding(step.endingId);
          expect(endRes.ok, `${levelId} ending -> ${step.endingId}`).toBe(true);
          continue;
        }

        const isWell = step.type === 'well';
        const reachablePos = walkToTargetRange(currentState, step.id, isWell);
        expect(
          reachablePos,
          `In ${levelId} (${currentState.timeline.activeEra}), ${step.id} must be walkable & focusable without collider obstruction`,
        ).not.toBeNull();

        const moveRes = bridge.dispatchCommand({
          type: 'UPDATE_PLAYER_POSITION',
          position: reachablePos!,
          rotationY: 0,
          isMoving: false,
        });
        expect(moveRes.ok).toBe(true);

        if (step.type === 'inspect') {
          const res = ui.inspectObject(step.id);
          expect(res.ok, `${levelId} inspect ${step.id}`).toBe(true);
        } else if (step.type === 'extract') {
          const res = ui.extractTime(step.id, step.era);
          expect(res.ok, `${levelId} extract ${step.id}`).toBe(true);
          if (res.ok) {
            expect(res.data?.success, `${levelId} extract ${step.id} success`).toBe(true);
          }
        } else if (step.type === 'transfer') {
          const res = ui.transferTime(step.id, step.era);
          expect(res.ok, `${levelId} transfer ${step.id}`).toBe(true);
          if (res.ok) {
            expect(res.data?.success, `${levelId} transfer ${step.id} success`).toBe(true);
          }
        } else if (step.type === 'well') {
          const res = ui.collectEnergyWell(step.id);
          expect(res.ok, `${levelId} well ${step.id}`).toBe(true);
        } else if (step.type === 'anchor') {
          const res = ui.activateAnchor(step.id);
          expect(res.ok, `${levelId} anchor ${step.id}`).toBe(true);
        }
      }

      const finalScreen = bridge.getState()?.screen;
      if (levelId === 'last-second') {
        expect(finalScreen).toBe('ENDING');
      } else if (bundle.level.levelNumber % 5 === 0) {
        expect(finalScreen).toBe('WORLD_COMPLETED');
      } else {
        expect(finalScreen).toBe('COMPLETED');
      }
    }
  });

  it('guarantees Level 1 spawn and pause/resume round-trip cleanly through GameBridge', () => {
    const engine = createTimeThiefEngine({ enableTutorial: false });
    const bridge = createGameBridge();
    bridge.attachLogic(engine);
    const ui = createUIGameAdapter(bridge);

    ui.startLevel(MVP_LEVEL_ID, DEFAULT_CHARACTER_ID);
    expect(ui.setPaused(true).ok).toBe(true);
    expect(bridge.getState()?.screen).toBe('PAUSED');
    expect(ui.setPaused(false).ok).toBe(true);
    expect(bridge.getState()?.screen).toBe('PLAYING');
  });
});
