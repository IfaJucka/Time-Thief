/**
 * Pure TypeScript TimeThiefEngine implementing GameEnginePort.
 * Composes ChronoCoreSystem, TimelineManager, ObjectStateEngine, PuzzleValidator,
 * TutorialProgressionManager, LevelManager, WorldProgressionManager, EventHistory,
 * and ImpactReportGenerator through one shared LogicContext.
 */

import {
  DEFAULT_CHARACTER_ID,
  ENDING_IDS,
  MVP_LEVEL_ID,
} from '../../shared';
import type {
  CharacterId,
  ChronoActionRequest,
  ChronoActionResult,
  EndingId,
  EndingSelectedEvent,
  GameEnginePort,
  GameEvent,
  GameSessionState,
  GameSettingsData,
  LevelCompletionInfo,
  LogicStepResult,
  PuzzleCompletedEvent,
  SaveProgressData,
  TimelineEra,
  TutorialState,
  TutorialStatus,
  WorldObjectId,
  WorldPosition,
  WorldProgressState,
} from '../../shared';
import {
  ChronoCoreSystem,
  createInitialChronoCoreState,
} from '../chrono/chronoCoreSystem';
import { createLogicContext, type LogicContext } from '../common/context';
import { createRejectionData, type LogicRejectionCode } from '../common/errors';
import type { LogicEngineOptions } from '../common/options';
import { BROKEN_BRIDGE_BUNDLE } from '../data/brokenBridgeLevel';
import {
  CAMPAIGN_LEVEL_BUNDLES,
  PEDESTAL_TO_ENDING,
} from '../data/campaignLevels';
import { EventHistory } from '../history/eventHistory';
import { LevelManager } from '../progression/levelManager';
import {
  DEFAULT_GAME_SETTINGS,
  WorldProgressionManager,
} from '../progression/worldProgressionManager';
import {
  ObjectStateEngine,
  createInitialObjectsFromLevel,
  type LevelDataBundle,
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

/**
 * Pure domain game engine implementing GameEnginePort.
 */
export class TimeThiefEngine implements GameEnginePort {
  private readonly context: LogicContext;
  private readonly chronoCore: ChronoCoreSystem;
  private readonly timelineManager: TimelineManager;
  private readonly objectStateEngine: ObjectStateEngine;
  private readonly puzzleValidator: PuzzleValidator;
  private readonly tutorialManager: TutorialProgressionManager;
  private readonly levelManager: LevelManager;
  private readonly worldProgressionManager: WorldProgressionManager;
  private readonly eventHistory: EventHistory;
  private readonly impactReportGenerator: ImpactReportGenerator;
  private readonly enableTutorial: boolean;
  private readonly enforceInteractionRange: boolean;
  private tutorialCompleted: boolean;
  private tutorialStatus: TutorialStatus;
  private settings: GameSettingsData;
  private activeBundle: LevelDataBundle;
  private state: GameSessionState;
  private activeCharacterId: CharacterId = DEFAULT_CHARACTER_ID;

  constructor(options: LogicEngineOptions = {}) {
    this.context = createLogicContext(options);
    this.enableTutorial = options.enableTutorial ?? true;
    this.enforceInteractionRange = options.enforceInteractionRange ?? true;
    this.tutorialCompleted = options.tutorialCompleted ?? false;
    this.tutorialStatus = this.tutorialCompleted ? 'COMPLETED' : 'NOT_STARTED';
    this.settings = {
      ...DEFAULT_GAME_SETTINGS,
      tutorialReplayEnabled: this.tutorialCompleted,
    };

    const bundles = options.levelBundles ?? CAMPAIGN_LEVEL_BUNDLES;
    this.levelManager = new LevelManager(bundles, options);
    this.worldProgressionManager = new WorldProgressionManager(
      {
        ...this.context,
        allowUnreleasedCampaign: options.allowUnreleasedCampaign,
      },
      this.context.metadata,
      options.worldDefinitions,
    );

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

    const initialProgression =
      this.worldProgressionManager.createInitialWorldProgress(bundles);
    const defaultBundle =
      this.levelManager.getBundle(initialProgression.currentLevelId) ??
      this.levelManager.getBundle(MVP_LEVEL_ID) ??
      bundles[0] ??
      BROKEN_BRIDGE_BUNDLE;
    this.activeBundle = defaultBundle;

    const initialSetup = this.initializeLevelSession(
      defaultBundle,
      DEFAULT_CHARACTER_ID,
      initialProgression,
      [],
      null,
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
    const access = this.levelManager.checkLevelAccess(
      levelId,
      this.state.worldProgress,
    );
    if (!access.allowed) {
      return this.reject(access.rejectedReason);
    }

    this.activeBundle = access.bundle;
    this.activeCharacterId = characterId;
    this.eventHistory.clear();

    const updatedProgression: WorldProgressState = {
      ...this.state.worldProgress,
      currentWorldId: access.bundle.level.worldId,
      currentLevelId: access.bundle.level.id,
    };

    const setup = this.initializeLevelSession(
      access.bundle,
      characterId,
      updatedProgression,
      this.state.progress.completedLevelIds,
      this.state.selectedEnding,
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
      this.activeBundle,
      this.activeCharacterId,
      this.state.worldProgress,
      this.state.progress.completedLevelIds,
      this.state.selectedEnding,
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
      this.activeBundle.level.tutorial,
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
      this.activeBundle.level.tutorial,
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
      this.activeBundle,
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
      this.activeBundle.level.tutorial,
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
      this.activeBundle,
      request.action,
      request.era,
      request.targetObjectId,
    );

    const tutAdvance = this.tutorialManager.advanceFromEvents(
      this.state.tutorial,
      this.activeBundle.level.tutorial,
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
      this.activeBundle,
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

    const activeEra = this.state.timeline.activeEra;
    const completedObjectiveIds = this.state.level.puzzle.objectives
      .filter((o) => o.completed)
      .map((o) => o.id);

    let nextObjects = this.state.level.objects;
    let nextPuzzle = this.state.level.puzzle;
    let emittedEvents: readonly GameEvent[] = [];

    if (targetObjectId !== null) {
      const targetObj = this.state.level.objects[targetObjectId];
      const dist = targetObj
        ? Math.hypot(
            targetObj.position.x - this.state.player.position.x,
            targetObj.position.y - this.state.player.position.y,
            targetObj.position.z - this.state.player.position.z,
          )
        : Infinity;
      const inRange =
        !this.enforceInteractionRange ||
        (targetObj !== undefined && dist <= targetObj.interactionRadius + 0.5);

      if (inRange) {
        const inspectResult = this.objectStateEngine.applyInspectTransition(
          this.state.level.objects,
          this.activeBundle,
          activeEra,
          targetObjectId,
          completedObjectiveIds,
        );
        if (inspectResult.events.length > 0) {
          nextObjects = inspectResult.objects;
          const evaluated = this.puzzleValidator.evaluatePuzzleState(
            this.state.level.puzzle,
            nextObjects,
            this.activeBundle,
          );
          nextPuzzle = evaluated.puzzle;
          this.eventHistory.appendAll(inspectResult.events);
          emittedEvents = inspectResult.events;
        }
      }
    }

    this.state = {
      ...this.state,
      player: {
        ...this.state.player,
        inspectedObjectId: targetObjectId,
      },
      level: {
        ...this.state.level,
        objects: nextObjects,
        puzzle: nextPuzzle,
      },
      eventHistory: this.eventHistory.getEvents(),
    };

    return {
      state: this.getState(),
      events: emittedEvents,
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

    if (this.activeBundle.level.completionCondition.requiresEndingChoice) {
      const mappedEnding = PEDESTAL_TO_ENDING[targetObjectId];
      if (!mappedEnding) {
        return this.reject('ENDING_NOT_AVAILABLE');
      }
      const pedestalObj = this.state.level.objects[targetObjectId];
      if (
        pedestalObj &&
        this.enforceInteractionRange
      ) {
        const dx = this.state.player.position.x - pedestalObj.position.x;
        const dy = this.state.player.position.y - pedestalObj.position.y;
        const dz = this.state.player.position.z - pedestalObj.position.z;
        if (Math.hypot(dx, dy, dz) > pedestalObj.interactionRadius) {
          return this.reject('ANCHOR_OUT_OF_RANGE');
        }
      }
      return this.selectEnding(mappedEnding);
    }

    const tutValidation = this.tutorialManager.validateAnchorActivation(
      this.state.tutorial,
      this.activeBundle.level.tutorial,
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
      this.activeBundle,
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

    const initialObjects = createInitialObjectsFromLevel(
      this.activeBundle.level,
    );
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
      level: this.activeBundle.level,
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

    const progressionUpdate = this.worldProgressionManager.recordLevelCompletion(
      this.state.worldProgress,
      this.activeBundle.level,
      completionInfo,
      activation.puzzle.objectives.filter((o) => o.completed).length,
      activation.puzzle.objectives.length,
    );

    const tutAdvance = this.tutorialManager.advanceFromEvents(
      this.state.tutorial,
      this.activeBundle.level.tutorial,
      domainEvents,
    );

    const finalEvents: readonly GameEvent[] = [
      ...domainEvents,
      ...progressionUpdate.events,
      ...tutAdvance.events,
    ];

    this.eventHistory.appendAll(finalEvents);

    const completedLevelIds = this.state.progress.completedLevelIds.includes(
      this.activeBundle.level.id,
    )
      ? [...this.state.progress.completedLevelIds]
      : [...this.state.progress.completedLevelIds, this.activeBundle.level.id];

    this.state = {
      ...this.state,
      screen: progressionUpdate.worldCompletedNow
        ? 'WORLD_COMPLETED'
        : 'COMPLETED',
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
      worldProgress: progressionUpdate.worldProgress,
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
      this.activeBundle.level.tutorial,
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
      this.activeBundle.level.tutorial,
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
      this.settings = {
        ...this.settings,
        tutorialReplayEnabled: true,
      };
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
      this.activeBundle.level.tutorial,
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

    if (!this.enableTutorial || !this.activeBundle.level.tutorial?.enabled) {
      return this.reject('TUTORIAL_NOT_ACTIVE');
    }

    this.eventHistory.startNewAttempt();
    const setup = this.initializeLevelSession(
      this.activeBundle,
      this.activeCharacterId,
      this.state.worldProgress,
      this.state.progress.completedLevelIds,
      this.state.selectedEnding,
      { forceStartTutorial: true, replayEnabled: true },
    );
    this.state = setup.state;

    return {
      state: this.getState(),
      events: setup.events,
    };
  }

  selectEnding(endingId: EndingId): LogicStepResult {
    if (this.isPaused()) {
      return this.reject('GAME_PAUSED');
    }

    const condition = this.activeBundle.level.completionCondition;
    if (
      !condition.requiresEndingChoice ||
      !(ENDING_IDS as readonly string[]).includes(endingId)
    ) {
      return this.reject('ENDING_NOT_AVAILABLE');
    }

    if (this.state.timeline.activeEra !== condition.requiredEra) {
      return this.reject('ENDING_NOT_AVAILABLE');
    }

    const preEval = this.puzzleValidator.evaluatePuzzleState(
      this.state.level.puzzle,
      this.state.level.objects,
      this.activeBundle,
    );
    if (preEval.validation.missingRequirements.length > 0) {
      return this.reject('ENDING_NOT_AVAILABLE');
    }

    const activation = this.objectStateEngine.applyAnchorActivation(
      this.state.level.objects,
      this.activeBundle,
      condition.anchorObjectId,
      this.state.timeline.activeEra,
    );

    // Also update the chosen ending pedestal state to SELECTED when present in stateCatalog
    const chosenPedestalId = Object.entries(PEDESTAL_TO_ENDING).find(
      ([, id]) => id === endingId,
    )?.[0];
    if (chosenPedestalId && activation.objects[chosenPedestalId]) {
      const selectedTemplate =
        this.activeBundle.stateCatalog[chosenPedestalId]?.[
          this.state.timeline.activeEra
        ]?.SELECTED;
      if (selectedTemplate) {
        activation.objects[chosenPedestalId] = {
          ...activation.objects[chosenPedestalId]!,
          statesByEra: {
            ...activation.objects[chosenPedestalId]!.statesByEra,
            [this.state.timeline.activeEra]: { ...selectedTemplate },
          },
        };
      }
    }

    const puzzleMeta = this.context.metadata.next('puzzle');
    const solvedPuzzle = {
      ...preEval.puzzle,
      status: 'SOLVED' as const,
      solvedAtMs: puzzleMeta.timestampMs,
    };

    const initialObjects = createInitialObjectsFromLevel(
      this.activeBundle.level,
    );
    const previewEvents: readonly GameEvent[] = [
      ...activation.events,
    ];
    const generatedReport = this.impactReportGenerator.generateReport({
      level: this.activeBundle.level,
      initialObjects,
      finalObjects: activation.objects,
      history: [...this.eventHistory.getEvents(), ...previewEvents],
      energyRemaining: this.state.chronoCore.currentEnergy,
      startedAtMs: this.state.progress.startedAtMs,
      completedAtMs: puzzleMeta.timestampMs,
    });

    const completionInfo: LevelCompletionInfo = {
      ...generatedReport.completionInfo,
      endingSelected: endingId,
    };

    const completedEvent: PuzzleCompletedEvent = {
      type: 'PUZZLE_COMPLETED',
      metadata: puzzleMeta,
      completion: completionInfo,
    };

    const progressionUpdate = this.worldProgressionManager.recordLevelCompletion(
      this.state.worldProgress,
      this.activeBundle.level,
      completionInfo,
      solvedPuzzle.objectives.filter((o) => o.completed).length,
      solvedPuzzle.objectives.length,
    );

    const endingEvent: EndingSelectedEvent = {
      type: 'ENDING_SELECTED',
      metadata: this.context.metadata.next('ending'),
      endingId,
      levelId: this.activeBundle.level.id,
    };

    const finalEvents: readonly GameEvent[] = [
      ...activation.events,
      completedEvent,
      ...progressionUpdate.events,
      endingEvent,
    ];

    this.eventHistory.appendAll(finalEvents);

    const completedLevelIds = this.state.progress.completedLevelIds.includes(
      this.activeBundle.level.id,
    )
      ? [...this.state.progress.completedLevelIds]
      : [...this.state.progress.completedLevelIds, this.activeBundle.level.id];

    this.state = {
      ...this.state,
      screen: 'ENDING',
      selectedEnding: endingId,
      level: {
        ...this.state.level,
        objects: activation.objects,
        puzzle: solvedPuzzle,
      },
      progress: {
        ...this.state.progress,
        completedLevelIds,
        elapsedMs: completionInfo.elapsedMs,
      },
      worldProgress: progressionUpdate.worldProgress,
      eventHistory: this.eventHistory.getEvents(),
      completionInfo,
    };

    return {
      state: this.getState(),
      events: finalEvents,
      data: completionInfo,
    };
  }

  exportSaveData(): SaveProgressData {
    return this.worldProgressionManager.exportSaveData({
      progression: this.state.worldProgress,
      tutorialStatus: this.tutorialStatus,
      tutorialCompleted: this.tutorialCompleted,
      selectedEnding: this.state.selectedEnding,
      settings: this.settings,
    });
  }

  loadSaveData(saveData: SaveProgressData): LogicStepResult {
    const validation = this.worldProgressionManager.validateSaveData(saveData);
    if (!validation.valid || !validation.data) {
      return this.reject('INVALID_SAVE_DATA');
    }

    const validated = validation.data;
    const clampedProgression = this.worldProgressionManager.clampToPlayableScope(
      validated.progression,
    );
    const access = this.levelManager.checkLevelAccess(
      clampedProgression.currentLevelId,
      clampedProgression,
    );
    if (!access.allowed) {
      return this.reject(access.rejectedReason);
    }

    const targetBundle = access.bundle;

    this.activeBundle = targetBundle;
    this.tutorialCompleted = validated.tutorialCompleted;
    this.tutorialStatus = validated.tutorialStatus;
    this.settings = { ...validated.settings };
    this.eventHistory.clear();

    const completedIds = Object.values(clampedProgression.levels)
      .filter((record) => record.status === 'COMPLETED')
      .map((record) => record.levelId);

    const restoredProgression: WorldProgressState = {
      ...clampedProgression,
      currentWorldId: targetBundle.level.worldId,
      currentLevelId: targetBundle.level.id,
    };

    const skipAutoTutorial =
      validated.tutorialCompleted || validated.tutorialStatus === 'SKIPPED';

    const setup = this.initializeLevelSession(
      targetBundle,
      this.activeCharacterId,
      restoredProgression,
      completedIds,
      validated.selectedEnding,
      {
        forceStartTutorial: false,
        replayEnabled: false,
        suppressTutorialStart: skipAutoTutorial,
      },
    );
    this.state = setup.state;

    return {
      state: this.getState(),
      events: setup.events,
    };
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
    if (
      this.state.screen === 'COMPLETED' ||
      this.state.screen === 'WORLD_COMPLETED' ||
      this.state.screen === 'ENDING'
    ) {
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
    bundle: LevelDataBundle,
    characterId: CharacterId,
    worldProgress: WorldProgressState,
    completedLevelIds: readonly string[],
    selectedEnding: EndingId | null,
    tutorialOptions: {
      forceStartTutorial: boolean;
      replayEnabled: boolean;
      suppressTutorialStart?: boolean;
    },
  ): { state: GameSessionState; events: readonly GameEvent[] } {
    const level = bundle.level;
    const startedAtMs = this.context.clock.now();
    const initialObjects = createInitialObjectsFromLevel(level);
    const initialPuzzle = this.puzzleValidator.createInitialPuzzleState(level);

    let tutorial: TutorialState | null = null;
    let tutorialEvents: readonly GameEvent[] = [];

    if (this.enableTutorial && !tutorialOptions.suppressTutorialStart) {
      const tutStart = this.tutorialManager.startTutorial(level, {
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
      timeline: createInitialTimelineState(level.startingTimeline),
      chronoCore: createInitialChronoCoreState(
        level.startingEnergy,
        level.maxEnergy,
      ),
      player: {
        characterId,
        position: { ...level.layout.playerSpawn },
        rotationY: 0,
        isMoving: false,
        nearbyObjectId: null,
        inspectedObjectId: null,
      },
      level: {
        levelId: level.id,
        levelNumber: level.levelNumber,
        worldId: level.worldId,
        title: level.name,
        layout: {
          ...level.layout,
          playerSpawn: { ...level.layout.playerSpawn },
          safeWestBankAnchor: { ...level.layout.safeWestBankAnchor },
          safeEastBankAnchor: { ...level.layout.safeEastBankAnchor },
          landmarks: level.layout.landmarks.map((l) => ({
            ...l,
            position: { ...l.position },
          })),
        },
        objects: initialObjects,
        energyWells: level.energyWells.map((w) => ({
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
      selectedEnding,
      eventHistory: this.eventHistory.getEvents(),
      completionInfo: null,
    };

    return {
      state: sessionState,
      events: tutorialEvents,
    };
  }
}

/** Factory creating an isolated pure-TS TimeThiefEngine implementing GameEnginePort. */
export function createTimeThiefEngine(
  options: LogicEngineOptions = {},
): GameEnginePort {
  return new TimeThiefEngine(options);
}
