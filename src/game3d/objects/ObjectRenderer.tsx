import { memo, useMemo } from 'react';
import type {
  EnergyWellDefinition,
  EraObjectState,
  WorldObject,
} from '../../shared';
import { useGameSelector } from '../bridge';
import { CONTROLS } from '../config/controls';
import {
  DEFAULT_QUALITY_TIER,
  type QualityTier,
} from '../config/quality';
import { getLevelVisualDef } from '../levels';
import {
  getKnownLevelObjects,
  getSafeWorldPosition,
  getSafeTimelineEra,
  isFiniteWorldPosition,
} from '../systems/stateValidation';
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
  quality?: QualityTier;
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
  quality = DEFAULT_QUALITY_TIER,
}: ObjectRendererProps) {
  const levelId = useGameSelector((s) => s?.level?.levelId ?? null);
  const visualDef = getLevelVisualDef(levelId);
  const objects = useGameSelector((s) => s?.level?.objects ?? null);
  const energyWells = useGameSelector((s) => s?.level?.energyWells ?? null);
  const activeEra = getSafeTimelineEra(
    useGameSelector((s) => s?.timeline?.activeEra),
  );
  const nearbyObjectId = useGameSelector((s) => s?.player?.nearbyObjectId ?? null);
  const highlightedObjectId = useGameSelector(
    (s) => s?.tutorial?.highlightedObjectId ?? null,
  );
  const effectiveFocusedId = focusedId !== undefined ? focusedId : nearbyObjectId;

  const objectList = useMemo(
    () => Object.values(getKnownLevelObjects(objects, visualDef)),
    [objects, visualDef],
  );

  const visibleWells = useMemo(
    () =>
      Array.isArray(energyWells)
        ? energyWells.flatMap((well) => {
            const visualObject = visualDef.objects.find(
              (object) => object.id === well?.id && object.type === 'ENERGY_WELL',
            );
            if (
              !visualObject ||
              well.era !== activeEra ||
              well.consumed ||
              !isFiniteWorldPosition(well.position)
            ) {
              return [];
            }
            return [
              {
                ...well,
                position: getSafeWorldPosition(
                  well.position,
                  visualObject.position,
                  visualDef.bounds,
                ),
              },
            ];
          })
        : [],
    [energyWells, activeEra, visualDef],
  );
  const energyWellIds = useMemo(
    () =>
      new Set(
        Array.isArray(energyWells)
          ? energyWells
              .filter(
                (well) =>
                  well &&
                  visualDef.objects.some(
                    (object) =>
                      object.id === well.id && object.type === 'ENERGY_WELL',
                  ),
              )
              .map((well) => well.id)
          : [],
      ),
    [energyWells, visualDef],
  );

  if (!objects) {
    return null;
  }

  return (
    <group name="state-driven-object-renderer">
      {objectList.map((obj) => {
        const eraState = obj.statesByEra?.[activeEra];
        if (
          !eraState?.isVisible ||
          (obj.type === 'ENERGY_WELL' && energyWellIds.has(obj.id))
        ) {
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
                quality={quality}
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
                quality={quality}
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
                quality={quality}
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
