# Frontend Integration Checklist — TIME THIEF (`src/ui/`)

This checklist separates completed Member A frontend deliverables from isolated fixture verification and pending cross-team integration tasks.

---

## 1. Completed Frontend Work (`src/ui/`)

- [x] **DARK CHRONO Design System (`src/ui/styles/darkChrono.css`):** Exact color tokens, timeline accents, high-contrast `[data-high-contrast='true']`, `@media (prefers-reduced-motion: reduce)`, desktop (`1280×720`), laptop (`1024×768`), tablet (`768×1024`), and mobile (`375×667`, `390×844`) responsive rules.
- [x] **Accessible Modal & Base Primitives (`src/ui/components/`):** `Button`, `Panel`, `Modal` (Tab focus trap + Escape close + trigger focus restoration), `Card`, `StarBadge`, `StarRating`, `LockBadge`, `SectionHeading`, `ProgressIndicator`, `WorldPortal`, `LevelCard`.
- [x] **Main Menu & Modals (`src/ui/screens/`):** `MainMenu` (New Game overwrite guard, Continue save restore, World/Level routing fallback, Credits modal, Clear Invalid Save recovery), `SettingsModal` (Audio, Graphics, Sensitivity, Control Hints, Tutorial Replay, High Contrast UI, OS-synced Reduced Motion status), `PauseModal` (Resume, Restart Level, Settings, Return to Main Menu).
- [x] **Campaign Navigation (`WorldSelect.tsx`, `LevelSelect.tsx`, `campaignCatalog.ts`):** All 5 themed portals and 25 canonical levels strictly matching `WorldDefinition` and `LevelDefinition`; unprogressed baseline locks Worlds 2–5 and Levels 2–25 cleanly.
- [x] **Gameplay HUD (`GameHUD.tsx`, `TimelineSwitcher.tsx`, `ChronoEnergyBar.tsx`, `ObjectivePanel.tsx`, `InteractionPrompt.tsx`):** Full-screen `pointer-events: none` layout, keyboard shortcuts (`1`/`2`/`3`/`E`/`F`/`Esc`), re-entrant action guard, offline unavailable state, and `bindUIEventSink(bridge, sink)` cleanup.
- [x] **Chrono Guide Tutorial (`ChronoGuidePanel.tsx`, `tutorialMetadata.ts`):** All 9 steps (`1/9`–`9/9`), `TutorialUIHighlightTarget` glow + `dimUnrelatedUI` dimming, engine-driven `feedbackMessage`, Step 7 `CROSS BRIDGE` button, Skip confirmation modal, and Replay connection.
- [x] **Level Completion (`LevelCompletionScreen.tsx`):** Mission header, stars (`0–3`), performance telemetry (`LevelCompletionInfo`), `TimelineImpactEntry[]` before/after report, missing telemetry fallback, and progression-gated `Continue to Level 2`.
- [x] **Local Persistence (`localSaveStorage.ts`):** `SAVE_SCHEMA_VERSION` validation, corrupt/missing/unavailable/incompatible-schema guards, and overwrite protection.

---

## 2. Tested Frontend Behavior (`npm run typecheck`, `npm run build`, `npm run test` + Browser QA)

- [x] **`tests/ui/localSaveStorage.test.ts`:** Missing save, unavailable `localStorage`, corrupted JSON, schema mismatch (`< 1` & `> 1`), invalid settings/progression bounds, save overwrite protection, and `UIGameAdapter` round-trip restore.
- [x] **`tests/ui/campaignNavigationAndSettings.test.ts`:** 5-world / 25-level catalog validation, World 1 unlocked / Worlds 2–5 locked baseline, Level 1 `THE BROKEN BRIDGE` highlight, Levels 2–5 locking cascade, real progression rendering, MainMenu/Settings/Pause markup.
- [x] **`tests/ui/hudBridgeIntegration.test.ts`:** Offline HUD state, live fixture energy/held charge/interaction prompt, `selectTimeline`, `extractTime`, `transferTime`, `setPaused`, and `bindUIEventSink` cleanup on unmount.
- [x] **`tests/ui/tutorialAndCompletion.test.ts`:** Steps 1–9 rendering & progress ratio, highlight/dimming classes, wrong-action `feedbackMessage`, `CROSS BRIDGE`, Chrono Anchor prompt, Skip/Replay events, unavailable bridge responses, and `LevelCompletionScreen` (0–3 stars, missing telemetry, Impact Report, locked/unlocked Level 2).
- [x] **Live Browser Visual QA (`http://localhost:5173/`):** Desktop (`1280×720`), Laptop (`1024×768`), Tablet (`768×1024`), and Mobile (`375×667`, `390×844`) layout checks with `0` console errors and `0` failed network requests.

---

## 3. Fixture-Only Verification (Pending Game Engine Attachment)

- [ ] **Live 9-Step Tutorial Execution:** Currently verified via isolated `GameSessionState` / `GameEnginePort` test fixtures in `tests/ui/tutorialAndCompletion.test.ts`; live browser cannot advance Steps 1–9 until Member C attaches `GameEnginePort`.
- [ ] **Live `LevelCompletionScreen` Transition:** Currently verified via `renderToStaticMarkup` fixtures; live browser transition requires `PUZZLE_COMPLETED` + `screen === 'COMPLETED'` from Member C.
- [ ] **Live `GameHUD` Extract / Transfer / Timeline Switch / Energy Recharge / Interaction Prompt:** Currently verified via `GameBridge` + stub engine in `tests/ui/hudBridgeIntegration.test.ts`; live browser routes show honest `LOGIC_PORT_UNAVAILABLE` / `<PreviewOverlay />` until `src/App.tsx` mounts `<GameHUD />`.

---

## 4. Pending Project Lead Integration (`src/App.tsx` & Contracts)

- [ ] Mount `<GameHUD bridge={bridge} uiAdapter={uiAdapter} onPause={openPauseModal} />` in `src/App.tsx` for active gameplay sessions instead of `<PreviewOverlay />`.
- [ ] Wire auto-save (`exportAndSaveProgress(uiAdapter)`) in `src/App.tsx` on `PUZZLE_COMPLETED` / level exit.
- [ ] Confirm whether Step 7 `CROSS BRIDGE` should continue dispatching `ADVANCE_TUTORIAL` or add a dedicated `CROSS_BRIDGE` command to `src/bridge/` + `src/shared/`.
- [ ] Optionally hoist `WorldSelect`, `LevelSelect`, and `LevelCompletionScreen` routing out of `MainMenu` / `GameHUD` into top-level `src/App.tsx` state once `GameEnginePort` drives `GameSessionState.screen`.

---

## 5. Pending Game-Engine & 3D World Functionality

- [ ] **Member C (`src/logic/`):** Implement `GameEnginePort` (`TimelineManager`, `ChronoCoreSystem`, `ObjectStateEngine`, `PuzzleValidator`, `LevelManager`, `WorldProgressionManager`, `TutorialProgressionManager`, `EventHistory`, `ImpactReportGenerator`) and call `bridge.attachLogic(engine)` at composition root.
- [ ] **Member B (`src/game3d/`):** Dispatch `UPDATE_PLAYER_POSITION` and `nearbyObjectId` updates via `GameBridge`, connect `TutorialCameraDirector` + `GuidedMovementController` (`GUIDED_MOVEMENT_ARRIVED` on Step 7), and bind `World3DEventSink` to object/era transitions.
