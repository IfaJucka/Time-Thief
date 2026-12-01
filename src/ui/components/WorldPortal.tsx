import type { CSSProperties, KeyboardEvent } from 'react';
import type { SingleWorldProgress, WorldDefinition, WorldId } from '../../shared';
import { Button } from './Button';
import { LockBadge } from './LockBadge';
import type { LockBadgeStatus } from './LockBadge';
import { ProgressIndicator } from './ProgressIndicator';

export interface WorldPortalProps {
  world: WorldDefinition;
  progress: SingleWorldProgress;
  selected?: boolean;
  justUnlocked?: boolean;
  onSelect?: (world: WorldDefinition) => void;
  onEnterWorld?: (world: WorldDefinition) => void;
  onLockedAttempt?: (world: WorldDefinition) => void;
}

function renderPortalIllustration(worldId: WorldId, primary: string, secondary: string) {
  switch (worldId) {
    case 'world-1':
      return (
        <svg viewBox="0 0 240 130" className="dc-world-portal__svg" aria-hidden="true">
          <circle cx="120" cy="48" r="26" fill={primary} fillOpacity="0.24" />
          <path d="M18 118 L58 68 L94 118 Z" fill={secondary} fillOpacity="0.48" />
          <path d="M148 118 L184 62 L224 118 Z" fill={secondary} fillOpacity="0.42" />
          <path
            d="M92 114 L92 64 L106 64 L106 52 L134 52 L134 64 L148 64 L148 114 Z"
            fill="#171E32"
            stroke={primary}
            strokeWidth="1.6"
          />
          <path d="M40 104 Q120 82 200 104" stroke={primary} strokeWidth="2.4" fill="none" />
        </svg>
      );
    case 'world-2':
      return (
        <svg viewBox="0 0 240 130" className="dc-world-portal__svg" aria-hidden="true">
          <rect x="28" y="48" width="28" height="72" fill="#171E32" stroke={primary} strokeOpacity="0.5" />
          <rect x="64" y="30" width="34" height="90" fill="#171E32" stroke={secondary} strokeOpacity="0.6" />
          <rect x="108" y="42" width="38" height="78" fill="#171E32" stroke={primary} strokeOpacity="0.65" />
          <rect x="156" y="24" width="28" height="96" fill="#171E32" stroke={secondary} strokeOpacity="0.55" />
          <rect x="192" y="58" width="24" height="62" fill="#171E32" stroke={primary} strokeOpacity="0.4" />
          <path d="M16 98 L224 98" stroke={secondary} strokeWidth="2" strokeDasharray="8 6" />
        </svg>
      );
    case 'world-3':
      return (
        <svg viewBox="0 0 240 130" className="dc-world-portal__svg" aria-hidden="true">
          <path d="M64 12 L106 118 L76 118 Z" fill={secondary} fillOpacity="0.14" />
          <path d="M138 10 L176 118 L148 118 Z" fill={primary} fillOpacity="0.14" />
          <path d="M22 108 Q70 92 120 108 T218 108" stroke={secondary} strokeWidth="2" fill="none" />
          <path d="M68 112 V68 A52 52 0 0 1 172 68 V112" stroke={primary} strokeWidth="2" fill="#171E32" fillOpacity="0.72" />
          <circle cx="120" cy="74" r="14" fill={secondary} fillOpacity="0.32" stroke={secondary} strokeWidth="1.5" />
        </svg>
      );
    case 'world-4':
      return (
        <svg viewBox="0 0 240 130" className="dc-world-portal__svg" aria-hidden="true">
          <polygon points="36,88 86,74 96,86 46,98" fill={primary} fillOpacity="0.45" />
          <polygon points="146,64 202,52 210,64 154,76" fill={secondary} fillOpacity="0.45" />
          <circle cx="120" cy="64" r="32" stroke={primary} strokeWidth="1.8" fill="none" strokeDasharray="10 6" />
          <circle cx="120" cy="64" r="18" stroke={secondary} strokeWidth="2" fill="#171E32" fillOpacity="0.85" />
          <path d="M52 112 L120 82 L188 112" stroke={secondary} strokeWidth="1.6" fill="none" />
        </svg>
      );
    case 'world-5':
      return (
        <svg viewBox="0 0 240 130" className="dc-world-portal__svg" aria-hidden="true">
          <circle cx="120" cy="64" r="42" stroke={primary} strokeWidth="1.5" fill="none" strokeDasharray="6 6" />
          <circle cx="120" cy="64" r="28" stroke={secondary} strokeWidth="1.8" fill="none" />
          <path d="M120 36 V64 L138 74" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <polygon points="28,94 68,86 60,104 34,104" fill={primary} fillOpacity="0.42" />
          <polygon points="172,42 212,34 204,52 178,52" fill={secondary} fillOpacity="0.38" />
        </svg>
      );
  }
}

/**
 * Visually distinct time-portal representation for one of the five TIME THIEF worlds.
 */
export function WorldPortal({
  world,
  progress,
  selected = false,
  justUnlocked = false,
  onSelect,
  onEnterWorld,
  onLockedAttempt,
}: WorldPortalProps) {
  const isLocked = progress.status === 'LOCKED';
  const lockStatus: LockBadgeStatus =
    progress.status === 'COMPLETED'
      ? 'completed'
      : progress.status === 'UNLOCKED'
        ? 'unlocked'
        : 'locked';

  const startLevel = (world.worldNumber - 1) * 5 + 1;
  const endLevel = world.worldNumber * 5;

  const portalStyle = {
    '--dc-portal-primary': world.theme.primaryAccent,
    '--dc-portal-secondary': world.theme.secondaryAccent,
  } as CSSProperties;

  const handleSurfaceClick = () => {
    onSelect?.(world);
    if (isLocked) {
      onLockedAttempt?.(world);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleSurfaceClick();
    }
  };

  return (
    <article
      className={[
        'dc-world-portal',
        selected ? 'dc-world-portal--selected' : '',
        isLocked ? 'dc-world-portal--locked' : 'dc-world-portal--unlocked',
        justUnlocked ? 'dc-world-portal--unlocking' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={portalStyle}
      tabIndex={0}
      aria-label={`World ${world.worldNumber}: ${world.name}, ${progress.status.toLowerCase()}`}
      onClick={handleSurfaceClick}
      onKeyDown={handleKeyDown}
    >
      <div className="dc-world-portal__top">
        <span className="dc-eyebrow" style={{ color: world.theme.primaryAccent }}>
          World 0{world.worldNumber} · Levels {startLevel}–{endLevel}
        </span>
        <LockBadge status={lockStatus} />
      </div>

      <div className="dc-world-portal__viewport">
        <div className="dc-world-portal__ring" aria-hidden="true" />
        <div className="dc-world-portal__ring dc-world-portal__ring--inner" aria-hidden="true" />
        <div className="dc-world-portal__glow" aria-hidden="true" />
        {renderPortalIllustration(
          world.id,
          world.theme.primaryAccent,
          world.theme.secondaryAccent,
        )}
        {isLocked ? (
          <div className="dc-world-portal__veil" aria-hidden="true">
            <span className="dc-world-portal__veil-text">Timeline Sealed</span>
          </div>
        ) : null}
      </div>

      <div className="dc-world-portal__body">
        <h3 className="dc-heading dc-world-portal__title">{world.name}</h3>
        <p className="dc-world-portal__desc">{world.description}</p>

        {world.worldNumber === 5 ? (
          <div className="dc-world-portal__finale-tag">
            Final Destination · Confront Your Future Self (3 Endings)
          </div>
        ) : null}

        <div className="dc-world-portal__meta">
          <span className="dc-fragment-pill">
            <span
              className="dc-fragment-pill__dot"
              style={{
                backgroundColor: progress.chronoFragmentCollected
                  ? world.theme.primaryAccent
                  : 'var(--dc-silver-muted)',
              }}
              aria-hidden="true"
            />
            {world.chronoFragmentName}:{' '}
            {progress.chronoFragmentCollected ? 'Recovered' : 'Unrecovered'}
          </span>
          <span className="dc-world-portal__stars">
            {progress.starsEarned}/{progress.maxStars} Stars
          </span>
        </div>

        <ProgressIndicator
          label="World Completion"
          current={progress.completedLevelCount}
          total={progress.totalLevels}
          percentage={progress.completionPercentage}
          accentColor={world.theme.primaryAccent}
          compact
        />
      </div>

      <div className="dc-world-portal__footer">
        <Button
          variant={isLocked ? 'secondary' : 'primary'}
          size="md"
          fullWidth
          disabled={isLocked}
          onClick={(event) => {
            event.stopPropagation();
            if (isLocked) {
              onLockedAttempt?.(world);
              return;
            }
            onEnterWorld?.(world);
          }}
        >
          {isLocked ? 'Locked Portal' : 'Enter World'}
        </Button>
      </div>
    </article>
  );
}
