import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createGameBridge, createUIGameAdapter } from '../../src/bridge';
import { MVP_LEVEL_ID, TOTAL_LEVELS, TOTAL_WORLDS, WORLD_IDS } from '../../src/shared';
import {
  CAMPAIGN_LEVELS,
  CAMPAIGN_WORLDS,
  createInitialWorldProgressBaseline,
  DEFAULT_GAME_SETTINGS,
  LevelSelect,
  MainMenu,
  PauseModal,
  SettingsModal,
  WorldSelect,
} from '../../src/ui';

describe('Campaign Catalog, WorldSelect, LevelSelect, MainMenu, Settings & Pause UI', () => {
  it('defines all 5 canonical worlds and 25 levels strictly matching shared constants', () => {
    expect(CAMPAIGN_WORLDS).toHaveLength(TOTAL_WORLDS);
    expect(CAMPAIGN_LEVELS).toHaveLength(TOTAL_LEVELS);
    expect(CAMPAIGN_WORLDS.map((w) => w.id)).toEqual([...WORLD_IDS]);
    expect(CAMPAIGN_LEVELS[0]?.id).toBe(MVP_LEVEL_ID);
    expect(CAMPAIGN_LEVELS[0]?.name).toBe('The Broken Bridge');
    expect(CAMPAIGN_LEVELS[24]?.id).toBe('last-second');
    expect(CAMPAIGN_LEVELS[24]?.difficulty).toBe('FINAL');
  });

  it('renders WorldSelect with World 1 unlocked and Worlds 2-5 locked on initial baseline', () => {
    const html = renderToStaticMarkup(
      React.createElement(WorldSelect, {
        worldProgress: createInitialWorldProgressBaseline(),
        onEnterWorld: () => {},
        onBackToMainMenu: () => {},
      }),
    );

    expect(html).toContain('The Lost Kingdom');
    expect(html).toContain('The Fallen City');
    expect(html).toContain('The Sunken Era');
    expect(html).toContain('The Future Collapse');
    expect(html).toContain('The Timeless Void');
    expect(html).toContain('Enter World');
    expect(html).toContain('Locked Portal');
    expect(html).toContain('Chrono Fragment #1: Unrecovered');
    expect(html).toContain('Confront Your Future Self (3 Endings)');
  });

  it('renders LevelSelect with Level 1 THE BROKEN BRIDGE unlocked, Levels 2-5 locked, and respects live progress', () => {
    const initialHtml = renderToStaticMarkup(
      React.createElement(LevelSelect, {
        worldId: 'world-1',
        worldProgress: createInitialWorldProgressBaseline(),
        onStartLevel: () => {},
        onBackToWorlds: () => {},
      }),
    );

    expect(initialHtml).toContain('THE BROKEN BRIDGE');
    expect(initialHtml).toContain('Difficulty: Beginner');
    expect(initialHtml).toContain('Chrono Guide Tutorial · 9 Steps');
    expect(initialHtml).toContain('Start Level');
    expect(initialHtml).toContain('The Forgotten Gate');
    expect(initialHtml).toContain('Locked');

    // Locked world keeps all 5 levels locked even if a child level record were marked unlocked
    const world2LockedHtml = renderToStaticMarkup(
      React.createElement(LevelSelect, {
        worldId: 'world-2',
        worldProgress: createInitialWorldProgressBaseline(),
        onStartLevel: () => {},
      }),
    );
    expect(world2LockedHtml).toContain('The Silent Streets');
    expect(world2LockedHtml).not.toContain('Start Level');

    // Unlocked progression reflects real stars and completion telemetry
    const progressed = createInitialWorldProgressBaseline();
    progressed.worlds['world-1'].completedLevelCount = 1;
    progressed.worlds['world-1'].completionPercentage = 20;
    progressed.worlds['world-1'].starsEarned = 3;
    progressed.levels[MVP_LEVEL_ID]!.status = 'COMPLETED';
    progressed.levels[MVP_LEVEL_ID]!.stars = 3;
    progressed.levels[MVP_LEVEL_ID]!.bestRemainingEnergy = 50;
    progressed.levels['forgotten-gate']!.status = 'UNLOCKED';

    const progressedHtml = renderToStaticMarkup(
      React.createElement(LevelSelect, {
        worldId: 'world-1',
        worldProgress: progressed,
        onStartLevel: () => {},
      }),
    );
    expect(progressedHtml).toContain('Best Energy: 50/100');
    expect(progressedHtml).toContain('Replay Level');
    expect(progressedHtml).toContain('Start Level');
  });

  it('renders MainMenu, SettingsModal, and PauseModal cleanly via existing bridge contracts', () => {
    const bridge = createGameBridge();
    const uiAdapter = createUIGameAdapter(bridge);

    const menuHtml = renderToStaticMarkup(
      React.createElement(MainMenu, {
        uiAdapter,
        hasSavedProgress: false,
        onOpenSettings: () => {},
      }),
    );
    expect(menuHtml).toContain('TIME THIEF');
    expect(menuHtml).toContain('New Game');
    expect(menuHtml).toContain('Continue');
    expect(menuHtml).toContain('Select World');
    expect(menuHtml).toContain('Settings');
    expect(menuHtml).toContain('Credits');

    const settingsHtml = renderToStaticMarkup(
      React.createElement(SettingsModal, {
        open: true,
        onClose: () => {},
        settings: DEFAULT_GAME_SETTINGS,
        onChange: () => {},
        uiAdapter,
      }),
    );
    expect(settingsHtml).toContain('Mute All Audio');
    expect(settingsHtml).toContain('Sound Effects Volume (80%)');
    expect(settingsHtml).toContain('Music Volume (70%)');
    expect(settingsHtml).toContain('Graphics Quality');
    expect(settingsHtml).toContain('Camera Sensitivity (60%)');
    expect(settingsHtml).toContain('Replay Tutorial');
    expect(settingsHtml).toContain('High Contrast UI');
    expect(settingsHtml).toContain('Reduced Motion');

    const pauseHtml = renderToStaticMarkup(
      React.createElement(PauseModal, {
        open: true,
        levelTitle: 'Level 1 — The Broken Bridge',
        currentEra: 'PRESENT',
        uiAdapter,
        onResume: () => {},
        onOpenSettings: () => {},
        onReturnToMainMenu: () => {},
      }),
    );
    expect(pauseHtml).toContain('Chrono Pause');
    expect(pauseHtml).toContain('PRESENT (2026)');
    expect(pauseHtml).toContain('Resume');
    expect(pauseHtml).toContain('Restart Level');
    expect(pauseHtml).toContain('Return to Main Menu');
  });
});
