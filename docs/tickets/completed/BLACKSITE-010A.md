# BLACKSITE-010A: Enemy Aggression and Damage Response

## Status

Complete

## Objective

Enemies should actively respond to player-inflicted damage,
even when the player is outside their normal detection radius.

Prevent players from freely eliminating unaware enemies
without provoking a combat response.

## Dependencies

- BLACKSITE-008
- BLACKSITE-009
- BLACKSITE-010

## Relevant Documentation

- AGENTS.md
- docs/ARCHITECTURE.md
- docs/systems/ENEMY_AI.md
- docs/systems/COMBAT.md
- docs/systems/ENERGY.md

## Requirements

- When a living enemy receives damage from the player,
  the enemy must become aggressive.
- Damage-triggered aggression must bypass the enemy's
  normal detection radius.
- An idle enemy receiving nonlethal player damage must
  transition into the existing Pursue state.
- Reuse the existing enemy pursuit, navigation, collision,
  and attack systems.
- Aggressive enemies must continue pursuing the player
  outside their original detection radius.
- Aggressive enemies must navigate around obstacles using
  the existing pathfinding implementation.
- Enemies must continue respecting melee attack range,
  windup, line-of-sight, and recovery requirements.
- Taking additional damage must not reset an enemy's
  current attack windup or recovery state.
- Lethal damage must transition the enemy directly to death
  without initiating pursuit or additional attacks.
- Aggression must be cleared when the enemy is destroyed
  or the encounter is reset.
- Damage attribution should distinguish player-inflicted
  damage from unrelated future environmental damage.
- Keep aggression logic independent of the rendering layer.
- Use the shared simulation step for pursuit and attack timing.

## Implementation Guidance

Inspect the existing enemy damage handling and AI state
machine before introducing new functionality.

Prefer extending the existing enemy state or adding a
minimal aggression flag if necessary.

Do not create a separate pursuit implementation.

Resolve lethal damage before triggering aggression.

Damage-triggered aggression should be processed during
the damage event or by the next simulation update.

## Automated Tests

- Compare alert and repath timing with equal positions and tick counts while varying sprint input.
- Idle enemy remains idle when the player is outside
  detection range and no damage has been received.
- Nonlethal player damage causes an idle enemy to pursue.
- Damage-triggered aggression works outside detection range.
- Aggressive enemies continue pursuing outside detection range.
- Repeated damage does not reset attack windup.
- Repeated damage does not reset attack recovery.
- Lethal damage does not trigger pursuit.
- Dead enemies cannot become aggressive.
- Existing proximity-triggered aggression still works.
- Encounter reset clears aggression.
- Existing combat and navigation tests continue to pass.

## Out of Scope

- Nearby enemies becoming alerted by another enemy.
- Weapon noise and sound-based detection.
- Enemy communication or group aggression.
- Stealth mechanics.
- Threat tables.
- Aggression decay.
- Enemy retreat behavior.
- New enemy archetypes.
- Advanced visual or audio feedback.

## Acceptance Criteria

Checks reflect automated tests and code review.

- [x] Shooting an idle enemy causes it to pursue the player.
- [x] Damage triggers aggression outside detection range.
- [x] Aggressive enemies navigate around obstacles.
- [x] Aggressive enemies continue pursuing outside detection range.
- [x] Enemies use their existing attack behavior.
- [x] Repeated hits do not interrupt or reset attack timers.
- [x] Lethal hits do not trigger pursuit.
- [x] Existing proximity detection remains functional.
- [x] Existing tests and production build pass.
- [x] Relevant system documentation is updated.

## Human Validation

The user validated and approved enemy aggression and damage response, including pursuit beyond detection range.

Run `npm run dev` and open the printed URL with `?room=combat`. From a fresh
spawn, the left Crawler is 14 units away with a clear line across
the floor. Aim at its base. Reload between attempts. Use single clicks
for the timing checks since the fourth default hit kills a Crawler.

1. Position the player outside an enemy's detection radius.
2. Confirm that the enemy remains idle.
3. Shoot the enemy once without killing it.
4. Confirm that the enemy immediately begins pursuing.
5. Retreat and confirm that pursuit continues.
6. Move behind an obstacle and confirm that the enemy
   navigates around it.
7. Allow the enemy to enter attack range.
8. Confirm normal attack behavior.
9. Shoot repeatedly during attack windup and recovery.
10. Confirm that attacks are not indefinitely reset by damage.

After the sprint revision, repeat this check. Sprint after alerting a distant Crawler. Verify pursuit persists and attack timing stays unchanged.

## Completion Report

The enemy, pursuit and attack systems from BLACKSITE-008 through 010
are implemented. BLACKSITE-010 still awaits its own human review.

### Implementation and files

- `src/game-core/projectiles.ts` identifies player damage at impact.
- `src/game-core/enemies.ts` changes only surviving idle victims to
  Pursue. Existing navigation, collision, attacks and timing are reused.
- Added `src/game-core/aggression.test.ts` for regression coverage.
- Updated this ticket, `docs/ROADMAP.md`, `docs/PROJECT_STATUS.md` and
  the Enemy AI, Combat and Bullet Time system documents.

### Automated validation

Three of four new tests failed before the change. Afterward `npm test`
passed all 69 tests in 14 files. Tests cover a distant shot, independent
victims, retreat, navigation around cover, melee timing, environmental
damage, death and encounter reset. Existing proximity tests passed.
`npm run build` passed strict TypeScript and Vite bundling with the
existing chunk size warning. No lint script is configured.

### Limitations and next ticket

Only the hit enemy responds. Encounter reset uses page reload.
Complete the browser checks above before approval. BLACKSITE-011
is recommended after approval and has not been started.
