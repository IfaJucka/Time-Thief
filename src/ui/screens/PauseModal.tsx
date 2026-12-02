import { useState } from 'react';
import type { BridgeCommandResponse, UIGameAdapter } from '../../bridge';
import { TIMELINE_YEARS } from '../../shared';
import type { TimelineEra } from '../../shared';
import { Button, Modal, Panel } from '../components';

export interface PauseModalProps {
  open: boolean;
  levelTitle?: string;
  currentEra?: TimelineEra;
  uiAdapter?: UIGameAdapter;
  onResume?: (response?: BridgeCommandResponse) => void;
  onRestart?: (response?: BridgeCommandResponse) => void;
  onOpenSettings?: () => void;
  onReturnToMainMenu?: () => void;
}

/**
 * In-game pause dialog providing Resume, Restart Level, Settings, and Main Menu navigation.
 */
export function PauseModal({
  open,
  levelTitle = 'Level 1 — The Broken Bridge',
  currentEra = 'PRESENT',
  uiAdapter,
  onResume,
  onRestart,
  onOpenSettings,
  onReturnToMainMenu,
}: PauseModalProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleResume = () => {
    setErrorMessage(null);
    if (uiAdapter && uiAdapter.getSessionState() !== null) {
      const response = uiAdapter.setPaused(false);
      if (!response.ok) {
        setErrorMessage(response.error.message);
        return;
      }
      onResume?.(response);
      return;
    }
    onResume?.();
  };

  const handleRestart = () => {
    setErrorMessage(null);
    if (uiAdapter) {
      const response = uiAdapter.restartLevel();
      if (!response.ok) {
        setErrorMessage(response.error.message);
        return;
      }
      onRestart?.(response);
      return;
    }
    onRestart?.();
  };

  const handleOpenSettings = () => {
    setErrorMessage(null);
    onOpenSettings?.();
  };

  const handleReturnToMainMenu = () => {
    setErrorMessage(null);
    onReturnToMainMenu?.();
  };

  return (
    <Modal
      open={open}
      onClose={handleResume}
      title="Chrono Pause"
      subtitle={`${levelTitle} · ${currentEra} (${TIMELINE_YEARS[currentEra]})`}
      size="sm"
    >
      <div className="dc-settings-group">
        <Panel tone="inset" padding="sm" accent="cyan">
          <div className="dc-eyebrow">Simulation Suspended</div>
          <p className="dc-subtitle" style={{ marginTop: '0.25rem' }}>
            Timeline progression and Chrono Core decay are frozen while paused.
          </p>
        </Panel>

        <div className="dc-main-menu__actions">
          <Button variant="primary" size="lg" fullWidth onClick={handleResume}>
            Resume
          </Button>
          <Button variant="chrono" size="md" fullWidth onClick={handleRestart}>
            Restart Level
          </Button>
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onClick={handleOpenSettings}
            disabled={!onOpenSettings}
          >
            Settings
          </Button>
          <Button
            variant="danger"
            size="md"
            fullWidth
            onClick={handleReturnToMainMenu}
            disabled={!onReturnToMainMenu}
          >
            Return to Main Menu
          </Button>
        </div>

        {errorMessage ? (
          <div role="alert" className="dc-status-banner dc-status-banner--error">
            {errorMessage}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
