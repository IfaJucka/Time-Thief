/**
 * Pure TypeScript TimeThiefEngine implementing GameEnginePort for Level 1 (Broken Bridge).
 * Composes ChronoCoreSystem, TimelineManager, ObjectStateEngine, PuzzleValidator,
 * TutorialProgressionManager, EventHistory, and ImpactReportGenerator through one shared LogicContext.
 */

import {
  CHRONO_FRAGMENT_IDS,
  DEFAULT_CHARACTER_ID,
  LEVELS_PER_WORLD,
  MVP_LEVEL_ID,
  SAVE_SCHEMA_VERSION,
  WORLD_IDS,
} from '../../shared';
import type {
  CharacterId,
  ChronoActionRequest,
  ChronoActionResult,
  EndingId,
  GameEnginePort,
  GameEvent,
  GameSessionState,
  LevelCompletionInfo,
  LogicStepResult,
  PuzzleCompletedEvent,
  SaveProgressData,
  SingleWorldProgress,
  TimelineEra,
  TutorialState,
  TutorialStatus,
  WorldId,
  WorldNumber,
  WorldObjectId,
  WorldPosition,
  WorldProgressState,
} from '../../shared';
import { ChronoCoreSystem, createInitialChronoCoreState } from '../chrono/chronoCoreSystem';
import { createLogicContext, type LogicContext } from '../common/context';
import { createRejectionData, type LogicRejectionCode } from '../common/errors';
import type { LogicEngineOptions } from '../common/options';
import { BROKEN_BRIDGE_BUNDLE, BROKEN_BRIDGE_LEVEL } from '../data/brokenBridgeLevel';
import { EventHistory } from '../history/eventHistory';
import {
  ObjectStateEngine,
  createInitialObjectsFromLevel,
} from '../puzzle/objectStateEngine';
import { PuzzleValidator } from '../puzzle/puzzleValidator';
import { ImpactReportGenerator } from '../reports/impactReportGenerator';
import {
  TimelineManager,
  createInitialTimelineState,
  resolveSafePositionForEra,
} from '../timeline/timelineManager';
import { TutorialProgressionManager } from '../tutorial/tutorialProgressionManager';

function cloneSessionState(state: GameSessionState): GameSessionState {
  return JSON.parse(JSON.stringify(state)) as GameSessionState;
}

function createInitialWorldProgressState(): WorldProgressState {
  const worlds = {} as Record<WorldId, SingleWorldProgress>;

  for (let idx = 0; idx < WORLD_IDS.length; idx += 1) {
    const worldId = WORLD_IDS[idx];
    const fragmentId = CHRONO_FRAGMENT_IDS[idx];
    if (!worldId || !fragmentId) {
      continue;
    }

    const worldNumber = (idx + 1) as WorldNumber;
    const isFirstWorld = worldNumber === 1;

    worlds[worldId] = {
      worldId,
      worldNumber,
      status: isFirstWorld ? 'UNLOCKED' : 'LOCKED',
      unlockedLevelIds: isFirstWorld ? [MVP_LEVEL_ID] : [],
      completedLevelIds: [],
      completedLevelCount: 0,
      totalLevels: 5,
      completionPercentage: 0,
      starsEarned: 0,
      maxStars: LEVELS_PER_WORLD * 3,
      chronoFragmentCollected: false,
      chronoFragmentId: fragmentId,
    };
  }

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
        levelNumber: BROKEN_BRIDGE_LEVEL.levelNumber,
        worldId: BROKEN_BRIDGE_LEVEL.worldId,
        status: 'UNLOCKED',
        stars: 0,
        bestRemainingEnergy: null,
        actionsTaken: null,
        bestCompletionMs: null,
        objectivesCompleted: 0,
        totalObjectives: BROKEN_BRIDGE_LEVEL.objectives.length,
        collectiblesFound: [],
        completedAtMs: null,
      },
    },
    totalCompletedLevels: 0,
    overallCompletionPercentage: 0,
  };
}

/**
 * Pure domain game engine for Level 1 implementing GameEnginePort.
 */
export class TimeThiefEngine implements GameEnginePort {
  private readonly context: LogicContext;
  private readonly chronoCore: ChronoCoreSystem;
  private readonly timelineManager: TimelineManager;
  private readonly objectStateEngine: ObjectStateEngine;
  private readonly puzzleValidator: PuzzleValidator;
  private readonly tutorialManager: TutorialProgressionManager;
  private readonly eventHistory: EventHistory;
  private readonly impactReportGenerator: ImpactReportGenerator;
  private readonly enableTutorial: boolean;
  private tutorialCompleted: boolean;
  private tutorialStatus: TutorialStatus;
  private state: GameSessionState;
  private activeCharacterId: CharacterId = DEFAULT_CHARACTER_ID;

  constructor(options: LogicEngineOptions = {}) {
    this.context = createLogicContext(options);
    this.enableTutorial = options.enableTutorial ?? true;
    this.tutorialCompleted = options.tutorialCompleted ?? false;
    this.tutorialStatus = this.tutorialCompleted ? 'COMPLETED' : 'NOT_STARTED';

    this.chronoCore = new ChronoCoreSystem(this.context, this.context.metadata);
    this.timelineManager = new TimelineManager(
      this.context,
      this.context.metadata,
    );
    this.objectStateEngine = new ObjectStateEngine(
      this.context,
      this.context.metadata,
    );
    this.puzzleValidator = new PuzzleValidator(
      this.context,
      this.context.metadata,
      this.objectStateEngine,
    );
    this.tutorialManager = new TutorialProgressionManager(
      this.context,
      this.context.metadata,
    );
    this.eventHistory = new EventHistory(this.context);
    this.impactReportGenerator = new ImpactReportGenerator();

    const initialSetup = this.initializeLevelSession(
      DEFAULT_CHARACTER_ID,
      createInitialWorldProgressState(),
      [],
      { forceStartTutorial: false, replayEnabled: false },
    );
    this.state = initialSetup.state;
  }

  getState(): GameSessionState {
    return cloneSessionState(this.state);
  }

  startLevel(
    levelId: string,
    characterId: CharacterId = this.activeCharacterId,
  ): LogicStepResult {
    if (levelId !== BROKEN_BRIDGE_LEVEL.id) {
      return this.reject('LEVEL_NOT_FOUND');
    }

    this.activeCharacterId = characterId;
    this.eventHistory.clear();
    const setup = this.initializeLevelSession(
      characterId,
      this.state.worldProgress,
      this.state.progress.completedLevelIds,
      { forceStartTutorial: false, replayEnabled: false },
    );
    this.state = setup.state;

    return {
      state: this.getState(),
      events: setup.events,
    };
  }

  restartLevel(): LogicStepResult {
    this.eventHistory.startNewAttempt();
    const setup = this.initializeLevelSession(
      this.activeCharacterId,
      this.state.worldProgress,
      this.state.progress.completedLevelIds,
      { forceStartTutorial: false, replayEnabled: false },
    );
    this.state = setup.state;

    return {
      state: this.getState(),
      events: setup.events,
    };
  }

  switchTimeline(targetEra: TimelineEra): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    const tutValidation = this.tutorialManager.validateTimelineSwitch(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
      targetEra,
    );
    if (!tutValidation.allowed && tutValidation.rejectedReason) {
      this.state = {
        ...this.state,
        tutorial: tutValidation.tutorial,
      };
      return {
        state: this.getState(),
        events: [],
        rejectedReason: tutValidation.rejectedReason,
        data: tutValidation.data,
      };
    }

    const result = this.timelineManager.switchTimeline(
      this.state.timeline,
      targetEra,
      this.state.player.position,
      this.state.level.layout,
      this.state.level.objects,
    );

    if (result.rejectedReason) {
      return this.reject(result.rejectedReason);
    }

    const tutAdvance = this.tutorialManager.advanceFromEvents(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
      result.events,
    );

    const combinedEvents: readonly GameEvent[] = [
      ...result.events,
      ...tutAdvance.events,
    ];
    this.eventHistory.appendAll(combinedEvents);

    const evaluated = this.puzzleValidator.evaluatePuzzleState(
      this.state.level.puzzle,
      this.state.level.objects,
      BROKEN_BRIDGE_BUNDLE,
    );

    const latestTime =
      combinedEvents[combinedEvents.length - 1]?.metadata.timestampMs ??
      this.state.progress.startedAtMs;

    this.state = {
      ...this.state,
      timeline: result.timeline,
      player: {
        ...this.state.player,
        position: result.playerPosition,
      },
      level: {
        ...this.state.level,
        puzzle: evaluated.puzzle,
      },
      tutorial: tutAdvance.tutorial,
      progress: {
        ...this.state.progress,
        elapsedMs: Math.max(
          this.state.progress.elapsedMs,
          latestTime - this.state.progress.startedAtMs,
        ),
      },
      eventHistory: this.eventHistory.getEvents(),
    };

    return {
      state: this.getState(),
      events: combinedEvents,
    };
  }

  executeChronoAction(
    request: ChronoActionRequest,
  ): LogicStepResult<ChronoActionResult> {
    if (this.isPaused()) {
      return {
        state: this.getState(),
        events: [],
        rejectedReason: 'GAME_PAUSED',
        data: createRejectionData('GAME_PAUSED') as unknown as ChronoActionResult,
      };
    }

    const tutValidation = this.tutorialManager.validateChronoAction(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
      request,
    );
    if (!tutValidation.allowed && tutValidation.rejectedReason) {
      this.state = {
        ...this.state,
        tutorial: tutValidation.tutorial,
      };
      return {
        state: this.getState(),
        events: [],
        rejectedReason: tutValidation.rejectedReason,
        data: tutValidation.data as unknown as ChronoActionResult,
      };
    }

    const chronoOutput = this.chronoCore.executeChronoAction(
      this.state.chronoCore,
      this.state.timeline.activeEra,
      this.state.level.objects,
      request,
    );

    if (chronoOutput.rejectedReason) {
      return {
        state: this.getState(),
        events: [],
        data: chronoOutput.result,
        rejectedReason: chronoOutput.rejectedReason,
      };
    }

    const objectOutput = this.objectStateEngine.applyChronoAction(
      this.state.level.objects,
      BROKEN_BRIDGE_BUNDLE,
      request.action,
      request.era,
      request.targetObjectId,
    );

    const tutAdvance = this.tutorialManager.advanceFromEvents(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
      chronoOutput.events,
    );

    const combinedEvents: readonly GameEvent[] = [
      ...chronoOutput.events,
      ...objectOutput.events,
      ...tutAdvance.events,
    ];
    this.eventHistory.appendAll(combinedEvents);

    const evaluated = this.puzzleValidator.evaluatePuzzleState(
      this.state.level.puzzle,
      objectOutput.objects,
      BROKEN_BRIDGE_BUNDLE,
    );

    const latestTime =
      combinedEvents[combinedEvents.length - 1]?.metadata.timestampMs ??
      this.state.progress.startedAtMs;

    this.state = {
      ...this.state,
      chronoCore: chronoOutput.chronoCore,
      level: {
        ...this.state.level,
        objects: objectOutput.objects,
        puzzle: evaluated.puzzle,
      },
      tutorial: tutAdvance.tutorial,
      progress: {
        ...this.state.progress,
        elapsedMs: Math.max(
          this.state.progress.elapsedMs,
          latestTime - this.state.progress.startedAtMs,
        ),
        totalActionsTaken: this.state.progress.totalActionsTaken + 1,
      },
      eventHistory: this.eventHistory.getEvents(),
    };

    return {
      state: this.getState(),
      events: combinedEvents,
      data: chronoOutput.result,
    };
  }

  inspectObject(targetObjectId: WorldObjectId | null): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    if (targetObjectId !== null && !this.state.level.objects[targetObjectId]) {
      return this.reject('OBJECT_NOT_FOUND');
    }

    this.state = {
      ...this.state,
      player: {
        ...this.state.player,
        inspectedObjectId: targetObjectId,
      },
    };

    return {
      state: this.getState(),
      events: [],
    };
  }

  focusObject(targetObjectId: WorldObjectId | null): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    if (targetObjectId !== null && !this.state.level.objects[targetObjectId]) {
      return this.reject('OBJECT_NOT_FOUND');
    }

    this.state = {
      ...this.state,
      player: {
        ...this.state.player,
        nearbyObjectId: targetObjectId,
      },
    };

    return {
      state: this.getState(),
      events: [],
    };
  }

  activateAnchor(targetObjectId: WorldObjectId): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    const tutValidation = this.tutorialManager.validateAnchorActivation(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
      targetObjectId,
    );
    if (!tutValidation.allowed && tutValidation.rejectedReason) {
      this.state = {
        ...this.state,
        tutorial: tutValidation.tutorial,
      };
      return {
        state: this.getState(),
        events: [],
        rejectedReason: tutValidation.rejectedReason,
        data: tutValidation.data,
      };
    }

    const energyUsed = this.eventHistory
      .getEventsByType('CHRONO_ACTION')
      .reduce((sum, ev) => sum + ev.energySpent, 0);

    const activation = this.puzzleValidator.activateAnchor(
      this.state.level.puzzle,
      this.state.level.objects,
      BROKEN_BRIDGE_BUNDLE,
      this.state.timeline.activeEra,
      targetObjectId,
      this.state.player.position,
      {
        energyUsed,
        energyRemaining: this.state.chronoCore.currentEnergy,
        timelineSwitches: this.state.timeline.switchCount,
        totalActions: this.state.progress.totalActionsTaken,
        elapsedMs: this.state.progress.elapsedMs,
      },
    );

    if (activation.rejectedReason) {
      return this.reject(activation.rejectedReason);
    }

    const initialObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);
    const completedEvent = activation.events.find(
      (ev): ev is PuzzleCompletedEvent => ev.type === 'PUZZLE_COMPLETED',
    );
    const nonCompletionEvents = activation.events.filter(
      (ev) => ev.type !== 'PUZZLE_COMPLETED',
    );

    const previewHistory = [
      ...this.eventHistory.getEvents(),
      ...activation.events,
    ];
    const generatedReport = this.impactReportGenerator.generateReport({
      level: BROKEN_BRIDGE_LEVEL,
      initialObjects,
      finalObjects: activation.objects,
      history: previewHistory,
      energyRemaining: this.state.chronoCore.currentEnergy,
      startedAtMs: this.state.progress.startedAtMs,
      completedAtMs: completedEvent?.metadata.timestampMs,
    });

    const completionInfo: LevelCompletionInfo = generatedReport.completionInfo;
    const domainEvents: readonly GameEvent[] = completedEvent
      ? [
          ...nonCompletionEvents,
          {
            ...completedEvent,
            completion: completionInfo,
          },
        ]
      : [...activation.events];

    const tutAdvance = this.tutorialManager.advanceFromEvents(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
      domainEvents,
    );

    const finalEvents: readonly GameEvent[] = [
      ...domainEvents,
      ...tutAdvance.events,
    ];

    this.eventHistory.appendAll(finalEvents);

    const completedLevelIds = this.state.progress.completedLevelIds.includes(
      BROKEN_BRIDGE_LEVEL.id,
    )
      ? [...this.state.progress.completedLevelIds]
      : [...this.state.progress.completedLevelIds, BROKEN_BRIDGE_LEVEL.id];

    const updatedWorldProgress = this.recordLevel1Completion(
      this.state.worldProgress,
      completionInfo,
      activation.puzzle.objectives.filter((o) => o.completed).length,
      activation.puzzle.objectives.length,
    );

    this.state = {
      ...this.state,
      screen: 'COMPLETED',
      level: {
        ...this.state.level,
        objects: activation.objects,
        puzzle: activation.puzzle,
      },
      tutorial: tutAdvance.tutorial,
      progress: {
        ...this.state.progress,
        completedLevelIds,
        elapsedMs: completionInfo.elapsedMs,
      },
      worldProgress: updatedWorldProgress,
      eventHistory: this.eventHistory.getEvents(),
      completionInfo,
    };

    return {
      state: this.getState(),
      events: finalEvents,
      data: completionInfo,
    };
  }

  collectEnergyWell(energyWellId: string): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    const tutValidation = this.tutorialManager.validateEnergyWellCollection(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
    );
    if (!tutValidation.allowed && tutValidation.rejectedReason) {
      this.state = {
        ...this.state,
        tutorial: tutValidation.tutorial,
      };
      return {
        state: this.getState(),
        events: [],
        rejectedReason: tutValidation.rejectedReason,
        data: tutValidation.data,
      };
    }

    const completedObjectiveIds = this.state.level.puzzle.objectives
      .filter((o) => o.completed)
      .map((o) => o.id);

    const wellOutput = this.chronoCore.collectEnergyWell(
      this.state.chronoCore,
      this.state.level.energyWells,
      energyWellId,
      this.state.timeline.activeEra,
      this.state.player.position,
      completedObjectiveIds,
    );

    if (wellOutput.rejectedReason) {
      return this.reject(wellOutput.rejectedReason);
    }

    this.eventHistory.appendAll(wellOutput.events);

    this.state = {
      ...this.state,
      chronoCore: wellOutput.chronoCore,
      level: {
        ...this.state.level,
        energyWells: wellOutput.energyWells,
      },
      eventHistory: this.eventHistory.getEvents(),
    };

    return {
      state: this.getState(),
      events: wellOutput.events,
    };
  }

  advanceTutorialStep(): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    const tutOut = this.tutorialManager.advanceManualStep(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
      this.state.player.position,
      this.state.level.layout.safeEastBankAnchor,
    );

    if (tutOut.rejectedReason) {
      if (tutOut.tutorial !== this.state.tutorial) {
        this.state = {
          ...this.state,
          tutorial: tutOut.tutorial,
        };
      }
      return {
        state: this.getState(),
        events: [],
        rejectedReason: tutOut.rejectedReason,
        data: tutOut.data,
      };
    }

    this.eventHistory.appendAll(tutOut.events);

    if (tutOut.completedNow) {
      this.tutorialCompleted = true;
      this.tutorialStatus = 'COMPLETED';
    }

    this.state = {
      ...this.state,
      tutorial: tutOut.tutorial,
      eventHistory: this.eventHistory.getEvents(),
    };

    return {
      state: this.getState(),
      events: tutOut.events,
    };
  }

  skipTutorial(): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    const tutOut = this.tutorialManager.skipTutorial(
      this.state.tutorial,
      BROKEN_BRIDGE_LEVEL.tutorial,
    );

    if (tutOut.rejectedReason) {
      return {
        state: this.getState(),
        events: [],
        rejectedReason: tutOut.rejectedReason,
        data: tutOut.data,
      };
    }

    this.eventHistory.appendAll(tutOut.events);
    if (!this.tutorialCompleted) {
      this.tutorialStatus = 'SKIPPED';
    }

    this.state = {
      ...this.state,
      tutorial: tutOut.tutorial,
      eventHistory: this.eventHistory.getEvents(),
    };

    return {
      state: this.getState(),
      events: tutOut.events,
    };
  }

  replayTutorial(): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    if (!this.enableTutorial || !BROKEN_BRIDGE_LEVEL.tutorial?.enabled) {
      return this.reject('TUTORIAL_NOT_ACTIVE');
    }

    // Coordinate clean Level 1 reset via startNewAttempt + full level re-initialization
    this.eventHistory.startNewAttempt();
    const setup = this.initializeLevelSession(
      this.activeCharacterId,
      this.state.worldProgress,
      this.state.progress.completedLevelIds,
      { forceStartTutorial: true, replayEnabled: true },
    );
    this.state = setup.state;

    return {
      state: this.getState(),
      events: setup.events,
    };
  }

  selectEnding(_endingId: EndingId): LogicStepResult {
    return this.reject('NOT_IMPLEMENTED');
  }

  // TEMPORARY until Module 6
  exportSaveData(): SaveProgressData {
    return {
      schemaVersion: SAVE_SCHEMA_VERSION,
      currentWorldId: this.state.worldProgress.currentWorldId,
      currentLevelId: this.state.level.levelId,
      progression: cloneSessionState(this.state).worldProgress,
      tutorialStatus: this.tutorialStatus,
      tutorialCompleted: this.tutorialCompleted,
      selectedEnding: null,
      settings: {
        soundVolume: 0.8,
        musicVolume: 0.6,
        muted: false,
        graphicsQuality: 'MEDIUM',
        cameraSensitivity: 1.0,
        showControlHints: true,
        tutorialReplayEnabled: this.tutorialCompleted,
        highContrastUI: false,
      },
      lastSavedAtMs: this.state.progress.startedAtMs,
    };
  }

  loadSaveData(_saveData: SaveProgressData): LogicStepResult {
    return this.reject('NOT_IMPLEMENTED');
  }

  /**
   * Updates player coordinates, rotation, and movement state.
   * If the reported position falls inside a non-walkable river span in the current era,
   * deterministically resolves/clamps it to the nearest safe bank anchor so player state
   * never becomes soft-locked in unbridged water.
   */
  updatePlayerState(
    position: WorldPosition,
    rotationY: number,
    isMoving: boolean,
  ): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    const safePosition = resolveSafePositionForEra(
      position,
      this.state.level.layout,
      this.state.level.objects,
      this.state.timeline.activeEra,
    );

    const nextTutorial = this.tutorialManager.clearFeedback(
      this.state.tutorial,
    );

    this.state = {
      ...this.state,
      player: {
        ...this.state.player,
        position: safePosition,
        rotationY,
        isMoving,
      },
      tutorial: nextTutorial,
    };

    return {
      state: this.getState(),
      events: [],
    };
  }

  setPaused(paused: boolean): LogicStepResult {
    if (this.state.screen === 'COMPLETED') {
      return {
        state: this.getState(),
        events: [],
      };
    }

    this.state = {
      ...this.state,
      screen: paused ? 'PAUSED' : 'PLAYING',
    };

    return {
      state: this.getState(),
      events: [],
    };
  }

  private isPaused(): boolean {
    return this.state.screen === 'PAUSED';
  }

  private reject(code: LogicRejectionCode): LogicStepResult {
    return {
      state: this.getState(),
      events: [],
      rejectedReason: code,
      data: createRejectionData(code),
    };
  }

  private initializeLevelSession(
    characterId: CharacterId,
    worldProgress: WorldProgressState,
    completedLevelIds: readonly string[],
    tutorialOptions: {
      forceStartTutorial: boolean;
      replayEnabled: boolean;
    },
  ): { state: GameSessionState; events: readonly GameEvent[] } {
    const startedAtMs = this.context.clock.now();
    const initialObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);
    const initialPuzzle =
      this.puzzleValidator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL);

    let tutorial: TutorialState | null = null;
    let tutorialEvents: readonly GameEvent[] = [];

    if (this.enableTutorial) {
      const tutStart = this.tutorialManager.startTutorial(BROKEN_BRIDGE_LEVEL, {
        tutorialCompleted: this.tutorialCompleted,
        replayEnabled: tutorialOptions.replayEnabled,
        forceStart: tutorialOptions.forceStartTutorial,
      });
      tutorial = tutStart.tutorial;
      tutorialEvents = tutStart.events;
    }

    if (tutorial && !this.tutorialCompleted) {
      this.tutorialStatus = 'IN_PROGRESS';
    }

    if (tutorialEvents.length > 0) {
      this.eventHistory.appendAll(tutorialEvents);
    }

    const sessionState: GameSessionState = {
      screen: 'PLAYING',
      timeline: createInitialTimelineState(
        BROKEN_BRIDGE_LEVEL.startingTimeline,
      ),
      chronoCore: createInitialChronoCoreState(
        BROKEN_BRIDGE_LEVEL.startingEnergy,
        BROKEN_BRIDGE_LEVEL.maxEnergy,
      ),
      player: {
        characterId,
        position: { ...BROKEN_BRIDGE_LEVEL.layout.playerSpawn },
        rotationY: 0,
        isMoving: false,
        nearbyObjectId: null,
        inspectedObjectId: null,
      },
      level: {
        levelId: BROKEN_BRIDGE_LEVEL.id,
        levelNumber: BROKEN_BRIDGE_LEVEL.levelNumber,
        worldId: BROKEN_BRIDGE_LEVEL.worldId,
        title: BROKEN_BRIDGE_LEVEL.name,
        layout: {
          ...BROKEN_BRIDGE_LEVEL.layout,
          playerSpawn: { ...BROKEN_BRIDGE_LEVEL.layout.playerSpawn },
          safeWestBankAnchor: {
            ...BROKEN_BRIDGE_LEVEL.layout.safeWestBankAnchor,
          },
          safeEastBankAnchor: {
            ...BROKEN_BRIDGE_LEVEL.layout.safeEastBankAnchor,
          },
          landmarks: BROKEN_BRIDGE_LEVEL.layout.landmarks.map((l) => ({
            ...l,
            position: { ...l.position },
          })),
        },
        objects: initialObjects,
        energyWells: BROKEN_BRIDGE_LEVEL.energyWells.map((w) => ({
          ...w,
          position: { ...w.position },
        })),
        puzzle: initialPuzzle,
      },
      progress: {
        completedLevelIds: [...completedLevelIds],
        startedAtMs,
        elapsedMs: 0,
        totalActionsTaken: 0,
      },
      worldProgress: JSON.parse(
        JSON.stringify(worldProgress),
      ) as WorldProgressState,
      tutorial,
      selectedEnding: null,
      eventHistory: this.eventHistory.getEvents(),
      completionInfo: null,
    };

    return {
      state: sessionState,
      events: tutorialEvents,
    };
  }

  private recordLevel1Completion(
    worldProgress: WorldProgressState,
    completionInfo: LevelCompletionInfo,
    objectivesCompleted: number,
    totalObjectives: number,
  ): WorldProgressState {
    const existingRecord = worldProgress.levels[MVP_LEVEL_ID];
    const stars = completionInfo.starsEarned ?? 1;
    const prevStars = existingRecord?.stars ?? 0;
    const bestStars = stars > prevStars ? stars : prevStars;

    const prevEnergy = existingRecord?.bestRemainingEnergy;
    const bestRemainingEnergy =
      prevEnergy === null || prevEnergy === undefined
        ? completionInfo.energyRemaining
        : Math.max(prevEnergy, completionInfo.energyRemaining);

    const prevMs = existingRecord?.bestCompletionMs;
    const bestCompletionMs =
      prevMs === null || prevMs === undefined
        ? completionInfo.elapsedMs
        : Math.min(prevMs, completionInfo.elapsedMs);

    const updatedWorld1 = worldProgress.worlds['world-1'];
    const completedIds = updatedWorld1.completedLevelIds.includes(MVP_LEVEL_ID)
      ? [...updatedWorld1.completedLevelIds]
      : [...updatedWorld1.completedLevelIds, MVP_LEVEL_ID];

    return {
      ...worldProgress,
      worlds: {
        ...worldProgress.worlds,
        'world-1': {
          ...updatedWorld1,
          completedLevelIds: completedIds,
          completedLevelCount: completedIds.length,
          completionPercentage: Math.round(
            (completedIds.length / updatedWorld1.totalLevels) * 100,
          ),
          starsEarned: bestStars,
        },
      },
      levels: {
        ...worldProgress.levels,
        [MVP_LEVEL_ID]: {
          levelId: MVP_LEVEL_ID,
          levelNumber: 1,
          worldId: 'world-1',
          status: 'COMPLETED',
          stars: bestStars,
          bestRemainingEnergy,
          actionsTaken: completionInfo.totalActions,
          bestCompletionMs,
          objectivesCompleted,
          totalObjectives,
          collectiblesFound: completionInfo.collectiblesFound
            ? [...completionInfo.collectiblesFound]
            : [],
          completedAtMs: completionInfo.completedAtMs,
        },
      },
      totalCompletedLevels: completedIds.length,
      overallCompletionPercentage: Math.round((completedIds.length / 25) * 100),
    };
  }
}

/** Factory creating an isolated pure-TS TimeThiefEngine implementing GameEnginePort. */
export function createTimeThiefEngine(
  options: LogicEngineOptions = {},
): GameEnginePort {
  return new TimeThiefEngine(options);
}
