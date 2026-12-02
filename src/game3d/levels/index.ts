import { MVP_LEVEL_ID } from '../../shared';
import type { LevelVisualDef } from './types';
import { level1, level2, level3, level4, level5 } from './world1';
import { level6, level7, level8, level9, level10 } from './world2';
import { level11, level12, level13, level14, level15 } from './world3';
import { level16, level17, level18, level19, level20 } from './world4';
import { level21, level22, level23, level24, level25 } from './world5';

export type {
  LevelTerrainFeature,
  LevelVisualBounds,
  LevelVisualCollider,
  LevelVisualDef,
  LevelVisualObject,
} from './types';
export { isInsideBounds } from './types';

export const LEVEL_VISUAL_DEFS: readonly LevelVisualDef[] = [
  level1,
  level2,
  level3,
  level4,
  level5,
  level6,
  level7,
  level8,
  level9,
  level10,
  level11,
  level12,
  level13,
  level14,
  level15,
  level16,
  level17,
  level18,
  level19,
  level20,
  level21,
  level22,
  level23,
  level24,
  level25,
];

const definitionsById = new Map(LEVEL_VISUAL_DEFS.map((def) => [def.id, def]));

export function getLevelVisualDef(levelId: string | null | undefined): LevelVisualDef {
  return definitionsById.get(levelId ?? '') ??
    definitionsById.get(MVP_LEVEL_ID)!;
}
