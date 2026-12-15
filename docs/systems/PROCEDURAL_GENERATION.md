# Procedural Generation

Status: Fixed three-room facility implemented. Procedural generation deferred.

## Responsibilities

- Deterministic random number generation
- Room graph construction
- Room template selection
- Spatial placement
- Door connectivity
- Encounter placement
- Loot placement
- Facility validation

## Constraints

- Every required objective must be reachable.
- Room geometry must not overlap improperly.
- Spawn locations must be navigable.
- Generation must be reproducible by seed and version.
- Mandatory locks must have accessible keys.

## MVP Strategy

Begin with three manually connected room templates.

After Phase 1B approval, follow [floor generation](FLOOR_GENERATION.md).
Use discrete floors with explicit transitions, per-floor XZ occupancy
grids, standardized rectangular footprints and compatible door sockets.
Validate connectivity and traversal through bounded, authored vertical
geometry. Current dimensions and socket widths below describe the fixed
facility. Proposed grid increments and door widths remain provisional.

## Room template format

`src/game-core/templates.ts` lists three hand-authored templates.
The connected facility is the default. To preview a room with
`npm run dev`, append the query to the printed URL and load the page.

| Template ID | Floor width × depth | Obstacles | Enemies per wave | Preview |
| --- | --- | --- | --- | --- |
| entry | 16 × 14 | 2 | 0 | `?room=entry` |
| combat | 20 × 20 | 4 | 3, 5 | `?room=combat` |
| final | 24 × 22 | 5 | 4, 6, 8 | `?room=final` |

The selector is development-only. Unknown IDs fall back to the connected facility.

### Coordinates and fields

`RoomTemplate` in `src/game-core/room.ts` uses local XZ coordinates.
The rectangular floor sits at Y = 0 and is centered at (0, 0). Width
runs along X, depth along Z. North is +Z, east is +X, south is −Z
and west is −X. Directions refer to world axes, not screen edges.

- `id` is the stable template identifier.
- `width`, `depth`, `wallThickness` and `wallHeight` define the floor
  and inward perimeter.
- `obstacles` are centered blocks with x, z, width, depth and height.
- `playerSpawn` is the default start. `enemySpawns` and optional
  `lootSpawns` are point arrays. Loot points are data only.
- Each socket specifies its outer boundary midpoint (x, z), outward
  `facing`, opening `width` and interior player `entry` point.

### Placement and collision

Call `validateTemplate(template)` before using a new layout.
`instantiateRoom(template, origin)` copies nested coordinates into
world space. Two instances can reuse the same ID without sharing
mutable positions or gate state. Restart uses the selected instance.

`alignedOrigin(worldSocket, localSocket)` returns the translation
that aligns an opposing socket of equal width. Rotation is deferred.
All sockets start closed. In standalone rooms cyan blocks fill the
openings so the perimeter stays solid. For a connected layout, set
both instance sockets' `open` fields before constructing scene and
collision data. The perimeter then omits both gate blocks.

The game and [Rapier check](PHYSICS.md#static-room-colliders) read
these same room instances. Both share `lockdownBlocks(room)` with the
wave system, so only sockets that are normally open can lock temporarily.

### Fixed facility

`createFacility()` connects the east socket of each preceding room to
the west socket of the next. The instances are 01 · entry at (0, 0),
02 · combat at (18, −2) and 03 · final at (40, −4). Openings are
three units wide and centered at (8, 0) and (28, −4). The rooms
share edges without overlapping floors. All geometry remains loaded.
Perimeter walls, closed gates and lockdown barriers share a height of
1.2 units across all three templates. Cover remains 1.5 units high.
The HUD reports the current instance. Active encounters temporarily block backtracking.
The optional encounter definition uses the room's translated `enemySpawns`
as ordered candidate slots. Combat has six slots and Final has nine,
leaving a spare even for the largest wave.
The template previews remain isolated with closed gates.

In both previews and the connected layout, the renderer creates one
hemispheric fill and one directional light per scene. Tune their colors
and intensities in `lightFacility` in `src/renderer/scene.ts`. Room changes
and restarts reuse the same lights. Templates contain no lighting state.

The renderer adds fixed wall strips and one floor-only point light per
room in `src/renderer/atmosphere.ts`. Entry uses cold service lights,
Combat has gaps in its warm work lights and Final has short orange-red
emergency strips. The current templates have solid north and south walls.
Recheck fixture placement if sockets are added there. Fixtures use the
room origin and dimensions and have no collision or interaction state.

### Validation

Dimensions must be finite and positive. Walls must leave interior
space. Blocks must fit and cannot overlap. Door spans must lie on
the specified boundary, avoid corners and other doors, and fit the
larger collider diameter (currently 0.9 units). Door approaches are
checked with gates open. Closed-room checks use player-radius clearance
and the existing 0.5-unit navigation grid for starts, entries and loot.
Player and enemy spawn circles must not overlap. Registry tests also
check unique IDs and Crawler routes in translated rooms. Very narrow
passages can be missed at this grid resolution.

### Extraction

Final defines an optional extraction point at local (9, 0) with a
1.5-unit radius. Instantiation translates it to (49, −4) in the full
facility. Validation checks reachability, positive radius and clearance.
The ring and chevrons are floor markings with no collision. In the
isolated Final preview only its own scripted encounter is required.
