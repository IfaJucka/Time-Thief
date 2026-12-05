/**
 * Single centralized keyboard control mapping for TIME THIEF 3D interactions.
 * E / F and 1 / 2 / 3 match docs/GAME_DESIGN.md & PRD.md; Enter activates nearby
 * Chrono Anchor or Energy Well (not specified in docs); C triggers dev GuidedCrossing.
 */
export const CONTROLS = {
  EXTRACT: { code: 'KeyE', label: 'E' },
  TRANSFER: { code: 'KeyF', label: 'F' },
  INSPECT: { code: 'KeyR', label: 'R' },
  ACTIVATE: { code: 'Enter', label: 'Enter' },
  GUIDED_CROSSING_DEV: { code: 'KeyC', label: 'C' },
  TUTORIAL_STEP_DEV: { code: 'KeyT', label: 'T' },
  TIMELINE_PAST: { key: '1', label: '1' },
  TIMELINE_PRESENT: { key: '2', label: '2' },
  TIMELINE_FUTURE: { key: '3', label: '3' },
} as const;
