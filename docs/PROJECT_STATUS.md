# BLACKSITE - Project Status

## Phase 1A — Energy and sprint migration

The original combat prototype is playable on a fixed three-room map.
One 60 Hz simulation drives combat, waves and Shift sprint (5 to 8 units/s).
The HUD shows Energy, drops can restore it and results track sprint time.
Clear Combat and Final, then press E on Final’s eastern pad to extract.
Victory and defeat allow restart. Lighting is still graybox. Collision
uses XZ geometry. Rapier, vertical traversal and generated floors are planned.

No active ticket. Most recently completed were
[DESIGN-002](tickets/completed/BLACKSITE-DESIGN-002.md) (documentation
reconciliation) and the human-validated 013 and 014 revisions (shared
clock and Energy sprint).

## Outstanding human review

- 001 needs browser validation, 010 needs attack and health checks and
  010A needs aggression and damage response checks.
- Original 020 still needs human expedition validation. Its pending
  revision shares the same backlog file. Headless runs do not count.

## Next steps

Next recommended ticket is [015](tickets/backlog/BLACKSITE-015.md) for HUD feedback. Check existing
behavior, close gaps and validate each revision through 017 (room continuity),
018 (wave timing, requires 010A), 019 (pickups) and 020 (sprint statistics,
extraction and restart). Play three wins and at least one defeat for 020.

The [roadmap](ROADMAP.md) then schedules 1A.5 lighting and flashlight,
1A.6 physics proof of concept and constrained traversal, 1B full regression
and balancing, then Phase 2 grid-based floors after human approval.

No technical blocker recorded. Vite warns about a minified chunk over
500 kB. The [3D migration](ARCHITECTURE.md#planned-constrained-3d-migration)
requires replacing planar collision and validating Rapier 3D first.
