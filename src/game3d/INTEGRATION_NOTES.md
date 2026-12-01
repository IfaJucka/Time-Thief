# Integration Notes — Member B (`src/game3d/`)

This file documents cross-module wiring, assumptions, and open questions for the Project Lead and teammates without modifying files outside `src/game3d/**`.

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

## 2. `src/bridge/gameEventAdapter.ts` Type Note

- In `src/game3d/bridge/Game3DBridgeContext.tsx`, `useWorld3DEvents` calls `bindWorld3DEventSink(bridge, sink)`.
- `bindWorld3DEventSink` in `src/bridge/gameEventAdapter.ts` currently types its first argument as `IGameBridge`, even though its implementation only calls `bridge.subscribeToState` and `bridge.subscribeToEvents`.
- To preserve `Game3DBridge = Pick<IGameBridge, ...>` without modifying `src/bridge/`, `useWorld3DEvents` currently narrows the type internally (`bridge as unknown as IGameBridge`).
- **Lead Suggestion:** Narrow `bindWorld3DEventSink`'s first parameter to `Pick<IGameBridge, 'subscribeToState' | 'subscribeToEvents'>` in `src/bridge/gameEventAdapter.ts`.

---

## 3. Proposed Level 1 Coordinates for Member C (`src/logic/`)

`src/game3d/config/level1Layout.ts` exports `LEVEL1_PROPOSED_LAYOUT` and `LEVEL1_PROPOSED_OBJECT_POSITIONS` (used by `devMockBridge` until `src/logic/` attaches):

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

---

## 4. Assumptions & Contracts for Next Task (Interactions / Tutorial)

1. **Bridge Walkability Flag (`collision.ts`):** `buildColliders` checks `river-bridge.statesByEra[activeEra].isWalkable` (or the first `type === 'BRIDGE'` object) to open the river crossing rectangle (`bridgeRect`). Member C's `CausalRule` for Level 1 should update `river-bridge` in `FUTURE` to `isWalkable: true` / `bridgeState: 'TRAVERSABLE_ROOTS'` when `seed-plot` becomes `GIANT_TREE_ROOT_BRIDGE`.
2. **Pause State Field:** `PlayerController` disables locomotion whenever `state.screen !== 'PLAYING'` (e.g. `'PAUSED'`, `'MENU'`, `'COMPLETED'`).
3. **Camera Focus Hook Ready:** `ThirdPersonCamera` accepts `focusPosition?: WorldPosition | null` and `GameCanvas` reads `state?.tutorial?.cameraFocusPosition ?? null` for the next tutorial/interaction task.
4. **Next Member B Task:** Wire `InteractionSystem` (proximity detection + `FOCUS_OBJECT`, `E`/`F` for `EXTRACT_TIME`/`TRANSFER_TIME`, explicit `ACTIVATE_ANCHOR`, click selection/wrong-click feedback, and Step 7 guided bridge traversal).

---

## 5. Open Questions / Environment Blockers

- **`node_modules` missing in workspace:** At the time of writing, `npm install` had not been run in this workspace, so `npm run typecheck`, `npm test`, `npm run build`, `npx vitest run --config src/game3d/vitest.game3d.config.ts`, and live browser testing were blocked/unverified pending dependency installation.
- **`npm run lint`:** Referenced in `AGENTS.md` and `CONTRIBUTING.md`, but no `lint` script exists in `package.json`.
