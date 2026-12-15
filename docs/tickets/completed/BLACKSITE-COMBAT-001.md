# BLACKSITE-COMBAT-001 — Player Melee Attack

## Status

Complete

## Objective

Give the player a reliable close-range attack with empty ammunition,
a way to conserve rounds and a way to push back groups. Keep firearms
primary. Schedule during Phase 1B before procedural generation.

## Scope and acceptance

Use the [melee design](../../systems/COMBAT.md#player-melee)
for configurable defaults, timing and attack priority.

- Bind F to a strike along current mouse aim. Allow movement, sprint,
  airborne use and uninterrupted reloads, even with zero ammo and Energy.
- Use the shared 60 Hz step for windup and recovery. Prevent repeated
  inputs from bypassing recovery or simultaneous firearm and melee damage.
- Query nearby hurtboxes with Rapier 3D overlap. Check range, arc, height
  and solid obstructions. Damage each eligible enemy once per strike
  through existing combat logic, preserving damage-triggered aggression.
- Constrain knockback against walls, obstacles and locked doors.
- Handle death, restart and focus loss. Show a temporary Babylon.js
  arc and update control instructions and HUD help.

## Automated validation

Add targeted tests in the existing suite for damage and aggression,
range and angle boundaries, groups and duplicate hurtboxes, windup and
recovery, firearm priority including in-flight hits, vertical separation,
obstructions, empty ammo and Energy, reload continuity, constrained
knockback, death, restart and focus loss.

## Human validation

- Exhaust all ammunition and finish the remaining enemies with melee.
- Strike single targets and groups while walking, sprinting, jumping
  and reloading. Check the arc against actual hits.
- Try striking through walls and across incompatible elevations.
  Push enemies toward cover and locked doors.
- Evaluate responsiveness, damage, range and knockback. Verify firearms
  remain the preferred primary attack.

## Out of scope

Melee inventory, weapon switching, combos, charged attacks, critical hits,
production character animations, new physics or rendering dependencies
and new combat frameworks.

## Implementation and validation

Implemented in game-core/melee and encounter, physics/hits, input, main,
renderer/player and index.html. Updated COMBAT, GAME_DESIGN, ROADMAP and
PROJECT_STATUS. Melee blocks new fire through recovery. A prior round
dealing damage defers impact to the next tick without firearm damage.

Added melee, input and main tests. All 230 tests in 32 files passed,
including a three-strike kill with empty ammo and a headless arc check.
Strict TypeScript, game and physics builds and whitespace checks passed.
Vite retains large chunk warnings. No lint or structure script is configured.

Automated checks passed. The arc outlines the full sector even behind
cover. Browser readability, feel and balance await the human checks above.

## Human validation follow-up

F produced no visible response even with empty ammo. Reopened to check
the served game, input and strike feedback.

Verified Vite serves the HUD and F binding. Rebuilt dist and verified both
there too. Extended src/main.test.ts to press F with both ammo counts at
zero and verify the strike and enabled arc. All 230 tests and game build
passed. No gameplay change. Browser symptom remains unconfirmed. Retest
on the game root with F Melee visible in the HUD.

## Approval

On 2026-12-15 the player confirmed melee worked on retest and approved
the checkpoint. Wider expedition playtesting and balance remain in Phase 1B.
