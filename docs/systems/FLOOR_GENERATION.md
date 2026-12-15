# Grid-Based Procedural Floor Generation

## Status

Seed replay, room rotation, graphs, placement, validation and population run headlessly.
Development and production start a generated two-floor expedition.
Each load of the root URL draws a fresh seed. Use `?fixed=1` to override
seed selection and load the original three-room facility.

## Development playtest

Open `/?seed=3` for two floors, `/?seed=11&floors=1` for the earlier
single-floor replay or `/?seed=random` to
draw a fresh unsigned 32-bit seed on refresh. The HUD shows the resolved
seed, generator version G and content version C. Numeric URLs accept
decimal integers from 0 through 4294967295. A room preview takes priority
in development only. Replay with matching G and C versions and floor count.

`src/expedition.ts` builds, validates and populates floor zero before
creating the scene. Invalid input or a generation error shows a warning
and loads the fixed facility. Generation errors include console diagnostics.
Restart reuses the selected layout and resets gameplay, including optional
locks. Live combat and drop rolls remain independent of the layout seed.

## Seed replay

`src/game-core/generation.ts` accepts an unsigned 32-bit expedition seed
and zero-based floor index (both 0 through 4294967295). Pass
`...generationVersions` for new runs. Use the original recorded versions
for replay. Unsupported versions fail explicitly.

```ts
const floor = createFloorRandom({
  expeditionSeed: 42, floorIndex: 2, generatorVersion: 1, contentVersion: 1,
});
floor.metadata.floorSeed; // 294605229
floor.random(); // 2875561471 / 4294967296
floor.random(); // 4112711375 / 4294967296
const replay = createFloorRandom(floor.metadata);
replay.random(); // 2875561471 / 4294967296
```

The factory recomputes the floor seed from the expedition seed and index.
Metadata identifies the start of a stream. Replaying from mid-floor would
also require runtime state. Only use this stream for floor generation.
Combat, live loot drops and rendering must never consume its draws.

Version 1 uses the MurmurHash3 fmix32 finalizer as `mix`. The initial
state is `mix(expeditionSeed XOR mix(floorIndex))`. Each draw adds
`0x9e3779b9` modulo 2³², mixes the state and divides the unsigned result
by 2³² for a value in [0, 1). Each factory call owns its state.

- Increment **generatorVersion** when derivation, random draws, placement
  rules or other generation logic can change a replay.
- Increment **contentVersion** when generation inputs change, including
  template geometry, socket definitions, content weights or registry order.
- Versions identify compatible code and data. They do not salt the seed.
  Update replay fixtures intentionally with the corresponding change.

## Objective

Generate varied, interconnected facilities using
predictable room placement rules.

Avoid arbitrary three-dimensional room packing.

## Core Concept

A facility consists of discrete floors.

Each floor is generated independently using a
two-dimensional occupancy grid.

Individual rooms contain authored three-dimensional
geometry and traversal features.

Rooms may include platforms, stairs, ramps, and
vaultable obstacles without requiring the generator
to reason about arbitrary 3D architecture.

## Coordinate System

X and Z:
- Horizontal world coordinates.

Y:
- Vertical world coordinate.

Floor index:
- Logical identifier for a discrete facility level.

Initial relationship:

floorElevation = floorIndex * floorHeight

The logical floor index remains distinct from a
character's current physical elevation.

A player standing on a crate has not necessarily
changed facility floors.

## Room grid and clearance

The conventions in `src/game-core/room.ts` apply to the three existing
templates. The occupancy grid is separate from navigation's finer grid.

| Property | Value |
| --- | --- |
| XZ cell and center placement increment | 1 world unit |
| Above-floor vertical envelope | 4 units |
| Standard door width | 3 units |
| Positive rotations | 0°, 90°, 180°, 270° from east toward north |

The earlier four-unit increment would miss Combat's center at (18, −2).
Integer centers and even cell counts keep both edges on grid lines.
Entry spans 16 × 14 cells, Combat 20 × 20 and Final 24 × 22.
A quarter turn swaps these extents. Obstacles and traversal surfaces
retain their authored fractional positions. Socket centers lie on the
grid. Connections require matching widths and opposing world facings.
The three-unit openings leave 1.05 units on either side of a centered
0.9-unit player. No door resizing is needed.

Entry's 0.75-unit deck plus a 1.8-unit player and a full jump reaches
about 3.82 units. The four-unit envelope bounds this motion, walls and
cover above the local floor. Separate scenes can reuse Y = 0. Physical
spacing for stacked floors would also need structural clearance.
Quarter turns preserve the longest dimension used for camera framing.

## Floor Definition

A logical floor should eventually contain:

- Stable floor identifier.
- Floor index.
- Seed.
- Room instances.
- Room connections.
- Occupied grid cells.
- Entry location.
- Exit or floor transition location.
- Encounter configuration.
- Optional biome or lighting configuration.

## Room Templates

Each reusable room template should define:

- Stable template identifier.
- Grid footprint width.
- Grid footprint depth.
- Vertical envelope.
- Compatible door sockets.
- Static geometry definitions.
- Walkable surfaces where required.
- Player entry positions.
- Enemy spawn points.
- Loot spawn points.
- Authored traversal features.
- Lighting preset.
- Optional encounter configuration.

Use existing room definitions where practical.

Do not introduce speculative schema fields that have
no immediate consumer.

## Room Instances

A room instance references its reusable template.

It additionally defines:

- Stable runtime identifier.
- Floor assignment.
- Grid position.
- World position.
- Allowed rotation.
- Connected door sockets.
- Encounter state.
- Visited and cleared state.
- Runtime loot state.

Template data should not contain mutable expedition
state.

## Door Connections

Door sockets should define:

- Stable socket identifier.
- Local position.
- Orientation.
- Opening width.
- Compatible connection type.
- Required traversal capability, if any.

Room connections must be explicit and validated.

Unconnected doorways must remain sealed.

Connected doorways must support valid traversal and
correct collision behavior.

Mandatory connections should initially use compatible
ground-level sockets.

## Logical room graphs

Use `createRoomGraph(floor.random, destination)` from
`src/game-core/room-graph.ts` with a fresh GEN-001 stream. The caller
selects `transition` for an intermediate floor or `extraction` for the
last floor. Replay requires the same destination and graph rules.

The default required route has three or four rooms including entry and
destination. Each interior room requires combat. Extraction also requires
combat, matching Final. Transition rooms and entry are safe. Optional
rooms never count toward mandatory clears.

Route length is drawn first, then zero to two one-room branches attach
to distinct interior rooms. A three-room route supports only one branch.
Custom inclusive ranges must allow the requested branches and fit within
32 rooms. Each junction needs three sockets. The generation-only junction adds a north door to Combat. Edges are bidirectional and listed from entry outward, required
path first. Room and edge IDs are scoped to a floor.

### Replay examples

These use floor index 0, both versions at 1 and default rules.
A and B are mandatory encounters. Each optional room returns to its parent.

| Expedition seed | Required route | Optional rooms | Total rooms |
| --- | --- | --- | --- |
| 3 | Entry → A → Transition | None | 3 |
| 1 | Entry → A → Extraction | One off A | 4 |
| 11 | Entry → A → B → Extraction | One each off A and B | 6 |

This gives one or two mandatory fights per intermediate floor and two
or three on the last floor.

## Grid placement

Pass the same floor stream to graph generation and placement in order.

```ts
const floor = createFloorRandom({ ...generationVersions, expeditionSeed: 11, floorIndex: 0 });
const graph = createRoomGraph(floor.random, "extraction");
const layout = placeValidatedFloor(graph, floor);
```

`src/game-core/placement.ts` anchors Entry at (0, 0). The default grid
covers cells from −64 through 63 on both axes. Occupied cell IDs use
row-major order with X increasing first. For each node, shuffle eligible
templates and quarter turns once. Align an unused parent door to a
matching opposite door on the child. Reserve the whole footprint or
reject it. Each connection identifies both room IDs and local socket IDs.
All other sockets remain closed, even between neighbors.

Backtrack in reverse placement order. Stop after 4096 candidate placements
by default. Errors report seed metadata, destination, bounds, attempt
count and failure reason. Replay custom graphs with the same rules and
template catalog. Transition nodes currently use Entry geometry.

## Headless route validation

`placeValidatedFloor` in `src/game-core/validate-floor.ts` checks the
assembled rooms against the graph and occupied cells. It can try up to
three completed layouts using the same graph and continuing floor stream.
Each placement search retains its own attempt limit. A failed check reports
the reason, seed, versions, destination and grid bounds.

The existing navigation check connects all approaches, spawns and pads
to each room's player spawn with doors closed. The player radius also
covers current Crawlers. Surfaces count as obstacles for this conservative
ground route, so mandatory progress cannot depend on a jump or vault.
Every open socket must belong to exactly one aligned graph connection.
Rapier sweeps the player from each approach to its threshold and checks
sealed sockets and encounter lockdowns in a temporary physics world.

Intermediate floors require a reachable lift pad with clearance for its full radius.

## Room population

Call `populateFloor(graph, layout, floor)` immediately after validated
placement using the same stream. Each instance gets its own wave data.
Shuffled slots retain their transformed positions. A spare slot and
spacing keep a player from blocking an entire wave. Recheck ground
routes, spawns, loot and extraction before using the resulting rooms.

| Role | Waves | Lighting |
| --- | --- | --- |
| Entry or transition | None | Cold service |
| Required combat or junction | 3, 5 | Warm work |
| Optional branch | 3 | Warm work |
| Extraction | 4, 6, 8 | Emergency |

Branches reserve one shuffled spawn point for a guaranteed pickup on
first visit. Choose uniformly from the existing nonempty drop types.
Kill drops still use live rolls. Branch gates lock during the local
fight. Only required fights gate extraction. Restart restores rewards.

## Generation Pipeline

1. Initialize a seeded random source.
2. Generate a logical room graph.
3. Establish an entry-to-exit path.
4. Add optional branches.
5. Select compatible room templates.
6. Place room footprints on the occupancy grid.
7. Validate occupied cells and spatial bounds.
8. Connect compatible room sockets.
9. Populate encounters and loot.
10. Select room lighting configurations.
11. Validate connectivity and traversal requirements.
12. Instantiate the facility's geometry and runtime state.

Reproduce layouts from the same seed, generator version and content version.

Do not depend on rendering to validate logical layouts.

## Multiple Floors

Each floor uses the expedition seed and its own zero-based index.
The HUD numbers floors from one. Physical Y is local to the active
floor. Jumping, ramps and vaults never change the logical index.

The intermediate destination uses Entry geometry with a lift pad at
local (−5, 4), radius 1.2. Required clears turn the ring blue. Press E
in range to advance. Only the final floor offers green extraction.
Optional encounters lock their own doors but never gate either objective.

Generate, validate and populate the next floor, then prepare its scene
and encounter before replacing the current pair. On failure, the HUD
offers another attempt with E. On success, dispose the old scene and
Rapier world, reset input and discard the loading frame's elapsed time.
Keep one engine, render loop and set of input listeners.

- Carry health, Energy, regeneration delay, magazine, reserve and all
  cumulative results. Active sprint ends with its normal regeneration delay.
- Cancel unfinished reloads without transferring rounds. Clear fire
  cooldowns, melee, jump, vault, velocity, aim and queued input.
- Enemies, pickups, projectiles, gates and visited rooms stay on the
  departing floor. Arrive at the safe Entry spawn.
- Restart after victory or defeat returns to the same first layout with
  initial resources and zero totals. Live drop rolls remain independent.

## Verticality Within Rooms

Room templates may include:

- Raised platforms.
- Low crates.
- Vaultable barriers.
- Stairs.
- Ramps.
- Elevated walkways.
- Small authored gaps.

The generator should treat the room as a standardized
footprint and bounded vertical envelope.

It should not dynamically invent platforming puzzles
or arbitrary traversal geometry.

## Navigation

Retain existing horizontal grid navigation for
ground-based enemies initially.

Potential later approach:

- Separate navigation regions for walkable surfaces.
- Explicit traversal links between regions.
- Enemy-specific traversal capabilities.

Evaluate established navigation libraries if the
existing approach is no longer sufficient.

Do not implement a custom general-purpose navigation
mesh generator.

## Validation

Generated floors must satisfy:

- No incompatible room footprint overlap.
- Valid door alignment.
- Reachable mandatory rooms.
- Reachable extraction or transition location.
- Valid enemy spawn positions.
- Valid player spawn positions.
- Consistent collision geometry.
- Valid room vertical envelopes.
- No required traversal beyond player capabilities.
- No required jumps across unvalidated gaps.
- No unintended escape from facility boundaries.

Mandatory progression must remain achievable.

Use a large deterministic seed test suite before
commercial release.

## Persistence

Persist the appropriate generation metadata:

- Expedition seed.
- Floor seed where applicable.
- Generator version.
- Content version.
- Current floor.
- Runtime state changes.

The generation seed reconstructs the original layout,
not all subsequent gameplay changes.

Preserve compatibility with the planned Supabase
persistence architecture.

## Out of Scope

- Arbitrarily rotated rooms.
- Freeform three-dimensional spatial packing.
- Overlapping multistory room placement.
- Automatically generated parkour puzzles.
- Complex destructible architecture.
- Continuous open-world generation.
- Procedural terrain.
