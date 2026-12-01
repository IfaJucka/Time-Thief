/**
 * Deeply frozen nine-step Chrono Guide tutorial configuration for
 * Level 1 (The Broken Bridge), matching docs/TUTORIAL_FLOW.md and
 * src/shared/tutorial.types.ts.
 */

import type { LevelTutorialConfig } from '../../shared';
import { deepFreeze } from '../common/freeze';

export const BROKEN_BRIDGE_TUTORIAL_CONFIG: LevelTutorialConfig = deepFreeze({
  enabled: true,
  skippable: true,
  guideName: 'Chrono Guide',
  steps: [
    {
      stepNumber: 1,
      id: 'INTRODUCTION',
      title: 'Introduction',
      message:
        'Welcome, Time Traveler. Your journey begins here. The bridge ahead has collapsed, and the river blocks your path.',
      highlightedUIControl: 'CONTINUE_BUTTON',
      highlightedObjectId: 'river-bridge',
      cameraFocusPosition: { x: 0, y: 0, z: 0 },
      requiredAction: 'CLICK_CONTINUE',
      expectedEvent: 'UI_CONTINUE',
      dimUnrelatedUI: true,
      wrongActionHint: 'Click Continue on the Chrono Guide panel to begin.',
    },
    {
      stepNumber: 2,
      id: 'INTRODUCE_CHRONO_CORE',
      title: 'Introduce the Chrono Core',
      message:
        'This is the Chrono Core. It allows you to extract and transfer time between objects.',
      highlightedUIControl: 'CHRONO_CORE_HUD',
      highlightedObjectId: null,
      cameraFocusPosition: null,
      requiredAction: 'CLICK_CONTINUE',
      expectedEvent: 'UI_CONTINUE',
      dimUnrelatedUI: true,
      wrongActionHint:
        'Review your Chrono Core energy display and click Continue.',
    },
    {
      stepNumber: 3,
      id: 'EXTRACT_TIME',
      title: 'Extract Time',
      message:
        'Some objects contain stored time. Select the highlighted tree and click Extract Time.',
      highlightedUIControl: 'EXTRACT_BUTTON',
      highlightedObjectId: 'mature-tree',
      cameraFocusPosition: { x: -5, y: 0, z: -2 },
      requiredAction: 'EXTRACT_TIME',
      expectedEvent: 'CHRONO_ACTION_EXTRACT',
      dimUnrelatedUI: true,
      wrongActionHint:
        'Select the highlighted Mature Tree in PAST (1920) and click Extract Time.',
    },
    {
      stepNumber: 4,
      id: 'TRANSFER_TIME',
      title: 'Transfer Time',
      message: 'Now transfer the collected time to the seed.',
      highlightedUIControl: 'TRANSFER_BUTTON',
      highlightedObjectId: 'seed-plot',
      cameraFocusPosition: { x: -3, y: 0, z: 0 },
      requiredAction: 'TRANSFER_TIME',
      expectedEvent: 'CHRONO_ACTION_TRANSFER',
      dimUnrelatedUI: true,
      wrongActionHint:
        'Select the highlighted Small Seed near the riverbank and click Transfer Time.',
    },
    {
      stepNumber: 5,
      id: 'TIMELINE_SWITCHING',
      title: 'Timeline Switching',
      message:
        'Your actions can change the future. Switch timelines to discover the result.',
      highlightedUIControl: 'TIMELINE_FUTURE',
      highlightedObjectId: null,
      cameraFocusPosition: null,
      requiredAction: 'SWITCH_TIMELINE',
      expectedEvent: 'TIMELINE_CHANGED_FUTURE',
      dimUnrelatedUI: true,
      wrongActionHint:
        'Select FUTURE – 2126 in the Timeline Selector to see the result.',
    },
    {
      stepNumber: 6,
      id: 'DISCOVER_RESULT',
      title: 'Discover the Result',
      message:
        'Look what you have created! Your action in the past has changed the future.',
      highlightedUIControl: 'CONTINUE_BUTTON',
      highlightedObjectId: 'seed-plot',
      cameraFocusPosition: { x: 0, y: 0, z: 0 },
      requiredAction: 'CLICK_CONTINUE',
      expectedEvent: 'UI_CONTINUE',
      dimUnrelatedUI: true,
      wrongActionHint:
        'Observe the Giant Root Bridge spanning the river and click Continue.',
    },
    {
      stepNumber: 7,
      id: 'CROSS_BRIDGE',
      title: 'Cross the Bridge',
      message: 'The path is ready. Follow the roots to cross the river.',
      highlightedUIControl: 'CROSS_BRIDGE_BUTTON',
      highlightedObjectId: 'seed-plot',
      cameraFocusPosition: { x: 0, y: 0, z: 0 },
      requiredAction: 'CROSS_BRIDGE',
      expectedEvent: 'GUIDED_MOVEMENT_ARRIVED',
      dimUnrelatedUI: true,
      wrongActionHint:
        'Cross the Giant Root Bridge to reach the East Bank (4, 0, 0).',
    },
    {
      stepNumber: 8,
      id: 'ACTIVATE_CHRONO_ANCHOR',
      title: 'Activate the Chrono Anchor',
      message:
        'Every journey through time leaves an impact. Activate the Chrono Anchor to complete your first mission.',
      highlightedUIControl: 'ACTIVATE_ANCHOR_BUTTON',
      highlightedObjectId: 'chrono-anchor',
      cameraFocusPosition: { x: 6, y: 0, z: 0 },
      requiredAction: 'ACTIVATE_ANCHOR',
      expectedEvent: 'PUZZLE_COMPLETED',
      dimUnrelatedUI: true,
      wrongActionHint:
        'Activate the highlighted Chrono Anchor on the East Bank in FUTURE (2126).',
    },
    {
      stepNumber: 9,
      id: 'TUTORIAL_COMPLETION',
      title: 'Tutorial Completion',
      message:
        'Mission Completed — The Broken Bridge. Continue to Level 2 or replay to practice.',
      highlightedUIControl: 'CONTINUE_TO_LEVEL_2',
      highlightedObjectId: null,
      cameraFocusPosition: null,
      requiredAction: 'FINISH_TUTORIAL',
      expectedEvent: 'UI_CONTINUE',
      dimUnrelatedUI: false,
      wrongActionHint: 'Click Continue to Level 2 to finish the tutorial.',
    },
  ],
});
