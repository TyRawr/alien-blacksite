# BLACKSITE-WPN-003 — Grenade launcher

## Status

Backlog

## Dependencies

[Phase 3 loadout and inventory](../../systems/INVENTORY.md) and [combat simulation](../../systems/COMBAT.md).
[Shared explosion physics](BLACKSITE-WPN-006.md) handles the impact burst.

## Objective and requirements

Add a primary weapon with a visible energy orb that bursts on first impact. Use the existing primary reserve for the prototype. Make it available in preparation for playtesting without changing the default kit.

### Proposed presentation

- **Model and art** — Broad rounded housing with a luminous amber ring. Echo the ring on the pickup, inventory icon, orb and expanding impact effect.
- **Firing sound** — A low synthetic pulse on firing followed by a separate impact chime when the orb bursts.
- **Hit marker** — Expand one white ring around the reticle for 10 ticks if the burst damages any enemy. Show one ring even when several enemies take damage.

### Proposed common-tier values for playtesting

| Stat | Value |
| --- | --- |
| Damage | 80 once per eligible enemy within 2.5 world units of impact, with no extra direct-hit damage |
| Rate of fire | 60 shots/min (60 ticks apart) |
| Magazine capacity | 4 rounds |

Keep gameplay values in weapon data. Resolve firing and damage on the shared
60 Hz simulation step. Drive audio and visuals from confirmed game events.

## Acceptance criteria and validation

- [ ] Review the proposed presentation and base values before implementation.
- [ ] Test damage, cadence and magazine depletion at 30, 60 and 120 render FPS.
- [ ] Test center and boundary hits, targets outside the radius, solid cover, simultaneous targets and a miss. An orb must resolve at most once.
- [ ] Check that an empty burst has an impact effect but no hit marker. Verify reload, switching and floor carry.
- [ ] Check model and icon readability at gameplay zoom and in inventory. Record automated results and human review.
