# Game Design Document (GDD) — TIME THIEF

**Title:** TIME THIEF  
**Tagline:** *"Steal time. Change history. Rewrite the future."*  
**Genre:** Stylized Low-Poly 3D Third-Person Time-Travel Puzzle Adventure  
**Visual Direction:** DARK CHRONO  
**Status:** Master Design Specification *(Gameplay implementations are **PLANNED**.)*

---

## 1. Game World & Premise

In **TIME THIEF**, every world exists across three interconnected timelines—**PAST (1920)**, **PRESENT (2026)**, and **FUTURE (2126)**. Armed with a mysterious relic called the **Chrono Core**, the player explores five fractured realms where someone has been stealing and destabilizing time itself.

Rather than treating each timeline as an unrelated level, each world preserves recognizable 3D geography and landmarks across `1920`, `2026`, and `2126`, while objects, vegetation, structures, technology, lighting, and pathways transform dynamically according to the era and the player's temporal interventions.

---

## 2. Core Gameplay Loop & Mechanics

```text
Explore → Investigate → Manipulate → Switch Timeline → Solve → Review Consequences
```

### Chrono Core Rules (MVP Defaults)
- **Maximum Chrono Energy:** `100`
- **Extract Time (`E` or HUD button):** `25` Energy — draws stored temporal energy from an eligible object.
- **Transfer Time (`F` or HUD button):** `25` Energy — infuses the held time charge into a compatible target object.
- **Switch Timeline (`1` / `2` / `3` or HUD buttons):** `0` Energy — shifts between `PAST (1920)`, `PRESENT (2026)`, and `FUTURE (2126)`.
- **Maximum Held Time Charges:** `1` (transfer before extracting again).
- **Inspect Object & Interact with Chrono Anchor:** Explicit interaction required at the Chrono Anchor in the target timeline to complete each mission.
- **Future Mechanics *(FUTURE)*:** `Freeze Time`, `Accelerate Time`, and `Reverse / Restore Time` (deferred beyond MVP).

---

## 3. Storyline & Five Worlds (25 Levels)

### Narrative Arc
1. **World 1 — The Lost Kingdom *(Initially Unlocked — Levels 1–5)*:** An abandoned fantasy kingdom vanished from history after someone stole years from its timeline. The player restores the royal clock tower and recovers the **1st Chrono Fragment**, learning the disappearance was deliberate.
2. **World 2 — The Fallen City *(Levels 6–10)*:** A modern metropolis collapsed after a reckless time experiment. Restoring its power grid, laboratories, and containment reactor yields the **2nd Chrono Fragment** and reveals the scientist's link to an ancient aquatic civilization.
3. **World 3 — The Sunken Era *(Levels 11–15)*:** An ancient underwater civilization froze time to preserve itself, trapping its people beneath the sea. Releasing the frozen time chamber reveals the **3rd Chrono Fragment** and the blueprint behind the modern experiment.
4. **World 4 — The Future Collapse *(Levels 16–20)*:** The year `2126` fractures as overlapping timelines destabilize megastructures and gravity. Disabling the autonomous time-collapse machine unlocks the **4th Chrono Fragment** and ties the mysterious scientist directly to the player's future self.
5. **World 5 — The Timeless Void *(Levels 21–25)*:** Outside normal causality, past, present, and future collide on floating cosmic islands. Uniting all five fragments brings the player face-to-face with their **future self**, who fractured the Chrono Core to avert a total timeline collapse—forcing one final choice.

### World Visual Themes & Accents

| World | Name | Theme & Environment | World Accents (with DARK CHRONO Base) |
|---|---|---|---|
| **1** | **The Lost Kingdom** | Overgrown forests, forgotten temples, stone castles, old bridges, magical flora, ancient mechanisms | Warm Gold & Forest Green (warm golden lighting) |
| **2** | **The Fallen City** | Ruined skyscrapers, broken highways, overgrown streets, damaged grids, abandoned labs | Steel Blue & Dark Cyan (dark blue lighting) |
| **3** | **The Sunken Era** | Submerged temples, shipwrecks, coral forests, glowing aquatic plants, underwater ruins | Ocean Blue & Turquoise (blue-green lighting) |
| **4** | **The Future Collapse** | Futuristic megastructures, floating platforms, broken machines, robotic cores, unstable tech | Electric Purple & Cyan (purple-cyan lighting) |
| **5** | **The Timeless Void** | Floating islands, broken clocks, distorted gravity, cosmic storms, portals, world fragments | Cosmic Purple & Antique Gold (surreal purple-gold lighting) |

---

## 4. Level Progression, Difficulty & Tutorial

- **25 Levels Total:** 5 levels per world, escalating cleanly from single-object manipulation to multi-timeline paradoxes.
  - *Level 1 (Tutorial):* Guided 9-step **Chrono Guide** experience (*The Broken Bridge* — see [`docs/TUTORIAL_FLOW.md`](TUTORIAL_FLOW.md)).
  - *World 1 (Levels 2–5):* Easy → Very Hard (locks, multi-plant restoration, 3-mechanism temple, royal clock finale).
  - *World 2 (Levels 6–10):* Easy → Very Hard (street restoration, 3-generator power grid, collapsed tower, signal relay, reactor shutdown).
  - *World 3 (Levels 11–15):* Easy-Medium → Very Hard (water control, drowned library, coral maze, frozen time-locks, central time chamber).
  - *World 4 (Levels 16–20):* Medium → Extreme (overlapping platforms, gravity stabilizers, 3-era machine defense, paradox chambers, collapse prevention).
  - *World 5 (Levels 21–25):* Medium-Hard → Final Challenge (void portals, 4-world memory reconstruction, infinite loop escape, ultimate paradox, 3-ending confrontation).
- **World & Level Unlocking:** Only World 1 (Level 1) is unlocked at the start. Completing a level unlocks the next level in that world; completing all 5 levels of a world unlocks the next world.
- **Full Level Walkthroughs & Solutions:** See [`docs/LEVEL_DESIGN.md`](LEVEL_DESIGN.md) for all 25 level specs, era states, and step-by-step solutions.

---

## 5. Rewards, Stars & Impact Report

Each completed level tracks and displays:
- **Level Completion Status & Objectives Completed**
- **Stars Earned (1–3 Stars):** Based on completion, Chrono Energy efficiency, and clean execution
- **Chrono Energy Remaining & Time Actions Performed**
- **Completion Time & Optional Hidden Collectibles**
- **Timeline Impact Report:** Summarizes how earlier-era interventions reshaped `1920 → 2026 → 2126`.
- **World Completion Reward:** Recovering the world's **Chrono Fragment** and unlocking the next world portal.

---

## 6. Three Endings *(Level 25 — The Last Second)*

Once all five fragments are united before the player's future self:
1. **Ending A — RESTORE TIME:** Repair the original timeline and return all five worlds to their stable historical states.
2. **Ending B — REWRITE TIME:** Reshape history into a new timeline where the events of the five worlds unfold differently.
3. **Ending C — DESTROY THE CORE:** Shatter the Chrono Core permanently, ending all time manipulation forever.

---

## 7. Character Profiles

| Character | Title | Motif | Scope |
|---|---|---|---|
| **Arin Vale** | *The Chrono Scout* | Dark navy cloak, Antique Gold clasps, Chrono Cyan core emblem | **Playable Protagonist (MVP)** |
| **Mira Sol** | *The Time Scholar* | Archivist of lost eras with Chrono Cyan astrolabe satchel | Showcase / *FUTURE* |
| **Kael Voss** | *The Mechanic* | Clockwork engineer with brass gauntlets | Showcase / *FUTURE* |
| **Nyra Quinn** | *The Rift Walker* | Wanderer attuned to Mystic Purple anomalies | Showcase / *FUTURE* |

---

## 8. Visual & Audio Direction

- **Core DARK CHRONO Palette:** Main `#10131C`, Secondary `#171E32`, Antique Gold `#D6A84F`, Chrono Cyan `#42D9D0`, Moon Silver `#C5CEDB`, Mystic Purple `#8B70C9`.
- **Timeline Accents:** `PAST` `#C9954B`, `PRESENT` `#42BFC2`, `FUTURE` `#9169DC`.
- **Low-Poly 3D Craft:** Stylized flat-shaded meshes and swappable `GLTF/GLB` models—readable silhouettes, restrained atmospheric glow (no excessive neon glare), and clear era lighting shifts.
- **Audio Direction:** Distinct ambient soundscapes per world and timeline + tactile Chrono Core chimes for extraction, transfer, timeline shift, tutorial cues, and completion, with independent Music/SFX volume sliders and mute options in Settings.
