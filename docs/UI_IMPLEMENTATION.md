# Frontend Implementation Architecture — TIME THIEF (`src/ui/`)

**Owner:** Member A (Frontend Developer)
**Branch:** `feature/ui-theme-and-menus`
**Status:** Milestones 1.5, 2.0, 2.5, 3.0 & 3.5 Frontend UI Implemented and Verified (Awaiting Member B 3D Telemetry, Member C `GameEnginePort`, and Project Lead `src/App.tsx` Gameplay HUD Integration)

---

## 1. Frontend Architecture

The presentation layer lives inside `src/ui/` and communicates exclusively with `src/shared/` contracts and `src/bridge/` (`UIGameAdapter` and `bindUIEventSink`). Zero Three.js, `@react-three/fiber`, `src/game3d/`, or `src/logic/` imports appear anywhere inside `src/ui/`.

```text
src/ui/
├── components/   # Reusable DARK CHRONO UI primitives (Button, Panel, Modal, Card, Badges, Portals, LevelCard)
├── data/         # Static 5-world/25-level catalog, 9-step tutorial reference, and localSaveStorage helper
├── hud/          # Full-screen Gameplay HUD, TimelineSwitcher, ChronoEnergyBar, ObjectivePanel, InteractionPrompt, ChronoGuidePanel
├── screens/      # MainMenu, WorldSelect, LevelSelect, PauseModal, SettingsModal, LevelCompletionScreen
├── styles/       # darkChrono.css (design tokens, responsive breakpoints, accessibility & motion rules)
└── index.ts      # Public UI barrel exports
```

---

## 2. Main Menu Structure (`src/ui/screens/MainMenu.tsx`)

- **Initial Screen:** Rendered first by `src/App.tsx` with **TIME THIEF** branding, `PAST (1920)` / `PRESENT (2026)` / `FUTURE (2126)` era chips, and atmospheric orbital ring.
- **Navigation Actions:**
  - **New Game:** Checks `readLocalSave()`. If a valid local save exists, opens an overwrite confirmation modal before starting (`MVP_LEVEL_ID` via `uiAdapter.startLevel`); clears local save only upon successful start.
  - **Continue:** Disabled when no valid save exists. When a valid `SaveProgressData` exists, restores it via `restoreSavedProgress(uiAdapter)` (`uiAdapter.loadSaveData`) without resetting saved session progress when already loaded.
  - **Enter 3D Preview:** Launches the preserved Phase 1 `<GameCanvas />` + `<PreviewOverlay />` route in `src/App.tsx`.
  - **Select World:** Opens `WorldSelect` (built-in campaign navigation when `onSelectWorld` is omitted, or delegates to parent router when provided).
  - **Settings & Credits:** Opens `SettingsModal` and the built-in Credits modal.
  - **Corrupted/Incompatible Save Recovery:** Displays an error banner with a **Clear Invalid Save** action if stored JSON fails validation or schema checks.

---

## 3. World & Level Selection (`WorldSelect.tsx`, `LevelSelect.tsx`)

- **Metadata (`src/ui/data/campaignCatalog.ts`):** Defines `CAMPAIGN_WORLDS` (`WorldDefinition[]` for Worlds 1–5 using `DARK_CHRONO_COLORS.WORLD_ACCENTS`) and `CAMPAIGN_LEVELS` (`LevelDefinition[]` for Levels 1–25 matching `docs/LEVEL_DESIGN.md`).
- **Portals (`src/ui/components/WorldPortal.tsx`):** Arched orbital portal frames with custom SVG/CSS environment silhouettes, completion `ProgressIndicator`, Chrono Fragment badge, and lock veils on Worlds 2–5 until `WorldProgressState` unlocks them.
- **Level Cards (`src/ui/components/LevelCard.tsx`):** Displays era artwork, difficulty badge, `StarRating` (`0–3`), best completion stats (`bestRemainingEnergy`, `bestCompletionMs`, `actionsTaken`), and special Antique Gold tutorial highlight for Level 1 (`THE BROKEN BRIDGE`).
- **Fallback Baseline:** When `worldProgress` / `sessionState` / `exportSaveData()` are `null`, `createInitialWorldProgressBaseline()` renders only World 1 and Level 1 unlocked (`0%`, `0` stars) without fabricating completion data.

---

## 4. Gameplay HUD (`src/ui/hud/`)

- **`GameHUD.tsx`:** Root overlay uses `pointer-events: none` so `<GameCanvas />` camera orbit remains interactive; panels and controls set `pointer-events: auto`.
  - **Top-Left (`ObjectivePanel.tsx`):** Displays live level title and `PuzzleObjective[]` completion state (or `Logic Engine Offline` when unattached).
  - **Top-Center (`TimelineSwitcher.tsx`):** `PAST (1920)`, `PRESENT (2026)`, `FUTURE (2126)` buttons (`1`, `2`, `3` shortcuts, `0 Energy`), synced strictly to `sessionState.timeline.activeEra`.
  - **Top-Right (`ChronoEnergyBar.tsx` + Utilities):** `0–100` animated meter with mid/low energy color shifts, held `TimeCharge` slot, `Save` button, and `Pause (Esc)` button.
  - **Lower-Center (`InteractionPrompt.tsx`):** Renders contextual `[E] Extract Time`, `[F] Transfer Time`, `Activate Chrono Anchor`, `Collect Energy Well`, and `Inspect` buttons strictly from `nearbyObjectId` and `energyWells`.
  - **Bottom-Center Dock:** `Extract Time` (`E`, `-25`) and `Transfer Time` (`F`, `-25`) buttons guarded by `pendingRef` against duplicate dispatches and disabled automatically when energy is `< 25`, charge slot state disagrees, paused, or offline.

---

## 5. Local Save/Load (`src/ui/data/localSaveStorage.ts`)

- Key: `DEFAULT_LOCAL_SAVE_KEY = 'time-thief:save:v1'`.
- Strictly validates against `SAVE_SCHEMA_VERSION`, `WORLD_IDS`, `ENDING_IDS`, `GameSettingsData` bounds, and `WorldProgressState` structure via `validateSaveProgressData()`.
- Refuses to overwrite valid local saves with null exports (`uiAdapter.exportSaveData() === null`) or invalid payloads.
- Handles unavailable `localStorage`, missing saves, corrupted JSON, and schema mismatches explicitly.

---

## 6. Chrono Guide & Tutorial UI (`ChronoGuidePanel.tsx`, `tutorialMetadata.ts`)

- Driven exclusively by `GameSessionState.tutorial` (`TutorialState` from `src/shared/tutorial.types.ts`) across all 9 steps (`1/9`–`9/9`).
- **Highlighting & Dimming:** Applies `.dc-tutorial-highlight` and `.dc-tutorial-dimmed` based on `tutorial.highlightedUIControl` (`TutorialUIHighlightTarget`) and `tutorial.dimUnrelatedUI`.
- **Wrong-Action Feedback:** Displays `tutorial.feedbackMessage` verbatim inside `.dc-guide-feedback` (`role="alert"`).
- **Step 7 (`CROSS BRIDGE`):** Dispatches via `uiAdapter.advanceTutorial()` (or optional `onCrossBridge`), never inventing new `UIGameAdapter` methods or faking traversal.
- **Skip & Replay:** `Skip Tutorial` prompts with confirmation before calling `uiAdapter.skipTutorial()`; `SettingsModal` triggers `uiAdapter.replayTutorial()`.

---

## 7. Level Completion & Timeline Impact Report (`LevelCompletionScreen.tsx`)

- Displays **MISSION COMPLETED — [LEVEL TITLE]**, crest/particle celebration, `StarRating`, remaining/spent Chrono Energy, actions, timeline switches, elapsed time, and `TimelineImpactEntry[]` (`Before → After`) cards.
- Next-level continuation (`Continue to Level 2`) stays disabled unless `WorldProgressState` confirms `forgotten-gate` is unlocked.
- Renders a clean `Completion Telemetry Unavailable` state if `completionInfo === null`.

---

## 8. Component Hierarchy & Styling Conventions

- **Primitives:** `Button`, `Panel`, `Modal` (with Escape + Tab focus trap + focus restoration), `Card`, `StarBadge`, `StarRating`, `LockBadge`, `SectionHeading`, `ProgressIndicator`, `WorldPortal`, `LevelCard`.
- **DARK CHRONO Tokens (`src/ui/styles/darkChrono.css`):** `#10131C`, `#171E32`, `#D6A84F`, `#42D9D0`, `#C5CEDB`, `#8B70C9`, plus timeline accents (`#C9954B`, `#42BFC2`, `#9169DC`) and `[data-high-contrast='true']` / `@media (prefers-reduced-motion: reduce)` / `@media (max-width: 960px)` / `@media (max-width: 780px)` responsive rules.

---

## 9. Adapter Integration & Event Subscriptions

- **Commands via `UIGameAdapter`:** `startLevel`, `restartLevel`, `selectTimeline`, `extractTime`, `transferTime`, `inspectObject`, `activateAnchor`, `collectEnergyWell`, `advanceTutorial`, `skipTutorial`, `replayTutorial`, `exportSaveData`, `loadSaveData`, `setPaused`.
- **Events via `bindUIEventSink(bridge, sink)`:** `onStateUpdated`, `onTimelineChanged`, `onChronoAction`, `onEnergyWellCollected`, `onPuzzleCompleted`, `onTutorialStepStarted`, `onTutorialStepCompleted`, `onTutorialSkipped`, `onTutorialCompleted`, `onError`, with guaranteed `Unsubscribe` cleanup on unmount.

---

## 10. Team Dependencies & Project Lead Integration Instructions

- **Member B (`src/game3d/`):** Provide 3D world preview assets/thumbnails, `UPDATE_PLAYER_POSITION` + `nearbyObjectId` proximity selection, `TutorialCameraDirector` focus, and Step 7 waypoint traversal + arrival signal.
- **Member C (`src/logic/`):** Implement and attach `GameEnginePort` (timeline switching, Chrono Core `100/25/25/0` math, causal rules, `TutorialProgressionManager`, `WorldProgressionManager`, `SaveProgressData` export/load, and `LevelCompletionInfo` generation).
- **Project Lead (`src/App.tsx`):**
  1. Replace or toggle `<PreviewOverlay />` in `src/App.tsx` with `<GameHUD bridge={bridge} uiAdapter={uiAdapter} onPause={openPauseModal} />` once `GameEnginePort` is attached.
  2. Persist `settings` via `localStorage` on change and invoke `exportAndSaveProgress(uiAdapter)` on level completion / puzzle completion events.
  3. Wire Level 1 `onContinueToNextLevel` and `onReturnToLevelSelect` routes when campaign navigation is lifted from `MainMenu` to `src/App.tsx`.
