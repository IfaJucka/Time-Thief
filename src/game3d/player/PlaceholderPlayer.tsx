import { PlayerModel, type PlayerModelProps } from './PlayerModel';

export type PlaceholderPlayerProps = PlayerModelProps;

/**
 * Backwards-compatible wrapper around PlayerModel for fallback/preview scenes.
 */
export function PlaceholderPlayer(props: PlaceholderPlayerProps) {
  return <PlayerModel {...props} />;
}
