# Combat System

The original Energy sprint was approved and has since been replaced by the jetpack dash.
See [project status](../PROJECT_STATUS.md) for current implementation.

## Responsibilities

- Weapon firing
- Projectile simulation
- Collision detection
- Damage calculation
- Health
- Ammunition
- Reloading
- Death

## Design Constraints

- Combat must be responsive.
- Aiming and movement must be independent.
- Combat logic must be testable without rendering.
- Weapon definitions should be data-driven.
- All gameplay advances on one shared 60 Hz fixed step.

## Phase 1A.6

[Rapier combat queries](PHYSICS.md#live-combat-queries) resolve horizontal
shots and melee reach. [Traversal](TRAVERSAL.md) changes actual player height.

## Current combat behavior

Movement is available independently of combat. The player starts at
the room spawn and moves at 5 world units per second by default.
`createPlayer` accepts a custom speed. Use WASD or the arrow keys to move independently of mouse aim.
The initial direction is screen up. Ranged aim projects the cursor at launch height.
Melee uses the last grounded height. Targets closer than 0.01 world units, non-finite inputs
and missing pointers preserve the last valid direction. Leaving the
canvas or losing focus clears the pointer.

### Player flashlight

The player view attaches one always-on Babylon.js spotlight to the
interpolated capsule. It shares the aim indicator’s yaw and points
slightly down. Tune range, cone angle, falloff exponent and intensity
in `src/renderer/player.ts`. The light reaches floors, walls, cover and Crawler bodies. Reduced
global lighting and a faint red material keep Crawlers dim outside
the beam. Gold windups and white hit flashes remain self-lit.
Enemy models fade exponentially toward white during the last 0.5 seconds of windup or the
full windup for shorter attacks. The overlay peaks at 90% opacity and clears at release or cancellation.
A half-size slash trails the Crawler claw from 0.06 seconds before impact
through 0.1 seconds afterward. See [Crawler timing](ENEMY_AI.md#crawler)
for the moving hit window. Spitters stay planted.

Each generated floor supplies a live 512×512 flashlight shadow map.
Walls, closed gates, lockdown barriers, lab furniture and raised terrain
block the beam. Open doorways let light through. Enemy models also cast shadows
by default. Disable Enemy flashlight shadows under Interface & effects
for the current session. This leaves environmental shadows and enemy
contact shadows intact. The shadow pass skips geometry outside the beam.
Floors, illuminated solids and enemy bodies receive flashlight shadows.
Ambient lighting remains independent.

The beam freezes with the view on pause, defeat or victory. Restart
restores the starting pose without recreating the light. Lighting has
no effect on Energy, detection, projectile hits or damage.

### Projectile firing

Left click fires once when ready. Holding repeats while the pointer stays
on the canvas. Release ends repetition. Blur, exit and cancellation clear
held and pending input. A short click survives until the next tick.

The assault rifle definition in `src/game-core/projectiles.ts` defaults
to 600 rounds per minute, 30 world units per second, a 0.8-unit forward
offset and a 1.5-second lifetime. Each hit deals 25 damage to one enemy.
The default active cap is 64. Bullets keep their
initial velocity until impact or expiry. Cooldowns, reloads, projectile
movement and lifetime advance by the same interval each tick.
Configured intervals round up to the next 60 Hz tick.

The shotgun fires one shell every 0.8 seconds. Eleven pellets spread across
a 45° horizontal cone from the aimed muzzle. Each enemy can take damage
once per shell. The shell shares a critical roll across its pellets.
Base damage is 87.5 through 3 world units and falls linearly to zero at 9,
measured from the firing position to the enemy center on the floor plane.
Cover blocks individual pellets. A hit between the player and the muzzle
intercepts the shell before it spreads.

The flamethrower sends ten pulses per second through a 30° cone with
6.5 units of reach. Nine rays trace from the nozzle and stop at the first
enemy or solid. A muzzle obstruction intercepts the pulse. Each exposed
enemy takes 8 base damage at most once per pulse, with one critical roll
per pulse. The visual stream builds over 0.3 seconds, trails turns and fades
over 0.4 seconds on release. These effects leave damage timing and aim unchanged.

Each hit ignites the target for 2 seconds. Every 0.5 seconds the burn
deals 5, 6 or 7 damage at one, two or three stacks. Hits increase the
stack count up to three and refresh expiry without delaying the next tick.
Burn damage continues during reload and weapon changes, pauses with the
simulation and credits kills to the player. Only direct hits count toward
shot accuracy.

The grenade launcher fires one cylindrical round per second. Aimed shots
follow a parabola from the sampled muzzle to the cursor surface at firing.
The peak is normally 0.35 units above the standing robot’s head, relative
to its feet at launch. Higher targets raise the peak within the room limit.
Flight takes at least 0.45 seconds with horizontal speed capped at 12 units/s.
The launch pitch and gravity are calculated per shot. The shared 60 Hz
simulation sweeps each segment for obstructions and clips the last segment
to the selected point. It holds four rounds, uses the shared primary reserve and
reloads in 2.4 seconds. Equip it from the preparation stash in either primary
slot. Each round detonates on first contact with scenery, the floor or an
enemy, or on reaching the selected point. Rounds expire after four seconds.

The explosion has a 2.5-unit radius and hits each exposed enemy once.
Base damage falls linearly from 80 at the center to 40 at the inclusive edge.
A direct hit has no additional damage. The same falloff scales horizontal
knockback from 1.5 to 0.75 units. A target exactly centered horizontally has
no outward direction and receives no push. The player is unaffected.
An amber ring and sparks mark all impacts, including misses. Damage numbers
identify hits without replacing the cursor.

The pistol fires at 225 rounds per minute (16 ticks apart). Its initial
point is 1.06 units forward. The visible streak is one third of the rifle
streak in each dimension. It starts at the animated pistol and blends onto
the collision path over 1.5 units of travel. Collision height remains 0.9.

The selected pistol appears in the animated right hand. A fired pistol
shot triggers a short electronic snap. The visible pose does not change gameplay aim.

Gun and melee hits show the health removed above the enemy for 0.7 seconds.
Normal hits appear in white and critical hits in red. A killing blow shows
the enemy’s remaining health before impact. Hits leave the cursor unchanged.

### Ammunition and reloading

A flamethrower starts in the preparation stash and fits either primary
slot. Its 50-unit tank reloads from shared primary reserves in 2.2 seconds.

The shotgun holds 4 shells and reloads in 2.1 seconds. A common shotgun
starts in the preparation stash and fits either primary slot.
A newly equipped rifle has 30 rounds loaded and 120 in reserve. Both primary
slots share reserves. Preplaced ammo replenishes that pool even while the
sidearm or blade is selected. The sidearm starts with 12 rounds loaded and 108 in reserve.

Enemy deaths have a 40% chance to drop one resource when any is missing.
Multiply the base weights (20 ammo, 12 health, 8 Energy) by each resource’s
missing fraction at death. Full resources have zero weight. Ammo uses the
larger missing fraction among equipped primary and pistol reserves, with
ties going to primary. That pickup stays assigned to the chosen reserve
and restores up to 30 rounds. Health and Energy pickups restore up to 25.
If everything is full, skip the resource drop. Gear rolls are independent.

A reload takes 1.2 seconds. See [loadout controls](INVENTORY.md#controls-and-feedback)
for switching and interruption rules. Each
shot costs one round, including an immediate impact. Cooldown and cap
rejections cost nothing. Press R for a partial reload or attempt to fire
on empty to reload automatically. Repeated commands during reload,
a full magazine and an empty reserve cannot start another reload.

During the rifle’s 1.8-second countdown movement, aim and existing projectile
travel continue. No new shots can fire until completion. The simulation
transfers only the missing rounds available in reserve. Held fire can
resume on the completion tick. At 0 / 0 the display reads Out of ammo.
Death cancels pending transfer. Restart restores the initial counts.

### Jetpack dash

Press Shift to dash along movement or facing for 25 [Energy](ENERGY.md).
The dash covers 3 units in 0.2 seconds. Keep aiming independent
and preserve weapon and world timing. Walls still block movement.
The player passes through enemies and evades melee and projectiles. Crossing a doorway preserves
Energy, recovery and the release requirement.

### Static geometry

Player movement and shots use the combined geometry of all three rooms.
Open doorways allow continuous movement and projectile travel. A shot
can hit a surviving enemy in another visited room or strike geometry
in an unvisited room. Shots do not trigger enemy spawns. Closed door
sockets use the same collision blocks as the rendered gates.
The player has a configurable radius of 0.45 world units. Walls and
obstacles block shots intersecting their height. Shots retain the muzzle
elevation at launch, 0.9 units above the player base by default. The simulation
checks the segment from player to spawn and each subsequent step.
The nearest hit removes the projectile immediately, including shots
blocked before spawn. The cooldown still applies. Geometry takes no damage.

### Enemy hits

The spawn segment and subsequent steps compare the nearest enemy
cylinder entry with the first solid contact. Geometry wins ties. A shot
is consumed on contact and cannot damage another enemy. Four default
hits remove a full-health Crawler.

Both spawn and travel impacts attribute damage to the player. The
enemy damage handler resolves death first, then alerts a surviving
idle victim. Melee or explosion knockback that moves an enemy during
AttackWindup restarts its full windup. Damage alone, fully blocked pushes
and knockback during recovery leave attack timing unchanged. Range and
sight checks still apply.

### Enemy projectiles

[Spitter shots](ENEMY_AI.md#spitter) expire on contact or after two seconds.
Jump clear of the trajectory or dash through it. Enemy hits count toward
damage taken and leave player firing statistics unchanged.

### Combat audio

Follow the [transition audio requirement](../GAME_DESIGN.md#transition-audio).
When a teleport beam appears, play a rising two-tone sweep with a soft rush
of air through Gameplay & VFX. The cue lasts about 0.68 seconds. Beams that
start together share one cue to keep volume steady. Staggered arrivals get
a fresh cue. Continuing beams, pause, resume and cleanup never retrigger it.

The pistol fires a bright laser sweep and the rifle uses a shorter, lower pulse.
The effects slider previews the pistol. The flamethrower uses a continuous
bass-heavy loop that fades with the stream. Dash and jump takeoff share a quiet jetpack whoosh.
Each player blade swing adds a low 0.2-second whoosh at release. A hit layers the impact sound over it.
Play one [archetype-specific death sound](ENEMY_AI.md#enemy-character-creation-requirements)
per kill, including simultaneous kills and burn damage.

### Player damage

Each successful melee attempt emits one damage event. The player starts
at 100 of 100 HP. Damage cannot reduce health below zero. At zero HP,
the encounter enters Defeated and emits one death notification. Movement,
aim, projectile travel, attacks and timers stop. The upper-left readout
shows zero HP. The game-over dialog remains interactive.

Crossings preserve health, ammunition, active reloads, cooldowns and
Energy. Restart resumes Playing at the starting room spawn with full HP, initial aim,
cleared controls and no active shots. Held keys require a fresh press.
The reset also clears fractional simulation time and firing cooldown.
No browser reload is required.

### Combat HUD

The top-left panel identifies the current room and shows health and Energy as current and
maximum values with bars. The weapon panel reads the equipped name
and reload duration from the active weapon definition. Reload progress
and remaining simulation seconds track the same timer. Dash leaves the countdown unchanged.
An empty magazine with reserve rounds prompts R. Exhausting both
counts shows Out of ammo. The control legend includes Shift and a text dash status.
Narrow screens stack controls below ammunition. Victory and defeat
dialogs remain interactive over the frozen encounter. At viewport heights
up to 520 CSS pixels, both use tighter spacing and a smaller heading to
keep the statistics and Restart Expedition visible at 600×400.

## Tests

`src/hud.test.ts` checks the HTML element IDs and displayed values
against encounter updates using simulated elements.

Clock tests cover shared tick timing, collision,
pausing, defeat and reset. The main-loop test simulates loss of focus,
tab suspension and a long frame.

Projectile tests cover conservation, partial and automatic reloads,
limited reserves and exhaustion. Encounter, input and main-loop tests
cover cancellation, R input, HUD output and restart.

`src/game-core/encounter.test.ts` checks one-time death, combat freeze
and repeated resets. `src/main.test.ts` exercises the restart handler
with simulated browser events and Babylon NullEngine.

`src/game-core/aggression.test.ts` covers a distant projectile hit,
pursuit around cover, source attribution, attack timers, death and reset.

`src/game-core/attacks.test.ts` covers timing, misses, interruptions,
independent attackers and zero-health restrictions.

`src/game-core/collision.test.ts` covers spawn clearance, sliding, corners,
nearest hits and thin obstacles. Renderer tests check disposal on impact.


Movement and aim tests live in `src/game-core/player.test.ts`.
Pointer lifecycle and projection tests are in `src/input.test.ts`
and `src/renderer/aim.test.ts`. Projectile tests in the game core and
renderer cover timing, velocity, cap enforcement and mesh cleanup.

### Room encounters

The room changes at the threshold. The encounter remains NotStarted
until the current and previous player circles both clear the prospective
gates to accommodate visual interpolation at dash speed. Red barriers block movement and
shots during Active and BetweenWaves. Static preview gates stay closed.

The HUD counts living and queued enemies. Once both counts reach zero,
the next wave starts after two active simulation seconds (120 ticks),
including while dashing. Pause and defeat stop simulation. The final kill immediately
removes temporary gates, emits one room-cleared callback and shows
“Room cleared” for two active simulation seconds or until departure. Returning
keeps the room Cleared. Restart discards all wave and door state.

### Enemy drops

Each death makes one random roll in the simulation. The default
`enemyLoot` table in `src/game-core/loot.ts` uses these percentages.

| Result | Chance | Effect | Icon |
| --- | --- | --- | --- |
| None | 60% | — | — |
| Reserve ammo | 20% | +30, up to 240 | Three amber rounds |
| Health | 12% | +25, up to 100 | Green cross |
| Energy | 8% | +25, up to 100 | Cyan bolt |

A living player within 0.8 units with an unobstructed path collects
automatically. A full resource leaves the pickup available. A partial
gain consumes the pickup and the HUD shows the latest gain for 1.5
active simulation seconds. Ammo goes directly to reserve, leaving
the magazine and reload timer unchanged. The weapon defines `maxReserve`.

### Expedition results

Clear Combat and Final to turn the east pad in Final from gray to
mint. The HUD shows locked, ready and in-range states. Press E within
1.5 units of the center to extract. Holding E before entering does
not trigger extraction. Defeat and victory both stop simulation.

The report shows outcome, active seconds, enemies defeated, shots
fired, projectile hits, damage taken, rooms cleared, dash
count and pickups collected. Entry has no encounter and does not
count toward the two rooms cleared. Times use active simulation
ticks and exclude pauses. Damage counts HP lost before healing.
Each collected item counts once even for a partial gain.

Restart Expedition resets the entire run in the existing scene.
There are no persistent rewards.

## Player melee

BLACKSITE-COMBAT-001 has human approval. Melee provides a
fallback when ammunition runs out and pushes nearby groups back.

| Configurable parameter | Initial value |
| --- | --- |
| Input | F |
| Damage per target | 35 |
| Range | 2 world units |
| Horizontal arc | 105° centered on current mouse aim |
| Windup | 0.15 s (9 ticks at 60 Hz) |
| Recovery | 0.45 s (27 ticks at 60 Hz) |
| Knockback | 0.75 world units away from the player |
| Energy and ammunition costs | 0 each |

A fresh press while ready starts windup on the shared simulation clock.
Ignore repeats and presses during windup or recovery. Movement, dash,
jumping and reload progress continue. Neither resource gates melee.

Melee takes priority over new fire requests through recovery. Existing
projectiles continue normally. If a player projectile deals damage on
the strike tick, resolve the strike on the next tick without player
firearm damage. Start recovery when the strike resolves, even on a miss.

At impact, use the player's current position, height and mouse aim.
Overlap nearby enemy hurtboxes using Rapier 3D. Require vertical overlap
with the player's body, horizontal reach within the sector and an
unobstructed path to the target within that sector. Reach includes
hurtbox edges. Test a ray at the midpoint of the shared vertical span
toward the enemy center, clamped to the nearest arc boundary. Apply existing combat
damage once per eligible enemy, preserving aggression. Sweep surviving
targets away using collision-constrained movement that stops at walls,
obstacles and locked doors.

Clear pending input on focus loss without shortening recovery. Death
cancels pending strikes. Restart clears attack state and effects. The HUD lists F. A transparent sprite traces the strike sector with tapered motion streaks for
0.15 seconds, including portions where cover blocks damage.
