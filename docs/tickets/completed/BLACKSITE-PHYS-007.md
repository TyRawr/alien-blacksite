# BLACKSITE-PHYS-007 — Contextual vaulting

## Status

Complete

## Scope and acceptance

After approved PHYS-006, use grounded Space and movement toward suitable
cover to select a controlled vault. Keep ordinary jumps elsewhere.
Validate height, thickness, headroom, path, landing and containment
with Rapier. Use configurable timing and Energy on the shared tick.
Keep traversal optional and preserve combat and sprint behavior.

## Completion report

Added vault.ts and vault.test.ts under src/physics. Updated movement,
room colliders, game-core player, Energy, room and templates, scene and
its test, HUD legend, system docs, roadmap and handoff. Entry has one
marked low obstacle. Movement toward it plus Space takes priority over
jumping when the route is clear. A vault costs 15 Energy over 27 ticks
with no sprint charge. Rapier checks the whole arc before takeoff.

Automated acceptance passed. All 202 tests across 30 files, strict
TypeScript, both production builds and git diff --check passed. Existing
Vite size warnings remain. Browser feel is pending. Limited to static
marked cover on level ground within one room. The capsule follows the
verified path with no bespoke character animation.

## Human validation

From spawn, hold W+D until blocked by the yellow-banded barrier. Keep
holding and tap Space. Release movement during the crossing. Return with
A+S and Space. Check smooth movement and landing, one charge per vault,
firing during traversal and unchanged timing with Shift. Stationary Space
should jump. Check that walls and locked doors still prevent passage.

Human validation passed. User approved PHYS-007 and authorized the next ticket.
