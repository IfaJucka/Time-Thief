# Phased Implementation Roadmap & Tasks (`docs/TASKS.md`)

**Status:** Phase 1 Complete · Master 9-Phase Roadmap Updated for 5 Worlds / 25 Levels & Guided Tutorial
*(Phase 1 tasks are **IMPLEMENTED**; Phases 2–9 are **PLANNED** or **FUTURE**.)*

---

## 1. Team Responsibility Matrix

| Role | Owned Paths | Core Responsibilities |
|---|---|---|
| **Project Lead** | `src/shared/`, `src/bridge/`, `docs/`, root configs | Shared contracts, `GameBridge`, architecture, cross-module integration, PR reviews, QA & Vercel deployment |
| **Member A** | `src/ui/`, `src/backend/` | React screens (Main Menu, World/Level Select, Pause, Settings, Level/World Completion), Gameplay HUD, Chrono Guide tutorial UI, save/load adapter, and optional future Supabase backend |
| **Member B** | `src/game3d/`, `public/assets/` | Third-person player controller, camera + tutorial focus, guided tutorial bridge crossing, 5 world environments × 3 timeline variants, interactive 3D objects, VFX/audio |
| **Member C** | `src/logic/`, `tests/logic/` | Pure TypeScript systems (`TimelineManager`, `ChronoCoreSystem`, `ObjectStateEngine`, `PuzzleValidator`, `LevelManager`, `WorldProgressionManager`, `TutorialProgressionManager`, `EventHistory`, `ImpactReportGenerator`) + Vitest tests |

---

## 2. Phase Dependency Flow

```text
[Phase 1: Foundation & Architecture — IMPLEMENTED]
   │
   ▼
[Phase 2: Core Game Systems (Member A, B, C in Parallel)]
   │
   ▼
[Phase 3: Level 1 Broken Bridge Interactive Tutorial (9-Step Chrono Guide)]
   │
   ▼
[Phase 4: World 1 – Levels 2–5 & World 1 Completion]
   │
   ├──► [Phase 5: World 2 – The Fallen City (Levels 6–10)]
   │         │
   │         ▼
   │    [Phase 6: World 3 – The Sunken Era (Levels 11–15)]
   │         │
   │         ▼
   │    [Phase 7: World 4 – The Future Collapse (Levels 16–20)]
   │         │
   │         ▼
   │    [Phase 8: World 5 – The Timeless Void & 3 Endings (Levels 21–25)]
   │
   ▼
[Phase 9: UI Polish, Audio, Testing, Optimization & Deployment]
```

---

## Phase 1 – Existing Foundation and Architecture *(IMPLEMENTED)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria |
|---|---|---|---|---|---|
| `P1.1` | Vite + React + TypeScript + Three.js/R3F/Drei + Vitest setup | Project Lead | None | **IMPLEMENTED** | `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `npm run typecheck/build/test` passing |
| `P1.2` | Core shared contracts (`src/shared/*`) & integration bridge (`src/bridge/*`) | Project Lead | `P1.1` | **IMPLEMENTED** | Pure `GameEnginePort`, `GameBridge`, `UIGameAdapter`, `gameEventAdapter`, zero circular deps |
| `P1.3` | Baseline `<GameCanvas />`, `LowPolyEnvironment`, `PlaceholderPlayer`, `ThirdPersonCamera`, `PreviewOverlay` | Project Lead | `P1.1` | **IMPLEMENTED** | Dark Chrono 3D preview scene renders cleanly inside React |
| `P1.4` | Master 25-level documentation, 9-step tutorial spec & finalized integration decisions | Project Lead | None | **IMPLEMENTED** | `PRD.md`, `GAME_DESIGN.md`, `LEVEL_DESIGN.md`, `TUTORIAL_FLOW.md`, `ARCHITECTURE.md`, `TASKS.md` consistent |

---

## Phase 2 – Core Game Systems *(PLANNED — Parallel Development)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria & Testing |
|---|---|---|---|---|---|
| `P2.1` | Extend `src/shared/` & `src/bridge/` contracts (`WorldDefinition`, `LevelDefinition`, `TutorialState`, `WorldProgressState`, `SaveProgressData`, tutorial/ending commands & events) | Project Lead | `P1.4` | **IMPLEMENTED** | `src/shared/*`, `src/bridge/*`, and Vitest contract tests pass `typecheck`, `build`, and `test`; Members A/B/C unblocked for parallel Phase 2 work |
| `P2.2` | Implement `TimelineManager`, `ChronoCoreSystem` (`100`/`25`/`25`/`0`), `ObjectStateEngine`, `PuzzleValidator`, `EventHistory`, `ImpactReportGenerator`, `LevelManager`, and `WorldProgressionManager` | Member C | `P2.1` | **PLANNED** | Pure TS only (zero React/Three/bridge imports); Vitest unit tests verify energy rules, causal rules, World 1 unlocked / 2–5 locked, and save/load serialization |
| `P2.3` | Implement `PlayerController` (`WASD` + `~10 Hz` position sync + safe era-switch position application), `ThirdPersonCamera` (raycast obstruction), `EnvironmentManager` (World 1 3-era lighting/geography), and `InteractionSystem` (`E`/`F`/anchor) | Member B | `P2.1` | **PLANNED** | Smooth third-person traversal, Chrono Cyan highlight, `E`/`F` dispatch `GameBridge` commands, no river/wall soft-locks |
| `P2.4` | Implement DARK CHRONO Main Menu, World Selection (5 portals: World 1 active, 2–5 locked), Level Selection (5 cards/world), Gameplay HUD (`TimelineSwitcher`, `ChronoEnergyBar`, Extract/Transfer buttons, Objective), Pause, Settings, and local `localStorage` save hook | Member A | `P2.1` | **PLANNED** | UI reflects live `GameSessionState` via `UIGameAdapter`; responsive on desktop (`1280×720+`) and mobile (`375×667+`); no disconnected buttons |

---

## Phase 3 – Broken Bridge Interactive Tutorial *(PLANNED — First Playable MVP)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria & Testing |
|---|---|---|---|---|---|
| `P3.1` | Implement event-driven `TutorialProgressionManager` (9-step sequence + wrong-action correction + skip/completion flag) | Member C | `P2.2` | **PLANNED** | Vitest tests verify Steps 1–9 advance strictly on expected `GameEvent`s and block out-of-step actions |
| `P3.2` | Build Level 1 *The Broken Bridge* 3D world (`PAST 1920` broken wood bridge/tree/seed → `PRESENT 2026` modern damaged bridge/young tree → `FUTURE 2126` giant root bridge/anchor), camera focus targets, and Step 7 guided `Cross Bridge` path | Member B | `P2.3`, `P3.1` | **PLANNED** | Smooth camera focus per step; guided crossing stops safely by Chrono Anchor without auto-completing |
| `P3.3` | Build `ChronoGuidePanel`, step progress indicator, UI element dimming/highlighting, and Level Completion / Timeline Impact Report screen (`Continue to Level 2`) | Member A | `P2.4`, `P3.1` | **PLANNED** | Player completes Level 1 from `New Game` using highlighted Chrono Guide buttons; tutorial completion persists |
| `P3.4` | End-to-end integration & QA of Level 1 Tutorial + Skip Tutorial replay flow | Project Lead + All | `P3.1`–`P3.3` | **PLANNED** | Zero console errors; Level 2 unlocks upon activating Chrono Anchor in `FUTURE (2126)` |

---

## Phase 4 – World 1: The Lost Kingdom (Levels 2–5) *(PLANNED)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria & Testing |
|---|---|---|---|---|---|
| `P4.1` | Author data-driven `LevelDefinition`s & causal rules for Levels 2–5 (*Forgotten Gate*, *Sleeping Forest*, *Lost Temple*, *King's Last Hour*) | Member C | `P3.4` | **PLANNED** | Vitest solution-path tests pass for every level 2–5 (including energy math & ordered mechanisms) |
| `P4.2` | Build reusable World 1 props (`CastleGate`, `Shrine`, `Aqueduct/Temple`, `RoyalClockTower`) and level layouts over the Lost Kingdom 3-era template | Member B | `P3.4`, `P4.1` | **PLANNED** | Standard `WASD`/mouse/`E`/`F` controls active; recognizable shared geography across `1920`/`2026`/`2126` |
| `P4.3` | Build World Completion screen (Chrono Fragment #1 reveal, world stats, World 2 unlock animation) | Member A | `P2.4`, `P4.1` | **PLANNED** | Completing Level 5 triggers World 1 Completion and unlocks World 2 in World Selection |

---

## Phase 5 – World 2: The Fallen City (Levels 6–10) *(PLANNED)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria & Testing |
|---|---|---|---|---|---|
| `P5.1` | Data-driven definitions & Vitest tests for Levels 6–10 (*Silent Streets*, *Powerless*, *Collapsed Tower*, *Last Signal*, *City That Never Was*) | Member C | `P4.1` | **PLANNED** | All 5 level puzzle solutions, generator/relay sequences, and Fragment #2 unlock verified by unit tests |
| `P5.2` | Build World 2 Fallen City 3-era environment kit (dark-blue lighting, streets, substation, tower, underground lab, reactor) | Member B | `P4.2`, `P5.1` | **PLANNED** | Smooth traversal & clear era transformations across `1920`, `2026`, `2126` |
| `P5.3` | Add World 2 steel-blue/cyan UI theme accents, portal preview, and World 2 → World 3 unlock flow | Member A | `P4.3`, `P5.1` | **PLANNED** | Completing Level 10 awards Fragment #2 and unlocks World 3 |

---

## Phase 6 – World 3: The Sunken Era (Levels 11–15) *(PLANNED)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria & Testing |
|---|---|---|---|---|---|
| `P6.1` | Data-driven definitions & Vitest tests for Levels 11–15 (*Beneath the Waves*, *Drowned Library*, *Coral Labyrinth*, *Frozen Civilization*, *Last Breath*) | Member C | `P5.1` | **PLANNED** | Coral growth states, archive sequence, obelisk locks, and Fragment #3 unlock pass Vitest suite |
| `P6.2` | Build World 3 Sunken Era 3-era environment kit (turquoise underwater lighting, ruins, library, coral maze, frozen plaza, sanctum) | Member B | `P5.2`, `P6.1` | **PLANNED** | Underwater movement/navigation, coral bridge colliders, and era transitions work smoothly |
| `P6.3` | Add World 3 ocean-blue/turquoise portal & completion presentation | Member A | `P5.3`, `P6.1` | **PLANNED** | Completing Level 15 awards Fragment #3 and unlocks World 4 |

---

## Phase 7 – World 4: The Future Collapse (Levels 16–20) *(PLANNED)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria & Testing |
|---|---|---|---|---|---|
| `P7.1` | Data-driven definitions & Vitest tests for Levels 16–20 (*Broken Future*, *Gravity Lost*, *Machine Awakens*, *Paradox Chamber*, *End of Tomorrow*) | Member C | `P6.1` | **PLANNED** | Overlapping era platforms, stabilizer sequence, 3-era shield vulnerabilities, and Fragment #4 unlock pass tests |
| `P7.2` | Build World 4 Future Collapse 3-era environment kit (purple-cyan lighting, floating platforms, gravity bay, shields, collapse core) | Member B | `P6.2`, `P7.1` | **PLANNED** | Moving/stabilized floating platform colliders stay synced with `src/logic/` states |
| `P7.3` | Add World 4 electric-purple/cyan portal & future-self story reveal beats | Member A | `P6.3`, `P7.1` | **PLANNED** | Completing Level 20 awards Fragment #4 and unlocks World 5 |

---

## Phase 8 – World 5: The Timeless Void & Final Endings (Levels 21–25) *(PLANNED)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria & Testing |
|---|---|---|---|---|---|
| `P8.1` | Data-driven definitions & Vitest tests for Levels 21–25 (*Beyond Time*, *Fragments of Memory*, *Infinite Loop*, *Final Paradox*, *Last Second*) including loop-reset mechanics and 3 ending branches | Member C | `P7.1` | **PLANNED** | Unit tests cover loop resets, 4-world memory synthesis, and all 3 endings (*Restore Time*, *Rewrite Time*, *Destroy the Core*) |
| `P8.2` | Build World 5 Timeless Void 3-era environment kit (cosmic purple-gold lighting, broken clocks, floating islands, memory dioramas, astrolabe finale) | Member B | `P7.2`, `P8.1` | **PLANNED** | Final confrontation scene & 3 ending visuals render cleanly |
| `P8.3` | Build Final Choice modal, Ending Cinematics (A/B/C), Credits, and Full Campaign Completion screen | Member A | `P7.3`, `P8.1` | **PLANNED** | All three endings playable and saved in completion summary |

---

## Phase 9 – UI Polish, Audio, Testing, Optimization & Deployment *(PLANNED + Optional FUTURE)*

| ID | Task | Owner | Dependencies | Status | Acceptance Criteria & Testing |
|---|---|---|---|---|---|
| `P9.1` | Character animations (`Arin Vale` idle/walk/channel), particle VFX, era transition effects, and `GLTF/GLB` model upgrades | Member B | `P4.2`+ | **PLANNED** | Smooth 60 FPS desktop target; clean mesh silhouettes & zero console errors |
| `P9.2` | Era/world ambient audio, Chrono Core SFX, Settings volume/accessibility polish, and mobile viewport tuning | Member A + Member B | `P2.4`, `P3.4` | **PLANNED** | Music/SFX sliders, mute, sensitivity, and accessibility options verified across desktop (`1280×720+`) and mobile (`375×667+`) |
| `P9.3` | Full regression suite (`npm run typecheck`, `npm run build`, `npm test`, 25-level playthrough QA) and **Vercel** deployment | Project Lead + All | `P8.*`, `P9.1`, `P9.2` | **PLANNED** | All automated checks green; production build verified live on Vercel |
| `P9.4` | Optional Supabase integration (`src/backend/`): Auth, cloud saves, player profiles, leaderboards, and extended abilities (`Freeze`, `Accelerate`, `Reverse`) | Member A + All | `P9.3` | **FUTURE** | Strictly post-launch; never blocks offline single-player progression |
