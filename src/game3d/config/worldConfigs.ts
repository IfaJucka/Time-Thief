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
      fogNear: 72,
      fogFar: 160,
      ambientIntensity: 1.35,
      hemisphereIntensity: 1.55,
      directionalIntensity: 3.2,
      directionalPosition: [12, 16, 8],
      exposure: 1.45,
    },
    PRESENT: {
      fogNear: 76,
      fogFar: 170,
      ambientIntensity: 1.3,
      hemisphereIntensity: 1.5,
      directionalIntensity: 3,
      directionalPosition: [10, 15, 10],
      exposure: 1.45,
    },
    FUTURE: {
      fogNear: 68,
      fogFar: 155,
      ambientIntensity: 1.35,
      hemisphereIntensity: 1.6,
      directionalIntensity: 3,
      directionalPosition: [-10, 16, 8],
      exposure: 1.4,
    },
  };
  return {
    PAST: createEraVisual(palettes.PAST, eraSettings.PAST, worldId, 'PAST'),
    PRESENT: createEraVisual(
      palettes.PRESENT,
      eraSettings.PRESENT,
      worldId,
      'PRESENT',
    ),
    FUTURE: createEraVisual(
      palettes.FUTURE,
      eraSettings.FUTURE,
      worldId,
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
  worldId: WorldId,
  era: TimelineEra,
): EraVisualConfig {
  const eraColors = {
    PAST: {
      sky: '#71B9EE',
      horizon: '#D5EDFA',
      ground: '#77B956',
      bank: '#A77C50',
      water: '#44C4E4',
      light: '#FFF1C8',
      accent: '#6CBF5A',
    },
    PRESENT: {
      sky: '#6DBAF2',
      horizon: '#D9F2FF',
      ground: '#88BD62',
      bank: '#B09A72',
      water: '#45CBE8',
      light: '#FFFBEF',
      accent: '#4CA9B4',
    },
    FUTURE: {
      sky: '#B7A8EB',
      horizon: '#D9D8F4',
      ground: '#82C9A6',
      bank: '#A9A1CF',
      water: '#58D5DC',
      light: '#FFF4D8',
      accent: '#A17BE0',
    },
  }[era];
  const worldAccents = DARK_CHRONO_COLORS.WORLD_ACCENTS[worldId];
  const lift = (hex: string, toward: string, amount: number): string => {
    const source = Number.parseInt(hex.slice(1), 16);
    const target = Number.parseInt(toward.slice(1), 16);
    const channel = (shift: number) =>
      Math.round(((source >> shift) & 255) * (1 - amount) + ((target >> shift) & 255) * amount)
        .toString(16)
        .padStart(2, '0');
    return `#${channel(16)}${channel(8)}${channel(0)}`;
  };
  return {
    ...palette,
    ...settings,
    backgroundColor: eraColors.sky,
    fogColor: eraColors.horizon,
    skyZenithColor: eraColors.sky,
    skyHorizonColor: eraColors.horizon,
    sunColor: eraColors.light,
    sunIntensity: 1.25,
    fogDensity: 0.001,
    ambientColor: '#FFF6E7',
    hemisphereSkyColor: eraColors.sky,
    hemisphereGroundColor: eraColors.ground,
    directionalColor: eraColors.light,
    groundColor: lift(palette.groundColor, eraColors.ground, 0.72),
    bankColor: lift(palette.bankColor, eraColors.bank, 0.66),
    waterColor: lift(palette.waterColor, eraColors.water, 0.68),
    propPrimaryColor: lift(palette.propPrimaryColor, eraColors.accent, 0.58),
    propSecondaryColor: lift(palette.propSecondaryColor, eraColors.light, 0.52),
    accentGlowColor: lift(worldAccents.primary, eraColors.accent, 0.5),
    ambientIntensity: 1.35,
    hemisphereIntensity: 1.55,
    directionalIntensity: 3.2,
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
      backgroundColor: '#71B9EE',
      fogColor: '#D5EDFA',
      fogNear: 72,
      fogFar: 160,
      ambientColor: '#FFF6E7',
      ambientIntensity: 1.35,
      hemisphereSkyColor: '#71B9EE',
      hemisphereGroundColor: '#77B956',
      hemisphereIntensity: 1.55,
      directionalColor: '#FFF1C8',
      directionalIntensity: 3.2,
      directionalPosition: [12, 16, 8],
      skyZenithColor: '#71B9EE',
      skyHorizonColor: '#D5EDFA',
      sunColor: '#FFF1C8',
      sunIntensity: 1.25,
      exposure: 1.45,
      fogDensity: 0.001,
      groundColor: '#77B956',
      bankColor: '#A77C50',
      waterColor: '#44C4E4',
      propPrimaryColor: '#6DB85E',
      propSecondaryColor: '#F1D184',
      accentGlowColor: '#6CBF5A',
    },
    // World 1 — The Lost Kingdom: PRESENT (2026) weathered crossing & cool cyan twilight
    PRESENT: {
      backgroundColor: '#6DBAF2',
      fogColor: '#D9F2FF',
      fogNear: 76,
      fogFar: 170,
      ambientColor: '#FFF6E7',
      ambientIntensity: 1.3,
      hemisphereSkyColor: '#6DBAF2',
      hemisphereGroundColor: '#88BD62',
      hemisphereIntensity: 1.5,
      directionalColor: '#FFFBEF',
      directionalIntensity: 3,
      directionalPosition: [10, 15, 10],
      skyZenithColor: '#6DBAF2',
      skyHorizonColor: '#D9F2FF',
      sunColor: '#FFFBEF',
      sunIntensity: 1.25,
      exposure: 1.45,
      fogDensity: 0.001,
      groundColor: '#88BD62',
      bankColor: '#B09A72',
      waterColor: '#45CBE8',
      propPrimaryColor: '#75B780',
      propSecondaryColor: '#E1F7F1',
      accentGlowColor: '#4CA9B4',
    },
    // World 1 — The Lost Kingdom: FUTURE (2126) purple-tinted overgrown chasm & glowing flora
    FUTURE: {
      backgroundColor: '#B7A8EB',
      fogColor: '#D9D8F4',
      fogNear: 68,
      fogFar: 155,
      ambientColor: '#FFF6E7',
      ambientIntensity: 1.35,
      hemisphereSkyColor: '#B7A8EB',
      hemisphereGroundColor: '#82C9A6',
      hemisphereIntensity: 1.6,
      directionalColor: '#FFF4D8',
      directionalIntensity: 3,
      directionalPosition: [-10, 16, 9],
      skyZenithColor: '#B7A8EB',
      skyHorizonColor: '#D9D8F4',
      sunColor: '#FFF4D8',
      sunIntensity: 1.25,
      exposure: 1.4,
      fogDensity: 0.001,
      groundColor: '#82C9A6',
      bankColor: '#A9A1CF',
      waterColor: '#58D5DC',
      propPrimaryColor: '#A17BE0',
      propSecondaryColor: '#F1E3FF',
      accentGlowColor: '#A17BE0',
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
