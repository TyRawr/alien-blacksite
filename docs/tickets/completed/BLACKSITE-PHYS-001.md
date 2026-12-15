# BLACKSITE-PHYS-001: Rapier 3D proof of concept

## Status

Complete

## Objective

Evaluate Rapier in isolation before deciding on gameplay migration.
Follow [ADR-002](../../decisions/ADR-002-CONSTRAINED-3D.md), the approved
[collision audit](../completed/BLACKSITE-AUDIT-001.md) and
[physics specification](../../systems/PHYSICS.md).

## Acceptance criteria

- [x] Verify package, license, WebAssembly initialization and production browser loading.
- [x] Test a floor seam, thin cover, corner, opening, gate and grounded target.
- [x] Compare motion at 30, 60 and 120 fps using the shared fixed step, including pause, wall slide and blocked sprint.
- [x] Check nearest hits, elevation misses, gate removal and world cleanup.
- [x] Compare build and startup costs and recommend whether to proceed.

## Scope

No live gameplay integration, replacement of existing collision, jumping,
traversal, networking or later migration tickets.

## Completion report

**Recommendation:** Proceed to PHYS-002 after human approval. Build
static geometry alongside the current solver first. Keep the live game
on planar collision until its separate migration tickets pass.

### Implementation

Added `physics/index.html` and `src/physics-probe/{browser,probe,probe.test}.ts`.
Updated the npm manifest and lockfile, README, architecture, physics
specification, roadmap, handoff and this ticket. The
[official compatibility package](https://rapier.rs/docs/user_guides/javascript/getting_started_js/)
inlines WebAssembly so Vite and Node can use the same asynchronous
initialization without a plugin. Verified 0.21.0 and Apache-2.0 from
the installed manifest and LICENSE. Review redistribution notices
before shipping it to players.

### Results

- All 155 tests in 25 files passed, including four new Vitest cases.
  Strict TypeScript and both production builds passed. No lint script
  is configured. Vite warns about large chunks in both builds.
- Node 24.23.0 and headless Chromium 141.0.7390.0 ran the probe.
  Development and production pages passed 11 checks at each simulated
  frame rate. Four consecutive browser reruns also passed. Six headless
  replays matched across frame rates and called world cleanup six times.
  Each trial had one body and nine colliders after gate removal.
- After two setup steps the replay used 180 active ticks plus one
  second of paused input. Walking crossed the seam from X = −3 to
  1.99996. Sliding reached (3.43990, 1.76787) in XZ. The corner stopped
  the capsule near (3.44, 3.44). A half-second blocked sprint kept
  100 Energy. Moving for half a second covered 4 units and left 90.
- The gate stopped the capsule after 2.34 units. A horizontal ray at
  Y = 0.90 hit the gate before the target, then hit the Crawler sensor
  after gate removal. A ray at 1.30 missed. A separate ray hit 0.02-unit
  cover. These are geometry queries, independent of game damage.
- Compared with 3571313, normal production output was byte-identical.
  The separate probe chunk was 4.34 MB (1.67 MB gzipped). Six fresh
  page navigations with local assets took 134–170 ms from import to
  WASM readiness and 113–134 ms to execute all three trials. Time to
  the first populated game health display ranged from 220–457 ms
  before and 212–448 ms after. Reversing load order reversed the
  apparent slowdown. These small samples do not establish device
  performance or network download cost.

### Limits and next checks

A constant −0.01 Y request per tick shortened the 5-unit walk to
4.67. Counting every tiny correction as travel drained 10 Energy
against a wall. The flat probe uses horizontal requests and a small
projected-progress threshold instead. Validate these choices again
during movement migration. PHYS-002 should check same-tick gate updates,
seams and preview layouts. This experiment does not establish memory
usage over long sessions, live combat parity or jump containment.

### Human validation

1. Run `npm run dev` and open `/physics/` on the printed origin.
2. Confirm 33 green PASS cells. Click Run again and inspect the measured
   positions, Energy and world counts. Timing may vary.
3. Open `/` and confirm normal expedition startup and movement.
4. Review the packaging cost and authorize PHYS-002 if acceptable.

The user approved PHYS-001 and authorized PHYS-002 for static room colliders.
