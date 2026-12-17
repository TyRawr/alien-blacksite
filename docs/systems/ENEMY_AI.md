# Enemy AI

Status: Pursuit and damage response approved. Melee attacks await human validation under BLACKSITE-010.

## Initial Enemy

Crawlers start Idle. Entering a 12-unit detection radius triggers Pursue,
even across cover. They continue tracking after the player leaves that
range. Pursuit has a 1.1-unit stopping distance. An unobstructed target
within 1.2 units triggers AttackWindup. The Crawler stops and draws back a hooked
forelimb during the 0.4-second windup. Its eyes and dorsal markings glow
gold. The claw crosses the target line at the hit check, follows through
and returns to guard during recovery. The animation does not change reach.

At windup completion, range and sight are checked again. A valid hit
deals 20 damage before armor. Hit or miss, the Crawler stays still in AttackRecovery
for 0.8 seconds before beginning another windup or returning to Pursue.
Each Crawler has its own timer. Lethal damage cancels the pending
attack and sets Dead before removal.

## Spitter

The first successful spawn in Combat wave one uses `rangedCrawler`.
The four-legged Spitter fills its paired venom sacs and extends its mouth
during windup. A bubbling hiss signals release as the mouth recoils.
This variant stops at 5 units and checks a 10-unit horizontal range
and low line of sight before charging and again at release. A 0.75-second windup with violet eyes and dorsal markings precedes a shot toward the current player position.
A direct hit deals 35 damage before armor. Recovery takes 1.5 seconds. The pale green spit droplet travels at 6.5 units/s, stays
at 0.45 units above the floor and never homes. Killing the shooter
interrupts windup. Shots already in flight continue independently.
The other Crawlers retain their gold melee windup.

## Constraints

- Enemy movement must respect collision geometry.
- Enemy attacks must respect cooldowns.
- Use the shared fixed step. Sprint must leave AI timing unchanged.
- Avoid overlapping enemy entities where practical.

## Future Enemy Archetypes

- Brute
- Stalker
- Broodmother

## Implementation

`src/game-core/enemies.ts` registers each wave through `spawnGroup`
using the configured archetype. The navigation grid follows the translated floor.
The default definition gives each 100 health and a 0.4-unit radius.
The 1.2-unit model height keeps the grounded body in the visible shot
path. Rapier uses both dimensions for movement. Its enemy query
treats every doorway as closed, matching the navigation grid. Projectile
hits use a cylinder of the same height and radius. Melee checks 3D
range and cover at windup and impact.
Speed is 3.5 units per second. Damage reduces health to a minimum of zero.
Removal precedes the optional death callback, so repeated hits cannot
emit another death for that entity.

### Damage response

A surviving Idle Crawler enters Pursue immediately on positive player
damage, even beyond 12 units. Only the victim responds. Detection range
applies only to Idle, so retreating beyond it does not end pursuit.
Environmental and unattributed damage do not trigger this transition.
Lethal damage goes directly to Dead. Player defeat freezes combat.
Restart clears room visits and returns to empty Entry. Cached paths,
aggression, pending attacks, recovery timers and hit flashes do not carry over.

### Room ownership

Entry is empty. Combat spawns 3 then 5 Crawlers and Final spawns
4, 6 then 8. Slots must be inside the room, clear of closed geometry
and reachable via the existing navigation grid. Occupied slots are
skipped. Unplaced enemies remain pending and retry on later ticks. Death removes a Crawler from both its group and the global
registry. Cleared encounters stay empty. Only the current room updates AI.
On departure, pending windups enter recovery without damage. Movement
and timers freeze until return. Surviving Crawlers remain visible and
can take projectile damage through openings. Crawler navigation keeps
the doorway barriers, preventing pursuit across thresholds.

Pursuit, pathfinding, windup and recovery retain their existing states
and timers on subsequent nonlethal hits. Movement begins on the next
enemy update. Under the approved shared clock, movement, separation,
route refreshes, windup and recovery advance on the same 60 Hz step.
Sprinting can change range and line of sight. Windup still takes
0.4 seconds and recovery 0.8 seconds.

Blocked Crawlers search at most once per 0.4 seconds of active simulation time by
default. They skip visible intermediate waypoints and retry unreachable
routes after the cooldown. Nearby overlapping enemies steer apart within
their movement budget. Separation reduces stacking but allows temporary
overlap. Rapier resolves the requested movement against room geometry.

The renderer uses red faceted meshes. A surviving hit produces a
65 ms white flash. Lethal damage removes the mesh on the next sync.
Tests in both game-core and renderer cover the lifecycle and feedback.
