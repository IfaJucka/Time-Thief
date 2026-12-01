import {
  CHRONO_EXTRACT_COST,
  CHRONO_TRANSFER_COST,
  DEFAULT_INTERACTION_RADIUS,
} from '../../shared';
import type {
  EnergyWellDefinition,
  GameSessionState,
  TutorialUIHighlightTarget,
  WorldObject,
  WorldObjectId,
  WorldPosition,
} from '../../shared';
import { Button } from '../components';

export interface InteractionPromptProps {
  sessionState: GameSessionState | null;
  highlightedControl?: TutorialUIHighlightTarget;
  pending?: boolean;
  onExtractTime: (objectId: WorldObjectId) => void;
  onTransferTime: (objectId: WorldObjectId) => void;
  onActivateAnchor: (objectId: WorldObjectId) => void;
  onCollectEnergyWell: (wellId: string) => void;
  onInspectObject: (objectId: WorldObjectId) => void;
}

function distanceBetween(a: WorldPosition, b: WorldPosition): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Contextual prompt rendered only when a nearby interactive object or energy well is available.
 */
export function InteractionPrompt({
  sessionState,
  highlightedControl = null,
  pending = false,
  onExtractTime,
  onTransferTime,
  onActivateAnchor,
  onCollectEnergyWell,
  onInspectObject,
}: InteractionPromptProps) {
  if (!sessionState || sessionState.screen === 'PAUSED') {
    return null;
  }

  const activeEra = sessionState.timeline.activeEra;
  const { chronoCore, player, level } = sessionState;
  const nearbyObject: WorldObject | null = player.nearbyObjectId
    ? level.objects[player.nearbyObjectId] ?? null
    : null;
  const eraState = nearbyObject ? nearbyObject.statesByEra[activeEra] : null;

  const nearbyWell: EnergyWellDefinition | null =
    level.energyWells.find(
      (well) =>
        !well.consumed &&
        well.era === activeEra &&
        distanceBetween(well.position, player.position) <= DEFAULT_INTERACTION_RADIUS,
    ) ?? null;

  const canExtract = Boolean(
    nearbyObject &&
      eraState &&
      eraState.isVisible &&
      eraState.canExtractTime &&
      chronoCore.heldCharge === null &&
      chronoCore.currentEnergy >= CHRONO_EXTRACT_COST,
  );

  const canTransfer = Boolean(
    nearbyObject &&
      eraState &&
      eraState.isVisible &&
      eraState.canReceiveTime &&
      chronoCore.heldCharge !== null &&
      chronoCore.currentEnergy >= CHRONO_TRANSFER_COST &&
      (!eraState.acceptedEssence ||
        eraState.acceptedEssence === chronoCore.heldCharge.essence),
  );

  const canActivateAnchor = Boolean(
    nearbyObject &&
      nearbyObject.type === 'CHRONO_ANCHOR' &&
      eraState &&
      eraState.isVisible &&
      eraState.anchorState !== 'ACTIVE',
  );

  const canInspect = Boolean(nearbyObject && eraState && eraState.isVisible);

  if (!canExtract && !canTransfer && !canActivateAnchor && !nearbyWell && !canInspect) {
    return null;
  }

  return (
    <div
      className="dc-hud-panel dc-interaction-prompt"
      role="region"
      aria-label="Nearby Interaction"
    >
      {nearbyObject ? (
        <div className="dc-interaction-prompt__target">
          <span className="dc-eyebrow">Nearby Object</span>
          <strong className="dc-interaction-prompt__name">{nearbyObject.name}</strong>
          {eraState ? (
            <span className="dc-interaction-prompt__state">{eraState.description}</span>
          ) : null}
        </div>
      ) : null}

      <div className="dc-interaction-prompt__actions">
        {canExtract && nearbyObject ? (
          <Button
            variant="primary"
            size="sm"
            disabled={pending}
            className={highlightedControl === 'EXTRACT_BUTTON' ? 'dc-tutorial-highlight' : ''}
            onClick={() => onExtractTime(nearbyObject.id)}
          >
            [E] Extract Time — {nearbyObject.name}
          </Button>
        ) : null}

        {canTransfer && nearbyObject ? (
          <Button
            variant="chrono"
            size="sm"
            disabled={pending}
            className={highlightedControl === 'TRANSFER_BUTTON' ? 'dc-tutorial-highlight' : ''}
            onClick={() => onTransferTime(nearbyObject.id)}
          >
            [F] Transfer Time — {nearbyObject.name}
          </Button>
        ) : null}

        {canActivateAnchor && nearbyObject ? (
          <Button
            variant="primary"
            size="sm"
            disabled={pending}
            className={highlightedControl === 'ACTIVATE_ANCHOR_BUTTON' ? 'dc-tutorial-highlight' : ''}
            onClick={() => onActivateAnchor(nearbyObject.id)}
          >
            Activate {nearbyObject.name}
          </Button>
        ) : null}

        {nearbyWell ? (
          <Button
            variant="chrono"
            size="sm"
            disabled={pending}
            onClick={() => onCollectEnergyWell(nearbyWell.id)}
          >
            Collect Energy Well (+{nearbyWell.rechargeAmount})
          </Button>
        ) : null}

        {canInspect && nearbyObject ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => onInspectObject(nearbyObject.id)}
          >
            Inspect {nearbyObject.name}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
