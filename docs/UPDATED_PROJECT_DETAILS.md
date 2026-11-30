# TIME THIEF – UPDATED PROJECT DETAILS

---

## 1. Project Overview

**TIME THIEF** (*"Steal time. Change history. Rewrite the future."*) is a browser-based, single-player, **stylized low-poly 3D, third-person time-travel puzzle adventure** styled with the **DARK CHRONO** visual identity.

- **Story:** An abandoned fantasy kingdom vanished after someone stole years from its timeline. Pursuing five scattered **Chrono Fragments** across collapsing worlds, the player uncovers a failed modern time experiment, an ancient frozen underwater civilization, an unstable `2126` megacity, and finally confronts a **future version of themselves** in the **Timeless Void**—discovering that the Chrono Core was shattered to prevent a catastrophic timeline collapse.
- **Objective:** Solve 25 interconnected environmental puzzles across five worlds, recover all five Chrono Fragments, and decide the fate of time across three endings.
- **Core Concept:** Time is a **finite, transferable physical resource**. Using the **Chrono Core**, the player extracts temporal energy from eligible 3D objects (`25` Energy) and transfers it into other objects (`25` Energy) within a `100` Energy cap, switching freely (`0` Energy) among **PAST (1920)**, **PRESENT (2026)**, and **FUTURE (2126)** while keeping recognizable world geography.

---

## 2. Updated Game Structure

- **5 Worlds × 5 Levels = 25 Total Levels.**
- **World Unlocking:**
  - **World 1 (*The Lost Kingdom*)** is unlocked initially (starting with Level 1).
  - **Worlds 2–5** start locked; completing all 5 levels of World `N` unlocks World `N + 1`.
- **Level Unlocking:** Within each unlocked world, Level 1 of that world opens first, and completing each level unlocks the next sequentially (completed levels remain replayable).
- **Three Timelines per World:** Every level in every world contains **PAST (1920)**, **PRESENT (2026)**, and **FUTURE (2126)** sharing recognizable geography and landmarks, while structures, vegetation, technology, lighting, and traversable routes transform per era and per player action.

---

## 3. Complete World and Level List

### World 1 – The Lost Kingdom *(Unlocked Initially · Warm Gold & Forest Green)*
1. **The Broken Bridge** *(Tutorial)* — Cross the fractured river valley by transferring tree growth from 1920 into a seed to form a giant root bridge by 2126.
2. **The Forgotten Gate** — Restore a broken metal gear in 1920, unlatch the castle gate in 2026, and pass through overgrown vines in 2126.
3. **The Sleeping Forest** — Extract growth from dying flora to grow a trunk bridge and climbable cliff vines reaching the central forest shrine.
4. **The Lost Temple** — Restore the temple energy source, shift a blocking pillar with growing roots, and open the 1920 water channel in sequence.
5. **The King's Last Hour** *(World 1 Finale)* — Brace tower masonry (1920), repair clock gears (2026), and restart the clock heart (2126) to recover Chrono Fragment #1.

### World 2 – The Fallen City *(Dark Blue / Steel Blue & Dark Cyan)*
6. **The Silent Streets** — Restore a broken construction loader using 1920 motor energy so its shifted girders bridge a collapsed 2026/2126 boulevard.
7. **Powerless** — Restore and activate three damaged substation generators (`Alpha → Beta → Gamma`) across eras to power the city elevator.
8. **The Collapsed Tower** — Ascend a shattered research tower by combining intact 1920 stairwells, braced 2026 trusses, 2126 structural vines, and a repaired elevator.
9. **The Last Signal** — Repair the power relay, communication antenna, and signal processor in order to decrypt the scientist's recording and open the secret exit.
10. **The City That Never Was** *(World 2 Finale)* — Repair reactor containment (1920), energy regulation (2026), and time synchronization (2126) to shut down the core and recover Chrono Fragment #2.

### World 3 – The Sunken Era *(Ocean Blue & Turquoise)*
11. **Beneath the Waves** — Restore an ancient water-control valve using 1920 coral growth to scour away debris blocking the submerged city gate.
12. **The Drowned Library** — Unseal the West and East archive vaults across eras and reconstruct the sunken civilization's frozen-time records.
13. **The Coral Labyrinth** — Shrink oversized 1920 corals via extraction and grow young coral buds via transfer to form glowing bridges through the maze.
14. **The Frozen Civilization** — Restore the city energy obelisk, environmental obelisk, and central time-lock obelisk to release the frozen plaza.
15. **The Last Breath** *(World 3 Finale)* — Stabilize water pressure, restore the sunken power core, and engage the time stabilizer to recover Chrono Fragment #3.

### World 4 – The Future Collapse *(Electric Purple & Cyan)*
16. **The Broken Future** — Power a skybridge connector across 1920/2026 so unstable 2126 floating platforms lock into a traversable route.
17. **Gravity Lost** — Transfer energy from a working 1920 stabilizer to a fractured 2026 stabilizer and activate all three in order to lock floating platforms.
18. **The Machine Awakens** — Disable three autonomous siphon shields at their vulnerable eras (`1920`, `2026`, `2126`) and shut down the control panel.
19. **The Paradox Chamber** — Link three era-split vaults (`PAST` power cell → `PRESENT` gear rack → `FUTURE` bridge emitter) to open the paradox door.
20. **The End of Tomorrow** *(World 4 Finale)* — Fortify containment (1920), stabilize the flux array (2026), and shut down the collapse machine (2126) to recover Chrono Fragment #4.

### World 5 – The Timeless Void *(Cosmic Purple & Antique Gold)*
21. **Beyond Time** — Power a floating island core and align the Past, Present, and Future symbol totems to ignite the Memory Chamber portal.
22. **Fragments of Memory** — Reconstruct four world-echo memories using each prior world's signature mechanic to uncover the Chrono Core's origin.
23. **The Infinite Loop** — Break a self-resetting corridor loop by aligning three temporal pedestals in strict chronological sequence (`1920 → 2026 → 2126`).
24. **The Final Paradox** — Synchronize interdependent chambers (`PAST → PRESENT → FUTURE → PAST → FUTURE`) to open the inner sanctuary.
25. **The Last Second** *(Final Challenge)* — Reunite all five Chrono Fragments across eras, confront your future self, and choose one of three endings (*Restore Time*, *Rewrite Time*, *Destroy the Core*).

---

## 4. Puzzle Solutions *(Summary — Full Walkthroughs in [`docs/LEVEL_DESIGN.md`](LEVEL_DESIGN.md))*

Every puzzle operates under `100` max Chrono Energy (`Extract = 25`, `Transfer = 25`, `Switch = 0`, `1` held charge slot), with `+50` Chrono Energy Wells placed inside multi-step levels (4, 5, 7, 9, 10, 12, 14, 15, 18, 19, 20, 22, 24, 25) so every solution is mathematically valid:
- **World 1 (Levels 1–5):** L1 extracts from 1920 tree → seed → 2126 root bridge; L2 extracts from 1920 beam → metal gear → 2026 lever → 2126 open gate; L3 extracts from elder tree + briar → chasm sapling + cliff vines → 2126 shrine; L4 shifts pillar via roots, restores 2026 energy core, opens 1920 sluice → 2126 temple door; L5 reinforces 1920 tower brace, restores 2026 clock gears, restarts 2126 clock heart.
- **World 2 (Levels 6–10):** L6 1920 winch motor → 2026 loader → 2126 ramp; L7 1920 flywheel/capacitor → 2026 Alpha/Beta generators → 2126 Gamma breaker; L8 1920 pillar/battery → 2026 truss + 2126 vines/elevator; L9 1920 coils/dynamo → 2026 relay/antenna → 2126 processor; L10 1920 containment → 2026 regulator → 2126 sync shutdown.
- **World 3 (Levels 11–15):** L11 1920 coral → 2026 water valve → cleared 2126 gate; L12 1920 kelp/astrolabe → 2026 West/East seals → 2126 archive dial; L13 shrink staghorn/brain coral in 1920 & grow chasm/arch coral buds → 2126 coral bridges; L14 1920 vent crystal/turbine → 2026 energy/env obelisks → 2126 timelock; L15 1920 kelp/pearl → 2026 stabilizer/power core → 2126 altar.
- **World 4 (Levels 16–20):** L16 1920 dynamo → 2026 skybridge connector + switch → 2126 aligned platforms; L17 1920 east stabilizer → 2026 center stabilizer → `East → Center → West` sequence in 2126; L18 disable shields in `1920` (valve), `2026` (dampener), `2126` (maintenance mode); L19 1920 power cell → 2026 gear rack → 2126 bridge emitter; L20 1920 containment anchor + 2026 stabilizer array → 2126 override shutdown.
- **World 5 (Levels 21–25):** L21 1920 spring → 2026 island core + 3 era totems; L22 reconstruct Kingdom, City, Sunken, and Future memory dioramas; L23 follow echo clue order (`1920 → 2026 → 2126`) to break loop; L24 bridge via `PAST → PRESENT → FUTURE`, unlock inner `PAST` seal, sync in `FUTURE`; L25 align all 5 fragment pedestals across `1920`, `2026`, `2126` and activate Ending A (`Restore Time`), B (`Rewrite Time`), or C (`Destroy the Core`).

---

## 5. First-Level Tutorial *(Full Spec in [`docs/TUTORIAL_FLOW.md`](TUTORIAL_FLOW.md))*

Level 1 (**The Broken Bridge**) runs an event-driven 9-step guided tutorial hosted by **Chrono Guide**:
1. **Introduction:** Welcome message beside the broken 1920 bridge + `Continue`.
2. **Introduce Chrono Core:** Chrono Core appears; highlights energy/charge HUD + `Continue`.
3. **Extract Time:** Camera focuses on the Mature Tree; highlights tree + **Extract Time** button; advances on `CHRONO_ACTION` (`EXTRACT_TIME`).
4. **Transfer Time:** Camera focuses on the Seed; highlights seed + **Transfer Time** button; advances on `CHRONO_ACTION` (`TRANSFER_TIME`).
5. **Timeline Switching:** Shows `PAST – 1920`, `PRESENT – 2026`, `FUTURE – 2126`; highlights **FUTURE – 2126**; advances on `TIMELINE_CHANGED`.
6. **Discover the Result:** Reveals the 2126 Giant Tree & root bridge + `Continue`.
7. **Cross the Bridge:** Highlights the root pathway and **Cross Bridge** button; executes guided traversal across the river to the East Bank without auto-completing the level.
8. **Activate Chrono Anchor:** Highlights the Chrono Anchor and **Activate** button; advances on `PUZZLE_COMPLETED`.
9. **Tutorial Completion:** Displays **MISSION COMPLETED – THE BROKEN BRIDGE**, actions, remaining energy (`50/100`), stars, saves tutorial completion, unlocks Level 2, and switches to standard `WASD`/mouse/`E`/`F` controls for Level 2+ (with **Skip Tutorial** on replay).

---

## 6. Frontend – Detailed Requirements (`src/ui/` & `src/backend/` — Member A)

All UI uses the **DARK CHRONO** palette (`#10131C`, `#171E32`, `#D6A84F`, `#42D9D0`, `#C5CEDB`, `#8B70C9`) plus world-specific accents and reads live `GameSessionState` via `UIGameAdapter` and `UIHudEventSink`:
- **Main Menu:** Logo, backdrop, **New Game** (launches Level 1 tutorial), **Continue** (loads saved progress), **Select World**, **Settings**, **Credits**.
- **World Selection:** 5 portals showing name, preview, story, completion %, `X/5` levels, lock/unlock status, **Enter World**, and unlock animation.
- **Level Selection:** 5 cards per world with number, name, preview, difficulty, lock/unlock/completed status, and earned stars (`0–3`).
- **Gameplay Screen & HUD:** `<GameCanvas />`, `TimelineSwitcher` (`1920`/`2026`/`2126`), `ChronoEnergyBar` (`100` max + held charge slot), **Extract Time** [`E`] & **Transfer Time** [`F`] buttons, current objective, proximity prompt, Pause button, and `ChronoGuidePanel` (active in tutorial mode with dimming, progress pill, wrong-click correction, and Skip option).
- **Pause Menu:** Resume, Restart Level, Settings, Return to Main Menu.
- **Settings:** Sound volume, Music volume, Graphics quality, Camera sensitivity, Control settings, Tutorial replay toggle, Accessibility options.
- **Level & World Completion Screens:** Mission stats, stars, energy remaining, **Next Level** / **Replay**, plus World Completion cinematic, Chrono Fragment reveal, stats, and next-world unlock transition.
- **Save/Load & Optional Backend:** Local `localStorage` persistence for MVP; optional Supabase auth/cloud saves/leaderboards in `src/backend/` later.

---

## 7. 3D Game – Detailed Requirements (`src/game3d/` — Member B)

- **Player & Camera Systems:** `PlayerController` (`WASD`/Arrows, mesh rotation, terrain/bridge collision, `~10 Hz` throttled `UPDATE_PLAYER_POSITION`, applies logic-resolved safe era positions, plus Step 7 guided waypoint crossing) and `ThirdPersonCamera` (smooth damped follow, yaw orbit, `Raycaster` obstruction pull-in, plus tutorial camera focus targets).
- **5 World Environments × 3 Era Variants:** `EnvironmentManager` loads reusable themed kits (*Lost Kingdom*, *Fallen City*, *Sunken Era*, *Future Collapse*, *Timeless Void*) sharing consistent geography across `1920`, `2026`, and `2126` while transforming lighting, materials, foliage, structures, and walkable routes.
- **Interactions & Effects:** `InteractionSystem` proximity check + Chrono Cyan `#42D9D0` highlight rings, `E` (Extract) / `F` (Transfer) + explicit `'chrono-anchor'` activation, swappable low-poly placeholder → `GLTF/GLB` object wrappers, era-switch transitions, and Chrono Core particle VFX.

---

## 8. Game Logic – Detailed Requirements (`src/logic/` & `tests/logic/` — Member C)

100% pure TypeScript implementing `GameEnginePort` from `src/shared/` (zero imports from `src/bridge/`, `src/ui/`, `src/game3d/`, React, Three.js, or DOM):
- **`TimelineManager`:** Switches `PAST`/`PRESENT`/`FUTURE` (`0` cost) and computes safe world coordinates using `WorldLayout`.
- **`ChronoCoreSystem`:** Enforces `100` max energy, `25` Extract, `25` Transfer, `1` held charge slot, and energy-well pickups.
- **`ObjectStateEngine` & `PuzzleValidator`:** Data-driven evaluation of `LevelDefinition` causal rules, ordered objective sequences, loop resets (L23), explicit `'chrono-anchor'` completion, and Level 25 ending choices.
- **`LevelManager` & `WorldProgressionManager`:** Reusable 25-level registry, per-level stats/stars/collectibles, sequential level & world unlocking (`World 1 → 5`), and `SaveProgressData` serialization.
- **`TutorialProgressionManager`:** Event-driven 9-step state machine for Level 1.
- **`EventHistory` & `ImpactReportGenerator`:** Ordered `GameEvent` log and `LevelCompletionInfo` summary generation.

---

## 9. Technology Stack

| Technology | Status | Purpose |
|---|---|---|
| **React (`^19.3.1`) + Vite (`^8.4.0`) + TypeScript (`^7.0.2`)** | Implemented | App shell, UI screens/HUD, strict typing, dev server, production bundling |
| **Three.js (`^0.187.0`) + React Three Fiber (`^9.8.2`) + Drei (`^10.7.9`)** | Implemented | Stylized low-poly 3D rendering inside `<Canvas>`, lighting, camera, model loaders |
| **Vitest (`^5.1.2`)** | Implemented | Pure TypeScript unit testing for `tests/logic/` |
| **Rapier (`@react-three/rapier`)** | Planned (Optional) | Optional 3D physics/colliders if suited to character controller |
| **Vercel** | Planned | Production static web deployment |
| **Supabase** | Future | Optional post-MVP auth, cloud saves, profiles, and leaderboards |

---

## 10. Team Responsibilities

- **Member A (`src/ui/`, `src/backend/`):** React screens, HUD, Chrono Guide UI, progression presentation, unlock animations, settings, save/load adapter, and optional future Supabase cloud features.
- **Member B (`src/game3d/`, `public/assets/`):** R3F `<Canvas>`, `PlayerController`, `ThirdPersonCamera`, 5 world kits × 3 era variants, interactive 3D objects, guided tutorial camera/movement, animations, VFX/audio.
- **Member C (`src/logic/`, `tests/logic/`):** Pure TypeScript engine (`GameEnginePort`), timeline/Chrono/puzzle/progression/tutorial/report systems, data-driven 25-level definitions, and Vitest unit tests.
- **Project Lead (`src/shared/`, `src/bridge/`, `docs/`, root config):** Shared contracts, `GameBridge`, integration, architecture, GitHub PR reviews, QA, and deployment.

---

## 11. Updated Folder Structure *(Actual Repository State)*

```text
Time-Thief/
├── application-setup/
│   └── README.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── GAME_DESIGN.md
│   ├── LEVEL_DESIGN.md
│   ├── TASKS.md
│   ├── TUTORIAL_FLOW.md
│   └── UPDATED_PROJECT_DETAILS.md
├── public/assets/
│   ├── audio/.gitkeep
│   ├── fonts/.gitkeep
│   ├── models/.gitkeep
│   └── textures/.gitkeep
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── backend/
│   │   ├── services/.gitkeep
│   │   ├── supabase/.gitkeep
│   │   └── types/.gitkeep
│   ├── bridge/
│   │   ├── .gitkeep
│   │   ├── bridge.types.ts
│   │   ├── gameBridge.ts
│   │   ├── gameEventAdapter.ts
│   │   ├── index.ts
│   │   └── uiGameAdapter.ts
│   ├── game3d/
│   │   ├── camera/ (.gitkeep, ThirdPersonCamera.tsx)
│   │   ├── environment/ (.gitkeep, LowPolyEnvironment.tsx)
│   │   ├── objects/.gitkeep
│   │   ├── player/ (.gitkeep, PlaceholderPlayer.tsx)
│   │   ├── scenes/ (.gitkeep, GameCanvas.tsx)
│   │   ├── systems/.gitkeep
│   │   └── index.ts
│   ├── logic/
│   │   ├── chrono/.gitkeep
│   │   ├── history/.gitkeep
│   │   ├── puzzle/.gitkeep
│   │   ├── reports/.gitkeep
│   │   └── timeline/.gitkeep
│   ├── shared/
│   │   ├── .gitkeep
│   │   ├── chrono.types.ts
│   │   ├── constants.ts
│   │   ├── events.types.ts
│   │   ├── game.types.ts
│   │   ├── index.ts
│   │   ├── puzzle.types.ts
│   │   ├── timeline.types.ts
│   │   └── world.types.ts
│   └── ui/
│       ├── components/.gitkeep
│       ├── hud/ (.gitkeep, PreviewOverlay.tsx)
│       ├── screens/.gitkeep
│       ├── styles/ (.gitkeep, darkChrono.css)
│       └── index.ts
├── tests/logic/
│   ├── .gitkeep
│   └── sharedContracts.test.ts
├── .env.example
├── .gitignore
├── AGENTS.md
├── CONTRIBUTING.md
├── PRD.md
├── README.md
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

---

## 12. Implementation Roadmap

1. **Phase 1 – Foundation & Architecture *(IMPLEMENTED)*:** React/Vite/TS/R3F/Vitest scaffold, `src/shared/`, `src/bridge/`, baseline `<GameCanvas />`, finalized decisions, and master docs.
2. **Phase 2 – Core Game Systems *(PLANNED)*:** Contract extensions + pure logic managers (`Member C`), third-person controller/camera/World 1 base (`Member B`), DARK CHRONO menus/World & Level Select/HUD/Settings/local save (`Member A`).
3. **Phase 3 – Broken Bridge Tutorial *(PLANNED)*:** 9-step `TutorialProgressionManager`, guided 3D camera/bridge crossing, `ChronoGuidePanel`, and Level 1 Completion screen.
4. **Phase 4 – World 1 Levels 2–5 *(PLANNED)*:** Data-driven Levels 2–5, World 1 props, Chrono Fragment #1 World Completion & World 2 unlock.
5. **Phase 5 – World 2: The Fallen City *(PLANNED)*:** Levels 6–10, city 3-era kit, Fragment #2 & World 3 unlock.
6. **Phase 6 – World 3: The Sunken Era *(PLANNED)*:** Levels 11–15, underwater 3-era kit, Fragment #3 & World 4 unlock.
7. **Phase 7 – World 4: The Future Collapse *(PLANNED)*:** Levels 16–20, futuristic floating 3-era kit, Fragment #4 & World 5 unlock.
8. **Phase 8 – World 5 & Final Endings *(PLANNED)*:** Levels 21–25, cosmic void kit, and 3 playable endings + Credits.
9. **Phase 9 – Polish, Audio, Testing & Deployment *(PLANNED + Optional FUTURE)*:** Animations, VFX/audio, responsive polish, full regression QA, Vercel deployment, and optional future Supabase cloud sync.

---

## 13. Current Project Status

- **Already Implemented:** Git repo + branch structure, Phase 1 Vite + React + TypeScript + Three.js/R3F + Vitest setup, baseline `<GameCanvas />` 3D preview (`LowPolyEnvironment`, `PlaceholderPlayer`, `ThirdPersonCamera`, `PreviewOverlay`), `src/shared/` contracts, `src/bridge/` integration layer, and `tests/logic/sharedContracts.test.ts`.
- **Documentation Updated / Created in This Task:** `README.md`, `PRD.md`, `AGENTS.md`, `docs/GAME_DESIGN.md`, `docs/LEVEL_DESIGN.md`, `docs/TUTORIAL_FLOW.md`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, and `docs/UPDATED_PROJECT_DETAILS.md`.
- **Planned (Not Yet Implemented):** `src/logic/` runtime engine, `TutorialProgressionManager`, World & Level Progression, Levels 1–25, full React UI screens/HUD, third-person player/camera gameplay controllers, audio/VFX, and Vercel deployment.
- **Future Scope:** Optional `src/backend/` Supabase auth, cloud saves, leaderboards, and extended Chrono Core powers (`Freeze`, `Accelerate`, `Reverse/Restore`).

---

## 14. Next Development Steps (Priority Order)

1. **Project Lead (`P2.1`):** Review and add approved `src/shared/` extensions for `LevelDefinition`, `CausalRule`, `TutorialState`, `WorldProgressState`, and `SaveProgressData` (plus corresponding `GameBridge` actions if needed).
2. **Member C (`P2.2` → `P3.1`):** Implement `TimelineManager`, `ChronoCoreSystem`, `ObjectStateEngine`, `PuzzleValidator`, `LevelManager`, `WorldProgressionManager`, and `TutorialProgressionManager` with Vitest unit tests.
3. **Member B (`P2.3` → `P3.2`):** Build `PlayerController`, `ThirdPersonCamera` (with tutorial focus), World 1 `EnvironmentManager`, `InteractionSystem`, and the playable Level 1 *The Broken Bridge* 3D scene.
4. **Member A (`P2.4` → `P3.3`):** Build Main Menu, World/Level Selection, Gameplay HUD, `ChronoGuidePanel`, Pause/Settings, local save/load, and Level Completion screen.
5. **All (`P3.4`):** Integrate and QA the complete Level 1 *The Broken Bridge* interactive tutorial end-to-end before expanding to Levels 2–5.

---

## 15. Validation Report

- **Documentation Files Updated:** `README.md`, `PRD.md`, `AGENTS.md`, `docs/GAME_DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/TASKS.md` *(6 files)*.
- **Documentation Files Created:** `docs/LEVEL_DESIGN.md`, `docs/TUTORIAL_FLOW.md`, `docs/UPDATED_PROJECT_DETAILS.md` *(3 files)*.
- **Code & Config Files Preserved Untouched:** All existing files in `src/`, `tests/`, `application-setup/`, `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `CONTRIBUTING.md`, `.env.example`, and `.gitignore`.
- **Checks Performed:** Verified `npm run typecheck`, `npm run build`, `npm test`, and `git status` after completing all documentation updates (no code regressions; zero commits or pushes performed).
- **Remaining Open Items:** Phase 2 `src/shared/` contract extensions (`TutorialState`, `LevelDefinition`, `SaveProgressData`) require Project Lead PR approval before parallel implementation begins; live browser WebGL testing of `npm run dev` remains a manual check for Phase 2/3 gameplay builds.
