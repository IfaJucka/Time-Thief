import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_FRAGMENT_IDS,
  DARK_CHRONO_COLORS,
  LEVELS_PER_WORLD,
  MVP_LEVEL_ID,
  TIMELINE_ERAS,
  WORLD_IDS,
} from '../../shared';
import type {
  ChronoFragmentId,
  LevelDefinition,
  LevelDifficulty,
  LevelProgressRecord,
  SingleWorldProgress,
  TimelineEra,
  WorldDefinition,
  WorldId,
  WorldNumber,
  WorldProgressState,
} from '../../shared';

interface LevelSeedMeta {
  id: string;
  levelNumber: number;
  worldId: WorldId;
  worldNumber: WorldNumber;
  name: string;
  description: string;
  difficulty: LevelDifficulty;
  startingTimeline: TimelineEra;
  unlocksNextLevelId: string | null;
  unlocksWorldId: WorldId | null;
  chronoFragmentId: ChronoFragmentId | null;
  storyNote: string;
}

/**
 * Canonical five-world campaign definitions adhering strictly to `WorldDefinition`.
 */
export const CAMPAIGN_WORLDS: readonly WorldDefinition[] = [
  {
    id: 'world-1',
    worldNumber: 1,
    name: 'The Lost Kingdom',
    description:
      'An ancient fantasy valley of overgrown forests, stone castles, and collapsed bridges whose stolen years fractured across time.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].secondary,
      lightingMood: 'Warm golden light across mossy stone and forest clearings',
    },
    previewAsset: '',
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
    chronoFragmentName: 'Chrono Fragment #1',
  },
  {
    id: 'world-2',
    worldNumber: 2,
    name: 'The Fallen City',
    description:
      'A silent modern metropolis of collapsed highways, substations, and subterranean laboratories scarred by a reckless temporal experiment.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-2'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-2'].secondary,
      lightingMood: 'Steel-blue twilight through concrete ruins and industrial relays',
    },
    previewAsset: '',
    levelIds: [
      'silent-streets',
      'powerless',
      'collapsed-tower',
      'last-signal',
      'city-that-never-was',
    ],
    unlockRequirement: {
      requiredWorldId: 'world-1',
      requiredCompletedLevelCount: LEVELS_PER_WORLD,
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
    chronoFragmentName: 'Chrono Fragment #2',
  },
  {
    id: 'world-3',
    worldNumber: 3,
    name: 'The Sunken Era',
    description:
      'An ancient aquatic civilization that froze its own timeline beneath glowing turquoise waters and coral-draped temples.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-3'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-3'].secondary,
      lightingMood: 'Deep ocean blue beams and bioluminescent turquoise coral light',
    },
    previewAsset: '',
    levelIds: [
      'beneath-the-waves',
      'drowned-library',
      'coral-labyrinth',
      'frozen-civilization',
      'last-breath',
    ],
    unlockRequirement: {
      requiredWorldId: 'world-2',
      requiredCompletedLevelCount: LEVELS_PER_WORLD,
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
    chronoFragmentName: 'Chrono Fragment #3',
  },
  {
    id: 'world-4',
    worldNumber: 4,
    name: 'The Future Collapse',
    description:
      'Fractured 2126 skybridges, anti-gravity sectors, and time-siphoning machines tearing Past, Present, and Future apart.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-4'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-4'].secondary,
      lightingMood: 'Electric violet arcs and cyan skyline conduits',
    },
    previewAsset: '',
    levelIds: [
      'broken-future',
      'gravity-lost',
      'machine-awakens',
      'paradox-chamber',
      'end-of-tomorrow',
    ],
    unlockRequirement: {
      requiredWorldId: 'world-3',
      requiredCompletedLevelCount: LEVELS_PER_WORLD,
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
    chronoFragmentName: 'Chrono Fragment #4',
  },
  {
    id: 'world-5',
    worldNumber: 5,
    name: 'The Timeless Void',
    description:
      'Floating cosmic islands beyond normal causality where broken clocks converge—confront your future self and choose one of three endings.',
    theme: {
      primaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-5'].primary,
      secondaryAccent: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-5'].secondary,
      lightingMood: 'Surreal cosmic purple mist and antique gold astrolabe light',
    },
    previewAsset: '',
    levelIds: [
      'beyond-time',
      'fragments-of-memory',
      'infinite-loop',
      'final-paradox',
      'last-second',
    ],
    unlockRequirement: {
      requiredWorldId: 'world-4',
      requiredCompletedLevelCount: LEVELS_PER_WORLD,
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
    chronoFragmentName: 'Chrono Fragment #5',
  },
];

const LEVEL_SEEDS: readonly LevelSeedMeta[] = [
  // World 1 — The Lost Kingdom
  {
    id: MVP_LEVEL_ID,
    levelNumber: 1,
    worldId: 'world-1',
    worldNumber: 1,
    name: 'The Broken Bridge',
    description:
      'Case 01 — The Missing Messenger: Royal courier Rowan vanished beside the Fractured River. Bridge the valley from 1920 to 2126 and trace where his trail leads.',
    difficulty: 'TUTORIAL',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'forgotten-gate',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Rowan’s trail points beyond the river — Level 2 unlocked.',
  },
  {
    id: 'forgotten-gate',
    levelNumber: 2,
    worldId: 'world-1',
    worldNumber: 1,
    name: "The Forgotten Gate: The Traitor's Identity",
    description:
      'Examine Courier Rowan’s satchel in 1920, expose Commander Vane’s forged guard ledger in 2026, unbolt the portcullis, and confirm his betrayal in 2126.',
    difficulty: 'EASY',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'sleeping-forest',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Commander Vane unmasked — pursue his route into The Sleeping Forest.',
  },
  {
    id: 'sleeping-forest',
    levelNumber: 3,
    worldId: 'world-1',
    worldNumber: 1,
    name: 'The Sleeping Forest: The Stolen Artifact',
    description:
      'Inspect the reliquary canopy vent, bridge the forest ravine across eras, expose the swapped Chrono Lens decoy, and recover the thief’s ciphered blueprint.',
    difficulty: 'MEDIUM',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'lost-temple',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Stolen Lens Blueprint decoded — leads deep into The Lost Temple.',
  },
  {
    id: 'lost-temple',
    levelNumber: 4,
    worldId: 'world-1',
    worldNumber: 1,
    name: "The Lost Temple: The King's Secret",
    description:
      'Uncover the King’s sealed decree in 1920, clear the aqueduct across centuries, restore power to the archive seal, and hear the King’s final warning in 2126.',
    difficulty: 'HARD',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'kings-last-hour',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'The King’s warning points to the Royal Clocktower before its collapse.',
  },
  {
    id: 'kings-last-hour',
    levelNumber: 5,
    worldId: 'world-1',
    worldNumber: 1,
    name: "The King's Last Hour: Fall of the Kingdom",
    description:
      'Reconstruct the Clocktower’s final minute before noon, brace its stairwell, trace the stolen-year siphon to World 2, and claim Chrono Fragment #1.',
    difficulty: 'VERY_HARD',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'silent-streets',
    unlocksWorldId: 'world-2',
    chronoFragmentId: CHRONO_FRAGMENT_IDS[0],
    storyNote: 'Chrono Fragment #1 recovered — World 2: The Fallen City unlocked.',
  },

  // World 2 — The Fallen City
  {
    id: 'silent-streets',
    levelNumber: 6,
    worldId: 'world-2',
    worldNumber: 2,
    name: 'The Silent Streets: The Last Signal',
    description:
      'Trace the blackout signal across three eras of an abandoned metropolis, span the street sinkhole, restore the relay dish, and decode The Last Signal.',
    difficulty: 'EASY',
    startingTimeline: TIMELINE_ERAS.PRESENT,
    unlocksNextLevelId: 'powerless',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'The Last Signal points to Substation Zero — To Be Continued in Level 7.',
  },
  {
    id: 'powerless',
    levelNumber: 7,
    worldId: 'world-2',
    worldNumber: 2,
    name: 'Powerless',
    description:
      "The city's central elevator and transit grid are dead; three generators in the substation must be brought back online.",
    difficulty: 'MEDIUM',
    startingTimeline: TIMELINE_ERAS.PRESENT,
    unlocksNextLevelId: 'collapsed-tower',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Central research elevator powered.',
  },
  {
    id: 'collapsed-tower',
    levelNumber: 8,
    worldId: 'world-2',
    worldNumber: 2,
    name: 'The Collapsed Tower',
    description:
      'The powered elevator leads into a multi-story research tower whose upper floors collapsed during the experiment.',
    difficulty: 'MEDIUM_HARD',
    startingTimeline: TIMELINE_ERAS.PRESENT,
    unlocksNextLevelId: 'last-signal',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Research logs detailing temporal resonance discovered.',
  },
  {
    id: 'last-signal',
    levelNumber: 9,
    worldId: 'world-2',
    worldNumber: 2,
    name: 'The Last Signal',
    description:
      "An encrypted distress signal pulses beneath the tower's underground laboratory, routed through three damaged communication relays.",
    difficulty: 'HARD',
    startingTimeline: TIMELINE_ERAS.PRESENT,
    unlocksNextLevelId: 'city-that-never-was',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Secret reactor corridor unsealed.',
  },
  {
    id: 'city-that-never-was',
    levelNumber: 10,
    worldId: 'world-2',
    worldNumber: 2,
    name: 'The City That Never Was',
    description:
      'At the heart of the underground lab sits the unstable temporal reactor. Shutting it down across all eras releases Chrono Fragment #2.',
    difficulty: 'VERY_HARD',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'beneath-the-waves',
    unlocksWorldId: 'world-3',
    chronoFragmentId: CHRONO_FRAGMENT_IDS[1],
    storyNote: 'Chrono Fragment #2 recovered — World 3 unlocked.',
  },

  // World 3 — The Sunken Era
  {
    id: 'beneath-the-waves',
    levelNumber: 11,
    worldId: 'world-3',
    worldNumber: 3,
    name: 'Beneath the Waves',
    description:
      "Following the scientist's archive coordinates leads to an ancient coastal temple sunk beneath a glowing turquoise sea.",
    difficulty: 'EASY',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'drowned-library',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Underwater city district access opened.',
  },
  {
    id: 'drowned-library',
    levelNumber: 12,
    worldId: 'world-3',
    worldNumber: 3,
    name: 'The Drowned Library',
    description:
      'Inside the sunken district lies a vast archive holding the truth of how—and why—this civilization vanished beneath the waves.',
    difficulty: 'MEDIUM',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'coral-labyrinth',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Archive revelation unlocked.',
  },
  {
    id: 'coral-labyrinth',
    levelNumber: 13,
    worldId: 'world-3',
    worldNumber: 3,
    name: 'The Coral Labyrinth',
    description:
      "A living coral reef has grown through the city's sunken canals, sealing the route toward the frozen inner ward.",
    difficulty: 'MEDIUM_HARD',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'frozen-civilization',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Hidden underwater conduit discovered.',
  },
  {
    id: 'frozen-civilization',
    levelNumber: 14,
    worldId: 'world-3',
    worldNumber: 3,
    name: 'The Frozen Civilization',
    description:
      'Beyond the reef stand crystal-still statues—not stone, but citizens trapped mid-step inside a broken time-lock.',
    difficulty: 'HARD',
    startingTimeline: TIMELINE_ERAS.PRESENT,
    unlocksNextLevelId: 'last-breath',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Preservation sanctum chamber unsealed.',
  },
  {
    id: 'last-breath',
    levelNumber: 15,
    worldId: 'world-3',
    worldNumber: 3,
    name: 'The Last Breath',
    description:
      'Inside the central underwater time chamber, three ancient cores maintain the fragile stasis. Restoring balance yields Chrono Fragment #3.',
    difficulty: 'VERY_HARD',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'broken-future',
    unlocksWorldId: 'world-4',
    chronoFragmentId: CHRONO_FRAGMENT_IDS[2],
    storyNote: 'Chrono Fragment #3 recovered — World 4 unlocked.',
  },

  // World 4 — The Future Collapse
  {
    id: 'broken-future',
    levelNumber: 16,
    worldId: 'world-4',
    worldNumber: 4,
    name: 'The Broken Future',
    description:
      'Arriving in the megacity of 2126, you find skybridges and floating platforms flickering erratically between eras.',
    difficulty: 'MEDIUM',
    startingTimeline: TIMELINE_ERAS.FUTURE,
    unlocksNextLevelId: 'gravity-lost',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'First future power node secured.',
  },
  {
    id: 'gravity-lost',
    levelNumber: 17,
    worldId: 'world-4',
    worldNumber: 4,
    name: 'Gravity Lost',
    description:
      'Inside the anti-gravity sector, damaged stabilizers send platforms drifting wildly out of alignment.',
    difficulty: 'MEDIUM_HARD',
    startingTimeline: TIMELINE_ERAS.PRESENT,
    unlocksNextLevelId: 'machine-awakens',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Gravity sector stabilized.',
  },
  {
    id: 'machine-awakens',
    levelNumber: 18,
    worldId: 'world-4',
    worldNumber: 4,
    name: 'The Machine Awakens',
    description:
      'An autonomous time-siphoning machine is draining energy from all three eras behind three era-specific shields.',
    difficulty: 'HARD',
    startingTimeline: TIMELINE_ERAS.FUTURE,
    unlocksNextLevelId: 'paradox-chamber',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Machine resonance linked to your Chrono Core.',
  },
  {
    id: 'paradox-chamber',
    levelNumber: 19,
    worldId: 'world-4',
    worldNumber: 4,
    name: 'The Paradox Chamber',
    description:
      'Deep inside the facility, three chambers bleed across eras—an action in one timeline shifts mechanisms in the next.',
    difficulty: 'VERY_HARD',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'end-of-tomorrow',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Central paradox door unsealed.',
  },
  {
    id: 'end-of-tomorrow',
    levelNumber: 20,
    worldId: 'world-4',
    worldNumber: 4,
    name: 'The End of Tomorrow',
    description:
      'The primary timeline-collapse engine threatens to tear 1920, 2026, and 2126 apart. Disabling it releases Chrono Fragment #4.',
    difficulty: 'EXTREME',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'beyond-time',
    unlocksWorldId: 'world-5',
    chronoFragmentId: CHRONO_FRAGMENT_IDS[3],
    storyNote: 'Chrono Fragment #4 recovered — World 5 unlocked.',
  },

  // World 5 — The Timeless Void
  {
    id: 'beyond-time',
    levelNumber: 21,
    worldId: 'world-5',
    worldNumber: 5,
    name: 'Beyond Time',
    description:
      'Beyond the collapsed horizon of 2126, broken clocks and shattered islands from all four prior worlds drift in purple-gold twilight.',
    difficulty: 'MEDIUM_HARD',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'fragments-of-memory',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Memory Chamber entrance opens.',
  },
  {
    id: 'fragments-of-memory',
    levelNumber: 22,
    worldId: 'world-5',
    worldNumber: 5,
    name: 'Fragments of Memory',
    description:
      'Inside the Memory Chamber, echoes of the four previous worlds reveal how the Chrono Core was born—and fractured.',
    difficulty: 'HARD',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'infinite-loop',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Future-self identity revealed.',
  },
  {
    id: 'infinite-loop',
    levelNumber: 23,
    worldId: 'world-5',
    worldNumber: 5,
    name: 'The Infinite Loop',
    description:
      'A looping pocket of time traps the corridor leading to the final paradox—each wrong sequence resets the room while leaving golden echoes.',
    difficulty: 'VERY_HARD',
    startingTimeline: TIMELINE_ERAS.PRESENT,
    unlocksNextLevelId: 'final-paradox',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Path to the Final Paradox Chamber opens.',
  },
  {
    id: 'final-paradox',
    levelNumber: 24,
    worldId: 'world-5',
    worldNumber: 5,
    name: 'The Final Paradox',
    description:
      "Three overlapping timeline chambers lock the entrance to the Chrono Core's sanctuary—each era both depends on and enables the others.",
    difficulty: 'EXTREME',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: 'last-second',
    unlocksWorldId: null,
    chronoFragmentId: null,
    storyNote: 'Confrontation with your future self begins.',
  },
  {
    id: 'last-second',
    levelNumber: 25,
    worldId: 'world-5',
    worldNumber: 5,
    name: 'The Last Second',
    description:
      'At the center of the Timeless Void, reunite all five Chrono Fragments, confront your future self, and choose one of three endings.',
    difficulty: 'FINAL',
    startingTimeline: TIMELINE_ERAS.PAST,
    unlocksNextLevelId: null,
    unlocksWorldId: null,
    chronoFragmentId: CHRONO_FRAGMENT_IDS[4],
    storyNote: 'Select Ending A (Restore Time), B (Rewrite Time), or C (Destroy the Core).',
  },
];

function createLevelDefinition(seed: LevelSeedMeta): LevelDefinition {
  return {
    id: seed.id,
    levelNumber: seed.levelNumber,
    worldId: seed.worldId,
    worldNumber: seed.worldNumber,
    name: seed.name,
    description: seed.description,
    difficulty: seed.difficulty,
    startingTimeline: seed.startingTimeline,
    startingEnergy: CHRONO_CORE_MAX_ENERGY,
    maxEnergy: CHRONO_CORE_MAX_ENERGY,
    layout: {
      levelId: seed.id,
      playerSpawn: { x: -6, y: 0, z: 0 },
      safeWestBankAnchor: { x: -4, y: 0, z: 0 },
      safeEastBankAnchor: { x: 4, y: 0, z: 0 },
      riverCenterX: 0,
      riverWidth: 4,
      landmarks: [],
    },
    objects: [],
    causalRules: [],
    objectives: [],
    energyWells: [],
    completionCondition: {
      anchorObjectId: 'chrono-anchor',
      requiredEra: TIMELINE_ERAS.FUTURE,
      requiredObjectiveIds: [],
      requiresEndingChoice: seed.levelNumber === 25 ? true : undefined,
    },
    collectibles: [],
    reward: {
      unlocksNextLevelId: seed.unlocksNextLevelId,
      unlocksWorldId: seed.unlocksWorldId,
      chronoFragmentId: seed.chronoFragmentId,
      storyNote: seed.storyNote,
    },
    starThresholds: {
      threeStarMinEnergy: 50,
      twoStarMinEnergy: 25,
    },
  };
}

/**
 * Complete 25-level static campaign catalog adhering to `LevelDefinition`.
 */
export const CAMPAIGN_LEVELS: readonly LevelDefinition[] = LEVEL_SEEDS.map(createLevelDefinition);

/**
 * Returns the initial unprogressed display snapshot (World 1 & Level 1 unlocked, 0% complete).
 * Never fabricates completed levels, earned stars, or unlocked Worlds 2–5.
 */
export function createInitialWorldProgressBaseline(): WorldProgressState {
  const worldsRecord = {} as Record<WorldId, SingleWorldProgress>;
  const levelsRecord: Record<string, LevelProgressRecord> = {};

  for (const world of CAMPAIGN_WORLDS) {
    const isWorldOne = world.worldNumber === 1;
    worldsRecord[world.id] = {
      worldId: world.id,
      worldNumber: world.worldNumber,
      status: isWorldOne ? 'UNLOCKED' : 'LOCKED',
      unlockedLevelIds: isWorldOne ? [MVP_LEVEL_ID] : [],
      completedLevelIds: [],
      completedLevelCount: 0,
      totalLevels: 5,
      completionPercentage: 0,
      starsEarned: 0,
      maxStars: 15,
      chronoFragmentCollected: false,
      chronoFragmentId: world.chronoFragmentId,
    };
  }

  for (const level of CAMPAIGN_LEVELS) {
    levelsRecord[level.id] = {
      levelId: level.id,
      levelNumber: level.levelNumber,
      worldId: level.worldId,
      status: level.levelNumber === 1 ? 'UNLOCKED' : 'LOCKED',
      stars: 0,
      bestRemainingEnergy: null,
      actionsTaken: null,
      bestCompletionMs: null,
      objectivesCompleted: 0,
      totalObjectives: 0,
      collectiblesFound: [],
      completedAtMs: null,
    };
  }

  return {
    currentWorldId: WORLD_IDS[0],
    currentLevelId: MVP_LEVEL_ID,
    unlockedWorldIds: [WORLD_IDS[0]],
    completedWorldIds: [],
    collectedFragments: [],
    worlds: worldsRecord,
    levels: levelsRecord,
    totalCompletedLevels: 0,
    overallCompletionPercentage: 0,
  };
}
