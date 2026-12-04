import { useEffect, useState } from 'react';
import type { ScenePerfSnapshot } from '../../game3d/systems/performanceMonitor';

function isPerfQueryEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return new URLSearchParams(window.location.search).get('perf') === '1';
  } catch {
    return false;
  }
}

/**
 * Optional diagnostic telemetry badge (visible only with `?perf=1` or toggled via `F3`).
 */
export function PerfTelemetryOverlay() {
  const [visible, setVisible] = useState<boolean>(() => isPerfQueryEnabled());
  const [snapshot, setSnapshot] = useState<ScenePerfSnapshot | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F3') {
        event.preventDefault();
        setVisible((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    const readPerf = () => {
      const perf = (
        window as unknown as { __TIME_THIEF_PERF__?: ScenePerfSnapshot }
      ).__TIME_THIEF_PERF__;
      if (perf) {
        setSnapshot({ ...perf });
      }
    };
    readPerf();
    const timer = window.setInterval(readPerf, 400);
    return () => window.clearInterval(timer);
  }, [visible]);

  if (!visible || !snapshot) {
    return null;
  }

  return (
    <aside
      data-testid="perf-telemetry-overlay"
      aria-label="Real-Time Graphics Telemetry"
      style={{
        position: 'fixed',
        left: '12px',
        bottom: '12px',
        zIndex: 55,
        pointerEvents: 'none',
        padding: '6px 10px',
        borderRadius: '8px',
        background: 'rgba(16, 19, 28, 0.86)',
        border: '1px solid rgba(66, 217, 208, 0.45)',
        color: '#C5CEDB',
        fontFamily: 'monospace',
        fontSize: '11px',
        lineHeight: 1.45,
      }}
    >
      <div>
        PERF [{snapshot.quality.toUpperCase()}] {snapshot.fps} FPS ({snapshot.avgFrameMs}ms avg / {snapshot.worstFrameMs}ms max)
      </div>
      <div>
        Calls: {snapshot.drawCalls} | Tris: {snapshot.triangles} | Geom: {snapshot.geometries} | Tex: {snapshot.textures}
      </div>
      <div>
        Level: {snapshot.levelId ?? 'none'} | Era: {snapshot.activeEra ?? 'none'}
      </div>
    </aside>
  );
}
