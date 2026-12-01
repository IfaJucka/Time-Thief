/**
 * Pure TypeScript ImpactReportGenerator deriving LevelCompletionInfo and
 * human-readable reportLines dynamically from active EventHistory and
 * initial-vs-final WorldObject states. Never uses static per-level story strings.
 */

import { TIMELINE_ERA_ORDER, TIMELINE_YEARS } from '../../shared';
import type {
  ChronoActionEvent,
  EndingId,
  GameEvent,
  LevelCompletionInfo,
  LevelDefinition,
  ObjectStateChangedEvent,
  PuzzleCompletedEvent,
  TimelineChangedEvent,
  TimelineEra,
  TimelineImpactEntry,
  WorldObject,
  WorldObjectId,
} from '../../shared';
import type { EventHistory } from '../history/eventHistory';
import { computeStarRating } from '../scoring/stars';

/** Inputs required to generate an impact report for the active attempt. */
export interface ImpactReportInput {
  readonly level: LevelDefinition;
  readonly initialObjects: Readonly<Record<WorldObjectId, WorldObject>>;
  readonly finalObjects: Readonly<Record<WorldObjectId, WorldObject>>;
  readonly history: EventHistory | readonly GameEvent[];
  readonly energyRemaining: number;
  readonly startedAtMs: number;
  readonly completedAtMs?: number;
  readonly endingSelected?: EndingId | null;
  readonly collectiblesFound?: readonly string[];
}

/** Generated completion payload alongside formatted human-readable report lines. */
export interface GeneratedImpactReport {
  readonly completionInfo: LevelCompletionInfo;
  readonly reportLines: readonly string[];
}

interface EraDiffItem {
  readonly objectName: string;
  readonly beforeKey: string;
  readonly afterKey: string;
}

function summarizeEraBaseline(
  objects: Readonly<Record<WorldObjectId, WorldObject>>,
  era: TimelineEra,
): string {
  const entries = Object.values(objects).map(
    (obj) => `${obj.name}: ${obj.statesByEra[era].stateKey}`,
  );
  return entries.length > 0 ? entries.join('; ') : 'No objects';
}

function buildEraImpactEntry(
  era: TimelineEra,
  initialObjects: Readonly<Record<WorldObjectId, WorldObject>>,
  finalObjects: Readonly<Record<WorldObjectId, WorldObject>>,
  chronoActions: readonly ChronoActionEvent[],
  stateChanges: readonly ObjectStateChangedEvent[],
  timelineChanges: readonly TimelineChangedEvent[],
): TimelineImpactEntry {
  const year = TIMELINE_YEARS[era];
  const allObjectIds = Array.from(
    new Set([...Object.keys(initialObjects), ...Object.keys(finalObjects)]),
  );

  const diffs: EraDiffItem[] = [];
  for (const id of allObjectIds) {
    const beforeObj = initialObjects[id];
    const afterObj = finalObjects[id];
    const beforeKey = beforeObj?.statesByEra[era].stateKey ?? 'ABSENT';
    const afterKey = afterObj?.statesByEra[era].stateKey ?? 'ABSENT';
    if (beforeKey !== afterKey) {
      diffs.push({
        objectName: afterObj?.name ?? beforeObj?.name ?? id,
        beforeKey,
        afterKey,
      });
    }
  }

  const actionsInEra = chronoActions.filter((event) => event.era === era);
  const changesInEra = stateChanges.filter((event) => event.era === era);
  const visitedEra = timelineChanges.some(
    (event) => event.transition.toEra === era,
  );

  if (diffs.length > 0) {
    const beforeState = diffs
      .map((item) => `${item.objectName}: ${item.beforeKey}`)
      .join('; ');
    const afterState = diffs
      .map((item) => `${item.objectName}: ${item.afterKey}`)
      .join('; ');
    const changeSummary = diffs
      .map((item) => `${item.objectName} -> ${item.afterKey}`)
      .join(', ');
    const headline = `${actionsInEra.length} action(s), ${Math.max(diffs.length, changesInEra.length)} state change(s) in ${era} (${year}): ${changeSummary}`;

    return {
      era,
      year,
      headline,
      beforeState,
      afterState,
    };
  }

  const baselineSummary = summarizeEraBaseline(initialObjects, era);
  const headline = visitedEra
    ? `Visited ${era} (${year}) with no object state changes`
    : `No object state changes in ${era} (${year})`;

  return {
    era,
    year,
    headline,
    beforeState: baselineSummary,
    afterState: `Unchanged (${baselineSummary})`,
  };
}

/**
 * Single centralized template helper formatting all human-readable report lines
 * from a LevelCompletionInfo snapshot.
 */
export function formatImpactReportLines(
  completion: LevelCompletionInfo,
): readonly string[] {
  const lines: string[] = [
    `Mission Report: ${completion.levelTitle} (${completion.levelId})`,
    `Stars Earned: ${completion.starsEarned ?? 0}/3`,
    `Chrono Energy: ${completion.energyRemaining} remaining (${completion.energyUsed} spent)`,
    `Actions: ${completion.totalActions} Chrono action(s), ${completion.timelineSwitches} timeline switch(es)`,
    `Elapsed Time: ${completion.elapsedMs} ms`,
  ];

  if (completion.chronoFragmentAwarded) {
    lines.push(`Chrono Fragment Awarded: ${completion.chronoFragmentAwarded}`);
  }

  if (completion.endingSelected) {
    lines.push(`Ending Selected: ${completion.endingSelected}`);
  }

  for (const entry of completion.impactEntries) {
    lines.push(
      `[${entry.era} ${entry.year}] ${entry.headline} | Before: ${entry.beforeState} | After: ${entry.afterState}`,
    );
  }

  return lines;
}

function extractActiveEvents(
  history: EventHistory | readonly GameEvent[],
): readonly GameEvent[] {
  return 'getEvents' in history ? history.getEvents() : history;
}

/**
 * Pure generator deriving LevelCompletionInfo and reportLines strictly from
 * active attempt EventHistory and initial-vs-final WorldObject states.
 */
export class ImpactReportGenerator {
  generateReport(input: ImpactReportInput): GeneratedImpactReport {
    const events = extractActiveEvents(input.history);

    const chronoActions = events.filter(
      (event): event is ChronoActionEvent => event.type === 'CHRONO_ACTION',
    );
    const stateChanges = events.filter(
      (event): event is ObjectStateChangedEvent =>
        event.type === 'OBJECT_STATE_CHANGED',
    );
    const timelineChanges = events.filter(
      (event): event is TimelineChangedEvent =>
        event.type === 'TIMELINE_CHANGED',
    );
    const puzzleCompletedEvents = events.filter(
      (event): event is PuzzleCompletedEvent =>
        event.type === 'PUZZLE_COMPLETED',
    );

    const latestCompleted =
      puzzleCompletedEvents.length > 0
        ? puzzleCompletedEvents[puzzleCompletedEvents.length - 1]
        : undefined;
    const latestEvent =
      events.length > 0 ? events[events.length - 1] : undefined;

    const completedAtMs =
      input.completedAtMs ??
      latestCompleted?.metadata.timestampMs ??
      latestEvent?.metadata.timestampMs ??
      input.startedAtMs;

    const elapsedMs = Math.max(0, completedAtMs - input.startedAtMs);
    const energyUsed = chronoActions.reduce(
      (total, event) => total + event.energySpent,
      0,
    );

    const impactEntries = TIMELINE_ERA_ORDER.map((era) =>
      buildEraImpactEntry(
        era,
        input.initialObjects,
        input.finalObjects,
        chronoActions,
        stateChanges,
        timelineChanges,
      ),
    );

    const completionInfo: LevelCompletionInfo = {
      levelId: input.level.id,
      levelTitle: input.level.name,
      completedAtMs,
      elapsedMs,
      energyUsed,
      energyRemaining: input.energyRemaining,
      timelineSwitches: timelineChanges.length,
      totalActions: chronoActions.length,
      impactEntries,
      starsEarned: computeStarRating(input.energyRemaining, input.level),
      endingSelected: input.endingSelected ?? null,
      collectiblesFound: input.collectiblesFound
        ? [...input.collectiblesFound]
        : [],
      chronoFragmentAwarded: input.level.reward.chronoFragmentId ?? null,
    };

    return {
      completionInfo,
      reportLines: formatImpactReportLines(completionInfo),
    };
  }
}
