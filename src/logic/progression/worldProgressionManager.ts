/**
 * Pure TypeScript WorldProgressionManager handling 5-world / 25-level
 * sequential unlocking, best-run statistics, Chrono Fragment & WorldUnlocked events,
 * and SaveProgressData validation, export, and restoration.
 */

import {
  CHRONO_FRAGMENT_IDS,
  ENDING_IDS,
  LEVELS_PER_WORLD,
  MVP_LEVEL_ID,
  PLAYABLE_RELEASE_LEVEL_COUNT,
  SAVE_SCHEMA_VERSION,
  TOTAL_LEVELS,
  WORLD_IDS,
} from '../../shared';
import type {
  ChronoFragmentCollectedEvent,
  ChronoFragmentId,
  EndingId,
  GameEvent,
  GameSettingsData,
  LevelCompletionInfo,
  LevelDefinition,
  LevelProgressRecord,
  LevelUnlockStatus,
  SaveProgressData,
  SaveValidationResult,
  SingleWorldProgress,
  StarRating,
  TutorialStatus,
  WorldDefinition,
  WorldId,
  WorldNumber,
  WorldProgressState,
  WorldUnlockStatus,
  WorldUnlockedEvent,
} from '../../shared';
import {
  createEventMetadataFactory,
  createStepClock,
  type EventMetadataFactory,
  type LogicClock,
} from '../common/clock';
import type { LogicEngineOptions } from '../common/options';
import { WORLD_DEFINITIONS } from '../data/worldsCatalog';
import type { LevelDataBundle } from '../puzzle/objectStateEngine';

export const DEFAULT_GAME_SETTINGS: GameSettingsData = {
  soundVolume: 0.8,
  musicVolume: 0.6,
  muted: false,
  graphicsQuality: 'MEDIUM',
  cameraSensitivity: 1.0,
  showControlHints: true,
  tutorialReplayEnabled: false,
  highContrastUI: false,
};

/** Output returned by WorldProgressionManager.recordLevelCompletion. */
export interface WorldProgressionUpdateOutput {
  readonly worldProgress: WorldProgressState;
  readonly events: readonly GameEvent[];
  readonly worldCompletedNow: boolean;
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isNullableFiniteNonNegative(value: unknown): value is number | null {
  return value === null || isFiniteNonNegativeNumber(value);
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}

function isValidWorldId(value: unknown): value is WorldId {
  return (
    typeof value === 'string' &&
    (WORLD_IDS as readonly string[]).includes(value)
  );
}

function isValidFragmentId(value: unknown): value is ChronoFragmentId {
  return (
    typeof value === 'string' &&
    (CHRONO_FRAGMENT_IDS as readonly string[]).includes(value)
  );
}

function isValidUnlockStatus(
  value: unknown,
): value is LevelUnlockStatus & WorldUnlockStatus {
  return value === 'LOCKED' || value === 'UNLOCKED' || value === 'COMPLETED';
}

function isValidTutorialStatus(value: unknown): value is TutorialStatus {
  return (
    value === 'NOT_STARTED' ||
    value === 'IN_PROGRESS' ||
    value === 'SKIPPED' ||
    value === 'COMPLETED'
  );
}

function isValidStarRating(value: unknown): value is StarRating {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function isValidEndingId(value: unknown): value is EndingId {
  return (
    typeof value === 'string' &&
    (ENDING_IDS as readonly string[]).includes(value)
  );
}

/**
 * Pure manager for 5-world / 25-level unlocking, best stats, and campaign save/load.
 */
export class WorldProgressionManager {
  private readonly clock: LogicClock;
  private readonly metadata: EventMetadataFactory;
  private readonly worldDefinitions: readonly WorldDefinition[];
  private readonly allowUnreleasedCampaign: boolean;

  constructor(
    options: LogicEngineOptions = {},
    metadataFactory?: EventMetadataFactory,
    worldDefinitions: readonly WorldDefinition[] = WORLD_DEFINITIONS,
  ) {
    this.clock = options.clock ?? createStepClock();
    this.metadata =
      metadataFactory ??
      options.metadata ??
      createEventMetadataFactory(this.clock);
    this.worldDefinitions = worldDefinitions;
    this.allowUnreleasedCampaign = options.allowUnreleasedCampaign ?? false;
  }

  /** Returns the deeply frozen world definitions known to this manager. */
  getWorldDefinitions(): readonly WorldDefinition[] {
    return this.worldDefinitions;
  }

  /**
   * Builds initial campaign progression: World 1 UNLOCKED (with its first level UNLOCKED),
   * Worlds 2–5 LOCKED, and all remaining levels LOCKED.
   */
  createInitialWorldProgress(
    registeredBundles: readonly LevelDataBundle[] = [],
  ): WorldProgressState {
    const bundleById = new Map(
      registeredBundles.map((bundle) => [bundle.level.id, bundle.level]),
    );

    const worlds = {} as Record<WorldId, SingleWorldProgress>;
    const levels: Record<string, LevelProgressRecord> = {};

    for (let wIdx = 0; wIdx < this.worldDefinitions.length; wIdx += 1) {
      const worldDef = this.worldDefinitions[wIdx];
      if (!worldDef) {
        continue;
      }

      const isFirstWorld = worldDef.unlockRequirement.requiredWorldId === null;
      const firstLevelId = worldDef.levelIds[0];

      worlds[worldDef.id] = {
        worldId: worldDef.id,
        worldNumber: worldDef.worldNumber,
        status: isFirstWorld ? 'UNLOCKED' : 'LOCKED',
        unlockedLevelIds: isFirstWorld && firstLevelId ? [firstLevelId] : [],
        completedLevelIds: [],
        completedLevelCount: 0,
        totalLevels: LEVELS_PER_WORLD,
        completionPercentage: 0,
        starsEarned: 0,
        maxStars: LEVELS_PER_WORLD * 3,
        chronoFragmentCollected: false,
        chronoFragmentId: worldDef.chronoFragmentId,
      };

      for (let lIdx = 0; lIdx < worldDef.levelIds.length; lIdx += 1) {
        const levelId = worldDef.levelIds[lIdx];
        if (!levelId) {
          continue;
        }
        const registeredLevel = bundleById.get(levelId);
        const levelNumber = (worldDef.worldNumber - 1) * LEVELS_PER_WORLD + lIdx + 1;
        const isInitiallyUnlocked = isFirstWorld && lIdx === 0;

        levels[levelId] = {
          levelId,
          levelNumber: registeredLevel?.levelNumber ?? levelNumber,
          worldId: worldDef.id,
          status: isInitiallyUnlocked ? 'UNLOCKED' : 'LOCKED',
          stars: 0,
          bestRemainingEnergy: null,
          actionsTaken: null,
          bestCompletionMs: null,
          objectivesCompleted: 0,
          totalObjectives: registeredLevel?.objectives.length ?? 0,
          collectiblesFound: [],
          completedAtMs: null,
        };
      }
    }

    const firstWorld = this.worldDefinitions[0];
    const startWorldId: WorldId = firstWorld?.id ?? 'world-1';
    const startLevelId: string = firstWorld?.levelIds[0] ?? MVP_LEVEL_ID;

    return {
      currentWorldId: startWorldId,
      currentLevelId: startLevelId,
      unlockedWorldIds: [startWorldId],
      completedWorldIds: [],
      collectedFragments: [],
      worlds,
      levels,
      totalCompletedLevels: 0,
      overallCompletionPercentage: 0,
    };
  }

  /**
   * Records a level completion immutably, retains best stars/energy/time,
   * unlocks the next level (if inside an unlocked world), and checks genuine
   * 5-level world completion to award Chrono Fragments and unlock the next world.
   */
  recordLevelCompletion(
    progression: WorldProgressState,
    level: LevelDefinition,
    completionInfo: LevelCompletionInfo,
    objectivesCompleted: number,
    totalObjectives: number,
  ): WorldProgressionUpdateOutput {
    const next = cloneJson(progression);
    const emittedEvents: GameEvent[] = [];
    let worldCompletedNow = false;

    const existingRecord = next.levels[level.id];
    const earnedStars: StarRating = completionInfo.starsEarned ?? 1;
    const prevStars = existingRecord?.stars ?? 0;
    const bestStars = (earnedStars > prevStars ? earnedStars : prevStars) as StarRating;

    const prevEnergy = existingRecord?.bestRemainingEnergy ?? null;
    const bestRemainingEnergy =
      prevEnergy === null
        ? completionInfo.energyRemaining
        : Math.max(prevEnergy, completionInfo.energyRemaining);

    const prevTime = existingRecord?.bestCompletionMs ?? null;
    const bestCompletionMs =
      prevTime === null
        ? completionInfo.elapsedMs
        : Math.min(prevTime, completionInfo.elapsedMs);

    const prevActions = existingRecord?.actionsTaken ?? null;
    const bestActions =
      prevActions === null
        ? completionInfo.totalActions
        : Math.min(prevActions, completionInfo.totalActions);

    const prevObjectives = existingRecord?.objectivesCompleted ?? 0;
    const mergedCollectibles = Array.from(
      new Set([
        ...(existingRecord?.collectiblesFound ?? []),
        ...(completionInfo.collectiblesFound ?? []),
      ]),
    );

    next.levels[level.id] = {
      levelId: level.id,
      levelNumber: level.levelNumber,
      worldId: level.worldId,
      status: 'COMPLETED',
      stars: bestStars,
      bestRemainingEnergy,
      actionsTaken: bestActions,
      bestCompletionMs,
      objectivesCompleted: Math.max(prevObjectives, objectivesCompleted),
      totalObjectives: Math.max(existingRecord?.totalObjectives ?? 0, totalObjectives),
      collectiblesFound: mergedCollectibles,
      completedAtMs: completionInfo.completedAtMs,
    };

    // Unlock next level only if its parent world is unlocked AND within playable scope
    const nextLevelId = level.reward.unlocksNextLevelId;
    if (nextLevelId) {
      const nextLevelRecord = next.levels[nextLevelId];
      const withinPlayableScope =
        this.allowUnreleasedCampaign ||
        (nextLevelRecord !== undefined &&
          nextLevelRecord.levelNumber <= PLAYABLE_RELEASE_LEVEL_COUNT);
      if (nextLevelRecord && withinPlayableScope && nextLevelRecord.status === 'LOCKED') {
        const targetWorld = next.worlds[nextLevelRecord.worldId];
        if (targetWorld && targetWorld.status !== 'LOCKED') {
          nextLevelRecord.status = 'UNLOCKED';
          if (!targetWorld.unlockedLevelIds.includes(nextLevelId)) {
            targetWorld.unlockedLevelIds = [
              ...targetWorld.unlockedLevelIds,
              nextLevelId,
            ];
          }
        }
      }
    }

    // Recompute current world's aggregated stats
    const worldDef = this.worldDefinitions.find((w) => w.id === level.worldId);
    const currentWorld = next.worlds[level.worldId];

    if (worldDef && currentWorld) {
      const completedIds = worldDef.levelIds.filter(
        (id) => next.levels[id]?.status === 'COMPLETED',
      );
      const unlockedIds = worldDef.levelIds.filter((id) => {
        const status = next.levels[id]?.status;
        return status === 'UNLOCKED' || status === 'COMPLETED';
      });
      const starsEarned = worldDef.levelIds.reduce(
        (sum, id) => sum + (next.levels[id]?.stars ?? 0),
        0,
      );

      currentWorld.completedLevelIds = completedIds;
      currentWorld.unlockedLevelIds = unlockedIds;
      currentWorld.completedLevelCount = completedIds.length;
      currentWorld.completionPercentage = Math.round(
        (completedIds.length / currentWorld.totalLevels) * 100,
      );
      currentWorld.starsEarned = starsEarned;

      // Genuine world completion check against completionRequirement.requiredLevelIds
      const allRequiredComplete =
        worldDef.completionRequirement.requiredLevelIds.every(
          (reqId) => next.levels[reqId]?.status === 'COMPLETED',
        );

      if (allRequiredComplete) {
        currentWorld.status = 'COMPLETED';
        if (!next.completedWorldIds.includes(worldDef.id)) {
          next.completedWorldIds = [...next.completedWorldIds, worldDef.id];
        }

        if (!currentWorld.chronoFragmentCollected) {
          currentWorld.chronoFragmentCollected = true;
          worldCompletedNow = true;

          if (!next.collectedFragments.includes(worldDef.chronoFragmentId)) {
            next.collectedFragments = [
              ...next.collectedFragments,
              worldDef.chronoFragmentId,
            ];
          }

          const fragmentEvent: ChronoFragmentCollectedEvent = {
            type: 'CHRONO_FRAGMENT_COLLECTED',
            metadata: this.metadata.next('prog'),
            fragmentId: worldDef.chronoFragmentId,
            worldId: worldDef.id,
          };
          emittedEvents.push(fragmentEvent);
        }

        // Unlock any dependent world whose unlockRequirement is now satisfied
        for (const candidateWorld of this.worldDefinitions) {
          if (
            candidateWorld.unlockRequirement.requiredWorldId === worldDef.id &&
            completedIds.length >=
              candidateWorld.unlockRequirement.requiredCompletedLevelCount
          ) {
            const candidateProgress = next.worlds[candidateWorld.id];
            if (candidateProgress && candidateProgress.status === 'LOCKED') {
              candidateProgress.status = 'UNLOCKED';
              if (!next.unlockedWorldIds.includes(candidateWorld.id)) {
                next.unlockedWorldIds = [
                  ...next.unlockedWorldIds,
                  candidateWorld.id,
                ];
              }

              const firstNextLevelId = candidateWorld.levelIds[0];
              if (firstNextLevelId) {
                const firstNextLevel = next.levels[firstNextLevelId];
                if (firstNextLevel && firstNextLevel.status === 'LOCKED') {
                  firstNextLevel.status = 'UNLOCKED';
                }
                if (
                  !candidateProgress.unlockedLevelIds.includes(firstNextLevelId)
                ) {
                  candidateProgress.unlockedLevelIds = [
                    ...candidateProgress.unlockedLevelIds,
                    firstNextLevelId,
                  ];
                }
              }

              const unlockedEvent: WorldUnlockedEvent = {
                type: 'WORLD_UNLOCKED',
                metadata: this.metadata.next('prog'),
                unlockedWorldId: candidateWorld.id,
                unlockedByWorldId: worldDef.id,
              };
              emittedEvents.push(unlockedEvent);
            }
          }
        }
      }
    }

    const totalCompletedLevels = Object.values(next.levels).filter(
      (record) => record.status === 'COMPLETED',
    ).length;
    next.totalCompletedLevels = totalCompletedLevels;
    next.overallCompletionPercentage = Math.round(
      (totalCompletedLevels / TOTAL_LEVELS) * 100,
    );

    return {
      worldProgress: next,
      events: emittedEvents,
      worldCompletedNow,
    };
  }

  /**
   * Clamps any restored or persisted progression record to the 6-level release
   * boundary (World 1 Levels 1–5 + World 2 Level 6), keeping Levels 7–25 and
   * Worlds 3–5 locked cleanly without corrupting valid progress on Levels 1–6.
   */
  clampToPlayableScope(progression: WorldProgressState): WorldProgressState {
    if (this.allowUnreleasedCampaign) {
      return progression;
    }

    const next = cloneJson(progression);

    for (const record of Object.values(next.levels)) {
      if (record.levelNumber > PLAYABLE_RELEASE_LEVEL_COUNT) {
        record.status = 'LOCKED';
        record.stars = 0;
        record.bestRemainingEnergy = null;
        record.actionsTaken = null;
        record.bestCompletionMs = null;
        record.objectivesCompleted = 0;
        record.collectiblesFound = [];
        record.completedAtMs = null;
      }
    }

    for (const worldDef of this.worldDefinitions) {
      const worldProgress = next.worlds[worldDef.id];
      if (!worldProgress) continue;

      if (worldDef.worldNumber > 2) {
        worldProgress.status = 'LOCKED';
        worldProgress.unlockedLevelIds = [];
        worldProgress.completedLevelIds = [];
        worldProgress.completedLevelCount = 0;
        worldProgress.completionPercentage = 0;
        worldProgress.starsEarned = 0;
        worldProgress.chronoFragmentCollected = false;
        continue;
      }

      const unlockedIds = worldDef.levelIds.filter((id) => {
        const lvl = next.levels[id];
        return lvl && lvl.levelNumber <= PLAYABLE_RELEASE_LEVEL_COUNT && (lvl.status === 'UNLOCKED' || lvl.status === 'COMPLETED');
      });
      const completedIds = worldDef.levelIds.filter((id) => {
        const lvl = next.levels[id];
        return lvl && lvl.levelNumber <= PLAYABLE_RELEASE_LEVEL_COUNT && lvl.status === 'COMPLETED';
      });
      const starsEarned = worldDef.levelIds.reduce((sum, id) => {
        const lvl = next.levels[id];
        return sum + (lvl && lvl.levelNumber <= PLAYABLE_RELEASE_LEVEL_COUNT ? lvl.stars : 0);
      }, 0);

      worldProgress.unlockedLevelIds = unlockedIds;
      worldProgress.completedLevelIds = completedIds;
      worldProgress.completedLevelCount = completedIds.length;
      worldProgress.completionPercentage = Math.round(
        (completedIds.length / worldProgress.totalLevels) * 100,
      );
      worldProgress.starsEarned = starsEarned;

      if (worldDef.worldNumber === 2) {
        const world1Complete = next.worlds['world-1']?.status === 'COMPLETED';
        if (!world1Complete) {
          worldProgress.status = 'LOCKED';
        } else if (worldProgress.status === 'COMPLETED') {
          worldProgress.status = 'UNLOCKED';
        }
        worldProgress.chronoFragmentCollected = false;
      }
    }

    next.unlockedWorldIds = WORLD_IDS.filter(
      (id) => next.worlds[id]?.status !== 'LOCKED',
    );
    next.completedWorldIds = WORLD_IDS.filter(
      (id) => next.worlds[id]?.status === 'COMPLETED',
    );
    next.collectedFragments = next.completedWorldIds
      .map((id) => next.worlds[id]?.chronoFragmentId)
      .filter((fid): fid is ChronoFragmentId => Boolean(fid));

    const playableTotalCompleted = Object.values(next.levels).filter(
      (record) =>
        record.levelNumber <= PLAYABLE_RELEASE_LEVEL_COUNT &&
        record.status === 'COMPLETED',
    ).length;
    next.totalCompletedLevels = playableTotalCompleted;
    next.overallCompletionPercentage = Math.round(
      (playableTotalCompleted / TOTAL_LEVELS) * 100,
    );

    const activeRecord = next.levels[next.currentLevelId];
    if (
      !activeRecord ||
      activeRecord.levelNumber > PLAYABLE_RELEASE_LEVEL_COUNT ||
      activeRecord.status === 'LOCKED'
    ) {
      const unlockedPlayable = Object.values(next.levels)
        .filter(
          (record) =>
            record.levelNumber <= PLAYABLE_RELEASE_LEVEL_COUNT &&
            record.status !== 'LOCKED',
        )
        .sort((a, b) => b.levelNumber - a.levelNumber)[0];

      next.currentLevelId = unlockedPlayable?.levelId ?? MVP_LEVEL_ID;
      next.currentWorldId = unlockedPlayable?.worldId ?? 'world-1';
    }

    return next;
  }

  /**
   * Exports a plain JSON-serializable SaveProgressData snapshot.
   */
  exportSaveData(params: {
    readonly progression: WorldProgressState;
    readonly tutorialStatus: TutorialStatus;
    readonly tutorialCompleted: boolean;
    readonly selectedEnding: EndingId | null;
    readonly settings: GameSettingsData;
  }): SaveProgressData {
    return cloneJson({
      schemaVersion: SAVE_SCHEMA_VERSION,
      currentWorldId: params.progression.currentWorldId,
      currentLevelId: params.progression.currentLevelId,
      progression: params.progression,
      tutorialStatus: params.tutorialStatus,
      tutorialCompleted: params.tutorialCompleted,
      selectedEnding: params.selectedEnding,
      settings: params.settings,
      lastSavedAtMs: this.clock.now(),
    });
  }

  /**
   * Strictly validates an arbitrary unknown payload against SaveProgressData.
   */
  validateSaveData(raw: unknown): SaveValidationResult {
    if (!isPlainRecord(raw)) {
      return {
        valid: false,
        data: null,
        migrationRequired: false,
        error: 'Save data must be a plain object.',
      };
    }

    const schemaVersion = raw['schemaVersion'];
    if (
      typeof schemaVersion !== 'number' ||
      !Number.isInteger(schemaVersion) ||
      schemaVersion < 1
    ) {
      return {
        valid: false,
        data: null,
        migrationRequired: false,
        error: 'Invalid or missing save schemaVersion.',
      };
    }

    if (schemaVersion !== SAVE_SCHEMA_VERSION) {
      return {
        valid: false,
        data: null,
        migrationRequired: schemaVersion < SAVE_SCHEMA_VERSION,
        error: `Unsupported save schemaVersion: ${schemaVersion}. Expected ${SAVE_SCHEMA_VERSION}.`,
      };
    }

    const currentWorldId = raw['currentWorldId'];
    const currentLevelId = raw['currentLevelId'];
    if (!isValidWorldId(currentWorldId)) {
      return this.invalidSave('Invalid currentWorldId in save data.');
    }
    if (typeof currentLevelId !== 'string' || currentLevelId.length === 0) {
      return this.invalidSave('Invalid currentLevelId in save data.');
    }

    const tutorialStatus = raw['tutorialStatus'];
    const tutorialCompleted = raw['tutorialCompleted'];
    if (!isValidTutorialStatus(tutorialStatus)) {
      return this.invalidSave('Invalid tutorialStatus in save data.');
    }
    if (typeof tutorialCompleted !== 'boolean') {
      return this.invalidSave('tutorialCompleted must be a boolean.');
    }

    const selectedEnding = raw['selectedEnding'];
    if (selectedEnding !== null && !isValidEndingId(selectedEnding)) {
      return this.invalidSave('Invalid selectedEnding in save data.');
    }

    if (!isFiniteNonNegativeNumber(raw['lastSavedAtMs'])) {
      return this.invalidSave('Invalid lastSavedAtMs timestamp in save data.');
    }

    const settingsValidation = this.validateSettings(raw['settings']);
    if (settingsValidation !== null) {
      return this.invalidSave(settingsValidation);
    }

    const progressionValidation = this.validateProgression(
      raw['progression'],
      currentWorldId,
      currentLevelId,
    );
    if (progressionValidation !== null) {
      return this.invalidSave(progressionValidation);
    }

    return {
      valid: true,
      data: cloneJson(raw as unknown as SaveProgressData),
      migrationRequired: false,
    };
  }

  private invalidSave(error: string): SaveValidationResult {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error,
    };
  }

  private validateSettings(settings: unknown): string | null {
    if (!isPlainRecord(settings)) {
      return 'Invalid settings object in save data.';
    }
    const soundVolume = settings['soundVolume'];
    const musicVolume = settings['musicVolume'];
    const cameraSensitivity = settings['cameraSensitivity'];
    const graphicsQuality = settings['graphicsQuality'];

    if (
      typeof soundVolume !== 'number' ||
      !Number.isFinite(soundVolume) ||
      soundVolume < 0 ||
      soundVolume > 1
    ) {
      return 'settings.soundVolume must be a finite number between 0 and 1.';
    }
    if (
      typeof musicVolume !== 'number' ||
      !Number.isFinite(musicVolume) ||
      musicVolume < 0 ||
      musicVolume > 1
    ) {
      return 'settings.musicVolume must be a finite number between 0 and 1.';
    }
    if (
      typeof cameraSensitivity !== 'number' ||
      !Number.isFinite(cameraSensitivity) ||
      cameraSensitivity <= 0
    ) {
      return 'settings.cameraSensitivity must be a positive finite number.';
    }
    if (
      graphicsQuality !== 'LOW' &&
      graphicsQuality !== 'MEDIUM' &&
      graphicsQuality !== 'HIGH'
    ) {
      return 'settings.graphicsQuality must be LOW, MEDIUM, or HIGH.';
    }
    if (
      typeof settings['muted'] !== 'boolean' ||
      typeof settings['showControlHints'] !== 'boolean' ||
      typeof settings['tutorialReplayEnabled'] !== 'boolean' ||
      typeof settings['highContrastUI'] !== 'boolean'
    ) {
      return 'Boolean settings flags are missing or invalid.';
    }

    return null;
  }

  private validateProgression(
    progression: unknown,
    expectedWorldId: WorldId,
    expectedLevelId: string,
  ): string | null {
    if (!isPlainRecord(progression)) {
      return 'progression must be a plain object.';
    }

    if (
      progression['currentWorldId'] !== expectedWorldId ||
      progression['currentLevelId'] !== expectedLevelId
    ) {
      return 'progression currentWorldId/currentLevelId does not match top-level save fields.';
    }

    const unlockedWorldIds = progression['unlockedWorldIds'];
    const completedWorldIds = progression['completedWorldIds'];
    const collectedFragments = progression['collectedFragments'];
    if (
      !Array.isArray(unlockedWorldIds) ||
      !unlockedWorldIds.every(isValidWorldId) ||
      !unlockedWorldIds.includes('world-1')
    ) {
      return 'progression.unlockedWorldIds is invalid or missing world-1.';
    }
    if (
      !Array.isArray(completedWorldIds) ||
      !completedWorldIds.every(isValidWorldId)
    ) {
      return 'progression.completedWorldIds is invalid.';
    }
    if (
      !Array.isArray(collectedFragments) ||
      !collectedFragments.every(isValidFragmentId)
    ) {
      return 'progression.collectedFragments is invalid.';
    }

    if (
      !isFiniteNonNegativeNumber(progression['totalCompletedLevels']) ||
      !isFiniteNonNegativeNumber(progression['overallCompletionPercentage']) ||
      (progression['overallCompletionPercentage'] as number) > 100
    ) {
      return 'progression summary counters are invalid.';
    }

    const worlds = progression['worlds'];
    if (!isPlainRecord(worlds)) {
      return 'progression.worlds must be a plain object.';
    }

    for (let idx = 0; idx < WORLD_IDS.length; idx += 1) {
      const worldId = WORLD_IDS[idx];
      if (!worldId) continue;
      const worldEntry = worlds[worldId];
      if (!isPlainRecord(worldEntry)) {
        return `Missing progression.worlds['${worldId}'].`;
      }
      const worldNumber = idx + 1;
      if (
        worldEntry['worldId'] !== worldId ||
        worldEntry['worldNumber'] !== worldNumber ||
        !isValidUnlockStatus(worldEntry['status']) ||
        !isStringArray(worldEntry['unlockedLevelIds']) ||
        !isStringArray(worldEntry['completedLevelIds']) ||
        !isFiniteNonNegativeNumber(worldEntry['completedLevelCount']) ||
        worldEntry['totalLevels'] !== LEVELS_PER_WORLD ||
        !isFiniteNonNegativeNumber(worldEntry['completionPercentage']) ||
        (worldEntry['completionPercentage'] as number) > 100 ||
        !isFiniteNonNegativeNumber(worldEntry['starsEarned']) ||
        !isFiniteNonNegativeNumber(worldEntry['maxStars']) ||
        typeof worldEntry['chronoFragmentCollected'] !== 'boolean' ||
        !isValidFragmentId(worldEntry['chronoFragmentId'])
      ) {
        return `Malformed world entry for '${worldId}'.`;
      }
    }

    const firstWorld = worlds['world-1'];
    if (!isPlainRecord(firstWorld) || firstWorld['status'] === 'LOCKED') {
      return 'world-1 cannot be LOCKED in valid progression.';
    }

    const levels = progression['levels'];
    if (!isPlainRecord(levels)) {
      return 'progression.levels must be a plain object.';
    }

    for (const [key, levelEntry] of Object.entries(levels)) {
      if (!isPlainRecord(levelEntry)) {
        return `Malformed level record for '${key}'.`;
      }
      if (
        levelEntry['levelId'] !== key ||
        typeof levelEntry['levelNumber'] !== 'number' ||
        !Number.isInteger(levelEntry['levelNumber']) ||
        (levelEntry['levelNumber'] as number) < 1 ||
        !isValidWorldId(levelEntry['worldId']) ||
        !isValidUnlockStatus(levelEntry['status']) ||
        !isValidStarRating(levelEntry['stars']) ||
        !isNullableFiniteNonNegative(levelEntry['bestRemainingEnergy']) ||
        !isNullableFiniteNonNegative(levelEntry['actionsTaken']) ||
        !isNullableFiniteNonNegative(levelEntry['bestCompletionMs']) ||
        !isFiniteNonNegativeNumber(levelEntry['objectivesCompleted']) ||
        !isFiniteNonNegativeNumber(levelEntry['totalObjectives']) ||
        !isStringArray(levelEntry['collectiblesFound']) ||
        !isNullableFiniteNonNegative(levelEntry['completedAtMs'])
      ) {
        return `Malformed level progression record for '${key}'.`;
      }
    }

    const activeWorld = worlds[expectedWorldId];
    const activeLevel = levels[expectedLevelId];
    if (
      !isPlainRecord(activeWorld) ||
      activeWorld['status'] === 'LOCKED' ||
      !isPlainRecord(activeLevel) ||
      activeLevel['status'] === 'LOCKED'
    ) {
      return 'Saved currentWorldId/currentLevelId points to a locked world or level.';
    }

    return null;
  }
}

export type { WorldNumber };
