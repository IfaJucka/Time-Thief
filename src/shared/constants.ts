/**
 * Centralized configuration constants for TIME THIEF.
 * Shared across UI (Member A), 3D World (Member B), and Pure Logic (Member C).
 */

/** Canonical timeline era identifiers. */
export const TIMELINE_ERAS = {
  PAST: 'PAST',
  PRESENT: 'PRESENT',
  FUTURE: 'FUTURE',
} as const;

/** Ordered list of all playable timeline eras. */
export const TIMELINE_ERA_ORDER = ['PAST', 'PRESENT', 'FUTURE'] as const;

/** Historical year mapped to each timeline era. */
export const TIMELINE_YEARS = {
  PAST: 1920,
  PRESENT: 2026,
  FUTURE: 2126,
} as const;

/** Default starting timeline era for the MVP level. */
export const DEFAULT_TIMELINE_ERA = TIMELINE_ERAS.PAST;

/** Chrono Core MVP energy defaults. */
export const CHRONO_CORE_MAX_ENERGY = 100;
export const CHRONO_EXTRACT_COST = 25;
export const CHRONO_TRANSFER_COST = 25;
export const TIMELINE_SWITCH_COST = 0;
export const CHRONO_ENERGY_WELL_RECHARGE = 50;

/** Maximum number of time charges the Chrono Core can hold simultaneously in MVP. */
export const CHRONO_MAX_HELD_CHARGES = 1;

/** Campaign structure constants (5 worlds x 5 levels = 25 levels). */
export const TOTAL_WORLDS = 5;
export const LEVELS_PER_WORLD = 5;
export const TOTAL_LEVELS = 25;
export const PLAYABLE_RELEASE_LEVEL_COUNT = 6;
export const PLAYABLE_RELEASE_LEVEL_IDS = [
  'broken-bridge',
  'forgotten-gate',
  'sleeping-forest',
  'lost-temple',
  'kings-last-hour',
  'silent-streets',
] as const;
export const TUTORIAL_TOTAL_STEPS = 9;
export const SAVE_SCHEMA_VERSION = 1;

/** Ordered world identifiers across the 5-world campaign. */
export const WORLD_IDS = [
  'world-1',
  'world-2',
  'world-3',
  'world-4',
  'world-5',
] as const;

/** Chrono Fragment identifiers awarded upon completing each world. */
export const CHRONO_FRAGMENT_IDS = [
  'fragment-1',
  'fragment-2',
  'fragment-3',
  'fragment-4',
  'fragment-5',
] as const;

/** Canonical ending identifiers for Level 25 (The Last Second). */
export const ENDING_IDS = [
  'RESTORE_TIME',
  'REWRITE_TIME',
  'DESTROY_CORE',
] as const;

/** MVP level and default protagonist identifiers. */
export const MVP_LEVEL_ID = 'broken-bridge' as const;
export const DEFAULT_CHARACTER_ID = 'arin-vale' as const;

/** Default interaction proximity radius in 3D world units. */
export const DEFAULT_INTERACTION_RADIUS = 3;

/** DARK CHRONO visual design tokens shared between React UI and 3D lighting/materials. */
export const DARK_CHRONO_COLORS = {
  MAIN_BACKGROUND: '#10131C',
  SECONDARY_BACKGROUND: '#171E32',
  ANTIQUE_GOLD: '#D6A84F',
  CHRONO_CYAN: '#42D9D0',
  MOON_SILVER: '#C5CEDB',
  MYSTIC_PURPLE: '#8B70C9',
  TIMELINE_ACCENTS: {
    PAST: '#C9954B',
    PRESENT: '#42BFC2',
    FUTURE: '#9169DC',
  },
  WORLD_ACCENTS: {
    'world-1': { primary: '#D6A84F', secondary: '#3E8E63' },
    'world-2': { primary: '#5B86B5', secondary: '#267D8E' },
    'world-3': { primary: '#2D88B8', secondary: '#3AD4C0' },
    'world-4': { primary: '#9169DC', secondary: '#42D9D0' },
    'world-5': { primary: '#8B70C9', secondary: '#D6A84F' },
  },
} as const;
