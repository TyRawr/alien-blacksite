# BLACKSITE - Technical Architecture

Version: 0.1
Status: Shared clock and sprint implemented. Human checks are tracked in [project status](PROJECT_STATUS.md).

## Proposed Technology Stack

| Technology | Responsibility |
|------------|----------------|
| TypeScript | Game simulation and application logic |
| Babylon.js | 3D rendering |
| Vite | Initial development server and build tooling |
| Vitest | Automated unit testing |
| Playwright | Browser integration testing |
| React | Future menus and application interfaces |
| Next.js | Future application shell and backend |
| Supabase | Future authentication and persistence |
| Stripe | Future subscription billing |

The prototype does not require React, Next.js, Supabase,
or Stripe unless explicitly approved.

## Planned constrained 3D migration

[ADR-002](decisions/ADR-002-CONSTRAINED-3D.md) sets the target. The
implementation sections below describe the current prototype.
Retain Babylon.js for rendering. Prefer its lighting, materials, shadows
and effects. Phase 1A.5 needs no custom shaders or physics dependency.

- **Physics authority.** The [Rapier adapter](systems/PHYSICS.md) creates
  one world per encounter. Each 60 Hz tick steps it once and resolves
  player and Crawler movement with a kinematic character controller.
  The simulation owns actor positions and player vertical speed. Babylon.js
  interpolates the results. Combat queries share the same world.
  The independent probe under `physics/` shares initialization and
  room geometry with the game.
- **Traversal and navigation.** Replace XZ-only clearance with colliders
  for floors, walls, doors and authored surfaces. Check gate locks, loot,
  spawns and extraction for accidental interactions across heights.
  [Jumping and vaulting](systems/TRAVERSAL.md) need grounding and landing
  clearance. Keep ground navigation initially and test for unreachable
  players. Evaluate established navigation libraries if needed.
- **Combat.** [Horizontal aim](systems/AIMING.md) uses the last grounded
  foot height as its pointer plane. Rapier checks muzzle clearance, shot travel and melee visibility.
- **Layout.** Replace fixed translations with deterministic per-floor
  grids in Phase 2. Validate sockets and bounded authored vertical
  geometry against [floor generation](systems/FLOOR_GENERATION.md).
- **Possible future co-op.** Preserve stable IDs, serializable state,
  explicit commands and renderer independence. Networking remains deferred.

## Architectural Boundaries

### Game Core

`src/game-core/room.ts` defines local templates and translated room
instances independently of Babylon.js. `src/game-core/facility.ts`
validates and places Entry, Combat and Final in a fixed sequence.
`src/expedition.ts` generates, validates and populates the initial floor
from a random or supplied seed before scene creation. The fixed sequence
is available for regression checks and startup failure recovery.
One scene and one encounter share the instances. A lift prepares the
next pair before switching the active floor and disposing the former pair.
The engine, render loop and input listeners persist across floors. Each floor and
navigation grid uses its instance origin. Both collision and rendering derive
wall segments and closed gates from `perimeter(room)`. See
[room template format](systems/PROCEDURAL_GENERATION.md).

Responsible for:

- Simulation
- Entity state
- Combat
- Movement
- Collision
- Enemy AI
- Energy and sprint state
- Future procedural generation
- Future inventory and progression

Game Core should avoid dependencies on rendering frameworks.

### Renderer

`src/renderer/scene.ts` creates the initial Babylon.js scene.
`src/main.ts` owns the engine, render loop and resize handling.

`src/renderer/camera.ts` creates a fixed orthographic ArcRotateCamera.
X and Z span the gameplay plane, and positive Y points up. The camera
looks down 45° from the +X, −Z diagonal with no input controls attached.
The target defaults to the origin and distance to 10 world units. Move
the focus with `camera.target.copyFrom(point)` to preserve the angles.
Distance sets the camera position. The projection fits a centered
square on XZ. The scene sets its side and the camera distance to the
largest room dimension plus four units, keeping the scale fixed during traversal. This frames the raised walls
and keeps the nearest corner beyond the near clipping plane. The renderer
expands the spare axis to match the viewport without stretching the scene.

Responsible for:

- 3D scene
- Camera
- Meshes
- Lighting
- Animation
- Particle effects
- Visual synchronization

The renderer consumes simulation state.

### Game Content

Data definitions for:

- Weapons
- Enemies
- Rooms
- Items
- Attachments
- Abilities
- Achievements

### Application Interface

The combat HUD uses plain HTML and CSS. `src/hud.ts` caches the
elements in `index.html` and updates changed values from player,
energy, weapon and ammunition state. It does not enumerate enemies
or projectiles. `src/hud.css` keeps the status panels transparent to
pointer events. The separate native modal owns restart interaction.

Future responsibility for:

- Menus
- Inventory UI
- Account management
- Subscription management

### Persistence

Future responsibility for:

- Authentication
- Character saves
- Inventory persistence
- Subscription entitlements
- Achievement persistence

### Player movement

`src/input.ts` converts physical WASD keys to screen axes and clears held
keys on window blur. `src/game-core/player.ts` copies the room spawn,
normalizes input and maps screen right to (+X,+Z) and up to (−X,+Z).
The mapping assumes the fixed camera yaw.

`src/main.ts` passes elapsed seconds to a 60 Hz accumulator. The renderer
interpolates between the previous and current positions each frame.
`src/renderer/player.ts` moves a capsule and exponentially smooths the
camera target toward its feet without changing camera angles. The room
can leave the viewport as the camera follows the player.

### Mouse aiming

`src/input.ts` retains client coordinates while the pointer is on the canvas.
After camera follow each frame, `src/renderer/aim.ts` projects those coordinates
through the current camera onto the last grounded plane. The game core normalizes the XZ
direction from the interpolated player position so the arrow lines up
with the displayed capsule. The player stores direction and last grounded height.
The renderer rotates the attached indicator without changing movement.

### Projectile firing

The input adapter retains short primary clicks until a simulation tick.
`src/main.ts` samples aim after movement on firing ticks, then refreshes
the indicator after camera follow. The existing 60 Hz loop runs the
projectile step after movement. `src/game-core/projectiles.ts` owns the
cooldown, ammunition, reload timer and active entities. `src/renderer/projectiles.ts` interpolates
positions, shares one material and disposes meshes when entities expire.

### Static collision

`src/game-core/collision.ts` combines perimeter blocks and obstacles once
per room. Rapier builds cuboids from these blocks. Walkable surfaces
use separate room data for static cuboids and convex ramps. Movement and shots
query the same geometry. Player and Crawler movement require Rapier resolution.
Combat cover queries use the same world in play and in collision tests.
Planar geometry still supports navigation, template validation, spawn
and gate clearance and pickup visibility. It returns occupancy and
obstruction decisions only. The renderer uses the player radius and draws each projectile
streak behind its simulated tip.

### Enemies

`src/game-core/enemies.ts` owns the active Crawlers and their health.
Each spawn receives a unique numeric ID within the encounter.
Projectile checks compare the first room hit with Rapier ray entry
into each live enemy cylinder. Death removes the entity before invoking
the optional death callback. `src/renderer/enemies.ts` tracks changes
in health for hit flashes and disposes meshes for removed entities.

### Enemy pursuit

The fixed step updates pursuit after player movement and before projectile
checks. `src/game-core/navigation.ts` builds one static grid for the room
and Crawler radius. `src/game-core/pursuit.ts` checks direct clearance
and follows cached waypoints when blocked. Breadth-first search gives
shortest paths on the equal-cost four-neighbor grid. Only simulation
time advances the search cooldown. The renderer interpolates positions.

### Enemy attacks and player health

`src/game-core/attacks.ts` advances each Crawler's attack timer after
projectile resolution. This ordering lets a lethal hit interrupt a
windup on the same tick. A successful melee attack emits an enemy ID and
damage amount. The fixed step applies the event to player health.
Ranged attacks launch into the encounter's separate enemy shot set.
`src/game-core/enemy-shots.ts` advances existing shots before attack
timers, so a new shot starts traveling on the following tick. Rapier
compares cover and moving player capsule intersections. The renderer
shares the tracer view implementation and distinguishes hostile shots
by color. The enemy renderer reads windup state and remaining time.
`src/main.ts` updates the combat HUD in `index.html`.

### Encounter lifecycle

`src/game-core/encounter.ts` runs the existing movement, pursuit,
player shots, enemy shots and attacks in that order. The fixed step stops at
zero HP, including during catch-up frames. The encounter transitions
from Playing to Defeated before emitting its single death callback.
A fresh E press requests extraction immediately. The simulation checks
Playing, positive health, every loaded scripted encounter Cleared and
distance to the current room's pad. Only the first valid request enters
Victorious. Neither terminal state can resume on focus changes. One
native results dialog renders either outcome above the frozen scene.

The revised report counts active ticks and the subset spent moving
at sprint speed after collision. It records actual HP loss before loot, enemy removals
and room-clear callbacks. The projectile system counts spent rounds and
enemy impacts. Loot counts successful removals. The results snapshot
reads those counters without polling rendered entities. Reset replaces
all counters and derives availability from fresh wave state.

`reset()` rebuilds mutable state with the same factories used at startup.
The room collision data and navigation grid are static and reused.
The browser clears controls and resets the camera without rebinding
listeners or recreating the engine. Existing view synchronization
disposes obsolete meshes and replaces per-enemy visual state.

### Facility traversal

The player's center determines room membership after each movement
tick. Exactly on a threshold, the previous room retains ownership.
The encounter maps visited instance IDs to surviving enemy sets. Each
scripted room has separate wave progress in `waves.ts`. An empty group
can mean a delay or a deferred spawn. Only the final kill with no
pending spawns marks the room Cleared and emits the callback once. One global enemy registry supports
rendering and projectile hits across doors. Only the current group
runs pursuit and melee. Navigation treats doorways as closed for
Crawlers, while player and projectile collision use the combined open
layout plus temporary gates. Rendering reads the same gate blocks.
Crossing does not recreate player state or reset the camera.
Restart resets visits and waves and reopens the existing physics gates.

## Simulation Requirements

### Shared fixed step

[ADR-001](decisions/ADR-001-shared-simulation-clock.md) retains the
single 60 Hz accumulator in `src/game-core/player.ts`. The constants in
`src/game-core/time.ts` supply one elapsed interval of
1/60 second per tick to all active gameplay systems. Per-entity state
and cooldowns remain local. All measure elapsed time with that interval.
Keep one accumulator, preserve fractional remainder between frames and
use the remainder for render interpolation. Do not use browser timers
for gameplay or expose runtime controls to change individual clocks.

Movement, collision, AI, attacks, weapon cooldowns, reloads, projectile
travel and expiry, wave delays, environmental timers, Energy, feedback
and expedition statistics share this step. Preserve existing update
order, including lethal hits interrupting attacks and loot after damage.
Input sampling, camera follow and purely visual feedback can run per frame.

Accept at most 100 ms per frame (six ticks). Blur or a hidden document
pauses play. Clear controls and discard the first resumed delta. Paused,
Defeated and Victorious consume no gameplay ticks. Restart clears the
fractional remainder, timers and statistics. Focus cannot revive a run.

### Sprint

The simulation owns a sprint controller from `src/game-core/energy.ts`.
It checks [Energy](systems/ENERGY.md) before player movement. Apply a configurable multiplier to normalized player speed,
retain swept collision and use the resulting movement to account for
Energy and sprint duration. Movement never changes the tick interval.
Room visits share the same player and Energy state. HUD, results and
rendering read simulation state without mutating it.

## Networking

Real-time gameplay executes locally.

No dedicated simulation server or WebSocket server
is required for the initial game.

## Dependency Policy

Use the minimum dependencies required by the current milestone.

Do not establish speculative infrastructure for future systems.

## Architecture Decisions

Record significant architectural decisions under:

docs/decisions/

### Expedition pickups

Each encounter reset creates a fresh loot set. The enemy death
callback rolls once through an injectable random source and checks
the death position against the owning room's navigation and solids.
The fixed tick collects after attacks and energy updates so a lethal
hit prevents collection. The HUD reads the latest gain and the Babylon
view reconciles icon nodes by pickup identity. Rendering never rolls
for loot.
