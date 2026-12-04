# TIME THIEF — External 3D Asset Manifest

Place properly licensed (CC0 / royalty-free Mixamo / Poly Haven / AmbientCG) binary `.glb` assets at the exact paths below. The 3D runtime automatically probes each binary header before loading via `@react-three/drei`'s `useGLTF` + `useAnimations` (with Draco/Meshopt support). Until supplied, the articulated procedural PBR rigs remain active with zero runtime errors.

## Protagonist Character (Phase C)

- **File path:** `public/assets/models/characters/arin-vale.glb`
- **Public URL:** `/assets/models/characters/arin-vale.glb`
- **Coordinate convention:** `Y-up`, facing `+Z`, meters scale (`~1.75m` tall, feet at `y = 0`)
- **Required skeletal animation clips:**
  - `Idle` (looping)
  - `Walk` (looping, matched to ~`5.2 m/s` stride)
  - `Run` (looping, matched to ~`8.4 m/s` sprint)
  - `Jump` (single-shot / loopable airborne pose)
  - `Channel` (Chrono Core extract/transfer hand-raise pose)
- **Recommended sources:** Mixamo humanoid base character + Mixamo animations combined in Blender and exported as `.glb` (with embedded PBR textures or Draco/Meshopt compression).
