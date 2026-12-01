/**
 * Pure TypeScript Chrono Core energy and time-charge manager.
 * Enforces MVP rules: 100 max energy, 25 extract, 25 transfer, 1 held charge,
 * and +50 Chrono Energy well pickups. Validates everything before deducting energy.
 */

import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_EXTRACT_COST,
  CHRONO_MAX_HELD_CHARGES,
  CHRONO_TRANSFER_COST,
  DEFAULT_INTERACTION_RADIUS,
} from '../../shared';
import type {
  ChronoActionEvent,
  ChronoActionFailure,
  ChronoActionFailureReason,
  ChronoActionRequest,
  ChronoActionResult,
  ChronoActionSuccess,
  ChronoCoreState,
  EnergyWellCollectedEvent,
  EnergyWellDefinition,
  GameEvent,
  TimeCharge,
  TimelineEra,
  WorldObject,
  WorldObjectId,
  WorldPosition,
} from '../../shared';
import {
  createEventMetadataFactory,
  createStepClock,
  type EventMetadataFactory,
  type LogicClock,
} from '../common/clock';
import {
  createRejectionData,
  getRejectionMessage,
  type LogicRejectionCode,
  type RejectionData,
} from '../common/errors';
import type { LogicEngineOptions } from '../common/options';

/** Result returned by ChronoCoreSystem.executeChronoAction. */
export interface ChronoExecutionOutput {
  chronoCore: ChronoCoreState;
  result: ChronoActionResult;
  events: readonly GameEvent[];
  rejectedReason?: LogicRejectionCode;
}

/** Result returned by ChronoCoreSystem.collectEnergyWell. */
export interface EnergyWellCollectionOutput {
  chronoCore: ChronoCoreState;
  energyWells: readonly EnergyWellDefinition[];
  events: readonly GameEvent[];
  data?: RejectionData;
  rejectedReason?: LogicRejectionCode;
}

/** Creates a plain JSON-serializable initial ChronoCoreState. */
export function createInitialChronoCoreState(
  startingEnergy: number = CHRONO_CORE_MAX_ENERGY,
  maxEnergy: number = CHRONO_CORE_MAX_ENERGY,
): ChronoCoreState {
  const clampedEnergy = Math.max(0, Math.min(maxEnergy, startingEnergy));
  return {
    currentEnergy: clampedEnergy,
    maxEnergy,
    heldCharge: null,
    maxHeldCharges: CHRONO_MAX_HELD_CHARGES,
  };
}

function calculateDistance3D(a: WorldPosition, b: WorldPosition): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Pure domain manager for Chrono Core Extract/Transfer actions and Energy Wells.
 * Owns its own per-instance clock and event metadata sequence.
 */
export class ChronoCoreSystem {
  private readonly clock: LogicClock;
  private readonly metadata: EventMetadataFactory;
  private readonly enforceInteractionRange: boolean;

  constructor(
    options: LogicEngineOptions = {},
    metadataFactory?: EventMetadataFactory,
  ) {
    this.clock = options.clock ?? createStepClock();
    this.metadata =
      metadataFactory ??
      options.metadata ??
      createEventMetadataFactory(this.clock);
    this.enforceInteractionRange = options.enforceInteractionRange ?? true;
  }

  /**
   * Validates and executes an EXTRACT_TIME or TRANSFER_TIME request.
   * Never deducts energy or modifies heldCharge when validation fails.
   */
  executeChronoAction(
    chronoCore: ChronoCoreState,
    activeEra: TimelineEra,
    objects: Readonly<Record<WorldObjectId, WorldObject>>,
    request: ChronoActionRequest,
  ): ChronoExecutionOutput {
    if (request.era !== activeEra) {
      return this.failChronoAction(chronoCore, request, 'WRONG_TIMELINE');
    }

    const targetObject = objects[request.targetObjectId];
    if (!targetObject) {
      return this.failChronoAction(chronoCore, request, 'OBJECT_NOT_FOUND');
    }

    const eraState = targetObject.statesByEra[activeEra];

    if (request.action === 'EXTRACT_TIME') {
      if (
        !eraState.isVisible ||
        !eraState.canExtractTime ||
        eraState.extractableEssence === null
      ) {
        return this.failChronoAction(chronoCore, request, 'OBJECT_NOT_ELIGIBLE');
      }

      const currentHeldCount = chronoCore.heldCharge === null ? 0 : 1;
      if (currentHeldCount >= chronoCore.maxHeldCharges) {
        return this.failChronoAction(chronoCore, request, 'CHARGE_SLOT_FULL');
      }

      if (chronoCore.currentEnergy < CHRONO_EXTRACT_COST) {
        return this.failChronoAction(chronoCore, request, 'INSUFFICIENT_ENERGY');
      }

      const eventMeta = this.metadata.next('chrono');
      const remainingEnergy = chronoCore.currentEnergy - CHRONO_EXTRACT_COST;
      const newCharge: TimeCharge = {
        essence: eraState.extractableEssence,
        sourceObjectId: request.targetObjectId,
        extractedFromEra: activeEra,
        extractedAtMs: eventMeta.timestampMs,
      };
      const nextChronoCore: ChronoCoreState = {
        currentEnergy: remainingEnergy,
        maxEnergy: chronoCore.maxEnergy,
        heldCharge: newCharge,
        maxHeldCharges: chronoCore.maxHeldCharges,
      };

      const summary = `Extracted ${eraState.extractableEssence} from ${targetObject.name} in ${activeEra}.`;
      const success: ChronoActionSuccess = {
        success: true,
        action: 'EXTRACT_TIME',
        targetObjectId: request.targetObjectId,
        era: activeEra,
        energySpent: CHRONO_EXTRACT_COST,
        remainingEnergy,
        transferredEssence: eraState.extractableEssence,
        message: summary,
      };
      const event: ChronoActionEvent = {
        type: 'CHRONO_ACTION',
        metadata: eventMeta,
        action: 'EXTRACT_TIME',
        era: activeEra,
        targetObjectId: request.targetObjectId,
        essence: eraState.extractableEssence,
        energySpent: CHRONO_EXTRACT_COST,
        remainingEnergy,
        summary,
      };

      return {
        chronoCore: nextChronoCore,
        result: success,
        events: [event],
      };
    }

    // TRANSFER_TIME
    if (
      !eraState.isVisible ||
      !eraState.canReceiveTime ||
      eraState.acceptedEssence === null
    ) {
      return this.failChronoAction(chronoCore, request, 'OBJECT_NOT_ELIGIBLE');
    }

    if (chronoCore.heldCharge === null) {
      return this.failChronoAction(chronoCore, request, 'NO_HELD_CHARGE');
    }

    if (chronoCore.heldCharge.essence !== eraState.acceptedEssence) {
      return this.failChronoAction(chronoCore, request, 'INCOMPATIBLE_ESSENCE');
    }

    if (chronoCore.currentEnergy < CHRONO_TRANSFER_COST) {
      return this.failChronoAction(chronoCore, request, 'INSUFFICIENT_ENERGY');
    }

    const eventMeta = this.metadata.next('chrono');
    const remainingEnergy = chronoCore.currentEnergy - CHRONO_TRANSFER_COST;
    const transferredEssence = chronoCore.heldCharge.essence;
    const nextChronoCore: ChronoCoreState = {
      currentEnergy: remainingEnergy,
      maxEnergy: chronoCore.maxEnergy,
      heldCharge: null,
      maxHeldCharges: chronoCore.maxHeldCharges,
    };

    const summary = `Transferred ${transferredEssence} into ${targetObject.name} in ${activeEra}.`;
    const success: ChronoActionSuccess = {
      success: true,
      action: 'TRANSFER_TIME',
      targetObjectId: request.targetObjectId,
      era: activeEra,
      energySpent: CHRONO_TRANSFER_COST,
      remainingEnergy,
      transferredEssence,
      message: summary,
    };
    const event: ChronoActionEvent = {
      type: 'CHRONO_ACTION',
      metadata: eventMeta,
      action: 'TRANSFER_TIME',
      era: activeEra,
      targetObjectId: request.targetObjectId,
      essence: transferredEssence,
      energySpent: CHRONO_TRANSFER_COST,
      remainingEnergy,
      summary,
    };

    return {
      chronoCore: nextChronoCore,
      result: success,
      events: [event],
    };
  }

  /**
   * Validates and collects a Chrono Energy well pickup (+50 clamped to maxEnergy).
   * Respects the engine-level `enforceInteractionRange` option.
   */
  collectEnergyWell(
    chronoCore: ChronoCoreState,
    energyWells: readonly EnergyWellDefinition[],
    energyWellId: string,
    activeEra: TimelineEra,
    playerPosition: WorldPosition,
    completedObjectiveIds: readonly string[] = [],
    interactionRadius: number = DEFAULT_INTERACTION_RADIUS,
  ): EnergyWellCollectionOutput {
    const wellIndex = energyWells.findIndex((well) => well.id === energyWellId);
    const targetWell = wellIndex >= 0 ? energyWells[wellIndex] : undefined;

    if (!targetWell) {
      return this.failWellCollection(
        chronoCore,
        energyWells,
        'ENERGY_WELL_NOT_FOUND',
      );
    }

    if (targetWell.consumed) {
      return this.failWellCollection(
        chronoCore,
        energyWells,
        'ENERGY_WELL_ALREADY_CONSUMED',
      );
    }

    if (targetWell.era !== activeEra) {
      return this.failWellCollection(
        chronoCore,
        energyWells,
        'ENERGY_WELL_WRONG_ERA',
      );
    }

    if (
      targetWell.unlockRequirementObjectiveId !== undefined &&
      !completedObjectiveIds.includes(targetWell.unlockRequirementObjectiveId)
    ) {
      return this.failWellCollection(
        chronoCore,
        energyWells,
        'ENERGY_WELL_LOCKED',
      );
    }

    if (
      this.enforceInteractionRange &&
      calculateDistance3D(playerPosition, targetWell.position) > interactionRadius
    ) {
      return this.failWellCollection(
        chronoCore,
        energyWells,
        'ENERGY_WELL_OUT_OF_RANGE',
      );
    }

    const eventMeta = this.metadata.next('well');
    const remainingEnergy = Math.min(
      chronoCore.maxEnergy,
      chronoCore.currentEnergy + targetWell.rechargeAmount,
    );

    const nextChronoCore: ChronoCoreState = {
      currentEnergy: remainingEnergy,
      maxEnergy: chronoCore.maxEnergy,
      heldCharge: chronoCore.heldCharge ? { ...chronoCore.heldCharge } : null,
      maxHeldCharges: chronoCore.maxHeldCharges,
    };

    const nextWells = energyWells.map((well, idx) =>
      idx === wellIndex ? { ...well, consumed: true } : well,
    );

    const event: EnergyWellCollectedEvent = {
      type: 'ENERGY_WELL_COLLECTED',
      metadata: eventMeta,
      energyWellId: targetWell.id,
      era: activeEra,
      rechargeAmount: targetWell.rechargeAmount,
      remainingEnergy,
    };

    return {
      chronoCore: nextChronoCore,
      energyWells: nextWells,
      events: [event],
    };
  }

  private failChronoAction(
    chronoCore: ChronoCoreState,
    request: ChronoActionRequest,
    reason: ChronoActionFailureReason,
  ): ChronoExecutionOutput {
    const failure: ChronoActionFailure = {
      success: false,
      action: request.action,
      targetObjectId: request.targetObjectId,
      era: request.era,
      reason,
      message: getRejectionMessage(reason),
    };

    return {
      chronoCore,
      result: failure,
      events: [],
      rejectedReason: reason,
    };
  }

  private failWellCollection(
    chronoCore: ChronoCoreState,
    energyWells: readonly EnergyWellDefinition[],
    code: LogicRejectionCode,
  ): EnergyWellCollectionOutput {
    return {
      chronoCore,
      energyWells,
      events: [],
      data: createRejectionData(code),
      rejectedReason: code,
    };
  }
}
