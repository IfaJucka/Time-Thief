import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  bindUIEventSink,
  createGameBridge,
  createUIGameAdapter,
} from '../../src/bridge';
import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_EXTRACT_COST,
  CHRONO_TRANSFER_COST,
  DEFAULT_CHARACTER_ID,
  MVP_LEVEL_ID,
  TIMELINE_YEARS,
} from '../../src/shared';
import type {
  ChronoActionRequest,
  ChronoActionResult,
  EraObjectState,
  GameEnginePort,
  GameSessionState,
  LogicStepResult,
  TimelineEra,
} from '../../src/shared';
import { createInitialWorldProgressBaseline, GameHUD } from '../../src/ui';

function createEraState(
  era: TimelineEra,
  overrides: Partial<EraObjectState> = {},
): EraObjectState {
  return {
    era,
    stateKey: 'DEFAULT',
    description: `${era} state`,
    isVisible: true,
    isSolid: true,
    isWalkable: false,
    canExtractTime: false,
    canReceiveTime: false,
    extractableEssence: null,
    acceptedEssence: null,
    ...overrides,
  };
}

function createFixtureSessionState(
  overrides: Partial<GameSessionState> = {},
): GameSessionState {
  const base: GameSessionState = {
    screen: 'PLAYING',
    timeline: {
      activeEra: 'PAST',
      activeYear: TIMELINE_YEARS.PAST,
      unlockedEras: ['PAST', 'PRESENT', 'FUTURE'],
      switchCount: 0,
      lastTransition: null,
    },
    chronoCore: {
      currentEnergy: CHRONO_CORE_MAX_ENERGY,
      maxEnergy: CHRONO_CORE_MAX_ENERGY,
      heldCharge: null,
      maxHeldCharges: 1,
    },
    player: {
      characterId: DEFAULT_CHARACTER_ID,
      position: { x: -4, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
      nearbyObjectId: 'mature-tree',
      inspectedObjectId: null,
    },
    level: {
      levelId: MVP_LEVEL_ID,
      levelNumber: 1,
      worldId: 'world-1',
      title: 'The Broken Bridge',
      layout: {
        levelId: MVP_LEVEL_ID,
        playerSpawn: { x: -6, y: 0, z: 0 },
        safeWestBankAnchor: { x: -4, y: 0, z: 0 },
        safeEastBankAnchor: { x: 4, y: 0, z: 0 },
        riverCenterX: 0,
        riverWidth: 4,
        landmarks: [],
      },
      objects: {
        'mature-tree': {
          id: 'mature-tree',
          name: 'Mature Tree',
          type: 'TREE',
          position: { x: -4, y: 0, z: 1 },
          interactionRadius: 3,
          statesByEra: {
            PAST: createEraState('PAST', {
              description: 'Ancient oak brimming with Growth Time.',
              canExtractTime: true,
              extractableEssence: 'GROWTH_TIME',
            }),
            PRESENT: createEraState('PRESENT'),
            FUTURE: createEraState('FUTURE'),
          },
        },
        'seed-plot': {
          id: 'seed-plot',
          name: 'Dormant Seed',
          type: 'SEED',
          position: { x: -2, y: 0, z: 0 },
          interactionRadius: 3,
          statesByEra: {
            PAST: createEraState('PAST', {
              description: 'Seed awaiting Growth Time infusion.',
              canReceiveTime: true,
              acceptedEssence: 'GROWTH_TIME',
            }),
            PRESENT: createEraState('PRESENT'),
            FUTURE: createEraState('FUTURE'),
          },
        },
      },
      energyWells: [],
      puzzle: {
        puzzleId: 'broken-bridge',
        levelId: MVP_LEVEL_ID,
        status: 'IN_PROGRESS',
        objectives: [
          {
            id: 'obj-1',
            description: 'Extract Growth Time from Mature Tree in 1920.',
            targetEra: 'PAST',
            targetObjectId: 'mature-tree',
            completed: false,
            orderIndex: 1,
          },
          {
            id: 'obj-2',
            description: 'Transfer Growth Time into Dormant Seed.',
            targetEra: 'PAST',
            targetObjectId: 'seed-plot',
            completed: false,
            orderIndex: 2,
          },
        ],
        futureRouteReady: false,
        solvedAtMs: null,
      },
    },
    progress: {
      completedLevelIds: [],
      startedAtMs: 0,
      elapsedMs: 0,
      totalActionsTaken: 0,
    },
    worldProgress: createInitialWorldProgressBaseline(),
    tutorial: null,
    selectedEnding: null,
    eventHistory: [],
    completionInfo: null,
  };

  return { ...base, ...overrides };
}

describe('GameHUD & UIGameAdapter integration', () => {
  it('renders honest offline state when no logic engine is attached', () => {
    const bridge = createGameBridge();
    const uiAdapter = createUIGameAdapter(bridge);

    const html = renderToStaticMarkup(
      React.createElement(GameHUD, { bridge, uiAdapter }),
    );

    expect(html).toContain('Logic Engine Offline');
    expect(html).toContain('-- / 100');
    expect(html).toContain('Charge Slot: Empty');
    expect(html).toContain('PAST');
    expect(html).toContain('1920');
    expect(html).toContain('PRESENT');
    expect(html).toContain('2026');
    expect(html).toContain('FUTURE');
    expect(html).toContain('2126');
    expect(html).toContain('Pause (Esc)');
  });

  it('renders live objectives, energy, held charge, and contextual interaction prompt', () => {
    const state = createFixtureSessionState();
    const html = renderToStaticMarkup(
      React.createElement(GameHUD, { initialState: state }),
    );

    expect(html).toContain('Level 1 · The Broken Bridge');
    expect(html).toContain('Extract Growth Time from Mature Tree in 1920.');
    expect(html).toContain('100 / 100');
    expect(html).toContain('Mature Tree');
    expect(html).toContain('[E] Extract Time — Mature Tree');
    // Transfer button should be disabled without a held charge
    expect(html).toContain('Transfer Time');

    const heldChargeState = createFixtureSessionState({
      chronoCore: {
        currentEnergy: 75,
        maxEnergy: 100,
        heldCharge: {
          essence: 'GROWTH_TIME',
          sourceObjectId: 'mature-tree',
          extractedFromEra: 'PAST',
          extractedAtMs: 100,
        },
        maxHeldCharges: 1,
      },
      player: {
        ...state.player,
        nearbyObjectId: 'seed-plot',
      },
    });

    const heldHtml = renderToStaticMarkup(
      React.createElement(GameHUD, { initialState: heldChargeState }),
    );
    expect(heldHtml).toContain('75 / 100');
    expect(heldHtml).toContain('Growth Time (1920)');
    expect(heldHtml).toContain('[F] Transfer Time — Dormant Seed');
  });

  it('routes timeline switches, Chrono actions, pause/resume, and cleans up bindUIEventSink', () => {
    let state = createFixtureSessionState();

    const engineStub: GameEnginePort = {
      getState: () => state,
      startLevel: () => ({ state, events: [] }),
      restartLevel: () => ({ state, events: [] }),
      switchTimeline: (targetEra) => {
        const fromEra = state.timeline.activeEra;
        state = {
          ...state,
          timeline: {
            ...state.timeline,
            activeEra: targetEra,
            activeYear: TIMELINE_YEARS[targetEra],
            switchCount: state.timeline.switchCount + 1,
          },
        };
        return {
          state,
          events: [
            {
              type: 'TIMELINE_CHANGED',
              metadata: { id: 'ev-1', sequence: 1, timestampMs: 10 },
              transition: {
                fromEra,
                toEra: targetEra,
                fromYear: TIMELINE_YEARS[fromEra],
                toYear: TIMELINE_YEARS[targetEra],
                energyCost: 0,
                timestampMs: 10,
              },
            },
          ],
        };
      },
      executeChronoAction: (
        request: ChronoActionRequest,
      ): LogicStepResult<ChronoActionResult> => {
        if (request.action === 'EXTRACT_TIME') {
          if (state.chronoCore.currentEnergy < CHRONO_EXTRACT_COST) {
            return {
              state,
              events: [],
              rejectedReason: 'Insufficient Chrono Energy.',
              data: {
                success: false,
                action: 'EXTRACT_TIME',
                targetObjectId: request.targetObjectId,
                era: request.era,
                reason: 'INSUFFICIENT_ENERGY',
                message: 'Insufficient Chrono Energy.',
              },
            };
          }
          const remainingEnergy = state.chronoCore.currentEnergy - CHRONO_EXTRACT_COST;
          state = {
            ...state,
            chronoCore: {
              ...state.chronoCore,
              currentEnergy: remainingEnergy,
              heldCharge: {
                essence: 'GROWTH_TIME',
                sourceObjectId: request.targetObjectId,
                extractedFromEra: request.era,
                extractedAtMs: 20,
              },
            },
          };
          return {
            state,
            events: [
              {
                type: 'CHRONO_ACTION',
                metadata: { id: 'ev-2', sequence: 2, timestampMs: 20 },
                action: 'EXTRACT_TIME',
                era: request.era,
                targetObjectId: request.targetObjectId,
                essence: 'GROWTH_TIME',
                energySpent: CHRONO_EXTRACT_COST,
                remainingEnergy,
                summary: 'Extracted Growth Time from Mature Tree.',
              },
            ],
            data: {
              success: true,
              action: 'EXTRACT_TIME',
              targetObjectId: request.targetObjectId,
              era: request.era,
              energySpent: CHRONO_EXTRACT_COST,
              remainingEnergy,
              transferredEssence: 'GROWTH_TIME',
              message: 'Extracted Growth Time from Mature Tree.',
            },
          };
        }

        const remainingEnergy = state.chronoCore.currentEnergy - CHRONO_TRANSFER_COST;
        state = {
          ...state,
          chronoCore: {
            ...state.chronoCore,
            currentEnergy: remainingEnergy,
            heldCharge: null,
          },
        };
        return {
          state,
          events: [
            {
              type: 'CHRONO_ACTION',
              metadata: { id: 'ev-3', sequence: 3, timestampMs: 30 },
              action: 'TRANSFER_TIME',
              era: request.era,
              targetObjectId: request.targetObjectId,
              essence: 'GROWTH_TIME',
              energySpent: CHRONO_TRANSFER_COST,
              remainingEnergy,
              summary: 'Transferred Growth Time into Dormant Seed.',
            },
          ],
          data: {
            success: true,
            action: 'TRANSFER_TIME',
            targetObjectId: request.targetObjectId,
            era: request.era,
            energySpent: CHRONO_TRANSFER_COST,
            remainingEnergy,
            transferredEssence: 'GROWTH_TIME',
            message: 'Transferred Growth Time into Dormant Seed.',
          },
        };
      },
      inspectObject: () => ({ state, events: [] }),
      focusObject: () => ({ state, events: [] }),
      activateAnchor: () => ({ state, events: [] }),
      collectEnergyWell: () => ({ state, events: [] }),
      advanceTutorialStep: () => ({ state, events: [] }),
      skipTutorial: () => ({ state, events: [] }),
      replayTutorial: () => ({ state, events: [] }),
      selectEnding: () => ({ state, events: [] }),
      updatePlayerState: () => ({ state, events: [] }),
      setPaused: (paused) => {
        state = { ...state, screen: paused ? 'PAUSED' : 'PLAYING' };
        return { state, events: [] };
      },
      exportSaveData: () => {
        throw new Error('unused');
      },
      loadSaveData: () => ({ state, events: [] }),
    };

    const bridge = createGameBridge();
    bridge.attachLogic(engineStub);
    const uiAdapter = createUIGameAdapter(bridge);

    const onStateUpdated = vi.fn();
    const onTimelineChanged = vi.fn();
    const onChronoAction = vi.fn();
    const onError = vi.fn();

    const unsubscribe = bindUIEventSink(bridge, {
      onStateUpdated,
      onTimelineChanged,
      onChronoAction,
      onError,
    });

    expect(uiAdapter.selectTimeline('FUTURE').ok).toBe(true);
    expect(onTimelineChanged).toHaveBeenCalledTimes(1);
    expect(state.chronoCore.currentEnergy).toBe(100);

    expect(uiAdapter.extractTime('mature-tree', 'PAST').ok).toBe(true);
    expect(state.chronoCore.currentEnergy).toBe(75);
    expect(onChronoAction).toHaveBeenCalledTimes(1);

    expect(uiAdapter.transferTime('seed-plot', 'PAST').ok).toBe(true);
    expect(state.chronoCore.currentEnergy).toBe(50);
    expect(onChronoAction).toHaveBeenCalledTimes(2);

    expect(uiAdapter.setPaused(true).ok).toBe(true);
    expect(uiAdapter.getSessionState()?.screen).toBe('PAUSED');
    expect(uiAdapter.setPaused(false).ok).toBe(true);
    expect(uiAdapter.getSessionState()?.screen).toBe('PLAYING');

    // Clean unsubscribe must stop future listener calls
    unsubscribe();
    onTimelineChanged.mockClear();
    onStateUpdated.mockClear();

    uiAdapter.selectTimeline('PRESENT');
    expect(onTimelineChanged).not.toHaveBeenCalled();
    expect(onStateUpdated).not.toHaveBeenCalled();
  });
});
