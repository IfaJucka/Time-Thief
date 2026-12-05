import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import {
  CAMPAIGN_LEVELS,
  createInitialWorldProgressBaseline,
  LevelCompletionScreen,
  LevelSelect,
} from '../../src/ui';

describe('6-Level Release Scope, Redesign Stories & Persistent Footer', () => {
  it('renders exact attribution footer "Built for Vibe Forge by Team SheBuilds" inside root App', () => {
    const html = renderToStaticMarkup(React.createElement(App));
    expect(html).toContain('Built for Vibe Forge by Team SheBuilds');
  });

  it('keeps Levels 7–25 strictly locked in LevelSelect UI even if world/level flags are tampered', () => {
    const tampered = createInitialWorldProgressBaseline();
    tampered.worlds['world-2'].status = 'UNLOCKED';
    tampered.levels['silent-streets']!.status = 'COMPLETED';
    tampered.levels['powerless']!.status = 'UNLOCKED';
    tampered.levels['collapsed-tower']!.status = 'UNLOCKED';

    const world2Html = renderToStaticMarkup(
      React.createElement(LevelSelect, {
        worldId: 'world-2',
        worldProgress: tampered,
        onStartLevel: () => {},
      }),
    );

    expect(world2Html).toContain('The Silent Streets: The Last Signal');
    expect(world2Html).toContain('Replay Level');
    expect(world2Html).toContain('Locked · Future Chapter');
    expect(world2Html).not.toContain('Open 3D World Preview');
    expect(world2Html).not.toContain('>Start Level<');
  });

  it('renders Episode I cliffhanger summary upon completing Level 6 instead of unlocking Level 7', () => {
    const progress = createInitialWorldProgressBaseline();
    progress.worlds['world-2'].status = 'UNLOCKED';
    progress.levels['silent-streets']!.status = 'COMPLETED';

    const level6 = CAMPAIGN_LEVELS.find((l) => l.id === 'silent-streets')!;
    const completionHtml = renderToStaticMarkup(
      React.createElement(LevelCompletionScreen, {
        completionInfo: {
          levelId: level6.id,
          levelTitle: level6.name,
          completedAtMs: 5000,
          elapsedMs: 1200,
          energyUsed: 100,
          energyRemaining: 50,
          timelineSwitches: 3,
          totalActions: 7,
          impactEntries: [],
          starsEarned: 3,
        },
        worldProgress: progress,
      }),
    );

    expect(completionHtml).toContain('Episode I Mystery Complete');
    expect(completionHtml).toContain('Levels 7–25 remain locked');
    expect(completionHtml).not.toContain('Continue to Level 7');
  });
});
