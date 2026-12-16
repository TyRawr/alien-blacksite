# BLACKSITE-WPN-004 — Flamethrower

## Status

Backlog

## Dependencies

[Phase 3 loadout and inventory](../../systems/INVENTORY.md) and [combat simulation](../../systems/COMBAT.md).

## Objective and requirements

Add a primary weapon that emits a continuous stylized plasma stream while fire is held. Use the existing primary reserve for the prototype. Make it available in preparation for playtesting without changing the default kit.

### Proposed presentation

- **Model and art** — Heavy silhouette with a violet reservoir and three bright bands. Repeat the bands on the pickup and icon. Keep the short plasma effect translucent so enemies remain visible.
- **Firing sound** — Play a soft ignition tone, a looping electronic rush and a brief fade on release. Stop the loop on interruption, pause or scene disposal.
- **Hit marker** — Light two white reticle brackets for 6 ticks on a damaging pulse. Refresh one marker across targets and consecutive pulses.

### Proposed common-tier values for playtesting

| Stat | Value |
| --- | --- |
| Damage | 8 per enemy per pulse in a 4-unit, 50-degree cone. No lingering damage in the first pass |
| Rate of fire | 10 pulses/sec (6 ticks apart) |
| Magazine capacity | 60 fuel units, one per pulse |

Keep gameplay values in weapon data. Resolve firing and damage on the shared
60 Hz simulation step. Drive audio and visuals from confirmed game events.

## Acceptance criteria and validation

- [ ] Review the proposed presentation and base values before implementation.
- [ ] Test damage, cadence and magazine depletion at 30, 60 and 120 render FPS.
- [ ] Test range, cone edges, solid cover, overlapping enemies and immediate stop on release or depletion. Each target takes damage at most once per pulse.
- [ ] Check the six-second full magazine, reload, switching, floor carry and audio cleanup after pause, defeat and restart.
- [ ] Check model and icon readability at gameplay zoom and in inventory. Record automated results and human review.
