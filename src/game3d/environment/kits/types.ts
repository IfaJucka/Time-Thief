import type {
  LevelState,
  TimelineEra,
  WorldId,
} from '../../../shared';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { LevelVisualDef } from '../../levels';

export interface WorldKitProps {
  worldId: WorldId;
  era: TimelineEra;
  visualConfig: EraVisualConfig;
  level: LevelState;
  visualDef: LevelVisualDef;
}
