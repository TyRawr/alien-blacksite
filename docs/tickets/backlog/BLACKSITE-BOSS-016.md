# BLACKSITE-BOSS-016 — Turtle-tops / Attack selection and damage timing

## Status

Backlog

## Dependencies

[BLACKSITE-BOSS-009](BLACKSITE-BOSS-009.md), [BLACKSITE-BOSS-010](BLACKSITE-BOSS-010.md), [BLACKSITE-BOSS-011](BLACKSITE-BOSS-011.md), [BLACKSITE-BOSS-012](BLACKSITE-BOSS-012.md), [BLACKSITE-BOSS-013](BLACKSITE-BOSS-013.md), [BLACKSITE-BOSS-015](BLACKSITE-BOSS-015.md)

## Objective and requirements

Translate the four attack studies into data-driven ranges, shapes, timing, cooldowns and recovery. Define facing commitment, eligible targets, stagger rules and interruption behavior.

Use the [boss production guide](../../BOSS_PRODUCTION.md) and [Turtle-tops reference](../../TURTLE_TOPS.md).

## Acceptance criteria and validation

- [ ] Test hits and misses at range and angle boundaries, blocked contact, evasion, charge stops, cancellation on death and damage counts per attack.
- [ ] Replay fixed inputs under different render rates. Verify matching attack choices and damage ticks with clear openings for counterplay.
- [ ] Run targeted checks for the affected behavior and record an in-game review with reproduction steps.
