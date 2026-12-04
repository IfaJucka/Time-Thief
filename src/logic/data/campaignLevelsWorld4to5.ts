/**
 * Pure TypeScript LevelDataBundle definitions for Worlds 4–5 (Levels 16–25).
 * Includes Level 25 (`last-second`) and the canonical 3 ending definitions.
 */

import {
  CHRONO_FRAGMENT_IDS,
  ENDING_IDS,
  TIMELINE_ERAS,
  WORLD_IDS,
} from '../../shared';
import type { EndingId, EndingOption } from '../../shared';
import type { LevelDataBundle } from '../puzzle/objectStateEngine';
import {
  buildChronoAnchorSpec,
  createCampaignBundle,
  depletedSpec,
  extractTransition,
  inertSpec,
  objRule,
  sourceSpec,
  targetSpec,
  transferTransition,
  worldReward,
} from './campaignLevelBuilders';

export const LEVEL_25_ENDING_OPTIONS: readonly EndingOption[] = [
  {
    id: ENDING_IDS[0],
    title: 'Ending A — Restore Time',
    description:
      'Return all stolen years to their rightful centuries, sealing the Chrono Core and healing every fractured world.',
    pedestalObjectId: 'ending-restore',
  },
  {
    id: ENDING_IDS[1],
    title: 'Ending B — Rewrite Time',
    description:
      'Wield the reunited Chrono Core to weave a bold new timeline where the fallen kingdoms never succumbed.',
    pedestalObjectId: 'ending-rewrite',
  },
  {
    id: ENDING_IDS[2],
    title: 'Ending C — Destroy the Core',
    description:
      'Shatter the Chrono Core permanently so no machine or mortal can ever bend history again.',
    pedestalObjectId: 'ending-destroy',
  },
] as const;

export const PEDESTAL_TO_ENDING: Readonly<Record<string, EndingId>> = {
  'ending-restore': 'RESTORE_TIME',
  'ending-rewrite': 'REWRITE_TIME',
  'ending-destroy': 'DESTROY_CORE',
};

// ============================================================================
// WORLD 4 — THE FUTURE COLLAPSE (Levels 16–20)
// ============================================================================

export const LEVEL_16_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'broken-future',
  levelNumber: 16,
  worldNumber: 4,
  name: 'The Broken Future',
  description:
    'Power a mid-century skybridge connector and align futuristic hover platforms across the cyber abyss.',
  difficulty: 'MEDIUM',
  startingTimeline: TIMELINE_ERAS.FUTURE,
  playerSpawn: { x: -13, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'relay-battery-1920',
      name: '1920 Relay Dynamo',
      type: 'MECHANISM',
      position: { x: -10, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec('LIVE_DYNAMO', 'Early steel foundation dynamo holding Energy Time.', 'ENERGY_TIME'),
        PRESENT: inertSpec('BURNT_COIL', 'Depleted dynamo frame.'),
        FUTURE: inertSpec('SCRAPPED_UNIT', 'Rusted cyber pedestal.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Foundation dynamo depleted.') } },
    },
    {
      id: 'skybridge-connector',
      name: 'Skybridge Connector',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('STEEL_PIER', 'Construction pier over empty ravine.', { isSolid: false }),
        PRESENT: targetSpec('UNPOWERED_CATWALK', 'Mid-tier construction catwalk missing relay power.', 'ENERGY_TIME', {
          isSolid: false,
        }),
        FUTURE: inertSpec('FLICKERING_GAP', 'Hologram bridge flickers uncontrollably.', { isSolid: false }),
      },
      catalog: {
        PRESENT: {
          CATWALK_ONLINE: inertSpec('CATWALK_ONLINE', 'Construction skybridge locks across the chasm.', {
            isSolid: false,
            isWalkable: true,
          }),
        },
        FUTURE: {
          SKYBRIDGE_STABLE: inertSpec(
            'SKYBRIDGE_STABLE',
            'Hard-light skybridge stabilizes cleanly over the Future abyss!',
            { isSolid: false, isWalkable: true },
          ),
        },
      },
    },
    {
      id: 'platform-switch-a',
      name: 'Platform Switch Alpha',
      type: 'MECHANISM',
      position: { x: -4, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('CONDUIT_POST', '1920 survey beacon.'),
        PRESENT: inertSpec('LOCKED_SWITCH_A', 'Awaiting Skybridge Connector power.'),
        FUTURE: inertSpec('ALIGNED_PYLON', 'Synchronizing with East Switch.'),
      },
      catalog: {
        PRESENT: {
          CHARGED_SWITCH_A: sourceSpec(
            'CHARGED_SWITCH_A',
            'Energized switch holding Temporal Essence for the East Spire switch.',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_SWITCH_A: depletedSpec('Temporal Essence transmitted across the skybridge.'),
        },
      },
    },
    {
      id: 'platform-switch-b',
      name: 'Platform Switch Beta',
      type: 'MECHANISM',
      position: { x: 6, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('EAST_MARKER', 'Construction boundary post.'),
        PRESENT: inertSpec('UNLINKED_SWITCH_B', 'Across the catwalk waiting for alignment.'),
        FUTURE: targetSpec(
          'DRIFTING_SWITCH_B',
          'Central spire node awaiting Switch Alpha resonance.',
          'TEMPORAL_ESSENCE',
          { isSolid: true },
        ),
      },
      catalog: {
        FUTURE: {
          SPIRE_ALIGNED: inertSpec('SPIRE_ALIGNED', 'Floating spire platforms lock horizontally!'),
        },
      },
    },
    buildChronoAnchorSpec({ x: 11, y: 0, z: 0 }),
  ],
  actionTransitions: [
    extractTransition('relay-battery-1920', 'PAST', 'DEPLETED'),
    transferTransition('skybridge-connector', 'PRESENT', 'CATWALK_ONLINE'),
    extractTransition('platform-switch-a', 'PRESENT', 'DISCHARGED_SWITCH_A'),
    transferTransition('platform-switch-b', 'FUTURE', 'SPIRE_ALIGNED'),
  ],
  causalRules: [
    {
      id: 'l16-skybridge-future',
      triggerObjectId: 'skybridge-connector',
      triggerEra: 'PRESENT',
      requiredStateKey: 'CATWALK_ONLINE',
      targetObjectId: 'skybridge-connector',
      targetEra: 'FUTURE',
      nextStateKey: 'SKYBRIDGE_STABLE',
      summary: 'Powered catwalk locks the 2126 hard-light skybridge.',
    },
    {
      id: 'l16-switch-a-charge',
      triggerObjectId: 'skybridge-connector',
      triggerEra: 'PRESENT',
      requiredStateKey: 'CATWALK_ONLINE',
      targetObjectId: 'platform-switch-a',
      targetEra: 'PRESENT',
      nextStateKey: 'CHARGED_SWITCH_A',
      summary: 'Powered connector charges Platform Switch Alpha.',
    },
  ],
  objectives: [
    objRule('obj-skybridge', 'Restore Skybridge Connector in PRESENT (2026) via 1920 Relay.', 'FUTURE', 'skybridge-connector', 'SKYBRIDGE_STABLE', 1),
    objRule('obj-spire-switch', 'Transfer Switch Alpha charge into Switch Beta in FUTURE (2126).', 'FUTURE', 'platform-switch-b', 'SPIRE_ALIGNED', 2),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-skybridge', 'obj-spire-switch'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('gravity-lost', 'First future power node secured; entering anti-gravity sector.'),
});

export const LEVEL_17_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'gravity-lost',
  levelNumber: 17,
  worldNumber: 4,
  name: 'Gravity Lost',
  description:
    'Transfer stability from the 1920 East Stabilizer to the broken Center Stabilizer, then lock the West ring in sequence.',
  difficulty: 'MEDIUM_HARD',
  startingTimeline: TIMELINE_ERAS.PRESENT,
  playerSpawn: { x: -13, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'stabilizer-east',
      name: 'East Gravity Stabilizer',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec('GROUNDED_PROTOTYPE', 'Solid 1920 gyro-stabilizer running steadily.', 'MECHANICAL_TIME'),
        PRESENT: inertSpec('SHIFTED_GYRO', 'Anchored unit holding reserve weight.'),
        FUTURE: inertSpec('STEADY_EAST', 'East gyro locks cleanly.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Gyro stability drawn into Chrono Core.') } },
    },
    {
      id: 'stabilizer-center',
      name: 'Center Gravity Stabilizer',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('BASE_MOUNT', 'Concrete pit mount.', { isSolid: false }),
        PRESENT: targetSpec(
          'FRACTURED_GYRO',
          'Drifting central gravity pad awaiting Mechanical Time.',
          'MECHANICAL_TIME',
          { isSolid: false },
        ),
        FUTURE: inertSpec('DRIFTING_PAD', 'Unanchored platforms float out of reach.', { isSolid: false }),
      },
      catalog: {
        PRESENT: {
          CENTER_LOCKED: inertSpec('CENTER_LOCKED', 'Central gravity deck settles horizontally!', {
            isSolid: false,
            isWalkable: true,
          }),
        },
        FUTURE: {
          HARMONIC_STAIR: sourceSpec(
            'HARMONIC_STAIR',
            'Center stabilizer carries surplus gravity pulse ready for West Stabilizer.',
            'TEMPORAL_ESSENCE',
            { isSolid: false, isWalkable: true },
          ),
          DISCHARGED_STAIR: inertSpec(
            'DISCHARGED_STAIR',
            'Stabilized floating steps bridge all the way to the West ring!',
            { isSolid: false, isWalkable: true },
          ),
        },
      },
    },
    {
      id: 'stabilizer-west',
      name: 'West Gravity Stabilizer',
      type: 'MECHANISM',
      position: { x: 6, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('WEST_SOCKET', 'Empty gyro anchor.'),
        PRESENT: inertSpec('LOCKED_WEST', 'Awaiting Center Stabilizer harmonic sync.'),
        FUTURE: targetSpec(
          'UNSYNCED_WEST',
          'Final gravity ring awaiting Temporal Essence synchronization.',
          'TEMPORAL_ESSENCE',
          { isSolid: true },
        ),
      },
      catalog: {
        FUTURE: {
          GRAVITY_LOCKED: inertSpec(
            'GRAVITY_LOCKED',
            'All three gravity bays align into a level path to the control room!',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 11, y: 0, z: 0 }),
  ],
  actionTransitions: [
    extractTransition('stabilizer-east', 'PAST', 'DEPLETED'),
    transferTransition('stabilizer-center', 'PRESENT', 'CENTER_LOCKED'),
    extractTransition('stabilizer-center', 'FUTURE', 'DISCHARGED_STAIR'),
    transferTransition('stabilizer-west', 'FUTURE', 'GRAVITY_LOCKED'),
  ],
  causalRules: [
    {
      id: 'l17-center-future',
      triggerObjectId: 'stabilizer-center',
      triggerEra: 'PRESENT',
      requiredStateKey: 'CENTER_LOCKED',
      targetObjectId: 'stabilizer-center',
      targetEra: 'FUTURE',
      nextStateKey: 'HARMONIC_STAIR',
      summary: 'Locked Center Stabilizer radiates sync resonance in 2126.',
    },
  ],
  objectives: [
    objRule('obj-stab-center', 'Restore Center Gravity Stabilizer in PRESENT (2026).', 'PRESENT', 'stabilizer-center', 'CENTER_LOCKED', 1),
    objRule('obj-stab-west', 'Sync West Gravity Stabilizer in FUTURE (2126).', 'FUTURE', 'stabilizer-west', 'GRAVITY_LOCKED', 2),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-stab-center', 'obj-stab-west'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('machine-awakens', 'Anti-gravity sector stabilized.'),
});

export const LEVEL_18_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'machine-awakens',
  levelNumber: 18,
  worldNumber: 4,
  name: 'The Machine Awakens',
  description:
    'Exploit each era vulnerability across the Past, Present, and Future shield pylons to shut down the time siphon.',
  difficulty: 'HARD',
  startingTimeline: TIMELINE_ERAS.FUTURE,
  playerSpawn: { x: -13, y: 0, z: 4 },
  objects: [
    {
      id: 'coolant-manifold',
      name: 'Coolant Manifold',
      type: 'MECHANISM',
      position: { x: -10, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec('PRESSURIZED_MANIFOLD', '1920 thermal loop teeming with Energy Time.', 'ENERGY_TIME'),
        PRESENT: inertSpec('DRAINED_PIPE', 'Dry manifold tubing.'),
        FUTURE: inertSpec('CRUSHED_PIPE', 'Melted conduit.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Manifold coolant surge extracted.') } },
    },
    {
      id: 'past-shield-pylon',
      name: 'Past Shield Pylon',
      type: 'MECHANISM',
      position: { x: -5, y: 0, z: -4 },
      initial: {
        PAST: targetSpec(
          'EXPOSED_VALVE',
          '1920 prototype pylon — overload it with Energy Time to drop Shield #1!',
          'ENERGY_TIME',
          { isSolid: true },
        ),
        PRESENT: inertSpec('SHIELD_1_ON', 'Protected behind temporal lattice.'),
        FUTURE: inertSpec('SHIELD_1_ON', 'High-output siphon shield.'),
      },
      catalog: {
        PAST: { SHIELD_1_DISABLED: inertSpec('SHIELD_1_DISABLED', 'Shield #1 collapses cleanly — Energy Well revealed!') },
        PRESENT: { SHIELD_1_OFF: inertSpec('SHIELD_1_OFF', 'First siphon ring darkens in 2026.') },
      },
    },
    {
      id: 'harmonic-dampener',
      name: 'Harmonic Dampener',
      type: 'MECHANISM',
      position: { x: -4, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('EARLY_COIL', 'Unwound copper assembly.'),
        PRESENT: inertSpec('SEALED_DAMPENER', 'Protected until Past Shield #1 drops.'),
        FUTURE: inertSpec('FRIED_DAMPENER', 'Charred fins.'),
      },
      catalog: {
        PRESENT: {
          EXPOSED_DAMPENER: sourceSpec(
            'EXPOSED_DAMPENER',
            'Fuse bay exposed — extract Energy Time to disrupt Present Shield #2!',
            'ENERGY_TIME',
          ),
          DEPLETED: depletedSpec('Dampener energy harvested.'),
        },
      },
    },
    {
      id: 'present-shield-pylon',
      name: 'Present Shield Pylon',
      type: 'MECHANISM',
      position: { x: 2, y: 0, z: -4 },
      initial: {
        PAST: inertSpec('BLUEPRINT_PYLON', 'Early wiring loom.'),
        PRESENT: inertSpec('PROTECTED_PYLON_2', 'Requires Shield #1 offline first.'),
        FUTURE: inertSpec('SHIELD_2_ON', 'Siphoning power.'),
      },
      catalog: {
        PRESENT: {
          VULNERABLE_PYLON_2: targetSpec('VULNERABLE_PYLON_2', 'Fuse panel exposed — overload Shield #2!', 'ENERGY_TIME', {
            isSolid: true,
          }),
          SHIELD_2_DISABLED: inertSpec('SHIELD_2_DISABLED', 'Shield #2 drops into shutdown!'),
        },
      },
    },
    {
      id: 'future-shield-pylon',
      name: 'Future Shield Pylon',
      type: 'MECHANISM',
      position: { x: 3, y: 0, z: 4 },
      initial: {
        PAST: inertSpec('FUTURE_PEDESTAL', 'Unbuilt spire socket.'),
        PRESENT: inertSpec('STAGING_SPIRE', 'Waiting for Shield #2 neutralization.'),
        FUTURE: inertSpec('SHIELD_3_ACTIVE', 'Immune until Past & Present shields drop.'),
      },
      catalog: {
        FUTURE: {
          MAINTENANCE_MODE: sourceSpec(
            'MAINTENANCE_MODE',
            'Shield #3 drops to maintenance — extract core pulse to shut down Machine!',
            'TEMPORAL_ESSENCE',
          ),
          SHIELD_3_DISABLED: depletedSpec('Shield #3 completely discharged!'),
        },
      },
    },
    {
      id: 'machine-control-panel',
      name: 'Siphon Control Panel',
      type: 'MECHANISM',
      position: { x: 8, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('LOCKED_TERMINAL', 'Inaccessible siphon housing.'),
        PRESENT: inertSpec('SHIELDED_CONSOLE', 'Barred behind twin temporal shields.'),
        FUTURE: inertSpec('ARMORED_CONSOLE', 'Awaits all three shields disabled.'),
      },
      catalog: {
        FUTURE: {
          UNSHIELDED_PANEL: targetSpec(
            'UNSHIELDED_PANEL',
            'Siphon shields down! Transfer Temporal Essence to shut down the Machine!',
            'TEMPORAL_ESSENCE',
            { isSolid: true },
          ),
          MACHINE_OFFLINE: inertSpec(
            'MACHINE_OFFLINE',
            'Autonomous time siphon halts — resonating faintly with your Chrono Core.',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 12, y: 0, z: 0 }),
  ],
  energyWells: [
    {
      id: 'chrono-energy-well',
      era: 'PRESENT',
      position: { x: -1, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-shield-1',
    },
  ],
  actionTransitions: [
    extractTransition('coolant-manifold', 'PAST', 'DEPLETED'),
    transferTransition('past-shield-pylon', 'PAST', 'SHIELD_1_DISABLED'),
    extractTransition('harmonic-dampener', 'PRESENT', 'DEPLETED'),
    transferTransition('present-shield-pylon', 'PRESENT', 'SHIELD_2_DISABLED'),
    extractTransition('future-shield-pylon', 'FUTURE', 'SHIELD_3_DISABLED'),
    transferTransition('machine-control-panel', 'FUTURE', 'MACHINE_OFFLINE'),
  ],
  causalRules: [
    {
      id: 'l18-s1-present',
      triggerObjectId: 'past-shield-pylon',
      triggerEra: 'PAST',
      requiredStateKey: 'SHIELD_1_DISABLED',
      targetObjectId: 'past-shield-pylon',
      targetEra: 'PRESENT',
      nextStateKey: 'SHIELD_1_OFF',
      summary: 'Dropping 1920 Shield #1 disables it in 2026.',
    },
    {
      id: 'l18-dampener-unlock',
      triggerObjectId: 'past-shield-pylon',
      triggerEra: 'PRESENT',
      requiredStateKey: 'SHIELD_1_OFF',
      targetObjectId: 'harmonic-dampener',
      targetEra: 'PRESENT',
      nextStateKey: 'EXPOSED_DAMPENER',
      summary: 'Shield #1 failure opens the Harmonic Dampener.',
    },
    {
      id: 'l18-pylon2-unlock',
      triggerObjectId: 'past-shield-pylon',
      triggerEra: 'PRESENT',
      requiredStateKey: 'SHIELD_1_OFF',
      targetObjectId: 'present-shield-pylon',
      targetEra: 'PRESENT',
      nextStateKey: 'VULNERABLE_PYLON_2',
      summary: 'Present Shield Pylon exposes its fuse bay.',
    },
    {
      id: 'l18-pylon3-maint',
      triggerObjectId: 'present-shield-pylon',
      triggerEra: 'PRESENT',
      requiredStateKey: 'SHIELD_2_DISABLED',
      targetObjectId: 'future-shield-pylon',
      targetEra: 'FUTURE',
      nextStateKey: 'MAINTENANCE_MODE',
      summary: 'Shield #3 drops into Future maintenance mode.',
    },
    {
      id: 'l18-panel-unlock',
      triggerObjectId: 'future-shield-pylon',
      triggerEra: 'FUTURE',
      requiredStateKey: 'SHIELD_3_DISABLED',
      targetObjectId: 'machine-control-panel',
      targetEra: 'FUTURE',
      nextStateKey: 'UNSHIELDED_PANEL',
      summary: 'All siphon shields disabled — control console accessible!',
    },
  ],
  objectives: [
    objRule('obj-shield-1', 'Disable Past Shield Pylon in PAST (1920).', 'PAST', 'past-shield-pylon', 'SHIELD_1_DISABLED', 1),
    objRule('obj-shield-2', 'Collect Energy Well and disable Present Shield Pylon in PRESENT (2026).', 'PRESENT', 'present-shield-pylon', 'SHIELD_2_DISABLED', 2),
    objRule('obj-shutdown-machine', 'Discharge Future Shield #3 and shut down Siphon Control Panel in FUTURE (2126).', 'FUTURE', 'machine-control-panel', 'MACHINE_OFFLINE', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-shield-1', 'obj-shield-2', 'obj-shutdown-machine'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('paradox-chamber', 'Resonant log links the Chrono Core directly to the facility.'),
});

export const LEVEL_19_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'paradox-chamber',
  levelNumber: 19,
  worldNumber: 4,
  name: 'The Paradox Chamber',
  description:
    'Link octagonal chamber mechanisms from Past to Present to Future to extend the light bridge across the paradox door.',
  difficulty: 'VERY_HARD',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -13, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'chamber-capacitor',
      name: 'West Vault Capacitor',
      type: 'MECHANISM',
      position: { x: -10, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec('FULL_CAPACITOR', 'Octagonal bronze battery humming in 1920.', 'ENERGY_TIME'),
        PRESENT: inertSpec('DRAINED_CELL', 'Silent vault casing.'),
        FUTURE: inertSpec('RELIC_BOX', 'Fractured pylon.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Capacitor energy stored.') } },
    },
    {
      id: 'past-power-cell',
      name: 'Past Vault Power Cell',
      type: 'MECHANISM',
      position: { x: -6, y: 0, z: 3 },
      initial: {
        PAST: targetSpec('EMPTY_SOCKET', 'Vault conduit awaiting power to wake the Center Vault.', 'ENERGY_TIME', {
          isSolid: true,
        }),
        PRESENT: inertSpec('DEAD_LINE', 'Dark floor conduits.'),
        FUTURE: inertSpec('SEVERED_BUS', 'Inactive paradox line.'),
      },
      catalog: {
        PAST: { CELL_ENERGIZED: inertSpec('CELL_ENERGIZED', 'Conduits flare cyan into 2026 — Well unlocked!') },
        PRESENT: { ACTIVE_LINE: inertSpec('ACTIVE_LINE', 'Center Vault gears hum alive.') },
      },
    },
    {
      id: 'present-gear-rack',
      name: 'Present Center Gear Rack',
      type: 'MECHANISM',
      position: { x: -4, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('UNSET_TRACK', 'Empty concrete trench.'),
        PRESENT: inertSpec('UNPOWERED_RACK', 'Waiting for 1920 Power Cell charge.'),
        FUTURE: inertSpec('LOCKED_EMITTER_FEED', 'Silent track.'),
      },
      catalog: {
        PRESENT: {
          ENGAGED_RACK: sourceSpec(
            'ENGAGED_RACK',
            'Gear rack spins cleanly, holding Temporal Essence for the Future Bridge Emitter!',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_RACK: depletedSpec('Synchronization wave sent to Future Bridge Emitter.'),
        },
      },
    },
    {
      id: 'future-bridge-emitter',
      name: 'Future Bridge Emitter',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('VOID_GAP', 'Paradox door chasm.', { isSolid: false }),
        PRESENT: inertSpec('INACTIVE_EMITTER', 'Unpowered prism emitter across the chasm.', {
          isSolid: false,
        }),
        FUTURE: targetSpec(
          'DARK_EMITTER',
          'Prism bridge emitter awaiting Present Gear Rack resonance.',
          'TEMPORAL_ESSENCE',
          { isSolid: false },
        ),
      },
      catalog: {
        FUTURE: {
          LIGHT_BRIDGE_ONLINE: inertSpec(
            'LIGHT_BRIDGE_ONLINE',
            'Purple-cyan light bridge links all three chambers!',
            { isSolid: false, isWalkable: true },
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 10, y: 0, z: 0 }),
  ],
  energyWells: [
    {
      id: 'chrono-energy-well',
      era: 'PRESENT',
      position: { x: -3, y: 0, z: -5 },
      unlockRequirementObjectiveId: 'obj-past-cell',
    },
  ],
  actionTransitions: [
    extractTransition('chamber-capacitor', 'PAST', 'DEPLETED'),
    transferTransition('past-power-cell', 'PAST', 'CELL_ENERGIZED'),
    extractTransition('present-gear-rack', 'PRESENT', 'DISCHARGED_RACK'),
    transferTransition('future-bridge-emitter', 'FUTURE', 'LIGHT_BRIDGE_ONLINE'),
  ],
  causalRules: [
    {
      id: 'l19-line-present',
      triggerObjectId: 'past-power-cell',
      triggerEra: 'PAST',
      requiredStateKey: 'CELL_ENERGIZED',
      targetObjectId: 'past-power-cell',
      targetEra: 'PRESENT',
      nextStateKey: 'ACTIVE_LINE',
      summary: 'Energized 1920 vault wakes Center Vault lines in 2026.',
    },
    {
      id: 'l19-rack-charge',
      triggerObjectId: 'past-power-cell',
      triggerEra: 'PRESENT',
      requiredStateKey: 'ACTIVE_LINE',
      targetObjectId: 'present-gear-rack',
      targetEra: 'PRESENT',
      nextStateKey: 'ENGAGED_RACK',
      summary: 'Active line engages the Present Gear Rack.',
    },
  ],
  objectives: [
    objRule('obj-past-cell', 'Power Past Vault Power Cell in PAST (1920).', 'PAST', 'past-power-cell', 'CELL_ENERGIZED', 1),
    objRule('obj-light-bridge', 'Collect Energy Well, draw Present Gear Rack charge, and activate Future Bridge Emitter in FUTURE (2126).', 'FUTURE', 'future-bridge-emitter', 'LIGHT_BRIDGE_ONLINE', 2),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-past-cell', 'obj-light-bridge'],
    requiresOrderedObjectives: true,
  },
  starThresholds: { threeStarMinEnergy: 50, twoStarMinEnergy: 25 },
  reward: worldReward('end-of-tomorrow', 'Central paradox door opens into the primary collapse chamber.'),
});

export const LEVEL_20_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'end-of-tomorrow',
  levelNumber: 20,
  worldNumber: 4,
  name: 'The End of Tomorrow',
  description:
    'Fortify the collapse anchor in 1920, balance the stabilizer array in 2026, and trigger Future override to recover Chrono Fragment 4.',
  difficulty: 'EXTREME',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -13, y: 0, z: 4 },
  objects: [
    {
      id: 'origin-turbine',
      name: 'Origin Prototype Turbine',
      type: 'MECHANISM',
      position: { x: -10, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec('SPINNING_ORIGIN', 'Original foundation turbine brimming with Mechanical Time.', 'MECHANICAL_TIME'),
        PRESENT: inertSpec('SHEARED_ROTOR', 'Split turbine housing.'),
        FUTURE: inertSpec('MELTED_ROTOR', 'Deformed titanium blades.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Turbine torque captured.') } },
    },
    {
      id: 'containment-anchor',
      name: 'Collapse Containment Anchor',
      type: 'MECHANISM',
      position: { x: -5, y: 0, z: -2 },
      initial: {
        PAST: targetSpec('UNANCHORED_RING', 'Early collapse chamber pylon cracking under shear stress.', 'MECHANICAL_TIME', {
          isSolid: true,
        }),
        PRESENT: inertSpec('BUCKLING_FRAME', 'Runaway tremor destabilizes array.'),
        FUTURE: inertSpec('FRACTURED_SPIRE', 'Temporal lightning sparks wild.'),
      },
      catalog: {
        PAST: { ANCHORED_1920: inertSpec('ANCHORED_1920', 'Pylon bolted cleanly into bedrock — Well revealed!') },
        PRESENT: { STABLE_FOUNDATION: inertSpec('STABLE_FOUNDATION', 'Stabilized bedrock holds tremor free.') },
      },
    },
    {
      id: 'flux-coupler',
      name: '1920 Flux Coupler',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('LIVE_COUPLER', 'Pristine copper coupler radiating Energy Time.', 'ENERGY_TIME'),
        PRESENT: inertSpec('ARCS_BROKEN', 'Melted insulators.'),
        FUTURE: inertSpec('DUST_COIL', 'Empty coil cradle.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Coupler flux extracted.') } },
    },
    {
      id: 'stabilizer-array',
      name: '2026 Stabilizer Array',
      type: 'MECHANISM',
      position: { x: 2, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('BASE_BUS', 'Heavy floor conduit.'),
        PRESENT: inertSpec('UNSTABLE_ARRAY', 'Requires fortified 1920 Containment Anchor first.'),
        FUTURE: inertSpec('FEEDBACK_LOOP', 'Purple arcs crackle wildly.'),
      },
      catalog: {
        PRESENT: {
          READY_ARRAY: targetSpec('READY_ARRAY', 'Bay steady — inject Energy Time from Flux Coupler!', 'ENERGY_TIME', {
            isSolid: true,
          }),
          ARRAY_SYNCHRONIZED: inertSpec('ARRAY_SYNCHRONIZED', 'Timeline tremors subside into steady cadence!'),
        },
        FUTURE: {
          OVERRIDE_KEY: sourceSpec(
            'OVERRIDE_KEY',
            'Synchronized array yields Temporal Essence for Collapse Override!',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_KEY: depletedSpec('Override key transferred to Collapse Console.'),
        },
      },
    },
    {
      id: 'collapse-override-console',
      name: 'Collapse Override Console',
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: 2 },
      initial: {
        PAST: inertSpec('EMPTY_DAIS', 'Future console pedestal.'),
        PRESENT: inertSpec('DORMANT_CONSOLE', 'Awaiting array alignment.'),
        FUTURE: inertSpec('LOCKED_OVERRIDE', 'Core lightning blocks override.'),
      },
      catalog: {
        FUTURE: {
          READY_OVERRIDE: targetSpec(
            'READY_OVERRIDE',
            'Channel Temporal Essence to power down the Collapse Machine!',
            'TEMPORAL_ESSENCE',
            { isSolid: true },
          ),
          ENGINE_SHUTDOWN: inertSpec(
            'ENGINE_SHUTDOWN',
            'Collapse Machine powers down — Chrono Fragment #4 breaks free!',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 11, y: 0, z: 0 }),
  ],
  energyWells: [
    {
      id: 'chrono-energy-well',
      era: 'PRESENT',
      position: { x: -2, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-anchor-1920',
    },
  ],
  actionTransitions: [
    extractTransition('origin-turbine', 'PAST', 'DEPLETED'),
    transferTransition('containment-anchor', 'PAST', 'ANCHORED_1920'),
    extractTransition('flux-coupler', 'PAST', 'DEPLETED'),
    transferTransition('stabilizer-array', 'PRESENT', 'ARRAY_SYNCHRONIZED'),
    extractTransition('stabilizer-array', 'FUTURE', 'DISCHARGED_KEY'),
    transferTransition('collapse-override-console', 'FUTURE', 'ENGINE_SHUTDOWN'),
  ],
  causalRules: [
    {
      id: 'l20-anchor-present',
      triggerObjectId: 'containment-anchor',
      triggerEra: 'PAST',
      requiredStateKey: 'ANCHORED_1920',
      targetObjectId: 'containment-anchor',
      targetEra: 'PRESENT',
      nextStateKey: 'STABLE_FOUNDATION',
      summary: 'Fortified 1920 anchor stabilizes 2026 floor tremors.',
    },
    {
      id: 'l20-array-unlock',
      triggerObjectId: 'containment-anchor',
      triggerEra: 'PRESENT',
      requiredStateKey: 'STABLE_FOUNDATION',
      targetObjectId: 'stabilizer-array',
      targetEra: 'PRESENT',
      nextStateKey: 'READY_ARRAY',
      summary: 'Calm chamber lets Stabilizer Array accept flux.',
    },
    {
      id: 'l20-override-key',
      triggerObjectId: 'stabilizer-array',
      triggerEra: 'PRESENT',
      requiredStateKey: 'ARRAY_SYNCHRONIZED',
      targetObjectId: 'stabilizer-array',
      targetEra: 'FUTURE',
      nextStateKey: 'OVERRIDE_KEY',
      summary: 'Synchronized array primes the Future override pulse.',
    },
    {
      id: 'l20-console-unlock',
      triggerObjectId: 'stabilizer-array',
      triggerEra: 'FUTURE',
      requiredStateKey: 'OVERRIDE_KEY',
      targetObjectId: 'collapse-override-console',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_OVERRIDE',
      summary: 'Collapse Override Console awaits final essence transfer.',
    },
  ],
  objectives: [
    objRule('obj-anchor-1920', 'Fortify Containment Anchor in PAST (1920).', 'PAST', 'containment-anchor', 'ANCHORED_1920', 1),
    objRule('obj-array-2026', 'Collect Energy Well and synchronize Stabilizer Array in PRESENT (2026).', 'PRESENT', 'stabilizer-array', 'ARRAY_SYNCHRONIZED', 2),
    objRule('obj-override-2126', 'Shut down Collapse Override Console in FUTURE (2126).', 'FUTURE', 'collapse-override-console', 'ENGINE_SHUTDOWN', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-anchor-1920', 'obj-array-2026', 'obj-override-2126'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward(
    'beyond-time',
    'Chrono Fragment #4 recovered — World 5: The Timeless Void unlocked.',
    {
      unlocksWorldId: WORLD_IDS[4],
      chronoFragmentId: CHRONO_FRAGMENT_IDS[3],
    },
  ),
});

// ============================================================================
// WORLD 5 — THE TIMELESS VOID (Levels 21–25)
// ============================================================================

export const LEVEL_21_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'beyond-time',
  levelNumber: 21,
  worldNumber: 5,
  name: 'Beyond Time',
  description:
    'Bridge the floating void islands and align the Past, Present, and Future timeline totems to open the Memory Chamber portal.',
  difficulty: 'MEDIUM_HARD',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -14, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'void-clock-spring',
      name: 'Void Clock Mainspring',
      type: 'MECHANISM',
      position: { x: -10, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec('COILED_SPRING', 'Gigantic brass mainspring floating in golden dusk.', 'MECHANICAL_TIME'),
        PRESENT: inertSpec('UNWOUND_SPRING', 'Slack void spring.'),
        FUTURE: inertSpec('CRYSTAL_SPRING', 'Frozen brass coil.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Mainspring tension harvested.') } },
    },
    {
      id: 'past-symbol-totem',
      name: 'Past Totem (1920)',
      type: 'MECHANISM',
      position: { x: -6, y: 0, z: 4 },
      initial: {
        PAST: inertSpec('PAST_ALTAR', 'Antique gold sun glyph resonating toward Present.'),
        PRESENT: inertSpec('PAST_ECHO', 'Faded gold rune.'),
        FUTURE: inertSpec('LIT_PAST', 'Resonant Past anchor.'),
      },
    },
    {
      id: 'island-core-alpha',
      name: 'Floating Island Core Alpha',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('VOID_GAP', 'Open void chasm between floating clocks.', { isSolid: false }),
        PRESENT: targetSpec(
          'SHATTERED_CORE',
          'Drifting island core awaiting Mechanical Time to form a bridge.',
          'MECHANICAL_TIME',
          { isSolid: false },
        ),
        FUTURE: inertSpec('DISPLACED_VOID', 'Void chasm remains unbridged.', { isSolid: false }),
      },
      catalog: {
        PRESENT: {
          ISLAND_BRIDGED: inertSpec('ISLAND_BRIDGED', 'Clockwork island slides cleanly across the void!', {
            isSolid: false,
            isWalkable: true,
          }),
        },
        FUTURE: {
          COSMIC_BRIDGE: inertSpec(
            'COSMIC_BRIDGE',
            'Purple-gold island bridge holds steady toward the Portal!',
            { isSolid: false, isWalkable: true },
          ),
        },
      },
    },
    {
      id: 'present-symbol-totem',
      name: 'Present Totem (2026)',
      type: 'MECHANISM',
      position: { x: 4, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('DORMANT_TOTEM', 'Awaiting Island Core bridge alignment.'),
        PRESENT: inertSpec('LOCKED_TOTEM', 'Activates once Island Core bridges the gap.'),
        FUTURE: inertSpec('DIM_TOTEM', 'Half-lit cyan glyph.'),
      },
      catalog: {
        PRESENT: {
          ALIGNED_PRESENT_TOTEM: sourceSpec(
            'ALIGNED_PRESENT_TOTEM',
            'Cyan totem hums alive — extract Temporal Essence for the Future Totem!',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_TOTEM: depletedSpec('Resonance sent to Future Symbol Totem.'),
        },
      },
    },
    {
      id: 'future-symbol-totem',
      name: 'Future Totem (2126)',
      type: 'MECHANISM',
      position: { x: 8, y: 0, z: -3 },
      initial: {
        PAST: inertSpec('VOID_MARKER', 'Far rim obelisk.'),
        PRESENT: inertSpec('SILENT_PILLAR', 'Portal ring unlit.'),
        FUTURE: targetSpec(
          'UNLIT_FUTURE_TOTEM',
          'Portal ring totem awaiting Temporal Essence alignment.',
          'TEMPORAL_ESSENCE',
          { isSolid: true },
        ),
      },
      catalog: {
        FUTURE: {
          PORTAL_IGNITED: inertSpec(
            'PORTAL_IGNITED',
            'All three era glyphs shine — Memory Chamber gateway ignites!',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 12, y: 0, z: 0 }),
  ],
  actionTransitions: [
    extractTransition('void-clock-spring', 'PAST', 'DEPLETED'),
    transferTransition('island-core-alpha', 'PRESENT', 'ISLAND_BRIDGED'),
    extractTransition('present-symbol-totem', 'PRESENT', 'DISCHARGED_TOTEM'),
    transferTransition('future-symbol-totem', 'FUTURE', 'PORTAL_IGNITED'),
  ],
  causalRules: [
    {
      id: 'l21-bridge-future',
      triggerObjectId: 'island-core-alpha',
      triggerEra: 'PRESENT',
      requiredStateKey: 'ISLAND_BRIDGED',
      targetObjectId: 'island-core-alpha',
      targetEra: 'FUTURE',
      nextStateKey: 'COSMIC_BRIDGE',
      summary: 'Restored island bridge persists cleanly into 2126.',
    },
    {
      id: 'l21-present-totem',
      triggerObjectId: 'island-core-alpha',
      triggerEra: 'PRESENT',
      requiredStateKey: 'ISLAND_BRIDGED',
      targetObjectId: 'present-symbol-totem',
      targetEra: 'PRESENT',
      nextStateKey: 'ALIGNED_PRESENT_TOTEM',
      summary: 'Bridged island awakens Present Symbol Totem.',
    },
  ],
  objectives: [
    objRule('obj-bridge-void', 'Bridge Floating Island Core Alpha in PRESENT (2026).', 'FUTURE', 'island-core-alpha', 'COSMIC_BRIDGE', 1),
    objRule('obj-ignite-portal', 'Transfer Present Totem resonance into Future Totem in FUTURE (2126).', 'FUTURE', 'future-symbol-totem', 'PORTAL_IGNITED', 2),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-bridge-void', 'obj-ignite-portal'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('fragments-of-memory', 'Gateway into the Memory Chamber opens.'),
});

export const LEVEL_22_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'fragments-of-memory',
  levelNumber: 22,
  worldNumber: 5,
  name: 'Fragments of Memory',
  description:
    'Reconstruct the Kingdom, City, Sunken, and Future memories inside the gallery to reveal who shattered the Chrono Core.',
  difficulty: 'HARD',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -13, y: 0, z: 4 },
  objects: [
    {
      id: 'sunken-coral-memory',
      name: 'Sunken Coral Echo',
      type: 'TREE',
      position: { x: -9, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('CORAL_ECHO', 'Luminous memory coral holding Growth Time.', 'GROWTH_TIME', {
          treeGrowthState: 'MATURE_TREE',
        }),
        PRESENT: inertSpec('CALMED_ECHO', 'Anchored underwater memory.', {
          treeGrowthState: 'MATURE_TREE',
        }),
        FUTURE: inertSpec('MERGED_CORAL', 'Part of unified memory mosaic.', {
          treeGrowthState: 'MATURE_TREE',
        }),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Sunken echo harvested.', { treeGrowthState: 'DEPLETED_TREE' }) } },
    },
    {
      id: 'kingdom-sapling-memory',
      name: 'Kingdom Sapling Echo',
      type: 'TREE',
      position: { x: -5, y: 0, z: -4 },
      initial: {
        PAST: targetSpec('DORMANT_SAPLING_ECHO', 'Echo of the Lost Kingdom valley awaiting growth.', 'GROWTH_TIME', {
          treeGrowthState: 'DORMANT_SEED',
        }),
        PRESENT: inertSpec('FADED_TREE', 'Blurred forest memory.', { treeGrowthState: 'DORMANT_SEED' }),
        FUTURE: inertSpec('FADED_TREE', 'Faint canopy.', { treeGrowthState: 'DORMANT_SEED' }),
      },
      catalog: {
        PAST: {
          KINGDOM_RESTORED: inertSpec(
            'KINGDOM_RESTORED',
            'Kingdom oak memory blooms bright gold — Energy Well materialized!',
            { treeGrowthState: 'MATURE_TREE' },
          ),
        },
      },
    },
    {
      id: 'city-dynamo-memory',
      name: 'Fallen City Dynamo Echo',
      type: 'MECHANISM',
      position: { x: 0, y: 0, z: -3 },
      initial: {
        PAST: inertSpec('DORMANT_ECHO', 'Awaiting Kingdom memory restoration.'),
        PRESENT: inertSpec('STILL_DYNAMO', 'Waiting for Kingdom memory resonance.'),
        FUTURE: inertSpec('SILENT_TURBINE', 'Faint skyline echo.'),
      },
      catalog: {
        PRESENT: {
          ACTIVE_DYNAMO_ECHO: sourceSpec(
            'ACTIVE_DYNAMO_ECHO',
            'City dynamo echoes crisp Energy Time — extract it for the Future Beacon!',
            'ENERGY_TIME',
          ),
          DISCHARGED_DYNAMO: depletedSpec('City echo transferred.'),
        },
      },
    },
    {
      id: 'future-beacon-memory',
      name: 'Future Collapse Beacon Echo',
      type: 'MECHANISM',
      position: { x: 5, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('UNBUILT_ECHO', 'Faint outline.'),
        PRESENT: inertSpec('SILENT_BEACON', 'Dark prism.'),
        FUTURE: targetSpec('DIM_BEACON', 'Collapse spire echo awaiting Energy Time.', 'ENERGY_TIME', {
          isSolid: true,
        }),
      },
      catalog: {
        FUTURE: {
          BEACON_SYNTHESIS_SOURCE: sourceSpec(
            'BEACON_SYNTHESIS_SOURCE',
            'Four-world memory harmonic pulsing — extract Temporal Essence for the Memory Pedestal!',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_BEACON: depletedSpec('Unified memory focused into Memory Core Pedestal.'),
        },
      },
    },
    {
      id: 'memory-core-pedestal',
      name: 'Memory Core Pedestal',
      type: 'MECHANISM',
      position: { x: 8, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('CENTRAL_DAIS', 'Gallery heart.'),
        PRESENT: inertSpec('DAIS_MIRROR', 'Reflecting fragments.'),
        FUTURE: inertSpec('AWAITING_BEACON', 'Unites all memories once Future Beacon activates.'),
      },
      catalog: {
        FUTURE: {
          READY_MEMORY_CORE: targetSpec(
            'READY_MEMORY_CORE',
            'Transfer Temporal Essence to witness the origin memory!',
            'TEMPORAL_ESSENCE',
            { isSolid: true },
          ),
          MEMORY_UNITED: inertSpec(
            'MEMORY_UNITED',
            'Vision clear: your future self fractured the Core across 5 worlds to save time itself!',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 12, y: 0, z: 0 }),
  ],
  energyWells: [
    {
      id: 'chrono-energy-well',
      era: 'PRESENT',
      position: { x: -2, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-mem-kingdom',
    },
  ],
  actionTransitions: [
    extractTransition('sunken-coral-memory', 'PAST', 'DEPLETED'),
    transferTransition('kingdom-sapling-memory', 'PAST', 'KINGDOM_RESTORED'),
    extractTransition('city-dynamo-memory', 'PRESENT', 'DISCHARGED_DYNAMO'),
    transferTransition('future-beacon-memory', 'FUTURE', 'BEACON_SYNTHESIS_SOURCE'),
    extractTransition('future-beacon-memory', 'FUTURE', 'DISCHARGED_BEACON'),
    transferTransition('memory-core-pedestal', 'FUTURE', 'MEMORY_UNITED'),
  ],
  causalRules: [
    {
      id: 'l22-city-unlock',
      triggerObjectId: 'kingdom-sapling-memory',
      triggerEra: 'PAST',
      requiredStateKey: 'KINGDOM_RESTORED',
      targetObjectId: 'city-dynamo-memory',
      targetEra: 'PRESENT',
      nextStateKey: 'ACTIVE_DYNAMO_ECHO',
      summary: 'Restored Kingdom memory wakes the Present City dynamo echo.',
    },
    {
      id: 'l22-pedestal-unlock',
      triggerObjectId: 'future-beacon-memory',
      triggerEra: 'FUTURE',
      requiredStateKey: 'BEACON_SYNTHESIS_SOURCE',
      targetObjectId: 'memory-core-pedestal',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_MEMORY_CORE',
      summary: 'Charged Future Beacon opens the Memory Core Pedestal.',
    },
  ],
  objectives: [
    objRule('obj-mem-kingdom', 'Restore Kingdom Sapling Echo in PAST (1920).', 'PAST', 'kingdom-sapling-memory', 'KINGDOM_RESTORED', 1),
    objRule('obj-mem-future', 'Collect Energy Well, draw City Dynamo Echo, and light Future Beacon in FUTURE (2126).', 'FUTURE', 'future-beacon-memory', 'DISCHARGED_BEACON', 2),
    objRule('obj-mem-unite', 'Unite all memories at Memory Core Pedestal in FUTURE (2126).', 'FUTURE', 'memory-core-pedestal', 'MEMORY_UNITED', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-mem-kingdom', 'obj-mem-future', 'obj-mem-unite'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('infinite-loop', 'Identity of the mysterious architect revealed.'),
});

export const LEVEL_23_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'infinite-loop',
  levelNumber: 23,
  worldNumber: 5,
  name: 'The Infinite Loop',
  description:
    'Break the repeating temporal loop by harmonizing Origin (1920), Nexus (2026), and Horizon (2126) in strict chronological order.',
  difficulty: 'VERY_HARD',
  startingTimeline: TIMELINE_ERAS.PRESENT,
  playerSpawn: { x: -13, y: 0, z: 4 },
  objects: [
    {
      id: 'echo-clue-plaque',
      name: 'Loop Echo Inscription',
      type: 'LANDMARK',
      position: { x: -10, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('PLAQUE_1920', 'Inscription: "Origin first in 1920, Nexus second in 2026, Horizon last in 2126."'),
        PRESENT: inertSpec('PLAQUE_2026', 'Inscription: "Origin first in 1920, Nexus second in 2026, Horizon last in 2126."'),
        FUTURE: inertSpec('PLAQUE_2126', 'Inscription: "The loop shatters only along the forward arrow of time."'),
      },
    },
    {
      id: 'loop-source-clock',
      name: 'Loop Source Clock',
      type: 'MECHANISM',
      position: { x: -7, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec('TICKING_CLOCK', 'Antique regulator ticking steadily in 1920.', 'TEMPORAL_ESSENCE'),
        PRESENT: inertSpec('LOOPING_HANDS', 'Hands snap backward every minute.'),
        FUTURE: inertSpec('FRACTURED_FACE', 'Frozen dial.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Origin chime captured cleanly.') } },
    },
    {
      id: 'pedestal-origin',
      name: 'Pedestal I — Origin (1920)',
      type: 'MECHANISM',
      position: { x: -2, y: 0, z: 3 },
      initial: {
        PAST: targetSpec('UNALIGNED_ORIGIN', 'First loop seal — align Origin chime in PAST (1920).', 'TEMPORAL_ESSENCE', {
          isSolid: true,
        }),
        PRESENT: inertSpec('ECHO_ORIGIN', 'Awaiting 1920 chime.'),
        FUTURE: inertSpec('VOID_ORIGIN', 'Dormant plinth.'),
      },
      catalog: {
        PAST: { ORIGIN_ALIGNED: inertSpec('ORIGIN_ALIGNED', 'Golden chime #1 holds cleanly across timelines!') },
        PRESENT: { LOCKED_1: inertSpec('LOCKED_1', 'Golden seal #1 shines — Nexus Pedestal unlocked!') },
      },
    },
    {
      id: 'pedestal-nexus',
      name: 'Pedestal II — Nexus (2026)',
      type: 'MECHANISM',
      position: { x: 3, y: 0, z: -3 },
      initial: {
        PAST: inertSpec('FUTURE_PLINTH', 'Precursor base.'),
        PRESENT: inertSpec('LOOP_LOCKED_NEXUS', 'Cannot extract until Origin (1920) chime holds.'),
        FUTURE: inertSpec('DIM_NEXUS', 'Awaiting Nexus synchronization.'),
      },
      catalog: {
        PRESENT: {
          NEXUS_READY: sourceSpec(
            'NEXUS_READY',
            'Lock #2 resonates — extract Nexus Temporal Essence for Horizon (2126)!',
            'TEMPORAL_ESSENCE',
          ),
          NEXUS_ALIGNED: depletedSpec('Chime #2 holds — proceed to Horizon (2126)!'),
        },
      },
    },
    {
      id: 'pedestal-horizon',
      name: 'Pedestal III — Horizon (2126)',
      type: 'MECHANISM',
      position: { x: 8, y: 0, z: 2 },
      initial: {
        PAST: inertSpec('UNFORMED_HORIZON', 'Faint violet ring.'),
        PRESENT: inertSpec('SEALED_HORIZON', 'Requires Origin -> Nexus resonance.'),
        FUTURE: targetSpec(
          'LOOP_BOUND_HORIZON',
          'Final loop seal — transfer Temporal Essence to shatter the infinite loop!',
          'TEMPORAL_ESSENCE',
          { isSolid: true },
        ),
      },
      catalog: {
        FUTURE: {
          LOOP_SHATTERED: inertSpec(
            'LOOP_SHATTERED',
            'All three seals chime in harmony — the Infinite Loop shatters open!',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 12, y: 0, z: 0 }),
  ],
  actionTransitions: [
    extractTransition('loop-source-clock', 'PAST', 'DEPLETED'),
    transferTransition('pedestal-origin', 'PAST', 'ORIGIN_ALIGNED'),
    extractTransition('pedestal-nexus', 'PRESENT', 'NEXUS_ALIGNED'),
    transferTransition('pedestal-horizon', 'FUTURE', 'LOOP_SHATTERED'),
  ],
  causalRules: [
    {
      id: 'l23-origin-present',
      triggerObjectId: 'pedestal-origin',
      triggerEra: 'PAST',
      requiredStateKey: 'ORIGIN_ALIGNED',
      targetObjectId: 'pedestal-origin',
      targetEra: 'PRESENT',
      nextStateKey: 'LOCKED_1',
      summary: 'Aligned 1920 Origin pedestal locks cleanly into 2026.',
    },
    {
      id: 'l23-nexus-ready',
      triggerObjectId: 'pedestal-origin',
      triggerEra: 'PRESENT',
      requiredStateKey: 'LOCKED_1',
      targetObjectId: 'pedestal-nexus',
      targetEra: 'PRESENT',
      nextStateKey: 'NEXUS_READY',
      summary: 'Origin lock activates the 2026 Nexus Pedestal.',
    },
  ],
  objectives: [
    objRule('obj-loop-origin', 'Align Pedestal Origin in PAST (1920).', 'PAST', 'pedestal-origin', 'ORIGIN_ALIGNED', 1),
    objRule('obj-loop-nexus', 'Extract resonance from Pedestal Nexus in PRESENT (2026).', 'PRESENT', 'pedestal-nexus', 'NEXUS_ALIGNED', 2),
    objRule('obj-loop-horizon', 'Shatter the loop at Pedestal Horizon in FUTURE (2126).', 'FUTURE', 'pedestal-horizon', 'LOOP_SHATTERED', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-loop-origin', 'obj-loop-nexus', 'obj-loop-horizon'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('final-paradox', 'Path to the Final Paradox Chamber opens.'),
});

export const LEVEL_24_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'final-paradox',
  levelNumber: 24,
  worldNumber: 5,
  name: 'The Final Paradox',
  description:
    'Synchronize Past Conduit, Present Relay, Future Star Bridge, and the Past Sanctuary Seal across eras to confront your future self.',
  difficulty: 'EXTREME',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -13, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'past-obelisk-source',
      name: 'Past Cosmic Obelisk',
      type: 'MECHANISM',
      position: { x: -10, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec('ANCIENT_OBELISK', 'Gold-runed obelisk pulsing with Temporal Essence.', 'TEMPORAL_ESSENCE'),
        PRESENT: inertSpec('DORMANT_OBELISK', 'Silent obelisk.'),
        FUTURE: inertSpec('VOID_SPIRE', 'Drifting shard.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Obelisk pulse captured.') } },
    },
    {
      id: 'past-conduit',
      name: 'Past Sanctuary Conduit',
      type: 'MECHANISM',
      position: { x: -6, y: 0, z: 3 },
      initial: {
        PAST: targetSpec('UNLIT_CONDUIT', 'Stonework ring feeding the 2026 Relay Lock.', 'TEMPORAL_ESSENCE', {
          isSolid: true,
        }),
        PRESENT: inertSpec('DRY_CONDUIT', 'Unpowered steel cable.'),
        FUTURE: inertSpec('SHADOW_LINE', 'Dim void trace.'),
      },
      catalog: {
        PAST: { CONDUIT_LIT: inertSpec('CONDUIT_LIT', 'Gold current races forward to 2026 — Well unlocked!') },
        PRESENT: { LIVE_FEED: inertSpec('LIVE_FEED', 'Present Relay Lock wakes!') },
      },
    },
    {
      id: 'present-relay-lock',
      name: 'Present Relay Lock',
      type: 'MECHANISM',
      position: { x: -4, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('CONDUIT_HUB', 'Awaits 1920 power.'),
        PRESENT: inertSpec('LOCKED_RELAY', 'Requires Past Conduit power first.'),
        FUTURE: inertSpec('EMITTER_PRISM', 'Cold prism.'),
      },
      catalog: {
        PRESENT: {
          RELAY_POWERED: sourceSpec(
            'RELAY_POWERED',
            'Relay charged — extract Temporal Essence to ignite the Future Star Bridge!',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_RELAY: depletedSpec('Star-bridge ignition pulse carried.'),
        },
      },
    },
    {
      id: 'future-star-bridge',
      name: 'Future Star Bridge',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      interactionRadius: 4.5,
      initial: {
        PAST: inertSpec('VOID_RIFT', 'Abyss separating outer hall from inner pedestal.', { isSolid: false }),
        PRESENT: inertSpec('UNLIT_SPAN', 'Dark star-emitters over the void.', { isSolid: false }),
        FUTURE: targetSpec(
          'DORMANT_STAR_BRIDGE',
          'Star-bridge projector awaiting Temporal Essence.',
          'TEMPORAL_ESSENCE',
          { isSolid: false },
        ),
      },
      catalog: {
        FUTURE: {
          STAR_BRIDGE_SOURCE: sourceSpec(
            'STAR_BRIDGE_SOURCE',
            'Radiant star bridge extends cleanly! Extract surplus pulse before crossing to unlock Sanctuary Seal in PAST!',
            'TEMPORAL_ESSENCE',
            { isSolid: false, isWalkable: true },
          ),
          STAR_BRIDGE_STEADY: inertSpec(
            'STAR_BRIDGE_STEADY',
            'Harmonic star walkway spans permanently to the Inner Sanctuary.',
            { isSolid: false, isWalkable: true },
          ),
        },
      },
    },
    {
      id: 'sanctuary-seal',
      name: 'Inner Sanctuary Seal',
      type: 'MECHANISM',
      position: { x: 6, y: 0, z: 3 },
      initial: {
        PAST: targetSpec(
          'LOCKED_SANCTUARY_SEAL',
          'Inner seal across the gap — cross in FUTURE, extract Star Bridge spark, then switch to PAST to unlock!',
          'TEMPORAL_ESSENCE',
          { isSolid: true },
        ),
        PRESENT: inertSpec('SEALED_DOOR', 'Heavy sanctuary lock.'),
        FUTURE: inertSpec('COSMIC_BARRIER', 'Final barrier before the Chrono Core heart.'),
      },
      catalog: {
        PAST: { SEAL_BROKEN_1920: inertSpec('SEAL_BROKEN_1920', 'Inner sanctuary lock disengages!') },
        FUTURE: {
          SANCTUARY_OPEN: inertSpec(
            'SANCTUARY_OPEN',
            'All three timeline chambers harmonize — step toward your future self!',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 11, y: 0, z: 0 }),
  ],
  energyWells: [
    {
      id: 'chrono-energy-well',
      era: 'PRESENT',
      position: { x: -3, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-past-conduit',
    },
  ],
  actionTransitions: [
    extractTransition('past-obelisk-source', 'PAST', 'DEPLETED'),
    transferTransition('past-conduit', 'PAST', 'CONDUIT_LIT'),
    extractTransition('present-relay-lock', 'PRESENT', 'DISCHARGED_RELAY'),
    transferTransition('future-star-bridge', 'FUTURE', 'STAR_BRIDGE_SOURCE'),
    extractTransition('future-star-bridge', 'FUTURE', 'STAR_BRIDGE_STEADY'),
    transferTransition('sanctuary-seal', 'PAST', 'SEAL_BROKEN_1920'),
  ],
  causalRules: [
    {
      id: 'l24-relay-present',
      triggerObjectId: 'past-conduit',
      triggerEra: 'PAST',
      requiredStateKey: 'CONDUIT_LIT',
      targetObjectId: 'past-conduit',
      targetEra: 'PRESENT',
      nextStateKey: 'LIVE_FEED',
      summary: 'Lit 1920 conduit sends power into 2026.',
    },
    {
      id: 'l24-relay-unlock',
      triggerObjectId: 'past-conduit',
      triggerEra: 'PRESENT',
      requiredStateKey: 'LIVE_FEED',
      targetObjectId: 'present-relay-lock',
      targetEra: 'PRESENT',
      nextStateKey: 'RELAY_POWERED',
      summary: 'Present Relay Lock charges cleanly.',
    },
    {
      id: 'l24-sanctuary-future',
      triggerObjectId: 'sanctuary-seal',
      triggerEra: 'PAST',
      requiredStateKey: 'SEAL_BROKEN_1920',
      targetObjectId: 'sanctuary-seal',
      targetEra: 'FUTURE',
      nextStateKey: 'SANCTUARY_OPEN',
      summary: 'Unlocking the inner 1920 seal opens the 2126 sanctuary gate.',
    },
  ],
  objectives: [
    objRule('obj-past-conduit', 'Power Past Sanctuary Conduit in PAST (1920).', 'PAST', 'past-conduit', 'CONDUIT_LIT', 1),
    objRule('obj-star-bridge', 'Collect Energy Well, draw Present Relay charge, and ignite Future Star Bridge in FUTURE (2126).', 'FUTURE', 'future-star-bridge', 'STAR_BRIDGE_STEADY', 2),
    objRule('obj-sanctuary-seal', 'Cross the Star Bridge, carry its resonance to PAST (1920) Sanctuary Seal, and unlock FUTURE sanctuary.', 'FUTURE', 'sanctuary-seal', 'SANCTUARY_OPEN', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-past-conduit', 'obj-star-bridge', 'obj-sanctuary-seal'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('last-second', 'Chrono Core Sanctuary unlocked — your future self awaits.'),
});

export const LEVEL_25_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'last-second',
  levelNumber: 25,
  worldNumber: 5,
  name: 'The Last Second',
  description:
    'Reunite all five Chrono Fragments across 1920, 2026, and 2126, confront your future self, and decide the fate of time.',
  difficulty: 'FINAL',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -14, y: 0, z: 4 },
  objects: [
    {
      id: 'fragment-pedestal-sunken',
      name: 'Sunken Fragment Conduit',
      type: 'ENDING_PEDESTAL',
      position: { x: -10, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec(
          'RESONANT_SUNKEN',
          'Ancient Sunken Fragment brimming with pure Temporal Essence.',
          'TEMPORAL_ESSENCE',
        ),
        PRESENT: inertSpec('CALMED_FRAGMENT', 'Aligned underwater fragment.'),
        FUTURE: inertSpec('HARMONIZED_SUNKEN', 'Sunken resonance steady.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Sunken Fragment essence gathered.') } },
    },
    {
      id: 'fragment-pedestal-kingdom',
      name: 'Kingdom Fragment Socket',
      type: 'ENDING_PEDESTAL',
      position: { x: -5, y: 0, z: -4 },
      initial: {
        PAST: targetSpec(
          'EMPTY_KINGDOM_SOCKET',
          'Lost Kingdom astrolabe socket awaiting Temporal Essence in 1920.',
          'TEMPORAL_ESSENCE',
          { isSolid: true },
        ),
        PRESENT: inertSpec('DORMANT_RING', 'Unaligned 1920 socket.'),
        FUTURE: inertSpec('DIM_SOCKET', 'Awaiting alignment.'),
      },
      catalog: {
        PAST: {
          KINGDOM_ALIGNED: inertSpec(
            'KINGDOM_ALIGNED',
            'Fragment #1 & #3 harmonize in golden light — Resonance Well revealed!',
          ),
        },
        PRESENT: {
          KINGDOM_RELAY: sourceSpec(
            'KINGDOM_RELAY',
            'Kingdom echo conducts Temporal Essence for the Fallen City Fragment.',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_KINGDOM: depletedSpec('Kingdom charge passed onward.'),
        },
      },
    },
    {
      id: 'fragment-pedestal-city',
      name: 'Fallen City Fragment Socket',
      type: 'ENDING_PEDESTAL',
      position: { x: 0, y: 0, z: 4 },
      initial: {
        PAST: inertSpec('CONSTRUCTING_SOCKET', 'Astrolabe armature.'),
        PRESENT: inertSpec('LOCKED_CITY_SOCKET', 'Awaits Kingdom alignment first.'),
        FUTURE: inertSpec('DIM_CITY_SOCKET', 'Awaiting 2026 lock.'),
      },
      catalog: {
        PRESENT: {
          READY_CITY_SOCKET: targetSpec(
            'READY_CITY_SOCKET',
            'Transfer Temporal Essence from Kingdom socket to align Fallen City Fragment!',
            'TEMPORAL_ESSENCE',
            { isSolid: true },
          ),
          CITY_ALIGNED: inertSpec('CITY_ALIGNED', 'Fragment #2 clicks smoothly into orbit!'),
        },
        FUTURE: {
          CITY_BRIDGE_PULSE: sourceSpec(
            'CITY_BRIDGE_PULSE',
            'Unified 1920 + 2026 arc radiates Essence for Future Collapse Fragment!',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_PULSE: depletedSpec('Pulse sent into Future Collapse Fragment.'),
        },
      },
    },
    {
      id: 'fragment-pedestal-collapse',
      name: 'Future Collapse Fragment Socket',
      type: 'ENDING_PEDESTAL',
      position: { x: 4, y: 0, z: -4 },
      initial: {
        PAST: inertSpec('HORIZON_PLINTH', 'Astrolabe outer ring.'),
        PRESENT: inertSpec('SILENT_PLINTH', 'Awaiting Future convergence.'),
        FUTURE: inertSpec('UNALIGNED_COLLAPSE', 'Awaits Fragment #1, #2 & #3 convergence.'),
      },
      catalog: {
        FUTURE: {
          READY_COLLAPSE: targetSpec(
            'READY_COLLAPSE',
            'Transfer Essence to fuse all five Chrono Fragments into the Master Core!',
            'TEMPORAL_ESSENCE',
            { isSolid: true },
          ),
          COLLAPSE_ALIGNED: inertSpec(
            'COLLAPSE_ALIGNED',
            'All five Chrono Fragments reunite at the Master Chrono Core!',
          ),
        },
      },
    },
    {
      id: 'master-chrono-core',
      name: 'Master Chrono Core',
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('FRACTURED_CORE_1920', 'Echo of the shattered Core before reunion.'),
        PRESENT: inertSpec('FRACTURED_CORE_2026', 'Drifting golden and purple rings.'),
        FUTURE: inertSpec('AWAITING_REUNION', 'Align all Fragment sockets to unlock the final choice.'),
      },
      catalog: {
        FUTURE: {
          CORE_REUNITED: inertSpec(
            'CORE_REUNITED',
            'Your future self stands beside the reunited Master Chrono Core. Choose one of the three ending pedestals!',
          ),
          ACTIVE: inertSpec('ACTIVE', 'The final temporal decision is sealed.'),
        },
      },
    },
    {
      id: 'ending-restore',
      name: 'Restore Time Pedestal',
      type: 'ENDING_PEDESTAL',
      position: { x: 11, y: 0, z: -4 },
      initial: {
        PAST: inertSpec('VEILED', 'Veiled until 2126 convergence.', { isVisible: false, isSolid: false }),
        PRESENT: inertSpec('VEILED', 'Veiled until 2126 convergence.', { isVisible: false, isSolid: false }),
        FUTURE: inertSpec('DORMANT_ENDING', 'Ending A — Restore Time (align all fragments first).', {
          isVisible: true,
          isSolid: true,
        }),
      },
      catalog: {
        FUTURE: {
          READY: inertSpec(
            'READY',
            'Ending A — RESTORE TIME: Return stolen years cleanly and seal the Core.',
            { isVisible: true, isSolid: true },
          ),
          SELECTED: inertSpec('SELECTED', 'Timeline restored in golden harmony.'),
        },
      },
    },
    {
      id: 'ending-rewrite',
      name: 'Rewrite Time Pedestal',
      type: 'ENDING_PEDESTAL',
      position: { x: 11, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('VEILED', 'Veiled until 2126 convergence.', { isVisible: false, isSolid: false }),
        PRESENT: inertSpec('VEILED', 'Veiled until 2126 convergence.', { isVisible: false, isSolid: false }),
        FUTURE: inertSpec('DORMANT_ENDING', 'Ending B — Rewrite Time (align all fragments first).', {
          isVisible: true,
          isSolid: true,
        }),
      },
      catalog: {
        FUTURE: {
          READY: inertSpec(
            'READY',
            'Ending B — REWRITE TIME: Reshape history across all five worlds.',
            { isVisible: true, isSolid: true },
          ),
          SELECTED: inertSpec('SELECTED', 'History rewritten by the unified Chrono Core.'),
        },
      },
    },
    {
      id: 'ending-destroy',
      name: 'Destroy Core Pedestal',
      type: 'ENDING_PEDESTAL',
      position: { x: 11, y: 0, z: 4 },
      initial: {
        PAST: inertSpec('VEILED', 'Veiled until 2126 convergence.', { isVisible: false, isSolid: false }),
        PRESENT: inertSpec('VEILED', 'Veiled until 2126 convergence.', { isVisible: false, isSolid: false }),
        FUTURE: inertSpec('DORMANT_ENDING', 'Ending C — Destroy Core (align all fragments first).', {
          isVisible: true,
          isSolid: true,
        }),
      },
      catalog: {
        FUTURE: {
          READY: inertSpec(
            'READY',
            'Ending C — DESTROY CORE: End temporal manipulation permanently.',
            { isVisible: true, isSolid: true },
          ),
          SELECTED: inertSpec('SELECTED', 'Chrono Core shattered forever into starlight.'),
        },
      },
    },
  ],
  energyWells: [
    {
      id: 'void-resonance-well',
      era: 'PRESENT',
      position: { x: -3, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-frag-kingdom',
    },
  ],
  actionTransitions: [
    extractTransition('fragment-pedestal-sunken', 'PAST', 'DEPLETED'),
    transferTransition('fragment-pedestal-kingdom', 'PAST', 'KINGDOM_ALIGNED'),
    extractTransition('fragment-pedestal-kingdom', 'PRESENT', 'DISCHARGED_KINGDOM'),
    transferTransition('fragment-pedestal-city', 'PRESENT', 'CITY_ALIGNED'),
    extractTransition('fragment-pedestal-city', 'FUTURE', 'DISCHARGED_PULSE'),
    transferTransition('fragment-pedestal-collapse', 'FUTURE', 'COLLAPSE_ALIGNED'),
  ],
  causalRules: [
    {
      id: 'l25-kingdom-present',
      triggerObjectId: 'fragment-pedestal-kingdom',
      triggerEra: 'PAST',
      requiredStateKey: 'KINGDOM_ALIGNED',
      targetObjectId: 'fragment-pedestal-kingdom',
      targetEra: 'PRESENT',
      nextStateKey: 'KINGDOM_RELAY',
      summary: 'Aligned Kingdom fragment feeds Present socket.',
    },
    {
      id: 'l25-city-unlock',
      triggerObjectId: 'fragment-pedestal-kingdom',
      triggerEra: 'PRESENT',
      requiredStateKey: 'KINGDOM_RELAY',
      targetObjectId: 'fragment-pedestal-city',
      targetEra: 'PRESENT',
      nextStateKey: 'READY_CITY_SOCKET',
      summary: 'City Fragment Socket opens in 2026.',
    },
    {
      id: 'l25-city-future',
      triggerObjectId: 'fragment-pedestal-city',
      triggerEra: 'PRESENT',
      requiredStateKey: 'CITY_ALIGNED',
      targetObjectId: 'fragment-pedestal-city',
      targetEra: 'FUTURE',
      nextStateKey: 'CITY_BRIDGE_PULSE',
      summary: 'City fragment carries unified pulse into 2126.',
    },
    {
      id: 'l25-collapse-unlock',
      triggerObjectId: 'fragment-pedestal-city',
      triggerEra: 'FUTURE',
      requiredStateKey: 'CITY_BRIDGE_PULSE',
      targetObjectId: 'fragment-pedestal-collapse',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_COLLAPSE',
      summary: 'Future Collapse Fragment Socket opens for final alignment.',
    },
    {
      id: 'l25-core-reunite',
      triggerObjectId: 'fragment-pedestal-collapse',
      triggerEra: 'FUTURE',
      requiredStateKey: 'COLLAPSE_ALIGNED',
      targetObjectId: 'master-chrono-core',
      targetEra: 'FUTURE',
      nextStateKey: 'CORE_REUNITED',
      summary: 'All five Chrono Fragments reunite into the Master Chrono Core.',
    },
    {
      id: 'l25-unlock-restore',
      triggerObjectId: 'master-chrono-core',
      triggerEra: 'FUTURE',
      requiredStateKey: 'CORE_REUNITED',
      targetObjectId: 'ending-restore',
      targetEra: 'FUTURE',
      nextStateKey: 'READY',
      summary: 'Ending A (Restore Time) pedestal awaits selection.',
    },
    {
      id: 'l25-unlock-rewrite',
      triggerObjectId: 'master-chrono-core',
      triggerEra: 'FUTURE',
      requiredStateKey: 'CORE_REUNITED',
      targetObjectId: 'ending-rewrite',
      targetEra: 'FUTURE',
      nextStateKey: 'READY',
      summary: 'Ending B (Rewrite Time) pedestal awaits selection.',
    },
    {
      id: 'l25-unlock-destroy',
      triggerObjectId: 'master-chrono-core',
      triggerEra: 'FUTURE',
      requiredStateKey: 'CORE_REUNITED',
      targetObjectId: 'ending-destroy',
      targetEra: 'FUTURE',
      nextStateKey: 'READY',
      summary: 'Ending C (Destroy Core) pedestal awaits selection.',
    },
  ],
  objectives: [
    objRule('obj-frag-kingdom', 'Align Kingdom & Sunken fragments in PAST (1920).', 'PAST', 'fragment-pedestal-kingdom', 'KINGDOM_ALIGNED', 1),
    objRule('obj-frag-city', 'Collect Resonance Well and align City fragment in PRESENT (2026).', 'PRESENT', 'fragment-pedestal-city', 'CITY_ALIGNED', 2),
    objRule('obj-frag-collapse', 'Unite all 5 fragments at Future Collapse socket in FUTURE (2126) and choose an Ending.', 'FUTURE', 'fragment-pedestal-collapse', 'COLLAPSE_ALIGNED', 3),
  ],
  completionCondition: {
    anchorObjectId: 'master-chrono-core',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-frag-kingdom', 'obj-frag-city', 'obj-frag-collapse'],
    requiresOrderedObjectives: true,
    requiresEndingChoice: true,
  },
  reward: worldReward(
    null,
    'Choose Ending A (Restore Time), B (Rewrite Time), or C (Destroy the Core).',
    {
      unlocksWorldId: null,
      chronoFragmentId: CHRONO_FRAGMENT_IDS[4],
    },
  ),
});
