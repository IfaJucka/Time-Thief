# System Architecture — TIME THIEF

**Status:** **Phase 1 Implemented · Master Blueprint Updated for 5 Worlds / 25 Levels & Guided Tutorial**
*(Vite + React + TypeScript + Three.js/R3F + Vitest scaffold, baseline `<GameCanvas />`, `src/shared/`, and `src/bridge/` are **IMPLEMENTED**. Core gameplay systems, tutorial, 25 levels, and full UI screens are **PLANNED**; Supabase cloud features and extended abilities are **FUTURE**.)*

---

## 1. Architectural Overview

**TIME THIEF** is a browser-based, **stylized low-poly 3D, third-person time-travel puzzle adventure** structured around a **strict three-layer decoupled client architecture** across **5 worlds, 25 levels, and 3 timelines per world** (`1920`, `2026`, `2126`):

1. **Presentation & Optional Backend Layer (`src/ui/` & `src/backend/` — Member A):** React + TypeScript menus, World/Level Selection, Gameplay HUD, Chrono Guide tutorial overlay, Pause/Settings, Level/World Completion screens, local save/load adapter, and optional post-MVP Supabase cloud services (`src/backend/`).
2. **3D Engine Layer (`src/game3d/` — Member B):** React Three Fiber (`<Canvas>`), Three.js 3D scenes, `@react-three/drei` helpers, optional `@react-three/rapier` physics, `PlayerController`, `ThirdPersonCamera`, `EnvironmentManager` (5 worlds × 3 era visual variants over shared world layouts), `InteractionSystem`, guided tutorial camera/movement, and VFX.
3. **Pure Logic Layer (`src/logic/` & `tests/logic/` — Member C):** Pure TypeScript domain engine implementing `GameEnginePort` (from `src/shared/`) and owning `TimelineManager`, `ChronoCoreSystem`, `ObjectStateEngine`, `PuzzleValidator`, `LevelManager`, `WorldProgressionManager`, `TutorialProgressionManager`, `EventHistory`, `ImpactReportGenerator`, and Vitest unit tests.
4. **Shared Contracts & Bridge (`src/shared/`, `src/bridge/` — Project Lead):** Single source of truth for types, constants, and `GameEnginePort` (`src/shared/`), plus the single `GameBridge` coordinator and adapters (`src/bridge/`).

### Mandatory Architectural Boundaries
1. **React UI stays separate from 3D world implementation:** `src/ui/` renders 2D HTML/CSS overlays and never manipulates Three.js meshes, cameras, or physics bodies directly.
2. **React Three Fiber renders the 3D game inside a `<Canvas>`:** `App.tsx` hosts `<GameCanvas />` while keeping 3D systems inside `src/game3d/`.
3. **`src/logic/` remains 100% pure TypeScript:** It MUST NOT import from `src/bridge/`, `src/ui/`, `src/game3d/`, `react`, `react-dom`, `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/rapier`, `window`, or `document`. It depends solely on `src/shared/`.
4. **Single `GameBridge` instance:** Never create duplicate `GameBridge` instances; `src/bridge/` routes all commands and immutable `GameSessionState` snapshots between UI, 3D, and Logic.
5. **`src/shared/` is the single source of truth:** Reuse existing shared contracts; propose any needed extensions to the Project Lead for approval before editing `src/shared/`.
6. **Data-driven reuse over hardcoding:** Do not build 25 separate puzzle engines or 15 unrelated 3D world maps. Define worlds, levels, causal rules, and tutorial steps declaratively.
7. **Avoid monolithic components & circular dependencies:** Keep `App.tsx` thin and maintain strict acyclic imports (`UI → Bridge → Shared ← Logic`, `Game3D → Bridge → Shared`).

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph UI["Presentation Layer - React (src/ui/ - Member A)"]
        Menus["MainMenu, WorldSelect (5), LevelSelect (5/World)"]
        HUD["GameplayHUD (Energy, Timeline, Objective, Extract/Transfer)"]
        GuideUI["ChronoGuide Tutorial Panel"]
        Modals["Pause, Settings, LevelComplete, WorldComplete"]
    end

    subgraph Bridge["Bridge & Contracts (src/bridge/ & src/shared/)"]
        Shared["src/shared/ (Contracts, Constants & GameEnginePort)"]
        GameBridge["GameBridge (Single Coordinator)"]
        Adapters["UIGameAdapter & GameEventAdapter"]
    end

    subgraph Game3D["3D World Layer - Three.js / R3F (src/game3d/ - Member B)"]
        Canvas["GameCanvas & WorldSceneHost"]
        PlayerCtrl["PlayerController (WASD + Guided Tutorial Move)"]
        Cam["ThirdPersonCamera (+ Tutorial Focus Target)"]
        EnvMgr["EnvironmentManager (5 Worlds x 3 Era Variants)"]
        Interact["InteractionSystem (Highlight, E/F, Chrono Anchor)"]
    end

    subgraph Logic["Pure Game Logic Layer (src/logic/ - Member C)"]
        LevelMgr["LevelManager & WorldProgressionManager"]
        TutorialMgr["TutorialProgressionManager (9-Step Event-Driven)"]
        TimelineMgr["TimelineManager & ChronoCoreSystem"]
        PuzzleEng["ObjectStateEngine & Data-Driven PuzzleValidator"]
        History["EventHistory & ImpactReportGenerator"]
    end

    subgraph SaveLayer["Persistence (Local MVP -> Optional Supabase FUTURE)"]
        LocalSave["Save/Load Adapter (localStorage in MVP)"]
        Supa["src/backend/ Supabase (FUTURE)"]
    end

    Menus --> Adapters
    HUD --> Adapters
    GuideUI --> Adapters
    Modals --> Adapters

    Adapters <--> GameBridge
    GameBridge --> Shared
    GameBridge --> Logic
    Logic --> Shared
    Adapters <--> Game3D

    LevelMgr --> PuzzleEng
    TutorialMgr --> PuzzleEng
    TimelineMgr --> PuzzleEng
    PuzzleEng --> History

    Canvas --> PlayerCtrl
    Canvas --> Cam
    Canvas --> EnvMgr
    Canvas --> Interact

    Adapters -. "Save/Load Snapshot" .-> LocalSave
    LocalSave -. "FUTURE Cloud Sync" .-> Supa
```

---

## 3. Data-Driven 5-World / 25-Level & Shared World-State Architecture

### 3.1 Shared Geography & Three Timeline Variants
- Each of the **5 worlds** defines a reusable base terrain/landmark template (`WorldLayout`) and world-specific color/lighting accents layered atop the **DARK CHRONO** base (`#10131C`, `#171E32`).
- Every level within a world renders all three eras (`PAST 1920`, `PRESENT 2026`, `FUTURE 2126`) at the **exact same `(x, y, z)` coordinates** while swapping era lighting, materials, structures, foliage, technology, and traversable routes.
- **No 15 Unrelated Maps:** Member B builds 5 reusable world environment kits with parameterized `timeline: TimelineEra` visual presets (`1920`, `2026`, `2126`), plus level-specific interactive `ObjectView` props.

### 3.2 Reusable Data-Driven Puzzle Engine (`src/logic/`)
- Instead of 25 custom `if/else` level scripts, levels are declared via reusable `LevelDefinition` data objects:
  - Initial `WorldObject` definitions with `statesByEra` (`PAST`, `PRESENT`, `FUTURE`)
  - Declarative `CausalRule[]` entries (`when object X reaches state S in era E → mutate target object Y in era E2`)
  - Ordered `PuzzleObjective[]` prerequisites (e.g., sequence checks for multi-mechanism levels like Levels 4, 7, 9, 17, 23, 24)
  - Completion anchor & ending choices (for Level 25)
- `ObjectStateEngine` and `PuzzleValidator` evaluate any level uniformly from its `LevelDefinition`.

### 3.3 Event-Driven Tutorial System (`TutorialProgressionManager`)
- Level 1 (*The Broken Bridge*) activates `TutorialState` with 9 ordered steps led by **Chrono Guide** (see [`docs/TUTORIAL_FLOW.md`](TUTORIAL_FLOW.md)).
- Each step defines: `stepIndex` (`1..9`), `message`, `highlightedUIControl`, `highlightedObjectId`, `cameraFocusTarget`, `allowedCommands` (blocking unrelated actions and emitting a gentle correction hint), and `completionTrigger` (`UI_CONTINUE`, `CHRONO_ACTION`, `TIMELINE_CHANGED`, `GUIDED_ARRIVAL`, `PUZZLE_COMPLETED`).
- Completion persists a `tutorialCompleted` flag so experienced players can **Skip Tutorial** on replay, while Level 2+ automatically switches to standard third-person controls.

### 3.4 World & Level Progression + Save/Load Architecture
- `WorldProgressionManager` & `LevelManager` enforce unlocking declaratively:
  - World `1` unlocked initially; World `N` (`2..5`) unlocks when all `5` levels in World `N - 1` have status `'COMPLETED'`.
  - Within an unlocked world, Level `1` of that world is unlocked; completing Level `k` unlocks Level `k + 1`.
- Tracked per-level record (`LevelProgressRecord`): `status`, `stars` (`0..3`), `bestRemainingEnergy`, `actionsTaken`, `bestCompletionMs`, `objectivesCompleted`, `collectiblesFound`.
- Pure TypeScript save/load contracts serialize/deserialize a plain JSON `SaveProgressData` object in `src/logic/`; `src/ui/` or `src/bridge/` persists it to `localStorage` for the offline MVP (and optionally syncs to `src/backend/` Supabase in Future phases).

---

## 4. Team Implementation Blueprints

### 4.1 Frontend Implementation Blueprint (`src/ui/` & `src/backend/` — Member A) *(PLANNED)*
Member A builds responsive **DARK CHRONO** React screens driven strictly by `UIGameAdapter` and `UIHudEventSink` (zero fake hardcoded numbers):
1. **Main Menu (`screens/MainMenu.tsx`):** Logo, atmospheric backdrop, **New Game** (starts Level 1 tutorial), **Continue** (loads saved `SaveProgressData`), **Select World**, **Settings**, **Credits**.
2. **World Selection (`screens/WorldSelect.tsx`):** 5 themed world portals showing world name, environment preview, story blurb, completion `%`, completed count (`X / 5`), locked/unlocked badge, **Enter World** button, and unlock transition animation when a new world unlocks.
3. **Level Selection (`screens/LevelSelect.tsx`):** 5 level cards per world showing level number, name, preview thumbnail, difficulty badge, locked/unlocked/completed status, and earned stars (`0–3`).
4. **Gameplay Screen & HUD (`hud/GameHUD.tsx`):** Hosts `<GameCanvas />` beneath interactive HUD panels: `TimelineSwitcher` (`PAST 1920` / `PRESENT 2026` / `FUTURE 2126`), `ChronoEnergyBar` (`0–100` + held charge slot), **Extract Time** [`E`] & **Transfer Time** [`F`] buttons, current objective tracker, proximity interaction prompt, and Pause button.
5. **Tutorial Instruction System (`hud/ChronoGuidePanel.tsx`):** Displays one Chrono Guide step at a time, progress indicator (`1/9`–`9/9`), gentle correction toast on wrong clicks, dimming mask over unrelated UI, pulse highlight on active control, **Cross Bridge** guided button (Step 7), and **Skip Tutorial** option.
6. **Pause & Settings (`screens/PauseModal.tsx`, `screens/SettingsModal.tsx`):** Resume, Restart Level, Return to Main Menu; settings for Sound Volume, Music Volume, Graphics Quality, Camera Sensitivity, Control Hints/Bindings, Tutorial Replay toggle, and Accessibility options.
7. **Completion Screens (`hud/LevelCompletionScreen.tsx`, `screens/WorldCompletionScreen.tsx`):** Shows stars, Chrono Energy remaining, actions performed (`LevelCompletionInfo` / Impact Report), **Next Level** / **Replay**, plus World Completion cinematic, recovered Chrono Fragment reveal, stats, and next-world unlock transition.
8. **Save/Load & Future Backend (`src/backend/` — FUTURE):** Local `localStorage` persistence wrapper for MVP; optional Supabase auth, cloud saves, and leaderboards in Phase 5+.

### 4.2 3D Game Implementation Blueprint (`src/game3d/` — Member B) *(Phase 1 Canvas IMPLEMENTED; Gameplay PLANNED)*
Member B builds the R3F 3D systems consuming `World3DEventSink` and dispatching via `GameBridge`:
1. **Third-Person Player Controller (`player/PlayerController.tsx`):** Camera-relative `WASD`/Arrow locomotion, smooth mesh rotation, terrain/bridge collision handling, `~10 Hz` throttled `UPDATE_PLAYER_POSITION` dispatches, logic-resolved safe spawn application on `TIMELINE_CHANGED`, and **Guided Movement Mode** (follows waypoint path across the Step 7 root bridge on tutorial trigger).
2. **Camera System (`camera/ThirdPersonCamera.tsx`):** Smooth damped follow camera with yaw orbit, `Raycaster` terrain obstruction pull-in, and **Tutorial Focus Override** (smoothly frames `TutorialState.cameraFocusPosition` such as the Mature Tree, Seed, Giant Roots, or Chrono Anchor).
3. **Five World Environments × Three Era Variants (`environment/`):** `EnvironmentManager` loads one of the 5 themed world kits (`LostKingdom`, `FallenCity`, `SunkenEra`, `FutureCollapse`, `TimelessVoid`) and applies `PAST` / `PRESENT` / `FUTURE` lighting, fog, sky, and reusable props over shared world coordinates.
4. **Interactive Object & Chrono Anchor System (`objects/`, `systems/InteractionSystem.ts`):** Proximity radius (`DEFAULT_INTERACTION_RADIUS`), **Chrono Cyan** (`#42D9D0`) highlight ring (amplified during active tutorial targets), keyboard `E` (Extract Time) / `F` (Transfer Time) + explicit `'chrono-anchor'` interaction, and swappable `GLTF/GLB` wrappers over low-poly placeholders.
5. **VFX & Transitions (`systems/`):** Subtle era-transition pulse on `TIMELINE_CHANGED`, Chrono Cyan particle stream on `CHRONO_ACTION`, and Chrono Fragment / Anchor completion glow.

### 4.3 Pure Game Logic Implementation Blueprint (`src/logic/` & `tests/logic/` — Member C) *(PLANNED)*
Member C builds 100% pure TypeScript modules (importing ONLY from `src/shared/`) implementing `GameEnginePort`:
1. **`TimelineManager` (`logic/timeline/`):** Switches `PAST` / `PRESENT` / `FUTURE` (`0` energy cost), validates era unlocks/constraints, and computes safe destination `player.position` from `WorldLayout` anchors.
2. **`ChronoCoreSystem` (`logic/chrono/`):** Manages `100` max Chrono Energy, `1` held charge slot, `EXTRACT_TIME` (`25`), `TRANSFER_TIME` (`25`), and energy-well pickups (`+50` in complex levels).
3. **`ObjectStateEngine` & `PuzzleValidator` (`logic/puzzle/`):** Data-driven engine evaluating declarative `CausalRule[]` across eras, ordered objective sequences, explicit `'chrono-anchor'` completion in `FUTURE` (or ending selection in Level 25), and reset behavior.
4. **`LevelManager` & `WorldProgressionManager` (`logic/progression/` or `logic/puzzle/`):** Loads `LevelDefinition`s by ID, tracks per-level stats/stars, enforces World `1` → `5` and Level `1` → `5` sequential unlocks, and generates `SaveProgressData`.
5. **`TutorialProgressionManager` (`logic/tutorial/`):** Event-driven 9-step state machine for Level 1 reacting to `GameEvent`s and rejecting out-of-step actions cleanly.
6. **`EventHistory` & `ImpactReportGenerator` (`logic/history/`, `logic/reports/`):** Records ordered `GameEvent`s and produces `LevelCompletionInfo` (`TimelineImpactEntry[]`, stars, energy remaining, elapsed time).

---

## 5. Implemented Shared Contracts & Bridge Reference (`P2.1 Complete`)

> **Status Notice:** All baseline and `P2.1` contracts in `src/shared/` and `src/bridge/` are **IMPLEMENTED** and verified via `npm run typecheck`, `npm run build`, and `npm test`.

### Newly Added `src/shared/` Contracts
- **`src/shared/constants.ts`:** Campaign constants (`TOTAL_WORLDS = 5`, `LEVELS_PER_WORLD = 5`, `TOTAL_LEVELS = 25`, `CHRONO_ENERGY_WELL_RECHARGE = 50`, `TUTORIAL_TOTAL_STEPS = 9`, `SAVE_SCHEMA_VERSION = 1`, `WORLD_IDS`, `CHRONO_FRAGMENT_IDS`, `ENDING_IDS`, and `DARK_CHRONO_COLORS.WORLD_ACCENTS`).
- **`src/shared/world.types.ts`:** `WorldId`, `WorldNumber`, `ChronoFragmentId`, `EnergyWellDefinition`, `CausalRule`, `WorldTheme`, and `WorldDefinition`.
- **`src/shared/puzzle.types.ts`:** `StarRating` (`0..3`), `EndingId`, `EndingOption`, `LevelDifficulty`, `LevelCompletionCondition`, `LevelCollectibleDefinition`, `LevelReward`, `LevelTutorialConfig`, and `LevelDefinition`.
- **`src/shared/tutorial.types.ts`:** `TutorialStepNumber` (`1..9`), `TutorialStepId`, `TutorialStatus`, `TutorialUIHighlightTarget`, `TutorialRequiredAction`, `TutorialExpectedEvent`, `TutorialStepDefinition`, and `TutorialState`.
- **`src/shared/progression.types.ts`:** `LevelUnlockStatus`, `WorldUnlockStatus`, `LevelProgressRecord`, `SingleWorldProgress`, `WorldProgressState`, `GameSettingsData`, `SaveProgressData`, and `SaveValidationResult`.
- **`src/shared/events.types.ts`:** Extends `GameEvent` with `TUTORIAL_STEP_STARTED`, `TUTORIAL_STEP_COMPLETED`, `TUTORIAL_SKIPPED`, `TUTORIAL_COMPLETED`, `ENERGY_WELL_COLLECTED`, `WORLD_UNLOCKED`, `CHRONO_FRAGMENT_COLLECTED`, and `ENDING_SELECTED`.
- **`src/shared/game.types.ts`:** Expands `GameScreen`, `LevelState`, `GameSessionState` (`worldProgress`, `tutorial`, `selectedEnding`), and `GameEnginePort` (`activateAnchor`, `collectEnergyWell`, `advanceTutorialStep`, `skipTutorial`, `replayTutorial`, `selectEnding`, `exportSaveData`, `loadSaveData`).

### Bridge Commands & Member Integration Guide (`src/bridge/`)
- **Commands (`BridgeCommand`):** `START_LEVEL`, `RESTART_LEVEL`, `SWITCH_TIMELINE`, `EXTRACT_TIME`, `TRANSFER_TIME`, `INSPECT_OBJECT`, `FOCUS_OBJECT`, `UPDATE_PLAYER_POSITION`, `SET_PAUSED`, `ACTIVATE_ANCHOR`, `COLLECT_ENERGY_WELL`, `ADVANCE_TUTORIAL`, `SKIP_TUTORIAL`, `REPLAY_TUTORIAL`, `SELECT_ENDING`, `LOAD_SAVE_DATA`.
- **Member A (`src/ui/`):** Drive screens, HUD, tutorial highlights, ending selection, and local `localStorage` save/load strictly through `UIGameAdapter` (`createUIGameAdapter`) and `bindUIEventSink` (`UIHudEventSink`).
- **Member B (`src/game3d/`):** Consume `GameSessionState` and `World3DEventSink` (`bindWorld3DEventSink`) for era visuals, object state updates, tutorial camera focus (`tutorial.cameraFocusPosition`), and energy well/ending interactions; dispatch `FOCUS_OBJECT`, `UPDATE_PLAYER_POSITION` (`~10 Hz`), `EXTRACT_TIME` (`E`), `TRANSFER_TIME` (`F`), `COLLECT_ENERGY_WELL`, and `ACTIVATE_ANCHOR`.
- **Member C (`src/logic/`):** Implement `GameEnginePort` importing **only** from `src/shared/` (zero `src/bridge/`, React, Three.js, or DOM imports), emitting `GameEvent`s and returning `LogicStepResult` snapshots.

---

## 6. Finalized MVP Integration Decisions *(Approved)*

1. **Input Ownership (`E` / `F` + React HUD Buttons):** `E` triggers **Extract Time** and `F` triggers **Transfer Time**; React HUD buttons also support both actions (plus guided tutorial buttons in Level 1). All input paths dispatch the exact same `GameBridge` commands.
2. **Player Position Synchronization (`~10 Hz` Throttled):** `PlayerController` throttles `UPDATE_PLAYER_POSITION` dispatches to `~10 Hz` (~`100 ms`), preventing unnecessary per-frame React HUD re-renders.
3. **Safe Timeline Switching Authority (Logic Decides, 3D Applies):** Pure logic (`src/logic/`) validates destination timelines and determines safe world coordinates (`GameSessionState.player.position`); `src/game3d/` applies the returned position to the player.
4. **Puzzle Completion Trigger (Explicit Anchor Interaction):** The player must explicitly interact with `'chrono-anchor'` in the target era (`FUTURE 2126` for Level 1); `PuzzleValidator` in `src/logic/` validates completion and emits `PUZZLE_COMPLETED`.

---

## 7. Current & Target Folder Structure

```text
Time-Thief/
├── application-setup/         # Setup, environment, script & Vercel docs (IMPLEMENTED)
├── docs/                      # Architecture, Game Design, 25-Level Design, Tutorial, Roadmap
├── public/assets/             # models/, textures/, audio/, fonts/ (Member B / A)
├── src/
│   ├── main.tsx               # React entry (IMPLEMENTED)
│   ├── App.tsx                # Thin composition shell (IMPLEMENTED)
│   ├── shared/                # Project Lead: Single source of truth (IMPLEMENTED — 9 files + index.ts)
│   ├── bridge/                # Project Lead: Single GameBridge + adapters (IMPLEMENTED — 5 files)
│   ├── ui/                    # Member A: React screens, HUD, tutorial UI, styles (Phase 1 preview IMPLEMENTED)
│   ├── backend/               # Member A: Optional future Supabase integration (FUTURE)
│   ├── game3d/                # Member B: R3F Canvas, player, camera, 5 worlds (Phase 1 Canvas IMPLEMENTED)
│   └── logic/                 # Member C: Pure TypeScript engine (PLANNED)
└── tests/logic/               # Member C: Vitest pure-logic unit tests (Baseline & P2.1 contract tests IMPLEMENTED)
```
