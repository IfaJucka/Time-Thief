/**
 * Deeply frozen static catalog of the 5 TIME THIEF worlds matching PRD.md,
 * docs/GAME_DESIGN.md, docs/LEVEL_DESIGN.md, and src/shared/constants.ts.
 * Contains world metadata and canonical level IDs only — zero Level 2–25 puzzle logic.
 */

import {
  CHRONO_FRAGMENT_IDS,
  DARK_CHRONO_COLORS,
  MVP_LEVEL_ID,
  WORLD_IDS,
} from '../../shared';
import type { WorldDefinition } from '../../shared';
import { deepFreeze } from '../common/freeze';

export const WORLD_DEFINITIONS: readonly WorldDefinition[] = deepFreeze([
  {
    id: WORLD_IDS[0],
    worldNumber: 1,
    name: 'The Lost Kingdom',
    description:
      'An abandoned fantasy kingdom vanished from history after someone stole years from its timeline. Restore the royal clock tower and recover Chrono Fragment 1.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].secondary,
      lightingMood: 'Warm golden lighting',
    },
    previewAsset: '/assets/models/world-1.glb',
    levelIds: [
      MVP_LEVEL_ID,
      'forgotten-gate',
      'sleeping-forest',
      'lost-temple',
      'kings-last-hour',
    ],
    unlockRequirement: {
      requiredWorldId: null,
      requiredCompletedLevelCount: 0,
    },
    completionRequirement: {
      requiredLevelIds: [
        MVP_LEVEL_ID,
        'forgotten-gate',
        'sleeping-forest',
        'lost-temple',
        'kings-last-hour',
      ],
    },
    chronoFragmentId: CHRONO_FRAGMENT_IDS[0],
    chronoFragmentName: 'Chrono Fragment 1',
  },
  {
    id: WORLD_IDS[1],
    worldNumber: 2,
    name: 'The Fallen City',
    description:
      'A modern metropolis collapsed after a reckless time experiment. Halt the city-wide time collapse and recover Chrono Fragment 2.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-2'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-2'].secondary,
      lightingMood: 'Dark blue lighting',
    },
    previewAsset: '/assets/models/world-2.glb',
    levelIds: [
      'silent-streets',
      'powerless',
      'collapsed-tower',
      'last-signal',
      'city-that-never-was',
    ],
    unlockRequirement: {
      requiredWorldId: WORLD_IDS[0],
      requiredCompletedLevelCount: 5,
    },
    completionRequirement: {
      requiredLevelIds: [
        'silent-streets',
        'powerless',
        'collapsed-tower',
        'last-signal',
        'city-that-never-was',
      ],
    },
    chronoFragmentId: CHRONO_FRAGMENT_IDS[1],
    chronoFragmentName: 'Chrono Fragment 2',
  },
  {
    id: WORLD_IDS[2],
    worldNumber: 3,
    name: 'The Sunken Era',
    description:
      'An ancient underwater civilization froze time to preserve itself beneath the sea. Release the frozen time chamber and recover Chrono Fragment 3.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-3'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-3'].secondary,
      lightingMood: 'Blue-green lighting',
    },
    previewAsset: '/assets/models/world-3.glb',
    levelIds: [
      'beneath-the-waves',
      'drowned-library',
      'coral-labyrinth',
      'frozen-civilization',
      'last-breath',
    ],
    unlockRequirement: {
      requiredWorldId: WORLD_IDS[1],
      requiredCompletedLevelCount: 5,
    },
    completionRequirement: {
      requiredLevelIds: [
        'beneath-the-waves',
        'drowned-library',
        'coral-labyrinth',
        'frozen-civilization',
        'last-breath',
      ],
    },
    chronoFragmentId: CHRONO_FRAGMENT_IDS[2],
    chronoFragmentName: 'Chrono Fragment 3',
  },
  {
    id: WORLD_IDS[3],
    worldNumber: 4,
    name: 'The Future Collapse',
    description:
      'The year 2126 fractures as overlapping timelines destabilize megastructures and gravity. Disable the collapse machine and recover Chrono Fragment 4.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-4'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-4'].secondary,
      lightingMood: 'Purple-cyan lighting',
    },
    previewAsset: '/assets/models/world-4.glb',
    levelIds: [
      'broken-future',
      'gravity-lost',
      'machine-awakens',
      'paradox-chamber',
      'end-of-tomorrow',
    ],
    unlockRequirement: {
      requiredWorldId: WORLD_IDS[2],
      requiredCompletedLevelCount: 5,
    },
    completionRequirement: {
      requiredLevelIds: [
        'broken-future',
        'gravity-lost',
        'machine-awakens',
        'paradox-chamber',
        'end-of-tomorrow',
      ],
    },
    chronoFragmentId: CHRONO_FRAGMENT_IDS[3],
    chronoFragmentName: 'Chrono Fragment 4',
  },
  {
    id: WORLD_IDS[4],
    worldNumber: 5,
    name: 'The Timeless Void',
    description:
      'Outside normal causality, past, present, and future collide on floating cosmic islands. Confront your future self and choose among 3 final endings.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-5'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-5'].secondary,
      lightingMood: 'Surreal purple-gold lighting',
    },
    previewAsset: '/assets/models/world-5.glb',
    levelIds: [
      'beyond-time',
      'fragments-of-memory',
      'infinite-loop',
      'final-paradox',
      'last-second',
    ],
    unlockRequirement: {
      requiredWorldId: WORLD_IDS[3],
      requiredCompletedLevelCount: 5,
    },
    completionRequirement: {
      requiredLevelIds: [
        'beyond-time',
        'fragments-of-memory',
        'infinite-loop',
        'final-paradox',
        'last-second',
      ],
    },
    chronoFragmentId: CHRONO_FRAGMENT_IDS[4],
    chronoFragmentName: 'Chrono Fragment 5',
  },
]);
