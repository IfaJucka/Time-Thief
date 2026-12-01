# Integration Notes — Member B (`src/game3d/`)

This file documents cross-module wiring, controls, exported APIs, assumptions, and open questions for the Project Lead and teammates without modifying files outside `src/game3d/**`.

---

## 1. Required Root Wiring (`src/App.tsx` — Project Lead)

Currently `src/App.tsx` renders `<GameCanvas />` without a `bridge` prop, so `<GameCanvas />` falls back to its DEV-ONLY mock (`src/game3d/dev/devMockBridge.ts`).

Once Member C implements `GameEnginePort` in `src/logic/`, wire the single `GameBridge` instance in `src/App.tsx` (or a root provider) and pass it into `<GameCanvas />`:

```tsx
import { createGameBridge } from './bridge';
import { GameCanvas } from './game3d';
// import { createGameEngine } from './logic'; // Member C

const bridge = createGameBridge();
// bridge.attachLogic(createGameEngine());

export function App() {
  return (
    <main className="app-viewport">
      <GameCanvas bridge={bridge} />
      {/* Member A UI receiving createUIGameAdapter(bridge) */}
    </main>
  );
}
```

- `GameCanvas` accepts `bridge?: Game3DBridge` (a strict `Pick<IGameBridge, ...>` subset of `IGameBridge`).
- If `bridge` is passed before `bridge.attachLogic(...)` is called (`!bridge.isReady()` or `getState() === null`), `GameCanvas` logs one warning and renders a safe empty Dark Chrono scene instead of crashing.

---

## 2. Exported 3D Controls & Tutorial API (`src/game3d/index.ts`)

### Controls (`CONTROLS` in `src/game3d/config/controls.ts`)
- **Movement:** `W`/`A`/`S`/`D` and `ArrowUp`/`ArrowLeft`/`ArrowDown`/`ArrowRight` (camera-relative).
- **Camera:** Pointer drag to orbit, mouse wheel to zoom (`4.5`–`15`).
- **Extract Time:** `E` (`KeyE`) on the nearest focused object.
- **Transfer Time:** `F` (`KeyF`) on the nearest focused object.
- **Activate Anchor / Collect Energy Well:** `Enter` (`Enter` was chosen because `docs/GAME_DESIGN.md` and `PRD.md` specify `E`/`F` and explicit anchor activation without binding a keyboard key to anchors/wells).
- **Inspect Object:** Mouse click on a 3D object (`event.delta <= 5` so camera drags do not trigger clicks) dispatches `INSPECT_OBJECT`.
- **Dev-Only Shortcuts (`!bridge && import.meta.env.DEV`):**
  - `1` / `2` / `3`: Switch timeline to `PAST` / `PRESENT` / `FUTURE`.
  - `C`: Trigger `requestGuidedCrossing()` for testing Step 7 bridge crossing.
  - `T`: Start/advance the 9-step `devMockBridge` tutorial (`REPLAY_TUTORIAL` / `ADVANCE_TUTORIAL`).

### Exported Guided Crossing API (for Member A / Lead "Cross Bridge" button)
```ts
import { requestGuidedCrossing } from './game3d';

// Invoked when the player clicks "Cross Bridge" in Tutorial Step 7:
requestGuidedCrossing();
```
- `PlayerController` locks manual input, walks the player along `buildGuidedCrossingPath(safeWestBankAnchor, safeEastBankAnchor, bridgeRect)` with collision & walk animation active, and calls `bridge.advanceTutorial()` **once** on arrival at `safeEastBankAnchor`.
- If the bridge is not walkable in the active era (`isWalkable === false`), `requestGuidedCrossing` logs a `console.warn` and does nothing.

---

## 3. Wrong-Object Clicks & Rejection Cues
- **3D Layer Scope:** Per architecture boundaries, `src/game3d/` does **not** compute game rules or tutorial validation.
  - Clicking any 3D object dispatches `INSPECT_OBJECT` via `GameBridge`. Generating wrong-object tutorial feedback (`TutorialState.feedbackMessage`) in response to `INSPECT_OBJECT` (or rejected `EXTRACT_TIME`/`TRANSFER_TIME`) belongs to Member C (`src/logic/`).
  - When any command returns `{ ok: false }` (`ACTION_REJECTED`, etc.), `InteractionSystem` triggers a brief visual shake on that 3D object and never throws.

---

## 4. `src/bridge/gameEventAdapter.ts` Type Note

- `bindWorld3DEventSink` in `src/bridge/gameEventAdapter.ts` currently types its first argument as `IGameBridge`, even though it only calls `bridge.subscribeToState` and `bridge.subscribeToEvents`.
- To keep `Game3DBridge = Pick<IGameBridge, ...>` without editing `src/bridge/`, `useWorld3DEvents` casts internally (`bridge as unknown as IGameBridge`).
- **Lead Suggestion:** Narrow `bindWorld3DEventSink`'s first parameter to `Pick<IGameBridge, 'subscribeToState' | 'subscribeToEvents'>`.

---

## 5. Proposed Level 1 Coordinates & Dev Mock Assumptions

`src/game3d/config/level1Layout.ts` exports `LEVEL1_PROPOSED_LAYOUT` and `LEVEL1_PROPOSED_OBJECT_POSITIONS` for Member C's `LevelDefinition`:
- `worldBounds`: `x: [-20, 20]`, `z: [-14, 14]`
- `riverCenterX`: `0`, `riverWidth`: `4` (river occupies `x: [-2, 2]`)
- `playerSpawn`: `{ x: -8, y: 0, z: 2.5 }`
- `safeWestBankAnchor`: `{ x: -4.5, y: 0, z: 0 }`
- `safeEastBankAnchor`: `{ x: 4.5, y: 0, z: 0 }`
- Interactive Objects:
  - `mature-tree`: `{ x: -9.5, y: 0, z: -4.5 }`
  - `seed-plot`: `{ x: -3.5, y: 0, z: -2.4 }`
  - `river-bridge`: `{ x: 0, y: 0, z: 0 }` (walkable bridge rectangle `x: [-2.6, 2.6], z: [-1.6, 1.6]`)
  - `chrono-anchor`: `{ x: 9.5, y: 0, z: 0 }`

**Assumptions for Member C:**
1. **Bridge Walkability (`collision.ts`):** `buildColliders` reads `river-bridge.statesByEra[activeEra].isWalkable` (or the first `type === 'BRIDGE'` object) to open the river crossing rectangle. When `seed-plot` becomes `GIANT_TREE_ROOT_BRIDGE` in `FUTURE`, a `CausalRule` should set `river-bridge` in `FUTURE` to `isWalkable: true` and `bridgeState: 'TRAVERSABLE_ROOTS'`.
2. **Pause State Field:** `PlayerController` and `InteractionSystem` disable input whenever `state.screen !== 'PLAYING'`.
3. **Dev Mock Tutorial Default:** `createDevMockBridge()` defaults to free-play (`tutorial: null`) so `npm run dev` allows immediate full-level traversal without Member A's "Continue" button; passing `{ enableTutorial: true }` or pressing `T` (`REPLAY_TUTORIAL`) activates the strict 9-step tutorial state machine.
4. **`npm run lint`:** Referenced in `AGENTS.md` and `CONTRIBUTING.md`, but no `lint` script exists in `package.json`.
