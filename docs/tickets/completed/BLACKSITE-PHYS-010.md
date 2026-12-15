# BLACKSITE-PHYS-010 — Physics regression and collision cleanup

## Status

Complete

## Scope and acceptance

After PHYS-009 approval, retire superseded movement and hit code. Preserve
the single fixed tick and Rapier authority. Review consumers of planar
geometry and retain needed navigation and gameplay checks. Run the
regressions in docs/systems/PHYSICS.md, type check and build both targets.
Phase 1B balance and wider playtesting are separate work.

## Completion report

Removed slideCircle and optional motion paths in player, pursuit and
encounter. Removed block-array cover handling in physics/hits and
projectiles. Replaced firstHit and circleEntry with visibility and
corner-distance checks in collision, loot and navigation. Planar checks
remain for layout, navigation, spawn and gate safety, pickups and
extraction. No new dependency or simulation clock.

Added physics/test-movement and updated game-core movement, combat,
facility, template and timing tests, physics hits, renderer camera and
projectile tests. Updated architecture, physics, enemy AI, roadmap and
project status. Two speed tolerances now allow Rapier float precision.
Moved the expiry fixture back to allow 13 units of travel before impact.

## Automated validation

All 222 tests in 31 files passed. Strict TypeScript, production game and
probe builds and git diff --check passed. Vite retained chunk warnings.
No lint or project structure script is configured.

- Player, collision, movement, traversal, vault and Energy suites cover
  speed, sprint cost, wall contact, thin cover, grounding and containment.
- Pursuit, aggression, attacks, enemy shots, projectile and hits suites
  cover routing, targeting, interruptions, damage and evasion.
- Facility, waves, loot, encounter and main tests exercise transitions,
  gates, pickups, death, restart, victory and extraction.
- The shared time regression compares vault, sprint, lockdown, a low
  shot and jump evasion at 30, 60 and 144 FPS. Snapshots matched exactly.

## Human validation

In Entry, sprint against cover, vault and traverse the deck. Check that
blocked movement stops draining Energy. Enter Combat, test jumping over
the pink shot, check melee and gate containment and collect a drop.
Clear both encounters, extract with E and restart. Check defeat and
restart for stale shots, gates or actors. Browser feel and performance
remain unverified. The separate BLACKSITE-010 review remains open.

## Approval

Human validation approved on 2026-12-15. This closes the earlier pending review.
