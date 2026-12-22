# BLACKSITE boss production guide

Use this sequence for each new floor boss. [Turtle-tops](TURTLE_TOPS.md)
is the first worked example. Its [Phase 3C tickets](ROADMAP.md#phase-3c--turtle-tops-boss-production)
show how to split the work into reviews.

## Starting another boss

1. Write a short brief with the intended floor, combat role, silhouette,
   signature material, palette, proposed scale and the player's escape options.
   Include a hero pose and an overhead view beside the player.
2. Use the ticket ranges below as examples. Allocate new unique IDs in
   backlog, link the new reference and update dependencies. Keep the
   Turtle-tops tickets and their review history intact.
3. Give each distinct attack its own study. Replace creature-specific anatomy,
   clips and effects with those of the new boss. Reuse the checks for scale,
   motion, readability, timing and performance.
4. Carry approved dimensions, captures and timing decisions into dependent
   tickets. Record revisions alongside the original review.

## Production sequence

| Stage | Turtle-tops example | Evidence for review |
|---|---|---|
| Concept and fit | ART-007, BOSS-001–002 | Aligned views, player comparison, Blender proxy and in-room camera captures |
| Sculpt and finish | BOSS-003–006 | Editable sculpt, optimized mesh, UVs, bakes and material previews |
| Rig and motion | BOSS-007–013 | Deformation poses, gait loops, each attack and reactions |
| Export | BOSS-014 | Tested GLB, source location, export settings and clip list |
| Combat | BOSS-015–018 | Proxy movement, collision, damage timing, animation playback and cues |
| Encounter | BOSS-019–020 | Playable arena, repeatable tests, performance measurements and handoff |

After the blockout, test movement and collision with the proxy while art
continues. After retopology, materials and rigging can progress independently.
Bring them together for export. Validate the full encounter before deciding
which techniques to reuse on subsequent floors.

## Consistency checks

- **Scale** — Record height, length, width, ground pivot and maximum reach
  through motion in world units. Compare against the 1.8-unit player, door
  width, 2.4-unit walls and the [room envelope](systems/FLOOR_GENERATION.md).
  For dedicated boss arenas, choose 8–10 units of vertical clearance from
  the tallest attack pose. Regular rooms keep their 4-unit limit. Size the
  larger floor area for turns, full attack reach and player escape routes.
- **Arena presentation** — Preview a gradual zoom-out on entry and restore
  the previous zoom on exit or restart. Check cursor aim during the transition.
  Give each arena its own lighting and environmental effects while keeping
  attack warnings and the player silhouette readable.
- **Readability** — Capture front, rear and gameplay views at normal zoom in
  both bright and dim lighting. Compare idle and anticipation side by side.
  Check the warning silhouette without glow, sound or color cues.
- **Transition audio** — Mark the [sound cue](GAME_DESIGN.md#transition-audio)
  for each entrance, phase change, transformation and exit on the animation
  timeline. Check that attack warnings remain clear during each transition.
- **Death audio** — Follow the [enemy character creation requirements](systems/ENEMY_AI.md#enemy-character-creation-requirements).
  Plan a distinct death sound with the character brief. For a layered
  sequence, mark each sound against the collapse, impact and final effects.
  Review the complete cue in combat and confirm it triggers only once.
- **Art handoff** — Keep editable Blender sources, map names, external asset
  provenance and export instructions together. Record units, forward axis,
  bind pose, contact points, material slots and the runtime GLB path.
  Compare the exported model to the source before tuning combat.
- **Timing** — Use the shared 60 Hz simulation for movement and damage.
  Animation follows simulation time. Preview frame numbers may differ from
  ticks. Record clip frame rate and convert cue times to ticks explicitly.
- **Cost** — Record device, resolution, frame time, draw calls, triangle count,
  textures, loading time and memory before and during a fight. Compare a
  repeat run after restart. Choose budgets per encounter.

## Copy into each attack study

| Field | Record |
|---|---|
| Identity | Boss, attack name, exact clip name, duration and frame rate |
| Anticipation | Starting pose, warning cue, aim lock tick and escape route |
| Attack | First and last damaging ticks, shape, origin, height, travel and repeat-hit rule |
| Follow-through | End pose, recovery ticks and earliest next action |
| Interruptions | Behavior on a miss, cover contact, stagger, death and pause |
| Presentation | Sound and effect origins, cue ticks and cleanup |
| Evidence | Gameplay capture with hit volumes, boundary tests and human feedback |

Keep the [combat](systems/COMBAT.md), [physics](systems/PHYSICS.md) and
[aiming](systems/AIMING.md) specifications in scope for gameplay changes.
Record upstream changes separately when a new boss needs a different rule.
