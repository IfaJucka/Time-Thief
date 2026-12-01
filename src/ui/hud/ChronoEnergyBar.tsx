import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_EXTRACT_COST,
  CHRONO_TRANSFER_COST,
  TIMELINE_YEARS,
} from '../../shared';
import type { ChronoCoreState, TimeEssenceType } from '../../shared';

const ESSENCE_LABELS: Record<TimeEssenceType, string> = {
  GROWTH_TIME: 'Growth Time',
  MECHANICAL_TIME: 'Mechanical Time',
  ENERGY_TIME: 'Energy Time',
  TEMPORAL_ESSENCE: 'Temporal Essence',
};

export interface ChronoEnergyBarProps {
  chronoCore: ChronoCoreState | null;
  highlighted?: boolean;
  dimmed?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Displays live Chrono Core energy meter, low-energy warnings, action costs, and held TimeCharge slot.
 */
export function ChronoEnergyBar({
  chronoCore,
  highlighted = false,
  dimmed = false,
  compact = false,
  className = '',
}: ChronoEnergyBarProps) {
  const maxEnergy = chronoCore?.maxEnergy ?? CHRONO_CORE_MAX_ENERGY;
  const currentEnergy = chronoCore ? Math.max(0, Math.min(maxEnergy, chronoCore.currentEnergy)) : 0;
  const ratio = chronoCore && maxEnergy > 0 ? Math.round((currentEnergy / maxEnergy) * 100) : 0;

  const isLowEnergy =
    chronoCore !== null && currentEnergy < Math.min(CHRONO_EXTRACT_COST, CHRONO_TRANSFER_COST);
  const isMidEnergy =
    chronoCore !== null && !isLowEnergy && currentEnergy <= Math.round(maxEnergy * 0.5);

  const toneClass = isLowEnergy
    ? 'dc-energy-bar__fill--low'
    : isMidEnergy
      ? 'dc-energy-bar__fill--warn'
      : '';

  const heldCharge = chronoCore?.heldCharge ?? null;

  return (
    <section
      className={[
        'dc-hud-panel',
        'dc-energy-panel',
        compact ? 'dc-energy-panel--compact' : '',
        highlighted ? 'dc-tutorial-highlight' : '',
        dimmed && !highlighted ? 'dc-tutorial-dimmed' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="Chrono Core Energy"
    >
      <div className="dc-energy-panel__top">
        <span className="dc-eyebrow">Chrono Core</span>
        <span
          className={`dc-energy-panel__value ${isLowEnergy ? 'dc-energy-panel__value--low' : ''}`.trim()}
        >
          {chronoCore ? `${currentEnergy} / ${maxEnergy}` : `-- / ${CHRONO_CORE_MAX_ENERGY}`}
        </span>
      </div>

      <div
        className="dc-energy-bar__track"
        role="progressbar"
        aria-label="Chrono Energy"
        aria-valuemin={0}
        aria-valuemax={maxEnergy}
        aria-valuenow={chronoCore ? currentEnergy : 0}
        aria-valuetext={
          chronoCore
            ? `${currentEnergy} of ${maxEnergy} Chrono Energy remaining`
            : 'Chrono Core offline'
        }
      >
        <div
          className={`dc-energy-bar__fill ${toneClass}`.trim()}
          style={{ width: `${ratio}%` }}
        />
      </div>

      <div className="dc-energy-panel__footer">
        <span className="dc-charge-slot" aria-label="Held Time Charge">
          <span
            className={`dc-charge-slot__orb ${heldCharge ? 'dc-charge-slot__orb--filled' : ''}`.trim()}
            aria-hidden="true"
          />
          {heldCharge ? (
            <span>
              {ESSENCE_LABELS[heldCharge.essence]} ({TIMELINE_YEARS[heldCharge.extractedFromEra]})
            </span>
          ) : (
            <span>Charge Slot: Empty</span>
          )}
        </span>

        <span className="dc-energy-costs" aria-label="Chrono Action Costs">
          E: {CHRONO_EXTRACT_COST} · F: {CHRONO_TRANSFER_COST}
        </span>
      </div>
    </section>
  );
}
