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

## 5. Member C Contract

The dev mock uses player spawn `(-6, 0, 0)`, safe banks `(-4, 0, 0)` and `(4, 0, 0)`, and river center `x=0`, width `4` (river band `x=-2..2`). Object positions are `mature-tree=(-5, 0, -2)`, `seed-plot=(-3, 0, 0)`, `river-bridge=(0, 0, 0)`, and `chrono-anchor=(6, 0, 0)`. Interactive render positions come from `GameSessionState`; the layout constants are only a dev-mock fallback and 3D collision dimensions.

The 3D player follows `state.player.position` when an authoritative state change moves it more than `0.75` horizontal units; local movement remains authoritative within that tolerance. In 2126, logic relocates a player on the roots to the nearest safe bank when switching to an earlier era.

**Open question:** How will `App.tsx` provide the real `GameBridge` to `<GameCanvas bridge={...} />` once the Member C engine is wired?

`buildColliders` opens the river only when the active era's `river-bridge.isWalkable` is true. The dev mock defaults to free play; `{ enableTutorial: true }` or the dev `T` key enables its 9-step tutorial. `PlayerController` and `InteractionSystem` disable input while `state.screen !== 'PLAYING'`.
