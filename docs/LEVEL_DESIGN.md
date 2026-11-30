# Complete 25-Level Design & Puzzle Solutions (`docs/LEVEL_DESIGN.md`)

**Status:** **PLANNED** *(Level 1 is the immediate MVP playable priority; Levels 2–25 are implementation-ready design blueprints.)*

> **Energy & Solvability Convention:** Every level starts with `100 / 100` Chrono Energy (`Extract = 25`, `Transfer = 25`, `Switch Timeline = 0`, `Max Held Charge = 1`). Levels requiring more than two `Extract + Transfer` pairs include an explicit **Chrono Energy Node** (`+50` energy pickup or recharged generator) along the route so every solution stays mathematically solvable within the `100` cap. Every level ends with an explicit interaction at the **Chrono Anchor** (or final narrative choice in Level 25).

---

## WORLD 1 — THE LOST KINGDOM *(Initially Unlocked · Levels 1–5)*

### Level 1: The Broken Bridge
- **World:** World 1 – The Lost Kingdom | **Difficulty:** Tutorial / Beginner
- **Story Context:** You arrive at the outskirts of a vanished kingdom where stolen years left a river valley fractured across centuries.
- **Environment:** Ancient low-poly forest (`1920`), weathered modern crossing (`2026`), and futuristic overgrown chasm (`2126`) sharing identical riverbank coordinates.
- **Starting Point:** West riverbank beside the collapsed wooden bridge in `PAST (1920)`.
- **Objective:** Cross the river and activate the East Bank Chrono Anchor.
- **Interactive Objects:** `mature-tree`, `seed-plot`, `river-bridge` (inspectable obstacle), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Broken wooden bridge; healthy `mature-tree` holding `GROWTH_TIME`; dormant `seed-plot` near the bank.
  - **PRESENT (2026):** Modern partially damaged bridge (still impassable); `seed-plot` remains barren unless infused in 1920 (becomes a `YOUNG_TREE` once infused).
  - **FUTURE (2126):** Ruined bridge abutments over a deep overgrown river; once infused, `seed-plot` becomes a `GIANT_TREE_ROOT_BRIDGE` spanning the river; active `chrono-anchor` sits on the East Bank.
- **Step-by-Step Solution (Guided Tutorial Mode):**
  1. Start in `PAST (1920)`; **Chrono Guide** introduces the broken bridge and Chrono Core (`100` Energy).
  2. Select `mature-tree` and click **Extract Time** (`-25` Energy → `75/100`). Tree depletes; `GROWTH_TIME` charge stored.
  3. Select `seed-plot` and click **Transfer Time** (`-25` Energy → `50/100`). Seed becomes `INFUSED_SPROUT`.
  4. Switch to `PRESENT (2026)` (optional/guided observation of the young tree), then switch to `FUTURE (2126)`.
  5. Observe the `GIANT_TREE_ROOT_BRIDGE` extending across the river; click **Cross Bridge** (guided traversal in first-time tutorial) to reach the East Bank.
  6. Click **Activate** on `chrono-anchor` in `FUTURE (2126)`.
- **Required Timeline Switches:** `PAST (1920)` → *(optional `PRESENT 2026`)* → `FUTURE (2126)` (minimum `1`–`2`).
- **Completion Trigger:** Explicit interaction with `chrono-anchor` in `FUTURE (2126)` while `seed-plot === GIANT_TREE_ROOT_BRIDGE`.
- **Reward:** Level 1 cleared (`1–3` Stars), tutorial completion saved, **Level 2 unlocked**.

---

### Level 2: The Forgotten Gate
- **World:** World 1 – The Lost Kingdom | **Difficulty:** Easy
- **Story Context:** Beyond the river stands the kingdom's outer castle gate, sealed by mechanical decay and centuries of overgrowth.
- **Environment:** Mossy stone castle courtyard and gatehouse arch.
- **Starting Point:** Outer courtyard south of the sealed castle gate in `PAST (1920)`.
- **Objective:** Restore the gate's locking mechanism and pass through to the Chrono Anchor beyond the gate.
- **Interactive Objects:** `decayed-support` (wooden beam), `metal-gear`, `gate-lever`, `castle-gate`, `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Castle gate closed with an intact `gate-lever`, a `decayed-support` holding residual structural/temporal energy, and a rusted `metal-gear` unmounted beside the mechanism.
  - **PRESENT (2026):** `castle-gate` locking mechanism is jammed/damaged unless `metal-gear` was restored; `gate-lever` is accessible inside the gatehouse alcove.
  - **FUTURE (2126):** `castle-gate` is choked by overgrown roots and immovable unless opened in `PRESENT (2026)`.
- **Step-by-Step Solution:**
  1. Inspect the sealed gate in `PAST`, `PRESENT`, and `FUTURE` to see why it fails in later eras.
  2. In `PAST (1920)`, **Extract Time** from `decayed-support` (`-25` → `75/100`).
  3. Walk to `metal-gear` in `PAST (1920)` and **Transfer Time** (`-25` → `50/100`), restoring its pristine gear teeth across future eras.
  4. Switch to `PRESENT (2026)` and pull the `gate-lever`—the restored gear engages and unlatches the `castle-gate`.
  5. Switch to `FUTURE (2126)`: the unlatched gate stands ajar despite the vines, revealing the inner alcove.
  6. Walk through the gate and interact with `chrono-anchor` in `FUTURE (2126)`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` behind the open gate in `FUTURE (2126)`.
- **Reward:** Discovery of the 1st Chrono Fragment sigil; **Level 3 unlocked**.

---

### Level 3: The Sleeping Forest
- **World:** World 1 – The Lost Kingdom | **Difficulty:** Medium
- **Story Context:** Stolen time has left the royal woods barren and choked with deadfalls, hiding the path to the forest shrine.
- **Environment:** Circular forest clearing branching into three blocked trails leading toward a central shrine.
- **Starting Point:** Southern forest trailhead in `PAST (1920)`.
- **Objective:** Clear/bridge two critical forest routes using living growth to reach the central shrine's Chrono Anchor.
- **Interactive Objects:** `dying-elder-tree` (source 1), `overgrown-briar` (source 2), `chasm-sapling` (target 1), `wall-vine-seed` (target 2), `shrine-anchor`.
- **Timeline States:**
  - **PAST (1920):** Fallen logs block trail 1; dry brush blocks trail 2; `dying-elder-tree` and `overgrown-briar` still hold latent growth energy; `chasm-sapling` sits by a ravine and `wall-vine-seed` sits beneath a cliff ledge.
  - **PRESENT (2026):** Infused `chasm-sapling` grows into sturdy low branches; collapsed wooden bridge leaves the ravine impassable without growth.
  - **FUTURE (2126):** `chasm-sapling` becomes a wide trunk bridge across the ravine; `wall-vine-seed` matures into climbable/walkable terraced roots up to the central shrine.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `dying-elder-tree` (`-25` → `75/100`).
  2. **Transfer Time** to `chasm-sapling` (`-25` → `50/100`) to bridge the ravine by `2126`.
  3. Also in `PAST (1920)`, **Extract Time** from `overgrown-briar` (`-25` → `25/100`)—clearing the dry thorny barrier as a bonus effect.
  4. **Transfer Time** to `wall-vine-seed` (`-25` → `0/100`) beneath the shrine cliff.
  5. Switch to `PRESENT (2026)` to verify both plants survived and began shaping the upper terrace.
  6. Switch to `FUTURE (2126)`, cross the matured `chasm-sapling` trunk bridge, climb the `wall-vine-seed` root terrace to the central shrine, and interact with `shrine-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `shrine-anchor` in `FUTURE (2126)`.
- **Reward:** Hidden forest passage to the Lost Temple opens; **Level 4 unlocked**.

---

### Level 4: The Lost Temple
- **World:** World 1 – The Lost Kingdom | **Difficulty:** Hard
- **Story Context:** Deep inside the woods stands a sealed temple powered by stone, water, and ancient light—all broken across different centuries.
- **Environment:** Multi-tiered stone temple plaza with water aqueduct, stone pillars, and glowing conduit pedestal.
- **Starting Point:** Temple courtyard steps in `PAST (1920)`.
- **Objective:** Restore the energy conduit, reposition the blocked pillar via root growth, and restore the water channel in sequence to open the central temple door.
- **Interactive Objects:** `courtyard-oak`, `pillar-root-seed`, `ancient-conduit-source`, `temple-energy-core`, `aqueduct-sluice`, `chrono-energy-well` (`+50` Energy), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** `aqueduct-sluice` works cleanly when unblocked; `ancient-conduit-source` is intact; `pillar-root-seed` sits directly under a leaning stone pillar.
  - **PRESENT (2026):** `temple-energy-core` is drained; `pillar` blocks the aqueduct gear unless pushed aside by growing roots; `chrono-energy-well` charges `+50` energy once the courtyard is entered.
  - **FUTURE (2126):** Central temple door opens only when water feeds the turbine (`PAST` → `PRESENT`), pillar clears the channel (`FUTURE` roots / `PRESENT` shift), and `temple-energy-core` is active.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `courtyard-oak` (`-25` → `75/100`) and **Transfer Time** to `pillar-root-seed` (`-25` → `50/100`).
  2. Switch to `PRESENT (2026)`: growing roots lift and shift the stone pillar away from the water channel. Collect `chrono-energy-well` (`+50` → `100/100`).
  3. Switch to `PAST (1920)` and **Extract Time** from `ancient-conduit-source` (`-25` → `75/100`).
  4. Switch to `PRESENT (2026)` and **Transfer Time** into `temple-energy-core` (`-25` → `50/100`), restoring power to the temple relays.
  5. Switch to `PAST (1920)` and pull `aqueduct-sluice` so water flows freely through the unblocked channel across eras.
  6. Switch to `FUTURE (2126)`: all three mechanisms engage in order (`Power Core → Unblocked Pillar → Flowing Water`), opening the central temple door. Enter the inner sanctum and activate `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `PAST` → `PRESENT` → `PAST` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` inside the opened temple chamber in `FUTURE (2126)`.
- **Reward:** Lore mural reveals the kingdom's royal clock tower holds the 1st Chrono Fragment; **Level 5 unlocked**.

---

### Level 5: The King's Last Hour *(World 1 Finale)*
- **World:** World 1 – The Lost Kingdom | **Difficulty:** Very Hard / World Finale
- **Story Context:** The royal clock tower froze mid-chime the day the kingdom's years were stolen. Restarting it will release the first Chrono Fragment.
- **Environment:** Grand ruined stone clock tower with scaffolding, pendulum gearworks, and summit belfry.
- **Starting Point:** Base of the royal clock tower in `PAST (1920)`.
- **Objective:** Repair the tower's structural support (`PAST`), mechanical gears (`PRESENT`), and energy core (`FUTURE`) to restart the clock and claim Chrono Fragment #1.
- **Interactive Objects:** `royal-garden-tree`, `tower-beam-brace`, `auxiliary-pendulum`, `main-clock-gears`, `chrono-energy-well` (`+50`), `clock-heart-core`, `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Tower scaffolding is intact; `tower-beam-brace` is rotted and collapses before `2026` unless reinforced.
  - **PRESENT (2026):** If braced in `1920`, the clock room stays intact; `main-clock-gears` are rusted stiff; `chrono-energy-well` sits in the belfry loft.
  - **FUTURE (2126):** `clock-heart-core` flickers weakly; restarting it requires intact `PAST` structure and `PRESENT` gears.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `royal-garden-tree` (`-25` → `75/100`) and **Transfer Time** to `tower-beam-brace` (`-25` → `50/100`), reinforcing the tower's masonry across centuries.
  2. Switch to `PRESENT (2026)`: climb the intact tower interior and collect `chrono-energy-well` (`+50` → `100/100`).
  3. **Extract Time** from `auxiliary-pendulum` (`-25` → `75/100`) and **Transfer Time** to `main-clock-gears` (`-25` → `50/100`), restoring gear rotation.
  4. Switch to `FUTURE (2126)`: climb to the summit belfry and activate the `clock-heart-core` switch (using residual time from the restored `PRESENT` gear train).
  5. The giant clock hands resume ticking, releasing **Chrono Fragment #1** onto the central pedestal.
  6. Interact with `chrono-anchor` in `FUTURE (2126)`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` after restarting the clock in `FUTURE (2126)`.
- **Reward:** **Chrono Fragment #1 recovered**, World 1 Completion screen, **World 2 – The Fallen City unlocked**, story reveal that the kingdom's time was deliberately stolen.

---

## WORLD 2 — THE FALLEN CITY *(Levels 6–10)*

### Level 6: The Silent Streets
- **World:** World 2 – The Fallen City | **Difficulty:** Easy
- **Story Context:** Stepping into the ruined metropolis, you trace the fallout of a modern temporal experiment along a shattered avenue.
- **Environment:** Abandoned urban boulevard with collapsed asphalt, rusted construction crane, and steel-blue twilight lighting.
- **Starting Point:** West avenue barricade in `PRESENT (2026)` (free switching across `1920`, `2026`, `2126`).
- **Objective:** Repair a construction machine to clear/bridge the collapsed street and reach the central district gate.
- **Interactive Objects:** `unused-winch-motor`, `construction-loader`, `street-ramp`, `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Cobblestone trade street with intact supply depot and `unused-winch-motor` in pristine state.
  - **PRESENT (2026):** Collapsed highway overpass blocks the street; broken `construction-loader` sits beside steel girders.
  - **FUTURE (2126):** Overgrown steel canyon; girders positioned by the loader in `2026` form a stable walkway across the sinkhole.
- **Step-by-Step Solution:**
  1. Inspect the collapsed road in `PRESENT (2026)`.
  2. Switch to `PAST (1920)` and **Extract Time** from `unused-winch-motor` (`-25` → `75/100`).
  3. Switch to `PRESENT (2026)` and **Transfer Time** to `construction-loader` (`-25` → `50/100`), restoring its hydraulics so it shifts steel girders into a `street-ramp`.
  4. Switch to `FUTURE (2126)` where the shifted girders form a clean, moss-lined elevated span above the cracked roadbed.
  5. Cross the restored span and interact with `chrono-anchor` at the central district entrance.
- **Required Timeline Switches:** `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` at the district entrance in `FUTURE (2126)`.
- **Reward:** Central district unlocked; **Level 7 unlocked**.

---

### Level 7: Powerless
- **World:** World 2 – The Fallen City | **Difficulty:** Medium
- **Story Context:** The city's central elevator and transit grid are dead; three generators in the substation must be brought back online.
- **Environment:** Industrial substation hall with three turbine bays, copper conduits, and catwalks.
- **Starting Point:** Substation control entry in `PRESENT (2026)`.
- **Objective:** Restore and activate all three generators in the right sequence to restore power to the city elevator.
- **Interactive Objects:** `backup-flywheel` (`1920`), `generator-alpha` (`2026`), `steam-capacitor` (`1920`), `generator-beta` (`2026`), `generator-gamma` (manual breaker in `2126` once Alpha+Beta feed it), `chrono-energy-well` (`+50`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Old industrial powerhouse with healthy `backup-flywheel` and `steam-capacitor`.
  - **PRESENT (2026):** Modernized `generator-alpha` and `generator-beta` sit damaged/unpowered; `chrono-energy-well` sits behind the Alpha breaker gate.
  - **FUTURE (2126):** `generator-gamma` is fused into an automated transformer that accepts current only after Alpha and Beta are online in order.
- **Step-by-Step Solution:**
  1. Switch to `PAST (1920)` and **Extract Time** from `backup-flywheel` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)`, **Transfer Time** to `generator-alpha` (`-25` → `50/100`), and toggle Alpha's switch ON. Grab `chrono-energy-well` (`+50` → `100/100`).
  3. Switch to `PAST (1920)` and **Extract Time** from `steam-capacitor` (`-25` → `75/100`).
  4. Switch to `PRESENT (2026)`, **Transfer Time** to `generator-beta` (`-25` → `50/100`), and toggle Beta's switch ON.
  5. Switch to `FUTURE (2126)` and activate `generator-gamma` (`Alpha → Beta → Gamma` sequence completes the circuit).
  6. Lights flicker on across the skyline; interact with `chrono-anchor` beside the powered elevator.
- **Required Timeline Switches:** `PRESENT` → `PAST` → `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` in `FUTURE (2126)` after all 3 generators are online.
- **Reward:** City map & central research elevator unlocked; **Level 8 unlocked**.

---

### Level 8: The Collapsed Tower
- **World:** World 2 – The Fallen City | **Difficulty:** Medium-Hard
- **Story Context:** The powered elevator leads into a multi-story research tower whose upper floors collapsed during the experiment.
- **Environment:** Vertical atrium tower with stairwells, elevator shaft, and cross-era structural girders.
- **Starting Point:** Ground atrium of the tower in `PRESENT (2026)`.
- **Objective:** Ascend to the top research floor by combining intact `1920` stairways, braced supports, `2126` overgrown walkways, and a restored elevator.
- **Interactive Objects:** `foundation-pillar` (`1920`), `mid-floor-truss`, `elevator-motor`, `freight-battery` (`1920`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Tower is an intact steel-frame warehouse/observatory; stairwells reach Floor 2.
  - **PRESENT (2026):** Floors 2–3 collapsed; `elevator-motor` is burnt out; `mid-floor-truss` buckles unless braced.
  - **FUTURE (2126):** Giant structural vines bridge Floor 2 to Floor 3, while the restored elevator lifts from Floor 3 to the Roof Lab.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, climb the intact stairwell to Floor 2 and **Extract Time** from `foundation-pillar` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)` on Floor 2 and **Transfer Time** to `mid-floor-truss` (`-25` → `50/100`), stabilizing the Floor 2 landing.
  3. Switch to `PAST (1920)` on Floor 2 and **Extract Time** from `freight-battery` (`-25` → `25/100`).
  4. Switch to `FUTURE (2126)`, walk across the overgrown structural vines from Floor 2 to the Floor 3 elevator landing, and **Transfer Time** into `elevator-motor` (`-25` → `0/100`).
  5. Ride the restored elevator to the upper research floor and interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `PAST` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` on the upper research floor in `FUTURE (2126)`.
- **Reward:** Research logs detailing temporal resonance discovered; **Level 9 unlocked**.

---

### Level 9: The Last Signal
- **World:** World 2 – The Fallen City | **Difficulty:** Hard
- **Story Context:** An encrypted distress signal pulses beneath the tower's underground laboratory, routed through three damaged communication relays.
- **Environment:** Subterranean dark-blue lab complex with server racks, antenna shaft, and signal console.
- **Starting Point:** Underground lab entry airlock in `PRESENT (2026)`.
- **Objective:** Restore the power relay, communication antenna, and signal processor in order to decode the scientist's hidden recording.
- **Interactive Objects:** `copper-coil-bank` (`1920`), `power-relay` (`2026`), `roof-beacon-dynamo` (`1920`), `comms-antenna` (`2026`), `signal-processor` (manual calibration in `2126`), `chrono-energy-well` (`+50`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Early radio workshop beneath the city with intact coils and dynamo.
  - **PRESENT (2026):** Damaged `power-relay` and snapped `comms-antenna` block signal routing.
  - **FUTURE (2126):** Automated `signal-processor` awaits clean relay + antenna input to decrypt the final recording.
- **Step-by-Step Solution:**
  1. Switch to `PAST (1920)` and **Extract Time** from `copper-coil-bank` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)`, **Transfer Time** to `power-relay` (`-25` → `50/100`), and activate Relay #1 (unlocking `chrono-energy-well` `+50` → `100/100`).
  3. Switch to `PAST (1920)` and **Extract Time** from `roof-beacon-dynamo` (`-25` → `75/100`).
  4. Switch to `PRESENT (2026)`, **Transfer Time** to `comms-antenna` (`-25` → `50/100`), and align Antenna #2.
  5. Switch to `FUTURE (2126)` and activate `signal-processor` (`Relay → Antenna → Processor`).
  6. The hidden recording plays, linking the lead scientist to the Chrono Core, and unlocks the secret reactor corridor. Interact with `chrono-anchor`.
- **Required Timeline Switches:** `PRESENT` → `PAST` → `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` at the secret lab exit in `FUTURE (2126)`.
- **Reward:** Secret reactor exit opens; **Level 10 unlocked**.

---

### Level 10: The City That Never Was *(World 2 Finale)*
- **World:** World 2 – The Fallen City | **Difficulty:** Very Hard / World Finale
- **Story Context:** At the heart of the underground lab sits the unstable temporal reactor. Shutting it down across all eras releases Chrono Fragment #2.
- **Environment:** Circular reactor chamber ringed by cooling conduits, containment shielding, and a central core spire.
- **Starting Point:** Reactor observation deck in `PAST (1920)`.
- **Objective:** Repair containment (`PAST`), restore energy regulation (`PRESENT`), synchronize time (`FUTURE`), and trigger shutdown to claim Chrono Fragment #2.
- **Interactive Objects:** `cooling-tank-reserve` (`1920`), `containment-ring` (`1920`), `regulator-capacitor` (`1920`), `energy-regulator` (`2026`), `time-sync-console` (`2126`), `chrono-energy-well` (`+50`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Reactor foundation is under construction; `containment-ring` fails later without reinforcement.
  - **PRESENT (2026):** `energy-regulator` overloads unless containment survived and regulator components are restored.
  - **FUTURE (2126):** `time-sync-console` accepts shutdown only when containment (`1920`) and regulation (`2026`) are both stable.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `cooling-tank-reserve` (`-25` → `75/100`) and **Transfer Time** to `containment-ring` (`-25` → `50/100`).
  2. Switch to `PRESENT (2026)`: enter the stabilized containment gallery and collect `chrono-energy-well` (`+50` → `100/100`).
  3. Switch to `PAST (1920)` and **Extract Time** from `regulator-capacitor` (`-25` → `75/100`).
  4. Switch to `PRESENT (2026)` and **Transfer Time** into `energy-regulator` (`-25` → `50/100`), stabilizing power flow.
  5. Switch to `FUTURE (2126)`, engage `time-sync-console`, and trigger the reactor shutdown sequence.
  6. **Chrono Fragment #2** emerges from the cooled core; interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` after reactor shutdown in `FUTURE (2126)`.
- **Reward:** **Chrono Fragment #2 recovered**, World 2 Completion screen, **World 3 – The Sunken Era unlocked**, story reveal that the scientist copied an ancient underwater civilization's time-preservation tech.

---

## WORLD 3 — THE SUNKEN ERA *(Levels 11–15)*

### Level 11: Beneath the Waves
- **World:** World 3 – The Sunken Era | **Difficulty:** Easy-Medium
- **Story Context:** Following the scientist's archive coordinates leads to an ancient coastal temple sunk beneath a glowing turquoise sea.
- **Environment:** Submerged temple forecourt with coral spires, sunken arches, and blue-green underwater light rays.
- **Starting Point:** Outer reef ledge in `PAST (1920)`.
- **Objective:** Repair an ancient water-control mechanism to clear collapsed stones and open the entrance to the sunken district.
- **Interactive Objects:** `ancient-coral-cluster` (`1920`), `water-gate-valve` (`1920`/`2026`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Partial temple courtyard above/near tidal waterline with living `ancient-coral-cluster` and intact stone channels.
  - **PRESENT (2026):** Fully submerged; `water-gate-valve` is encrusted and stalled; collapsed stones block the doorway.
  - **FUTURE (2126):** Restored water currents scour away the debris, opening the underwater arch.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `ancient-coral-cluster` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)` and **Transfer Time** to `water-gate-valve` (`-25` → `50/100`), reversing decades of mineral lockup and restoring current flow.
  3. Switch to `FUTURE (2126)`: the restored current has cleared the collapsed stone gate.
  4. Swim/walk along the cleared seabed path into the archway and interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` inside the opened entrance in `FUTURE (2126)`.
- **Reward:** Access to the underwater city district; **Level 12 unlocked**.

---

### Level 12: The Drowned Library
- **World:** World 3 – The Sunken Era | **Difficulty:** Medium
- **Story Context:** Inside the sunken district lies a vast archive holding the truth of how—and why—this civilization vanished beneath the waves.
- **Environment:** Grand underwater rotunda with radial bookshelves, glowing coral pillars, and central archive dial.
- **Starting Point:** Library foyer in `PAST (1920)`.
- **Objective:** Restore protective archive mechanisms and read the three archive wings in sequence to uncover the city's secret.
- **Interactive Objects:** `kelp-support-pillar` (`1920`), `archive-seal-west` (`2026`), `brass-astrolabe` (`1920`), `archive-seal-east` (`2026`), `central-archive-dial` (`2126`), `chrono-energy-well` (`+50`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Pre-submersion archive wings still accessible; `kelp-support-pillar` and `brass-astrolabe` hold usable temporal charge.
  - **PRESENT (2026):** West and East archive vaults are sealed by corroded locks; `chrono-energy-well` sits behind the West vault once opened.
  - **FUTURE (2126):** `central-archive-dial` projects glowing holographic tablets once both archive vaults are restored.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `kelp-support-pillar` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)` and **Transfer Time** to `archive-seal-west` (`-25` → `50/100`), unsealing the West vault; collect `chrono-energy-well` (`+50` → `100/100`).
  3. Switch to `PAST (1920)` and **Extract Time** from `brass-astrolabe` (`-25` → `75/100`).
  4. Switch to `PRESENT (2026)` and **Transfer Time** to `archive-seal-east` (`-25` → `50/100`), unsealing the East vault.
  5. Switch to `FUTURE (2126)` and activate `central-archive-dial` (inspecting West → East → Center records in sequence).
  6. The archive reveals the civilization deliberately froze its own timeline; interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` after reconstructing the archive record in `FUTURE (2126)`.
- **Reward:** Archive revelation unlocked; **Level 13 unlocked**.

---

### Level 13: The Coral Labyrinth
- **World:** World 3 – The Sunken Era | **Difficulty:** Medium-Hard
- **Story Context:** A living coral reef has grown through the city's sunken canals, sealing the route toward the frozen inner ward.
- **Environment:** Winding sunken plaza walled by tall bioluminescent coral ridges.
- **Starting Point:** Labyrinth outer ring in `PAST (1920)`.
- **Objective:** Reshape coral growth across timelines to form bridges and openings leading to the central chamber.
- **Interactive Objects:** `mature-staghorn-coral` (`1920`), `chasm-coral-bud` (`1920`), `gate-brain-coral` (`1920`), `arch-coral-polyp` (`1920`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Young polyps and mature coral clusters sit along two blocked canal crossings.
  - **PRESENT (2026):** Infused polyps bloom into partial ledges; depleted mature corals shrink to open narrow side corridors!
  - **FUTURE (2126):** Infused `chasm-coral-bud` and `arch-coral-polyp` form solid glowing coral bridges across the inner abyss.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `mature-staghorn-coral` (`-25` → `75/100`)—shrinking its oversized branches to open Canal A.
  2. Walk to `chasm-coral-bud` and **Transfer Time** (`-25` → `50/100`).
  3. Switch to `PRESENT (2026)` to traverse the newly opened Canal A toward the inner ring.
  4. Switch back to `PAST (1920)` from the inner ring anchor, **Extract Time** from `gate-brain-coral` (`-25` → `25/100`), and **Transfer Time** to `arch-coral-polyp` (`-25` → `0/100`).
  5. Switch to `FUTURE (2126)`: cross both grown coral bridges to the central chamber and interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `PAST` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` in the labyrinth center in `FUTURE (2126)`.
- **Reward:** Hidden underwater energy conduit discovered; **Level 14 unlocked**.

---

### Level 14: The Frozen Civilization
- **World:** World 3 – The Sunken Era | **Difficulty:** Hard
- **Story Context:** Beyond the reef stand crystal-still statues—not stone, but citizens trapped mid-step inside a broken time-lock.
- **Environment:** Submerged ceremonial plaza with frozen silhouettes and three glowing obelisk locks.
- **Starting Point:** Plaza threshold in `PRESENT (2026)`.
- **Objective:** Restore the city energy lock, environmental lock, and central time-lock to unseal the inner chamber.
- **Interactive Objects:** `thermal-vent-crystal` (`1920`), `city-energy-obelisk` (`2026`), `tidal-turbine` (`1920`), `env-control-obelisk` (`2026`), `central-timelock-obelisk` (`2126`), `chrono-energy-well` (`+50`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Active `thermal-vent-crystal` and `tidal-turbine` before the freeze.
  - **PRESENT (2026):** `city-energy-obelisk` and `env-control-obelisk` are cracked/dormant.
  - **FUTURE (2126):** `central-timelock-obelisk` releases the frozen plaza once the first two obelisks are restored.
- **Step-by-Step Solution:**
  1. Switch to `PAST (1920)` and **Extract Time** from `thermal-vent-crystal` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)` and **Transfer Time** to `city-energy-obelisk` (`-25` → `50/100`); collect `chrono-energy-well` (`+50` → `100/100`).
  3. Switch to `PAST (1920)` and **Extract Time** from `tidal-turbine` (`-25` → `75/100`).
  4. Switch to `PRESENT (2026)` and **Transfer Time** to `env-control-obelisk` (`-25` → `50/100`).
  5. Switch to `FUTURE (2126)` and activate `central-timelock-obelisk`: the stasis field shatters, opening the chamber door.
  6. Enter and interact with `chrono-anchor`.
- **Required Timeline Switches:** `PRESENT` → `PAST` → `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` inside the unsealed chamber in `FUTURE (2126)`.
- **Reward:** Discovery of the civilization's final preservation device; **Level 15 unlocked**.

---

### Level 15: The Last Breath *(World 3 Finale)*
- **World:** World 3 – The Sunken Era | **Difficulty:** Very Hard / World Finale
- **Story Context:** Inside the central underwater time chamber, three ancient cores maintain the fragile stasis. Restoring balance yields Chrono Fragment #3.
- **Environment:** Dome-shaped underwater sanctum illuminated by bioluminescent kelp and turquoise energy rings.
- **Starting Point:** Outer ring of the central time chamber in `PAST (1920)`.
- **Objective:** Restore the ancient power core, water-control system, and time stabilizer across timelines to claim Chrono Fragment #3.
- **Interactive Objects:** `deep-sea-kelp` (`1920`), `water-stabilizer-seed` (`1920` → `2026` living valve), `ancient-pearl-capacitor` (`1920`), `sunken-power-core` (`2026`), `time-stabilizer-altar` (`2126`), `chrono-energy-well` (`+50`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Living `deep-sea-kelp`, `water-stabilizer-seed`, and `ancient-pearl-capacitor` ready for extraction/infusion.
  - **PRESENT (2026):** Infused seed regulates pressure; `sunken-power-core` awaits restoration.
  - **FUTURE (2126):** `time-stabilizer-altar` activates only when pressure (`water-stabilizer-seed`) and power (`sunken-power-core`) are both restored.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `deep-sea-kelp` (`-25` → `75/100`) and **Transfer Time** to `water-stabilizer-seed` (`-25` → `50/100`).
  2. Switch to `PRESENT (2026)`: water pressure stabilizes, revealing `chrono-energy-well` (`+50` → `100/100`).
  3. Switch to `PAST (1920)` and **Extract Time** from `ancient-pearl-capacitor` (`-25` → `75/100`).
  4. Switch to `PRESENT (2026)` and **Transfer Time** to `sunken-power-core` (`-25` → `50/100`).
  5. Switch to `FUTURE (2126)` and activate `time-stabilizer-altar`—releasing **Chrono Fragment #3**.
  6. Interact with `chrono-anchor` in `FUTURE (2126)`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` after releasing Chrono Fragment #3 in `FUTURE (2126)`.
- **Reward:** **Chrono Fragment #3 recovered**, World 3 Completion screen, **World 4 – The Future Collapse unlocked**, story reveal connecting this ancient tech to the scientist's experiment.

---

## WORLD 4 — THE FUTURE COLLAPSE *(Levels 16–20)*

### Level 16: The Broken Future
- **World:** World 4 – The Future Collapse | **Difficulty:** Medium
- **Story Context:** Arriving in the megacity of `2126`, you find skybridges and floating platforms flickering erratically between eras.
- **Environment:** Suspended cyber-stone skyway bathed in purple-cyan light above a misty abyss.
- **Starting Point:** Skybridge terminal A in `FUTURE (2126)`.
- **Objective:** Power an energy connector and navigate era-shifting floating platforms to reach the central spire.
- **Interactive Objects:** `relay-battery-1920`, `skybridge-connector`, `platform-switch-a`, `platform-switch-b`, `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Ground-level stone foundation and early dynamo (`relay-battery-1920`) sit beneath the future skyline.
  - **PRESENT (2026):** Mid-tier construction catwalks span Gap 1; Gap 2 remains open.
  - **FUTURE (2126):** Floating platforms span Gap 2 once `skybridge-connector` is restored.
- **Step-by-Step Solution:**
  1. Switch to `PAST (1920)` and **Extract Time** from `relay-battery-1920` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)`, cross the construction catwalk over Gap 1, and **Transfer Time** into `skybridge-connector` (`-25` → `50/100`).
  3. Toggle `platform-switch-a` in `PRESENT (2026)` to lock the mid-air anchor.
  4. Switch to `FUTURE (2126)`: floating platforms align across Gap 2; toggle `platform-switch-b` and cross into the central spire.
  5. Interact with `chrono-anchor` in `FUTURE (2126)`.
- **Required Timeline Switches:** `FUTURE` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` at the central spire in `FUTURE (2126)`.
- **Reward:** First future power node secured; **Level 17 unlocked**.

---

### Level 17: Gravity Lost
- **World:** World 4 – The Future Collapse | **Difficulty:** Medium-Hard
- **Story Context:** Inside the anti-gravity sector, damaged stabilizers send platforms drifting wildly out of alignment.
- **Environment:** Multi-level suspended research deck with rotating rings and floating pads.
- **Starting Point:** Lower gravity bay in `PRESENT (2026)`.
- **Objective:** Transfer time from a functioning stabilizer to a broken one and activate all three in order to cross to the upper control room.
- **Interactive Objects:** `stabilizer-east` (working source), `stabilizer-center` (broken), `stabilizer-west` (manual sync lever), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Structural anchors sit on solid ground; `stabilizer-east` prototype runs steadily.
  - **PRESENT (2026):** `stabilizer-center` is fractured and unpowered; platforms drift upward.
  - **FUTURE (2126):** Once `stabilizer-center` is restored, activating `East → Center → West` locks all floating platforms horizontally.
- **Step-by-Step Solution:**
  1. Switch to `PAST (1920)` and **Extract Time** from `stabilizer-east` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)` and **Transfer Time** into `stabilizer-center` (`-25` → `50/100`).
  3. Switch to `FUTURE (2126)` and activate the three stabilizers in sequence: `stabilizer-east` → `stabilizer-center` → `stabilizer-west`.
  4. Gravity locks the floating pads into a stable staircase up to the control room.
  5. Climb the stabilized platforms and interact with `chrono-anchor`.
- **Required Timeline Switches:** `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` in the upper control room in `FUTURE (2126)`.
- **Reward:** Gravity sector stabilized; **Level 18 unlocked**.

---

### Level 18: The Machine Awakens
- **World:** World 4 – The Future Collapse | **Difficulty:** Hard
- **Story Context:** An autonomous time-siphoning machine is draining energy from all three eras behind three era-specific shields.
- **Environment:** High-tech concentric reactor hall with three shield pylons surrounding a central core console.
- **Starting Point:** South ring walkway in `FUTURE (2126)`.
- **Objective:** Exploit each shield's vulnerable timeline (`PAST`, `PRESENT`, `FUTURE`) to disable all three defenses and shut down the machine.
- **Interactive Objects:** `past-shield-pylon` (vulnerable in `1920`), `present-shield-pylon` (vulnerable in `2026`), `future-shield-pylon` (vulnerable in `2126`), `coolant-manifold` (`1920`), `harmonic-dampener` (`2026`), `chrono-energy-well` (`+50`), `machine-control-panel`, `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** `past-shield-pylon` is an exposed prototype valve; `coolant-manifold` holds extractable energy.
  - **PRESENT (2026):** `present-shield-pylon` exposes its fuse panel; `harmonic-dampener` is broken.
  - **FUTURE (2126):** `future-shield-pylon` drops only after the `PAST` and `PRESENT` shields are neutralized.
- **Step-by-Step Solution:**
  1. Switch to `PAST (1920)`: disable `past-shield-pylon` directly, then **Extract Time** from `coolant-manifold` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)`: **Transfer Time** into `harmonic-dampener` (`-25` → `50/100`) to expose and disable `present-shield-pylon`; collect `chrono-energy-well` (`+50` → `100/100`).
  3. Switch to `FUTURE (2126)`: `future-shield-pylon` drops into maintenance mode—interact to disable Shield #3.
  4. Approach the unshielded `machine-control-panel` and shut down the siphon.
  5. Interact with `chrono-anchor` beside the disabled core.
- **Required Timeline Switches:** `FUTURE` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` after disabling the machine in `FUTURE (2126)`.
- **Reward:** Discovery that the machine resonates directly with your Chrono Core; **Level 19 unlocked**.

---

### Level 19: The Paradox Chamber
- **World:** World 4 – The Future Collapse | **Difficulty:** Very Hard
- **Story Context:** Deep inside the facility, three chambers bleed across eras—an action in one timeline shifts mechanisms in the next.
- **Environment:** Three interconnected octagonal vaults linked by glowing purple-cyan conduits.
- **Starting Point:** West Vault in `PAST (1920)`.
- **Objective:** Solve the chained causal sequence across all three chambers to unlock the central paradox door.
- **Interactive Objects:** `chamber-capacitor` (`1920`), `past-power-cell` (`1920`), `present-gear-rack` (`2026`), `future-bridge-emitter` (`2126`), `chrono-energy-well` (`+50`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** West Vault houses `chamber-capacitor`; East door is sealed until `2126` bridge unlocks.
  - **PRESENT (2026):** Center Vault holds `present-gear-rack`, unpowered unless `past-power-cell` is energized in `1920`.
  - **FUTURE (2126):** East Vault `future-bridge-emitter` activates only after `present-gear-rack` turns in `2026`.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `chamber-capacitor` (`-25` → `75/100`) and **Transfer Time** into `past-power-cell` (`-25` → `50/100`).
  2. Switch to `PRESENT (2026)`: the powered cell lets you enter the Center Vault; collect `chrono-energy-well` (`+50` → `100/100`), **Extract Time** from the auxiliary flywheel (`-25` → `75/100`), and toggle `present-gear-rack` ON.
  3. Switch to `FUTURE (2126)` and **Transfer Time** into `future-bridge-emitter` (`-25` → `50/100`), extending the light-bridge across all three chambers.
  4. Walk through the synchronized central paradox door and interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` beyond the paradox door in `FUTURE (2126)`.
- **Reward:** Central paradox door unsealed; **Level 20 unlocked**.

---

### Level 20: The End of Tomorrow *(World 4 Finale)*
- **World:** World 4 – The Future Collapse | **Difficulty:** Extreme / World Finale
- **Story Context:** The primary timeline-collapse engine threatens to tear `1920`, `2026`, and `2126` apart. Disabling it releases Chrono Fragment #4.
- **Environment:** Monumental vertical core chamber pulsing with purple-cyan temporal lightning.
- **Starting Point:** Outer catwalk of the collapse facility in `PAST (1920)`.
- **Objective:** Stabilize three cross-era control nodes, disable the central collapse machine, and recover Chrono Fragment #4.
- **Interactive Objects:** `origin-turbine` (`1920`), `containment-anchor` (`1920`), `flux-coupler` (`1920`), `stabilizer-array` (`2026`), `collapse-override-console` (`2126`), `chrono-energy-well` (`+50`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Early prototype frame where `containment-anchor` can be fortified.
  - **PRESENT (2026):** `stabilizer-array` prevents runaway feedback only if `containment-anchor` held.
  - **FUTURE (2126):** `collapse-override-console` unlocks only when `PAST` anchor and `PRESENT` array are synchronized.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `origin-turbine` (`-25` → `75/100`) and **Transfer Time** to `containment-anchor` (`-25` → `50/100`).
  2. Switch to `PRESENT (2026)`: collect `chrono-energy-well` (`+50` → `100/100`) inside the stabilized bay.
  3. Switch to `PAST (1920)` and **Extract Time** from `flux-coupler` (`-25` → `75/100`).
  4. Switch to `PRESENT (2026)` and **Transfer Time** into `stabilizer-array` (`-25` → `50/100`), calming the timeline tremors.
  5. Switch to `FUTURE (2126)`, engage `collapse-override-console`, and power down the collapse engine.
  6. **Chrono Fragment #4** detaches from the core; interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` after shutting down the collapse engine in `FUTURE (2126)`.
- **Reward:** **Chrono Fragment #4 recovered**, World 4 Completion screen, **World 5 – The Timeless Void unlocked**, story reveal linking the mysterious scientist directly to the player's future self.

---

## WORLD 5 — THE TIMELESS VOID *(Levels 21–25)*

### Level 21: Beyond Time
- **World:** World 5 – The Timeless Void | **Difficulty:** Medium-Hard
- **Story Context:** Beyond the collapsed horizon of `2126`, you enter a surreal void where broken clocks and shattered islands from all four prior worlds drift in purple-gold twilight.
- **Environment:** Floating cosmic islands dotted with broken clock faces and world fragments.
- **Starting Point:** Entry island overlooking a void chasm in `PAST (1920)`.
- **Objective:** Power floating island cores and align three timeline symbols to open the portal to the Memory Chamber.
- **Interactive Objects:** `void-clock-spring` (`1920`), `island-core-alpha` (`2026`), `past-symbol-totem` (`1920`), `present-symbol-totem` (`2026`), `future-symbol-totem` (`2126`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Ancient clockwork island holds `void-clock-spring` and `past-symbol-totem`.
  - **PRESENT (2026):** `island-core-alpha` bridges the middle island once energized; `present-symbol-totem` sits on the far rim.
  - **FUTURE (2126):** Portal frame awaits `future-symbol-totem` alignment after Past and Present symbols are lit.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, align `past-symbol-totem`, then **Extract Time** from `void-clock-spring` (`-25` → `75/100`).
  2. Switch to `PRESENT (2026)`, **Transfer Time** into `island-core-alpha` (`-25` → `50/100`), cross the materialized floating island, and align `present-symbol-totem`.
  3. Switch to `FUTURE (2126)` and align `future-symbol-totem` to ignite the portal.
  4. Step through to the portal platform and interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` at the ignited portal in `FUTURE (2126)`.
- **Reward:** Memory Chamber entrance opens; **Level 22 unlocked**.

---

### Level 22: Fragments of Memory
- **World:** World 5 – The Timeless Void | **Difficulty:** Hard
- **Story Context:** Inside the Memory Chamber, echoes of the four previous worlds reveal how the Chrono Core was born—and fractured.
- **Environment:** Circular gallery holding four mini-dioramas (Kingdom tree, City turbine, Sunken coral, Future platform) around a central pedestal.
- **Starting Point:** Central memory dais in `PAST (1920)`.
- **Objective:** Reconstruct all four world memories using each world's signature mechanic to assemble the origin memory.
- **Interactive Objects:** `kingdom-sapling-memory`, `city-dynamo-memory`, `sunken-coral-memory`, `future-beacon-memory`, `chrono-energy-well` (`+50`), `memory-core-pedestal`, `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** Source memories (`kingdom-sapling-memory` & `sunken-coral-memory`) hold raw essence.
  - **PRESENT (2026):** Industrial `city-dynamo-memory` accepts restored current; `chrono-energy-well` spawns after two memories synchronize.
  - **FUTURE (2126):** `future-beacon-memory` and `memory-core-pedestal` synthesize all four memories.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from the Kingdom oak echo (`-25` → `75/100`) and **Transfer Time** to `kingdom-sapling-memory` (`-25` → `50/100`).
  2. Switch to `PRESENT (2026)`: collect `chrono-energy-well` (`+50` → `100/100`), **Extract Time** from the City flywheel echo (`-25` → `75/100`), and **Transfer Time** to `city-dynamo-memory` (`-25` → `50/100`).
  3. Switch to `PAST (1920)`: **Extract Time** from the Sunken coral echo (`-25` → `25/100`) and **Transfer Time** to `sunken-coral-memory` (`-25` → `0/100`).
  4. Switch to `FUTURE (2126)`: activate `future-beacon-memory` and `memory-core-pedestal` to unite all four memories.
  5. Witness the vision of your future self fracturing the Chrono Core, then interact with `chrono-anchor`.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `PAST` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` after uniting all memories in `FUTURE (2126)`.
- **Reward:** Future-self identity revealed; **Level 23 unlocked**.

---

### Level 23: The Infinite Loop
- **World:** World 5 – The Timeless Void | **Difficulty:** Very Hard
- **Story Context:** A looping pocket of time traps the corridor leading to the final paradox—each wrong sequence resets the room while leaving faint golden echoes.
- **Environment:** Shifting clockwork corridor with three temporal pedestals and lingering echo hints.
- **Starting Point:** Loop corridor entry in `PRESENT (2026)`.
- **Objective:** Break the repeating loop by manipulating three pedestals in the exact cross-era order (`PAST → PRESENT → FUTURE`).
- **Interactive Objects:** `echo-clue-plaque`, `loop-source-clock`, `pedestal-origin` (`1920`), `pedestal-nexus` (`2026`), `pedestal-horizon` (`2126`), `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** `pedestal-origin` must be aligned first; `loop-source-clock` provides transferable time.
  - **PRESENT (2026):** `pedestal-nexus` locks only if `pedestal-origin` was aligned first; otherwise resets loop while preserving `echo-clue-plaque`.
  - **FUTURE (2126):** `pedestal-horizon` breaks the loop when energized last.
- **Step-by-Step Solution:**
  1. Read `echo-clue-plaque` in `PRESENT (2026)` confirming the chronological lock order (`1920 → 2026 → 2126`).
  2. Switch to `PAST (1920)`, **Extract Time** from `loop-source-clock` (`-25` → `75/100`), and align `pedestal-origin` (#1).
  3. Switch to `PRESENT (2026)` and align `pedestal-nexus` (#2)—the golden lock chimes and holds!
  4. Switch to `FUTURE (2126)`, **Transfer Time** into `pedestal-horizon` (#3, `-25` → `50/100`).
  5. The infinite loop shatters, opening the gateway to the Final Paradox Chamber; interact with `chrono-anchor`.
- **Required Timeline Switches:** `PRESENT` → `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` past the shattered loop in `FUTURE (2126)`.
- **Reward:** Path to the Final Paradox Chamber opens; **Level 24 unlocked**.

---

### Level 24: The Final Paradox
- **World:** World 5 – The Timeless Void | **Difficulty:** Extreme
- **Story Context:** Three overlapping timeline chambers lock the entrance to the Chrono Core's sanctuary—each era both depends on and enables the others.
- **Environment:** Tri-layered cosmic sanctuary where `1920` stonework, `2026` steel relays, and `2126` floating rings occupy the same grand hall.
- **Starting Point:** Outer sanctuary ring in `PAST (1920)`.
- **Objective:** Synchronize all three timeline chambers (`PAST → PRESENT → FUTURE → PAST`) to unlock the final Chrono Core chamber.
- **Interactive Objects:** `past-obelisk-source`, `past-conduit`, `present-relay-lock`, `future-star-bridge`, `chrono-energy-well` (`+50`), `sanctuary-seal`, `chrono-anchor`.
- **Timeline States:**
  - **PAST (1920):** `past-conduit` powers `present-relay-lock`; `sanctuary-seal` sits behind a gap bridged only in `FUTURE`.
  - **PRESENT (2026):** `present-relay-lock` extends the `future-star-bridge` emitter; `chrono-energy-well` sits beside the relay.
  - **FUTURE (2126):** `future-star-bridge` crosses to the inner sanctum seal, where switching back to `PAST` or `FUTURE` activates the final synchronization.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from `past-obelisk-source` (`-25` → `75/100`) and **Transfer Time** into `past-conduit` (`-25` → `50/100`).
  2. Switch to `PRESENT (2026)`: activate `present-relay-lock` (now powered) and collect `chrono-energy-well` (`+50` → `100/100`).
  3. **Extract Time** from the auxiliary `present-relay-lock` capacitor (`-25` → `75/100`), then switch to `FUTURE (2126)` and **Transfer Time** into `future-star-bridge` (`-25` → `50/100`), forming the walkway to the inner pedestal.
  4. Cross the bridge to the inner pedestal and switch briefly to `PAST (1920)` to unlock `sanctuary-seal` from the inner side, then back to `FUTURE (2126)` to synchronize all three rings.
  5. Interact with `chrono-anchor` as the final chamber opens to reveal your future self.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `FUTURE` → `PAST` → `FUTURE`.
- **Completion Trigger:** Explicit interaction with `chrono-anchor` at the opened sanctuary gate in `FUTURE (2126)`.
- **Reward:** Confrontation with your future self begins; **Level 25 unlocked**.

---

### Level 25: The Last Second *(Final Challenge & Three Endings)*
- **World:** World 5 – The Timeless Void | **Difficulty:** Final Challenge
- **Story Context:** At the center of the Timeless Void, your future self explains the truth: the Chrono Core was shattered across five worlds to prevent a runaway collapse caused by overusing temporal power. Together, all five Chrono Fragments reunite—and the final decision belongs to you.
- **Environment:** Colossal cosmic astrolabe chamber floating above fragments of all five worlds, lit in surreal purple-gold light.
- **Starting Point:** Astrolabe entry bridge in `PAST (1920)`.
- **Objective:** Align all five Chrono Fragments across the three timelines, confront your future self, and choose one of three endings.
- **Interactive Objects:** `fragment-pedestal-kingdom` (`1920`), `fragment-pedestal-city` (`2026`), `fragment-pedestal-sunken` (`1920`), `fragment-pedestal-collapse` (`2126`), `void-resonance-well` (`+50`), `master-chrono-core`, and the three ending pedestals (`ending-restore`, `ending-rewrite`, `ending-destroy`).
- **Timeline States:**
  - **PAST (1920):** Ancient Kingdom & Sunken Era fragment sockets align here.
  - **PRESENT (2026):** Fallen City fragment socket aligns here, opening `void-resonance-well`.
  - **FUTURE (2126):** Future Collapse fragment socket and `master-chrono-core` converge, unlocking the three ending choices.
- **Step-by-Step Solution:**
  1. In `PAST (1920)`, **Extract Time** from the Kingdom echo (`-25` → `75/100`) and **Transfer Time** into `fragment-pedestal-kingdom` (`-25` → `50/100`) while aligning `fragment-pedestal-sunken`.
  2. Switch to `PRESENT (2026)`, collect `void-resonance-well` (`+50` → `100/100`), **Extract Time** from the City resonator (`-25` → `75/100`), and **Transfer Time** into `fragment-pedestal-city` (`-25` → `50/100`).
  3. Switch to `FUTURE (2126)` and align `fragment-pedestal-collapse`—all **five Chrono Fragments** fuse into the `master-chrono-core`.
  4. Approach your future self at the central astrolabe and choose one of the three endings:
     - **Ending A — RESTORE TIME:** Interact with `ending-restore` to return all stolen time to its natural eras, sealing the Chrono Core and restoring all five worlds to harmony.
     - **Ending B — REWRITE TIME:** Interact with `ending-rewrite` to harness the unified Chrono Core and forge a new history where the tragedies of all five worlds unfold differently.
     - **Ending C — DESTROY THE CORE:** Interact with `ending-destroy` to shatter the Chrono Core permanently, severing temporal manipulation forever.
- **Required Timeline Switches:** `PAST` → `PRESENT` → `FUTURE`.
- **Completion Trigger:** Explicit selection and activation of `ending-restore`, `ending-rewrite`, or `ending-destroy` in `FUTURE (2126)`.
- **Reward:** Selected ending cinematic, credits roll, full campaign completion screen, and **Chrono Fragment #5** mastery record.
