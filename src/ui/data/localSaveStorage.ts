import type { BridgeCommandResponse, UIGameAdapter } from '../../bridge';
import {
  ENDING_IDS,
  SAVE_SCHEMA_VERSION,
  WORLD_IDS,
} from '../../shared';
import type {
  EndingId,
  GameSettingsData,
  SaveProgressData,
  SaveValidationResult,
  WorldId,
} from '../../shared';

export const DEFAULT_LOCAL_SAVE_KEY = 'time-thief:save:v1';
export const DEFAULT_LOCAL_SETTINGS_KEY = 'time-thief:settings:v1';

export type SaveStorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type LocalSaveReadResult =
  | {
      status: 'OK';
      data: SaveProgressData;
      message: string;
    }
  | {
      status: 'MISSING';
      message: string;
    }
  | {
      status: 'UNAVAILABLE';
      message: string;
    }
  | {
      status: 'CORRUPTED';
      message: string;
    }
  | {
      status: 'INCOMPATIBLE_SCHEMA';
      migrationRequired: boolean;
      message: string;
    }
  | {
      status: 'INVALID';
      message: string;
    };

export interface SaveOperationResult {
  ok: boolean;
  message: string;
  saveData?: SaveProgressData;
  bridgeResponse?: BridgeCommandResponse;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function resolveStorage(explicitStorage?: SaveStorageLike | null): SaveStorageLike | null {
  if (explicitStorage !== undefined) {
    return explicitStorage;
  }
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Validates unknown parsed JSON against `SaveProgressData` and `SAVE_SCHEMA_VERSION`.
 */
export function validateSaveProgressData(raw: unknown): SaveValidationResult {
  if (!isPlainObject(raw)) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload must be a JSON object.',
    };
  }

  const schemaVersion = raw.schemaVersion;
  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion)) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload is missing a valid integer schemaVersion.',
    };
  }

  if (schemaVersion !== SAVE_SCHEMA_VERSION) {
    return {
      valid: false,
      data: null,
      migrationRequired: schemaVersion < SAVE_SCHEMA_VERSION,
      error: `Incompatible save schema version ${schemaVersion} (expected ${SAVE_SCHEMA_VERSION}).`,
    };
  }

  if (
    typeof raw.currentWorldId !== 'string' ||
    !(WORLD_IDS as readonly string[]).includes(raw.currentWorldId)
  ) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload contains an invalid currentWorldId.',
    };
  }

  if (typeof raw.currentLevelId !== 'string' || raw.currentLevelId.trim().length === 0) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload is missing a valid currentLevelId.',
    };
  }

  if (!isPlainObject(raw.progression)) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload is missing world progression state.',
    };
  }

  const prog = raw.progression;
  if (
    !isPlainObject(prog.worlds) ||
    !isPlainObject(prog.levels) ||
    !Array.isArray(prog.unlockedWorldIds) ||
    !Array.isArray(prog.completedWorldIds) ||
    !Array.isArray(prog.collectedFragments) ||
    typeof prog.totalCompletedLevels !== 'number' ||
    typeof prog.overallCompletionPercentage !== 'number'
  ) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload progression structure is malformed.',
    };
  }

  for (const worldId of WORLD_IDS as readonly WorldId[]) {
    if (!isPlainObject(prog.worlds[worldId])) {
      return {
        valid: false,
        data: null,
        migrationRequired: false,
        error: `Save payload is missing progression record for ${worldId}.`,
      };
    }
  }

  if (typeof raw.tutorialStatus !== 'string' || typeof raw.tutorialCompleted !== 'boolean') {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload is missing tutorial progression metadata.',
    };
  }

  if (
    raw.selectedEnding !== null &&
    (typeof raw.selectedEnding !== 'string' ||
      !(ENDING_IDS as readonly string[]).includes(raw.selectedEnding as EndingId))
  ) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload contains an unrecognized ending identifier.',
    };
  }

  if (
    !isPlainObject(raw.settings) ||
    typeof raw.settings.soundVolume !== 'number' ||
    !Number.isFinite(raw.settings.soundVolume) ||
    raw.settings.soundVolume < 0 ||
    raw.settings.soundVolume > 1 ||
    typeof raw.settings.musicVolume !== 'number' ||
    !Number.isFinite(raw.settings.musicVolume) ||
    raw.settings.musicVolume < 0 ||
    raw.settings.musicVolume > 1 ||
    typeof raw.settings.muted !== 'boolean' ||
    typeof raw.settings.cameraSensitivity !== 'number' ||
    !Number.isFinite(raw.settings.cameraSensitivity) ||
    typeof raw.settings.showControlHints !== 'boolean' ||
    typeof raw.settings.tutorialReplayEnabled !== 'boolean' ||
    typeof raw.settings.highContrastUI !== 'boolean' ||
    (raw.settings.graphicsQuality !== 'LOW' &&
      raw.settings.graphicsQuality !== 'MEDIUM' &&
      raw.settings.graphicsQuality !== 'HIGH')
  ) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload settings structure is invalid.',
    };
  }

  if (
    !Number.isFinite(prog.totalCompletedLevels) ||
    prog.totalCompletedLevels < 0 ||
    !Number.isFinite(prog.overallCompletionPercentage) ||
    prog.overallCompletionPercentage < 0 ||
    prog.overallCompletionPercentage > 100
  ) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload contains invalid progression metrics.',
    };
  }

  if (typeof raw.lastSavedAtMs !== 'number' || !Number.isFinite(raw.lastSavedAtMs)) {
    return {
      valid: false,
      data: null,
      migrationRequired: false,
      error: 'Save payload is missing a valid lastSavedAtMs timestamp.',
    };
  }

  return {
    valid: true,
    data: raw as unknown as SaveProgressData,
    migrationRequired: false,
  };
}

/**
 * Safely reads and validates `SaveProgressData` from localStorage.
 */
export function readLocalSave(
  storageKey: string = DEFAULT_LOCAL_SAVE_KEY,
  explicitStorage?: SaveStorageLike | null,
): LocalSaveReadResult {
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return {
      status: 'UNAVAILABLE',
      message: 'Browser localStorage is unavailable in this environment.',
    };
  }

  let rawText: string | null;
  try {
    rawText = storage.getItem(storageKey);
  } catch {
    return {
      status: 'UNAVAILABLE',
      message: 'Unable to read from browser localStorage.',
    };
  }

  if (rawText === null || rawText.trim().length === 0) {
    return {
      status: 'MISSING',
      message: 'No saved campaign progress was found on this device.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      status: 'CORRUPTED',
      message: 'Saved data is corrupted and could not be parsed as valid JSON.',
    };
  }

  const validation = validateSaveProgressData(parsed);
  if (!validation.valid || !validation.data) {
    if (validation.error?.includes('Incompatible save schema version')) {
      return {
        status: 'INCOMPATIBLE_SCHEMA',
        migrationRequired: validation.migrationRequired,
        message: validation.error,
      };
    }
    return {
      status: 'INVALID',
      message: validation.error ?? 'Saved progress failed schema validation.',
    };
  }

  return {
    status: 'OK',
    data: validation.data,
    message: 'Valid campaign save located.',
  };
}

/**
 * Validates and writes a `SaveProgressData` payload without ever overwriting valid data with invalid data.
 */
export function writeLocalSave(
  saveData: SaveProgressData,
  storageKey: string = DEFAULT_LOCAL_SAVE_KEY,
  explicitStorage?: SaveStorageLike | null,
): SaveOperationResult {
  const validation = validateSaveProgressData(saveData);
  if (!validation.valid || !validation.data) {
    return {
      ok: false,
      message: validation.error ?? 'Refused to save invalid SaveProgressData.',
    };
  }

  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return {
      ok: false,
      message: 'Browser localStorage is unavailable; progress could not be saved locally.',
    };
  }

  try {
    storage.setItem(storageKey, JSON.stringify(validation.data));
    return {
      ok: true,
      saveData: validation.data,
      message: 'Campaign progress saved locally.',
    };
  } catch {
    return {
      ok: false,
      message: 'Failed to write campaign save data to localStorage.',
    };
  }
}

function isValidSettingsObject(raw: unknown): raw is GameSettingsData {
  return (
    isPlainObject(raw) &&
    typeof raw.soundVolume === 'number' &&
    Number.isFinite(raw.soundVolume) &&
    raw.soundVolume >= 0 &&
    raw.soundVolume <= 1 &&
    typeof raw.musicVolume === 'number' &&
    Number.isFinite(raw.musicVolume) &&
    raw.musicVolume >= 0 &&
    raw.musicVolume <= 1 &&
    typeof raw.muted === 'boolean' &&
    typeof raw.cameraSensitivity === 'number' &&
    Number.isFinite(raw.cameraSensitivity) &&
    typeof raw.showControlHints === 'boolean' &&
    typeof raw.tutorialReplayEnabled === 'boolean' &&
    typeof raw.highContrastUI === 'boolean' &&
    (raw.graphicsQuality === 'LOW' ||
      raw.graphicsQuality === 'MEDIUM' ||
      raw.graphicsQuality === 'HIGH')
  );
}

export function writeLocalSettings(
  settings: GameSettingsData,
  storageKey: string = DEFAULT_LOCAL_SETTINGS_KEY,
  explicitStorage?: SaveStorageLike | null,
): boolean {
  if (!isValidSettingsObject(settings)) {
    return false;
  }
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(storageKey, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function readLocalSettings(
  storageKey: string = DEFAULT_LOCAL_SETTINGS_KEY,
  explicitStorage?: SaveStorageLike | null,
): GameSettingsData | null {
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return null;
  }
  try {
    const rawText = storage.getItem(storageKey);
    if (!rawText) {
      return null;
    }
    const parsed: unknown = JSON.parse(rawText);
    return isValidSettingsObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Exports current progress via `uiAdapter.exportSaveData()` and stores it safely in localStorage.
 */
export function exportAndSaveProgress(
  uiAdapter: UIGameAdapter,
  storageKey: string = DEFAULT_LOCAL_SAVE_KEY,
  explicitStorage?: SaveStorageLike | null,
  settingsOverride?: GameSettingsData,
): SaveOperationResult {
  const exported = uiAdapter.exportSaveData();
  if (!exported) {
    return {
      ok: false,
      message: 'No active campaign progress is available from the game engine to save.',
    };
  }
  const resolvedSettings =
    settingsOverride ??
    readLocalSettings(DEFAULT_LOCAL_SETTINGS_KEY, explicitStorage) ??
    exported.settings;
  return writeLocalSave(
    {
      ...exported,
      settings: resolvedSettings,
    },
    storageKey,
    explicitStorage,
  );
}

/**
 * Reads localStorage and restores validated progress via `uiAdapter.loadSaveData(...)`.
 */
export function restoreSavedProgress(
  uiAdapter: UIGameAdapter,
  storageKey: string = DEFAULT_LOCAL_SAVE_KEY,
  explicitStorage?: SaveStorageLike | null,
): SaveOperationResult {
  const readResult = readLocalSave(storageKey, explicitStorage);
  if (readResult.status !== 'OK') {
    return {
      ok: false,
      message: readResult.message,
    };
  }

  const response = uiAdapter.loadSaveData(readResult.data);
  if (!response.ok) {
    return {
      ok: false,
      message: response.error.message,
      saveData: readResult.data,
      bridgeResponse: response,
    };
  }

  return {
    ok: true,
    saveData: readResult.data,
    bridgeResponse: response,
    message: 'Saved campaign progress restored.',
  };
}

/**
 * Removes saved campaign progress from localStorage when explicitly confirmed by the player.
 */
export function clearLocalSave(
  storageKey: string = DEFAULT_LOCAL_SAVE_KEY,
  explicitStorage?: SaveStorageLike | null,
): SaveOperationResult {
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return {
      ok: false,
      message: 'Browser localStorage is unavailable.',
    };
  }

  try {
    storage.removeItem(storageKey);
    return {
      ok: true,
      message: 'Local campaign save cleared.',
    };
  } catch {
    return {
      ok: false,
      message: 'Unable to remove saved data from localStorage.',
    };
  }
}
