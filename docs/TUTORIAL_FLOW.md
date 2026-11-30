# First-Level Interactive Tutorial Specification (`docs/TUTORIAL_FLOW.md`)

**Level:** Level 1 — *The Broken Bridge* (World 1: The Lost Kingdom)  
**Guide:** **CHRONO GUIDE**  
**Status:** **PLANNED** *(Event-driven tutorial architecture specified for Phase 3 implementation.)*

---

## 1. Tutorial Purpose & UX Principles

First-time players should immediately experience the magic of **TIME THIEF**—stealing time from one object in `PAST (1920)` to reshape `FUTURE (2126)`—without being overwhelmed by `WASD` locomotion, camera orbiting, or multiple unguided HUD controls.

### Core Tutorial Rules
1. **One Instruction at a Time:** Display a single concise **Chrono Guide** panel per step.
2. **Visual Attention Guidance:** Highlight the exact target 3D object and UI button, dim unrelated UI elements, and smoothly focus the 3D camera on the active object.
3. **Guided Action Safety:** Prevent accidental unrelated actions during guided steps; if the player clicks an incorrect object or button, show a gentle contextual correction without penalizing energy.
4. **Event-Driven Progression:** Advance only when the pure logic layer (`src/logic/`) emits the verified success event (e.g., `CHRONO_ACTION` or `TIMELINE_CHANGED`).
5. **Progress & Persistence:** Show a 9-step tutorial progress indicator (`Step X of 9`), save tutorial completion on finish, and allow experienced players to **Skip Tutorial** when replaying Level 1.
6. **Level 2 Transition:** After Level 1, normal third-person `WASD`/Arrow movement and keyboard/mouse controls take over cleanly (the click-only guided mode is NOT forced onto Levels 2–25).

---

## 2. Exact Nine-Step Guided Sequence

### Step 1 — Introduction
- **Scene State:** Player spawns on the West Bank in `PAST (1920)` beside the broken wooden bridge. Camera frames the collapsed bridge and river.
- **Chrono Guide Message:**  
  *"Welcome, Time Traveler. Your journey begins here. The bridge ahead has collapsed, and the river blocks your path."*
- **Highlighted Control:** `Continue` button inside the Chrono Guide panel.
- **Advance Trigger:** Player clicks `Continue`.

### Step 2 — Introduce the Chrono Core
- **Scene State:** The Chrono Core materializes in the player's hand with a soft Chrono Cyan (`#42D9D0`) glow.
- **Chrono Guide Message:**  
  *"This is the Chrono Core. It allows you to extract and transfer time between objects."*
- **Highlighted Control:** Chrono Core HUD section (Chrono Energy `100/100` bar + held Time Charge slot) and `Continue` button.
- **Advance Trigger:** Player clicks `Continue`.

### Step 3 — Extract Time
- **Camera Focus:** Smoothly focuses on the **Mature Tree** on the West Bank.
- **Highlighted Elements:** Mature Tree (3D Chrono Cyan highlight) + HUD **Extract Time** button. Unrelated controls dimmed.
- **Chrono Guide Message:**  
  *"Some objects contain stored time. Select the highlighted tree and click Extract Time."*
- **Player Action & Logic Event:** Player selects/confirms the Mature Tree and clicks **Extract Time** → dispatches `EXTRACT_TIME` (`-25` Energy → `75/100` remaining, `heldCharge = GROWTH_TIME`, tree transitions to `DEPLETED_TREE`).
- **Advance Trigger:** `CHRONO_ACTION` (`EXTRACT_TIME`) event emitted by `src/logic/`.

### Step 4 — Transfer Time
- **Camera Focus:** Smoothly shifts to the **Small Seed** near the riverbank.
- **Highlighted Elements:** Small Seed (3D Chrono Cyan highlight) + HUD **Transfer Time** button.
- **Chrono Guide Message:**  
  *"Now transfer the collected time to the seed."*
- **Player Action & Logic Event:** Player selects/confirms the Small Seed and clicks **Transfer Time** → dispatches `TRANSFER_TIME` (`-25` Energy → `50/100` remaining, `heldCharge = null`, seed transitions to `INFUSED_SPROUT`, causal states update `2026` & `2126`).
- **Advance Trigger:** `CHRONO_ACTION` (`TRANSFER_TIME`) event emitted by `src/logic/`.

### Step 5 — Timeline Switching
- **Highlighted Elements:** Timeline Selector buttons (`PAST – 1920`, `PRESENT – 2026`, `FUTURE – 2126`) with **FUTURE – 2126** specifically emphasized. *(Optionally allow observing `PRESENT – 2026` as well, or guide directly to `FUTURE`.)*
- **Chrono Guide Message:**  
  *"Your actions can change the future. Switch timelines to discover the result."*
- **Player Action & Logic Event:** Player clicks **FUTURE – 2126** → dispatches `SWITCH_TIMELINE` (`targetEra: 'FUTURE'`).
- **Advance Trigger:** `TIMELINE_CHANGED` (`toEra === 'FUTURE'`) event emitted by `src/logic/`.

### Step 6 — Discover the Result
- **Scene State:** Environment shifts to `FUTURE (2126)` purple-tinted overgrown valley; camera frames the **Giant Tree** whose massive roots span across the river.
- **Chrono Guide Message:**  
  *"Look what you have created! Your action in the past has changed the future."*
- **Player Action:** Player observes the transformed 3D environment and clicks `Continue`.
- **Advance Trigger:** Player clicks `Continue`.

### Step 7 — Cross the Bridge (Guided Movement)
- **Scene State:** The newly grown **Giant Root Pathway** glows gently across the river chasm.
- **Highlighted Elements:** Giant Root Pathway + guided **Cross Bridge** button.
- **Chrono Guide Message:**  
  *"The path is ready. Follow the roots to cross the river."*
- **Behavior:** Clicking **Cross Bridge** initiates guided automatic character traversal along waypoints across the giant roots to the safe East Bank landing point—without auto-completing the final anchor activation.
- **Advance Trigger:** Character arrives at the East Bank safe landing point (`arrivedAtEastBank` event/callback).

### Step 8 — Activate the Chrono Anchor
- **Camera Focus:** Frames the glowing **Chrono Anchor** on the East Bank.
- **Highlighted Elements:** Chrono Anchor (3D highlight) + **Activate** button.
- **Chrono Guide Message:**  
  *"Every journey through time leaves an impact. Activate the Chrono Anchor to complete your first mission."*
- **Player Action & Logic Event:** Player clicks **Activate** → dispatches explicit `'chrono-anchor'` interaction to `GameBridge` → `PuzzleValidator` marks Level 1 solved and emits `PUZZLE_COMPLETED`.
- **Advance Trigger:** `PUZZLE_COMPLETED` event emitted by `src/logic/`.

### Step 9 — Tutorial Completion
- **Screen Shown:** **MISSION COMPLETED – THE BROKEN BRIDGE** (Level Completion & Timeline Impact Report).
- **Displayed Information:**
  - Completion animation
  - Time actions performed (`Extract Time` in `1920`, `Transfer Time` in `1920`, `Switch Timeline` to `2126`)
  - Chrono Energy remaining (`50 / 100`)
  - Level completion status & Stars earned
  - **Continue to Level 2** button (plus **Replay Level** option)
- **Side Effects:** Saves tutorial completion flag and unlocks **Level 2: The Forgotten Gate**.

---

## 3. Event-Driven Architecture Summary

- **`TutorialProgressionManager` (`src/logic/tutorial/` — PLANNED):** Holds the ordered 9-step definition (`TutorialStepId`), validates allowed actions per step (`allowedCommands`), listens to `GameEvent`s (`CHRONO_ACTION`, `TIMELINE_CHANGED`, `PUZZLE_COMPLETED`) plus guided-traversal arrival, and exposes `TutorialState` inside `GameSessionState` (or via `GameBridge`).
- **`ChronoGuideOverlay` (`src/ui/hud/` — PLANNED):** Renders the instruction card, progress pill (`Step X / 9`), dimming mask, Skip Tutorial button (when previously completed or opted out), and button pulse highlights purely from `TutorialState`.
- **`TutorialCameraDirector` & `GuidedMovementController` (`src/game3d/` — PLANNED):** Reacts to `TutorialState.cameraFocusTarget` and `guidedPathTarget` without hardcoding popup UI inside `src/game3d/`.
