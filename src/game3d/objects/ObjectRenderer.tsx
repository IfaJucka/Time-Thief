import { memo, useMemo } from 'react';
import type {
  EnergyWellDefinition,
  EraObjectState,
  WorldObject,
} from '../../shared';
import { useGameSelector } from '../bridge';
import { CONTROLS } from '../config/controls';
import {
  BridgeView,
  ChronoAnchorView,
  EnergyWellView,
  SeedPlotView,
  StateObjectView,
  TreeView,
  type ObjectVisualFlags,
} from './ObjectViews';

export interface ObjectRendererProps {
  focusedId?: string | null;
  hoveredId?: string | null;
  rejectedTarget?: { id: string; untilMs: number } | null;
  onHoverChange?: (id: string | null) => void;
  onInspectClick?: (id: string) => void;
}

function formatObjectHint(obj: WorldObject, eraState: EraObjectState): string | null {
  const parts: string[] = [];
  if (eraState.canExtractTime) {
    parts.push(`${CONTROLS.EXTRACT.label} Extract`);
  }
  if (eraState.canReceiveTime) {
    parts.push(`${CONTROLS.TRANSFER.label} Transfer`);
  }
  if (obj.type === 'CHRONO_ANCHOR') {
    parts.push(`${CONTROLS.ACTIVATE.label} Activate`);
  }
  if (parts.length === 0) {
    return null;
  }
  return parts.join(' / ');
}

function formatWellHint(well: EnergyWellDefinition): string {
  return `${CONTROLS.ACTIVATE.label} Collect (+${well.rechargeAmount})`;
}

/**
 * Data-driven 3D renderer iterating GameSessionState.level.objects & energyWells
 * for the active timeline era. Renders only objects where EraObjectState.isVisible === true.
 */
export const ObjectRenderer = memo(function ObjectRenderer({
  focusedId,
  hoveredId = null,
  rejectedTarget = null,
  onHoverChange,
  onInspectClick,
}: ObjectRendererProps) {
  const objects = useGameSelector((s) => s?.level.objects ?? null);
  const energyWells = useGameSelector((s) => s?.level.energyWells ?? null);
  const activeEra = useGameSelector((s) => s?.timeline.activeEra ?? 'PAST');
  const nearbyObjectId = useGameSelector((s) => s?.player.nearbyObjectId ?? null);
  const highlightedObjectId = useGameSelector(
    (s) => s?.tutorial?.highlightedObjectId ?? null,
  );
  const effectiveFocusedId = focusedId !== undefined ? focusedId : nearbyObjectId;

  const objectList = useMemo(
    () => (objects ? Object.values(objects) : []),
    [objects],
  );

  const visibleWells = useMemo(
    () =>
      energyWells
        ? energyWells.filter((well) => well.era === activeEra && !well.consumed)
        : [],
    [energyWells, activeEra],
  );
  const energyWellIds = useMemo(
    () => new Set(energyWells?.map((well) => well.id) ?? []),
    [energyWells],
  );

  if (!objects) {
    return null;
  }

  return (
    <group name="state-driven-object-renderer">
      {objectList.map((obj) => {
        const eraState = obj.statesByEra[activeEra];
        if (!eraState.isVisible || (obj.type === 'ENERGY_WELL' && energyWellIds.has(obj.id))) {
          return null;
        }

        const flags: ObjectVisualFlags = {
          isFocused: effectiveFocusedId === obj.id,
          isHovered: hoveredId === obj.id,
          isTutorialHighlighted: highlightedObjectId === obj.id,
          rejectedUntilMs:
            rejectedTarget && rejectedTarget.id === obj.id
              ? rejectedTarget.untilMs
              : 0,
          hintText: formatObjectHint(obj, eraState),
          onHoverChange,
          onInspectClick,
        };

        switch (obj.type) {
          case 'TREE':
            return (
              <TreeView
                key={obj.id}
                obj={obj}
                eraState={eraState}
                era={activeEra}
                flags={flags}
              />
            );
          case 'SEED':
            return (
              <SeedPlotView
                key={obj.id}
                obj={obj}
                eraState={eraState}
                era={activeEra}
                flags={flags}
              />
            );
          case 'BRIDGE':
            return (
              <BridgeView
                key={obj.id}
                obj={obj}
                eraState={eraState}
                era={activeEra}
                flags={flags}
              />
            );
          case 'CHRONO_ANCHOR':
            return (
              <ChronoAnchorView
                key={obj.id}
                obj={obj}
                eraState={eraState}
                era={activeEra}
                flags={flags}
              />
            );
          case 'ENERGY_WELL':
          case 'MECHANISM':
          case 'PLATFORM':
          case 'ENDING_PEDESTAL':
          case 'RIVER':
          case 'LANDMARK':
          default:
            return (
              <StateObjectView
                key={obj.id}
                obj={obj}
                eraState={eraState}
                flags={flags}
              />
            );
        }
      })}

      {visibleWells.map((well) => {
        const wellFlags: ObjectVisualFlags = {
          isFocused: effectiveFocusedId === well.id,
          isHovered: hoveredId === well.id,
          isTutorialHighlighted: highlightedObjectId === well.id,
          rejectedUntilMs:
            rejectedTarget && rejectedTarget.id === well.id
              ? rejectedTarget.untilMs
              : 0,
          hintText: formatWellHint(well),
          onHoverChange,
          onInspectClick,
        };
        return <EnergyWellView key={well.id} well={well} flags={wellFlags} />;
      })}
    </group>
  );
});
