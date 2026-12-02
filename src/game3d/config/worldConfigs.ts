import type { TimelineEra, WorldId } from '../../shared';
import { DARK_CHRONO_COLORS } from '../../shared';
import { getSafeTimelineEra } from '../systems/stateValidation';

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
  skyZenithColor: string;
  skyHorizonColor: string;
  sunColor: string;
  sunIntensity: number;
  exposure: number;
  fogDensity: number;
  groundColor: string;
  bankColor: string;
  waterColor: string;
  propPrimaryColor: string;
  propSecondaryColor: string;
  accentGlowColor: string;
}

interface EraPalette {
  backgroundColor: string;
  fogColor: string;
  groundColor: string;
  bankColor: string;
  waterColor: string;
  directionalColor: string;
  propPrimaryColor: string;
  propSecondaryColor: string;
}

function createWorldEraConfigs(
  worldId: WorldId,
  palettes: Record<TimelineEra, EraPalette>,
): Record<TimelineEra, EraVisualConfig> {
  const eraSettings: Record<
    TimelineEra,
    {
      fogNear: number;
      fogFar: number;
      ambientIntensity: number;
      hemisphereIntensity: number;
      directionalIntensity: number;
      directionalPosition: readonly [number, number, number];
      exposure: number;
    }
  > = {
    PAST: {
      fogNear: 20,
      fogFar: 62,
      ambientIntensity: 0.52,
      hemisphereIntensity: 0.68,
      directionalIntensity: 1.45,
      directionalPosition: [12, 16, 8],
      exposure: 1.02,
    },
    PRESENT: {
      fogNear: 17,
      fogFar: 54,
      ambientIntensity: 0.46,
      hemisphereIntensity: 0.62,
      directionalIntensity: 1.2,
      directionalPosition: [10, 15, 10],
      exposure: 1,
    },
    FUTURE: {
      fogNear: 14,
      fogFar: 48,
      ambientIntensity: 0.42,
      hemisphereIntensity: 0.74,
      directionalIntensity: 1.25,
      directionalPosition: [-10, 16, 8],
      exposure: 0.98,
    },
  };
  const accents = DARK_CHRONO_COLORS.WORLD_ACCENTS[worldId];

  return {
    PAST: createEraVisual(palettes.PAST, eraSettings.PAST, accents, 'PAST'),
    PRESENT: createEraVisual(
      palettes.PRESENT,
      eraSettings.PRESENT,
      accents,
      'PRESENT',
    ),
    FUTURE: createEraVisual(
      palettes.FUTURE,
      eraSettings.FUTURE,
      accents,
      'FUTURE',
    ),
  };
}

function createEraVisual(
  palette: EraPalette,
  settings: {
    fogNear: number;
    fogFar: number;
    ambientIntensity: number;
    hemisphereIntensity: number;
    directionalIntensity: number;
    directionalPosition: readonly [number, number, number];
    exposure: number;
  },
  accents: { readonly primary: string; readonly secondary: string },
  era: TimelineEra,
): EraVisualConfig {
  return {
    ...palette,
    ...settings,
    skyZenithColor:
      era === 'FUTURE' ? '#17142F' : era === 'PAST' ? '#32443C' : '#263647',
    skyHorizonColor: palette.fogColor,
    sunColor: palette.directionalColor,
    sunIntensity: settings.directionalIntensity * 0.42,
    fogDensity: 1.1 / settings.fogFar,
    ambientColor: era === 'FUTURE' ? '#B8BEE0' : DARK_CHRONO_COLORS.MOON_SILVER,
    hemisphereSkyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS[era],
    hemisphereGroundColor:
      era === 'FUTURE'
        ? DARK_CHRONO_COLORS.MAIN_BACKGROUND
        : DARK_CHRONO_COLORS.SECONDARY_BACKGROUND,
    directionalColor:
      palette.directionalColor || accents.primary,
    accentGlowColor:
      era === 'FUTURE' ? DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE : accents.secondary,
  };
}

/**
 * Era visual presets for all 5 worlds across PAST (1920), PRESENT (2026), and FUTURE (2126).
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
      skyZenithColor: '#364537',
      skyHorizonColor: '#A27A48',
      sunColor: '#F3C879',
      sunIntensity: 0.72,
      exposure: 1.04,
      fogDensity: 0.018,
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
      skyZenithColor: '#23364B',
      skyHorizonColor: '#657F86',
      sunColor: '#D6E2EE',
      sunIntensity: 0.55,
      exposure: 1,
      fogDensity: 0.02,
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
      skyZenithColor: '#211B3C',
      skyHorizonColor: '#5D4D79',
      sunColor: '#C4B1F3',
      sunIntensity: 0.58,
      exposure: 0.98,
      fogDensity: 0.021,
      groundColor: '#191933',
      bankColor: '#232447',
      waterColor: '#2A436E',
      propPrimaryColor: '#3B4D70',
      propSecondaryColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE,
      accentGlowColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
    },
  },
  'world-2': createWorldEraConfigs('world-2', {
    PAST: {
      backgroundColor: '#17202B',
      fogColor: '#273749',
      groundColor: '#39424C',
      bankColor: '#4C5962',
      waterColor: '#22556A',
      directionalColor: '#A8B9C9',
      propPrimaryColor: '#728DA4',
      propSecondaryColor: '#4C8793',
    },
    PRESENT: {
      backgroundColor: '#101722',
      fogColor: '#1B2A3A',
      groundColor: '#252F3E',
      bankColor: '#303C4D',
      waterColor: '#174B63',
      directionalColor: '#9BB3CA',
      propPrimaryColor: '#5B86B5',
      propSecondaryColor: '#267D8E',
    },
    FUTURE: {
      backgroundColor: '#0E1723',
      fogColor: '#1B2D3C',
      groundColor: '#1B2837',
      bankColor: '#25394A',
      waterColor: '#1C6179',
      directionalColor: '#82D3D7',
      propPrimaryColor: '#42BFC2',
      propSecondaryColor: '#5B86B5',
    },
  }),
  'world-3': createWorldEraConfigs('world-3', {
    PAST: {
      backgroundColor: '#102129',
      fogColor: '#1B3942',
      groundColor: '#24464B',
      bankColor: '#31605C',
      waterColor: '#1B7183',
      directionalColor: '#8DD9D2',
      propPrimaryColor: '#3AA9A7',
      propSecondaryColor: '#6CD9C4',
    },
    PRESENT: {
      backgroundColor: '#0C1C29',
      fogColor: '#174051',
      groundColor: '#1C3B4D',
      bankColor: '#295064',
      waterColor: '#147A91',
      directionalColor: '#5FC7D6',
      propPrimaryColor: '#2D88B8',
      propSecondaryColor: '#3AD4C0',
    },
    FUTURE: {
      backgroundColor: '#101A34',
      fogColor: '#23365D',
      groundColor: '#253956',
      bankColor: '#315275',
      waterColor: '#2A82A1',
      directionalColor: '#9B9AF0',
      propPrimaryColor: '#3AD4C0',
      propSecondaryColor: '#9169DC',
    },
  }),
  'world-4': createWorldEraConfigs('world-4', {
    PAST: {
      backgroundColor: '#17162A',
      fogColor: '#292543',
      groundColor: '#34324C',
      bankColor: '#48415F',
      waterColor: '#394D71',
      directionalColor: '#B29AE0',
      propPrimaryColor: '#765FAD',
      propSecondaryColor: '#42BFC2',
    },
    PRESENT: {
      backgroundColor: '#101522',
      fogColor: '#211D3A',
      groundColor: '#24283D',
      bankColor: '#34334F',
      waterColor: '#2B3E67',
      directionalColor: '#9D8AF0',
      propPrimaryColor: '#9169DC',
      propSecondaryColor: '#42D9D0',
    },
    FUTURE: {
      backgroundColor: '#100D24',
      fogColor: '#21163F',
      groundColor: '#1A1836',
      bankColor: '#302454',
      waterColor: '#443879',
      directionalColor: '#C08BFF',
      propPrimaryColor: '#B189F0',
      propSecondaryColor: '#42D9D0',
    },
  }),
  'world-5': createWorldEraConfigs('world-5', {
    PAST: {
      backgroundColor: '#1B1428',
      fogColor: '#38244B',
      groundColor: '#46314C',
      bankColor: '#59415C',
      waterColor: '#543B6E',
      directionalColor: '#E1B767',
      propPrimaryColor: '#B28A4D',
      propSecondaryColor: '#8B70C9',
    },
    PRESENT: {
      backgroundColor: '#151126',
      fogColor: '#2C2042',
      groundColor: '#322743',
      bankColor: '#473352',
      waterColor: '#493E72',
      directionalColor: '#C2A0F0',
      propPrimaryColor: '#9169DC',
      propSecondaryColor: '#D6A84F',
    },
    FUTURE: {
      backgroundColor: '#100C20',
      fogColor: '#231637',
      groundColor: '#20182F',
      bankColor: '#39284A',
      waterColor: '#59437C',
      directionalColor: '#F0C876',
      propPrimaryColor: '#D6A84F',
      propSecondaryColor: '#B18AE7',
    },
  }),
};

export function getEraVisualConfig(
  worldId: WorldId | string | undefined,
  era: TimelineEra | undefined,
): EraVisualConfig {
  const safeWorld: WorldId =
    worldId && worldId in WORLD_ERA_VISUAL_CONFIGS
      ? (worldId as WorldId)
      : 'world-1';
  const safeEra = getSafeTimelineEra(era);
  return WORLD_ERA_VISUAL_CONFIGS[safeWorld][safeEra];
}
