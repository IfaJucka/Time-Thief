# Product Requirements Document (PRD) — TIME THIEF

**Project Name:** TIME THIEF  
**Tagline:** *"Steal time. Change history. Rewrite the future."*  
**Genre:** Stylized Low-Poly 3D Third-Person Time-Travel Puzzle Adventure  
**Platform:** Browser-Based (Desktop-First, Mobile Compatibility Considered)  
**Visual Direction:** DARK CHRONO  
**Document Status:** Master Specification v3.0 (5 Worlds / 25 Levels / Guided Tutorial Finalized)

---

## 1. Product Vision

**TIME THIEF** reimagines time in 3D puzzle-adventure games not as a countdown clock or simple undo button, but as a **physical, finite, transferable resource**. Players explore five stylized low-poly 3D worlds in third-person across three parallel timelines—**PAST (1920)**, **PRESENT (2026)**, and **FUTURE (2126)**—stealing temporal energy from one object and injecting it into another to reshape history across the same physical landscape.

Every action creates cascading consequences across centuries, tracked by a **Butterfly Effect Timeline Impact Report**, culminating in a 25-level narrative mystery where the player confronts their future self and chooses the fate of time itself.

---

## 2. Problem, Opportunity & Game Concept

- **Problem:** Many browser puzzle games treat time solely as timer pressure or a generic rewind, while multi-era narratives often disconnect cause and effect across unrelated maps or overwhelm first-time players with unguided controls.
- **Solution:** **TIME THIEF** makes time a **transferable spatial resource** across five thematically distinct worlds where each world shares recognizable geography across `1920`, `2026`, and `2126`. Level 1 (**The Broken Bridge**) welcomes newcomers with **Chrono Guide**, a focused 9-step interactive tutorial before transitioning into full third-person puzzle solving across Levels 2–25.

---

## 3. Target Audience

- **Primary Audience:** Fans of atmospheric indie 3D puzzle-adventure games (e.g., *Outer Wilds*, *The Talos Principle*, *Rime*, *Monument Valley*) who enjoy logical cause-and-effect deduction and mystery storytelling.
- **Secondary Audience:** Browser gamers and hackathon/portfolio evaluators looking for an accessible, zero-install 3D game with immediate guided onboarding.

---

## 4. Core Gameplay Loop & Game Structure

### 4.1 Core Gameplay Loop
```text
Explore → Investigate → Manipulate → Switch Timeline → Solve → Review Consequences
```

### 4.2 Five-World, 25-Level Structure *(PLANNED)*
- **5 Worlds × 5 Levels = 25 Total Levels.**
- **3 Timelines per World:** `PAST (1920)`, `PRESENT (2026)`, `FUTURE (2126)`.
- **World Unlocking:** Only **World 1** is initially unlocked; Worlds 2–5 remain locked until all 5 levels of the preceding world are completed.
- **Level Unlocking:** Within each world, Level 1 of that world is unlocked upon world entry, and completing a level unlocks the next level sequentially (completed levels remain replayable).

| World | Name | Levels | Primary Palette Accents | Narrative Goal |
|---|---|---|---|---|
| **1** | **The Lost Kingdom** *(Unlocked Initially)* | 1–5 | Warm Gold & Forest Green | Restore the vanished kingdom & recover Chrono Fragment 1 |
| **2** | **The Fallen City** | 6–10 | Steel Blue & Dark Cyan | Halt the city-wide time collapse & recover Chrono Fragment 2 |
| **3** | **The Sunken Era** | 11–15 | Ocean Blue & Turquoise | Release the frozen ocean civilization & recover Chrono Fragment 3 |
| **4** | **The Future Collapse** | 16–20 | Electric Purple & Cyan | Stop overlapping 2126 instabilities & recover Chrono Fragment 4 |
| **5** | **The Timeless Void** | 21–25 | Cosmic Purple & Antique Gold | Confront your future self & choose among 3 final endings |

---

## 5. Scope Separation: MVP vs. Full Campaign vs. Future

| Area | Phase 1 *(IMPLEMENTED)* | MVP Core Target *(PLANNED)* | Full Campaign & Post-MVP *(PLANNED / FUTURE)* |
|---|---|---|---|
| **App & 3D Preview** | Vite + React + TS + R3F `<GameCanvas />` + `src/shared/` + `src/bridge/` | Playable Level 1 (*The Broken Bridge*) + core reusable systems | Worlds 1–5 (all 25 levels) & 3 endings |
| **Tutorial** | — | Complete 9-step **Chrono Guide** interactive tutorial | Replay/skip tutorial + contextual hints in later levels |
| **Chrono Core** | Shared constants (`100` cap, `25` extract, `25` transfer, `0` switch) | `Extract Time`, `Transfer Time`, `Switch Timeline`, `Inspect`, `Chrono Anchor` interact | *FUTURE:* `Freeze`, `Accelerate`, `Reverse/Restore` |
| **Progression** | — | Reusable data-driven `WorldProgressionManager` & `LevelManager` + local save | Full 25-level tracking, stars, time, collectibles |
| **Frontend UI** | Minimal Dark Chrono `PreviewOverlay` | Main Menu, World/Level Select (World 1 active, 2–5 locked), Gameplay HUD, Tutorial Panel, Pause, Settings, Level Completion | World Completion cinematic & fragment reveal, Credits |
| **Characters** | `CharacterId` metadata (`Arin Vale` default) | Playable `Arin Vale` 3D character | *FUTURE:* Playable Mira Sol, Kael Voss, Nyra Quinn |
| **Cloud / Online** | `.env.example` placeholder | 100% offline single-player (no backend required) | *FUTURE:* Supabase auth, cloud saves, profiles, leaderboards |

---

## 6. Functional Requirements

### 6.1 Tutorial Requirements — Level 1 (*The Broken Bridge*) `[PLANNED]`
- **FR-01:** Level 1 launches in guided tutorial mode led by **Chrono Guide** using a reusable, event-driven `TutorialProgressionManager`.
- **FR-02:** Tutorial displays one instruction at a time across 9 deterministic steps (Intro → Chrono Core → Extract from Mature Tree → Transfer to Seed → Switch to `FUTURE` → Observe Giant Root Bridge → Guided `Cross Bridge` movement → Activate Chrono Anchor → Mission Completed).
- **FR-03:** Unrelated UI controls are dimmed during guided steps; wrong-object clicks display a gentle correction; camera automatically focuses attention on target 3D objects; advancing waits for actual logic events.
- **FR-04:** Tutorial completion is saved; experienced players may skip the tutorial when replaying Level 1; from Level 2 onward, standard third-person `WASD`/Arrow + mouse/keyboard controls apply.

### 6.2 Timeline & World Behavior `[PLANNED]`
- **FR-05:** Every world shares consistent recognizable 3D geography across `PAST (1920)`, `PRESENT (2026)`, and `FUTURE (2126)` while visibly changing structures, foliage, technology, lighting, and traversable pathways per era.
- **FR-06:** Pure game logic (`src/logic/`) validates destination timelines and determines safe world coordinates (`GameSessionState.player.position`) on timeline switch; `src/game3d/` applies the returned position to prevent river/geometry soft-locks.
- **FR-07:** Causal mutations in earlier eras deterministically update dependent states in later eras through `ObjectStateEngine`.

### 6.3 Chrono Core & Gameplay Mechanics `[PLANNED]`
- **FR-08 — MVP Defaults:** Max Chrono Energy = `100`; Extract Time = `25`; Transfer Time = `25`; Timeline Switch = `0`; Max Held Time Charges = `1`.
- **FR-09 — Core Actions:** `Extract Time` (`E` key or HUD button), `Transfer Time` (`F` key or HUD button), `Switch Timeline` (`1`/`2`/`3` or HUD buttons), `Inspect Object`, and explicit `Interact with Chrono Anchor` (all routed through the same `GameBridge` commands).
- **FR-10 — Future Mechanics `[FUTURE]`:** `Freeze Time`, `Accelerate Time`, and `Reverse/Restore Time` are out of MVP scope and require Lead approval before activation.

### 6.4 Puzzle, Progression & Endings `[PLANNED]`
- **FR-11:** Puzzles are data-driven across all 25 levels (no 25 separate hardcoded puzzle engines; no random guessing; visual clues and environmental hints provided).
- **FR-12:** Puzzle completion requires an explicit player interaction with the **Chrono Anchor** (or final level objective) validated by `PuzzleValidator` in `src/logic/`.
- **FR-13:** Progression tracks per-level status, objectives completed, Chrono Energy remaining, time actions performed, stars earned, completion time, and optional hidden collectibles, persisted via save/load contracts.
- **FR-14:** Completing all 5 levels in a world unlocks the next world (`World 1 → 2 → 3 → 4 → 5`) and displays the World Completion screen with the recovered Chrono Fragment.
- **FR-15:** Level 25 (*The Last Second*) supports three narrative endings: **Restore Time**, **Rewrite Time**, and **Destroy the Core**.

### 6.5 Frontend Screens & HUD `[PLANNED]`
- **FR-16:** Required DARK CHRONO UI screens:
  1. **Main Menu:** Logo, cinematic backdrop, New Game (starts Level 1 tutorial), Continue (loads saved progress), Select World, Settings, Credits.
  2. **World Selection:** Five distinct world portals showing name, preview, story summary, completion %, completed count, lock/unlock status, Enter World button, and unlock animation.
  3. **Level Selection:** Five level cards per world showing number, name, preview, difficulty, lock/unlock/completed status, and earned stars.
  4. **Gameplay Screen:** 3D `<GameCanvas />`, timeline selector, Chrono Energy bar, Extract/Transfer buttons, current objective, interaction prompt, pause button, and Tutorial Panel (when active), all driven by live `GameSessionState`.
  5. **Pause Menu:** Resume, Restart Level, Settings, Return to Main Menu.
  6. **Level Completion Screen:** Mission completed message, animation, stars earned, Chrono Energy remaining, objectives completed, Next Level, Replay Level.
  7. **World Completion Screen:** Cinematic, recovered Chrono Fragment reveal, world stats, next-world unlock transition.
  8. **Settings:** Sound volume, music volume, graphics quality, camera sensitivity, control settings, tutorial replay toggle, accessibility options.

---

## 7. Non-Functional Requirements

- **NFR-01 — Performance:** Smooth `60 FPS` desktop target using stylized low-poly 3D meshes and `~10 Hz` throttled player position sync to prevent per-frame React HUD re-renders.
- **NFR-02 — Pure Logic Isolation:** `src/logic/` and `tests/logic/` must never import `src/bridge/`, `src/ui/`, `src/game3d/`, React, Three.js, Rapier, or DOM APIs.
- **NFR-03 — Single Source of Truth:** All cross-module types and constants live in `src/shared/`.
- **NFR-04 — Accessibility:** Pair timeline/world colors with explicit year labels (`1920` / `2026` / `2126`) and text; maintain high contrast against `#10131C` and `#171E32`; support settings for audio, sensitivity, tutorial replay, and accessibility options.
- **NFR-05 — Offline Playability:** Single-player campaign runs completely offline (`localStorage` save/load); Supabase (`src/backend/`) is strictly optional post-MVP.
- **NFR-06 — Responsive Layout:** Desktop-first (`1280×720+`) with mobile viewport compatibility (`375×667+`).

---

## 8. Acceptance Criteria

### MVP Acceptance Criteria *(PLANNED)*
1. `npm run typecheck`, `npm run build`, and `npm test` pass cleanly.
2. `src/logic/` unit tests verify `ChronoCoreSystem` (`100` max, `25` extract, `25` transfer), `TimelineManager` (`0` switch cost + safe coordinates), `TutorialProgressionManager` (9-step sequence), `WorldProgressionManager` (World 1 open, Worlds 2–5 locked), and `Broken Bridge` puzzle validation.
3. A new player can launch **New Game** from the Main Menu, complete the full 9-step **Chrono Guide** tutorial in Level 1, view the Level Completion / Impact Report screen, and unlock Level 2.
4. World Selection accurately displays World 1 unlocked and Worlds 2–5 locked, with working save/load persistence.

### Full Campaign Acceptance Criteria *(PLANNED — Phases 4–9)*
5. All 25 levels across Worlds 1–5 are playable end-to-end using reusable data-driven puzzle definitions and shared world layouts across `1920`, `2026`, and `2126`.
6. Completing each 5-level world unlocks the next world with the World Completion screen and Chrono Fragment reveal; Level 25 delivers all three endings.
