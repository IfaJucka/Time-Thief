import type { TutorialStepDefinition } from '../../shared';

/**
 * Canonical 9-step tutorial specification from `docs/TUTORIAL_FLOW.md`
 * strictly typed against `TutorialStepDefinition`.
 * Used for read-only reference metadata and test fixtures; live tutorial state
 * always comes from `GameSessionState.tutorial`.
 */
export const BROKEN_BRIDGE_TUTORIAL_STEPS: readonly TutorialStepDefinition[] = [
  {
    stepNumber: 1,
    id: 'INTRODUCTION',
    title: 'Welcome, Time Thief',
    message:
      'Welcome, Time Traveler. The bridge ahead has collapsed across fractured eras, and the river blocks your path. Use WASD to move when exploring, and follow Chrono Guide to restore the crossing.',
    highlightedUIControl: 'CONTINUE_BUTTON',
    highlightedObjectId: 'river-bridge',
    cameraFocusPosition: { x: 0, y: 0.5, z: 0 },
    requiredAction: 'CLICK_CONTINUE',
    expectedEvent: 'UI_CONTINUE',
    dimUnrelatedUI: true,
    wrongActionHint: 'Select Continue to begin your Chrono Core briefing.',
  },
  {
    stepNumber: 2,
    id: 'INTRODUCE_CHRONO_CORE',
    title: 'Discover the Chrono Core',
    message:
      'This is the Chrono Core. It holds 100 Chrono Energy to Extract Time (E) and Transfer Time (F), while shifting timelines (1, 2, 3) costs zero energy.',
    highlightedUIControl: 'CHRONO_CORE_HUD',
    highlightedObjectId: null,
    cameraFocusPosition: null,
    requiredAction: 'CLICK_CONTINUE',
    expectedEvent: 'UI_CONTINUE',
    dimUnrelatedUI: true,
    wrongActionHint: 'Inspect your Chrono Core energy meter and select Continue.',
  },
  {
    stepNumber: 3,
    id: 'EXTRACT_TIME',
    title: 'Extract Time from Mature Tree',
    message:
      'Some objects contain stored time. Select the highlighted Mature Tree in PAST (1920) and press Extract Time (E).',
    highlightedUIControl: 'EXTRACT_BUTTON',
    highlightedObjectId: 'mature-tree',
    cameraFocusPosition: { x: -4, y: 1.8, z: -2 },
    requiredAction: 'EXTRACT_TIME',
    expectedEvent: 'CHRONO_ACTION_EXTRACT',
    dimUnrelatedUI: true,
    wrongActionHint: 'Not yet. First, extract time from the Mature Tree in PAST (1920).',
  },
  {
    stepNumber: 4,
    id: 'TRANSFER_TIME',
    title: 'Transfer Time to the Seed',
    message:
      'Now transfer the collected Growth Time charge into the Dormant Seed near the riverbank (F).',
    highlightedUIControl: 'TRANSFER_BUTTON',
    highlightedObjectId: 'seed-plot',
    cameraFocusPosition: { x: -3.5, y: 0.6, z: 1.5 },
    requiredAction: 'TRANSFER_TIME',
    expectedEvent: 'CHRONO_ACTION_TRANSFER',
    dimUnrelatedUI: true,
    wrongActionHint: 'Transfer your held Growth Time into the Dormant Seed first.',
  },
  {
    stepNumber: 5,
    id: 'TIMELINE_SWITCHING',
    title: 'Switch to FUTURE (2126)',
    message:
      'Your actions in the past echo across centuries. Switch timelines to FUTURE — 2126 (3) to discover what grew.',
    highlightedUIControl: 'TIMELINE_FUTURE',
    highlightedObjectId: null,
    cameraFocusPosition: null,
    requiredAction: 'SWITCH_TIMELINE',
    expectedEvent: 'TIMELINE_CHANGED_FUTURE',
    dimUnrelatedUI: true,
    wrongActionHint: 'Select FUTURE — 2126 (Shortcut 3) to inspect the future outcome.',
  },
  {
    stepNumber: 6,
    id: 'DISCOVER_RESULT',
    title: 'Discover the Giant Root Bridge',
    message:
      'Look what you have created! The infused seed matured into a Giant Root Bridge spanning the river chasm.',
    highlightedUIControl: 'CONTINUE_BUTTON',
    highlightedObjectId: 'seed-plot',
    cameraFocusPosition: { x: 0, y: 1.2, z: 0 },
    requiredAction: 'CLICK_CONTINUE',
    expectedEvent: 'UI_CONTINUE',
    dimUnrelatedUI: true,
    wrongActionHint: 'Observe the Giant Root Bridge and press Continue.',
  },
  {
    stepNumber: 7,
    id: 'CROSS_BRIDGE',
    title: 'Cross the Bridge',
    message:
      'The root pathway is ready across the chasm. Use Cross Bridge to traverse safely to the East Bank.',
    highlightedUIControl: 'CROSS_BRIDGE_BUTTON',
    highlightedObjectId: 'seed-plot',
    cameraFocusPosition: { x: 2, y: 1, z: 0 },
    requiredAction: 'CROSS_BRIDGE',
    expectedEvent: 'GUIDED_MOVEMENT_ARRIVED',
    dimUnrelatedUI: true,
    wrongActionHint: 'Click CROSS BRIDGE to cross the root pathway to the East Bank.',
  },
  {
    stepNumber: 8,
    id: 'ACTIVATE_CHRONO_ANCHOR',
    title: 'Activate the Chrono Anchor',
    message:
      'Every journey through time leaves an impact. Activate the glowing Chrono Anchor on the East Bank in FUTURE (2126).',
    highlightedUIControl: 'ACTIVATE_ANCHOR_BUTTON',
    highlightedObjectId: 'chrono-anchor',
    cameraFocusPosition: { x: 5, y: 1.2, z: 0 },
    requiredAction: 'ACTIVATE_ANCHOR',
    expectedEvent: 'PUZZLE_COMPLETED',
    dimUnrelatedUI: true,
    wrongActionHint: 'Activate the Chrono Anchor on the East Bank to stabilize the timeline.',
  },
  {
    stepNumber: 9,
    id: 'TUTORIAL_COMPLETION',
    title: 'Mission Completed',
    message:
      'Temporal harmony restored. You have mastered the Chrono Core — prepare for the Lost Kingdom beyond the bridge.',
    highlightedUIControl: 'CONTINUE_TO_LEVEL_2',
    highlightedObjectId: 'chrono-anchor',
    cameraFocusPosition: null,
    requiredAction: 'FINISH_TUTORIAL',
    expectedEvent: 'PUZZLE_COMPLETED',
    dimUnrelatedUI: false,
    wrongActionHint: 'Review your Level 1 Completion & Timeline Impact Report.',
  },
];
