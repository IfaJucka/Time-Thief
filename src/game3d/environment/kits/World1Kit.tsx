import { Level1Kit } from './Level1Kit';
import { WorldBaseKit } from './WorldBaseKit';
import type { WorldKitProps } from './types';
import { isFiniteWorldPosition } from '../../systems/stateValidation';

export function World1Kit(props: WorldKitProps) {
  const layout = props.level?.layout;
  const hasValidLevel1Layout =
    layout &&
    isFiniteWorldPosition(layout.playerSpawn) &&
    isFiniteWorldPosition(layout.safeWestBankAnchor) &&
    isFiniteWorldPosition(layout.safeEastBankAnchor) &&
    Number.isFinite(layout.riverCenterX) &&
    Number.isFinite(layout.riverWidth) &&
    layout.riverWidth >= 0;

  return props.visualDef.levelNumber === 1 && hasValidLevel1Layout ? (
    <Level1Kit {...props} />
  ) : (
    <WorldBaseKit {...props} style="forest" />
  );
}
