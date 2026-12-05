import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ENDING_IDS } from '../../src/shared';
import {
  DEFAULT_GAME_SETTINGS,
  DEFAULT_LOCAL_SAVE_KEY,
  DEFAULT_LOCAL_SETTINGS_KEY,
  EndingScreen,
  LevelCompletionScreen,
  LoadingOverlay,
  SettingsModal,
  createInitialWorldProgressBaseline,
  exportAndSaveProgress,
  readLocalSave,
  readLocalSettings,
  writeLocalSettings,
} from '../../src/ui';
import { createGameBridge, createUIGameAdapter } from '../../src/bridge';
import { createTimeThiefEngine } from '../../src/logic';

describe('Phase G UI Polish Components', () => {
  it.each(ENDING_IDS)(
    'renders EndingScreen epilogue, 5 fragments, and navigation controls for %s',
    (endingId) => {
      const html = renderToStaticMarkup(
        React.createElement(EndingScreen, {
          selectedEnding: endingId,
          completionInfo: {
            levelId: 'last-second',
            levelTitle: 'The Last Second',
            completedAtMs: 50_000,
            elapsedMs: 120_000,
            energyUsed: 150,
            energyRemaining: 0,
            timelineSwitches: 3,
            totalActions: 6,
            impactEntries: [],
            starsEarned: 3,
            endingSelected: endingId,
            chronoFragmentAwarded: 'fragment-5',
          },
          onReturnToWorldSelect: () => undefined,
          onReturnToMainMenu: () => undefined,
        }),
      );

      expect(html).toContain('Fragment #1');
      expect(html).toContain('Fragment #5');
      expect(html).toContain('100%');
      expect(html).toContain('World Atlas');
      expect(html).toContain('Return to Main Menu');
    },
  );

  it('celebrates World Finale unlock dynamically in LevelCompletionScreen', () => {
    const html = renderToStaticMarkup(
      React.createElement(LevelCompletionScreen, {
        isWorldCompleted: true,
        completionInfo: {
          levelId: 'kings-last-hour',
          levelTitle: "The King's Last Hour",
          completedAtMs: 10_000,
          elapsedMs: 45_000,
          energyUsed: 150,
          energyRemaining: 0,
          timelineSwitches: 2,
          totalActions: 6,
          impactEntries: [],
          starsEarned: 3,
          chronoFragmentAwarded: 'fragment-1',
        },
      }),
    );

    expect(html).toContain('WORLD COMPLETED');
    expect(html).toContain('Unlocked World 2: The Fallen City');
  });

  it('shows LoadingOverlay when transitioning and omits markup when hidden', () => {
    const visibleHtml = renderToStaticMarkup(
      React.createElement(LoadingOverlay, {
        visible: true,
        levelNumber: 6,
        levelTitle: 'The Silent Streets',
        worldName: 'The Fallen City',
      }),
    );
    expect(visibleHtml).toContain('role="status"');
    expect(visibleHtml).toContain('Level 6 — The Silent Streets');

    const hiddenHtml = renderToStaticMarkup(
      React.createElement(LoadingOverlay, { visible: false }),
    );
    expect(hiddenHtml).toBe('');
  });

  it('renders Fullscreen control and Sprint/Orbit keybinds in SettingsModal', () => {
    const html = renderToStaticMarkup(
      React.createElement(SettingsModal, {
        open: true,
        onClose: () => undefined,
        settings: DEFAULT_GAME_SETTINGS,
        onChange: () => undefined,
      }),
    );
    expect(html).toContain('Fullscreen Display');
    expect(html).toContain('Shift / Space');
    expect(html).toContain('Drag / Scroll');
  });

  it('persists audio and graphics settings cleanly through exportAndSaveProgress without reverting', () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
    };
    const customSettings = {
      ...DEFAULT_GAME_SETTINGS,
      soundVolume: 0.35,
      musicVolume: 0.25,
      muted: true,
      graphicsQuality: 'LOW' as const,
      highContrastUI: true,
    };
    expect(writeLocalSettings(customSettings, DEFAULT_LOCAL_SETTINGS_KEY, storage)).toBe(true);
    expect(readLocalSettings(DEFAULT_LOCAL_SETTINGS_KEY, storage)).toEqual(customSettings);

    const engine = createTimeThiefEngine();
    const bridge = createGameBridge();
    bridge.attachLogic(engine);
    const ui = createUIGameAdapter(bridge);
    ui.startLevel('broken-bridge');

    const res = exportAndSaveProgress(ui, DEFAULT_LOCAL_SAVE_KEY, storage, customSettings);
    expect(res.ok).toBe(true);
    const readBack = readLocalSave(DEFAULT_LOCAL_SAVE_KEY, storage);
    expect(readBack.status).toBe('OK');
    if (readBack.status === 'OK') {
      expect(readBack.data.settings).toEqual(customSettings);
    }
    expect(createInitialWorldProgressBaseline().totalCompletedLevels).toBe(0);
  });
});
