import { WorldBaseKit } from './WorldBaseKit';
import type { WorldKitProps } from './types';

export function World2Kit(props: WorldKitProps) {
  return <WorldBaseKit {...props} style="city" />;
}

export function World3Kit(props: WorldKitProps) {
  return <WorldBaseKit {...props} style="coral" />;
}

export function World4Kit(props: WorldKitProps) {
  return <WorldBaseKit {...props} style="future" />;
}

export function World5Kit(props: WorldKitProps) {
  return <WorldBaseKit {...props} style="void" />;
}
