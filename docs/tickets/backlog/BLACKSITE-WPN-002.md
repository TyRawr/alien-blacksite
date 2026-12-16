# BLACKSITE-WPN-002 — Assault rifle

## Status

Backlog

## Dependencies

[Phase 3 loadout and inventory](../../systems/INVENTORY.md) and [combat simulation](../../systems/COMBAT.md).

## Objective and requirements

Keep the existing rifle available in either primary slot. Preserve rolled bonuses, attachments and the shared primary reserve.

### Proposed presentation

- **Model and art** — Long angular silhouette with two cyan light strips and dark segmented panels. Match the equipped model, ground pickup and inventory icon.
- **Firing sound** — A lower, clipped synthetic crack with a short tail that stays clear during sustained fire.
- **Hit marker** — Pulse four white diagonal strokes at the reticle for 4 ticks per damaging hit. Refresh the same marker on repeat hits.

### Current common-tier values

| Stat | Value |
| --- | --- |
| Damage | 25 per hit |
| Rate of fire | 600 shots/min (6 ticks apart) |
| Magazine capacity | 30 rounds |

Keep gameplay values in weapon data. Resolve firing and damage on the shared
60 Hz simulation step. Drive audio and visuals from confirmed game events.

## Acceptance criteria and validation

- [ ] Review the proposed presentation and base values before implementation.
- [ ] Test damage, cadence and magazine depletion at 30, 60 and 120 render FPS.
- [ ] Verify the 1.8-second reload, magazine state per item, shared reserves and switching between two equipped rifles.
- [ ] Hold fire for a full magazine. Check that sounds stay distinct and missed shots produce no marker.
- [ ] Check model and icon readability at gameplay zoom and in inventory. Record automated results and human review.
