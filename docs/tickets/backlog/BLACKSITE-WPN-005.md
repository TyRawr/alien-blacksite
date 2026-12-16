# BLACKSITE-WPN-005 — Sniper rifle and enemy penetration

## Status

Backlog

## Dependencies

[Combat](../../systems/COMBAT.md), [inventory](../../systems/INVENTORY.md) and
[3D collision queries](../../systems/PHYSICS.md).

## Objective and requirements

Add a single-shot precision rifle to either primary slot for preparation
playtests. Keep the starter kit unchanged. Use the existing cursor aim
without a separate scope view. Review damage, cadence, magazine, reload,
reserve category, model, icon, audio and hit feedback before implementation.

Every sniper round continues through enemies on its original line until
solid scenery, the floor or its normal travel limit stops it. Resolve contacts
in travel order, including multiple contacts during one fixed tick and the
initial launch segment. Damage each enemy at most once per round, even
across ticks. Count one shot and one ammo cost regardless of victims.
Review damage retention and how to display multi-hit accuracy.

### Optional follow-up for review

Consider a data-driven chance to continue after an enemy hit for the pistol
and assault rifle. Leave them unchanged pending approval. If accepted, use
the combat random stream once per distinct contact and test 0%, 100% and a
repeatable intermediate result. Keep burst and stream attacks separate.

## Acceptance criteria and validation

- [ ] Test three aligned enemies, a miss, overlapping targets, a survivor spanning two ticks and a wall between targets. Cover wins ties.
- [ ] Verify identical results at 30, 60 and 120 render FPS on the shared 60 Hz simulation. Check expiry, ammo use, reload, switching and floor carry.
- [ ] Check a single continuous streak, readable hit feedback and one terminal impact at gameplay zoom. Review the model, pickup and inventory icon.
