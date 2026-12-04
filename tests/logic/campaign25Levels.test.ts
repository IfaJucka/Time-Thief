import { describe, expect, it } from 'vitest';
import {
  CAMPAIGN_LEVEL_BUNDLES,
  WORLD_DEFINITIONS,
  createStepClock,
  createTimeThiefEngine,
} from '../../src/logic';
import { LEVEL_VISUAL_DEFS } from '../../src/game3d/levels';
import {
  CHRONO_FRAGMENT_IDS,
  ENDING_IDS,
  MVP_LEVEL_ID,
} from '../../src/shared';
import type { GameEnginePort, TimelineEra } from '../../src/shared';

type StepAction =
  | { type: 'switch'; era: TimelineEra }
  | { type: 'inspect'; id: string }
  | { type: 'extract'; id: string; era: TimelineEra }
  | { type: 'transfer'; id: string; era: TimelineEra }
  | { type: 'well'; id: string }
  | { type: 'anchor'; id: string }
  | { type: 'ending'; endingId: (typeof ENDING_IDS)[number] };

function moveNear(engine: GameEnginePort, targetId: string, isWell = false) {
  const state = engine.getState();
  const pos = isWell
    ? state.level.energyWells.find((w) => w.id === targetId)?.position
    : state.level.objects[targetId]?.position;
  expect(pos, `Expected position for ${targetId} in ${state.level.levelId}`).toBeDefined();
  const res = engine.updatePlayerState(pos!, 0, false);
  expect(res.rejectedReason).toBeUndefined();
}

function runSteps(engine: GameEnginePort, steps: readonly StepAction[]) {
  let lastResult = engine.getState();
  for (const step of steps) {
    if (step.type === 'switch') {
      if (engine.getState().timeline.activeEra !== step.era) {
        const res = engine.switchTimeline(step.era);
        expect(res.rejectedReason, `switch -> ${step.era}`).toBeUndefined();
        lastResult = res.state;
      }
      continue;
    }
    if (step.type === 'inspect') {
      moveNear(engine, step.id);
      const res = engine.inspectObject(step.id);
      expect(res.rejectedReason, `inspect ${step.id}`).toBeUndefined();
      expect(res.events.length, `inspect ${step.id} should unlock clue`).toBeGreaterThan(0);
      lastResult = res.state;
      continue;
    }
    if (step.type === 'extract') {
      moveNear(engine, step.id);
      const res = engine.executeChronoAction({
        action: 'EXTRACT_TIME',
        targetObjectId: step.id,
        era: step.era,
      });
      expect(res.rejectedReason, `extract ${step.id} in ${step.era}`).toBeUndefined();
      lastResult = res.state;
      continue;
    }
    if (step.type === 'transfer') {
      moveNear(engine, step.id);
      const res = engine.executeChronoAction({
        action: 'TRANSFER_TIME',
        targetObjectId: step.id,
        era: step.era,
      });
      expect(res.rejectedReason, `transfer ${step.id} in ${step.era}`).toBeUndefined();
      lastResult = res.state;
      continue;
    }
    if (step.type === 'well') {
      moveNear(engine, step.id, true);
      const res = engine.collectEnergyWell(step.id);
      expect(res.rejectedReason, `well ${step.id}`).toBeUndefined();
      lastResult = res.state;
      continue;
    }
    if (step.type === 'anchor') {
      moveNear(engine, step.id);
      const res = engine.activateAnchor(step.id);
      expect(res.rejectedReason, `anchor ${step.id}`).toBeUndefined();
      lastResult = res.state;
      continue;
    }
    if (step.type === 'ending') {
      const res = engine.selectEnding(step.endingId);
      expect(res.rejectedReason, `ending ${step.endingId}`).toBeUndefined();
      lastResult = res.state;
    }
  }
  return lastResult;
}

const LEVEL_SOLUTIONS: Readonly<Record<string, readonly StepAction[]>> = {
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

describe('Complete 25-Level Campaign & Level 25 Endings', () => {
  it('registers all 25 levels matching WORLD_DEFINITIONS and visual definitions 1:1', () => {
    expect(CAMPAIGN_LEVEL_BUNDLES).toHaveLength(25);
    const catalogIds = WORLD_DEFINITIONS.flatMap((w) => w.levelIds);
    expect(CAMPAIGN_LEVEL_BUNDLES.map((b) => b.level.id)).toEqual(catalogIds);

    for (const bundle of CAMPAIGN_LEVEL_BUNDLES) {
      const visualDef = LEVEL_VISUAL_DEFS.find((v) => v.id === bundle.level.id);
      expect(visualDef, `Missing visualDef for ${bundle.level.id}`).toBeDefined();

      const logicObjIds = bundle.level.objects.map((o) => o.id);
      for (const obj of bundle.level.objects) {
        const visObj = visualDef!.objects.find((v) => v.id === obj.id);
        expect(visObj, `Missing visual object ${obj.id} in ${bundle.level.id}`).toBeDefined();
        expect(visObj?.position).toEqual(obj.position);
      }

      for (const well of bundle.level.energyWells) {
        const visWell = visualDef!.objects.find(
          (v) => v.id === well.id && v.type === 'ENERGY_WELL',
        );
        expect(visWell, `Missing visual energy well ${well.id} in ${bundle.level.id}`).toBeDefined();
        expect(visWell?.position).toEqual(well.position);
        expect(logicObjIds).not.toContain(well.id);
      }
    }
  });

  it('enforces strictly 6 playable levels by default and keeps Levels 7–25 + tampered saves locked', () => {
    const releaseEngine = createTimeThiefEngine({
      clock: createStepClock(10_000, 250),
      enableTutorial: false,
      enforceInteractionRange: true,
    });

    const first6 = CAMPAIGN_LEVEL_BUNDLES.slice(0, 6);
    for (const bundle of first6) {
      const startRes = releaseEngine.startLevel(bundle.level.id);
      expect(startRes.rejectedReason, `startLevel(${bundle.level.id})`).toBeUndefined();
      const solved = runSteps(releaseEngine, LEVEL_SOLUTIONS[bundle.level.id]!);
      expect(solved.level.puzzle.status).toBe('SOLVED');
    }

    const afterLevel6 = releaseEngine.getState();
    expect(afterLevel6.worldProgress.totalCompletedLevels).toBe(6);
    expect(afterLevel6.worldProgress.levels['silent-streets']?.status).toBe('COMPLETED');
    expect(afterLevel6.worldProgress.levels['powerless']?.status).toBe('LOCKED');
    expect(afterLevel6.worldProgress.levels['last-second']?.status).toBe('LOCKED');
    expect(afterLevel6.worldProgress.worlds['world-3'].status).toBe('LOCKED');
    expect(releaseEngine.startLevel('powerless').rejectedReason).toBe('LEVEL_LOCKED');
    expect(releaseEngine.startLevel('last-second').rejectedReason).toBe('LEVEL_LOCKED');

    const archiveEngine = createTimeThiefEngine({
      enableTutorial: false,
      enforceInteractionRange: false,
      allowUnreleasedCampaign: true,
    });
    for (const bundle of CAMPAIGN_LEVEL_BUNDLES.slice(0, 7)) {
      archiveEngine.startLevel(bundle.level.id);
      runSteps(archiveEngine, LEVEL_SOLUTIONS[bundle.level.id]!);
    }
    const legacySave = archiveEngine.exportSaveData();
    const loadRes = releaseEngine.loadSaveData(legacySave);
    expect(loadRes.rejectedReason).toBeUndefined();
    expect(loadRes.state.worldProgress.levels['silent-streets']?.status).toBe('COMPLETED');
    expect(loadRes.state.worldProgress.levels['powerless']?.status).toBe('LOCKED');
    expect(loadRes.state.worldProgress.levels['collapsed-tower']?.status).toBe('LOCKED');
    expect(loadRes.state.level.levelNumber).toBeLessThanOrEqual(6);
    expect(releaseEngine.startLevel('powerless').rejectedReason).toBe('LEVEL_LOCKED');
  });

  it('plays and completes all 25 levels sequentially from World 1 to World 5 finale with interaction range enforced', () => {
    const engine = createTimeThiefEngine({
      clock: createStepClock(10_000, 250),
      enableTutorial: false,
      enforceInteractionRange: true,
      allowUnreleasedCampaign: true,
    });

    // Level 2 starts locked before Level 1 clears
    expect(engine.startLevel('forgotten-gate').rejectedReason).toBe('LEVEL_LOCKED');

    for (let index = 0; index < CAMPAIGN_LEVEL_BUNDLES.length; index += 1) {
      const bundle = CAMPAIGN_LEVEL_BUNDLES[index]!;
      const levelId = bundle.level.id;
      const startRes = engine.startLevel(levelId);
      expect(startRes.rejectedReason, `startLevel(${levelId})`).toBeUndefined();
      expect(startRes.state.level.levelId).toBe(levelId);

      const steps = LEVEL_SOLUTIONS[levelId];
      expect(steps, `Missing solution steps for ${levelId}`).toBeDefined();

      const finalState = runSteps(engine, steps!);
      expect(finalState.level.puzzle.status).toBe('SOLVED');
      expect(finalState.completionInfo?.levelId).toBe(levelId);
      expect(finalState.completionInfo?.starsEarned).toBeGreaterThanOrEqual(1);

      if (levelId === 'last-second') {
        expect(finalState.screen).toBe('ENDING');
        expect(finalState.selectedEnding).toBe('RESTORE_TIME');
        expect(finalState.worldProgress.collectedFragments).toEqual([
          ...CHRONO_FRAGMENT_IDS,
        ]);
        expect(finalState.worldProgress.totalCompletedLevels).toBe(25);
        expect(finalState.worldProgress.overallCompletionPercentage).toBe(100);
      } else if (bundle.level.levelNumber % 5 === 0) {
        expect(finalState.screen).toBe('WORLD_COMPLETED');
      } else {
        expect(finalState.screen).toBe('COMPLETED');
      }
    }
  });

  it.each(ENDING_IDS)(
    'supports selecting Level 25 ending %s cleanly after all fragments converge',
    (endingId) => {
      const engine = createTimeThiefEngine({
        clock: createStepClock(20_000, 100),
        enableTutorial: false,
        enforceInteractionRange: false,
        allowUnreleasedCampaign: true,
      });

      // Solve sequentially (mock progression save up to Level 25) or play 1..24?
      // Export save from MVP engine? No, unlock via fast sequential solve:
      for (const bundle of CAMPAIGN_LEVEL_BUNDLES) {
        if (bundle.level.id === 'last-second') break;
        engine.startLevel(bundle.level.id);
        runSteps(engine, LEVEL_SOLUTIONS[bundle.level.id]!);
      }

      engine.startLevel('last-second');
      // Premature ending choice rejected safely
      expect(engine.selectEnding(endingId).rejectedReason).toBe('ENDING_NOT_AVAILABLE');

      const convergeSteps = LEVEL_SOLUTIONS['last-second']!.slice(0, -1);
      runSteps(engine, convergeSteps);

      // Activating master-chrono-core directly also requires ending choice
      expect(engine.activateAnchor('master-chrono-core').rejectedReason).toBe(
        'ENDING_NOT_AVAILABLE',
      );

      const endingRes = engine.selectEnding(endingId);
      expect(endingRes.rejectedReason).toBeUndefined();
      expect(endingRes.state.screen).toBe('ENDING');
      expect(endingRes.state.selectedEnding).toBe(endingId);
      expect(endingRes.state.completionInfo?.endingSelected).toBe(endingId);
      expect(endingRes.events.some((e) => e.type === 'ENDING_SELECTED')).toBe(true);
    },
  );

  it('allows triggering Level 25 endings physically via ending pedestals in FUTURE (2126)', () => {
    const engine = createTimeThiefEngine({
      enableTutorial: false,
      enforceInteractionRange: true,
      allowUnreleasedCampaign: true,
    });
    for (const bundle of CAMPAIGN_LEVEL_BUNDLES) {
      if (bundle.level.id === MVP_LEVEL_ID || bundle.level.id !== 'last-second') {
        engine.startLevel(bundle.level.id);
        runSteps(engine, LEVEL_SOLUTIONS[bundle.level.id]!);
      }
    }
    engine.startLevel('last-second');
    runSteps(engine, LEVEL_SOLUTIONS['last-second']!.slice(0, -1));
    moveNear(engine, 'ending-destroy');
    const res = engine.activateAnchor('ending-destroy');
    expect(res.rejectedReason).toBeUndefined();
    expect(res.state.screen).toBe('ENDING');
    expect(res.state.selectedEnding).toBe('DESTROY_CORE');
  });
});
