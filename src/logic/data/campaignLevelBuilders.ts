/**
 * Pure TypeScript builder helpers for constructing data-driven LevelDataBundle
 * definitions across all 25 campaign levels of TIME THIEF.
 * Must NEVER import React, Three.js, DOM APIs, or bridge modules.
 */

import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_ENERGY_WELL_RECHARGE,
  DEFAULT_INTERACTION_RADIUS,
  TIMELINE_ERAS,
  WORLD_IDS,
} from '../../shared';
import type {
  BridgeState,
  CausalRule,
  ChronoActionType,
  ChronoAnchorState,
  ChronoFragmentId,
  EnergyWellDefinition,
  EraObjectState,
  LevelCompletionCondition,
  LevelDefinition,
  LevelDifficulty,
  LevelReward,
  PuzzleObjective,
  TimeEssenceType,
  TimelineEra,
  TreeGrowthState,
  WorldId,
  WorldLayout,
  WorldNumber,
  WorldObject,
  WorldObjectId,
  WorldObjectType,
  WorldPosition,
} from '../../shared';
import { deepFreeze } from '../common/freeze';
import type {
  ActionStateTransition,
  EraStateCatalog,
  InspectStateTransition,
  LevelDataBundle,
  ObjectiveRule as EngineObjectiveRule,
} from '../puzzle/objectStateEngine';

export interface EraStateSpec {
  readonly stateKey: string;
  readonly description: string;
  readonly isVisible?: boolean;
  readonly isSolid?: boolean;
  readonly isWalkable?: boolean;
  readonly canExtractTime?: boolean;
  readonly canReceiveTime?: boolean;
  readonly isInspectableClue?: boolean;
  readonly extractableEssence?: TimeEssenceType | null;
  readonly acceptedEssence?: TimeEssenceType | null;
  readonly treeGrowthState?: TreeGrowthState;
  readonly bridgeState?: BridgeState;
  readonly anchorState?: ChronoAnchorState;
}

export function eraState(era: TimelineEra, spec: EraStateSpec): EraObjectState {
  return {
    era,
    stateKey: spec.stateKey,
    description: spec.description,
    isVisible: spec.isVisible ?? true,
    isSolid: spec.isSolid ?? true,
    isWalkable: spec.isWalkable ?? false,
    canExtractTime: spec.canExtractTime ?? false,
    canReceiveTime: spec.canReceiveTime ?? false,
    ...(spec.isInspectableClue ? { isInspectableClue: true } : {}),
    extractableEssence: spec.extractableEssence ?? null,
    acceptedEssence: spec.acceptedEssence ?? null,
    ...(spec.treeGrowthState ? { treeGrowthState: spec.treeGrowthState } : {}),
    ...(spec.bridgeState ? { bridgeState: spec.bridgeState } : {}),
    ...(spec.anchorState ? { anchorState: spec.anchorState } : {}),
  };
}

export interface ObjectSpec {
  readonly id: WorldObjectId;
  readonly name: string;
  readonly type: WorldObjectType;
  readonly position: WorldPosition;
  readonly interactionRadius?: number;
  readonly initial: Record<TimelineEra, EraStateSpec>;
  readonly catalog?: Partial<
    Record<TimelineEra, Readonly<Record<string, EraStateSpec>>>
  >;
}

export function buildWorldObject(spec: ObjectSpec): WorldObject {
  return {
    id: spec.id,
    name: spec.name,
    type: spec.type,
    position: { ...spec.position },
    interactionRadius: spec.interactionRadius ?? DEFAULT_INTERACTION_RADIUS,
    statesByEra: {
      PAST: eraState('PAST', spec.initial.PAST),
      PRESENT: eraState('PRESENT', spec.initial.PRESENT),
      FUTURE: eraState('FUTURE', spec.initial.FUTURE),
    },
  };
}

export function buildChronoAnchorSpec(
  position: WorldPosition,
  options: {
    id?: string;
    name?: string;
    requiredEra?: TimelineEra;
    dormantDesc?: string;
    activeDesc?: string;
  } = {},
): ObjectSpec {
  const id = options.id ?? 'chrono-anchor';
  const name = options.name ?? 'Chrono Anchor';
  const reqEra = options.requiredEra ?? 'FUTURE';
  const dormantDesc =
    options.dormantDesc ??
    `A dormant Chrono Anchor awaiting activation in ${reqEra}.`;
  const activeDesc =
    options.activeDesc ?? 'Synchronized Chrono Anchor opening the temporal rift.';

  const makeInitial = (era: TimelineEra): EraStateSpec => {
    const isTarget = era === reqEra;
    return {
      stateKey: 'DORMANT',
      description: isTarget
        ? dormantDesc
        : 'The Chrono Anchor remains veiled in this timeline.',
      isVisible: isTarget,
      isSolid: isTarget,
      anchorState: 'DORMANT',
    };
  };

  return {
    id,
    name,
    type: 'CHRONO_ANCHOR',
    position,
    initial: {
      PAST: makeInitial('PAST'),
      PRESENT: makeInitial('PRESENT'),
      FUTURE: makeInitial('FUTURE'),
    },
    catalog: {
      [reqEra]: {
        ACTIVE: {
          stateKey: 'ACTIVE',
          description: activeDesc,
          isVisible: true,
          isSolid: true,
          anchorState: 'ACTIVE',
        },
      },
    },
  };
}

export function buildStateCatalog(
  objectSpecs: readonly ObjectSpec[],
): EraStateCatalog {
  const catalog: Record<
    WorldObjectId,
    Partial<Record<TimelineEra, Record<string, EraObjectState>>>
  > = {};

  for (const spec of objectSpecs) {
    const byEra: Partial<Record<TimelineEra, Record<string, EraObjectState>>> = {};
    for (const era of ['PAST', 'PRESENT', 'FUTURE'] as const) {
      const states: Record<string, EraObjectState> = {};
      const initSpec = spec.initial[era];
      states[initSpec.stateKey] = eraState(era, initSpec);
      const extra = spec.catalog?.[era];
      if (extra) {
        for (const [stateKey, stateSpec] of Object.entries(extra)) {
          states[stateKey] = eraState(era, { ...stateSpec, stateKey });
        }
      }
      byEra[era] = states;
    }
    catalog[spec.id] = byEra;
  }

  return catalog;
}

export interface CrossingLayoutConfig {
  readonly hasCrossing: boolean;
  readonly centerX?: number;
  readonly width?: number;
  readonly westAnchor?: WorldPosition;
  readonly eastAnchor?: WorldPosition;
}

export function createLevelLayout(
  levelId: string,
  playerSpawn: WorldPosition,
  crossing: CrossingLayoutConfig = { hasCrossing: false },
): WorldLayout {
  const riverCenterX = crossing.hasCrossing ? (crossing.centerX ?? 0) : 0;
  const riverWidth = crossing.hasCrossing ? (crossing.width ?? 3) : 0;
  return {
    levelId,
    playerSpawn: { ...playerSpawn },
    safeWestBankAnchor: crossing.westAnchor ?? { x: -4, y: 0, z: 0 },
    safeEastBankAnchor: crossing.eastAnchor ?? { x: 4, y: 0, z: 0 },
    riverCenterX,
    riverWidth,
    landmarks: [],
  };
}

export interface CampaignLevelConfig {
  readonly id: string;
  readonly levelNumber: number;
  readonly worldNumber: WorldNumber;
  readonly name: string;
  readonly description: string;
  readonly difficulty: LevelDifficulty;
  readonly startingTimeline: TimelineEra;
  readonly playerSpawn: WorldPosition;
  readonly crossing?: CrossingLayoutConfig;
  readonly objects: readonly ObjectSpec[];
  readonly actionTransitions: readonly ActionStateTransition[];
  readonly inspectTransitions?: readonly InspectStateTransition[];
  readonly causalRules: readonly CausalRule[];
  readonly objectives: readonly (PuzzleObjective & { requiredStateKey: string })[];
  readonly energyWells?: readonly {
    id: string;
    era: TimelineEra;
    position: WorldPosition;
    unlockRequirementObjectiveId?: string;
  }[];
  readonly completionCondition: LevelCompletionCondition;
  readonly reward: LevelReward;
  readonly starThresholds?: {
    readonly threeStarMinEnergy: number;
    readonly twoStarMinEnergy: number;
  };
}

export function createCampaignBundle(
  config: CampaignLevelConfig,
): LevelDataBundle {
  const worldId: WorldId = WORLD_IDS[config.worldNumber - 1]!;
  const worldObjects = config.objects.map(buildWorldObject);
  const stateCatalog = buildStateCatalog(config.objects);
  const objectiveRules: EngineObjectiveRule[] = config.objectives.map((obj) => ({
    objectiveId: obj.id,
    targetObjectId: obj.targetObjectId,
    targetEra: obj.targetEra,
    requiredStateKey: obj.requiredStateKey,
  }));

  const objectives: PuzzleObjective[] = config.objectives.map(
    ({ requiredStateKey: _unused, ...rest }) => rest,
  );

  const energyWells: EnergyWellDefinition[] = (config.energyWells ?? []).map(
    (well) => ({
      id: well.id,
      era: well.era,
      position: { ...well.position },
      rechargeAmount: CHRONO_ENERGY_WELL_RECHARGE,
      consumed: false,
      ...(well.unlockRequirementObjectiveId
        ? { unlockRequirementObjectiveId: well.unlockRequirementObjectiveId }
        : {}),
    }),
  );

  const level: LevelDefinition = {
    id: config.id,
    levelNumber: config.levelNumber,
    worldId,
    worldNumber: config.worldNumber,
    name: config.name,
    description: config.description,
    difficulty: config.difficulty,
    startingTimeline: config.startingTimeline,
    startingEnergy: CHRONO_CORE_MAX_ENERGY,
    maxEnergy: CHRONO_CORE_MAX_ENERGY,
    layout: createLevelLayout(
      config.id,
      config.playerSpawn,
      config.crossing ?? { hasCrossing: false },
    ),
    objects: worldObjects,
    causalRules: [...config.causalRules],
    objectives,
    energyWells,
    completionCondition: config.completionCondition,
    collectibles: [],
    reward: config.reward,
    starThresholds: config.starThresholds ?? {
      threeStarMinEnergy: 0,
      twoStarMinEnergy: 0,
    },
  };

  return deepFreeze({
    level,
    actionTransitions: [...config.actionTransitions],
    ...(config.inspectTransitions
      ? { inspectTransitions: [...config.inspectTransitions] }
      : {}),
    stateCatalog,
    objectiveRules,
  });
}

export function inspectTransition(
  objectId: WorldObjectId,
  era: TimelineEra,
  nextStateKey: string,
  requiredObjectiveIds?: readonly string[],
): InspectStateTransition {
  return {
    objectId,
    era,
    nextStateKey,
    ...(requiredObjectiveIds ? { requiredObjectiveIds } : {}),
  };
}

export function clueSpec(
  stateKey: string,
  description: string,
  options: {
    isVisible?: boolean;
    isSolid?: boolean;
    isWalkable?: boolean;
  } = {},
): EraStateSpec {
  return {
    stateKey,
    description,
    isVisible: options.isVisible ?? true,
    isSolid: options.isSolid ?? true,
    isWalkable: options.isWalkable ?? false,
    canExtractTime: false,
    canReceiveTime: false,
    isInspectableClue: true,
  };
}

export function extractTransition(
  objectId: WorldObjectId,
  era: TimelineEra,
  nextStateKey: string,
): ActionStateTransition {
  return {
    objectId,
    era,
    action: 'EXTRACT_TIME' satisfies ChronoActionType,
    nextStateKey,
  };
}

export function transferTransition(
  objectId: WorldObjectId,
  era: TimelineEra,
  nextStateKey: string,
): ActionStateTransition {
  return {
    objectId,
    era,
    action: 'TRANSFER_TIME' satisfies ChronoActionType,
    nextStateKey,
  };
}

export function objRule(
  id: string,
  description: string,
  targetEra: TimelineEra,
  targetObjectId: WorldObjectId,
  requiredStateKey: string,
  orderIndex?: number,
): PuzzleObjective & { requiredStateKey: string } {
  return {
    id,
    description,
    targetEra,
    targetObjectId,
    requiredStateKey,
    completed: false,
    ...(orderIndex !== undefined ? { orderIndex } : {}),
  };
}

export function depletedSpec(
  description: string,
  options: { treeGrowthState?: TreeGrowthState; isSolid?: boolean; isWalkable?: boolean } = {},
): EraStateSpec {
  return {
    stateKey: 'DEPLETED',
    description,
    isVisible: true,
    isSolid: options.isSolid ?? true,
    isWalkable: options.isWalkable ?? false,
    canExtractTime: false,
    canReceiveTime: false,
    ...(options.treeGrowthState ? { treeGrowthState: options.treeGrowthState } : {}),
  };
}

export function sourceSpec(
  stateKey: string,
  description: string,
  essence: TimeEssenceType,
  options: { treeGrowthState?: TreeGrowthState; isSolid?: boolean; isWalkable?: boolean } = {},
): EraStateSpec {
  return {
    stateKey,
    description,
    isVisible: true,
    isSolid: options.isSolid ?? true,
    isWalkable: options.isWalkable ?? false,
    canExtractTime: true,
    canReceiveTime: false,
    extractableEssence: essence,
    acceptedEssence: null,
    ...(options.treeGrowthState ? { treeGrowthState: options.treeGrowthState } : {}),
  };
}

export function targetSpec(
  stateKey: string,
  description: string,
  essence: TimeEssenceType,
  options: {
    treeGrowthState?: TreeGrowthState;
    isSolid?: boolean;
    isWalkable?: boolean;
  } = {},
): EraStateSpec {
  return {
    stateKey,
    description,
    isVisible: true,
    isSolid: options.isSolid ?? false,
    isWalkable: options.isWalkable ?? false,
    canExtractTime: false,
    canReceiveTime: true,
    extractableEssence: null,
    acceptedEssence: essence,
    ...(options.treeGrowthState ? { treeGrowthState: options.treeGrowthState } : {}),
  };
}

export function inertSpec(
  stateKey: string,
  description: string,
  options: {
    isVisible?: boolean;
    isSolid?: boolean;
    isWalkable?: boolean;
    treeGrowthState?: TreeGrowthState;
    bridgeState?: BridgeState;
  } = {},
): EraStateSpec {
  return {
    stateKey,
    description,
    isVisible: options.isVisible ?? true,
    isSolid: options.isSolid ?? true,
    isWalkable: options.isWalkable ?? false,
    canExtractTime: false,
    canReceiveTime: false,
    ...(options.treeGrowthState ? { treeGrowthState: options.treeGrowthState } : {}),
    ...(options.bridgeState ? { bridgeState: options.bridgeState } : {}),
  };
}

export function worldReward(
  unlocksNextLevelId: string | null,
  storyNote: string,
  options: {
    unlocksWorldId?: WorldId | null;
    chronoFragmentId?: ChronoFragmentId | null;
  } = {},
): LevelReward {
  return {
    unlocksNextLevelId,
    unlocksWorldId: options.unlocksWorldId ?? null,
    chronoFragmentId: options.chronoFragmentId ?? null,
    storyNote,
  };
}

export const STARTER_ERA = TIMELINE_ERAS;
