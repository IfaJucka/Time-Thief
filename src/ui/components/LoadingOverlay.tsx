import { DARK_CHRONO_COLORS } from '../../shared';
import { Panel } from './Panel';

export interface LoadingOverlayProps {
  visible: boolean;
  levelNumber?: number;
  levelTitle?: string;
  worldName?: string;
}

/**
 * DARK CHRONO scene transition and shader compilation overlay.
 */
export function LoadingOverlay({
  visible,
  levelNumber,
  levelTitle,
  worldName,
}: LoadingOverlayProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Synchronizing Timeline Scene"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: '2rem',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(circle at center, rgba(23, 30, 50, 0.94) 0%, rgba(16, 19, 28, 0.98) 100%)',
        backdropFilter: 'blur(8px)',
        padding: '1.5rem',
      }}
    >
      <Panel tone="elevated" padding="lg" accent="cyan">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.75rem',
            minWidth: 'min(360px, 82vw)',
            textAlign: 'center',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              border: `3px solid ${DARK_CHRONO_COLORS.SECONDARY_BACKGROUND}`,
              borderTopColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
              borderRightColor: DARK_CHRONO_COLORS.ANTIQUE_GOLD,
              animation: 'dcPortalOrbit 1.1s linear infinite',
            }}
          />
          <div className="dc-eyebrow">
            {worldName ? worldName : 'Synchronizing Chrono Core'}
          </div>
          <h2 className="dc-display-title" style={{ fontSize: '1.35rem', margin: 0 }}>
            {levelNumber && levelTitle
              ? `Level ${levelNumber} — ${levelTitle}`
              : 'Aligning Timeline Streams...'}
          </h2>
          <p className="dc-subtitle" style={{ margin: 0 }}>
            Preparing terrain lighting, procedural PBR materials, and temporal acoustics.
          </p>
        </div>
      </Panel>
    </div>
  );
}
