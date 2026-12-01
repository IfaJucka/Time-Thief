import type {
  LevelState,
  TimelineEra,
  WorldId,
  WorldObjectId,
} from '../../../shared';
import type { EraVisualConfig } from '../../config/worldConfigs';

export interface WorldKitProps {
  worldId: WorldId;
  era: TimelineEra;
  visualConfig: EraVisualConfig;
  level: LevelState;
  nearbyObjectId: WorldObjectId | null;
  highlightedObjectId: WorldObjectId | null;
}
