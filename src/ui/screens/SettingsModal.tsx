import { useEffect, useState } from 'react';
import type { UIGameAdapter } from '../../bridge';
import type { GameSettingsData } from '../../shared';
import { Button, Modal, Panel, SectionHeading } from '../components';

export const DEFAULT_GAME_SETTINGS: GameSettingsData = {
  soundVolume: 0.8,
  musicVolume: 0.7,
  muted: false,
  graphicsQuality: 'HIGH',
  cameraSensitivity: 0.6,
  showControlHints: true,
  tutorialReplayEnabled: true,
  highContrastUI: false,
};

const KEYBIND_REFERENCE = [
  { action: 'Move', keys: 'WASD / Arrows' },
  { action: 'Sprint / Jump', keys: 'Shift / Space' },
  { action: 'Camera Orbit / Zoom', keys: 'Drag / Scroll' },
  { action: 'Extract / Transfer', keys: 'E / F' },
  { action: 'Activate Anchor / Ending', keys: 'Enter' },
  { action: 'Shift Timeline', keys: '1 · 2 · 3' },
  { action: 'Pause Menu', keys: 'Esc' },
  { action: 'Fullscreen', keys: 'F11' },
] as const;

export interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: GameSettingsData;
  onChange: (nextSettings: GameSettingsData) => void;
  onResetDefaults?: () => void;
  uiAdapter?: UIGameAdapter;
}

/**
 * DARK CHRONO settings dialog aligned with the shared `GameSettingsData` contract.
 */
export function SettingsModal({
  open,
  onClose,
  settings,
  onChange,
  onResetDefaults,
  uiAdapter,
}: SettingsModalProps) {
  const [replayFeedback, setReplayFeedback] = useState<string | null>(null);
  const [replayIsError, setReplayIsError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => undefined);
    } else {
      void document.documentElement?.requestFullscreen?.().catch(() => undefined);
    }
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.highContrast = settings.highContrastUI ? 'true' : 'false';
    }
  }, [settings.highContrastUI]);

  const updateSetting = <K extends keyof GameSettingsData>(
    key: K,
    value: GameSettingsData[K],
  ) => {
    onChange({
      ...settings,
      [key]: value,
    });
  };

  const handleReset = () => {
    setReplayFeedback(null);
    setReplayIsError(false);
    if (onResetDefaults) {
      onResetDefaults();
      return;
    }
    onChange({ ...DEFAULT_GAME_SETTINGS });
  };

  const handleCloseModal = () => {
    setReplayFeedback(null);
    setReplayIsError(false);
    onClose();
  };

  const handleReplayTutorial = () => {
    setReplayFeedback(null);
    setReplayIsError(false);
    if (!uiAdapter) {
      setReplayIsError(true);
      setReplayFeedback('Tutorial replay requires an active game bridge session.');
      return;
    }

    const response = uiAdapter.replayTutorial();
    if (!response.ok) {
      setReplayIsError(true);
      setReplayFeedback(response.error.message);
      return;
    }

    setReplayFeedback('Tutorial sequence queued for replay.');
  };

  return (
    <Modal
      open={open}
      onClose={handleCloseModal}
      title="Settings"
      subtitle="Configure audio levels, graphics fidelity, camera feel, controls, and accessibility."
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            Reset Defaults
          </Button>
          <Button variant="primary" size="sm" onClick={handleCloseModal}>
            Done
          </Button>
        </>
      }
    >
      <div className="dc-settings-group">
        <Panel tone="inset" padding="md" accent="gold">
          <SectionHeading eyebrow="Audio" title="Sound & Music" />
          <div className="dc-settings-group" style={{ marginTop: '0.85rem' }}>
            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <label className="dc-settings-row__label" htmlFor="dc-setting-muted">
                  Mute All Audio
                </label>
                <span className="dc-settings-row__hint">
                  Silence sound effects and soundtrack immediately.
                </span>
              </div>
              <input
                id="dc-setting-muted"
                type="checkbox"
                className="dc-toggle"
                checked={settings.muted}
                onChange={(event) => updateSetting('muted', event.target.checked)}
              />
            </div>

            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <label className="dc-settings-row__label" htmlFor="dc-setting-sfx">
                  Sound Effects Volume ({Math.round(settings.soundVolume * 100)}%)
                </label>
                <span className="dc-settings-row__hint">
                  Timeline shift resonance, switches, and Chrono Core cues.
                </span>
              </div>
              <input
                id="dc-setting-sfx"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.soundVolume * 100)}
                disabled={settings.muted}
                aria-valuetext={`${Math.round(settings.soundVolume * 100)} percent`}
                className="dc-range"
                onChange={(event) =>
                  updateSetting('soundVolume', Number(event.target.value) / 100)
                }
              />
            </div>

            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <label className="dc-settings-row__label" htmlFor="dc-setting-music">
                  Music Volume ({Math.round(settings.musicVolume * 100)}%)
                </label>
                <span className="dc-settings-row__hint">
                  Adaptive ambient score across Past, Present, and Future.
                </span>
              </div>
              <input
                id="dc-setting-music"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.musicVolume * 100)}
                disabled={settings.muted}
                aria-valuetext={`${Math.round(settings.musicVolume * 100)} percent`}
                className="dc-range"
                onChange={(event) =>
                  updateSetting('musicVolume', Number(event.target.value) / 100)
                }
              />
            </div>
          </div>
        </Panel>

        <Panel tone="inset" padding="md" accent="cyan">
          <SectionHeading eyebrow="Visuals & Camera" title="Graphics & Sensitivity" />
          <div className="dc-settings-group" style={{ marginTop: '0.85rem' }}>
            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <label className="dc-settings-row__label" htmlFor="dc-setting-quality">
                  Graphics Quality
                </label>
                <span className="dc-settings-row__hint">
                  Adjusts shadow detail and temporal particle density.
                </span>
              </div>
              <select
                id="dc-setting-quality"
                className="dc-select"
                value={settings.graphicsQuality}
                onChange={(event) =>
                  updateSetting(
                    'graphicsQuality',
                    event.target.value as GameSettingsData['graphicsQuality'],
                  )
                }
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>

            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <label className="dc-settings-row__label" htmlFor="dc-setting-sensitivity">
                  Camera Sensitivity ({Math.round(settings.cameraSensitivity * 100)}%)
                </label>
                <span className="dc-settings-row__hint">
                  Controls third-person orbit responsiveness.
                </span>
              </div>
              <input
                id="dc-setting-sensitivity"
                type="range"
                min={10}
                max={100}
                value={Math.round(settings.cameraSensitivity * 100)}
                aria-valuetext={`${Math.round(settings.cameraSensitivity * 100)} percent`}
                className="dc-range"
                onChange={(event) =>
                  updateSetting('cameraSensitivity', Number(event.target.value) / 100)
                }
              />
            </div>
          </div>
        </Panel>

        <Panel tone="inset" padding="md" accent="purple">
          <SectionHeading eyebrow="Controls & Onboarding" title="Input & Tutorial" />
          <div className="dc-settings-group" style={{ marginTop: '0.85rem' }}>
            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <label className="dc-settings-row__label" htmlFor="dc-setting-hints">
                  Show Control Hints
                </label>
                <span className="dc-settings-row__hint">
                  Display contextual interaction prompts near puzzle objects.
                </span>
              </div>
              <input
                id="dc-setting-hints"
                type="checkbox"
                className="dc-toggle"
                checked={settings.showControlHints}
                onChange={(event) => updateSetting('showControlHints', event.target.checked)}
              />
            </div>

            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <label className="dc-settings-row__label" htmlFor="dc-setting-tutorial">
                  Tutorial Replay Enabled
                </label>
                <span className="dc-settings-row__hint">
                  Revisit Chrono Guide training cues in Level 1 (The Broken Bridge).
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                {uiAdapter ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!settings.tutorialReplayEnabled}
                    onClick={handleReplayTutorial}
                  >
                    Replay Tutorial
                  </Button>
                ) : null}
                <input
                  id="dc-setting-tutorial"
                  type="checkbox"
                  className="dc-toggle"
                  checked={settings.tutorialReplayEnabled}
                  onChange={(event) =>
                    updateSetting('tutorialReplayEnabled', event.target.checked)
                  }
                />
              </div>
            </div>

            <div className="dc-keybind-grid" aria-label="Control Bindings Reference">
              {KEYBIND_REFERENCE.map((item) => (
                <div key={item.action} className="dc-keybind-item">
                  <span>{item.action}</span>
                  <kbd className="dc-kbd">{item.keys}</kbd>
                </div>
              ))}
            </div>

            {replayFeedback ? (
              <div
                role={replayIsError ? 'alert' : 'status'}
                className={`dc-status-banner ${replayIsError ? 'dc-status-banner--error' : ''}`.trim()}
              >
                {replayFeedback}
              </div>
            ) : null}
          </div>
        </Panel>

        <Panel tone="inset" padding="md">
          <SectionHeading eyebrow="Accessibility" title="Visual Clarity & Motion" />
          <div className="dc-settings-group" style={{ marginTop: '0.85rem' }}>
            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <label className="dc-settings-row__label" htmlFor="dc-setting-contrast">
                  High Contrast UI
                </label>
                <span className="dc-settings-row__hint">
                  Increases text brightness, panel borders, and focus outlines across all screens.
                </span>
              </div>
              <input
                id="dc-setting-contrast"
                type="checkbox"
                className="dc-toggle"
                checked={settings.highContrastUI}
                onChange={(event) => updateSetting('highContrastUI', event.target.checked)}
              />
            </div>

            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <span className="dc-settings-row__label">Fullscreen Display</span>
                <span className="dc-settings-row__hint">
                  Toggle borderless fullscreen viewport for cinematic play.
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleToggleFullscreen}
              >
                {isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              </Button>
            </div>

            <div className="dc-settings-row">
              <div className="dc-settings-row__info">
                <span className="dc-settings-row__label">Reduced Motion</span>
                <span className="dc-settings-row__hint">
                  UI transitions and portal animations respect your OS prefers-reduced-motion setting automatically.
                </span>
              </div>
              <span className="dc-lock-badge dc-lock-badge--unlocked">OS Synced</span>
            </div>
          </div>
        </Panel>
      </div>
    </Modal>
  );
}
