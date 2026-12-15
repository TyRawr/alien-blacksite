# BLACKSITE-PHYS-005 — Gravity, grounding and jumping

## Status

Complete

## Scope and acceptance

After PHYS-004 approval, support grounded Space jumps with configurable
Energy, launch velocity and gravity on the shared tick. Resolve floor and
ceiling contact through Rapier. Preserve air control, horizontal aim,
elevated combat poses and wall and gate containment. Prevent repeated
air jumps. Platforms, ramps, stairs and vaults remain separate tickets.

## Completion report

Updated input, main loop, HUD markup and CSS, encounter, player, Energy,
Rapier movement, player rendering, input and movement tests, system docs,
architecture, roadmap and handoff. Space spends 10 Energy and uses
5 units/s launch speed and 9.81 units/s² gravity. Camera and pointer
stay on the floor plane. Shots and melee use the airborne pose.

Automated acceptance passed. All 179 tests across 28 files, strict
TypeScript and game and physics builds passed with existing size warnings.
Ceiling coverage uses a synthetic collider. Landing assumes Y = 0 and
horizontal collision keeps the ground footprint even above cover.
Revisit for PHYS-006. Browser validation pending.

## Human validation

Run `npm run dev`. Tap and hold Space, then press again midair. Expect
one jump and one charge. Move and sprint through a jump, fire near the
apex and check for stable camera tracking. Jump against a wall and a
locked gate. Confirm containment, landing and a fresh jump after release.

## Human review and revision

Playtest found a sudden drop to the floor during jumps beside walls.
Other jump motion looked good.

Reproduced on tick 44 (zero-based) at 0.93 units above the floor.
In src/physics/movement.ts the vertical sweep now excludes lateral
walls, cover and gates to prevent false grounding. Horizontal containment
is unchanged. Added a tick-by-tick wall and gate comparison with an open
jump in src/physics/movement.test.ts. It failed before the fix and passes
now. All 180 tests, strict TypeScript, both builds and git diff --check
passed with existing size warnings. Updated physics docs and handoff.

Retest while holding movement into walls and locked gates and while
standing beside them. Check for smooth descent and normal landing.

Human revalidation passed on 2026-12-15. The user confirmed the wall-side
jump fix works. PHYS-006 is recommended next.
