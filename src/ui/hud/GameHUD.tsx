import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { bindUIEventSink } from '../../bridge';
import type { BridgeCommandResponse, IGameBridge, UIGameAdapter } from '../../bridge';
import {
  CHRONO_EXTRACT_COST,
  CHRONO_TRANSFER_COST,
  TIMELINE_ERA_ORDER,
} from '../../shared';
import type {
  ChronoActionResult,
  EndingId,
  GameSessionState,
  LevelCompletionInfo,
  TimelineEra,
  WorldObjectId,
} from '../../shared';
import { Button } from '../components';
import { exportAndSaveProgress } from '../data/localSaveStorage';
import { EndingScreen } from '../screens/EndingScreen';
import { LevelCompletionScreen } from '../screens/LevelCompletionScreen';
import { ChronoEnergyBar } from './ChronoEnergyBar';
import { ChronoGuidePanel } from './ChronoGuidePanel';
import { InteractionPrompt } from './InteractionPrompt';
import { ObjectivePanel } from './ObjectivePanel';
import { TimelineSwitcher } from './TimelineSwitcher';

export interface GameHUDProps {
  bridge?: IGameBridge;
  uiAdapter?: UIGameAdapter;
  initialState?: GameSessionState | null;
  onPause?: () => void;
  onCrossBridge?: (response?: BridgeCommandResponse) => void;
  onLevelCompleted?: (completion: LevelCompletionInfo) => void;
  onContinueToNextLevel?: (nextLevelId: string, response?: BridgeCommandResponse) => void;
  onReturnToLevelSelect?: () => void;
  onReturnToWorldSelect?: () => void;
  onReturnToMainMenu?: () => void;
  showCompletionOverlay?: boolean;
  showSaveButton?: boolean;
  enableActionHotkeys?: boolean;
  enableEscapeHotkey?: boolean;
}

function areHudStatesEquivalent(
  prev: GameSessionState | null,
  next: GameSessionState | null,
): boolean {
  if (prev === next) return true;
  if (!prev || !next) return false;
  if (
    prev.level.energyWells.length > 0 ||
    next.level.energyWells.length > 0
  ) {
    return false;
  }
  return (
    prev.screen === next.screen &&
    prev.level.levelId === next.level.levelId &&
    prev.timeline.activeEra === next.timeline.activeEra &&
    prev.chronoCore.currentEnergy === next.chronoCore.currentEnergy &&
    prev.chronoCore.heldCharge?.essence === next.chronoCore.heldCharge?.essence &&
    prev.chronoCore.heldCharge?.sourceObjectId === next.chronoCore.heldCharge?.sourceObjectId &&
    prev.chronoCore.heldCharge?.extractedFromEra === next.chronoCore.heldCharge?.extractedFromEra &&
    prev.player.nearbyObjectId === next.player.nearbyObjectId &&
    prev.player.inspectedObjectId === next.player.inspectedObjectId &&
    prev.level.puzzle.status === next.level.puzzle.status &&
    prev.level.puzzle.futureRouteReady === next.level.puzzle.futureRouteReady &&
    prev.level.puzzle.objectives.every(
      (obj, idx) => obj.completed === next.level.puzzle.objectives[idx]?.completed,
    ) &&
    prev.tutorial?.currentStepNumber === next.tutorial?.currentStepNumber &&
    prev.tutorial?.isActive === next.tutorial?.isActive &&
    prev.tutorial?.isSkipped === next.tutorial?.isSkipped &&
    prev.tutorial?.feedbackMessage === next.tutorial?.feedbackMessage &&
    prev.completionInfo === next.completionInfo &&
    prev.worldProgress.levels[next.level.levelId]?.status ===
      next.worldProgress.levels[next.level.levelId]?.status
  );
}

/**
 * Full-screen DARK CHRONO Gameplay HUD overlay (`pointer-events: none` container,
 * `pointer-events: auto` strictly on interactive panels and Chrono Core controls).
 */
export const GameHUD = memo(function GameHUD({
  bridge,
  uiAdapter,
  initialState,
  onPause,
  onCrossBridge,
  onLevelCompleted,
  onContinueToNextLevel,
  onReturnToLevelSelect,
  onReturnToWorldSelect,
  onReturnToMainMenu,
  showCompletionOverlay = true,
  showSaveButton = true,
  enableActionHotkeys = true,
  enableEscapeHotkey = true,
}: GameHUDProps) {
  const [sessionState, setSessionState] = useState<GameSessionState | null>(
    () => initialState ?? bridge?.getState() ?? uiAdapter?.getSessionState() ?? null,
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [isActionPending, setIsActionPending] = useState(false);
  const pendingRef = useRef(false);
  const prevScreenRef = useRef<string | undefined>(sessionState?.screen);
  const prevLevelIdRef = useRef<string | undefined>(sessionState?.level.levelId);

  useEffect(() => {
    const nextScreen = sessionState?.screen;
    const nextLevelId = sessionState?.level.levelId;
    if (
      (prevScreenRef.current === 'PAUSED' && nextScreen === 'PLAYING') ||
      (prevLevelIdRef.current !== undefined && prevLevelIdRef.current !== nextLevelId)
    ) {
      setFeedbackMessage(null);
      setFeedbackIsError(false);
    }
    prevScreenRef.current = nextScreen;
    prevLevelIdRef.current = nextLevelId;
  }, [sessionState?.level.levelId, sessionState?.screen]);

  useEffect(() => {
    if (!feedbackMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setFeedbackMessage(null);
      setFeedbackIsError(false);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

  const syncSessionState = useCallback((nextState: GameSessionState | null) => {
    setSessionState((prevState) =>
      areHudStatesEquivalent(prevState, nextState) ? prevState : nextState,
    );
  }, []);

  useEffect(() => {
    if (!bridge && !uiAdapter && initialState !== undefined) {
      syncSessionState(initialState);
    }
  }, [bridge, initialState, syncSessionState, uiAdapter]);

  useEffect(() => {
    if (bridge) {
      return bindUIEventSink(bridge, {
        onStateUpdated(nextState) {
          syncSessionState(nextState);
        },
        onTimelineChanged(event) {
          setFeedbackIsError(false);
          setFeedbackMessage(
            `Timeline shifted to ${event.transition.toEra} (${event.transition.toYear}).`,
          );
        },
        onChronoAction(event) {
          setFeedbackIsError(false);
          setFeedbackMessage(event.summary);
        },
        onEnergyWellCollected(event) {
          setFeedbackIsError(false);
          setFeedbackMessage(`+${event.rechargeAmount} Chrono Energy recovered.`);
        },
        onPuzzleCompleted(event) {
          setFeedbackIsError(false);
          setFeedbackMessage(`${event.completion.levelTitle} completed!`);
          onLevelCompleted?.(event.completion);
        },
        onTutorialStepStarted(event) {
          setFeedbackIsError(false);
          setFeedbackMessage(`Chrono Guide — Step ${event.stepNumber}/9`);
        },
        onTutorialStepCompleted(event) {
          setFeedbackIsError(false);
          setFeedbackMessage(`Tutorial step ${event.stepNumber} complete.`);
        },
        onTutorialSkipped() {
          setFeedbackIsError(false);
          setFeedbackMessage('Guided tutorial skipped.');
        },
        onTutorialCompleted() {
          setFeedbackIsError(false);
          setFeedbackMessage('Tutorial completed — Chrono Core mastery verified.');
        },
        onError(error) {
          if (bridge.getState()?.screen === 'PAUSED' && error.message === 'GAME_PAUSED') {
            return;
          }
          setFeedbackIsError(true);
          setFeedbackMessage(error.message);
        },
      });
    }

    if (!uiAdapter) {
      return;
    }

    const unsubState = uiAdapter.subscribeToState((nextState) => {
      syncSessionState(nextState);
    });
    const unsubErrors = uiAdapter.subscribeToErrors((error) => {
      setFeedbackIsError(true);
      setFeedbackMessage(error.message);
    });

    return () => {
      unsubState();
      unsubErrors();
    };
  }, [bridge, syncSessionState, uiAdapter]);

  const reportBridgeResponse = useCallback(
    (response: BridgeCommandResponse | undefined, fallbackUnavailable: string) => {
      if (!response) {
        setFeedbackIsError(true);
        setFeedbackMessage(fallbackUnavailable);
        return;
      }
      if (!response.ok) {
        setFeedbackIsError(true);
        setFeedbackMessage(response.error.message);
        return;
      }
      if (response.state) {
        setSessionState(response.state);
      }
    },
    [],
  );

  const runGuardedAction = useCallback((fn: () => void) => {
    if (pendingRef.current) {
      return;
    }
    pendingRef.current = true;
    setIsActionPending(true);
    try {
      fn();
    } finally {
      pendingRef.current = false;
      setIsActionPending(false);
    }
  }, []);

  const handleSelectTimeline = useCallback(
    (era: TimelineEra) => {
      runGuardedAction(() => {
        if (!uiAdapter) {
          setFeedbackIsError(true);
          setFeedbackMessage('UIGameAdapter is not connected to switch timelines.');
          return;
        }
        const response = uiAdapter.selectTimeline(era);
        reportBridgeResponse(response, 'Timeline switch unavailable.');
      });
    },
    [reportBridgeResponse, runGuardedAction, uiAdapter],
  );

  const activeEra = sessionState?.timeline.activeEra ?? null;
  const targetObjectId: WorldObjectId | null =
    sessionState?.player.nearbyObjectId ?? sessionState?.player.inspectedObjectId ?? null;
  const targetObject =
    sessionState && targetObjectId
      ? sessionState.level.objects[targetObjectId] ?? null
      : null;
  const targetEraState =
    targetObject && activeEra ? targetObject.statesByEra[activeEra] : null;

  const isPaused = sessionState?.screen === 'PAUSED';
  const hasSufficientExtractEnergy =
    sessionState !== null && sessionState.chronoCore.currentEnergy >= CHRONO_EXTRACT_COST;
  const hasSufficientTransferEnergy =
    sessionState !== null && sessionState.chronoCore.currentEnergy >= CHRONO_TRANSFER_COST;
  const hasHeldCharge = sessionState !== null && sessionState.chronoCore.heldCharge !== null;

  const canExtract = Boolean(
    sessionState &&
      !isPaused &&
      !isActionPending &&
      hasSufficientExtractEnergy &&
      !hasHeldCharge &&
      targetObjectId &&
      targetEraState?.isVisible &&
      targetEraState.canExtractTime,
  );

  const canTransfer = Boolean(
    sessionState &&
      !isPaused &&
      !isActionPending &&
      hasSufficientTransferEnergy &&
      hasHeldCharge &&
      targetObjectId &&
      targetEraState?.isVisible &&
      targetEraState.canReceiveTime,
  );

  const handleExtractTime = useCallback(
    (explicitObjectId?: WorldObjectId) => {
      const objectId = explicitObjectId ?? targetObjectId;
      runGuardedAction(() => {
        if (!uiAdapter) {
          setFeedbackIsError(true);
          setFeedbackMessage('UIGameAdapter is unavailable for Extract Time.');
          return;
        }
        if (!objectId) {
          setFeedbackIsError(true);
          setFeedbackMessage('Move near an eligible object to extract time.');
          return;
        }
        const response: BridgeCommandResponse<ChronoActionResult> =
          uiAdapter.extractTime(objectId, activeEra ?? undefined);
        if (!response.ok) {
          setFeedbackIsError(true);
          setFeedbackMessage(response.error.message);
          return;
        }
        if (response.data && !response.data.success) {
          setFeedbackIsError(true);
          setFeedbackMessage(response.data.message);
          return;
        }
        if (response.data?.success) {
          setFeedbackIsError(false);
          setFeedbackMessage(response.data.message);
        }
      });
    },
    [activeEra, runGuardedAction, targetObjectId, uiAdapter],
  );

  const handleTransferTime = useCallback(
    (explicitObjectId?: WorldObjectId) => {
      const objectId = explicitObjectId ?? targetObjectId;
      runGuardedAction(() => {
        if (!uiAdapter) {
          setFeedbackIsError(true);
          setFeedbackMessage('UIGameAdapter is unavailable for Transfer Time.');
          return;
        }
        if (!objectId) {
          setFeedbackIsError(true);
          setFeedbackMessage('Move near an eligible object to transfer held time.');
          return;
        }
        const response: BridgeCommandResponse<ChronoActionResult> =
          uiAdapter.transferTime(objectId, activeEra ?? undefined);
        if (!response.ok) {
          setFeedbackIsError(true);
          setFeedbackMessage(response.error.message);
          return;
        }
        if (response.data && !response.data.success) {
          setFeedbackIsError(true);
          setFeedbackMessage(response.data.message);
          return;
        }
        if (response.data?.success) {
          setFeedbackIsError(false);
          setFeedbackMessage(response.data.message);
        }
      });
    },
    [activeEra, runGuardedAction, targetObjectId, uiAdapter],
  );

  const handleActivateAnchor = useCallback(
    (objectId: WorldObjectId) => {
      runGuardedAction(() => {
        if (!uiAdapter) {
          setFeedbackIsError(true);
          setFeedbackMessage('UIGameAdapter is unavailable to activate the Chrono Anchor.');
          return;
        }
        const response = uiAdapter.activateAnchor(objectId);
        reportBridgeResponse(response, 'Unable to activate Chrono Anchor.');
      });
    },
    [reportBridgeResponse, runGuardedAction, uiAdapter],
  );

  const handleCollectEnergyWell = useCallback(
    (wellId: string) => {
      runGuardedAction(() => {
        if (!uiAdapter) {
          setFeedbackIsError(true);
          setFeedbackMessage('UIGameAdapter is unavailable to collect Energy Well.');
          return;
        }
        const response = uiAdapter.collectEnergyWell(wellId);
        reportBridgeResponse(response, 'Unable to collect Chrono Energy Well.');
      });
    },
    [reportBridgeResponse, runGuardedAction, uiAdapter],
  );

  const handleInspectObject = useCallback(
    (objectId: WorldObjectId) => {
      runGuardedAction(() => {
        if (!uiAdapter) {
          setFeedbackIsError(true);
          setFeedbackMessage('UIGameAdapter is unavailable to inspect object.');
          return;
        }
        const response = uiAdapter.inspectObject(objectId);
        reportBridgeResponse(response, 'Unable to inspect object.');
        if (response.ok) {
          const updatedState = response.state ?? sessionState;
          const era = updatedState?.timeline.activeEra ?? activeEra;
          const obj = updatedState?.level.objects[objectId];
          const desc = obj && era ? obj.statesByEra[era].description : null;
          setFeedbackIsError(false);
          setFeedbackMessage(desc ? `${obj?.name}: ${desc}` : 'Inspecting nearby object.');
        }
      });
    },
    [activeEra, reportBridgeResponse, runGuardedAction, sessionState, uiAdapter],
  );

  const handlePauseClick = useCallback(() => {
    if (uiAdapter && sessionState !== null) {
      const response = uiAdapter.setPaused(true);
      if (!response.ok) {
        setFeedbackIsError(true);
        setFeedbackMessage(response.error.message);
        return;
      }
    }
    onPause?.();
  }, [onPause, sessionState, uiAdapter]);

  const handleQuickSave = useCallback(() => {
    if (!uiAdapter) {
      setFeedbackIsError(true);
      setFeedbackMessage('UIGameAdapter is unavailable to save local progress.');
      return;
    }
    const result = exportAndSaveProgress(uiAdapter);
    setFeedbackIsError(!result.ok);
    setFeedbackMessage(result.message);
  }, [uiAdapter]);

  const handleSelectEnding = useCallback(
    (endingId: EndingId) => {
      runGuardedAction(() => {
        if (!uiAdapter) {
          setFeedbackIsError(true);
          setFeedbackMessage('UIGameAdapter is unavailable to select ending.');
          return;
        }
        const response = uiAdapter.selectEnding(endingId);
        reportBridgeResponse(response, 'Ending selection is not ready yet.');
      });
    },
    [reportBridgeResponse, runGuardedAction, uiAdapter],
  );

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => undefined);
    } else {
      void document.documentElement?.requestFullscreen?.().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (sessionState?.screen !== 'PLAYING') {
        return;
      }

      if (event.key === '1') {
        event.preventDefault();
        handleSelectTimeline('PAST');
      } else if (event.key === '2') {
        event.preventDefault();
        handleSelectTimeline('PRESENT');
      } else if (event.key === '3') {
        event.preventDefault();
        handleSelectTimeline('FUTURE');
      } else if (enableActionHotkeys && event.key.toLowerCase() === 'e') {
        event.preventDefault();
        if (canExtract) {
          handleExtractTime();
        }
      } else if (enableActionHotkeys && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        if (canTransfer) {
          handleTransferTime();
        }
      } else if (enableActionHotkeys && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        if (targetObjectId) {
          handleInspectObject(targetObjectId);
        }
      } else if (enableEscapeHotkey && event.key === 'Escape' && !isPaused) {
        event.preventDefault();
        handlePauseClick();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    canExtract,
    canTransfer,
    enableActionHotkeys,
    enableEscapeHotkey,
    handleExtractTime,
    handleInspectObject,
    handlePauseClick,
    handleSelectTimeline,
    handleTransferTime,
    isPaused,
    sessionState?.screen,
    targetObjectId,
  ]);

  const extractTitle = !sessionState
    ? 'Logic engine offline'
    : !hasSufficientExtractEnergy
      ? `Requires ${CHRONO_EXTRACT_COST} Chrono Energy`
      : hasHeldCharge
        ? 'Transfer held time charge before extracting again'
        : !targetObjectId || !targetEraState?.canExtractTime
          ? 'Move near an eligible time source to extract'
          : `Extract Time (-${CHRONO_EXTRACT_COST} Energy)`;

  const transferTitle = !sessionState
    ? 'Logic engine offline'
    : !hasHeldCharge
      ? 'Extract a time charge before transferring'
      : !hasSufficientTransferEnergy
        ? `Requires ${CHRONO_TRANSFER_COST} Chrono Energy`
        : !targetObjectId || !targetEraState?.canReceiveTime
          ? 'Move near an eligible target to transfer held time'
          : `Transfer Time (-${CHRONO_TRANSFER_COST} Energy)`;

  const tutorial = sessionState?.tutorial ?? null;
  const highlightTarget = tutorial?.isActive ? tutorial.highlightedUIControl : null;
  const dimUnrelated = Boolean(tutorial?.isActive && tutorial.dimUnrelatedUI);

  const highlightedEra: TimelineEra | null =
    highlightTarget === 'TIMELINE_PAST'
      ? 'PAST'
      : highlightTarget === 'TIMELINE_PRESENT'
        ? 'PRESENT'
        : highlightTarget === 'TIMELINE_FUTURE'
          ? 'FUTURE'
          : null;

  if (
    showCompletionOverlay &&
    sessionState?.screen === 'ENDING'
  ) {
    return (
      <EndingScreen
        selectedEnding={sessionState.selectedEnding}
        completionInfo={sessionState.completionInfo}
        worldProgress={sessionState.worldProgress}
        uiAdapter={uiAdapter}
        onReturnToWorldSelect={onReturnToWorldSelect ?? onReturnToLevelSelect}
        onReturnToMainMenu={onReturnToMainMenu}
      />
    );
  }

  if (
    showCompletionOverlay &&
    (sessionState?.screen === 'COMPLETED' ||
      sessionState?.screen === 'WORLD_COMPLETED') &&
    sessionState.completionInfo !== null
  ) {
    return (
      <LevelCompletionScreen
        completionInfo={sessionState.completionInfo}
        worldProgress={sessionState.worldProgress}
        tutorial={tutorial}
        isWorldCompleted={sessionState.screen === 'WORLD_COMPLETED'}
        uiAdapter={uiAdapter}
        onContinueToNextLevel={onContinueToNextLevel}
        onReturnToLevelSelect={onReturnToLevelSelect}
      />
    );
  }

  return (
    <div className="dc-hud-root" aria-label="TIME THIEF Gameplay HUD">
      <div className="dc-hud-top">
        <div className="dc-hud-slot dc-hud-slot--left">
          <ObjectivePanel
            sessionState={sessionState}
            dimmed={dimUnrelated}
          />
          <ChronoGuidePanel
            tutorial={tutorial}
            uiAdapter={uiAdapter}
            pending={isActionPending}
            onCrossBridge={onCrossBridge}
          />
        </div>

        <div className="dc-hud-slot dc-hud-slot--center">
          <TimelineSwitcher
            activeEra={activeEra}
            unlockedEras={sessionState?.timeline.unlockedEras ?? TIMELINE_ERA_ORDER}
            highlightedEra={highlightedEra}
            dimUnrelated={dimUnrelated}
            disabled={!sessionState || isPaused}
            pending={isActionPending}
            onSelectEra={handleSelectTimeline}
          />
        </div>

        <div className="dc-hud-slot dc-hud-slot--right">
          <ChronoEnergyBar
            chronoCore={sessionState?.chronoCore ?? null}
            highlighted={highlightTarget === 'CHRONO_CORE_HUD'}
            dimmed={dimUnrelated}
          />
          <div className="dc-hud-utility-buttons">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleToggleFullscreen}
              aria-label="Toggle Fullscreen"
            >
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </Button>
            {showSaveButton ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleQuickSave}
                disabled={!uiAdapter}
                aria-label="Save Campaign Progress Locally"
              >
                Save
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePauseClick}
              aria-label="Pause Game"
            >
              Pause (Esc)
            </Button>
          </div>
        </div>
      </div>

      <div className="dc-hud-bottom">
        {feedbackMessage ? (
          <div
            role={feedbackIsError ? 'alert' : 'status'}
            className={`dc-hud-panel dc-hud-feedback ${feedbackIsError ? 'dc-hud-feedback--error' : ''}`.trim()}
          >
            {feedbackMessage}
          </div>
        ) : null}

        <InteractionPrompt
          sessionState={sessionState}
          highlightedControl={highlightTarget}
          pending={isActionPending}
          onExtractTime={handleExtractTime}
          onTransferTime={handleTransferTime}
          onActivateAnchor={handleActivateAnchor}
          onCollectEnergyWell={handleCollectEnergyWell}
          onInspectObject={handleInspectObject}
          onSelectEnding={handleSelectEnding}
        />

        <div className="dc-hud-panel dc-chrono-dock" role="region" aria-label="Chrono Core Controls">
          <button
            type="button"
            className={[
              'dc-chrono-action-btn',
              'dc-chrono-action-btn--extract',
              highlightTarget === 'EXTRACT_BUTTON' ? 'dc-tutorial-highlight' : '',
              dimUnrelated && highlightTarget !== 'EXTRACT_BUTTON' ? 'dc-tutorial-dimmed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            disabled={!canExtract}
            title={extractTitle}
            aria-label={`Extract Time, shortcut E, costs ${CHRONO_EXTRACT_COST} energy`}
            onClick={() => handleExtractTime()}
          >
            <span className="dc-chrono-action-btn__title">Extract Time</span>
            <span className="dc-chrono-action-btn__meta">
              <kbd className="dc-hud-kbd">E</kbd>
              <span>-{CHRONO_EXTRACT_COST} Energy</span>
            </span>
          </button>

          <button
            type="button"
            className={[
              'dc-chrono-action-btn',
              'dc-chrono-action-btn--transfer',
              highlightTarget === 'TRANSFER_BUTTON' ? 'dc-tutorial-highlight' : '',
              dimUnrelated && highlightTarget !== 'TRANSFER_BUTTON' ? 'dc-tutorial-dimmed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            disabled={!canTransfer}
            title={transferTitle}
            aria-label={`Transfer Time, shortcut F, costs ${CHRONO_TRANSFER_COST} energy`}
            onClick={() => handleTransferTime()}
          >
            <span className="dc-chrono-action-btn__title">Transfer Time</span>
            <span className="dc-chrono-action-btn__meta">
              <kbd className="dc-hud-kbd">F</kbd>
              <span>-{CHRONO_TRANSFER_COST} Energy</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
});
