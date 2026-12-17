# BLACKSITE-BOSS-017 — Turtle-tops / Connect the animated boss to combat

## Status

Backlog

## Dependencies

[BLACKSITE-BOSS-014](BLACKSITE-BOSS-014.md), [BLACKSITE-BOSS-016](BLACKSITE-BOSS-016.md)

## Objective and requirements

Map simulation states to Babylon animation groups. Blend locomotion, attacks, recoil, stagger and death. Sample contact poses from simulation progress.

Use the [boss production guide](../../BOSS_PRODUCTION.md) and [Turtle-tops reference](../../TURTLE_TOPS.md).

## Acceptance criteria and validation

- [ ] Compare each visible strike with the active hit volume and tick. Verify no movement drift, duplicate damage or skipped recovery when frame rate varies.
- [ ] Check pause, resume, interruption, death during windup and restart. Missing art must leave simulation timing intact.
- [ ] Run targeted checks for the affected behavior and record an in-game review with reproduction steps.
