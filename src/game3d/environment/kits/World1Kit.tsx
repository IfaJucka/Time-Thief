import { Level1Kit } from './Level1Kit';
import { WorldBaseKit } from './WorldBaseKit';
import type { WorldKitProps } from './types';

export function World1Kit(props: WorldKitProps) {
  return props.visualDef.levelNumber === 1 ? (
    <Level1Kit {...props} />
  ) : (
    <WorldBaseKit {...props} style="forest" />
  );
}
