# Integration Notes — Member B (`src/game3d/`)

This file documents cross-module wiring, controls, exported APIs, assumptions, and open questions for the Project Lead and teammates without modifying files outside `src/game3d/**`.

---

## 1. Required Root Wiring (`src/App.tsx` — Project Lead)

Currently `src/App.tsx` renders `<GameCanvas />` without a `bridge` prop, so `<GameCanvas />` falls back to its DEV-ONLY mock (`src/game3d/dev/devMockBridge.ts`).

`GameCanvas` must receive the same `GameBridge` instance that the UI uses. The wiring in `src/App.tsx` is:

```tsx
import { createGameBridge } from './bridge';
import { GameCanvas } from './game3d';
import { enginePort } from './logic'; // Member C must export a GameEnginePort instance.

const bridge = createGameBridge();
bridge.attachLogic(enginePort);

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
- `src/logic/` currently has no engine implementation/export, so the `enginePort` import above is pending Member C's factory/instance export; do not omit `bridge={bridge}` when wiring it.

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
  - `[` / `]`: Load the previous/next visual level (1-25); only Level 1 puzzle rules are simulated.

### Exported Guided Crossing API (for Member A / Lead "Cross Bridge" button)

`requestGuidedCrossing` is exported by `src/game3d/index.ts`:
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
**Lead decision needed:** Confirm the `src/logic/` export that will provide the `GameEnginePort` instance used by `bridge.attachLogic(...)`.

`buildColliders` opens the river only when the active era's `river-bridge.isWalkable` is true. The dev mock defaults to free play; `{ enableTutorial: true }` or the dev `T` key enables its 9-step tutorial. `PlayerController` and `InteractionSystem` disable input while `state.screen !== 'PLAYING'`.

## 6. Proposed Levels 2-25 (Member C review)

Level 1 is canonical. The object coordinates below are **PROPOSED** because no canonical Level 2+ definitions were found. Positions are `(x, y, z)`; each listed object uses the proposed row placement at `z=0`.

| Level ID | Object ID @ position |
|---|---|
| `forgotten-gate` (2) | `decayed-support` @ (-11,0,0); `metal-gear` @ (-8,0,0); `gate-lever` @ (-5,0,0); `castle-gate` @ (-2,0,0); `chrono-anchor` @ (1,0,0) |
| `sleeping-forest` (3) | `dying-elder-tree` @ (-11,0,0); `overgrown-briar` @ (-8,0,0); `chasm-sapling` @ (-5,0,0); `wall-vine-seed` @ (-2,0,0); `shrine-anchor` @ (1,0,0) |
| `lost-temple` (4) | `courtyard-oak` @ (-11,0,0); `pillar-root-seed` @ (-8,0,0); `ancient-conduit-source` @ (-5,0,0); `temple-energy-core` @ (-2,0,0); `aqueduct-sluice` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `kings-last-hour` (5) | `royal-garden-tree` @ (-11,0,0); `tower-beam-brace` @ (-8,0,0); `auxiliary-pendulum` @ (-5,0,0); `main-clock-gears` @ (-2,0,0); `chrono-energy-well` @ (1,0,0); `clock-heart-core` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `silent-streets` (6) | `unused-winch-motor` @ (-11,0,0); `construction-loader` @ (-8,0,0); `street-ramp` @ (-5,0,0); `chrono-anchor` @ (-2,0,0) |
| `powerless` (7) | `backup-flywheel` @ (-11,0,0); `generator-alpha` @ (-8,0,0); `steam-capacitor` @ (-5,0,0); `generator-beta` @ (-2,0,0); `generator-gamma` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `collapsed-tower` (8) | `foundation-pillar` @ (-11,0,0); `mid-floor-truss` @ (-8,0,0); `elevator-motor` @ (-5,0,0); `freight-battery` @ (-2,0,0); `chrono-anchor` @ (1,0,0) |
| `last-signal` (9) | `copper-coil-bank` @ (-11,0,0); `power-relay` @ (-8,0,0); `roof-beacon-dynamo` @ (-5,0,0); `comms-antenna` @ (-2,0,0); `signal-processor` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `city-that-never-was` (10) | `cooling-tank-reserve` @ (-11,0,0); `containment-ring` @ (-8,0,0); `regulator-capacitor` @ (-5,0,0); `energy-regulator` @ (-2,0,0); `time-sync-console` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `beneath-the-waves` (11) | `ancient-coral-cluster` @ (-11,0,0); `water-gate-valve` @ (-8,0,0); `chrono-anchor` @ (-5,0,0) |
| `drowned-library` (12) | `kelp-support-pillar` @ (-11,0,0); `archive-seal-west` @ (-8,0,0); `brass-astrolabe` @ (-5,0,0); `archive-seal-east` @ (-2,0,0); `central-archive-dial` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `coral-labyrinth` (13) | `mature-staghorn-coral` @ (-11,0,0); `chasm-coral-bud` @ (-8,0,0); `gate-brain-coral` @ (-5,0,0); `arch-coral-polyp` @ (-2,0,0); `chrono-anchor` @ (1,0,0) |
| `frozen-civilization` (14) | `thermal-vent-crystal` @ (-11,0,0); `city-energy-obelisk` @ (-8,0,0); `tidal-turbine` @ (-5,0,0); `env-control-obelisk` @ (-2,0,0); `central-timelock-obelisk` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `last-breath` (15) | `deep-sea-kelp` @ (-11,0,0); `water-stabilizer-seed` @ (-8,0,0); `ancient-pearl-capacitor` @ (-5,0,0); `sunken-power-core` @ (-2,0,0); `time-stabilizer-altar` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `broken-future` (16) | `relay-battery-1920` @ (-11,0,0); `skybridge-connector` @ (-8,0,0); `platform-switch-a` @ (-5,0,0); `platform-switch-b` @ (-2,0,0); `chrono-anchor` @ (1,0,0) |
| `gravity-lost` (17) | `stabilizer-east` @ (-11,0,0); `stabilizer-center` @ (-8,0,0); `stabilizer-west` @ (-5,0,0); `chrono-anchor` @ (-2,0,0) |
| `machine-awakens` (18) | `past-shield-pylon` @ (-11,0,0); `present-shield-pylon` @ (-8,0,0); `future-shield-pylon` @ (-5,0,0); `coolant-manifold` @ (-2,0,0); `harmonic-dampener` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `machine-control-panel` @ (7,0,0); `chrono-anchor` @ (10,0,0) |
| `paradox-chamber` (19) | `chamber-capacitor` @ (-11,0,0); `past-power-cell` @ (-8,0,0); `present-gear-rack` @ (-5,0,0); `future-bridge-emitter` @ (-2,0,0); `chrono-energy-well` @ (1,0,0); `chrono-anchor` @ (4,0,0) |
| `end-of-tomorrow` (20) | `origin-turbine` @ (-11,0,0); `containment-anchor` @ (-8,0,0); `flux-coupler` @ (-5,0,0); `stabilizer-array` @ (-2,0,0); `collapse-override-console` @ (1,0,0); `chrono-energy-well` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `beyond-time` (21) | `void-clock-spring` @ (-11,0,0); `island-core-alpha` @ (-8,0,0); `past-symbol-totem` @ (-5,0,0); `present-symbol-totem` @ (-2,0,0); `future-symbol-totem` @ (1,0,0); `chrono-anchor` @ (4,0,0) |
| `fragments-of-memory` (22) | `kingdom-sapling-memory` @ (-11,0,0); `city-dynamo-memory` @ (-8,0,0); `sunken-coral-memory` @ (-5,0,0); `future-beacon-memory` @ (-2,0,0); `chrono-energy-well` @ (1,0,0); `memory-core-pedestal` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `infinite-loop` (23) | `echo-clue-plaque` @ (-11,0,0); `loop-source-clock` @ (-8,0,0); `pedestal-origin` @ (-5,0,0); `pedestal-nexus` @ (-2,0,0); `pedestal-horizon` @ (1,0,0); `chrono-anchor` @ (4,0,0) |
| `final-paradox` (24) | `past-obelisk-source` @ (-11,0,0); `past-conduit` @ (-8,0,0); `present-relay-lock` @ (-5,0,0); `future-star-bridge` @ (-2,0,0); `chrono-energy-well` @ (1,0,0); `sanctuary-seal` @ (4,0,0); `chrono-anchor` @ (7,0,0) |
| `last-second` (25) | `fragment-pedestal-kingdom` @ (-11,0,0); `fragment-pedestal-city` @ (-8,0,0); `fragment-pedestal-sunken` @ (-5,0,0); `fragment-pedestal-collapse` @ (-2,0,0); `void-resonance-well` @ (1,0,0); `master-chrono-core` @ (4,0,0); `ending-restore` @ (7,0,0); `ending-rewrite` @ (10,0,0); `ending-destroy` @ (13,0,0) |

**Open questions for Member C / Project Lead:** Confirm or replace the proposed IDs, positions, spawn/bounds, and terrain features before wiring puzzle logic; provide the per-era gameplay state transitions for Worlds 1 Levels 2-5 and Worlds 2-5. The dev mock simulates Level 1 only; Levels 2-25 are explore-only and reject puzzle actions. `[` / `]` switches levels in DEV mock mode only.

## 7. Visual Upgrade

- Voxel visuals use generated 16x16 nearest-filtered pixel textures, block terrain and props, and flat materials. Quality tiers are `low`, `medium` (default), and `high`; in dev mock mode, press `V` to cycle them. Tiers adjust shadow-map resolution, grass/tree/prop/particle counts, and optional extras.
- Brightness is tuned in `config/worldConfigs.ts`: era exposure is about `1.4-1.45`, ambient/hemisphere lighting has a bright floor, and fog starts beyond the playable area. Adjust `exposure`, era lights, and sky/fog colors there.
- Interactive and scattered trees use deterministic cube layouts from `objects/treeBuilder.ts`, rendered by `objects/VoxelTrees.tsx`. Growth state controls the trunk/canopy, fruit, seed/sprout handoff, and giant root bridge; the seed planter and Chrono Anchor visuals remain driven by `EraObjectState`.
- Era/world landmarks are built by `environment/kits/TimeProps.tsx`. Level 1 positions come from the safety-filtered `environment/kits/timePropPlacement.ts`; for new props, add a `TimePropKind`, its safe era placement where appropriate, and its block layout in `buildBlocks`. Worlds 2-5 receive three signature props each.
- To add local character or prop models, place `.glb` files under `public/assets/models/` and reference them with an app-relative path such as `/assets/models/arin.glb`. Keep procedural visuals as the fallback; no remote model or texture URLs are used.
