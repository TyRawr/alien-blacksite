# BLACKSITE-BOSS-015 — Turtle-tops / Boss definition, movement and collision

## Status

Backlog

## Dependencies

[BLACKSITE-BOSS-002](BLACKSITE-BOSS-002.md)

## Objective and requirements

Define Turtle-tops stats, movement, turn speed, collision dimensions and damageable regions in game data. Test with the proxy in an isolated encounter.

Use the [boss production guide](../../BOSS_PRODUCTION.md) and [Turtle-tops reference](../../TURTLE_TOPS.md).

## Acceptance criteria and validation

- [ ] Use the shared 60 Hz simulation and existing Rapier queries. Verify stopping, turns, player separation, walls, closed gates and hits at multiple elevations.
- [ ] Test the large footprint in tight spaces. Record which shell and tail details are cosmetic and review hit registration against the visible body.
- [ ] Run targeted checks for the affected behavior and record an in-game review with reproduction steps.
