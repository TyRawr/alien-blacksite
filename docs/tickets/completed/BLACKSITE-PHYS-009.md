# BLACKSITE-PHYS-009 — Jumpable enemy projectile prototype

## Status

Complete

## Scope and acceptance

After PHYS-008 approval, demonstrate a visible enemy shot at configurable
low elevation. Use the shared tick and Rapier cover and player capsule
queries. Grounded and mistimed jumps take damage. A well-timed jump
clears the shot geometrically. Preserve pause, restart, health, results,
player firing and normal melee enemies. Avoid a wider enemy redesign.

## Completion report

Combat wave one replaces its first melee Crawler with a ranged variant.
Violet charge lasts 0.75 seconds. A pink shot travels at Y = 0.45 at
6.5 units/s for up to two seconds and inflicts 10 damage on contact.
Rapier compares cover against the moving player capsule. No immunity
window or extra simulation clock. Shots retain release direction.

Added game-core enemy-shots and tests. Updated enemies, attacks, waves,
templates, encounter, physics hits, main, enemy and projectile rendering,
renderer tests, system docs, architecture, roadmap and handoff.

All 219 tests in 31 files passed, including timing, interruption,
cover, gate, flight, visual height, scoring, pause, defeat and reset.
Strict TypeScript, game and probe builds and git diff --check passed.
Existing Vite size warnings remain. One ranged spawn only. Visual
readability and balance need browser review.

## Human validation

Enter Combat and stop just inside the gate. Watch the violet Crawler.
Let the first pink shot hit to check 10 HP loss. On the next attempt,
jump just after release at the same distance. Compare jumping at the
start of windup and just before contact. Check cover and normal gold
melee windups. After approval, scope PHYS-010.

Human validation passed. User approved PHYS-009 and authorized PHYS-010.
