/**
 * Pure TypeScript LevelDataBundle definitions for Worlds 1–3 (Levels 2–15).
 * Level 1 (`broken-bridge`) remains defined cleanly in `brokenBridgeLevel.ts`.
 */

import { CHRONO_FRAGMENT_IDS, TIMELINE_ERAS, WORLD_IDS } from '../../shared';
import type { LevelDataBundle } from '../puzzle/objectStateEngine';
import {
  buildChronoAnchorSpec,
  clueSpec,
  createCampaignBundle,
  depletedSpec,
  extractTransition,
  inertSpec,
  inspectTransition,
  objRule,
  sourceSpec,
  targetSpec,
  transferTransition,
  worldReward,
} from './campaignLevelBuilders';

// ============================================================================
// WORLD 1 — THE LOST KINGDOM (Levels 2–5)
// ============================================================================

export const LEVEL_2_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'forgotten-gate',
  levelNumber: 2,
  worldNumber: 1,
  name: "The Forgotten Gate: The Traitor's Identity",
  description:
    'Trace Courier Rowan beyond the river, uncover a forged guard logbook across 1920 and 2026, release the sabotaged portcullis bolt, and unmask the traitor.',
  difficulty: 'EASY',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 5 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'messenger-satchel',
      name: "Courier Rowan's Satchel",
      type: 'LANDMARK',
      position: { x: -9, y: 0, z: 4 },
      initial: {
        PAST: clueSpec(
          'UNREAD_SATCHEL',
          'Courier Rowan’s leather dispatch satchel lies abandoned beside the cobbles.',
        ),
        PRESENT: inertSpec('ROTTED_STRAP', 'Silver clasp left rusted beside the gatehouse wall.'),
        FUTURE: inertSpec('MEMORIAL_PLAQUE', 'Moss-covered marker honoring the vanished courier.'),
      },
      catalog: {
        PAST: {
          CIPHER_DECODED: inertSpec(
            'CIPHER_DECODED',
            'Clue Found: Satchel clasp is unbroken—Rowan handed over his scroll willingly inside the gatehouse.',
          ),
        },
      },
    },
    {
      id: 'counterweight-spool',
      name: 'Drawbridge Counterweight Spool',
      type: 'MECHANISM',
      position: { x: -6, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec(
          'TENSION_COILED',
          'Seasoned iron-oak torsion drum still storing heavy gate counterweight tension.',
          'MECHANICAL_TIME',
        ),
        PRESENT: inertSpec('SNAPPED_SPOOL', 'Split oak drum resting harmlessly on flagstones.', {
          isSolid: false,
        }),
        FUTURE: inertSpec('FOSSIL_AXLE', 'Rusted axle buried in ivy.', { isSolid: false }),
      },
      catalog: {
        PAST: {
          DEPLETED: depletedSpec('Counterweight torsion coiled cleanly into your Chrono Core.', {
            isSolid: false,
          }),
        },
      },
    },
    {
      id: 'guard-logbook',
      name: 'Gatehouse Watch Ledger',
      type: 'LANDMARK',
      position: { x: -8, y: 0, z: 1 },
      initial: {
        PAST: inertSpec(
          'FRESH_INK_LEDGER',
          'The 1920 watch register claims bandits ambushed Rowan outside the wall. Check 2026 to see what weathered beneath the ink.',
        ),
        PRESENT: clueSpec(
          'ERASED_LEDGER',
          'Century-old ink faded in 2026, revealing scratched handwriting beneath the bandit cover story.',
        ),
        FUTURE: inertSpec('PETRIFIED_PAGES', 'Brittle slate ledger sealed behind crystal moss.'),
      },
      catalog: {
        PRESENT: {
          FORGERY_EXPOSED: inertSpec(
            'FORGERY_EXPOSED',
            'Contradiction Exposed: Hidden entry reads "Postern unbarred at midnight on Commander Vane’s order."',
          ),
        },
      },
    },
    {
      id: 'gate-deadbolt',
      name: 'Sabotaged Gate Deadbolt',
      type: 'MECHANISM',
      position: { x: -4, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('RIGGED_PIN', 'Fresh brass locking pin wedged tight from inside the watchtower.'),
        PRESENT: targetSpec(
          'JAMMED_DEADBOLT',
          'Vane’s sabotaged deadbolt fused the portcullis shut—needs mechanical counterweight impulse.',
          'MECHANICAL_TIME',
          { isSolid: true },
        ),
        FUTURE: inertSpec('SHEARED_LOCK', 'Open bronze housing.', { isSolid: false }),
      },
      catalog: {
        PRESENT: {
          BOLTS_RETRACTED: inertSpec(
            'BOLTS_RETRACTED',
            'Mechanical impulse slides Vane’s rigged deadbolt completely clear!',
          ),
        },
      },
    },
    {
      id: 'castle-gate',
      name: 'Courtyard Portcullis Bridge',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('RAISED_DRAW_LOCKED', 'Outer dry moat blocked by iron bars.', {
          isSolid: false,
        }),
        PRESENT: inertSpec('SEALED_MOAT_GATE', 'Collapsed gatehouse slab blocks the inner bailey.', {
          isSolid: false,
        }),
        FUTURE: inertSpec('OVERGROWN_TRENCH', 'Sunken courtyard trench cuts off the anchor terrace.', {
          isSolid: false,
        }),
      },
      catalog: {
        PRESENT: {
          GATEWAY_OPEN: inertSpec(
            'GATEWAY_OPEN',
            'Released portcullis settles as a sturdy stone-and-oak walkway across the dry moat!',
            { isSolid: false, isWalkable: true },
          ),
        },
        FUTURE: {
          ARCHWAY_OPEN: inertSpec(
            'ARCHWAY_OPEN',
            'Lowered portcullis bridge spans straight into the inner bailey.',
            { isSolid: false, isWalkable: true },
          ),
        },
      },
    },
    {
      id: 'traitor-insignia',
      name: 'House Vane Seal Fragment',
      type: 'LANDMARK',
      position: { x: 5, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('SEALED_ALCOVE', 'Wait until the courtyard opens beyond 1920.'),
        PRESENT: inertSpec('COVERED_CREST', 'Rubble conceals an etched knight crest until wind clears it by 2126.'),
        FUTURE: clueSpec(
          'UNINSPECTED_CREST',
          'A weathered royal knight crest lies half-buried beyond the unsealed bailey gate.',
        ),
      },
      catalog: {
        FUTURE: {
          TRAITOR_CONFIRMED: inertSpec(
            'TRAITOR_CONFIRMED',
            'Case Cracked: House Vane’s crest carries temporal thief coordinates into the Sleeping Forest.',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 10, y: 0, z: 0 }),
  ],
  actionTransitions: [
    extractTransition('counterweight-spool', 'PAST', 'DEPLETED'),
    transferTransition('gate-deadbolt', 'PRESENT', 'BOLTS_RETRACTED'),
  ],
  inspectTransitions: [
    inspectTransition('messenger-satchel', 'PAST', 'CIPHER_DECODED'),
    inspectTransition('guard-logbook', 'PRESENT', 'FORGERY_EXPOSED', ['obj-satchel-clue']),
    inspectTransition('traitor-insignia', 'FUTURE', 'TRAITOR_CONFIRMED', ['obj-unlatch-gate']),
  ],
  causalRules: [
    {
      id: 'l2-gate-open-present',
      triggerObjectId: 'gate-deadbolt',
      triggerEra: 'PRESENT',
      requiredStateKey: 'BOLTS_RETRACTED',
      targetObjectId: 'castle-gate',
      targetEra: 'PRESENT',
      nextStateKey: 'GATEWAY_OPEN',
      summary: 'Retracting Vane’s rigged deadbolt lowers the 2026 portcullis walkway.',
    },
    {
      id: 'l2-gate-open-future',
      triggerObjectId: 'castle-gate',
      triggerEra: 'PRESENT',
      requiredStateKey: 'GATEWAY_OPEN',
      targetObjectId: 'castle-gate',
      targetEra: 'FUTURE',
      nextStateKey: 'ARCHWAY_OPEN',
      summary: 'The lowered portcullis remains a passable stone bridge into 2126.',
    },
  ],
  objectives: [
    objRule(
      'obj-satchel-clue',
      '1920: Inspect Courier Rowan’s Satchel to examine his dispatch clasp.',
      'PAST',
      'messenger-satchel',
      'CIPHER_DECODED',
      1,
    ),
    objRule(
      'obj-ledger-clue',
      'Extract Counterweight Spool (1920), shift to 2026, and inspect the Watch Ledger.',
      'PRESENT',
      'guard-logbook',
      'FORGERY_EXPOSED',
      2,
    ),
    objRule(
      'obj-unlatch-gate',
      '2026: Release Sabotaged Gate Deadbolt to lower the Courtyard Portcullis.',
      'FUTURE',
      'castle-gate',
      'ARCHWAY_OPEN',
      3,
    ),
    objRule(
      'obj-crest-clue',
      '2126: Cross the courtyard and inspect House Vane’s Seal Fragment.',
      'FUTURE',
      'traitor-insignia',
      'TRAITOR_CONFIRMED',
      4,
    ),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: [
      'obj-satchel-clue',
      'obj-ledger-clue',
      'obj-unlatch-gate',
      'obj-crest-clue',
    ],
    requiresOrderedObjectives: true,
  },
  starThresholds: { threeStarMinEnergy: 50, twoStarMinEnergy: 25 },
  reward: worldReward(
    'sleeping-forest',
    'Commander Vane unmasked — his escape trail cuts straight into The Sleeping Forest.',
  ),
});

export const LEVEL_3_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'sleeping-forest',
  levelNumber: 3,
  worldNumber: 1,
  name: 'The Sleeping Forest: The Stolen Artifact',
  description:
    'Reconstruct how the Chrono Lens vanished from a locked forest reliquary without broken seals, cross the ravine, and recover the thief’s blueprint.',
  difficulty: 'MEDIUM',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'vault-vent-clue',
      name: 'Reliquary Canopy Vent',
      type: 'LANDMARK',
      position: { x: -8, y: 0, z: 4 },
      initial: {
        PAST: clueSpec(
          'UNCHECKED_VENT',
          'Moss-rimmed ventilation shaft leading toward the forest vault ceiling.',
        ),
        PRESENT: inertSpec('SEALED_GRATE', 'Heavily rusted iron grill choked by ivy.'),
        FUTURE: inertSpec('CRUMBLED_SHAFT', 'Sunken stone vent rim.'),
      },
      catalog: {
        PAST: {
          ROPE_FIBERS_FOUND: inertSpec(
            'ROPE_FIBERS_FOUND',
            'Clue Found: Snagged silk-hemp fibers prove an accomplice lowered down BEFORE the doors sealed.',
          ),
        },
      },
    },
    {
      id: 'dying-elder-tree',
      name: 'Dying Elder Tree',
      type: 'TREE',
      position: { x: -10, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec(
          'MATURE_TREE',
          'Ancient forest elder brimming with stored growth time.',
          'GROWTH_TIME',
          { treeGrowthState: 'MATURE_TREE' },
        ),
        PRESENT: inertSpec('WITHERED_STUMP', 'Hollowed elder trunk.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
        FUTURE: inertSpec('WITHERED_STUMP', 'Petrified roots.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
      },
      catalog: {
        PAST: {
          DEPLETED_TREE: depletedSpec('Elder growth transferred toward the ravine crossing.', {
            treeGrowthState: 'DEPLETED_TREE',
          }),
        },
      },
    },
    {
      id: 'chasm-sapling',
      name: 'Ravine Sapling',
      type: 'SEED',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: targetSpec('DORMANT_SEED', 'A ravine-edge acorn awaiting growth.', 'GROWTH_TIME', {
          treeGrowthState: 'DORMANT_SEED',
        }),
        PRESENT: inertSpec('DORMANT_SEED', 'Unrooted soil on the canyon lip.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
        FUTURE: inertSpec('DORMANT_SEED', 'Sheer drop above the forest gorge.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
      },
      catalog: {
        PAST: {
          INFUSED_SPROUT: inertSpec('INFUSED_SPROUT', 'Living sprout arching toward the east cliff.', {
            isSolid: false,
            treeGrowthState: 'INFUSED_SPROUT',
          }),
        },
        PRESENT: {
          YOUNG_TREE: inertSpec(
            'YOUNG_TREE',
            'Interlocking roots form a natural timber bridge across the 2026 ravine!',
            {
              isSolid: false,
              isWalkable: true,
              treeGrowthState: 'YOUNG_TREE',
            },
          ),
        },
        FUTURE: {
          GIANT_TREE_ROOT_BRIDGE: inertSpec(
            'GIANT_TREE_ROOT_BRIDGE',
            'Massive braided elder roots span the ravine into 2126.',
            {
              isSolid: false,
              isWalkable: true,
              treeGrowthState: 'GIANT_TREE_ROOT_BRIDGE',
            },
          ),
        },
      },
    },
    {
      id: 'reliquary-pedestal',
      name: 'Looted Reliquary Pedestal',
      type: 'LANDMARK',
      position: { x: 5, y: 0, z: -3 },
      initial: {
        PAST: inertSpec('LOCKED_CASE', 'Reliquary glass still shines—the Chrono Lens appears untouched in 1920.'),
        PRESENT: clueSpec(
          'SWAPPED_CASE',
          'Velvet case cracked open in 2026—a faint Chrono-frost halo lingers on the pedestal.',
        ),
        FUTURE: inertSpec('HOLLOW_PEDESTAL', 'Bare marble stand.'),
      },
      catalog: {
        PRESENT: {
          DECOY_LENS_FOUND: inertSpec(
            'DECOY_LENS_FOUND',
            'Clue Found: The 1920 lens was a pewter decoy swapped using Chrono frost!',
          ),
        },
      },
    },
    {
      id: 'smuggler-lantern',
      name: "Smuggler's Arc Lantern",
      type: 'MECHANISM',
      position: { x: 6, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('DARK_LANTERN', 'Discarded oil shell beneath a moss root.'),
        PRESENT: sourceSpec(
          'CHARGED_LANTERN',
          'Modern survey lantern left by treasure hunters—cell still holds Energy Time.',
          'ENERGY_TIME',
        ),
        FUTURE: inertSpec('CORRODED_CELL', 'Rusted lantern housing.'),
      },
      catalog: {
        PRESENT: {
          DEPLETED: depletedSpec('Survey lantern battery harvested cleanly into Chrono Core.'),
        },
      },
    },
    {
      id: 'reliquary-lockbox',
      name: 'Hidden Compartment Lockbox',
      type: 'MECHANISM',
      position: { x: 8, y: 0, z: -4 },
      initial: {
        PAST: inertSpec('BURIED_CHEST', 'False vault floorboard locked beneath stone tiles.'),
        PRESENT: targetSpec(
          'SEALED_LOCKBOX',
          'Electronic smuggler cache sealed beside the altar—needs Energy Time to release latch.',
          'ENERGY_TIME',
          { isSolid: true },
        ),
        FUTURE: inertSpec('RUSTED_VAULT_BOX', 'Stays sealed unless opened in 2026.'),
      },
      catalog: {
        PRESENT: {
          LOCKBOX_OPENED: inertSpec(
            'LOCKBOX_OPENED',
            'Lockbox unseals! An engraved Lens Blueprint surfaces for retrieval in 2126.',
          ),
        },
      },
    },
    {
      id: 'thief-blueprint',
      name: "Thief's Chrono Lens Blueprint",
      type: 'LANDMARK',
      position: { x: 7, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('SEALED_DRAWER', 'Hidden inside the reliquary alcove.'),
        PRESENT: inertSpec('LOCKED_DRAWER', 'Open the Hidden Lockbox first to expose the blueprint tray.'),
        FUTURE: inertSpec('UNREACHABLE_BLUEPRINT', 'Vault compartment stayed sealed into 2126.'),
      },
      catalog: {
        FUTURE: {
          CLUE_READY: clueSpec(
            'CLUE_READY',
            'Unsealed compartment holds an intact metallic Blueprint etched with Royal Archive coordinates.',
          ),
          BLUEPRINT_DECODED: inertSpec(
            'BLUEPRINT_DECODED',
            'Revelation: The Lens wasn’t stolen by Vane alone—it carries the King’s own Royal Archive Cipher #4!',
          ),
        },
      },
    },
    buildChronoAnchorSpec(
      { x: 11, y: 0, z: 0 },
      { id: 'shrine-anchor', name: 'Shrine Chrono Anchor' },
    ),
  ],
  energyWells: [
    {
      id: 'chrono-energy-well',
      era: 'PRESENT',
      position: { x: 3, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-bridge-ravine',
    },
  ],
  actionTransitions: [
    extractTransition('dying-elder-tree', 'PAST', 'DEPLETED_TREE'),
    transferTransition('chasm-sapling', 'PAST', 'INFUSED_SPROUT'),
    extractTransition('smuggler-lantern', 'PRESENT', 'DEPLETED'),
    transferTransition('reliquary-lockbox', 'PRESENT', 'LOCKBOX_OPENED'),
  ],
  inspectTransitions: [
    inspectTransition('vault-vent-clue', 'PAST', 'ROPE_FIBERS_FOUND'),
    inspectTransition('reliquary-pedestal', 'PRESENT', 'DECOY_LENS_FOUND', ['obj-bridge-ravine']),
    inspectTransition('thief-blueprint', 'FUTURE', 'BLUEPRINT_DECODED', ['obj-open-lockbox']),
  ],
  causalRules: [
    {
      id: 'l3-sapling-present',
      triggerObjectId: 'chasm-sapling',
      triggerEra: 'PAST',
      requiredStateKey: 'INFUSED_SPROUT',
      targetObjectId: 'chasm-sapling',
      targetEra: 'PRESENT',
      nextStateKey: 'YOUNG_TREE',
      summary: 'Chasm sapling bridges the forest ravine by 2026.',
    },
    {
      id: 'l3-sapling-future',
      triggerObjectId: 'chasm-sapling',
      triggerEra: 'PRESENT',
      requiredStateKey: 'YOUNG_TREE',
      targetObjectId: 'chasm-sapling',
      targetEra: 'FUTURE',
      nextStateKey: 'GIANT_TREE_ROOT_BRIDGE',
      summary: 'Elder root bridge anchors cleanly into 2126.',
    },
    {
      id: 'l3-blueprint-future',
      triggerObjectId: 'reliquary-lockbox',
      triggerEra: 'PRESENT',
      requiredStateKey: 'LOCKBOX_OPENED',
      targetObjectId: 'thief-blueprint',
      targetEra: 'FUTURE',
      nextStateKey: 'CLUE_READY',
      summary: 'Unsealing the 2026 lockbox leaves the Thief’s Blueprint readable in 2126.',
    },
  ],
  objectives: [
    objRule(
      'obj-vent-clue',
      '1920: Inspect the Reliquary Canopy Vent to trace the thief’s entry.',
      'PAST',
      'vault-vent-clue',
      'ROPE_FIBERS_FOUND',
      1,
    ),
    objRule(
      'obj-bridge-ravine',
      '1920: Extract Elder Tree growth and infuse Ravine Sapling to bridge the chasm.',
      'FUTURE',
      'chasm-sapling',
      'GIANT_TREE_ROOT_BRIDGE',
      2,
    ),
    objRule(
      'obj-decoy-clue',
      '2026: Cross the ravine and inspect the Looted Reliquary Pedestal.',
      'PRESENT',
      'reliquary-pedestal',
      'DECOY_LENS_FOUND',
      3,
    ),
    objRule(
      'obj-open-lockbox',
      '2026: Recharge at the Energy Well and power Hidden Lockbox from Smuggler’s Lantern.',
      'PRESENT',
      'reliquary-lockbox',
      'LOCKBOX_OPENED',
      4,
    ),
    objRule(
      'obj-blueprint-clue',
      '2126: Inspect Thief’s Chrono Lens Blueprint to uncover its true origin.',
      'FUTURE',
      'thief-blueprint',
      'BLUEPRINT_DECODED',
      5,
    ),
  ],
  completionCondition: {
    anchorObjectId: 'shrine-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: [
      'obj-vent-clue',
      'obj-bridge-ravine',
      'obj-decoy-clue',
      'obj-open-lockbox',
      'obj-blueprint-clue',
    ],
    requiresOrderedObjectives: true,
  },
  starThresholds: { threeStarMinEnergy: 50, twoStarMinEnergy: 25 },
  reward: worldReward(
    'lost-temple',
    'The Thief’s Blueprint bears Royal Seal #4 — pointing deep inside The Lost Temple.',
  ),
});

export const LEVEL_4_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'lost-temple',
  levelNumber: 4,
  worldNumber: 1,
  name: "The Lost Temple: The King's Secret",
  description:
    'Read the sealed royal decree, unblock the aqueduct walkway across centuries, recharge the archive seal, and hear the King’s last recorded truth.',
  difficulty: 'HARD',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'royal-decree-stele',
      name: 'Sealed Royal Decree',
      type: 'LANDMARK',
      position: { x: -10, y: 0, z: -4 },
      initial: {
        PAST: clueSpec(
          'UNREAD_DECREE',
          'Carved limestone tablet carrying the King’s personal wax insignia.',
        ),
        PRESENT: inertSpec('WEATHERED_STELE', 'Rain-worn stone stele.'),
        FUTURE: inertSpec('MOSS_STELE', 'Covered in sanctuary moss.'),
      },
      catalog: {
        PAST: {
          DECREE_READ: inertSpec(
            'DECREE_READ',
            'Clue Found: "I sealed the Chrono Core beneath this temple so a masked future thief could never wield it."',
          ),
        },
      },
    },
    {
      id: 'courtyard-oak',
      name: 'Courtyard Oak',
      type: 'TREE',
      position: { x: -9, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('MATURE_TREE', 'Ancient sanctuary oak beside the colonnade.', 'GROWTH_TIME', {
          treeGrowthState: 'MATURE_TREE',
        }),
        PRESENT: inertSpec('DEPLETED_TREE', 'Weathered temple trunk.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
        FUTURE: inertSpec('DEPLETED_TREE', 'Shattered ancient wood.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
      },
      catalog: {
        PAST: {
          DEPLETED_TREE: depletedSpec('Courtyard oak growth channeled into the aqueduct pillar.', {
            treeGrowthState: 'DEPLETED_TREE',
          }),
        },
      },
    },
    {
      id: 'pillar-root-seed',
      name: 'Pillar Root Seed',
      type: 'SEED',
      position: { x: -5, y: 0, z: 2 },
      initial: {
        PAST: targetSpec(
          'DORMANT_SEED',
          'Seed wedged under a collapsed marble block jamming the aqueduct gate.',
          'GROWTH_TIME',
          { treeGrowthState: 'DORMANT_SEED' },
        ),
        PRESENT: inertSpec('DORMANT_SEED', 'Fallen stone still blocks the sluice bridge.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
        FUTURE: inertSpec('DORMANT_SEED', 'Blocked aqueduct channel.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
      },
      catalog: {
        PAST: {
          INFUSED_SPROUT: inertSpec('INFUSED_SPROUT', 'Roots begin lifting the heavy marble block.', {
            isSolid: false,
            treeGrowthState: 'INFUSED_SPROUT',
          }),
        },
        PRESENT: {
          PILLAR_SHIFTED: inertSpec(
            'PILLAR_SHIFTED',
            'Expanding roots push the stone pillar clear, dropping the sluice bridge into place!',
            { isSolid: false, treeGrowthState: 'YOUNG_TREE' },
          ),
        },
        FUTURE: {
          PILLAR_CLEARED: inertSpec(
            'PILLAR_CLEARED',
            'Broad temple roots hold the cleared aqueduct walkway level.',
            { isSolid: false, treeGrowthState: 'MATURE_TREE' },
          ),
        },
      },
    },
    {
      id: 'aqueduct-sluice',
      name: 'Aqueduct Causeway',
      type: 'BRIDGE',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('CHOKED_SLUICE', 'Sluice gate pinned shut by tumbled marble.', {
          bridgeState: 'BROKEN_WOODEN',
        }),
        PRESENT: inertSpec('BLOCKED_SLUICE', 'Rubble blocks access to the inner archive.', {
          bridgeState: 'PARTIALLY_DAMAGED',
        }),
        FUTURE: inertSpec('SEALED_CHASM', 'Blocked temple canal.', {
          bridgeState: 'RUINED_CROSSING',
        }),
      },
      catalog: {
        PRESENT: {
          WALKABLE_SLUICE: inertSpec(
            'WALKABLE_SLUICE',
            'Shifted pillar frees the 2026 aqueduct slab as a walkable bridge!',
            {
              isSolid: false,
              isWalkable: true,
              bridgeState: 'TRAVERSABLE_ROOTS',
            },
          ),
        },
        FUTURE: {
          WALKABLE_CAUSEWAY: inertSpec(
            'WALKABLE_CAUSEWAY',
            'Clear marble causeway spans straight to the King’s Archive in 2126.',
            {
              isSolid: false,
              isWalkable: true,
              bridgeState: 'TRAVERSABLE_ROOTS',
            },
          ),
        },
      },
    },
    {
      id: 'fresco-archive',
      name: 'Cracked Royal Fresco',
      type: 'LANDMARK',
      position: { x: 4, y: 0, z: -4 },
      initial: {
        PAST: inertSpec('PAINTED_PLASTER', 'Fresh sanctuary mural hides a recessed keyhole.'),
        PRESENT: clueSpec(
          'CRACKED_FRESCO',
          'Flaking 2026 fresco exposes an engraved Chrono resonance code beside the sanctuary.',
        ),
        FUTURE: inertSpec('FADED_WALL', 'Blank eroded stonework.'),
      },
      catalog: {
        PRESENT: {
          VAULT_CIPHER_FOUND: inertSpec(
            'VAULT_CIPHER_FOUND',
            'Clue Found: Inscription reads "Feed ancient Energy into the King’s Echo Seal to wake his warning in 2126."',
          ),
        },
      },
    },
    {
      id: 'ancient-conduit-source',
      name: 'Ancient Conduit Pylon',
      type: 'MECHANISM',
      position: { x: 5, y: 0, z: 4 },
      initial: {
        PAST: inertSpec('LOCKED_PYLON', 'Sealed behind sanctuary bars.'),
        PRESENT: sourceSpec(
          'CHARGED_PYLON',
          'Submerged capacitor pylon humming with stored temporal Energy Time.',
          'ENERGY_TIME',
        ),
        FUTURE: inertSpec('RUINED_PYLON', 'Spent crystal shell.'),
      },
      catalog: {
        PRESENT: {
          DEPLETED: depletedSpec('Conduit Energy Time extracted cleanly into your Chrono Core.'),
        },
      },
    },
    {
      id: 'king-echo-seal',
      name: "King's Recorded Echo Seal",
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: -3 },
      initial: {
        PAST: inertSpec('UNRECORDED_SEAL', 'Freshly carved crystal disc awaiting the King’s final hour.'),
        PRESENT: targetSpec(
          'DIM_ECHO_SEAL',
          'Dormant archive recorder damaged by time—needs Energy Time to restore playback for 2126.',
          'ENERGY_TIME',
          { isSolid: true },
        ),
        FUTURE: inertSpec('SILENT_DISC', 'Dead crystal plate until re-energized in 2026.'),
      },
      catalog: {
        PRESENT: {
          SEAL_CHARGED: inertSpec(
            'SEAL_CHARGED',
            'Archive seal powered! Shift to 2126 to inspect and hear the King’s recording.',
          ),
        },
        FUTURE: {
          CLUE_ECHO_READY: clueSpec(
            'CLUE_ECHO_READY',
            'Glowing archive hologram shimmers in 2126—ready to inspect and decode!',
          ),
          ECHO_HEARD: inertSpec(
            'ECHO_HEARD',
            'King’s Last Message: "The thief wears MY royal crest... and seeks our Clocktower Core before noon!"',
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
      position: { x: -4, y: 0, z: -4 },
      unlockRequirementObjectiveId: 'obj-clear-aqueduct',
    },
  ],
  actionTransitions: [
    extractTransition('courtyard-oak', 'PAST', 'DEPLETED_TREE'),
    transferTransition('pillar-root-seed', 'PAST', 'INFUSED_SPROUT'),
    extractTransition('ancient-conduit-source', 'PRESENT', 'DEPLETED'),
    transferTransition('king-echo-seal', 'PRESENT', 'SEAL_CHARGED'),
  ],
  inspectTransitions: [
    inspectTransition('royal-decree-stele', 'PAST', 'DECREE_READ'),
    inspectTransition('fresco-archive', 'PRESENT', 'VAULT_CIPHER_FOUND', ['obj-clear-aqueduct']),
    inspectTransition('king-echo-seal', 'FUTURE', 'ECHO_HEARD', ['obj-unlock-echo']),
  ],
  causalRules: [
    {
      id: 'l4-pillar-present',
      triggerObjectId: 'pillar-root-seed',
      triggerEra: 'PAST',
      requiredStateKey: 'INFUSED_SPROUT',
      targetObjectId: 'pillar-root-seed',
      targetEra: 'PRESENT',
      nextStateKey: 'PILLAR_SHIFTED',
      summary: 'Growing roots lift the marble obstruction aside by 2026.',
    },
    {
      id: 'l4-aqueduct-present',
      triggerObjectId: 'pillar-root-seed',
      triggerEra: 'PRESENT',
      requiredStateKey: 'PILLAR_SHIFTED',
      targetObjectId: 'aqueduct-sluice',
      targetEra: 'PRESENT',
      nextStateKey: 'WALKABLE_SLUICE',
      summary: 'Shifted pillar drops the 2026 aqueduct causeway open.',
    },
    {
      id: 'l4-aqueduct-future',
      triggerObjectId: 'aqueduct-sluice',
      triggerEra: 'PRESENT',
      requiredStateKey: 'WALKABLE_SLUICE',
      targetObjectId: 'aqueduct-sluice',
      targetEra: 'FUTURE',
      nextStateKey: 'WALKABLE_CAUSEWAY',
      summary: 'Cleared temple causeway remains passable into 2126.',
    },
    {
      id: 'l4-echo-future',
      triggerObjectId: 'king-echo-seal',
      triggerEra: 'PRESENT',
      requiredStateKey: 'SEAL_CHARGED',
      targetObjectId: 'king-echo-seal',
      targetEra: 'FUTURE',
      nextStateKey: 'CLUE_ECHO_READY',
      summary: 'Powering the 2026 Echo Seal activates the King’s hologram in 2126.',
    },
  ],
  objectives: [
    objRule(
      'obj-decree-clue',
      '1920: Inspect the Sealed Royal Decree to learn why the Chrono Core was hidden.',
      'PAST',
      'royal-decree-stele',
      'DECREE_READ',
      1,
    ),
    objRule(
      'obj-clear-aqueduct',
      '1920: Extract Courtyard Oak and infuse Pillar Root Seed to open the Aqueduct Causeway.',
      'FUTURE',
      'aqueduct-sluice',
      'WALKABLE_CAUSEWAY',
      2,
    ),
    objRule(
      'obj-fresco-clue',
      '2026: Collect Energy Well, cross the causeway, and inspect the Cracked Royal Fresco.',
      'PRESENT',
      'fresco-archive',
      'VAULT_CIPHER_FOUND',
      3,
    ),
    objRule(
      'obj-unlock-echo',
      '2026: Extract Ancient Conduit Pylon and charge the King’s Recorded Echo Seal.',
      'PRESENT',
      'king-echo-seal',
      'SEAL_CHARGED',
      4,
    ),
    objRule(
      'obj-king-echo',
      '2126: Inspect the King’s Echo Seal to hear his final recorded warning.',
      'FUTURE',
      'king-echo-seal',
      'ECHO_HEARD',
      5,
    ),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: [
      'obj-decree-clue',
      'obj-clear-aqueduct',
      'obj-fresco-clue',
      'obj-unlock-echo',
      'obj-king-echo',
    ],
    requiresOrderedObjectives: true,
  },
  starThresholds: { threeStarMinEnergy: 50, twoStarMinEnergy: 25 },
  reward: worldReward(
    'kings-last-hour',
    'The King’s final warning leads straight to the Royal Clocktower before the collapse.',
  ),
});

export const LEVEL_5_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'kings-last-hour',
  levelNumber: 5,
  worldNumber: 1,
  name: "The King's Last Hour: Fall of the Kingdom",
  description:
    'Enter the Clocktower during its fatal final hour, read the clockmaker’s slate, brace the tower walkway, trace the resonance siphon to World 2, and recover Chrono Fragment #1.',
  difficulty: 'VERY_HARD',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'clockmaker-slate',
      name: "Clockmaker's Final Log",
      type: 'LANDMARK',
      position: { x: -10, y: 0, z: -4 },
      initial: {
        PAST: clueSpec(
          'UNREAD_SLATE',
          'Chalked maintenance ledger left beside the shattered stairwell at 11:57.',
        ),
        PRESENT: inertSpec('WIPED_SLATE', 'Blank stone board.'),
        FUTURE: inertSpec('DUST_SLATE', 'Weather-pitted slate slab.'),
      },
      catalog: {
        PAST: {
          SLATE_READ: inertSpec(
            'SLATE_READ',
            'Clue Found: "11:57 — Outer districts failed BEFORE noon. Something beyond our century is siphoning the tower!"',
          ),
        },
      },
    },
    {
      id: 'royal-garden-tree',
      name: 'Royal Garden Tree',
      type: 'TREE',
      position: { x: -8, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('MATURE_TREE', 'Gilded royal oak in full bloom.', 'GROWTH_TIME', {
          treeGrowthState: 'MATURE_TREE',
        }),
        PRESENT: inertSpec('DEPLETED_TREE', 'Faded stump.', { treeGrowthState: 'DEPLETED_TREE' }),
        FUTURE: inertSpec('DEPLETED_TREE', 'Petrified roots.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
      },
      catalog: {
        PAST: {
          DEPLETED_TREE: depletedSpec('Tree growth channeled into the tower scaffolding.', {
            treeGrowthState: 'DEPLETED_TREE',
          }),
        },
      },
    },
    {
      id: 'tower-beam-brace',
      name: 'Tower Structural Brace',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: targetSpec('ROTTED_BRACE', 'Weakened timber truss spanning the clocktower gap.', 'GROWTH_TIME'),
        PRESENT: inertSpec('COLLAPSED_SPAN', 'Sheared floor beams cut off the clock room.', {
          isSolid: false,
        }),
        FUTURE: inertSpec('CHASM', 'Broken masonry drops into the belfry void.', { isSolid: false }),
      },
      catalog: {
        PAST: {
          REINFORCED_BRACE: inertSpec('REINFORCED_BRACE', 'Living ironwood brace locks the bridge.', {
            isSolid: false,
            isWalkable: true,
          }),
        },
        PRESENT: {
          INTACT_WALKWAY: inertSpec('INTACT_WALKWAY', 'Sturdy tower bridge leads to the gearworks.', {
            isSolid: false,
            isWalkable: true,
          }),
        },
        FUTURE: {
          INTACT_WALKWAY: inertSpec('INTACT_WALKWAY', 'Fortified span reaches the summit belfry.', {
            isSolid: false,
            isWalkable: true,
          }),
        },
      },
    },
    {
      id: 'auxiliary-pendulum',
      name: 'Auxiliary Pendulum',
      type: 'MECHANISM',
      position: { x: -6, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('STILL_PENDULUM', 'Waiting beside the braced stairwell.'),
        PRESENT: sourceSpec(
          'CHARGED_PENDULUM',
          'Heavy brass pendulum still holding kinetic time.',
          'MECHANICAL_TIME',
        ),
        FUTURE: inertSpec('STOPPED_PENDULUM', 'Frozen in dust.'),
      },
      catalog: {
        PRESENT: {
          DEPLETED: depletedSpec('Pendulum kinetic charge drawn cleanly into the Chrono Core.'),
        },
      },
    },
    {
      id: 'main-clock-gears',
      name: 'Main Clock Gears',
      type: 'MECHANISM',
      position: { x: 4, y: 0, z: -3 },
      initial: {
        PAST: inertSpec('PRISTINE_GEARS', 'Stopped prior to the theft of the kingdom hour.'),
        PRESENT: targetSpec(
          'RUSTED_GEARS',
          'Seized main escapement awaiting mechanical motion.',
          'MECHANICAL_TIME',
          { isSolid: true },
        ),
        FUTURE: inertSpec('LOCKED_GEARS', 'Immobile clock face.'),
      },
      catalog: {
        PRESENT: {
          ROTATING_GEARS: inertSpec('ROTATING_GEARS', 'Great brass wheels turn cleanly once more!'),
        },
        FUTURE: {
          RESONANT_GEARS: sourceSpec(
            'RESONANT_GEARS',
            'Humming escapement radiates pure spark energy for the Clock Heart Core.',
            'ENERGY_TIME',
          ),
          DISCHARGED_GEARS: depletedSpec('Resonant pulse channeled into the Clock Heart Core.'),
        },
      },
    },
    {
      id: 'collapse-blackbox',
      name: 'Siphon Resonance Meter',
      type: 'LANDMARK',
      position: { x: 5, y: 0, z: 4 },
      initial: {
        PAST: inertSpec('UNTRIGGERED_GAUGE', 'Brass needle trembling before noon.'),
        PRESENT: inertSpec('DORMANT_METER', 'Restart the Main Clock Gears first to replay the siphon telemetry.'),
        FUTURE: inertSpec('MELTED_DIAL', 'Fused clockwork dial.'),
      },
      catalog: {
        PRESENT: {
          CLUE_READY: clueSpec(
            'CLUE_READY',
            'Spinning escapement relights the Resonance Meter—ready to inspect!',
          ),
          CASCADE_TRACED: inertSpec(
            'CASCADE_TRACED',
            'Truth Revealed: The stolen Kingdom years didn’t vanish—they were drained to stabilize The Fallen City!',
          ),
        },
      },
    },
    {
      id: 'clock-heart-core',
      name: 'Clock Heart Core',
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('FORGED_CORE', 'Unlit crystalline heart.'),
        PRESENT: inertSpec('DIM_CORE', 'Awaits repaired escapement.'),
        FUTURE: targetSpec(
          'FLICKERING_CORE',
          'Dim summit crystal awaiting Future energy transfer to chime the lost hour.',
          'ENERGY_TIME',
          { isSolid: true },
        ),
      },
      catalog: {
        FUTURE: {
          CHIMING_HEART: inertSpec(
            'CHIMING_HEART',
            'Radiant golden chimes echo — Chrono Fragment #1 materializes and opens World 2!',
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
      position: { x: -4, y: 0, z: -4 },
      unlockRequirementObjectiveId: 'obj-brace-tower',
    },
  ],
  actionTransitions: [
    extractTransition('royal-garden-tree', 'PAST', 'DEPLETED_TREE'),
    transferTransition('tower-beam-brace', 'PAST', 'REINFORCED_BRACE'),
    extractTransition('auxiliary-pendulum', 'PRESENT', 'DEPLETED'),
    transferTransition('main-clock-gears', 'PRESENT', 'ROTATING_GEARS'),
    extractTransition('main-clock-gears', 'FUTURE', 'DISCHARGED_GEARS'),
    transferTransition('clock-heart-core', 'FUTURE', 'CHIMING_HEART'),
  ],
  inspectTransitions: [
    inspectTransition('clockmaker-slate', 'PAST', 'SLATE_READ'),
    inspectTransition('collapse-blackbox', 'PRESENT', 'CASCADE_TRACED', ['obj-restore-clock-gears']),
  ],
  causalRules: [
    {
      id: 'l5-brace-present',
      triggerObjectId: 'tower-beam-brace',
      triggerEra: 'PAST',
      requiredStateKey: 'REINFORCED_BRACE',
      targetObjectId: 'tower-beam-brace',
      targetEra: 'PRESENT',
      nextStateKey: 'INTACT_WALKWAY',
      summary: 'Reinforced 1920 tower brace keeps the 2026 clock room walkable.',
    },
    {
      id: 'l5-brace-future',
      triggerObjectId: 'tower-beam-brace',
      triggerEra: 'PRESENT',
      requiredStateKey: 'INTACT_WALKWAY',
      targetObjectId: 'tower-beam-brace',
      targetEra: 'FUTURE',
      nextStateKey: 'INTACT_WALKWAY',
      summary: 'Walkway holds into 2126.',
    },
    {
      id: 'l5-meter-unlock',
      triggerObjectId: 'main-clock-gears',
      triggerEra: 'PRESENT',
      requiredStateKey: 'ROTATING_GEARS',
      targetObjectId: 'collapse-blackbox',
      targetEra: 'PRESENT',
      nextStateKey: 'CLUE_READY',
      summary: 'Restarting the clock gears powers the Siphon Resonance Meter in 2026.',
    },
    {
      id: 'l5-gears-future',
      triggerObjectId: 'main-clock-gears',
      triggerEra: 'PRESENT',
      requiredStateKey: 'ROTATING_GEARS',
      targetObjectId: 'main-clock-gears',
      targetEra: 'FUTURE',
      nextStateKey: 'RESONANT_GEARS',
      summary: 'Turning gears generate harvestable Energy Time in 2126.',
    },
  ],
  objectives: [
    objRule(
      'obj-slate-clue',
      '1920: Inspect the Clockmaker’s Final Log to reconstruct when the collapse began.',
      'PAST',
      'clockmaker-slate',
      'SLATE_READ',
      1,
    ),
    objRule(
      'obj-brace-tower',
      '1920: Extract Royal Garden Tree and reinforce Tower Structural Brace.',
      'PAST',
      'tower-beam-brace',
      'REINFORCED_BRACE',
      2,
    ),
    objRule(
      'obj-restore-clock-gears',
      '2026: Collect Energy Well and transfer Pendulum motion to Main Clock Gears.',
      'PRESENT',
      'main-clock-gears',
      'ROTATING_GEARS',
      3,
    ),
    objRule(
      'obj-cascade-clue',
      '2026: Inspect the Siphon Resonance Meter to uncover where the stolen years went.',
      'PRESENT',
      'collapse-blackbox',
      'CASCADE_TRACED',
      4,
    ),
    objRule(
      'obj-ignite-clock-core',
      '2126: Extract Resonant Gear spark and ignite the Clock Heart Core.',
      'FUTURE',
      'clock-heart-core',
      'CHIMING_HEART',
      5,
    ),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: [
      'obj-slate-clue',
      'obj-brace-tower',
      'obj-restore-clock-gears',
      'obj-cascade-clue',
      'obj-ignite-clock-core',
    ],
    requiresOrderedObjectives: true,
  },
  reward: worldReward(
    'silent-streets',
    'Chrono Fragment #1 recovered — World 2: The Fallen City unlocked.',
    {
      unlocksWorldId: WORLD_IDS[1],
      chronoFragmentId: CHRONO_FRAGMENT_IDS[0],
    },
  ),
});

// ============================================================================
// WORLD 2 — THE FALLEN CITY (Levels 6–10; ONLY Level 6 playable in release)
// ============================================================================

export const LEVEL_6_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'silent-streets',
  levelNumber: 6,
  worldNumber: 2,
  name: 'The Silent Streets: The Last Signal',
  description:
    'Follow the siphon trace into World 2’s dead metropolis, decode an evacuation log, deploy steel girders across the sinkhole, and intercept the chilling Last Signal.',
  difficulty: 'EASY',
  startingTimeline: TIMELINE_ERAS.PRESENT,
  playerSpawn: { x: -12, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'evac-dispatch',
      name: 'Precinct Evacuation Board',
      type: 'LANDMARK',
      position: { x: -10, y: 0, z: -4 },
      initial: {
        PAST: inertSpec('CITY_BILLBOARD', 'Pre-collapse avenue trolley timetable.'),
        PRESENT: clueSpec(
          'UNREAD_DISPATCH',
          'Flickering emergency street terminal pulsing from the blackout night.',
        ),
        FUTURE: inertSpec('HOLLOW_KIOSK', 'Rusted metal signpost.'),
      },
      catalog: {
        PRESENT: {
          DISPATCH_READ: inertSpec(
            'DISPATCH_READ',
            'Clue Found: Blackout hit at 00:00—same millisecond the Lost Kingdom vanished! Relay signal still pings from East Plaza.',
          ),
        },
      },
    },
    {
      id: 'unused-winch-motor',
      name: 'Unused Winch Motor',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec(
          'MINT_MOTOR',
          'Pristine 1920 rail-yard winch motor coiled with mechanical time.',
          'MECHANICAL_TIME',
        ),
        PRESENT: inertSpec('SCRAP_MOTOR', 'Scrap iron carcass.'),
        FUTURE: inertSpec('CORRODED_HUSK', 'Rusted metal husk.'),
      },
      catalog: {
        PAST: {
          DEPLETED: depletedSpec('Winch motor mechanical charge harvested.'),
        },
      },
    },
    {
      id: 'construction-loader',
      name: 'Construction Loader',
      type: 'MECHANISM',
      position: { x: -5, y: 0, z: 2 },
      initial: {
        PAST: inertSpec('DEPOT_BLUEPRINT', 'Survey peg marking future avenue excavation.'),
        PRESENT: targetSpec(
          'STALLED_LOADER',
          'Modern hydraulic crane stalled beside steel road plates—needs mechanical drive.',
          'MECHANICAL_TIME',
          { isSolid: true },
        ),
        FUTURE: inertSpec('MOSSY_CHASSIS', 'Overgrown loader framing the walkway.'),
      },
      catalog: {
        PRESENT: {
          GIRDER_DEPLOYED: inertSpec(
            'GIRDER_DEPLOYED',
            'Hydraulics roar alive, swinging steel girders cleanly across the sinkhole!',
          ),
        },
      },
    },
    {
      id: 'street-ramp',
      name: 'Steel Girder Span',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('COBBLESTONE_ROAD', 'Unbroken 1920 avenue roadbed.', {
          isSolid: false,
          isWalkable: true,
        }),
        PRESENT: inertSpec('SINKHOLE_GAP', 'Collapsed asphalt blocks passage toward the signal tower.', {
          isSolid: false,
        }),
        FUTURE: inertSpec('OPEN_ABYSS', 'Flooded street trench cuts off East Plaza.', {
          isSolid: false,
        }),
      },
      catalog: {
        PRESENT: {
          GIRDER_SPAN: inertSpec('GIRDER_SPAN', 'Steel girders bridge the 2026 sinkhole cleanly.', {
            isSolid: false,
            isWalkable: true,
          }),
        },
        FUTURE: {
          OVERGROWN_SPAN: inertSpec(
            'OVERGROWN_SPAN',
            'Moss-bound steel walkway spans straight to the Transmission Console in 2126.',
            { isSolid: false, isWalkable: true },
          ),
        },
      },
    },
    {
      id: 'crashed-drone-log',
      name: 'Recon Drone Black Box',
      type: 'LANDMARK',
      position: { x: 5, y: 0, z: 4 },
      initial: {
        PAST: inertSpec('EMPTY_CURB', 'Quiet brick sidewalk in 1920.'),
        PRESENT: clueSpec(
          'UNREAD_DRONE',
          'Downed civic telemetry drone blinking amber on the far side of the sinkhole.',
        ),
        FUTURE: inertSpec('SHATTERED_SHELL', 'Crushed carbon drone casing.'),
      },
      catalog: {
        PRESENT: {
          DRONE_DECODED: inertSpec(
            'DRONE_DECODED',
            'Clue Found: Drone locked onto a high-band signal at the Future Relay Dish—power the dish in 2126 to decode the sender!',
          ),
        },
      },
    },
    {
      id: 'substation-capacitor',
      name: 'Substation Backup Cell',
      type: 'MECHANISM',
      position: { x: 4, y: 0, z: -4 },
      initial: {
        PAST: inertSpec('COPPER_COIL', 'Unwired depot transformer coil.'),
        PRESENT: sourceSpec(
          'CHARGED_CELL',
          'Reserve avenue transformer cell holding unspent Energy Time.',
          'ENERGY_TIME',
        ),
        FUTURE: inertSpec('EMPTY_CELL', 'Drained battery shell.'),
      },
      catalog: {
        PRESENT: {
          DEPLETED: depletedSpec('Backup Energy Time extracted cleanly into your Chrono Core.'),
        },
      },
    },
    {
      id: 'signal-relay-dish',
      name: 'Signal Relay Dish',
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: -3 },
      initial: {
        PAST: inertSpec('SURVEY_POLE', 'Steel foundation for future comms mast.'),
        PRESENT: inertSpec('UNPOWERED_DISH', 'Relay dish offline until Future console locks frequency.'),
        FUTURE: targetSpec(
          'DARK_RELAY_DISH',
          'Tall Future parabolic dish awaiting Energy Time to boost the final signal.',
          'ENERGY_TIME',
          { isSolid: true },
        ),
      },
      catalog: {
        FUTURE: {
          RELAY_ACTIVE: inertSpec(
            'RELAY_ACTIVE',
            'Relay dish locks beam onto the Transmission Console!',
          ),
        },
      },
    },
    {
      id: 'transmission-console',
      name: 'Signal Transmission Console',
      type: 'LANDMARK',
      position: { x: 8, y: 0, z: 3 },
      initial: {
        PAST: inertSpec('JUNCTION_BOX', 'Early municipal telegraph box.'),
        PRESENT: inertSpec('STATIC_TERMINAL', 'Needs boosted signal in 2126 to decode full packet.'),
        FUTURE: inertSpec('SCRAMBLED_CONSOLE', 'Power the Signal Relay Dish in 2126 to clarify this terminal.'),
      },
      catalog: {
        FUTURE: {
          SIGNAL_LOCKED_READY: clueSpec(
            'SIGNAL_LOCKED_READY',
            'Encrypted voice packet buffered at 100% — ready to inspect and decode!',
          ),
          SIGNAL_DECODED: inertSpec(
            'SIGNAL_DECODED',
            'THE LAST SIGNAL: "Arin—both collapses share YOUR Chrono Core frequency. Come find the truth in Substation Zero." [To Be Continued]',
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
      position: { x: -4, y: 0, z: -4 },
      unlockRequirementObjectiveId: 'obj-restore-loader',
    },
  ],
  actionTransitions: [
    extractTransition('unused-winch-motor', 'PAST', 'DEPLETED'),
    transferTransition('construction-loader', 'PRESENT', 'GIRDER_DEPLOYED'),
    extractTransition('substation-capacitor', 'PRESENT', 'DEPLETED'),
    transferTransition('signal-relay-dish', 'FUTURE', 'RELAY_ACTIVE'),
  ],
  inspectTransitions: [
    inspectTransition('evac-dispatch', 'PRESENT', 'DISPATCH_READ'),
    inspectTransition('crashed-drone-log', 'PRESENT', 'DRONE_DECODED', ['obj-restore-loader']),
    inspectTransition('transmission-console', 'FUTURE', 'SIGNAL_DECODED', ['obj-power-relay']),
  ],
  causalRules: [
    {
      id: 'l6-span-present',
      triggerObjectId: 'construction-loader',
      triggerEra: 'PRESENT',
      requiredStateKey: 'GIRDER_DEPLOYED',
      targetObjectId: 'street-ramp',
      targetEra: 'PRESENT',
      nextStateKey: 'GIRDER_SPAN',
      summary: 'Restored loader deploys girders across the 2026 sinkhole.',
    },
    {
      id: 'l6-span-future',
      triggerObjectId: 'street-ramp',
      triggerEra: 'PRESENT',
      requiredStateKey: 'GIRDER_SPAN',
      targetObjectId: 'street-ramp',
      targetEra: 'FUTURE',
      nextStateKey: 'OVERGROWN_SPAN',
      summary: 'Shifted steel span holds firm as a walkable bridge in 2126.',
    },
    {
      id: 'l6-console-ready',
      triggerObjectId: 'signal-relay-dish',
      triggerEra: 'FUTURE',
      requiredStateKey: 'RELAY_ACTIVE',
      targetObjectId: 'transmission-console',
      targetEra: 'FUTURE',
      nextStateKey: 'SIGNAL_LOCKED_READY',
      summary: 'Boosted relay unlocks the encrypted packet on the 2126 Transmission Console.',
    },
  ],
  objectives: [
    objRule(
      'obj-dispatch-clue',
      '2026: Inspect the Precinct Evacuation Board to trace the synchronous blackout.',
      'PRESENT',
      'evac-dispatch',
      'DISPATCH_READ',
      1,
    ),
    objRule(
      'obj-restore-loader',
      '1920 -> 2026: Extract Winch Motor and drive Construction Loader to bridge the avenue.',
      'PRESENT',
      'construction-loader',
      'GIRDER_DEPLOYED',
      2,
    ),
    objRule(
      'obj-drone-clue',
      '2026: Recharge at the Energy Well, cross the girder span, and inspect the Recon Drone.',
      'PRESENT',
      'crashed-drone-log',
      'DRONE_DECODED',
      3,
    ),
    objRule(
      'obj-power-relay',
      '2026 -> 2126: Extract Substation Backup Cell and power the Signal Relay Dish.',
      'FUTURE',
      'signal-relay-dish',
      'RELAY_ACTIVE',
      4,
    ),
    objRule(
      'obj-decode-signal',
      '2126: Inspect the Signal Transmission Console to decode The Last Signal.',
      'FUTURE',
      'transmission-console',
      'SIGNAL_DECODED',
      5,
    ),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: [
      'obj-dispatch-clue',
      'obj-restore-loader',
      'obj-drone-clue',
      'obj-power-relay',
      'obj-decode-signal',
    ],
    requiresOrderedObjectives: true,
  },
  starThresholds: { threeStarMinEnergy: 50, twoStarMinEnergy: 25 },
  reward: worldReward(
    'powerless',
    'Last Signal decoded — Levels 7–25 await your journey into Substation Zero (Future Release).',
  ),
});

export const LEVEL_7_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'powerless',
  levelNumber: 7,
  worldNumber: 2,
  name: 'Powerless',
  description:
    'Bring Substation Generators Alpha, Beta, and Gamma online in strict sequence to power the city elevator.',
  difficulty: 'MEDIUM',
  startingTimeline: TIMELINE_ERAS.PRESENT,
  playerSpawn: { x: -17, y: 0, z: 6 },
  objects: [
    {
      id: 'backup-flywheel',
      name: 'Backup Flywheel',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec(
          'SPINNING_FLYWHEEL',
          'Heavy iron flywheel humming with surplus electrical momentum.',
          'ENERGY_TIME',
        ),
        PRESENT: inertSpec('STILL_FLYWHEEL', 'Frozen in dry grease.'),
        FUTURE: inertSpec('RELIC_WHEEL', 'Silent industrial artifact.'),
      },
      catalog: {
        PAST: { DEPLETED: depletedSpec('Flywheel kinetic surge harvested.') },
      },
    },
    {
      id: 'generator-alpha',
      name: 'Generator Alpha',
      type: 'MECHANISM',
      position: { x: -5, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('FOUNDATION_ALPHA', 'Concrete turbine plinth.'),
        PRESENT: targetSpec(
          'DEAD_ALPHA',
          'Substation Bay 1 — awaiting clean Energy Time.',
          'ENERGY_TIME',
          { isSolid: true },
        ),
        FUTURE: inertSpec('IDLE_ALPHA', 'Darkened housing.'),
      },
      catalog: {
        PRESENT: {
          ALPHA_ONLINE: inertSpec(
            'ALPHA_ONLINE',
            'Generator Alpha hums steady green, unlocking Bay 2 & Energy Well.',
          ),
        },
      },
    },
    {
      id: 'steam-capacitor',
      name: 'Steam Capacitor',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec(
          'PRESSURIZED_CAP',
          '1920 boiler capacitor holding crisp Energy Time.',
          'ENERGY_TIME',
        ),
        PRESENT: inertSpec('VENTED_CAP', 'Depressurized vessel.'),
        FUTURE: inertSpec('EMPTY_SHELL', 'Rusted cylinder.'),
      },
      catalog: {
        PAST: { DEPLETED: depletedSpec('Capacitor charge extracted cleanly.') },
      },
    },
    {
      id: 'generator-beta',
      name: 'Generator Beta',
      type: 'MECHANISM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('FOUNDATION_BETA', 'Copper busbar base.'),
        PRESENT: inertSpec('LOCKED_BETA', 'Breaker locked until Generator Alpha comes online.'),
        FUTURE: inertSpec('DARK_BETA', 'Cold copper coils.'),
      },
      catalog: {
        PRESENT: {
          READY_BETA: targetSpec(
            'READY_BETA',
            'Substation Bay 2 energized — ready for Energy Time transfer.',
            'ENERGY_TIME',
            { isSolid: true },
          ),
          BETA_ONLINE: inertSpec(
            'BETA_ONLINE',
            'Generator Beta syncs at 60Hz, feeding surge current into Future relay!',
          ),
        },
        FUTURE: {
          BETA_FEED_SOURCE: sourceSpec(
            'BETA_FEED_SOURCE',
            'Live Beta output conduit ready to spark Generator Gamma.',
            'ENERGY_TIME',
          ),
          DISCHARGED_FEED: depletedSpec('Surge transferred to Generator Gamma.'),
        },
      },
    },
    {
      id: 'generator-gamma',
      name: 'Generator Gamma',
      type: 'MECHANISM',
      position: { x: 5, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('CONDUIT_PIT', 'Unbuilt northern bay.'),
        PRESENT: inertSpec('UNWIRED_GAMMA', 'Transformer awaiting Future sync.'),
        FUTURE: inertSpec('OFFLINE_GAMMA', 'Requires Alpha and Beta online before engagement.'),
      },
      catalog: {
        FUTURE: {
          READY_GAMMA: targetSpec(
            'READY_GAMMA',
            'Automated transformer primed — transfer Energy Time from Beta feed!',
            'ENERGY_TIME',
            { isSolid: true },
          ),
          GAMMA_ONLINE: inertSpec(
            'GAMMA_ONLINE',
            'All three turbine bays surge alive — city elevator illuminated!',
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
      position: { x: -3, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-alpha',
    },
  ],
  actionTransitions: [
    extractTransition('backup-flywheel', 'PAST', 'DEPLETED'),
    transferTransition('generator-alpha', 'PRESENT', 'ALPHA_ONLINE'),
    extractTransition('steam-capacitor', 'PAST', 'DEPLETED'),
    transferTransition('generator-beta', 'PRESENT', 'BETA_ONLINE'),
    extractTransition('generator-beta', 'FUTURE', 'DISCHARGED_FEED'),
    transferTransition('generator-gamma', 'FUTURE', 'GAMMA_ONLINE'),
  ],
  causalRules: [
    {
      id: 'l7-beta-unlock',
      triggerObjectId: 'generator-alpha',
      triggerEra: 'PRESENT',
      requiredStateKey: 'ALPHA_ONLINE',
      targetObjectId: 'generator-beta',
      targetEra: 'PRESENT',
      nextStateKey: 'READY_BETA',
      summary: 'Online Generator Alpha unlocks Generator Beta breaker.',
    },
    {
      id: 'l7-beta-future-source',
      triggerObjectId: 'generator-beta',
      triggerEra: 'PRESENT',
      requiredStateKey: 'BETA_ONLINE',
      targetObjectId: 'generator-beta',
      targetEra: 'FUTURE',
      nextStateKey: 'BETA_FEED_SOURCE',
      summary: 'Active Alpha + Beta carry live surge current into 2126.',
    },
    {
      id: 'l7-gamma-unlock',
      triggerObjectId: 'generator-beta',
      triggerEra: 'FUTURE',
      requiredStateKey: 'BETA_FEED_SOURCE',
      targetObjectId: 'generator-gamma',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_GAMMA',
      summary: 'Automated Gamma transformer opens for final synchronization.',
    },
  ],
  objectives: [
    objRule('obj-alpha', 'Power Generator Alpha in PRESENT (2026).', 'PRESENT', 'generator-alpha', 'ALPHA_ONLINE', 1),
    objRule('obj-beta', 'Collect Energy Well and power Generator Beta in PRESENT (2026).', 'PRESENT', 'generator-beta', 'BETA_ONLINE', 2),
    objRule('obj-gamma', 'Energize Generator Gamma in FUTURE (2126).', 'FUTURE', 'generator-gamma', 'GAMMA_ONLINE', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-alpha', 'obj-beta', 'obj-gamma'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('collapsed-tower', 'Research tower elevator network restored.'),
});

export const LEVEL_8_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'collapsed-tower',
  levelNumber: 8,
  worldNumber: 2,
  name: 'The Collapsed Tower',
  description:
    'Stabilize the research tower mid-floor truss and restore the freight elevator motor to reach the roof lab.',
  difficulty: 'MEDIUM_HARD',
  startingTimeline: TIMELINE_ERAS.PRESENT,
  playerSpawn: { x: -12, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'foundation-pillar',
      name: '1920 Foundation Pillar',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec(
          'STEEL_COLUMN',
          'Sound riveted steel column holding structural Mechanical Time.',
          'MECHANICAL_TIME',
        ),
        PRESENT: inertSpec('BENT_COLUMN', 'Twisted steel pylon.'),
        FUTURE: inertSpec('MOSS_PILLAR', 'Vined steel post.'),
      },
      catalog: {
        PAST: { DEPLETED: depletedSpec('Structural brace time drawn cleanly.') },
      },
    },
    {
      id: 'mid-floor-truss',
      name: 'Mid-Floor Truss',
      type: 'PLATFORM',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('OPEN_CATWALK', 'Intact 1920 steel walkway.', {
          isSolid: false,
          isWalkable: true,
        }),
        PRESENT: targetSpec(
          'BUCKLED_TRUSS',
          'Collapsed atrium girder awaiting structural reinforcement.',
          'MECHANICAL_TIME',
          { isSolid: false },
        ),
        FUTURE: inertSpec('FALLEN_SHAFTS', 'Deep elevator shaft blocks passage.', {
          isSolid: false,
        }),
      },
      catalog: {
        PRESENT: {
          STABILIZED_TRUSS: inertSpec('STABILIZED_TRUSS', 'Stabilized truss supports crossing.', {
            isSolid: false,
            isWalkable: true,
          }),
        },
        FUTURE: {
          VINE_LATTICE_BRIDGE: inertSpec(
            'VINE_LATTICE_BRIDGE',
            'Vines weave tightly over the braced steel truss to form a bridge.',
            { isSolid: false, isWalkable: true },
          ),
        },
      },
    },
    {
      id: 'freight-battery',
      name: 'Freight Battery Bank',
      type: 'MECHANISM',
      position: { x: -6, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec(
          'FULL_CELL',
          'Lead-acid warehouse bank humming with Energy Time.',
          'ENERGY_TIME',
        ),
        PRESENT: inertSpec('CORRODED_CELL', 'Drained battery rack.'),
        FUTURE: inertSpec('SCAVENGED_RACK', 'Hollow casing.'),
      },
      catalog: {
        PAST: { DEPLETED: depletedSpec('Freight cell energy extracted.') },
      },
    },
    {
      id: 'elevator-motor',
      name: 'Elevator Lift Motor',
      type: 'MECHANISM',
      position: { x: 6, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('WINCH_BASE', '1920 pulley frame.'),
        PRESENT: inertSpec('BURNT_MOTOR', 'Fused copper windings.'),
        FUTURE: targetSpec(
          'DORMANT_MOTOR',
          'Modernized lift turbine ready for clean Energy Time.',
          'ENERGY_TIME',
          { isSolid: true },
        ),
      },
      catalog: {
        FUTURE: {
          ACTIVE_LIFT: inertSpec(
            'ACTIVE_LIFT',
            'Lift rises quietly to the Roof Lab Chrono Anchor!',
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 10, y: 0, z: 0 }),
  ],
  actionTransitions: [
    extractTransition('foundation-pillar', 'PAST', 'DEPLETED'),
    transferTransition('mid-floor-truss', 'PRESENT', 'STABILIZED_TRUSS'),
    extractTransition('freight-battery', 'PAST', 'DEPLETED'),
    transferTransition('elevator-motor', 'FUTURE', 'ACTIVE_LIFT'),
  ],
  causalRules: [
    {
      id: 'l8-truss-future',
      triggerObjectId: 'mid-floor-truss',
      triggerEra: 'PRESENT',
      requiredStateKey: 'STABILIZED_TRUSS',
      targetObjectId: 'mid-floor-truss',
      targetEra: 'FUTURE',
      nextStateKey: 'VINE_LATTICE_BRIDGE',
      summary: 'Stabilized 2026 truss grows into a firm 2126 vine crossing.',
    },
  ],
  objectives: [
    objRule(
      'obj-stabilize-truss',
      'Brace Mid-Floor Truss in PRESENT (2026) using PAST Foundation Pillar.',
      'FUTURE',
      'mid-floor-truss',
      'VINE_LATTICE_BRIDGE',
    ),
    objRule(
      'obj-power-elevator',
      'Extract Freight Battery in PAST (1920) and energize Elevator Motor in FUTURE (2126).',
      'FUTURE',
      'elevator-motor',
      'ACTIVE_LIFT',
    ),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-stabilize-truss', 'obj-power-elevator'],
  },
  reward: worldReward('last-signal', 'Research logs reveal a distress transmission beneath the lab.'),
});

export const LEVEL_9_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'last-signal',
  levelNumber: 9,
  worldNumber: 2,
  name: 'The Last Signal',
  description:
    'Rebuild the power relay, communication antenna, and Future signal processor in sequence to decode the hidden recording.',
  difficulty: 'HARD',
  startingTimeline: TIMELINE_ERAS.PRESENT,
  playerSpawn: { x: -12, y: 0, z: 4 },
  objects: [
    {
      id: 'copper-coil-bank',
      name: 'Copper Coil Bank',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec('LIVE_COILS', 'Hand-wound 1920 radio coils.', 'ENERGY_TIME'),
        PRESENT: inertSpec('OXIDIZED_COILS', 'Green patina covers dead copper.'),
        FUTURE: inertSpec('SCRAPPED_COILS', 'Empty bay.'),
      },
      catalog: {
        PAST: { DEPLETED: depletedSpec('Coil electrical charge drawn.') },
      },
    },
    {
      id: 'power-relay',
      name: 'Substation Power Relay',
      type: 'MECHANISM',
      position: { x: -5, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('RELAY_WALL', 'Concrete bunker alcove.'),
        PRESENT: targetSpec('BLOWN_RELAY', 'Burnt power relay awaiting clean current.', 'ENERGY_TIME', {
          isSolid: true,
        }),
        FUTURE: inertSpec('UNFED_RELAY', 'Dark server racks.'),
      },
      catalog: {
        PRESENT: {
          RELAY_ACTIVE: inertSpec('RELAY_ACTIVE', 'Relay hums green — Antenna Bay & Well unlocked!'),
        },
      },
    },
    {
      id: 'roof-beacon-dynamo',
      name: 'Beacon Dynamo',
      type: 'MECHANISM',
      position: { x: -8, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('CHARGED_DYNAMO', 'Intact brass signal dynamo.', 'MECHANICAL_TIME'),
        PRESENT: inertSpec('BROKEN_DYNAMO', 'Snapped drive shaft.'),
        FUTURE: inertSpec('DUST_DYNAMO', 'Fossilized casing.'),
      },
      catalog: {
        PAST: { DEPLETED: depletedSpec('Dynamo rotational force transferred.') },
      },
    },
    {
      id: 'comms-antenna',
      name: 'Communications Antenna',
      type: 'MECHANISM',
      position: { x: 1, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('MAST_BASE', 'Early radio mast footings.'),
        PRESENT: inertSpec('LOCKED_ANTENNA', 'Awaits Power Relay synchronization first.'),
        FUTURE: inertSpec('UNALIGNED_DISH', 'Twisted dish pointing at clouds.'),
      },
      catalog: {
        PRESENT: {
          READY_ANTENNA: targetSpec(
            'READY_ANTENNA',
            'Powered mast awaiting Mechanical Time to sweep into lock.',
            'MECHANICAL_TIME',
            { isSolid: true },
          ),
          ANTENNA_ALIGNED: inertSpec('ANTENNA_ALIGNED', 'Dish locks onto underground carrier wave!'),
        },
        FUTURE: {
          CARRIER_LOCK: sourceSpec(
            'CARRIER_LOCK',
            'Synchronized harmonic signal ready for Signal Processor calibration.',
            'ENERGY_TIME',
          ),
          DISCHARGED_CARRIER: depletedSpec('Encrypted signal piped into processor.'),
        },
      },
    },
    {
      id: 'signal-processor',
      name: 'Signal Processor',
      type: 'MECHANISM',
      position: { x: 6, y: 0, z: 2 },
      initial: {
        PAST: inertSpec('ARCHIVED_PLINTH', 'Subterranean chamber marker.'),
        PRESENT: inertSpec('RAW_SERVER', 'Encrypted telemetry spools.'),
        FUTURE: inertSpec('AWAITING_ANTENNA', 'Requires Relay -> Antenna lock before decoding.'),
      },
      catalog: {
        FUTURE: {
          READY_DECODE: targetSpec(
            'READY_DECODE',
            'Encrypted waveform pulsing — transfer Energy Time to decrypt!',
            'ENERGY_TIME',
            { isSolid: true },
          ),
          SIGNAL_DECODED: inertSpec(
            'SIGNAL_DECODED',
            'Decoded message: "Forgive me... the Chrono Core must not tear time apart."',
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
      position: { x: -2, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-relay',
    },
  ],
  actionTransitions: [
    extractTransition('copper-coil-bank', 'PAST', 'DEPLETED'),
    transferTransition('power-relay', 'PRESENT', 'RELAY_ACTIVE'),
    extractTransition('roof-beacon-dynamo', 'PAST', 'DEPLETED'),
    transferTransition('comms-antenna', 'PRESENT', 'ANTENNA_ALIGNED'),
    extractTransition('comms-antenna', 'FUTURE', 'DISCHARGED_CARRIER'),
    transferTransition('signal-processor', 'FUTURE', 'SIGNAL_DECODED'),
  ],
  causalRules: [
    {
      id: 'l9-antenna-unlock',
      triggerObjectId: 'power-relay',
      triggerEra: 'PRESENT',
      requiredStateKey: 'RELAY_ACTIVE',
      targetObjectId: 'comms-antenna',
      targetEra: 'PRESENT',
      nextStateKey: 'READY_ANTENNA',
      summary: 'Active Power Relay frees the Communication Antenna servo.',
    },
    {
      id: 'l9-carrier-future',
      triggerObjectId: 'comms-antenna',
      triggerEra: 'PRESENT',
      requiredStateKey: 'ANTENNA_ALIGNED',
      targetObjectId: 'comms-antenna',
      targetEra: 'FUTURE',
      nextStateKey: 'CARRIER_LOCK',
      summary: 'Aligned antenna maintains a clean signal carrier into 2126.',
    },
    {
      id: 'l9-processor-unlock',
      triggerObjectId: 'comms-antenna',
      triggerEra: 'FUTURE',
      requiredStateKey: 'CARRIER_LOCK',
      targetObjectId: 'signal-processor',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_DECODE',
      summary: 'Signal Processor unlocks for final decoding.',
    },
  ],
  objectives: [
    objRule('obj-relay', 'Restore Power Relay in PRESENT (2026).', 'PRESENT', 'power-relay', 'RELAY_ACTIVE', 1),
    objRule('obj-antenna', 'Collect Energy Well and align Comms Antenna in PRESENT (2026).', 'PRESENT', 'comms-antenna', 'ANTENNA_ALIGNED', 2),
    objRule('obj-decode', 'Decode the Signal Processor in FUTURE (2126).', 'FUTURE', 'signal-processor', 'SIGNAL_DECODED', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-relay', 'obj-antenna', 'obj-decode'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('city-that-never-was', 'Reactor corridor beneath the city unsealed.'),
});

export const LEVEL_10_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'city-that-never-was',
  levelNumber: 10,
  worldNumber: 2,
  name: 'The City That Never Was',
  description:
    'Fortify reactor containment in 1920, regulate power in 2026, and trigger Future shutdown to recover Chrono Fragment 2.',
  difficulty: 'VERY_HARD',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 4 },
  objects: [
    {
      id: 'cooling-tank-reserve',
      name: 'Cooling Tank Reserve',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec('FULL_RESERVE', 'Pressurized 1920 cryogenic cylinder.', 'MECHANICAL_TIME'),
        PRESENT: inertSpec('CRACKED_TANK', 'Empty steel drum.'),
        FUTURE: inertSpec('SCORCHED_DRUM', 'Melted tank remains.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Cryo seal pressure extracted.') } },
    },
    {
      id: 'containment-ring',
      name: 'Reactor Containment Ring',
      type: 'MECHANISM',
      position: { x: -5, y: 0, z: -2 },
      initial: {
        PAST: targetSpec('FRACTURED_RING', 'Early reactor foundation cracked before assembly.', 'MECHANICAL_TIME', {
          isSolid: true,
        }),
        PRESENT: inertSpec('OVERLOADED_RING', 'Containment fails without 1920 bracing.'),
        FUTURE: inertSpec('MELTDOWN_FRAME', 'Warped alloy struts.'),
      },
      catalog: {
        PAST: { SEALED_RING: inertSpec('SEALED_RING', 'Foundation welded cleanly.') },
        PRESENT: { STABLE_GALLERY: inertSpec('STABLE_GALLERY', 'Containment holds steady at zero leak.') },
      },
    },
    {
      id: 'regulator-capacitor',
      name: 'Regulator Capacitor',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('LIVE_CAPACITOR', 'Fresh industrial bank charged cleanly.', 'ENERGY_TIME'),
        PRESENT: inertSpec('DEAD_BANK', 'Burnt fuses.'),
        FUTURE: inertSpec('EMPTY_FRAME', 'Hollow rack.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Capacitor charge stored in Chrono Core.') } },
    },
    {
      id: 'energy-regulator',
      name: 'Energy Regulator',
      type: 'MECHANISM',
      position: { x: 2, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('PROTOTYPE_COIL', 'Unwired copper cage.'),
        PRESENT: inertSpec('LOCKED_REGULATOR', 'Cannot regulate until 1920 Containment Ring holds.'),
        FUTURE: inertSpec('OVERCHARGED', 'Pulsing uncontrollably.'),
      },
      catalog: {
        PRESENT: {
          READY_REGULATOR: targetSpec('READY_REGULATOR', 'Stabilized bay — inject Energy Time!', 'ENERGY_TIME', {
            isSolid: true,
          }),
          REGULATED_FLOW: inertSpec('REGULATED_FLOW', 'Flux needles settle smoothly into safe bounds.'),
        },
        FUTURE: {
          SAFE_CONDUIT: sourceSpec(
            'SAFE_CONDUIT',
            'Harmonic shutdown pulse ready to trigger Time Sync Console.',
            'ENERGY_TIME',
          ),
          DISCHARGED_CONDUIT: depletedSpec('Shutdown pulse transmitted to Time Sync Console.'),
        },
      },
    },
    {
      id: 'time-sync-console',
      name: 'Time Sync Console',
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: 2 },
      initial: {
        PAST: inertSpec('SURVEY_TABLE', 'Reactor blueprints spread wide.'),
        PRESENT: inertSpec('LOCKED_TERMINAL', 'Awaiting harmonic flux lock.'),
        FUTURE: inertSpec('CRITICAL_CONSOLE', 'Red alarm light awaits stable regulation.'),
      },
      catalog: {
        FUTURE: {
          READY_SHUTDOWN: targetSpec(
            'READY_SHUTDOWN',
            'Safety interlocks cleared — transfer Energy Time to shut down reactor!',
            'ENERGY_TIME',
            { isSolid: true },
          ),
          SHUTDOWN_COMPLETE: inertSpec(
            'SHUTDOWN_COMPLETE',
            'Temporal reactor powered down cleanly; Chrono Fragment #2 stabilized!',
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
      position: { x: -1, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-containment',
    },
  ],
  actionTransitions: [
    extractTransition('cooling-tank-reserve', 'PAST', 'DEPLETED'),
    transferTransition('containment-ring', 'PAST', 'SEALED_RING'),
    extractTransition('regulator-capacitor', 'PAST', 'DEPLETED'),
    transferTransition('energy-regulator', 'PRESENT', 'REGULATED_FLOW'),
    extractTransition('energy-regulator', 'FUTURE', 'DISCHARGED_CONDUIT'),
    transferTransition('time-sync-console', 'FUTURE', 'SHUTDOWN_COMPLETE'),
  ],
  causalRules: [
    {
      id: 'l10-ring-present',
      triggerObjectId: 'containment-ring',
      triggerEra: 'PAST',
      requiredStateKey: 'SEALED_RING',
      targetObjectId: 'containment-ring',
      targetEra: 'PRESENT',
      nextStateKey: 'STABLE_GALLERY',
      summary: 'Intact 1920 containment ring prevents 2026 core leakage.',
    },
    {
      id: 'l10-regulator-unlock',
      triggerObjectId: 'containment-ring',
      triggerEra: 'PRESENT',
      requiredStateKey: 'STABLE_GALLERY',
      targetObjectId: 'energy-regulator',
      targetEra: 'PRESENT',
      nextStateKey: 'READY_REGULATOR',
      summary: 'Safe containment opens the Energy Regulator terminal.',
    },
    {
      id: 'l10-regulator-future',
      triggerObjectId: 'energy-regulator',
      triggerEra: 'PRESENT',
      requiredStateKey: 'REGULATED_FLOW',
      targetObjectId: 'energy-regulator',
      targetEra: 'FUTURE',
      nextStateKey: 'SAFE_CONDUIT',
      summary: 'Calm flux allows safe Future reactor shutdown.',
    },
    {
      id: 'l10-console-unlock',
      triggerObjectId: 'energy-regulator',
      triggerEra: 'FUTURE',
      requiredStateKey: 'SAFE_CONDUIT',
      targetObjectId: 'time-sync-console',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_SHUTDOWN',
      summary: 'Time Sync Console ready for override.',
    },
  ],
  objectives: [
    objRule('obj-containment', 'Seal Containment Ring in PAST (1920).', 'PAST', 'containment-ring', 'SEALED_RING', 1),
    objRule('obj-regulate', 'Collect Energy Well and stabilize Energy Regulator in PRESENT (2026).', 'PRESENT', 'energy-regulator', 'REGULATED_FLOW', 2),
    objRule('obj-shutdown', 'Trigger Time Sync Console shutdown in FUTURE (2126).', 'FUTURE', 'time-sync-console', 'SHUTDOWN_COMPLETE', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-containment', 'obj-regulate', 'obj-shutdown'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward(
    'beneath-the-waves',
    'Chrono Fragment #2 recovered — World 3: The Sunken Era unlocked.',
    {
      unlocksWorldId: WORLD_IDS[2],
      chronoFragmentId: CHRONO_FRAGMENT_IDS[1],
    },
  ),
});

// ============================================================================
// WORLD 3 — THE SUNKEN ERA (Levels 11–15)
// ============================================================================

export const LEVEL_11_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'beneath-the-waves',
  levelNumber: 11,
  worldNumber: 3,
  name: 'Beneath the Waves',
  description:
    'Revive an ancient seabed water-control valve so restored ocean currents sweep clear the sunken archway.',
  difficulty: 'MEDIUM',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 4 },
  crossing: {
    hasCrossing: true,
    centerX: 0,
    width: 3,
    westAnchor: { x: -3.5, y: 0, z: 0 },
    eastAnchor: { x: 3.5, y: 0, z: 0 },
  },
  objects: [
    {
      id: 'ancient-coral-cluster',
      name: 'Ancient Coral Cluster',
      type: 'TREE',
      position: { x: -8, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec('LIVING_CORAL', 'Tidal reef teeming with Growth Time.', 'GROWTH_TIME', {
          treeGrowthState: 'MATURE_TREE',
        }),
        PRESENT: inertSpec('BLEACHED_CORAL', 'Submerged reef skeleton.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
        FUTURE: inertSpec('SILTED_CORAL', 'Buried reef ridge.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
      },
      catalog: {
        PAST: {
          DEPLETED: depletedSpec('Coral growth pulse harvested.', {
            treeGrowthState: 'DEPLETED_TREE',
          }),
        },
      },
    },
    {
      id: 'water-gate-valve',
      name: 'Sunken Water-Gate Valve',
      type: 'BRIDGE',
      position: { x: 0, y: 0, z: 0 },
      initial: {
        PAST: inertSpec('TIDAL_SLUICE', 'Dry limestone channel at low tide.', {
          bridgeState: 'BROKEN_WOODEN',
        }),
        PRESENT: targetSpec(
          'ENCRUSTED_VALVE',
          'Barnacle-locked bronze valve stalled beneath collapsed reef debris.',
          'GROWTH_TIME',
          { isSolid: false },
        ),
        FUTURE: inertSpec('BLOCKED_ARCH', 'Silt-choked rubble blocks entry.', {
          isSolid: false,
          bridgeState: 'RUINED_CROSSING',
        }),
      },
      catalog: {
        PRESENT: {
          CLEARED_VALVE: inertSpec(
            'CLEARED_VALVE',
            'Tidal current surges free through the bronze mechanism!',
            { isSolid: false, isWalkable: true, bridgeState: 'TRAVERSABLE_ROOTS' },
          ),
        },
        FUTURE: {
          SCOURED_PASSAGE: inertSpec(
            'SCOURED_PASSAGE',
            'Clean ocean current scoured away debris — sunken path is open!',
            { isSolid: false, isWalkable: true, bridgeState: 'TRAVERSABLE_ROOTS' },
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 9, y: 0, z: 0 }),
  ],
  actionTransitions: [
    extractTransition('ancient-coral-cluster', 'PAST', 'DEPLETED'),
    transferTransition('water-gate-valve', 'PRESENT', 'CLEARED_VALVE'),
  ],
  causalRules: [
    {
      id: 'l11-valve-future',
      triggerObjectId: 'water-gate-valve',
      triggerEra: 'PRESENT',
      requiredStateKey: 'CLEARED_VALVE',
      targetObjectId: 'water-gate-valve',
      targetEra: 'FUTURE',
      nextStateKey: 'SCOURED_PASSAGE',
      summary: 'Restored current scours clear the Future sunken archway.',
    },
  ],
  objectives: [
    objRule(
      'obj-valve-present',
      'Revive Water-Gate Valve in PRESENT (2026) using Ancient Coral.',
      'PRESENT',
      'water-gate-valve',
      'CLEARED_VALVE',
    ),
    objRule(
      'obj-arch-open',
      'Traverse the cleared archway in FUTURE (2126).',
      'FUTURE',
      'water-gate-valve',
      'SCOURED_PASSAGE',
    ),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-valve-present', 'obj-arch-open'],
  },
  starThresholds: { threeStarMinEnergy: 50, twoStarMinEnergy: 25 },
  reward: worldReward('drowned-library', 'Outer reef gate opens toward the Sunken District.'),
});

export const LEVEL_12_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'drowned-library',
  levelNumber: 12,
  worldNumber: 3,
  name: 'The Drowned Library',
  description:
    'Unseal West and East underwater archive vaults in order, then project the civilization record at the Central Dial.',
  difficulty: 'MEDIUM',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 4 },
  objects: [
    {
      id: 'kelp-support-pillar',
      name: 'Kelp Support Pillar',
      type: 'TREE',
      position: { x: -9, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec('VITAL_KELP', 'Luminescent kelp holding ancient Growth Time.', 'GROWTH_TIME', {
          treeGrowthState: 'MATURE_TREE',
        }),
        PRESENT: inertSpec('DORMANT_KELP', 'Swaying dark fronds.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
        FUTURE: inertSpec('FOSSIL_KELP', 'Calcified stalks.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
      },
      catalog: {
        PAST: {
          DEPLETED: depletedSpec('Kelp column dimmed.', { treeGrowthState: 'DEPLETED_TREE' }),
        },
      },
    },
    {
      id: 'archive-seal-west',
      name: 'West Archive Seal',
      type: 'MECHANISM',
      position: { x: -5, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('STONE_DOOR', 'Inscribed arch above tidal foam.'),
        PRESENT: targetSpec('CORRODED_WEST', 'Locked vault ring awaiting biological seal renewal.', 'GROWTH_TIME', {
          isSolid: true,
        }),
        FUTURE: inertSpec('SEALED_WEST', 'Silent sunken alcove.'),
      },
      catalog: {
        PRESENT: { WEST_OPEN: inertSpec('WEST_OPEN', 'West vault opens cleanly — Well revealed!') },
      },
    },
    {
      id: 'brass-astrolabe',
      name: 'Brass Astrolabe',
      type: 'MECHANISM',
      position: { x: -8, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('GOLD_ASTROLABE', 'Precision geared star sphere.', 'MECHANICAL_TIME'),
        PRESENT: inertSpec('TARNISHED_RING', 'Seized rings.'),
        FUTURE: inertSpec('SILENT_SPHERE', 'Still brass frame.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Astrolabe harmonic motion drawn.') } },
    },
    {
      id: 'archive-seal-east',
      name: 'East Archive Seal',
      type: 'MECHANISM',
      position: { x: 2, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('EAST_CHAMBER', 'Sealed library annex.'),
        PRESENT: inertSpec('LOCKED_EAST', 'Awaiting West archive unsealing first.'),
        FUTURE: inertSpec('DARK_EAST', 'Silent prism pedestal.'),
      },
      catalog: {
        PRESENT: {
          READY_EAST: targetSpec(
            'READY_EAST',
            'West pressure balanced — inject Mechanical Time to unlock East vault!',
            'MECHANICAL_TIME',
            { isSolid: true },
          ),
          EAST_OPEN: inertSpec('EAST_OPEN', 'East archive prism springs to life!'),
        },
        FUTURE: {
          ARCHIVE_LIGHT_SOURCE: sourceSpec(
            'ARCHIVE_LIGHT_SOURCE',
            'Twin archive prisms project extractable light toward the Central Dial.',
            'ENERGY_TIME',
          ),
          DISCHARGED_LIGHT: depletedSpec('Projection focused into Central Archive Dial.'),
        },
      },
    },
    {
      id: 'central-archive-dial',
      name: 'Central Archive Dial',
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: 2 },
      initial: {
        PAST: inertSpec('CARVED_DIAL', 'Blank marble sundial.'),
        PRESENT: inertSpec('SUBMERGED_DIAL', 'Faint glowing glyphs wait.'),
        FUTURE: inertSpec('INCOMPLETE_DIAL', 'Awaiting West & East vault restoration.'),
      },
      catalog: {
        FUTURE: {
          READY_DIAL: targetSpec(
            'READY_DIAL',
            'Twin archive rays converge — inject Energy Time to project history!',
            'ENERGY_TIME',
            { isSolid: true },
          ),
          RECORD_PROJECTED: inertSpec(
            'RECORD_PROJECTED',
            'Hologram shows citizens sealing themselves inside suspended time.',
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
      position: { x: -3, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-west-seal',
    },
  ],
  actionTransitions: [
    extractTransition('kelp-support-pillar', 'PAST', 'DEPLETED'),
    transferTransition('archive-seal-west', 'PRESENT', 'WEST_OPEN'),
    extractTransition('brass-astrolabe', 'PAST', 'DEPLETED'),
    transferTransition('archive-seal-east', 'PRESENT', 'EAST_OPEN'),
    extractTransition('archive-seal-east', 'FUTURE', 'DISCHARGED_LIGHT'),
    transferTransition('central-archive-dial', 'FUTURE', 'RECORD_PROJECTED'),
  ],
  causalRules: [
    {
      id: 'l12-east-unlock',
      triggerObjectId: 'archive-seal-west',
      triggerEra: 'PRESENT',
      requiredStateKey: 'WEST_OPEN',
      targetObjectId: 'archive-seal-east',
      targetEra: 'PRESENT',
      nextStateKey: 'READY_EAST',
      summary: 'Opening West Archive frees the East Archive Seal.',
    },
    {
      id: 'l12-east-future',
      triggerObjectId: 'archive-seal-east',
      triggerEra: 'PRESENT',
      requiredStateKey: 'EAST_OPEN',
      targetObjectId: 'archive-seal-east',
      targetEra: 'FUTURE',
      nextStateKey: 'ARCHIVE_LIGHT_SOURCE',
      summary: 'Both vaults project focus light into 2126.',
    },
    {
      id: 'l12-dial-unlock',
      triggerObjectId: 'archive-seal-east',
      triggerEra: 'FUTURE',
      requiredStateKey: 'ARCHIVE_LIGHT_SOURCE',
      targetObjectId: 'central-archive-dial',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_DIAL',
      summary: 'Central Archive Dial activates in 2126.',
    },
  ],
  objectives: [
    objRule('obj-west-seal', 'Open West Archive Seal in PRESENT (2026).', 'PRESENT', 'archive-seal-west', 'WEST_OPEN', 1),
    objRule('obj-east-seal', 'Collect Energy Well and open East Archive Seal.', 'PRESENT', 'archive-seal-east', 'EAST_OPEN', 2),
    objRule('obj-project-dial', 'Project the history record at Central Archive Dial in FUTURE (2126).', 'FUTURE', 'central-archive-dial', 'RECORD_PROJECTED', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-west-seal', 'obj-east-seal', 'obj-project-dial'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('coral-labyrinth', 'Secret of the frozen civilization uncovered.'),
});

export const LEVEL_13_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'coral-labyrinth',
  levelNumber: 13,
  worldNumber: 3,
  name: 'The Coral Labyrinth',
  description:
    'Shrink oversized coral walls by extracting time and bloom dormant polyps into bioluminescent bridges.',
  difficulty: 'MEDIUM_HARD',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 4 },
  objects: [
    {
      id: 'mature-staghorn-coral',
      name: 'Mature Staghorn Coral',
      type: 'TREE',
      position: { x: -8, y: 0, z: -3 },
      initial: {
        PAST: sourceSpec('OVERGROWN_STAGHORN', 'Massive reef wall pulsing with Growth Time.', 'GROWTH_TIME', {
          treeGrowthState: 'MATURE_TREE',
        }),
        PRESENT: inertSpec('DENSE_WALL', 'Blocking coral spikes.', { treeGrowthState: 'MATURE_TREE' }),
        FUTURE: inertSpec('THICK_REEF', 'Dense coral arch.', { treeGrowthState: 'MATURE_TREE' }),
      },
      catalog: {
        PAST: {
          SHRUNKEN_STAGHORN: depletedSpec('Coral shrinks aside, clearing Canal A!', {
            isSolid: false,
            treeGrowthState: 'DEPLETED_TREE',
          }),
        },
        PRESENT: {
          OPEN_CANAL: inertSpec('OPEN_CANAL', 'Shrunken coral leaves Canal A open.', {
            isSolid: false,
            treeGrowthState: 'DEPLETED_TREE',
          }),
        },
      },
    },
    {
      id: 'chasm-coral-bud',
      name: 'Chasm Coral Bud',
      type: 'SEED',
      position: { x: -3, y: 0, z: -1 },
      initial: {
        PAST: targetSpec('DORMANT_BUD', 'Tiny polyp beside the inner abyss.', 'GROWTH_TIME', {
          treeGrowthState: 'DORMANT_SEED',
        }),
        PRESENT: inertSpec('DORMANT_BUD', 'Unbloomed reef shelf.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
        FUTURE: inertSpec('DORMANT_BUD', 'Unbridged seabed trench.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
      },
      catalog: {
        PAST: {
          INFUSED_BUD: inertSpec('INFUSED_BUD', 'Glowing cyan polyp pulsing.', {
            isSolid: false,
            treeGrowthState: 'INFUSED_SPROUT',
          }),
        },
        FUTURE: {
          CORAL_BRIDGE_A: inertSpec('CORAL_BRIDGE_A', 'Bioluminescent staghorn bridge spans Canal A!', {
            isSolid: false,
            isWalkable: true,
            treeGrowthState: 'GIANT_TREE_ROOT_BRIDGE',
          }),
        },
      },
    },
    {
      id: 'gate-brain-coral',
      name: 'Gate Brain Coral',
      type: 'TREE',
      position: { x: 1, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('GIANT_BRAIN_CORAL', 'Colossal brain coral sealing Canal B.', 'GROWTH_TIME', {
          treeGrowthState: 'MATURE_TREE',
        }),
        PRESENT: inertSpec('SOLID_BRAIN_CORAL', 'Impenetrable reef dome.', {
          treeGrowthState: 'MATURE_TREE',
        }),
        FUTURE: inertSpec('AGED_CORAL', 'Stony reef barrier.', { treeGrowthState: 'MATURE_TREE' }),
      },
      catalog: {
        PAST: {
          DEPLETED: depletedSpec('Extracted time reduces the dome cleanly.', {
            isSolid: false,
            treeGrowthState: 'DEPLETED_TREE',
          }),
        },
      },
    },
    {
      id: 'arch-coral-polyp',
      name: 'Arch Coral Polyp',
      type: 'SEED',
      position: { x: 6, y: 0, z: -2 },
      initial: {
        PAST: targetSpec('DORMANT_POLYP', 'Fragile coral spore below the inner sanctum.', 'GROWTH_TIME', {
          treeGrowthState: 'DORMANT_SEED',
        }),
        PRESENT: inertSpec('DORMANT_POLYP', 'Unformed reef bed.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
        FUTURE: inertSpec('DORMANT_POLYP', 'Deep sunken basin.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
      },
      catalog: {
        PAST: {
          INFUSED_POLYP: inertSpec('INFUSED_POLYP', 'Polyp radiating growth light.', {
            isSolid: false,
            treeGrowthState: 'INFUSED_SPROUT',
          }),
        },
        FUTURE: {
          CORAL_BRIDGE_B: inertSpec(
            'CORAL_BRIDGE_B',
            'Luminous coral arch completes the path to the ward!',
            { isSolid: false, isWalkable: true, treeGrowthState: 'GIANT_TREE_ROOT_BRIDGE' },
          ),
        },
      },
    },
    buildChronoAnchorSpec({ x: 10, y: 0, z: 0 }),
  ],
  actionTransitions: [
    extractTransition('mature-staghorn-coral', 'PAST', 'SHRUNKEN_STAGHORN'),
    transferTransition('chasm-coral-bud', 'PAST', 'INFUSED_BUD'),
    extractTransition('gate-brain-coral', 'PAST', 'DEPLETED'),
    transferTransition('arch-coral-polyp', 'PAST', 'INFUSED_POLYP'),
  ],
  causalRules: [
    {
      id: 'l13-canal-a',
      triggerObjectId: 'mature-staghorn-coral',
      triggerEra: 'PAST',
      requiredStateKey: 'SHRUNKEN_STAGHORN',
      targetObjectId: 'mature-staghorn-coral',
      targetEra: 'PRESENT',
      nextStateKey: 'OPEN_CANAL',
      summary: 'Shrinking 1920 staghorn coral opens Canal A through 2026.',
    },
    {
      id: 'l13-bud-future',
      triggerObjectId: 'chasm-coral-bud',
      triggerEra: 'PAST',
      requiredStateKey: 'INFUSED_BUD',
      targetObjectId: 'chasm-coral-bud',
      targetEra: 'FUTURE',
      nextStateKey: 'CORAL_BRIDGE_A',
      summary: 'Chasm Coral Bud spans Canal A in 2126.',
    },
    {
      id: 'l13-polyp-future',
      triggerObjectId: 'arch-coral-polyp',
      triggerEra: 'PAST',
      requiredStateKey: 'INFUSED_POLYP',
      targetObjectId: 'arch-coral-polyp',
      targetEra: 'FUTURE',
      nextStateKey: 'CORAL_BRIDGE_B',
      summary: 'Arch Coral Polyp forms the final bridge in 2126.',
    },
  ],
  objectives: [
    objRule('obj-bridge-a', 'Grow Chasm Coral Bud into a Future bridge.', 'FUTURE', 'chasm-coral-bud', 'CORAL_BRIDGE_A'),
    objRule('obj-bridge-b', 'Grow Arch Coral Polyp into a Future arch.', 'FUTURE', 'arch-coral-polyp', 'CORAL_BRIDGE_B'),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-bridge-a', 'obj-bridge-b'],
  },
  reward: worldReward('frozen-civilization', 'Conduit leading to the frozen ward opened.'),
});

export const LEVEL_14_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'frozen-civilization',
  levelNumber: 14,
  worldNumber: 3,
  name: 'The Frozen Civilization',
  description:
    'Restore the city energy obelisk, environmental obelisk, and central time-lock in strict sequence.',
  difficulty: 'HARD',
  startingTimeline: TIMELINE_ERAS.PRESENT,
  playerSpawn: { x: -12, y: 0, z: 4 },
  objects: [
    {
      id: 'thermal-vent-crystal',
      name: 'Thermal Vent Crystal',
      type: 'MECHANISM',
      position: { x: -9, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec('GLOWING_VENT', 'Superheated crystal brimming with Energy Time.', 'ENERGY_TIME'),
        PRESENT: inertSpec('DORMANT_CRYSTAL', 'Trapped inside frozen stillness.'),
        FUTURE: inertSpec('CHILLED_VENT', 'Icy shard.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Thermal crystal energy harvested.') } },
    },
    {
      id: 'city-energy-obelisk',
      name: 'City Energy Obelisk',
      type: 'MECHANISM',
      position: { x: -5, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('CARVED_OBELISK', 'Pre-stasis plaza pylon.'),
        PRESENT: targetSpec('CRACKED_OBELISK', 'First lock obelisk awaiting thermal energy.', 'ENERGY_TIME', {
          isSolid: true,
        }),
        FUTURE: inertSpec('STASIS_OBELISK', 'Wrapped in turquoise frost.'),
      },
      catalog: { PRESENT: { OBELISK_1_LIT: inertSpec('OBELISK_1_LIT', 'Energy lock #1 illuminated!') } },
    },
    {
      id: 'tidal-turbine',
      name: 'Tidal Turbine',
      type: 'MECHANISM',
      position: { x: -8, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('SPINNING_TURBINE', 'Ancient brass ocean turbine.', 'MECHANICAL_TIME'),
        PRESENT: inertSpec('STILL_TURBINE', 'Motionless under stasis.'),
        FUTURE: inertSpec('BURIED_TURBINE', 'Covered in coral dust.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Turbine rotational force extracted.') } },
    },
    {
      id: 'env-control-obelisk',
      name: 'Environment Control Obelisk',
      type: 'MECHANISM',
      position: { x: 2, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('PLAZA_PILLAR', 'Carved stone monument.'),
        PRESENT: inertSpec('LOCKED_ENV', 'Awaiting City Energy Obelisk activation.'),
        FUTURE: inertSpec('FROZEN_ENV', 'Dim pillar.'),
      },
      catalog: {
        PRESENT: {
          READY_ENV: targetSpec(
            'READY_ENV',
            'Lock #2 unlocked — transfer Mechanical Time from Tidal Turbine!',
            'MECHANICAL_TIME',
            { isSolid: true },
          ),
          OBELISK_2_LIT: inertSpec('OBELISK_2_LIT', 'Environment lock #2 harmonized!'),
        },
        FUTURE: {
          HARMONIC_BEAM: sourceSpec(
            'HARMONIC_BEAM',
            'Twin obelisks channel extractable Temporal Essence toward the Center Lock.',
            'TEMPORAL_ESSENCE',
          ),
          DISCHARGED_BEAM: depletedSpec('Harmonic essence focused into Central Timelock.'),
        },
      },
    },
    {
      id: 'central-timelock-obelisk',
      name: 'Central Time-Lock Obelisk',
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: 2 },
      initial: {
        PAST: inertSpec('FOUNDATION_DAIS', 'Heart of the sunken plaza.'),
        PRESENT: inertSpec('SEALED_LOCK', 'Requires both plaza obelisks restored.'),
        FUTURE: inertSpec('STASIS_LOCK', 'Holding time motionless until harmonized.'),
      },
      catalog: {
        FUTURE: {
          READY_FINAL_LOCK: targetSpec(
            'READY_FINAL_LOCK',
            'Channel Temporal Essence to shatter the stasis lock!',
            'TEMPORAL_ESSENCE',
            { isSolid: true },
          ),
          TIMELOCK_OPEN: inertSpec(
            'TIMELOCK_OPEN',
            'The stasis veil drops cleanly — inner preservation chamber unsealed!',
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
      position: { x: -2, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-obelisk-1',
    },
  ],
  actionTransitions: [
    extractTransition('thermal-vent-crystal', 'PAST', 'DEPLETED'),
    transferTransition('city-energy-obelisk', 'PRESENT', 'OBELISK_1_LIT'),
    extractTransition('tidal-turbine', 'PAST', 'DEPLETED'),
    transferTransition('env-control-obelisk', 'PRESENT', 'OBELISK_2_LIT'),
    extractTransition('env-control-obelisk', 'FUTURE', 'DISCHARGED_BEAM'),
    transferTransition('central-timelock-obelisk', 'FUTURE', 'TIMELOCK_OPEN'),
  ],
  causalRules: [
    {
      id: 'l14-env-unlock',
      triggerObjectId: 'city-energy-obelisk',
      triggerEra: 'PRESENT',
      requiredStateKey: 'OBELISK_1_LIT',
      targetObjectId: 'env-control-obelisk',
      targetEra: 'PRESENT',
      nextStateKey: 'READY_ENV',
      summary: 'City Energy Obelisk activates Environment Obelisk receiver.',
    },
    {
      id: 'l14-beam-future',
      triggerObjectId: 'env-control-obelisk',
      triggerEra: 'PRESENT',
      requiredStateKey: 'OBELISK_2_LIT',
      targetObjectId: 'env-control-obelisk',
      targetEra: 'FUTURE',
      nextStateKey: 'HARMONIC_BEAM',
      summary: 'Twin obelisks unite into a Future Temporal harmonic.',
    },
    {
      id: 'l14-final-unlock',
      triggerObjectId: 'env-control-obelisk',
      triggerEra: 'FUTURE',
      requiredStateKey: 'HARMONIC_BEAM',
      targetObjectId: 'central-timelock-obelisk',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_FINAL_LOCK',
      summary: 'Central Time-Lock Obelisk opens for harmonic release.',
    },
  ],
  objectives: [
    objRule('obj-obelisk-1', 'Light City Energy Obelisk in PRESENT (2026).', 'PRESENT', 'city-energy-obelisk', 'OBELISK_1_LIT', 1),
    objRule('obj-obelisk-2', 'Collect Energy Well and restore Env Control Obelisk in PRESENT (2026).', 'PRESENT', 'env-control-obelisk', 'OBELISK_2_LIT', 2),
    objRule('obj-timelock', 'Release Central Time-Lock Obelisk in FUTURE (2126).', 'FUTURE', 'central-timelock-obelisk', 'TIMELOCK_OPEN', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-obelisk-1', 'obj-obelisk-2', 'obj-timelock'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward('last-breath', 'Chamber of the preservation core stands open.'),
});

export const LEVEL_15_BUNDLE: LevelDataBundle = createCampaignBundle({
  id: 'last-breath',
  levelNumber: 15,
  worldNumber: 3,
  name: 'The Last Breath',
  description:
    'Balance deep-sea water pressure, restore the sunken power core, and awaken the Time Stabilizer Altar for Chrono Fragment 3.',
  difficulty: 'VERY_HARD',
  startingTimeline: TIMELINE_ERAS.PAST,
  playerSpawn: { x: -12, y: 0, z: 4 },
  objects: [
    {
      id: 'deep-sea-kelp',
      name: 'Bioluminescent Deep Kelp',
      type: 'TREE',
      position: { x: -9, y: 0, z: -4 },
      initial: {
        PAST: sourceSpec('GLOWING_KELP', 'Abyssal kelp overflowing with Growth Time.', 'GROWTH_TIME', {
          treeGrowthState: 'MATURE_TREE',
        }),
        PRESENT: inertSpec('DORMANT_KELP', 'Drifting shadowed kelp.', {
          treeGrowthState: 'DEPLETED_TREE',
        }),
        FUTURE: inertSpec('SILENT_KELP', 'Frozen fronds.', { treeGrowthState: 'DEPLETED_TREE' }),
      },
      catalog: {
        PAST: { DEPLETED: depletedSpec('Kelp bioluminescence harvested.', { treeGrowthState: 'DEPLETED_TREE' }) },
      },
    },
    {
      id: 'water-stabilizer-seed',
      name: 'Water Stabilizer Seed',
      type: 'SEED',
      position: { x: -5, y: 0, z: -2 },
      initial: {
        PAST: targetSpec('DORMANT_SEED', 'Living pressure-valve seed waiting for Growth Time.', 'GROWTH_TIME', {
          treeGrowthState: 'DORMANT_SEED',
        }),
        PRESENT: inertSpec('STALLED_VALVE', 'Crushing sea pressure blocks the dome.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
        FUTURE: inertSpec('CRUSHED_VALVE', 'Unregulated vortex.', {
          isSolid: false,
          treeGrowthState: 'DORMANT_SEED',
        }),
      },
      catalog: {
        PAST: { INFUSED_VALVE: inertSpec('INFUSED_VALVE', 'Living valve roots into masonry.', { isSolid: false, treeGrowthState: 'INFUSED_SPROUT' }) },
        PRESENT: { PRESSURE_BALANCED: inertSpec('PRESSURE_BALANCED', 'Dome water pressure calms — Well revealed!', { isSolid: false, treeGrowthState: 'YOUNG_TREE' }) },
      },
    },
    {
      id: 'ancient-pearl-capacitor',
      name: 'Ancient Pearl Capacitor',
      type: 'MECHANISM',
      position: { x: -8, y: 0, z: 4 },
      initial: {
        PAST: sourceSpec('LUMINOUS_PEARL', 'Abyssal pearl capacitor radiating Energy Time.', 'ENERGY_TIME'),
        PRESENT: inertSpec('DIM_PEARL', 'Dull pearl shell.'),
        FUTURE: inertSpec('CRACKED_SHELL', 'Empty pedestal.'),
      },
      catalog: { PAST: { DEPLETED: depletedSpec('Pearl capacitor discharged.') } },
    },
    {
      id: 'sunken-power-core',
      name: 'Sunken Power Core',
      type: 'MECHANISM',
      position: { x: 2, y: 0, z: -2 },
      initial: {
        PAST: inertSpec('UNSET_CORE', 'Foundation socket.'),
        PRESENT: inertSpec('FLOODED_CORE', 'Wait for Water Stabilizer pressure balance.'),
        FUTURE: inertSpec('OFFLINE_CORE', 'Waiting for Present restoration.'),
      },
      catalog: {
        PRESENT: {
          READY_CORE: targetSpec('READY_CORE', 'Dome clear — transfer Energy Time from Pearl Capacitor!', 'ENERGY_TIME', {
            isSolid: true,
          }),
          POWERED_SUNKEN_CORE: inertSpec('POWERED_SUNKEN_CORE', 'Turquoise rings ignite around the sanctum!'),
        },
        FUTURE: {
          TIDE_ESSENCE: sourceSpec('TIDE_ESSENCE', 'Harmonized Temporal Essence ready for Time Stabilizer Altar.', 'TEMPORAL_ESSENCE'),
          DISCHARGED_TIDE: depletedSpec('Essence merged with Time Stabilizer Altar.'),
        },
      },
    },
    {
      id: 'time-stabilizer-altar',
      name: 'Time Stabilizer Altar',
      type: 'MECHANISM',
      position: { x: 7, y: 0, z: 2 },
      initial: {
        PAST: inertSpec('CARVED_ALTAR', 'Coral altar waiting at the chamber heart.'),
        PRESENT: inertSpec('DIM_ALTAR', 'Awaiting pressure and core equilibrium.'),
        FUTURE: inertSpec('SHIELDED_ALTAR', 'Locked inside temporal tide.'),
      },
      catalog: {
        FUTURE: {
          READY_ALTAR: targetSpec(
            'READY_ALTAR',
            'Channel Temporal Essence to claim Chrono Fragment #3!',
            'TEMPORAL_ESSENCE',
            { isSolid: true },
          ),
          FRAGMENT_3_RELEASED: inertSpec(
            'FRAGMENT_3_RELEASED',
            'Chrono Fragment #3 rises cleanly into resonance!',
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
      position: { x: -2, y: 0, z: 4 },
      unlockRequirementObjectiveId: 'obj-pressure',
    },
  ],
  actionTransitions: [
    extractTransition('deep-sea-kelp', 'PAST', 'DEPLETED'),
    transferTransition('water-stabilizer-seed', 'PAST', 'INFUSED_VALVE'),
    extractTransition('ancient-pearl-capacitor', 'PAST', 'DEPLETED'),
    transferTransition('sunken-power-core', 'PRESENT', 'POWERED_SUNKEN_CORE'),
    extractTransition('sunken-power-core', 'FUTURE', 'DISCHARGED_TIDE'),
    transferTransition('time-stabilizer-altar', 'FUTURE', 'FRAGMENT_3_RELEASED'),
  ],
  causalRules: [
    {
      id: 'l15-pressure-present',
      triggerObjectId: 'water-stabilizer-seed',
      triggerEra: 'PAST',
      requiredStateKey: 'INFUSED_VALVE',
      targetObjectId: 'water-stabilizer-seed',
      targetEra: 'PRESENT',
      nextStateKey: 'PRESSURE_BALANCED',
      summary: 'Growing living valve stabilizes Present sea pressure.',
    },
    {
      id: 'l15-core-unlock',
      triggerObjectId: 'water-stabilizer-seed',
      triggerEra: 'PRESENT',
      requiredStateKey: 'PRESSURE_BALANCED',
      targetObjectId: 'sunken-power-core',
      targetEra: 'PRESENT',
      nextStateKey: 'READY_CORE',
      summary: 'Calm chamber lets Sunken Power Core accept power.',
    },
    {
      id: 'l15-tide-future',
      triggerObjectId: 'sunken-power-core',
      triggerEra: 'PRESENT',
      requiredStateKey: 'POWERED_SUNKEN_CORE',
      targetObjectId: 'sunken-power-core',
      targetEra: 'FUTURE',
      nextStateKey: 'TIDE_ESSENCE',
      summary: 'Active Sunken Core radiates Temporal Essence into 2126.',
    },
    {
      id: 'l15-altar-unlock',
      triggerObjectId: 'sunken-power-core',
      triggerEra: 'FUTURE',
      requiredStateKey: 'TIDE_ESSENCE',
      targetObjectId: 'time-stabilizer-altar',
      targetEra: 'FUTURE',
      nextStateKey: 'READY_ALTAR',
      summary: 'Time Stabilizer Altar opens to receive the essence.',
    },
  ],
  objectives: [
    objRule('obj-pressure', 'Stabilize water pressure in PRESENT (2026) via Water Stabilizer Seed.', 'PRESENT', 'water-stabilizer-seed', 'PRESSURE_BALANCED', 1),
    objRule('obj-sunken-core', 'Collect Energy Well and ignite Sunken Power Core in PRESENT (2026).', 'PRESENT', 'sunken-power-core', 'POWERED_SUNKEN_CORE', 2),
    objRule('obj-stabilizer-altar', 'Awaken Time Stabilizer Altar in FUTURE (2126).', 'FUTURE', 'time-stabilizer-altar', 'FRAGMENT_3_RELEASED', 3),
  ],
  completionCondition: {
    anchorObjectId: 'chrono-anchor',
    requiredEra: 'FUTURE',
    requiredObjectiveIds: ['obj-pressure', 'obj-sunken-core', 'obj-stabilizer-altar'],
    requiresOrderedObjectives: true,
  },
  reward: worldReward(
    'broken-future',
    'Chrono Fragment #3 recovered — World 4: The Future Collapse unlocked.',
    {
      unlocksWorldId: WORLD_IDS[3],
      chronoFragmentId: CHRONO_FRAGMENT_IDS[2],
    },
  ),
});
