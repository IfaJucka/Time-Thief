import type { TimelineEra, WorldId } from '../../shared';
import { DARK_CHRONO_COLORS } from '../../shared';

export interface EraVisualConfig {
  backgroundColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientColor: string;
  ambientIntensity: number;
  hemisphereSkyColor: string;
  hemisphereGroundColor: string;
  hemisphereIntensity: number;
  directionalColor: string;
  directionalIntensity: number;
  directionalPosition: readonly [number, number, number];
  groundColor: string;
  bankColor: string;
  waterColor: string;
  propPrimaryColor: string;
  propSecondaryColor: string;
  accentGlowColor: string;
}

function createPlaceholderWorldEras(worldId: WorldId): Record<TimelineEra, EraVisualConfig> {
  // PALETTE-ONLY PLACEHOLDERS for Worlds 2-5 until their respective phases (Phases 5-8).
  const accents = DARK_CHRONO_COLORS.WORLD_ACCENTS[worldId];

  return {
    PAST: {
      backgroundColor: '#131824',
      fogColor: '#181E2E',
      fogNear: 20,
      fogFar: 60,
      ambientColor: DARK_CHRONO_COLORS.MOON_SILVER,
      ambientIntensity: 0.5,
      hemisphereSkyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.PAST,
      hemisphereGroundColor: DARK_CHRONO_COLORS.SECONDARY_BACKGROUND,
      hemisphereIntensity: 0.65,
      directionalColor: accents.primary,
      directionalIntensity: 1.35,
      directionalPosition: [12, 16, 8],
      groundColor: '#1E2538',
      bankColor: '#263047',
      waterColor: accents.secondary,
      propPrimaryColor: accents.primary,
      propSecondaryColor: accents.secondary,
      accentGlowColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
    },
    PRESENT: {
      backgroundColor: DARK_CHRONO_COLORS.MAIN_BACKGROUND,
      fogColor: '#141B2D',
      fogNear: 18,
      fogFar: 56,
      ambientColor: DARK_CHRONO_COLORS.MOON_SILVER,
      ambientIntensity: 0.45,
      hemisphereSkyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.PRESENT,
      hemisphereGroundColor: DARK_CHRONO_COLORS.SECONDARY_BACKGROUND,
      hemisphereIntensity: 0.6,
      directionalColor: DARK_CHRONO_COLORS.MOON_SILVER,
      directionalIntensity: 1.25,
      directionalPosition: [10, 15, 10],
      groundColor: DARK_CHRONO_COLORS.SECONDARY_BACKGROUND,
      bankColor: '#202942',
      waterColor: '#1B5A73',
      propPrimaryColor: accents.secondary,
      propSecondaryColor: accents.primary,
      accentGlowColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
    },
    FUTURE: {
      backgroundColor: '#121022',
      fogColor: '#1A1633',
      fogNear: 16,
      fogFar: 54,
      ambientColor: '#B5B8D8',
      ambientIntensity: 0.42,
      hemisphereSkyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE,
      hemisphereGroundColor: '#141528',
      hemisphereIntensity: 0.72,
      directionalColor: accents.primary,
      directionalIntensity: 1.2,
      directionalPosition: [-10, 16, 8],
      groundColor: '#171930',
      bankColor: '#212242',
      waterColor: '#2C3F6B',
      propPrimaryColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE,
      propSecondaryColor: accents.secondary,
      accentGlowColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
    },
  };
}

/**
 * Era visual presets for all 5 worlds across PAST (1920), PRESENT (2026), and FUTURE (2126).
 * World 1 (The Lost Kingdom) uses dedicated doc-faithful visuals; Worlds 2-5 use palette placeholders.
 */
export const WORLD_ERA_VISUAL_CONFIGS: Record<
  WorldId,
  Record<TimelineEra, EraVisualConfig>
> = {
  'world-1': {
    // World 1 — The Lost Kingdom: PAST (1920) warm golden forest & broken wooden bridge
    PAST: {
      backgroundColor: '#141720',
      fogColor: '#1C1E2A',
      fogNear: 20,
      fogFar: 60,
      ambientColor: DARK_CHRONO_COLORS.MOON_SILVER,
      ambientIntensity: 0.52,
      hemisphereSkyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.PAST,
      hemisphereGroundColor: '#1C2824',
      hemisphereIntensity: 0.7,
      directionalColor: DARK_CHRONO_COLORS.ANTIQUE_GOLD,
      directionalIntensity: 1.55,
      directionalPosition: [12, 16, 8],
      groundColor: '#1D2926',
      bankColor: '#27382F',
      waterColor: '#235B6B',
      propPrimaryColor: DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].secondary,
      propSecondaryColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.PAST,
      accentGlowColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
    },
    // World 1 — The Lost Kingdom: PRESENT (2026) weathered crossing & cool cyan twilight
    PRESENT: {
      backgroundColor: DARK_CHRONO_COLORS.MAIN_BACKGROUND,
      fogColor: '#161D2F',
      fogNear: 18,
      fogFar: 55,
      ambientColor: DARK_CHRONO_COLORS.MOON_SILVER,
      ambientIntensity: 0.45,
      hemisphereSkyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.PRESENT,
      hemisphereGroundColor: DARK_CHRONO_COLORS.SECONDARY_BACKGROUND,
      hemisphereIntensity: 0.62,
      directionalColor: '#D6E2EE',
      directionalIntensity: 1.25,
      directionalPosition: [10, 15, 10],
      groundColor: DARK_CHRONO_COLORS.SECONDARY_BACKGROUND,
      bankColor: '#222E44',
      waterColor: '#1F6A78',
      propPrimaryColor: '#2D5962',
      propSecondaryColor: '#5B6B82',
      accentGlowColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
    },
    // World 1 — The Lost Kingdom: FUTURE (2126) purple-tinted overgrown chasm & glowing flora
    FUTURE: {
      backgroundColor: '#131024',
      fogColor: '#1D1738',
      fogNear: 16,
      fogFar: 52,
      ambientColor: '#B8BEE0',
      ambientIntensity: 0.42,
      hemisphereSkyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE,
      hemisphereGroundColor: '#16172B',
      hemisphereIntensity: 0.78,
      directionalColor: '#B9A3F2',
      directionalIntensity: 1.25,
      directionalPosition: [-10, 16, 9],
      groundColor: '#191933',
      bankColor: '#232447',
      waterColor: '#2A436E',
      propPrimaryColor: '#3B4D70',
      propSecondaryColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE,
      accentGlowColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
    },
  },
  'world-2': createPlaceholderWorldEras('world-2'),
  'world-3': createPlaceholderWorldEras('world-3'),
  'world-4': createPlaceholderWorldEras('world-4'),
  'world-5': createPlaceholderWorldEras('world-5'),
};

export function getEraVisualConfig(
  worldId: WorldId | string | undefined,
  era: TimelineEra | undefined,
): EraVisualConfig {
  const safeWorld: WorldId =
    worldId && worldId in WORLD_ERA_VISUAL_CONFIGS
      ? (worldId as WorldId)
      : 'world-1';
  const safeEra: TimelineEra =
    era === 'PAST' || era === 'PRESENT' || era === 'FUTURE' ? era : 'PAST';
  return WORLD_ERA_VISUAL_CONFIGS[safeWorld][safeEra];
}
