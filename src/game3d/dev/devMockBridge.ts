/**
 * DEV ONLY: In-memory mock bridge for standalone 3D development and preview.
 * Replaced by the real GameBridge (src/bridge/gameBridge.ts) + Member C's pure logic (src/logic/).
 * NOT a game-rules implementation.
 */

import type {
  BridgeCommand,
  BridgeCommandResponse,
  BridgeError,
  BridgeErrorListener,
  GameEventListener,
  GameStateListener,
} from '../../bridge';
import type {
  CharacterId,
  ChronoActionRequest,
  ChronoActionResult,
  GameEvent,
  GameEventMetadata,
  GameSessionState,
  SingleWorldProgress,
  TimelineEra,
  TimelineTransition,
  WorldId,
  WorldObject,
  WorldObjectId,
  WorldProgressState,
} from '../../shared';
import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_FRAGMENT_IDS,
  CHRONO_MAX_HELD_CHARGES,
  DEFAULT_CHARACTER_ID,
  DEFAULT_TIMELINE_ERA,
  MVP_LEVEL_ID,
  TIMELINE_ERA_ORDER,
  TIMELINE_SWITCH_COST,
  TIMELINE_YEARS,
  WORLD_IDS,
} from '../../shared';
import type { Game3DBridge } from '../bridge';
import {
  LEVEL1_PROPOSED_INTERACTION_RADIUS,
  LEVEL1_PROPOSED_LAYOUT,
  LEVEL1_PROPOSED_OBJECT_POSITIONS,
} from '../config/level1Layout';

export type DevMockExtensionHandler = (
  command: BridgeCommand,
  currentState: GameSessionState,
  emit: (event: GameEvent) => void,
  setState: (nextState: GameSessionState) => void,
) => BridgeCommandResponse | null;

export interface DevMockBridgeOptions {
  initialEra?: TimelineEra;
  onUnsupportedCommand?: DevMockExtensionHandler;
}

export interface DevMockBridge extends Game3DBridge {
  startLevel(levelId?: string, characterId?: CharacterId): BridgeCommandResponse;
  restartLevel(): BridgeCommandResponse;
}

function createLevel1Objects(): Record<WorldObjectId, WorldObject> {
  return {
    'mature-tree': {
      id: 'mature-tree',
      name: 'Ancient Mature Tree',
      type: 'TREE',
      position: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['mature-tree'] },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'MATURE_TREE',
          description: 'A thriving ancient tree brimming with stored growth time.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: true,
          canReceiveTime: false,
          extractableEssence: 'GROWTH_TIME',
          acceptedEssence: null,
          treeGrowthState: 'MATURE_TREE',
        },
        PRESENT: {
          era: 'PRESENT',
          stateKey: 'MATURE_TREE',
          description: 'An aged woodland tree standing beside the West Bank.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          treeGrowthState: 'MATURE_TREE',
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'DEPLETED_TREE',
          description: 'A weathered hollow trunk from centuries long past.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          treeGrowthState: 'DEPLETED_TREE',
        },
      },
    },
    'seed-plot': {
      id: 'seed-plot',
      name: 'Riverbank Seed Plot',
      type: 'SEED',
      position: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['seed-plot'] },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'DORMANT_SEED',
          description: 'A dormant riverbank seed awaiting temporal growth energy.',
          isVisible: true,
          isSolid: false,
          isWalkable: true,
          canExtractTime: false,
          canReceiveTime: true,
          extractableEssence: null,
          acceptedEssence: 'GROWTH_TIME',
          treeGrowthState: 'DORMANT_SEED',
        },
        PRESENT: {
          era: 'PRESENT',
          stateKey: 'DORMANT_SEED',
          description: 'Barren soil where no tree took root.',
          isVisible: true,
          isSolid: false,
          isWalkable: true,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          treeGrowthState: 'DORMANT_SEED',
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'DORMANT_SEED',
          description: 'Withered riverbank earth overlooking the ruined chasm.',
          isVisible: true,
          isSolid: false,
          isWalkable: true,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          treeGrowthState: 'DORMANT_SEED',
        },
      },
    },
    'river-bridge': {
      id: 'river-bridge',
      name: 'Broken River Bridge',
      type: 'BRIDGE',
      position: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['river-bridge'] },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'BROKEN_WOODEN',
          description: 'A collapsed wooden bridge spanning the river chasm.',
          isVisible: true,
          isSolid: false,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          bridgeState: 'BROKEN_WOODEN',
        },
        PRESENT: {
          era: 'PRESENT',
          stateKey: 'PARTIALLY_DAMAGED',
          description: 'A partially damaged modern span that cannot support crossing.',
          isVisible: true,
          isSolid: false,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          bridgeState: 'PARTIALLY_DAMAGED',
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'RUINED_CROSSING',
          description: 'Shattered stone abutments over a deep overgrown river.',
          isVisible: true,
          isSolid: false,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          bridgeState: 'RUINED_CROSSING',
        },
      },
    },
    'chrono-anchor': {
      id: 'chrono-anchor',
      name: 'East Bank Chrono Anchor',
      type: 'CHRONO_ANCHOR',
      position: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['chrono-anchor'] },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'DORMANT',
          description: 'An unpowered temporal anchor on the East Bank.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          anchorState: 'DORMANT',
        },
        PRESENT: {
          era: 'PRESENT',
          stateKey: 'DORMANT',
          description: 'A weathered temporal anchor awaiting alignment in 2126.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          anchorState: 'DORMANT',
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'ACTIVE',
          description: 'A resonating Chrono Anchor ready for activation in 2126.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          anchorState: 'ACTIVE',
        },
      },
    },
  };
}

function createInitialWorldProgress(): WorldProgressState {
  const worlds = WORLD_IDS.reduce(
    (acc, worldId, index) => {
      const worldNumber = (index + 1) as 1 | 2 | 3 | 4 | 5;
      acc[worldId] = {
        worldId,
        worldNumber,
        status: index === 0 ? 'UNLOCKED' : 'LOCKED',
        unlockedLevelIds: index === 0 ? [MVP_LEVEL_ID] : [],
        completedLevelIds: [],
        completedLevelCount: 0,
        totalLevels: 5,
        completionPercentage: 0,
        starsEarned: 0,
        maxStars: 15,
        chronoFragmentCollected: false,
        chronoFragmentId: CHRONO_FRAGMENT_IDS[index]!,
      };
      return acc;
    },
    {} as Record<WorldId, SingleWorldProgress>,
  );

  return {
    currentWorldId: 'world-1',
    currentLevelId: MVP_LEVEL_ID,
    unlockedWorldIds: ['world-1'],
    completedWorldIds: [],
    collectedFragments: [],
    worlds,
    levels: {
      [MVP_LEVEL_ID]: {
        levelId: MVP_LEVEL_ID,
        levelNumber: 1,
        worldId: 'world-1',
        status: 'UNLOCKED',
        stars: 0,
        bestRemainingEnergy: null,
        actionsTaken: null,
        bestCompletionMs: null,
        objectivesCompleted: 0,
        totalObjectives: 3,
        collectiblesFound: [],
        completedAtMs: null,
      },
    },
    totalCompletedLevels: 0,
    overallCompletionPercentage: 0,
  };
}

function createInitialSessionState(
  levelId: string = MVP_LEVEL_ID,
  characterId: CharacterId = DEFAULT_CHARACTER_ID,
  initialEra: TimelineEra = DEFAULT_TIMELINE_ERA,
): GameSessionState {
  const now = Date.now();
  return {
    screen: 'PLAYING',
    timeline: {
      activeEra: initialEra,
      activeYear: TIMELINE_YEARS[initialEra],
      unlockedEras: [...TIMELINE_ERA_ORDER],
      switchCount: 0,
      lastTransition: null,
    },
    chronoCore: {
      currentEnergy: CHRONO_CORE_MAX_ENERGY,
      maxEnergy: CHRONO_CORE_MAX_ENERGY,
      heldCharge: null,
      maxHeldCharges: CHRONO_MAX_HELD_CHARGES,
    },
    player: {
      characterId,
      position: { ...LEVEL1_PROPOSED_LAYOUT.playerSpawn },
      rotationY: 0,
      isMoving: false,
      nearbyObjectId: null,
      inspectedObjectId: null,
    },
    level: {
      levelId,
      levelNumber: 1,
      worldId: 'world-1',
      title: 'The Broken Bridge',
      layout: {
        ...LEVEL1_PROPOSED_LAYOUT,
        playerSpawn: { ...LEVEL1_PROPOSED_LAYOUT.playerSpawn },
        safeWestBankAnchor: { ...LEVEL1_PROPOSED_LAYOUT.safeWestBankAnchor },
        safeEastBankAnchor: { ...LEVEL1_PROPOSED_LAYOUT.safeEastBankAnchor },
        landmarks: LEVEL1_PROPOSED_LAYOUT.landmarks.map((l) => ({
          ...l,
          position: { ...l.position },
        })),
      },
      objects: createLevel1Objects(),
      energyWells: [],
      puzzle: {
        puzzleId: `puzzle-${levelId}`,
        levelId,
        status: 'IN_PROGRESS',
        objectives: [
          {
            id: 'extract-mature-tree',
            description: 'Extract Growth Time from the Mature Tree in 1920.',
            targetEra: 'PAST',
            targetObjectId: 'mature-tree',
            completed: false,
            orderIndex: 1,
          },
          {
            id: 'infuse-seed-plot',
            description: 'Transfer Growth Time to the Seed Plot in 1920.',
            targetEra: 'PAST',
            targetObjectId: 'seed-plot',
            completed: false,
            orderIndex: 2,
          },
          {
            id: 'activate-chrono-anchor',
            description: 'Cross the bridge and activate the Chrono Anchor in 2126.',
            targetEra: 'FUTURE',
            targetObjectId: 'chrono-anchor',
            completed: false,
            orderIndex: 3,
          },
        ],
        futureRouteReady: false,
        solvedAtMs: null,
      },
    },
    progress: {
      completedLevelIds: [],
      startedAtMs: now,
      elapsedMs: 0,
      totalActionsTaken: 0,
    },
    worldProgress: createInitialWorldProgress(),
    tutorial: null,
    selectedEnding: null,
    eventHistory: [],
    completionInfo: null,
  };
}

/**
 * Creates a standalone DEV-ONLY mock implementation of Game3DBridge for Level 1.
 */
export function createDevMockBridge(options: DevMockBridgeOptions = {}): DevMockBridge {
  const initialEra = options.initialEra ?? DEFAULT_TIMELINE_ERA;
  let state: GameSessionState = createInitialSessionState(
    MVP_LEVEL_ID,
    DEFAULT_CHARACTER_ID,
    initialEra,
  );
  let sequence = 0;

  const stateListeners = new Set<GameStateListener>();
  const eventListeners = new Set<GameEventListener>();
  const errorListeners = new Set<BridgeErrorListener>();

  const nextMetadata = (): GameEventMetadata => {
    sequence += 1;
    return {
      id: `dev-evt-${sequence}`,
      sequence,
      timestampMs: Date.now(),
    };
  };

  const notifyState = (nextState: GameSessionState): void => {
    state = nextState;
    for (const listener of stateListeners) {
      listener(state);
    }
  };

  const emitEvent = (event: GameEvent, nextState: GameSessionState): void => {
    state = {
      ...nextState,
      eventHistory: [...nextState.eventHistory, event],
    };
    for (const listener of stateListeners) {
      listener(state);
    }
    for (const listener of eventListeners) {
      listener(event, state);
    }
  };

  const rejectCommand = (
    commandType: BridgeCommand['type'],
    message: string,
  ): BridgeCommandResponse => {
    const error: BridgeError = {
      code: 'ACTION_REJECTED',
      message,
      commandType,
    };
    for (const listener of errorListeners) {
      listener(error);
    }
    return {
      ok: false,
      commandType,
      error,
      state,
    };
  };

  const okResponse = <TData = unknown>(
    commandType: BridgeCommand['type'],
    emittedEvents: readonly GameEvent[] = [],
    data?: TData,
  ): BridgeCommandResponse<TData> => ({
    ok: true,
    commandType,
    state,
    emittedEvents,
    data,
  });

  const handleExtension = (command: BridgeCommand): BridgeCommandResponse | null => {
    if (!options.onUnsupportedCommand) {
      return null;
    }
    return options.onUnsupportedCommand(
      command,
      state,
      (event) => {
        emitEvent(event, state);
      },
      (nextState) => notifyState(nextState),
    );
  };

  const dispatchCommand = (command: BridgeCommand): BridgeCommandResponse => {
    switch (command.type) {
      case 'START_LEVEL': {
        const nextState = createInitialSessionState(
          command.levelId,
          command.characterId ?? DEFAULT_CHARACTER_ID,
          initialEra,
        );
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'RESTART_LEVEL': {
        const nextState = createInitialSessionState(
          state.level.levelId,
          state.player.characterId,
          initialEra,
        );
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'SWITCH_TIMELINE': {
        if (command.targetEra === state.timeline.activeEra) {
          return okResponse(command.type);
        }
        const fromEra = state.timeline.activeEra;
        const toEra = command.targetEra;
        const transition: TimelineTransition = {
          fromEra,
          toEra,
          fromYear: TIMELINE_YEARS[fromEra],
          toYear: TIMELINE_YEARS[toEra],
          energyCost: TIMELINE_SWITCH_COST,
          timestampMs: Date.now(),
        };
        const event: GameEvent = {
          type: 'TIMELINE_CHANGED',
          metadata: nextMetadata(),
          transition,
        };
        const nextState: GameSessionState = {
          ...state,
          timeline: {
            ...state.timeline,
            activeEra: toEra,
            activeYear: TIMELINE_YEARS[toEra],
            switchCount: state.timeline.switchCount + 1,
            lastTransition: transition,
          },
        };
        emitEvent(event, nextState);
        return okResponse(command.type, [event]);
      }
      case 'UPDATE_PLAYER_POSITION': {
        const nextState: GameSessionState = {
          ...state,
          player: {
            ...state.player,
            position: {
              x: command.position.x,
              y: command.position.y,
              z: command.position.z,
            },
            rotationY: command.rotationY,
            isMoving: command.isMoving,
          },
        };
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'FOCUS_OBJECT': {
        if (state.player.nearbyObjectId === command.targetObjectId) {
          return okResponse(command.type);
        }
        const nextState: GameSessionState = {
          ...state,
          player: {
            ...state.player,
            nearbyObjectId: command.targetObjectId,
          },
        };
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'INSPECT_OBJECT': {
        const nextState: GameSessionState = {
          ...state,
          player: {
            ...state.player,
            inspectedObjectId: command.targetObjectId,
          },
        };
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'SET_PAUSED': {
        const nextState: GameSessionState = {
          ...state,
          screen: command.paused ? 'PAUSED' : 'PLAYING',
        };
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'EXTRACT_TIME':
      case 'TRANSFER_TIME':
      case 'ACTIVATE_ANCHOR':
      case 'COLLECT_ENERGY_WELL':
      case 'ADVANCE_TUTORIAL':
      case 'SKIP_TUTORIAL':
      case 'REPLAY_TUTORIAL':
      case 'SELECT_ENDING':
      case 'LOAD_SAVE_DATA': {
        const extended = handleExtension(command);
        if (extended) {
          return extended;
        }
        return rejectCommand(
          command.type,
          `DEV MOCK: ${command.type} is not enabled yet (awaiting next task / Member C logic).`,
        );
      }
    }
  };

  const bridge: DevMockBridge = {
    isReady() {
      return true;
    },
    getState() {
      return state;
    },
    startLevel(levelId = MVP_LEVEL_ID, characterId) {
      return dispatchCommand({ type: 'START_LEVEL', levelId, characterId });
    },
    restartLevel() {
      return dispatchCommand({ type: 'RESTART_LEVEL' });
    },
    requestTimelineChange(targetEra) {
      return dispatchCommand({ type: 'SWITCH_TIMELINE', targetEra });
    },
    requestChronoAction(request: ChronoActionRequest) {
      return dispatchCommand({
        type: request.action,
        targetObjectId: request.targetObjectId,
        era: request.era,
      }) as BridgeCommandResponse<ChronoActionResult>;
    },
    activateAnchor(targetObjectId) {
      return dispatchCommand({ type: 'ACTIVATE_ANCHOR', targetObjectId });
    },
    collectEnergyWell(energyWellId) {
      return dispatchCommand({ type: 'COLLECT_ENERGY_WELL', energyWellId });
    },
    advanceTutorial() {
      return dispatchCommand({ type: 'ADVANCE_TUTORIAL' });
    },
    dispatchCommand,
    subscribeToState(listener) {
      stateListeners.add(listener);
      return () => {
        stateListeners.delete(listener);
      };
    },
    subscribeToEvents(listener) {
      eventListeners.add(listener);
      return () => {
        eventListeners.delete(listener);
      };
    },
    subscribeToErrors(listener) {
      errorListeners.add(listener);
      return () => {
        errorListeners.delete(listener);
      };
    },
  };

  return bridge;
}
