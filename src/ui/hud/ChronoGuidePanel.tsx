import { useState } from 'react';
import type { BridgeCommandResponse, UIGameAdapter } from '../../bridge';
import type { TutorialState, TutorialStepId } from '../../shared';
import { Button, Modal, ProgressIndicator } from '../components';

const STEP_CONTROL_HINTS: Partial<Record<TutorialStepId, string>> = {
  INTRODUCTION: 'Move: WASD / Arrows · Guided Mode Active',
  INTRODUCE_CHRONO_CORE: 'Chrono Core: 100 Max · Extract/Transfer: 25 · Shift: 0',
  EXTRACT_TIME: 'Shortcut: E · Target: Mature Tree (1920)',
  TRANSFER_TIME: 'Shortcut: F · Target: Dormant Seed (1920)',
  TIMELINE_SWITCHING: 'Shortcut: 3 · Select FUTURE (2126)',
  DISCOVER_RESULT: 'Giant Root Bridge formed in FUTURE (2126)',
  CROSS_BRIDGE: 'Guided Traversal · East Bank Safe Landing',
  ACTIVATE_CHRONO_ANCHOR: 'Target: Chrono Anchor · FUTURE (2126)',
  TUTORIAL_COMPLETION: 'Mission Completed · Level 1 Cleared',
};

export interface ChronoGuidePanelProps {
  tutorial: TutorialState | null;
  uiAdapter?: UIGameAdapter;
  pending?: boolean;
  onAdvance?: (response?: BridgeCommandResponse) => void;
  onCrossBridge?: (response?: BridgeCommandResponse) => void;
  onSkip?: (response?: BridgeCommandResponse) => void;
}

/**
 * Companion instruction card for CHRONO GUIDE rendered strictly from `TutorialState`.
 * Never advances or invents tutorial steps locally.
 */
export function ChronoGuidePanel({
  tutorial,
  uiAdapter,
  pending = false,
  onAdvance,
  onCrossBridge,
  onSkip,
}: ChronoGuidePanelProps) {
  const [skipConfirmOpen, setSkipConfirmOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!tutorial || !tutorial.isActive || tutorial.isSkipped) {
    return null;
  }

  const progressPercent = Math.round(
    (tutorial.progressRatio > 0
      ? tutorial.progressRatio
      : tutorial.currentStepNumber / tutorial.totalSteps) * 100,
  );

  const highlightContinue = tutorial.highlightedUIControl === 'CONTINUE_BUTTON';
  const highlightCrossBridge = tutorial.highlightedUIControl === 'CROSS_BRIDGE_BUTTON';
  const showContinueButton =
    tutorial.requiredAction === 'CLICK_CONTINUE' ||
    tutorial.requiredAction === 'FINISH_TUTORIAL';
  const showCrossBridgeButton = tutorial.requiredAction === 'CROSS_BRIDGE';

  const handleContinueClick = () => {
    setLocalError(null);
    if (!uiAdapter) {
      setLocalError('UIGameAdapter is unavailable to advance the tutorial.');
      return;
    }
    const response = uiAdapter.advanceTutorial();
    if (!response.ok) {
      setLocalError(response.error.message);
      return;
    }
    onAdvance?.(response);
  };

  const handleCrossBridgeClick = () => {
    setLocalError(null);
    if (onCrossBridge && !uiAdapter) {
      onCrossBridge();
      return;
    }
    if (!uiAdapter) {
      setLocalError('UIGameAdapter is unavailable for Cross Bridge.');
      return;
    }
    // Dispatches through the supported UIGameAdapter tutorial progression command
    const response = uiAdapter.advanceTutorial();
    if (!response.ok) {
      setLocalError(response.error.message);
      return;
    }
    onCrossBridge?.(response);
  };

  const handleConfirmSkip = () => {
    setSkipConfirmOpen(false);
    setLocalError(null);
    if (!uiAdapter) {
      setLocalError('UIGameAdapter is unavailable to skip the tutorial.');
      return;
    }
    const response = uiAdapter.skipTutorial();
    if (!response.ok) {
      setLocalError(response.error.message);
      return;
    }
    onSkip?.(response);
  };

  const feedbackText = tutorial.feedbackMessage ?? localError;
  const stepHint = STEP_CONTROL_HINTS[tutorial.currentStepId];

  return (
    <>
      <aside
        className="dc-hud-panel dc-chrono-guide"
        aria-label={`Chrono Guide Tutorial Step ${tutorial.currentStepNumber} of ${tutorial.totalSteps}`}
      >
        <div className="dc-chrono-guide__header">
          <div className="dc-chrono-guide__identity">
            <div className="dc-chrono-guide__avatar" aria-hidden="true">
              <div className="dc-chrono-guide__halo" />
              <svg viewBox="0 0 64 64" className="dc-chrono-guide__svg">
                <circle
                  cx="32"
                  cy="32"
                  r="27"
                  fill="#10131C"
                  stroke="#D6A84F"
                  strokeWidth="1.6"
                  strokeOpacity="0.7"
                />
                <path
                  d="M19 52 C20 38 24 31 32 31 C40 31 44 38 45 52 Z"
                  fill="#171E32"
                  stroke="#D6A84F"
                  strokeWidth="1.4"
                />
                <path
                  d="M23 26 C23 17 27 12 32 12 C37 12 41 17 41 26 C38 29 26 29 23 26 Z"
                  fill="#1D263F"
                  stroke="#42D9D0"
                  strokeWidth="1.4"
                />
                <polygon
                  points="32,35 37,42 32,49 27,42"
                  fill="#42D9D0"
                  fillOpacity="0.88"
                />
                <circle cx="32" cy="21" r="2.2" fill="#D6A84F" />
              </svg>
            </div>

            <div>
              <div className="dc-eyebrow">Temporal Companion</div>
              <h2 className="dc-chrono-guide__name">CHRONO GUIDE</h2>
            </div>
          </div>

          <span className="dc-chrono-guide__step-pill" aria-label={`Step ${tutorial.currentStepNumber} of ${tutorial.totalSteps}`}>
            {tutorial.currentStepNumber}/{tutorial.totalSteps}
          </span>
        </div>

        <ProgressIndicator
          label={`Step ${tutorial.currentStepNumber} of ${tutorial.totalSteps}`}
          current={tutorial.currentStepNumber}
          total={tutorial.totalSteps}
          percentage={progressPercent}
          compact
        />

        <div className="dc-chrono-guide__body">
          <h3 className="dc-chrono-guide__title">{tutorial.instructionTitle}</h3>
          <p className="dc-chrono-guide__dialogue">{tutorial.instructionMessage}</p>
          {stepHint ? (
            <div className="dc-chrono-guide__hint">{stepHint}</div>
          ) : null}
        </div>

        {feedbackText ? (
          <div role="alert" className="dc-guide-feedback">
            {feedbackText}
          </div>
        ) : null}

        <div className="dc-chrono-guide__actions">
          {showContinueButton ? (
            <Button
              variant="primary"
              size="sm"
              disabled={pending}
              className={highlightContinue ? 'dc-tutorial-highlight' : ''}
              onClick={handleContinueClick}
            >
              Continue
            </Button>
          ) : null}

          {showCrossBridgeButton ? (
            <Button
              variant="chrono"
              size="md"
              disabled={pending}
              className={`dc-cross-bridge-btn ${highlightCrossBridge ? 'dc-tutorial-highlight' : ''}`.trim()}
              onClick={handleCrossBridgeClick}
            >
              CROSS BRIDGE
            </Button>
          ) : null}

          {tutorial.canSkip && !tutorial.isCompleted ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => setSkipConfirmOpen(true)}
            >
              Skip Tutorial
            </Button>
          ) : null}
        </div>
      </aside>

      <Modal
        open={skipConfirmOpen}
        onClose={() => setSkipConfirmOpen(false)}
        title="Skip Guided Tutorial?"
        subtitle="You can replay the tutorial anytime from Settings or Level 1."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSkipConfirmOpen(false)}
            >
              Keep Learning
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirmSkip}
            >
              Skip Tutorial
            </Button>
          </>
        }
      >
        <p className="dc-subtitle">
          Skipping hands control over directly without waiting for remaining Chrono Guide steps.
        </p>
      </Modal>
    </>
  );
}
