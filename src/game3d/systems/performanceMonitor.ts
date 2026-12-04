import type { TimelineEra } from '../../shared';
import type { QualityTier } from '../config/quality';

export interface ScenePerfSnapshot {
  readonly fps: number;
  readonly avgFrameMs: number;
  readonly worstFrameMs: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly geometries: number;
  readonly textures: number;
  readonly quality: QualityTier;
  readonly levelId: string | null;
  readonly activeEra: TimelineEra | null;
  readonly updatedAtMs: number;
}

declare global {
  interface Window {
    __TIME_THIEF_PERF__?: ScenePerfSnapshot;
  }
}

export function publishScenePerfSnapshot(snapshot: ScenePerfSnapshot): void {
  if (typeof window !== 'undefined') {
    window.__TIME_THIEF_PERF__ = snapshot;
  }
}
