/**
 * Pure TypeScript data-driven ObjectStateEngine.
 * Computes era object states deterministically from recorded domain events,
 * declarative ActionStateTransitions, and LevelDefinition.causalRules.
 * Never hardcodes level-specific object behaviors.
 */

import type {
  CausalRule,
  ChronoActionType,
  EraObjectState,
  GameEvent,
  LevelDefinition,
  ObjectStateChangedEvent,
  TimelineEra,
  WorldObject,
  WorldObjectId,
} from '../../shared';
import {
  createEventMetadataFactory,
  createStepClock,
  type EventMetadataFactory,
  type LogicClock,
} from '../common/clock';
import type { LogicEngineOptions } from '../common/options';

/** Declarative direct transition produced by a Chrono Core action on an object. */
export interface ActionStateTransition {
  readonly objectId: WorldObjectId;
  readonly era: TimelineEra;
  readonly action: ChronoActionType;
  readonly nextStateKey: string;
}

/** Declarative transition triggered when inspecting a clue object in a specific era. */
export interface InspectStateTransition {
  readonly objectId: WorldObjectId;
  readonly era: TimelineEra;
  readonly nextStateKey: string;
  readonly requiredObjectiveIds?: readonly string[];
}

/**
 * Full EraObjectState templates keyed by objectId -> era -> stateKey.
 * Allows CausalRules (which only carry nextStateKey) to resolve full EraObjectState
 * properties without hardcoding per-level logic.
 */
export type EraStateCatalog = Readonly<
  Record<
    WorldObjectId,
    Partial<Record<TimelineEra, Readonly<Record<string, EraObjectState>>>>
  >
>;

/** Declarative rule mapping a puzzle objective to a target object state. */
export interface ObjectiveRule {
  readonly objectiveId: string;
  readonly targetObjectId: WorldObjectId;
  readonly targetEra: TimelineEra;
  readonly requiredStateKey: string;
}

/** Complete data-driven bundle for evaluating any level cleanly. */
export interface LevelDataBundle {
  readonly level: LevelDefinition;
  readonly actionTransitions: readonly ActionStateTransition[];
  readonly inspectTransitions?: readonly InspectStateTransition[];
  readonly stateCatalog: EraStateCatalog;
  readonly objectiveRules: readonly ObjectiveRule[];
}

/** Result returned by ObjectStateEngine state update operations. */
export interface ObjectStateUpdateOutput {
  objects: Record<WorldObjectId, WorldObject>;
  events: readonly ObjectStateChangedEvent[];
}

function cloneEraState(state: EraObjectState): EraObjectState {
  return { ...state };
}

function cloneWorldObject(obj: WorldObject): WorldObject {
  return {
    id: obj.id,
    name: obj.name,
    type: obj.type,
    position: { ...obj.position },
    interactionRadius: obj.interactionRadius,
    statesByEra: {
      PAST: cloneEraState(obj.statesByEra.PAST),
      PRESENT: cloneEraState(obj.statesByEra.PRESENT),
      FUTURE: cloneEraState(obj.statesByEra.FUTURE),
    },
  };
}

/** Deep-clones a WorldObject record without mutating the source definition. */
export function cloneObjectsMap(
  objects: Readonly<Record<WorldObjectId, WorldObject>>,
): Record<WorldObjectId, WorldObject> {
  const result: Record<WorldObjectId, WorldObject> = {};
  for (const [id, obj] of Object.entries(objects)) {
    result[id] = cloneWorldObject(obj);
  }
  return result;
}

/** Builds initial mutable-safe WorldObject snapshot from a LevelDefinition. */
export function createInitialObjectsFromLevel(
  level: LevelDefinition,
): Record<WorldObjectId, WorldObject> {
  const result: Record<WorldObjectId, WorldObject> = {};
  for (const obj of level.objects) {
    result[obj.id] = cloneWorldObject(obj);
  }
  return result;
}

/**
 * Pure domain engine evaluating direct object mutations and cross-era CausalRules.
 * Owns or shares an instance-scoped clock and EventMetadataFactory.
 */
export class ObjectStateEngine {
  private readonly clock: LogicClock;
  private readonly metadata: EventMetadataFactory;

  constructor(
    options: LogicEngineOptions = {},
    metadataFactory?: EventMetadataFactory,
  ) {
    this.clock = options.clock ?? createStepClock();
    this.metadata =
      metadataFactory ??
      options.metadata ??
      createEventMetadataFactory(this.clock);
  }

  /** Applies a Chrono Core action (EXTRACT_TIME / TRANSFER_TIME) and propagates CausalRules. */
  applyChronoAction(
    objects: Readonly<Record<WorldObjectId, WorldObject>>,
    bundle: LevelDataBundle,
    action: ChronoActionType,
    era: TimelineEra,
    targetObjectId: WorldObjectId,
  ): ObjectStateUpdateOutput {
    const nextObjects = cloneObjectsMap(objects);
    const events: ObjectStateChangedEvent[] = [];

    const transition = bundle.actionTransitions.find(
      (entry) =>
        entry.objectId === targetObjectId &&
        entry.era === era &&
        entry.action === action,
    );

    if (transition) {
      const directEvent = this.setObjectEraState(
        nextObjects,
        bundle.stateCatalog,
        transition.objectId,
        transition.era,
        transition.nextStateKey,
        true,
      );
      if (directEvent) {
        events.push(directEvent);
      }
    }

    const causalEvents = this.propagateCausalRules(
      nextObjects,
      bundle.level.causalRules,
      bundle.stateCatalog,
      bundle.actionTransitions,
      bundle.inspectTransitions,
    );
    events.push(...causalEvents);

    return {
      objects: nextObjects,
      events,
    };
  }

  /** Transitions a Chrono Anchor to ACTIVE in the given era and propagates CausalRules. */
  applyAnchorActivation(
    objects: Readonly<Record<WorldObjectId, WorldObject>>,
    bundle: LevelDataBundle,
    anchorObjectId: WorldObjectId,
    era: TimelineEra,
  ): ObjectStateUpdateOutput {
    const nextObjects = cloneObjectsMap(objects);
    const events: ObjectStateChangedEvent[] = [];

    const directEvent = this.setObjectEraState(
      nextObjects,
      bundle.stateCatalog,
      anchorObjectId,
      era,
      'ACTIVE',
      true,
    );
    if (directEvent) {
      events.push(directEvent);
    }

    const causalEvents = this.propagateCausalRules(
      nextObjects,
      bundle.level.causalRules,
      bundle.stateCatalog,
      bundle.actionTransitions,
      bundle.inspectTransitions,
    );
    events.push(...causalEvents);

    return {
      objects: nextObjects,
      events,
    };
  }

  /**
   * Transitions an inspectable clue object in `era` when matching an `InspectStateTransition`,
   * emitting OBJECT_STATE_CHANGED and propagating any dependent CausalRules.
   */
  applyInspectTransition(
    objects: Readonly<Record<WorldObjectId, WorldObject>>,
    bundle: LevelDataBundle,
    era: TimelineEra,
    targetObjectId: WorldObjectId,
    completedObjectiveIds: readonly string[] = [],
  ): ObjectStateUpdateOutput {
    const transition = bundle.inspectTransitions?.find(
      (entry) =>
        entry.objectId === targetObjectId &&
        entry.era === era &&
        (!entry.requiredObjectiveIds ||
          entry.requiredObjectiveIds.every((reqId) =>
            completedObjectiveIds.includes(reqId),
          )),
    );

    if (!transition) {
      return {
        objects: cloneObjectsMap(objects),
        events: [],
      };
    }

    const nextObjects = cloneObjectsMap(objects);
    const events: ObjectStateChangedEvent[] = [];

    const directEvent = this.setObjectEraState(
      nextObjects,
      bundle.stateCatalog,
      transition.objectId,
      transition.era,
      transition.nextStateKey,
      true,
    );
    if (directEvent) {
      events.push(directEvent);
    }

    const causalEvents = this.propagateCausalRules(
      nextObjects,
      bundle.level.causalRules,
      bundle.stateCatalog,
      bundle.actionTransitions,
      bundle.inspectTransitions,
    );
    events.push(...causalEvents);

    return {
      objects: nextObjects,
      events,
    };
  }

  /**
   * Recomputes all object states across PAST, PRESENT, and FUTURE strictly from
   * baseline LevelDefinition.objects, recorded events, and CausalRules.
   */
  recomputeObjectsFromEvents(
    bundle: LevelDataBundle,
    events: readonly GameEvent[],
  ): Record<WorldObjectId, WorldObject> {
    const nextObjects = createInitialObjectsFromLevel(bundle.level);

    // Evaluate any baseline causal rules first
    this.propagateCausalRules(
      nextObjects,
      bundle.level.causalRules,
      bundle.stateCatalog,
      bundle.actionTransitions,
      bundle.inspectTransitions,
    );

    for (const event of events) {
      if (event.type === 'CHRONO_ACTION') {
        const transition = bundle.actionTransitions.find(
          (entry) =>
            entry.objectId === event.targetObjectId &&
            entry.era === event.era &&
            entry.action === event.action,
        );
        if (transition) {
          this.setObjectEraState(
            nextObjects,
            bundle.stateCatalog,
            transition.objectId,
            transition.era,
            transition.nextStateKey,
            true,
          );
          this.propagateCausalRules(
            nextObjects,
            bundle.level.causalRules,
            bundle.stateCatalog,
            bundle.actionTransitions,
            bundle.inspectTransitions,
          );
        }
      } else if (
        event.type === 'OBJECT_STATE_CHANGED' &&
        event.causedByAction &&
        (event.nextState.anchorState === 'ACTIVE' ||
          Boolean(
            bundle.inspectTransitions?.some(
              (entry) =>
                entry.objectId === event.objectId &&
                entry.era === event.era &&
                entry.nextStateKey === event.nextState.stateKey,
            ),
          ))
      ) {
        this.setObjectEraState(
          nextObjects,
          bundle.stateCatalog,
          event.objectId,
          event.era,
          event.nextState.stateKey,
          true,
        );
        this.propagateCausalRules(
          nextObjects,
          bundle.level.causalRules,
          bundle.stateCatalog,
          bundle.actionTransitions,
          bundle.inspectTransitions,
        );
      }
    }

    return nextObjects;
  }

  private propagateCausalRules(
    objects: Record<WorldObjectId, WorldObject>,
    causalRules: readonly CausalRule[],
    stateCatalog: EraStateCatalog,
    actionTransitions: readonly ActionStateTransition[] = [],
    inspectTransitions: readonly InspectStateTransition[] = [],
  ): ObjectStateChangedEvent[] {
    const emitted: ObjectStateChangedEvent[] = [];
    const maxPasses = Math.max(1, causalRules.length + 1);

    const protectedKeysByTarget = new Map<string, Set<string>>();
    for (const t of [...actionTransitions, ...inspectTransitions]) {
      const key = `${t.objectId}:${t.era}`;
      let set = protectedKeysByTarget.get(key);
      if (!set) {
        set = new Set<string>();
        protectedKeysByTarget.set(key, set);
      }
      set.add(t.nextStateKey);
    }

    for (let pass = 0; pass < maxPasses; pass += 1) {
      let anyChanged = false;

      for (const rule of causalRules) {
        const triggerObj = objects[rule.triggerObjectId];
        if (!triggerObj) {
          continue;
        }
        const triggerState = triggerObj.statesByEra[rule.triggerEra];
        if (triggerState.stateKey !== rule.requiredStateKey) {
          continue;
        }

        const currentTargetKey =
          objects[rule.targetObjectId]?.statesByEra[rule.targetEra]?.stateKey;
        const protectedSet = protectedKeysByTarget.get(
          `${rule.targetObjectId}:${rule.targetEra}`,
        );
        if (
          currentTargetKey &&
          protectedSet?.has(currentTargetKey) &&
          rule.nextStateKey !== currentTargetKey
        ) {
          continue;
        }

        const event = this.setObjectEraState(
          objects,
          stateCatalog,
          rule.targetObjectId,
          rule.targetEra,
          rule.nextStateKey,
          false,
        );
        if (event) {
          emitted.push(event);
          anyChanged = true;
        }
      }

      if (!anyChanged) {
        break;
      }
    }

    return emitted;
  }

  private setObjectEraState(
    objects: Record<WorldObjectId, WorldObject>,
    stateCatalog: EraStateCatalog,
    objectId: WorldObjectId,
    era: TimelineEra,
    nextStateKey: string,
    causedByAction: boolean,
  ): ObjectStateChangedEvent | null {
    const targetObj = objects[objectId];
    if (!targetObj) {
      return null;
    }

    const currentEraState = targetObj.statesByEra[era];
    if (currentEraState.stateKey === nextStateKey) {
      return null;
    }

    const template = stateCatalog[objectId]?.[era]?.[nextStateKey];
    const resolvedNextState: EraObjectState = template
      ? cloneEraState(template)
      : {
          ...currentEraState,
          stateKey: nextStateKey,
        };

    targetObj.statesByEra = {
      ...targetObj.statesByEra,
      [era]: resolvedNextState,
    };

    return {
      type: 'OBJECT_STATE_CHANGED',
      metadata: this.metadata.next('obj'),
      objectId,
      era,
      previousStateKey: currentEraState.stateKey,
      nextState: cloneEraState(resolvedNextState),
      causedByAction,
    };
  }
}
