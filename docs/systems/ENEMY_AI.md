# Enemy AI

Base attacks are approved under [BLACKSITE-010](../tickets/completed/BLACKSITE-010.md).
The moving swipe and knockback revisions await playtesting.

## Crawler

A Crawler detects the player within 12 units, even through cover. It keeps
pursuing beyond that range and stops at 1.1 units. A clear path within
1.2 units triggers a 0.4-second windup. The Crawler draws back its claw
and its eyes and dorsal markings glow gold.

At release, the Crawler checks 3D range and sight, then steps up to 0.5
units toward the target over 0.1 seconds. Walls constrain the step. A miss
can still connect on either of the first two movement ticks. Each swipe
deals 20 damage before armor at most once. Recovery lasts 0.8 seconds
from release, including the step. The next attack requires a fresh windup.

## Spitter

The first successful spawn in Combat wave one uses `rangedCrawler`.
The four-legged Spitter fills its paired venom sacs and extends its mouth
during windup. A bubbling hiss signals release as the mouth recoils.
This variant stops at 5 units and checks a 10-unit horizontal range
and low line of sight before charging and again at release. A 0.75-second windup with violet eyes and dorsal markings precedes a shot toward the current player position.
A direct hit deals 35 damage before armor. Recovery takes 1.5 seconds. The pale green spit droplet travels at 6.5 units/s, stays
at 0.45 units above the floor and never homes. Killing the shooter
interrupts windup. Shots already in flight continue independently.

## Constraints

- Enemy movement must respect collision geometry.
- Enemy attacks must respect cooldowns.
- Use the shared fixed step. Dashing leaves AI timing unchanged.
- Avoid overlapping enemy entities where practical.

## Enemy character creation requirements

- Pair every visible arrival, departure and form change with a synchronized
  [transition cue](../GAME_DESIGN.md#transition-audio). Test a single arrival,
  a group and a delayed reinforcement. Keep attack warnings audible.
- Give every new enemy archetype a distinct death sound. Set `deathSound`
  on its definition and provide a matching sound profile in `combat-audio.ts`.
- Match the sound to the character. Use a wet splatter for fleshy creatures.
  Crawlers have a short impact and scattered drops. Spitters add a second
  burst and a longer bubbling tail. Larger creatures can layer several
  sounds into one timed sequence.
- Vary repeated kills in pitch and texture. Route the cue through Gameplay
  & VFX and play it once per confirmed death, including damage over time.
- Listen to a single kill and a group kill during combat. Check that the
  cue lines up with the death effect, respects mute and leaves attack
  warnings audible. Silent cleanup during restart must not trigger death audio.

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
Damage alone preserves attack timers. Melee or blast knockback restarts
the full windup only if the enemy moves during AttackWindup. A blocked
push leaves the timer unchanged. Lethal damage goes directly to Dead. Player defeat freezes combat.
Restart clears room visits and returns to empty Entry. Cached paths,
aggression, pending attacks, recovery timers and hit flashes do not carry over.

### Room ownership

Entry is empty. Combat spawns 3 then 5 Crawlers and Final spawns
4, 6 then 8. Slots must be inside the room, clear of closed geometry
and reachable via the navigation grid. Waves skip occupied slots and require
3 horizontal units of center-to-center clearance from both the previous and
current player positions. Pending enemies retry each tick.

For every three enemies in a wave, one arrives 0.6 seconds after the first
successful spawn. These reinforcements count toward the wave total and
recheck clearance when they arrive. They cannot interact before then.

Wave enemies materialize in place over 0.68 seconds before pursuing
or attacking. A player hit reveals and alerts them early. Players can approach
the arrival beam during the reveal. Its light fades by 1.3 seconds.

Death removes a Crawler from both its group and the global
registry. Cleared encounters stay empty. Only the current room updates AI.
On departure, pending windups enter recovery without damage. Movement
and timers freeze until return. Surviving Crawlers remain visible and
can take projectile damage through openings. Crawler navigation keeps
the doorway barriers, preventing pursuit across thresholds.

Blocked Crawlers search at most once per 0.4 seconds of active simulation time by
default. They skip visible intermediate waypoints and retry unreachable
routes after the cooldown. Nearby overlapping enemies steer apart within
their movement budget. Separation reduces stacking but allows temporary
overlap. Rapier resolves the requested movement against room geometry.

The renderer uses red faceted meshes. A surviving hit produces a
65 ms white flash. Lethal damage removes the mesh on the next sync.
Tests in both game-core and renderer cover the lifecycle and feedback.
